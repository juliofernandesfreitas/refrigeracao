/**
 * Histórico de equipamento: compara duas visitas (deltas de pressão, SA, SR, temperaturas e corrente) e
 * aponta tendências ao longo de várias visitas. Sem interface: recebe "retratos" simples de cada visita.
 */
import { UNIDADES, type UnidadePressao } from './unidades';

/** O que interessa de uma visita para comparar (monta-se a partir de um atendimento salvo ou das leituras de agora). */
export interface RetratoVisita {
  /** Instante da visita (ISO). */
  data: string;
  unidade: UnidadePressao;
  fluido: string;
  pBaixa: number | null;
  pAlta: number | null;
  tSuccao: number | null;
  tLiquido: number | null;
  corrente: number | null;
  /** Superaquecimento (K), como o app mostrou na hora. */
  sa: number | null;
  /** Sub-resfriamento (K). */
  sr: number | null;
  /** Falha mais provável; null se normal ou sem apontar. */
  falha: string | null;
  normal: boolean | null;
}

export type CampoDelta = 'pBaixa' | 'pAlta' | 'tSuccao' | 'tLiquido' | 'sa' | 'sr' | 'corrente';

export interface Delta {
  campo: CampoDelta;
  rotulo: string;
  unidade: string;
  antes: number | null;
  depois: number | null;
  /** depois − antes; null se faltou uma das duas leituras. */
  delta: number | null;
  /** Variação em % sobre o valor de antes (só para pressões e corrente). */
  percentual: number | null;
}

export type NivelAlerta = 'atencao' | 'info';

export interface Alerta {
  id: string;
  nivel: NivelAlerta;
  titulo: string;
  texto: string;
}

/** Limites a partir dos quais uma mudança entre visitas vira alerta. */
export const LIMITES = {
  /** Mudança de SA ou SR (K). */
  kelvin: 3,
  /** Mudança relativa de pressão (absoluta) ou de corrente. */
  relativo: 0.1,
  /** Temperatura de sucção/líquido (K). */
  temperatura: 4,
} as const;

const P_ATM = 101.325;

function fator(u: UnidadePressao): number {
  return UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;
}

/** Pressão do manômetro na unidade `de` para a unidade `para` (a conversão é linear, sem altitude). */
export function converterPressao(v: number, de: UnidadePressao, para: UnidadePressao): number {
  return (v * fator(de)) / fator(para);
}

const arredondar = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas;

const dif = (a: number | null, b: number | null) => (a === null || b === null ? null : arredondar(b - a));

/** Variação relativa sobre a pressão absoluta (kPa), que não distorce perto de zero como a do manômetro. */
function relativoPressao(antes: number, depois: number, unidade: UnidadePressao): number {
  const a = antes * fator(unidade) + P_ATM;
  const b = depois * fator(unidade) + P_ATM;
  return (b - a) / a;
}

/**
 * Deltas de `depois` em relação a `antes`. As pressões saem na unidade da visita mais nova.
 * `antes` e `depois` podem ter sido gravados em unidades diferentes: tudo é convertido.
 */
export function compararVisitas(antes: RetratoVisita, depois: RetratoVisita): Delta[] {
  const u = depois.unidade;
  const pAntes = (v: number | null) => (v === null ? null : converterPressao(v, antes.unidade, u));
  const linha = (campo: CampoDelta, rotulo: string, unidade: string, a: number | null, d: number | null, pressao = false, relativo = false): Delta => {
    let percentual: number | null = null;
    if (a !== null && d !== null) {
      if (pressao) percentual = relativoPressao(a, d, u);
      else if (relativo && a !== 0) percentual = (d - a) / a;
    }
    return { campo, rotulo, unidade, antes: a === null ? null : arredondar(a), depois: d, delta: dif(a, d), percentual: percentual === null ? null : arredondar(percentual, 3) };
  };
  return [
    linha('pBaixa', 'P. baixa', u, pAntes(antes.pBaixa), depois.pBaixa, true),
    linha('pAlta', 'P. alta', u, pAntes(antes.pAlta), depois.pAlta, true),
    linha('tSuccao', 'T. sucção', '°C', antes.tSuccao, depois.tSuccao),
    linha('tLiquido', 'T. líquido', '°C', antes.tLiquido, depois.tLiquido),
    linha('sa', 'SA', 'K', antes.sa, depois.sa),
    linha('sr', 'SR', 'K', antes.sr, depois.sr),
    linha('corrente', 'Corrente', 'A', antes.corrente, depois.corrente, false, true),
  ];
}

const sobe = (d: Delta | undefined, limite: number) => d?.delta != null && d.delta >= limite;
const desce = (d: Delta | undefined, limite: number) => d?.delta != null && d.delta <= -limite;
const subeP = (d: Delta | undefined) => d?.percentual != null && d.percentual >= LIMITES.relativo;
const desceP = (d: Delta | undefined) => d?.percentual != null && d.percentual <= -LIMITES.relativo;

const sinal = (v: number, casas = 1) => `${v > 0 ? '+' : ''}${v.toFixed(casas).replace('.', ',')}`;

/** Alertas de uma comparação entre duas visitas (a anterior e a mais nova). */
export function alertasDaComparacao(antes: RetratoVisita, depois: RetratoVisita): Alerta[] {
  const ds = compararVisitas(antes, depois);
  const d = (c: CampoDelta) => ds.find((x) => x.campo === c);
  const sa = d('sa'), sr = d('sr'), pb = d('pBaixa'), pa = d('pAlta'), corr = d('corrente');
  const out: Alerta[] = [];

  if (antes.fluido !== depois.fluido) {
    out.push({ id: 'fluido', nivel: 'info', titulo: 'Fluido diferente', texto: `A visita anterior usou ${antes.fluido} e esta usa ${depois.fluido}: compare as pressões com cuidado.` });
  }

  // Padrão de falta de fluido: baixa cai, SA sobe e SR cai.
  if (desceP(pb) && sobe(sa, LIMITES.kelvin) && desce(sr, LIMITES.kelvin)) {
    out.push({
      id: 'falta-fluido', nivel: 'atencao', titulo: 'Padrão de perda de fluido',
      texto: `Baixa ${sinal(pb!.percentual! * 100, 0)}%, SA ${sinal(sa!.delta!)} K e SR ${sinal(sr!.delta!)} K desde a visita anterior: procure vazamento.`,
    });
  } else {
    if (sobe(sa, LIMITES.kelvin)) out.push({ id: 'sa-sobe', nivel: 'atencao', titulo: 'Superaquecimento subiu', texto: `SA ${sinal(sa!.delta!)} K desde a visita anterior (de ${antes.sa?.toFixed(1).replace('.', ',')} para ${depois.sa?.toFixed(1).replace('.', ',')} K). Pode ser falta de fluido, restrição ou pouco ar no evaporador.` });
    if (desce(sa, LIMITES.kelvin)) out.push({ id: 'sa-desce', nivel: 'atencao', titulo: 'Superaquecimento caiu', texto: `SA ${sinal(sa!.delta!)} K desde a visita anterior. Risco de retorno de líquido: confira excesso de fluido e a expansão.` });
    if (desce(sr, LIMITES.kelvin)) out.push({ id: 'sr-desce', nivel: 'atencao', titulo: 'Sub-resfriamento caiu', texto: `SR ${sinal(sr!.delta!)} K desde a visita anterior: o líquido chega com menos folga (perda de fluido ou condensação pior).` });
    if (sobe(sr, LIMITES.kelvin)) out.push({ id: 'sr-sobe', nivel: 'atencao', titulo: 'Sub-resfriamento subiu', texto: `SR ${sinal(sr!.delta!)} K desde a visita anterior: possível excesso de fluido ou restrição na linha de líquido.` });
  }

  // Alta pressão e SR subindo juntos: condensação ruim ou excesso de carga.
  if (subeP(pa) && sobe(sr, LIMITES.kelvin)) {
    out.push({ id: 'alta-sr-sobem', nivel: 'atencao', titulo: 'Alta pressão e SR subindo', texto: `Alta ${sinal(pa!.percentual! * 100, 0)}% e SR ${sinal(sr!.delta!)} K: veja condensador sujo, ventilador fraco ou carga em excesso.` });
  } else if (subeP(pa)) {
    out.push({ id: 'alta-sobe', nivel: 'atencao', titulo: 'Alta pressão subiu', texto: `Alta ${sinal(pa!.percentual! * 100, 0)}% desde a visita anterior.` });
  }
  if (desceP(pb) && !out.some((a) => a.id === 'falta-fluido')) {
    out.push({ id: 'baixa-cai', nivel: 'atencao', titulo: 'Pressão de baixa caiu', texto: `Baixa ${sinal(pb!.percentual! * 100, 0)}% desde a visita anterior.` });
  }
  if (subeP(corr)) out.push({ id: 'corrente-sobe', nivel: 'atencao', titulo: 'Corrente subiu', texto: `Corrente ${sinal(corr!.percentual! * 100, 0)}% desde a visita anterior: compressor trabalhando mais forçado.` });

  if (antes.normal === true && depois.normal === false) {
    out.push({ id: 'degradou', nivel: 'atencao', titulo: 'Saiu das faixas', texto: `Estava dentro das faixas na visita anterior e agora aponta: ${depois.falha ?? 'fora das faixas'}.` });
  } else if (antes.normal === false && depois.normal === true) {
    out.push({ id: 'melhorou', nivel: 'info', titulo: 'Voltou às faixas', texto: 'Na visita anterior estava fora das faixas e agora está tudo dentro.' });
  } else if (antes.falha && depois.falha && antes.falha !== depois.falha) {
    out.push({ id: 'falha-mudou', nivel: 'info', titulo: 'Diagnóstico mudou', texto: `Antes: ${antes.falha}. Agora: ${depois.falha}.` });
  } else if (antes.falha && depois.falha && antes.falha === depois.falha) {
    out.push({ id: 'falha-repete', nivel: 'atencao', titulo: 'Mesma falha de novo', texto: `${depois.falha} aparece nas duas visitas: o problema não foi resolvido ou voltou.` });
  }
  return out;
}

/** Sequência estritamente na mesma direção, com o total acumulado pelo menos `minimo`. */
function tendencia(valores: (number | null)[], minimo: number): 'sobe' | 'desce' | null {
  const v = valores.filter((x): x is number => x !== null);
  if (v.length < 3) return null;
  let sobe = true, desce = true;
  for (let i = 1; i < v.length; i++) {
    if (!(v[i] > v[i - 1])) sobe = false;
    if (!(v[i] < v[i - 1])) desce = false;
  }
  const total = v[v.length - 1] - v[0];
  if (sobe && total >= minimo) return 'sobe';
  if (desce && -total >= minimo) return 'desce';
  return null;
}

/**
 * Tendência ao longo de várias visitas (da mais antiga para a mais nova): valores que só sobem ou só descem
 * por pelo menos três visitas seguidas e passam do limite no total.
 */
export function alertasDeTendencia(visitas: readonly RetratoVisita[]): Alerta[] {
  const ordem = [...visitas].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  if (ordem.length < 3) return [];
  const out: Alerta[] = [];
  const t = (f: (v: RetratoVisita) => number | null, minimo: number) => tendencia(ordem.map(f), minimo);
  const sa = t((v) => v.sa, LIMITES.kelvin);
  const sr = t((v) => v.sr, LIMITES.kelvin);
  if (sa === 'sobe') out.push({ id: 'tend-sa-sobe', nivel: 'atencao', titulo: 'SA subindo a cada visita', texto: `O superaquecimento só aumenta há ${ordem.length} visitas: tendência de perda de fluido ou restrição.` });
  if (sa === 'desce') out.push({ id: 'tend-sa-desce', nivel: 'atencao', titulo: 'SA caindo a cada visita', texto: `O superaquecimento só diminui há ${ordem.length} visitas: veja excesso de fluido e o ajuste da expansão.` });
  if (sr === 'desce') out.push({ id: 'tend-sr-desce', nivel: 'atencao', titulo: 'SR caindo a cada visita', texto: `O sub-resfriamento só diminui há ${ordem.length} visitas: sinal clássico de vazamento lento.` });
  if (sr === 'sobe') out.push({ id: 'tend-sr-sobe', nivel: 'atencao', titulo: 'SR subindo a cada visita', texto: `O sub-resfriamento só aumenta há ${ordem.length} visitas: veja excesso de fluido ou restrição.` });

  // Pressão de baixa e corrente: tendência na mesma unidade (converte tudo para a da visita mais nova).
  const u = ordem[ordem.length - 1].unidade;
  const pb = ordem.map((v) => (v.pBaixa === null ? null : converterPressao(v.pBaixa, v.unidade, u)));
  const base = pb.find((x) => x !== null);
  const minPb = base == null ? 0 : Math.abs(base * fator(u) + P_ATM) * LIMITES.relativo / fator(u);
  if (tendencia(pb, minPb) === 'desce') out.push({ id: 'tend-pb-desce', nivel: 'atencao', titulo: 'Pressão de baixa caindo', texto: `A pressão de baixa só diminui há ${ordem.length} visitas.` });
  const cor = ordem.map((v) => v.corrente);
  const c0 = cor.find((x) => x !== null);
  if (c0 != null && tendencia(cor, c0 * LIMITES.relativo) === 'sobe') out.push({ id: 'tend-corrente-sobe', nivel: 'atencao', titulo: 'Corrente subindo', texto: `A corrente só aumenta há ${ordem.length} visitas.` });
  return out;
}
