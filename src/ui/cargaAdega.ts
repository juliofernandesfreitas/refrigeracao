/**
 * Estado da tela Consulta › Carga térmica (adega): os campos como texto, o padrão, a gravação local
 * e a conversão para o projeto do motor (src/core/adega/cargaAdega.ts).
 */
import { calcularAdega, type ProjetoAdega, type ResultadoAdega, type LadoAdega, type TipoConstrucao, type SuperficieAdega } from '../core/adega/cargaAdega';
import type { UsoAdega } from '../core/adega/microclima';
import { MICROCLIMA_ADEGA } from '../core/adega/microclima';
import type { FormatoGarrafa } from '../core/adega/garrafas';
import { TROCAS_AR, estadoAr, type AtividadeAdega, type CorSuperficie, type MaterialId, type Orientacao, type ProtecaoPorta, type TipoVidro, type UsoCamara, type Aviso } from '../core/cargaTermica';
import type { Cidade } from '../core/adega/clima';
import { fmt, lerNumero } from './campos';
import { grandeDemais, lerContagem, lerInteiro, trecho } from './numeros';

export const CHAVE_CARGA_ADEGA = 'refrigeracao.cargaAdega.v1';

export type IdSuperficie = 'frente' | 'fundo' | 'esquerda' | 'direita' | 'teto' | 'piso';

export interface SuperficieForm {
  id: IdSuperficie;
  lado: LadoAdega;
  orientacao: Orientacao;
  cor: CorSuperficie;
  tOutro: string;
  construcao: TipoConstrucao;
  isolante: MaterialId;
  espessura: string;
  uManual: string;
  /** '' = calculada pelas medidas. */
  area: string;
  vidroM2: string;
  /** A parede inteira é de vidro: a área acompanha as medidas. */
  vidroTodo: boolean;
  vidro: TipoVidro;
  /** Fator solar do fabricante; '' = valor de referência. */
  fatorSolar: string;
}

export interface FormAdega {
  modo: 'rapido' | 'completo';
  /** Campos que o técnico preencheu ou confirmou ("c", "portas.passagens", "sup.frente.vidro"). O resto é assumido. */
  informados: string[];
  /** De onde vieram a rua, a altitude e a latitude: "Curitiba" ou "Curitiba, a 12 km (GPS)". */
  local: string;
  /** '' = a altitude de Mais › Equipamento e local. */
  altitude: string;
  latitude: string;
  /** O ar-condicionado da sala fica ligado o dia todo? '' = ainda não respondeu. */
  arSala: '' | 'ligado' | 'desligado';
  /** Nome do cliente ou do local, para a conferência e o relatório. */
  nome: string;
  uso: UsoAdega;
  ti: string; ur: string;
  c: string; l: string; a: string;
  salaT: string; salaUr: string;
  ruaT: string; ruaUr: string;
  superficies: SuperficieForm[];
  metodo: 'auto' | 'trocas' | 'portas';
  usoPorta: UsoCamara;
  nManual: string;
  portas: { qtd: string; largura: string; altura: string; passagens: string; tempo: string; minutos: string; protecao: ProtecaoPorta };
  repDia: string; formato: FormatoGarrafa; tEnt: string; pullDown: string; estoque: string;
  pessoasN: string; pessoasH: string; atividade: AtividadeAdega;
  luzWm2: string; luzH: string;
  equipW: string; equipH: string;
  antiSuor: boolean; antiSuorPortas: string; antiSuorW: string;
  fs: string; tOp: string;
  ventModo: 'estimado' | 'catalogo'; ventW: string; ventH: string;
  dtProj: string; dtCat: string; tAmbCond: string; ctoa: string; fluido: string; wElet: string;
  /** Equipamento que o técnico tem ou vai usar, só para o balanço de umidade: SHR e capacidades (W). '' = não informado. */
  climShr: string; climQs: string; climQl: string;
}

export const NOMES_SUPERFICIE: Record<IdSuperficie, string> = {
  frente: 'Parede da porta', fundo: 'Parede do fundo', esquerda: 'Parede esquerda', direita: 'Parede direita', teto: 'Teto', piso: 'Piso',
};

const sup = (id: IdSuperficie, extra: Partial<SuperficieForm> = {}): SuperficieForm => ({
  id, lado: 'sala', orientacao: 'N', cor: 'clara', tOutro: '', construcao: 'painel', isolante: 'PUR', espessura: '75',
  uManual: '', area: '', vidroM2: '', vidroTodo: false, vidro: 'lowe_argonio', fatorSolar: '', ...extra,
});

export const FORM_PADRAO: FormAdega = {
  modo: 'rapido', informados: [], local: '', altitude: '', latitude: '', arSala: '', nome: '',
  uso: 'guarda', ti: '', ur: '',
  c: '', l: '', a: '',
  salaT: '25', salaUr: '60',
  ruaT: '32', ruaUr: '50',
  superficies: [sup('frente'), sup('fundo'), sup('esquerda'), sup('direita'), sup('teto'), sup('piso', { lado: 'solo', construcao: 'laje', isolante: 'XPS', espessura: '50' })],
  metodo: 'auto', usoPorta: 'normal', nManual: '',
  portas: { qtd: '1', largura: '0,8', altura: '2,1', passagens: '20', tempo: '15', minutos: '0', protecao: 'nenhuma' },
  repDia: '0', formato: '750_padrao', tEnt: '', pullDown: '24', estoque: '',
  pessoasN: '1', pessoasH: '0,5', atividade: 'em_pe',
  luzWm2: '4', luzH: '2',
  equipW: '0', equipH: '24',
  antiSuor: false, antiSuorPortas: '1', antiSuorW: '50',
  fs: '10', tOp: '20',
  ventModo: 'estimado', ventW: '', ventH: '24',
  dtProj: '8', dtCat: '8', tAmbCond: '', ctoa: '11', fluido: 'R-134a', wElet: '',
  climShr: '', climQs: '', climQl: '',
};

export function lerFormAdega(txt: string | null): FormAdega {
  if (!txt) return FORM_PADRAO;
  try {
    const o = JSON.parse(txt) as Partial<FormAdega>;
    if (typeof o !== 'object' || o === null || Array.isArray(o)) return FORM_PADRAO;
    const sups = Array.isArray(o.superficies) && o.superficies.length === 6
      ? o.superficies.map((s, i) => ({ ...FORM_PADRAO.superficies[i], ...s, id: FORM_PADRAO.superficies[i].id }))
      : FORM_PADRAO.superficies;
const f: FormAdega = { ...FORM_PADRAO, ...o, portas: { ...FORM_PADRAO.portas, ...(o.portas ?? {}) }, superficies: sups };
    if (Array.isArray(o.informados)) return f;
    // Gravado por versão anterior: o que difere do padrão foi o técnico que preencheu.
    if (f.metodo === 'trocas' && !f.nManual) f.metodo = 'auto';
    const informados = camposMudados(FORM_PADRAO, f);
    return { ...f, informados, modo: informados.length ? 'completo' : 'rapido' };
  } catch {
    return FORM_PADRAO;
  }
}

/** Área automática pelas medidas internas (m²). */
export function areaAutomatica(id: IdSuperficie, c: number, l: number, a: number): number {
  if (id === 'frente' || id === 'fundo') return c * a;
  if (id === 'esquerda' || id === 'direita') return l * a;
  return c * l;
}

const n = (s: string, padrao = NaN) => lerNumero(s) ?? padrao;
/** Quantidade: vazio usa o padrão; o que não se entende vira NaN, e `errosDeQuantidade` barra o resultado. */
const qt = (s: string, padrao: number, ler = lerInteiro) => (s.trim() === '' ? padrao : ler(s) ?? NaN);

/**
 * Limite do aplicativo, não de norma: cada porta vira um item em memória, refeito a cada variação da faixa.
 * 100 fica muito acima de qualquer adega e custa quase nada; acima disso é erro de digitação.
 */
export const MAX_PORTAS = 100;
const portasValidas = (s: string): number | undefined => {
  const q = qt(s, 1);
  return q <= MAX_PORTAS ? q : undefined; // NaN não passa na comparação
};

/** Aviso do campo "Portas iguais". */
export function avisoDePortas(s: string): string | undefined {
  if (portasValidas(s) !== undefined) return undefined;
  return lerInteiro(s) !== undefined || grandeDemais(s) ? `“${trecho(s)}” é grande demais: o limite do aplicativo é ${MAX_PORTAS} portas.` : `“${trecho(s)}” não é um número inteiro.`;
}

/** Quantidades escritas de um jeito que não dá para entender. Campo fora de uso não conta. */
export function errosDeQuantidade(f: FormAdega): Aviso[] {
  const portas = metodoDoAr(f) === 'portas';
  const campos: [string, string, boolean, typeof lerInteiro][] = [
    ['Total guardado', f.estoque, true, lerInteiro], ['Entram por dia', f.repDia, true, lerInteiro], ['Pessoas', f.pessoasN, true, lerInteiro],
    ['Portas iguais', f.portas.qtd, portas, portasValidas], ['Aberturas por dia', f.portas.passagens, portas, lerContagem], ['Portas com anti-suor', f.antiSuorPortas, f.antiSuor, lerInteiro],
  ];
  return campos.filter(([, v, usado, ler]) => usado && v.trim() !== '' && ler(v) === undefined)
    .map(([nome, v, , ler]) => ({
      nivel: 'erro', codigo: 'quantidade',
      texto: `${nome}: ${ler === portasValidas ? avisoDePortas(v) : grandeDemais(v) ? `“${trecho(v)}” é grande demais. Confira o número.` : `não entendi “${trecho(v)}”. Digite como 1000 ou 1.000.`}`,
    }));
}

/** A conta do formulário. Com quantidade inválida ela nem começa: nada é arredondado, cortado nem zerado por conta própria. */
export function calcularFormulario(f: FormAdega, altitudeM: number): ResultadoAdega {
  const erros = errosDeQuantidade(f);
  if (!erros.length) return calcularAdega(paraProjeto(f, altitudeM));
  return {
    ok: false, volumeM3: NaN, areaPisoM2: NaN, dentro: null, sala: null, rua: null, superficies: [], fechamento: null, qReq_W: NaN, wPorM3: NaN,
    paredesDeVidro: false, shr: NaN, umidade: null, vidros: [], inercia: null, selecao: null, sol: null, avisos: erros,
  };
}

/** Temperatura e umidade da adega: o digitado ou o padrão do uso. */
export function condicaoInterna(f: FormAdega): { t: number; ur: number } {
  const m = MICROCLIMA_ADEGA[f.uso];
  return { t: n(f.ti, m.tPadrao), ur: n(f.ur, m.urPadrao) };
}

/** Como o ar da porta é calculado. Automático: por aberturas se o técnico informou quantas, ou abaixo da tabela de volume. */
export function metodoDoAr(f: FormAdega): 'trocas' | 'portas' {
  if (f.metodo !== 'auto') return f.metodo;
  const v = n(f.c) * n(f.l) * n(f.a);
  return f.informados.includes('portas.passagens') || v < TROCAS_AR[0].v ? 'portas' : 'trocas';
}

export function paraProjeto(f: FormAdega, altitudeM: number): ProjetoAdega {
  const { t, ur } = condicaoInterna(f);
  const c = n(f.c), l = n(f.l), a = n(f.a);
  const areaDe = (s: SuperficieForm) => n(s.area, areaAutomatica(s.id, c, l, a));
  const superficies: SuperficieAdega[] = f.superficies.map((s) => ({
    id: s.id, nome: NOMES_SUPERFICIE[s.id], elemento: s.id === 'teto' ? 'teto' : s.id === 'piso' ? 'piso' : 'parede',
    areaM2: areaDe(s), lado: s.lado, orientacao: s.orientacao, cor: s.cor,
    tOutroC: n(s.tOutro), construcao: s.construcao, isolante: s.isolante, espessuraMm: n(s.espessura),
    uManual: n(s.uManual), vidroM2: s.vidroTodo && s.id !== 'piso' ? areaDe(s) : n(s.vidroM2, 0), vidro: s.vidro,
    ...(lerNumero(s.fatorSolar) !== undefined ? { fatorSolar: lerNumero(s.fatorSolar) } : {}),
  }));
  const p = f.portas;
  // A lista de portas só existe no método por aberturas. Quantidade inválida vira uma porta sem medida, que o núcleo recusa.
  const porAberturas = metodoDoAr(f) === 'portas';
  const validas = porAberturas ? portasValidas(p.qtd) : 0;
  const qtd = validas ?? 1;
  const portas = Array.from({ length: qtd }, (_, i) => ({
    nome: qtd > 1 ? `Porta ${i + 1}` : 'Porta', larguraM: validas === undefined ? NaN : n(p.largura), alturaM: n(p.altura),
    passagensDia: qt(p.passagens, NaN, lerContagem), tempoPassagemS: n(p.tempo), minutosAbertaDia: n(p.minutos, 0), protecao: p.protecao,
  }));
  const salaT = n(f.salaT);
  const wElet = lerNumero(f.wElet);
  const nManual = lerNumero(f.nManual);
  return {
    uso: f.uso, ti_C: t, ur_pct: ur, altitudeM: n(f.altitude, altitudeM), ...(lerNumero(f.latitude) !== undefined ? { latitude: lerNumero(f.latitude) } : {}),
    dim: { c, l, a },
    sala: { tC: salaT, urPct: n(f.salaUr) },
    rua: { tC: n(f.ruaT), urPct: n(f.ruaUr) },
    superficies,
    infiltracao: !porAberturas
      ? { metodo: 'trocas', uso: f.usoPorta, ...(nManual !== undefined ? { nManual } : {}) }
      : { metodo: 'portas', portas },
    garrafas: { reposicaoDia: qt(f.repDia, 0), formato: f.formato, tEnt_C: n(f.tEnt, salaT), pullDown_h: n(f.pullDown, 24), estoque: qt(f.estoque, 0) },
    pessoas: { n: qt(f.pessoasN, 0), h: n(f.pessoasH, 0), atividade: f.atividade },
    iluminacao: { W_m2: n(f.luzWm2, 0), h: n(f.luzH, 0) },
    equipamentos: { W: n(f.equipW, 0), h: n(f.equipH, 24) },
    antiSuor: f.antiSuor ? { nPortas: qt(f.antiSuorPortas, 1), W_porta: n(f.antiSuorW) } : null,
    FS: n(f.fs, 10) / 100,
    tOp_h: n(f.tOp, 20),
    ventiladores: f.ventModo === 'estimado' ? { modo: 'estimado' } : { modo: 'catalogo', W: n(f.ventW), h: n(f.ventH, 24) },
    selecao: {
      dtProjetoK: n(f.dtProj, 8), dtCatalogoK: n(f.dtCat, 8), tAmbCondC: n(f.tAmbCond, n(f.ruaT)), ctoaK: n(f.ctoa, 11), fluido: f.fluido,
      ...(wElet !== undefined ? { wElet_kW: wElet / 1000 } : {}),
    },
  };
}

// ------------------------------------------------------------------ Informado × assumido

const SEM_MARCA = new Set(['modo', 'informados', 'superficies', 'portas', 'local', 'nome']);

/** Campos com valor diferente entre os dois formulários. */
export function camposMudados(a: FormAdega, b: FormAdega): string[] {
  const r: string[] = [];
  const comparar = (x: object, y: object, prefixo: string, fora?: Set<string>) => {
    for (const k of Object.keys(y)) if (!fora?.has(k) && (x as Record<string, unknown>)[k] !== (y as Record<string, unknown>)[k]) r.push(prefixo + k);
  };
  comparar(a, b, '', SEM_MARCA);
  comparar(a.portas, b.portas, 'portas.');
  b.superficies.forEach((s, i) => comparar(a.superficies[i], s, `sup.${s.id}.`));
  return r;
}

/** Junta a mudança feita pelo técnico e marca os campos que mudaram como informados. */
export function informar(f: FormAdega, m: Partial<FormAdega>, confirmar: string[] = []): FormAdega {
  const novo = { ...f, ...m };
  return { ...novo, informados: [...new Set([...f.informados, ...camposMudados(f, novo), ...confirmar])] };
}

export const foiInformado = (f: FormAdega, campo: string) => f.informados.includes(campo);

// ------------------------------------------------------------------ Local e sala

/** Sem ar-condicionado o dia todo, a sugestão é a sala na condição da rua, até o técnico confirmar ou medir. */
function acertarSala(f: FormAdega): FormAdega {
  if (f.arSala !== 'desligado') return f;
  return { ...f, ...(foiInformado(f, 'salaT') ? {} : { salaT: f.ruaT }), ...(foiInformado(f, 'salaUr') ? {} : { salaUr: f.ruaUr }) };
}

export function responderArSala(f: FormAdega, arSala: 'ligado' | 'desligado'): FormAdega {
  const g = { ...f, arSala, informados: [...new Set([...f.informados.filter((x) => x !== 'salaT' && x !== 'salaUr'), 'arSala'])] };
  return arSala === 'ligado' ? { ...g, salaT: FORM_PADRAO.salaT, salaUr: FORM_PADRAO.salaUr } : acertarSala(g);
}

export function aplicarCidade(f: FormAdega, cid: Cidade, gps?: { lat: number; altitudeM: number | null; km: number }): FormAdega {
  const e = estadoAr({ tbsC: cid.tbs, umidade: { tipo: 'TBU', tbuC: cid.tbu }, altitudeM: cid.alt });
  return acertarSala({
    ...f, ruaT: fmt(cid.tbs, 1), ruaUr: fmt(e.urPct, 0),
    altitude: fmt(gps?.altitudeM ?? cid.alt, 0), latitude: fmt(gps?.lat ?? cid.lat, 2),
    local: gps ? `${cid.nome}, a ${fmt(gps.km, 0)} km (GPS)` : cid.nome,
    informados: f.informados.filter((x) => !['ruaT', 'ruaUr', 'altitude', 'latitude'].includes(x)),
  });
}
