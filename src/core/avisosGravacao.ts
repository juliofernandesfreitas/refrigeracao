/**
 * Verificação a cada 5 minutos da gravação dos instrumentos: olha as leituras dos últimos 5 minutos
 * e aponta os possíveis problemas do sistema (pelo manifold e pelo vacuômetro) e dos próprios instrumentos.
 * São sinais para o técnico conferir, não um laudo.
 */
import type { Leituras } from './diagnostico';
import { diagnosticarContestado, medirSemDiagnostico, type Contestacao, type DiagnosticoContestado } from './contestacao';
import type { Perfil, TipoCompressor } from './perfis';
import { avisoDoFluido, fluidoDaConta, nomeDoGas } from './fluidoManifold';
import type { Gravacao, PontoManifold, PontoVacuometro } from './gravacao';

/** De quanto em quanto tempo a gravação é verificada. */
export const INTERVALO_VERIFICACAO_S = 5 * 60;

export type NivelAviso = 'problema' | 'atencao' | 'ok';

/**
 * De onde vem o aviso. 'operacional' = alarmes e limites (golpe de líquido, descarga quente, conexão, vácuo, faixas de SA e SR).
 * 'diagnostico' = sugestão do motor de hipóteses de falha. Avisos guardados antes desta separação não têm o campo: contam como operacionais.
 */
export type OrigemAviso = 'operacional' | 'diagnostico';

export interface ItemAviso {
  nivel: NivelAviso;
  instrumento: 'manifold' | 'vacuometro';
  texto: string;
  origem?: OrigemAviso;
}

export interface Verificacao {
  /** Segundos desde o início da gravação. */
  t: number;
  itens: ItemAviso[];
}

/** O que a conta do diagnóstico precisa saber do sistema (vem da configuração do app). */
export interface ContextoVerificacao {
  /** Gás escolhido no app (id da tabela). */
  fluido: string;
  /** O gás do app foi escolhido à mão e vale no lugar do que está no manifold. */
  fluidoManual?: boolean;
  perfil: Perfil;
  compressor: TipoCompressor;
  altitude: number;
  /** O que o técnico contestou no Diagnóstico: as falhas descartadas não voltam nos avisos. */
  contestacao?: Contestacao | null;
  /**
   * Falso nos modos Instrumentação e Manual: o motor de hipóteses nem roda na verificação.
   * Os alarmes operacionais (SA e SR contra as faixas, golpe de líquido, descarga, conexão, vácuo) continuam.
   * Ausente = ligado (comportamento de sempre).
   */
  diagnostico?: boolean;
}

/** Diferença mínima entre alta e baixa (psi) para considerar o sistema funcionando. Abaixo disso: equalizado/parado. */
export const EQUALIZADO_PSI = 15;
/** Meta de vácuo usual (mícrons). */
const META_VACUO = 500;

const def = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v);
const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const n1 = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');

/** Quantas vezes a série ficou sem leitura por mais de 4 passos (a conexão caiu). */
function quedas(ts: number[], passo: number): number {
  let q = 0;
  for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > passo * 4) q++;
  return q;
}

function verificarManifold(pts: PontoManifold[], g: Gravacao, ctx: ContextoVerificacao, fim: number): ItemAviso[] {
  const itens: ItemAviso[] = [];
  const add = (nivel: NivelAviso, texto: string, origem: OrigemAviso = 'operacional') => itens.push({ nivel, instrumento: 'manifold', texto, origem });
  const baixa = pts.map((p) => p[1]).filter(def), alta = pts.map((p) => p[2]).filter(def);
  if (baixa.length === 0 && alta.length === 0) {
    add('atencao', 'O manifold está conectado mas não mandou pressão nos últimos 5 minutos. Confira as mangueiras e se o manifold está medindo.');
    return itens;
  }

  // Os próprios instrumentos.
  const q = quedas(pts.map((p) => p[0]), g.passo);
  if (q > 0) add('atencao', `A conexão com o manifold caiu ${q === 1 ? '1 vez' : `${q} vezes`} nestes 5 minutos. Deixe o celular mais perto do manifold.`);
  const semPincaBaixa = pts.every((p) => p[3] === null), semPincaAlta = pts.every((p) => p[4] === null);
  if (semPincaBaixa || semPincaAlta) {
    const qual = semPincaBaixa && semPincaAlta ? 'As duas pinças estão' : `A pinça de ${semPincaBaixa ? 'baixa' : 'alta'} está`;
    add('atencao', `${qual} sem leitura. Sem ${semPincaBaixa && semPincaAlta ? 'elas' : 'ela'} não dá para calcular ${semPincaBaixa && !semPincaAlta ? 'o superaquecimento' : !semPincaBaixa && semPincaAlta ? 'o sub-resfriamento' : 'o superaquecimento e o sub-resfriamento'}.`);
  }
  const avisoGas = avisoDoFluido(g.fluido, ctx);
  if (avisoGas === 'manual-diferente') {
    // Escolha consciente do técnico: fica registrada, sem virar alarme a cada 5 minutos.
    add('ok', `Contas com ${nomeDoGas(ctx.fluido)}, escolhido à mão. O manifold está em ${nomeDoGas(g.fluido!)}.`);
  } else if (avisoGas === 'desconhecido') {
    add('atencao', `O manifold está em ${g.fluido}, que o app não tem. As contas usam ${nomeDoGas(ctx.fluido)}, o fluido do app: confira qual gás está no sistema.`);
  } else if (avisoGas === 'app-diferente') {
    add('atencao', `O manifold está em ${nomeDoGas(g.fluido!)} e o app em ${nomeDoGas(ctx.fluido)}. Se o gás do sistema for outro, a saturação e o diagnóstico saem errados: confira qual gás está no sistema.`);
  }

  // Últimos 60 s: a "foto" de agora.
  const recentes = pts.filter((p) => p[0] >= fim - 60);
  const pb = media(recentes.map((p) => p[1]).filter(def).length ? recentes.map((p) => p[1]).filter(def) : baixa);
  const pa = media(recentes.map((p) => p[2]).filter(def).length ? recentes.map((p) => p[2]).filter(def) : alta);
  const equalizado = def(pb) && def(pa) && Math.abs(pa - pb) < EQUALIZADO_PSI;

  if (equalizado) {
    if (pb < 0 || pa < 0) {
      add('ok', 'O manifold está em vácuo (pressão abaixo da atmosfera). Acompanhe o vácuo pelo vacuômetro.');
      return itens;
    }
    // Sistema parado: só olha se a pressão está caindo (teste com nitrogênio ou vazamento).
    const p0 = pts[0][2] ?? pts[0][1], p1 = pts[pts.length - 1][2] ?? pts[pts.length - 1][1];
    const t0 = pts[0][4] ?? pts[0][3], t1 = pts[pts.length - 1][4] ?? pts[pts.length - 1][3];
    if (def(p0) && def(p1) && p0 > 30 && p0 - p1 >= Math.max(2, p0 * 0.01)) {
      const esfriou = def(t0) && def(t1) && t0 - t1 >= 2;
      add(esfriou ? 'atencao' : 'problema', `Sistema parado com a pressão caindo de ${n1(p0)} para ${n1(p1)} psig em 5 minutos.${esfriou ? ' A tubulação também esfriou, o que baixa a pressão: acompanhe mais um pouco.' : ' Sem a tubulação esfriar, é sinal de vazamento.'}`);
    } else {
      add('ok', `Alta e baixa equalizadas em ${n1(pa)} psig: o sistema está parado. O diagnóstico de funcionamento só vale com o compressor ligado.`);
    }
    return itens;
  }

  // Sistema funcionando: estabilidade.
  const faixaBaixa = Math.max(...baixa) - Math.min(...baixa);
  if (baixa.length > 3 && faixaBaixa > Math.max(5, Math.abs(pb) * 0.1)) {
    add('atencao', `A baixa variou de ${n1(Math.min(...baixa))} a ${n1(Math.max(...baixa))} psig nestes 5 minutos: o sistema ainda não estabilizou, ou a válvula de expansão está oscilando. Espere firmar antes de mexer na carga.`);
  }

  // Diagnóstico com a média do último minuto.
  const tb = recentes.map((p) => p[3]).filter(def), ta = recentes.map((p) => p[4]).filter(def);
  if (!def(pb) || !def(pa) || tb.length === 0 || ta.length === 0) return itens;
  const l: Leituras = {
    fluido: fluidoDaConta(g.fluido, ctx), unidade: 'psig', altitude: ctx.altitude, compressor: ctx.compressor,
    pBaixa: pb, pAlta: pa, tSuccao: media(tb), tLiquido: media(ta),
  };
  const comDiagnostico = ctx.diagnostico !== false;
  let d: DiagnosticoContestado;
  try { d = comDiagnostico ? diagnosticarContestado(ctx.perfil, l, ctx.contestacao) : medirSemDiagnostico(ctx.perfil, l); } catch { return itens; }
  const c = d.calculos;
  const numeros = `SA ${def(c.saTotal) ? `${n1(c.saTotal)} K` : '—'}, SR ${def(c.sr) ? `${n1(c.sr)} K` : '—'}`;
  if (!comDiagnostico) {
    // Só medição: as faixas do tipo de sistema são limites, não diagnóstico; nenhuma falha é sugerida.
    if (d.normal) add('ok', `${numeros}: dentro das faixas do tipo de sistema escolhido.`);
    else add('atencao', `${numeros}: fora das faixas do tipo de sistema escolhido.`);
  } else {
    // O que o técnico descartou no Diagnóstico não volta a ser sugerido; só é lembrado no fim.
    const descartadas = d.descartadas.length ? ` Descartada por você: ${d.descartadas.map((x) => x.falha.nome.split(' (')[0].toLowerCase()).join('; ')}.` : '';
    if (d.normal && d.hipoteses.length === 0) add('ok', `${numeros}: dentro das faixas do tipo de sistema escolhido.${descartadas}`);
    else if (d.hipoteses.length > 0) {
      const [h, ...outras] = d.hipoteses;
      const rotulo = h.confirmada ? 'Confirmado em campo' : 'Possível';
      add('problema', `${numeros}. ${rotulo}: ${h.falha.nome.charAt(0).toLowerCase()}${h.falha.nome.slice(1)}.${outras.length ? ` Também pode ser: ${outras.map((o) => o.falha.nome.split(' (')[0].toLowerCase()).join('; ')}.` : ''} ${h.falha.confirmar}${descartadas}`.trim(), 'diagnostico');
    } else add('atencao', `${numeros}: fora das faixas, sem uma falha clara. Confira as leituras no Diagnóstico.${descartadas}`, 'diagnostico');
  }
  // Alarmes de segurança (golpe de líquido, compressor quente). Os que dependem só do tipo de sistema ficam de fora.
  for (const a of d.alertas) {
    if (/^(Inverter|Sistema com reservatório|SA alvo)/.test(a.texto)) continue;
    add(a.nivel === 'critico' ? 'problema' : 'atencao', a.texto);
  }
  return itens;
}

function verificarVacuometro(pts: PontoVacuometro[], g: Gravacao, bateria: number | null): ItemAviso[] {
  const itens: ItemAviso[] = [];
  const add = (nivel: NivelAviso, texto: string) => itens.push({ nivel, instrumento: 'vacuometro', texto, origem: 'operacional' });
  const q = quedas(pts.map((p) => p[0]), g.passo);
  if (q > 0) add('atencao', `A conexão com o vacuômetro caiu ${q === 1 ? '1 vez' : `${q} vezes`} nestes 5 minutos. Deixe o celular mais perto.`);
  if (def(bateria) && bateria <= 20) add('atencao', `Bateria do vacuômetro em ${n0(bateria)}%. Troque antes de começar um teste longo.`);

  const v = pts.map((p) => p[1]);
  const validos = v.filter(def);
  if (validos.length === 0) {
    add('problema', 'O vácuo ficou acima de 20.000 mícrons nestes 5 minutos. Confira se a bomba está ligada, os registros abertos, as mangueiras apertadas e se não há vazamento grande.');
    return itens;
  }
  const primeiro = v.find(def)!, ultimo = [...v].reverse().find(def)!;
  const menor = Math.min(...validos);
  const agua = [...pts].reverse().find((p) => def(p[2]))?.[2];
  const ar = [...pts].reverse().find((p) => def(p[3]))?.[3];

  if (ultimo > menor * 1.2 && ultimo - menor >= 100) {
    add('problema', `O vácuo subiu de ${n0(menor)} para ${n0(ultimo)} mícrons. Com a bomba isolada: se subir e parar, é umidade; se continuar subindo sem parar, é vazamento. Se a bomba ainda está ligada, confira o óleo e as mangueiras.`);
  } else if (ultimo <= META_VACUO) {
    add('ok', `Vácuo em ${n0(ultimo)} mícrons, abaixo de ${META_VACUO}. Isole a bomba e faça o teste de decaimento (10 minutos).`);
  } else if (ultimo > 1000 && primeiro - ultimo < primeiro * 0.1) {
    const fervendo = def(agua) && def(ar) && agua < ar;
    add('atencao', `O vácuo está parado em torno de ${n0(ultimo)} mícrons.${fervendo ? ` Nessa pressão a água ferve a ${n1(agua!)} °C, abaixo do ar (${n1(ar!)} °C): pode ser umidade saindo do sistema, ou vazamento.` : ' Pode ser umidade, vazamento ou bomba fraca (óleo velho).'} Se não baixar, isole a bomba e veja se sobe.`);
  } else {
    add('ok', `Vácuo baixando: ${n0(primeiro)} → ${n0(ultimo)} mícrons nestes 5 minutos.`);
  }
  return itens;
}

/**
 * Verifica os últimos 5 minutos da gravação (até `fimS`, segundos desde o início).
 * `bateriaVacuometro`: última bateria do 552 (%), se conhecida.
 */
export function verificarGravacao(g: Gravacao, fimS: number, ctx: ContextoVerificacao, bateriaVacuometro: number | null = null): Verificacao {
  const desde = fimS - INTERVALO_VERIFICACAO_S;
  const m = g.manifold.filter((p) => p[0] > desde && p[0] <= fimS);
  const v = g.vacuometro.filter((p) => p[0] > desde && p[0] <= fimS);
  const itens = [
    ...(m.length > 0 ? verificarManifold(m, g, ctx, fimS) : []),
    ...(v.length > 0 ? verificarVacuometro(v, g, bateriaVacuometro) : []),
  ];
  return { t: Math.round(fimS), itens };
}

/** Quantos itens pedem atenção (problema ou atenção), de qualquer origem. */
export const problemasDe = (v: Verificacao | null | undefined) => (v ? v.itens.filter((i) => i.nivel !== 'ok').length : 0);

/** Sugestão do motor de diagnóstico (não é alarme). Avisos antigos, sem origem, contam como operacionais. */
export const ehDiagnostico = (i: ItemAviso) => i.origem === 'diagnostico';

/** Alarmes e limites: o que pede atenção e não vem do motor de diagnóstico. */
export const problemasOperacionais = (v: Verificacao | null | undefined) => (v ? v.itens.filter((i) => i.nivel !== 'ok' && !ehDiagnostico(i)).length : 0);

/** Sugestões do motor de diagnóstico que pedem conferência. */
export const sugestoesDeDiagnostico = (v: Verificacao | null | undefined) => (v ? v.itens.filter((i) => i.nivel !== 'ok' && ehDiagnostico(i)).length : 0);
