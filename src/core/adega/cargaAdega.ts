/**
 * Carga térmica de adega walk-in, de ponta a ponta: psicrometria → transmissão (Q_1) → infiltração (Q_2)
 * → garrafas (Q_3) → pessoas, luz e equipamentos (Q_4) → fechamento (FS, t_op, ventiladores) → conferências
 * (vidros, umidade, W/m³, inércia) → seleção de evaporador, compressor e condensador.
 * Base: fichas F-002 (Blocos 4 e 5) e F-007 (Bloco 6). Método ASHRAE; sem NBR 16401 (pedido do Júlio).
 */
import {
  type Aviso, type ResultadoFechamento, type ResultadoParcela, type Superficie, type Construcao, type MaterialId,
  type ResistenciaSuperficial, type TipoVidro, type CorSuperficie, type Orientacao, type UsoCamara, type Porta,
  type EstadoAr, type AtividadeAdega, type ResultadoSuperficie,
  aviso, erro, fmt, estadoAr, calcularTransmissao, infiltracaoTrocas, infiltracaoPortas, calcularFechamento, DELTA_SOLAR,
} from '../cargaTermica';
import { type FormatoGarrafa, GARRAFAS, calcularReposicao, conferirDensidade, inercia } from './garrafas';
import { type UsoAdega, conferirMicroclima, H_FG } from './microclima';
import type { AguaDaAdega } from './umidade';
import { type ResultadoVidro, verificarCondensacao } from './vidros';
import { type ResultadoSelecao, selecionar } from '../selecao';
import { type SolVidro, solNoVidro } from './solVidro';

export type LadoAdega = 'sala' | 'rua-sombra' | 'rua-sol' | 'solo' | 'outro';
export type TipoConstrucao = 'painel' | 'alvenaria' | 'laje' | 'u';

export interface SuperficieAdega {
  id: string;
  nome: string;
  elemento: 'parede' | 'teto' | 'piso';
  areaM2: number;
  lado: LadoAdega;
  orientacao: Orientacao;
  cor: CorSuperficie;
  /** Temperatura do outro lado quando o lado é "outro" (ex.: outra câmara). */
  tOutroC: number;
  construcao: TipoConstrucao;
  isolante: MaterialId;
  espessuraMm: number;
  uManual: number;
  /** Área de vidro dentro desta superfície (m²), já descontada da parte opaca. */
  vidroM2: number;
  vidro: TipoVidro;
  /** Fator solar do fabricante (0 a 1). */
  fatorSolar?: number;
}

export interface Ar { tC: number; urPct: number }

export interface ProjetoAdega {
  uso: UsoAdega;
  ti_C: number;
  ur_pct: number;
  altitudeM: number;
  /** Para o sol no vidro (graus, sul negativo). */
  latitude?: number;
  dim: { c: number; l: number; a: number };
  /** Ambiente vizinho (onde fica a porta): sala, corredor, loja. */
  sala: Ar;
  /** Ar externo de projeto (rua), verão. */
  rua: Ar;
  superficies: SuperficieAdega[];
  infiltracao: { metodo: 'trocas'; uso: UsoCamara; nManual?: number } | { metodo: 'portas'; portas: Porta[] };
  garrafas: { reposicaoDia: number; formato: FormatoGarrafa; tEnt_C: number; pullDown_h: number; estoque: number };
  pessoas: { n: number; h: number; atividade: AtividadeAdega };
  iluminacao: { W_m2: number; h: number };
  equipamentos: { W: number; h: number };
  antiSuor: { nPortas: number; W_porta: number } | null;
  FS: number;
  tOp_h: number;
  ventiladores: { modo: 'estimado' } | { modo: 'catalogo'; W: number; h: number };
  selecao: { dtProjetoK: number; dtCatalogoK: number; tAmbCondC: number; ctoaK: number; fluido: string; wElet_kW?: number };
}

export interface VidroConferido { superficie: string; vidro: TipoVidro; r: ResultadoVidro }

export interface ResultadoAdega {
  ok: boolean;
  volumeM3: number;
  areaPisoM2: number;
  dentro: EstadoAr | null;
  sala: EstadoAr | null;
  rua: EstadoAr | null;
  superficies: ResultadoSuperficie[];
  fechamento: ResultadoFechamento | null;
  qReq_W: number;
  wPorM3: number;
  paredesDeVidro: boolean;
  shr: number;
  umidade: AguaDaAdega | null;
  vidros: VidroConferido[];
  inercia: { tau_h: number; subida6: number; subida12: number; subida24: number; horasAte: number; tLimite: number } | null;
  selecao: ResultadoSelecao | null;
  /** Sol pelo vidro, já dentro da carga. null = sem vidro no sol ou sem latitude (aviso vidro_sol). */
  sol: { itens: (SolVidro & { superficie: string })[]; total_kJ_dia: number } | null;
  avisos: Aviso[];
}

/** Faixas de conferência W/m³ (F-007 seção 3): sem vidro 36–47; com paredes de vidro 47–94. */
export const WM3_SEM_VIDRO: [number, number] = [36, 47];
export const WM3_COM_VIDRO: [number, number] = [47, 94];

function resistencia(s: SuperficieAdega): ResistenciaSuperficial {
  const rua = s.lado === 'rua-sombra' || s.lado === 'rua-sol';
  if (s.elemento === 'piso') return s.lado === 'solo' ? 'piso-ascendente' : 'piso-interno';
  if (s.elemento === 'teto') return rua ? 'teto-descendente' : 'teto-interno';
  return rua ? 'parede-externa' : 'divisoria-interna';
}

/** Camadas de cada tipo de construção. Alvenaria: tijolo 14 cm + reboco 2 × 2 cm + isolante. Laje: concreto 10 cm + isolante. */
export function construcaoOpaca(s: SuperficieAdega): Construcao {
  const iso = { materialId: s.isolante, espessuraM: s.espessuraMm / 1000 };
  const r = resistencia(s);
  if (s.construcao === 'u') return { tipo: 'u-manual', uWm2K: s.uManual };
  if (s.construcao === 'painel') return { tipo: 'camadas', camadas: [iso], resistencia: r, pontesTermicas: true };
  if (s.construcao === 'alvenaria')
    return { tipo: 'camadas', resistencia: r, pontesTermicas: true, camadas: [
      { materialId: 'ARGAMASSA', espessuraM: 0.02 }, { materialId: 'TIJOLO_CERAMICO', espessuraM: 0.14 }, { materialId: 'ARGAMASSA', espessuraM: 0.02 }, iso] };
  return { tipo: 'camadas', resistencia: r, pontesTermicas: true, camadas: [{ materialId: 'CONCRETO', espessuraM: 0.1 }, iso] };
}

function arDoLado(s: SuperficieAdega, sala: EstadoAr, rua: EstadoAr): { t: number; ur: number } {
  if (s.lado === 'sala') return { t: sala.tbsC, ur: sala.urPct };
  if (s.lado === 'rua-sombra' || s.lado === 'rua-sol') return { t: rua.tbsC, ur: rua.urPct };
  if (s.lado === 'solo') return { t: rua.tbuC, ur: 100 };
  return { t: s.tOutroC, ur: sala.urPct };
}

const estado = (a: Ar, alt: number): EstadoAr | null => {
  try { return estadoAr({ tbsC: a.tC, umidade: { tipo: 'UR', urPct: a.urPct }, altitudeM: alt }); } catch { return null; }
};

export function calcularAdega(p: ProjetoAdega): ResultadoAdega {
  const avisos: Aviso[] = [];
  const V = p.dim.c * p.dim.l * p.dim.a;
  const Apiso = p.dim.c * p.dim.l;
  const vazio: ResultadoAdega = {
    ok: false, volumeM3: V, areaPisoM2: Apiso, dentro: null, sala: null, rua: null, superficies: [], fechamento: null,
    qReq_W: NaN, wPorM3: NaN, paredesDeVidro: false, shr: NaN, umidade: null, vidros: [], inercia: null, selecao: null, sol: null, avisos,
  };
  if (![p.dim.c, p.dim.l, p.dim.a].every((x) => x > 0)) avisos.push(erro('dim', 'Informe comprimento, largura e altura internos.'));
  const dentro = estado({ tC: p.ti_C, urPct: p.ur_pct }, p.altitudeM);
  const sala = estado(p.sala, p.altitudeM);
  const rua = estado(p.rua, p.altitudeM);
  if (!dentro) avisos.push(erro('ar_dentro', 'Confira a temperatura e a umidade da adega.'));
  if (!sala) avisos.push(erro('ar_sala', 'Confira a temperatura e a umidade do ambiente vizinho.'));
  if (!rua) avisos.push(erro('ar_rua', 'Confira a temperatura e a umidade da rua.'));
  avisos.push(...conferirMicroclima(p.uso, p.ti_C, p.ur_pct));
  if (avisos.some((a) => a.nivel === 'erro') || !dentro || !sala || !rua) return { ...vazio, dentro, sala, rua };

  // Q_1: parte opaca e vidro de cada superfície.
  const sups: Superficie[] = [];
  const sois: (SolVidro & { superficie: string })[] = [];
  for (const s of p.superficies) {
    const lado = arDoLado(s, sala, rua);
    const solar = s.lado === 'rua-sol' ? DELTA_SOLAR[s.cor][s.elemento === 'teto' ? 'telhado' : s.orientacao] : 0;
    const vid = s.elemento === 'piso' ? 0 : Math.max(0, s.vidroM2 || 0);
    if (vid > s.areaM2) avisos.push(erro('vidro_area', `${s.nome}: a área de vidro passa da área da superfície.`));
    sups.push({ id: s.id, nome: s.nome, areaM2: Math.max(0, s.areaM2 - vid), construcao: construcaoOpaca(s), teC: lado.t, deltaSolarK: solar });
    if (vid > 0) {
      // O Δt solar é da superfície opaca; a radiação que atravessa o vidro entra na parcela 'solar'.
      sups.push({ id: `${s.id}-vidro`, nome: `${s.nome} (vidro)`, areaM2: vid, construcao: { tipo: 'vidro', vidro: s.vidro }, teC: lado.t, deltaSolarK: 0 });
      if (s.lado === 'rua-sol') {
        if (s.fatorSolar !== undefined && !(s.fatorSolar >= 0 && s.fatorSolar <= 1)) avisos.push(erro('fator_solar', `${s.nome}: o fator solar do vidro vai de 0 a 1 (70% é 0,70).`));
        if (p.latitude !== undefined) sois.push({ superficie: s.nome, ...solNoVidro({ areaM2: vid, vidro: s.vidro, fsManual: s.fatorSolar, latitude: p.latitude, altitudeM: p.altitudeM, face: s.elemento === 'teto' ? 'telhado' : s.orientacao }) });
        else avisos.push(aviso('vidro_sol', `${s.nome}: vidro com sol direto, e falta o local. Escolha a cidade ou use o GPS: sem isso o sol não entra na carga, e ele pode passar de todo o resto.`));
      }
    }
  }
  if (avisos.some((a) => a.nivel === 'erro')) return { ...vazio, dentro, sala, rua };
  const tr = calcularTransmissao(sups, p.ti_C);
  const pisoSolo = p.superficies.find((s) => s.elemento === 'piso' && s.lado === 'solo');
  if (pisoSolo && rua.tbuC < p.ti_C)
    avisos.push(aviso('SOLO_MAIS_FRIO_QUE_CAMARA', `O solo (bulbo úmido da rua, ${fmt(rua.tbuC, 1)} °C) está mais frio que a adega: o piso perde calor e foi considerado 0.`));

  // Q_2.
  const inf = p.infiltracao.metodo === 'trocas'
    ? infiltracaoTrocas({ volumeM3: V, uso: p.infiltracao.uso, nManual: p.infiltracao.nManual, fora: sala, dentro })
    : infiltracaoPortas({ portas: p.infiltracao.portas, fora: sala, dentro });

  // Q_3: garrafas (trava T12: só por aqui).
  const garrafas: ResultadoParcela = calcularReposicao({ n: p.garrafas.reposicaoDia, formato: p.garrafas.formato, tEnt_C: p.garrafas.tEnt_C, ti_C: p.ti_C, pullDown_h: p.garrafas.pullDown_h });

  const totalSol = sois.reduce((x, i) => x + i.kJ_dia, 0);
  const sol = sois.length ? { itens: sois, total_kJ_dia: totalSol } : null;
  const parcelaSol: ResultadoParcela[] = sol ? [{ id: 'solar', nome: 'Sol pelo vidro', kJ_dia: totalSol, latente_kJ_dia: 0, avisos: [],
    memoria: sois.map((i) => `${i.superficie}: 3,6 × área × fator solar ${fmt(i.fs, 2)} × ${fmt(i.H_Wh_m2, 0)} Wh/m²·dia = ${fmt(i.kJ_dia, 0)} kJ/dia`) }] : [];

  const equip = p.equipamentos.W > 0 ? [{ caso: 'B' as const, nome: 'equipamentos dentro da adega', P_eixo_W: p.equipamentos.W, h: p.equipamentos.h }] : [];
  const fech = calcularFechamento({
    perfil: 'adega', ti_C: p.ti_C, FS: p.FS,
    Q1_kJ_dia: tr.parcela, Q2_kJ_dia: inf.parcela, extras: [garrafas, ...parcelaSol],
    internas: {
      pessoas: { modelo: 'adega', n: p.pessoas.n, h: p.pessoas.h, atividade: p.pessoas.atividade },
      iluminacao: { tipo: 'led', W_m2: p.iluminacao.W_m2, area_m2: Apiso, h: p.iluminacao.h },
      motores: equip,
      antiSuor: p.antiSuor ? { nPortas: p.antiSuor.nPortas, W_porta: p.antiSuor.W_porta, congelado: false } : undefined,
    },
    ventiladores: p.ventiladores.modo === 'estimado' ? { modo: 'estimado' } : { modo: 'catalogo', P_total_W: p.ventiladores.W, h_ligado: p.ventiladores.h },
    degelo: { abordagem: 'implicita', tOp_h: p.tOp_h },
  });
  avisos.push(...fech.avisos);
  const base = { ...vazio, dentro, sala, rua, superficies: tr.superficies, fechamento: fech, sol };
  if (!fech.ok || fech.qReq_kW === null) return base;

  const qReq = fech.qReq_kW;
  const qW = qReq * 1000;

  // Conferência W/m³.
  const wm3 = qW / V;
  // "Com paredes de vidro": vidro em pelo menos 20% da área das paredes (uma porta de vidro sozinha não muda a faixa).
  const areaParedes = p.superficies.filter((s) => s.elemento === 'parede').reduce((x, s) => x + s.areaM2, 0);
  const areaVidro = p.superficies.reduce((x, s) => x + (s.elemento === 'piso' ? 0 : Math.max(0, s.vidroM2 || 0)), 0);
  const paredesDeVidro = areaParedes > 0 && areaVidro / areaParedes >= 0.2;
  const [a, b] = paredesDeVidro ? WM3_COM_VIDRO : WM3_SEM_VIDRO;
  if (wm3 < a || wm3 > b)
    avisos.push(aviso('wm3', `${fmt(wm3, 0)} W/m³: o esperado para adega ${paredesDeVidro ? 'com paredes de vidro' : 'bem isolada'} é de ${a} a ${b} W/m³. ${sol ? 'O sol pelo vidro explica parte da diferença. ' : ''}Confira as entradas (só conferência, o cálculo vale).`));

  // SHR da carga; água e calor sensível do dia para o balanço de umidade.
  const sl = fech.divisaoSensivelLatente;
  const S_W = (sl?.S_kW ?? qReq) * 1000;
  const L_W = (sl?.L_kW ?? 0) * 1000;
  const shr = S_W / (S_W + L_W);
  const latente = (x: ResultadoParcela) => x.latente_kJ_dia ?? 0;
  const umidade: AguaDaAdega = {
    ar_kg_dia: inf.arSeco_kg_dia * (sala.wKgKg - dentro.wKgKg),
    pessoas_kg_dia: fech.parcelas.filter((x) => x.id !== 'infiltracao').reduce((s, x) => s + latente(x), 0) / H_FG,
    sensivel_kJ_dia: fech.Q24h_kJ_dia - fech.parcelas.reduce((s, x) => s + latente(x), 0),
  };

  // Vidros.
  const vidros: VidroConferido[] = [];
  for (const s of p.superficies) {
    if (s.elemento === 'piso' || !(s.vidroM2 > 0) || s.lado === 'solo') continue;
    const lado = arDoLado(s, sala, rua);
    try {
      vidros.push({ superficie: s.nome, vidro: s.vidro, r: verificarCondensacao({ vidro: s.vidro, tInt_C: p.ti_C, tExt_C: lado.t, urExtPct: lado.ur, altitudeM: p.altitudeM }) });
    } catch { /* lado sem umidade válida: sem verificação */ }
  }
  for (const v of vidros) if (v.r.resultado === 'condensa') avisos.push(aviso('vidro_sua', `${v.superficie}: ${v.r.texto}`));
  if (p.ti_C < 10 && vidros.length > 0) avisos.push(aviso('vidro_frio', 'Adega abaixo de 10 °C com vidro: confira se precisa de vidro aquecido.'));

  // Inércia (garrafas em estoque).
  let ine: ResultadoAdega['inercia'] = null;
  if (p.garrafas.estoque > 0) {
    avisos.push(...conferirDensidade(p.garrafas.estoque, V));
    const dtSala = sala.tbsC - p.ti_C;
    const uaInf = dtSala > 0 && Number.isFinite(inf.qSensivelW) ? inf.qSensivelW / dtSala : 0;
    const ua = tr.uaWK + uaInf;
    if (ua > 0 && dtSala > 0) {
      const C = p.garrafas.estoque * GARRAFAS[p.garrafas.formato].c;
      const i = inercia({ cTotal_kJ_K: C, ua_W_K: ua, t0_C: p.ti_C, tAmb_C: sala.tbsC });
      const tLim = p.ti_C + 2;
      ine = { tau_h: i.tau_h, subida6: i.tempAposHoras(6) - p.ti_C, subida12: i.tempAposHoras(12) - p.ti_C, subida24: i.tempAposHoras(24) - p.ti_C, horasAte: i.horasAte(tLim), tLimite: tLim };
    }
  }

  const sel = selecionar({ qReq_kW: qReq, perfil: 'adega', ti_C: p.ti_C, altitudeM: p.altitudeM, ...p.selecao });

  return {
    ...base, ok: true, qReq_W: qW, wPorM3: wm3, paredesDeVidro, shr, umidade, vidros, inercia: ine, selecao: sel, avisos,
  };
}
