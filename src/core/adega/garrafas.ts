/**
 * Garrafas: capacidade térmica, reposição (carga de produto da adega), densidade de estoque e inércia.
 * Ficha F-007, seções 1.3 e 1.4 (docs/teoria/carga-termica/03-adegas-selecao-equipamentos.md).
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from '../cargaTermica/tipos';

export type FormatoGarrafa = '750_leve' | '750_padrao' | '750_pesada' | 'magnum';

/** C = m_vinho × 3,80 + m_vidro × 0,84 (kJ/K por garrafa). Pesada/espumante: lado alto da faixa 3,52–3,69. */
export const GARRAFAS: Record<FormatoGarrafa, { nome: string; c: number }> = {
  '750_leve': { nome: '750 mL leve', c: 3.17 },
  '750_padrao': { nome: '750 mL padrão', c: 3.27 },
  '750_pesada': { nome: '750 mL pesada ou espumante', c: 3.69 },
  magnum: { nome: 'Magnum 1,5 L', c: 6.44 },
};

export const C_VINHO = 3.8;
export const C_VIDRO = 0.84;

export const capacidadeGarrafa = (mVinhoKg: number, mVidroKg: number) => mVinhoKg * C_VINHO + mVidroKg * C_VIDRO;

/** Ponto de congelamento do vinho, linear entre 10 e 14% vol. */
export function pontoCongelamentoVinho(abvPct: number): { tf_C: number; avisos: Aviso[] } {
  const avisos: Aviso[] = [];
  if (abvPct < 10 || abvPct > 14) avisos.push(aviso('abv_faixa', 'Teor alcoólico fora de 10 a 14% vol.: ponto de congelamento extrapolado.'));
  return { tf_C: -3.9 - 0.55 * (abvPct - 10), avisos };
}

export interface EntradaReposicao {
  /** Garrafas que entram por dia. */
  n: number;
  formato: FormatoGarrafa;
  tEnt_C: number;
  ti_C: number;
  /** Tempo para as garrafas chegarem à temperatura da adega (h). */
  pullDown_h: number;
}

/**
 * Q_rep = N × C × (t_ent − t_i). Com pull-down menor que 24 h, a potência no período é maior:
 * equivalente em 24 h = Q × 24 / n (mesma regra do produto da F-002).
 * Trava T12: as garrafas entram só por aqui (C já inclui o vidro), nunca também como produto + embalagem.
 */
export function calcularReposicao(e: EntradaReposicao): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const g = GARRAFAS[e.formato];
  if (!finito(e.n) || e.n < 0 || !Number.isInteger(e.n)) avisos.push(erro('rep_n', 'Garrafas por dia: número inteiro ≥ 0.'));
  if (!finito(e.tEnt_C)) avisos.push(erro('rep_t', 'Informe a temperatura das garrafas que entram.'));
  if (!finito(e.pullDown_h) || e.pullDown_h <= 0 || e.pullDown_h > 72) avisos.push(erro('rep_n_h', 'Tempo para as garrafas esfriarem: de 0 a 72 h.'));
  if (temErro(avisos)) return { id: 'garrafas', nome: 'Garrafas que entram', kJ_dia: NaN, memoria, avisos };
  const dt = e.tEnt_C - e.ti_C;
  if (dt <= 0) {
    if (e.n > 0) avisos.push(aviso('rep_fria', 'As garrafas entram mais frias que a adega: carga das garrafas considerada 0.'));
    return { id: 'garrafas', nome: 'Garrafas que entram', kJ_dia: 0, memoria, avisos };
  }
  const q = e.n * g.c * dt;
  const kJ = (q * 24) / e.pullDown_h;
  memoria.push(`${e.n} garrafas × ${fmt(g.c, 2)} kJ/K (${g.nome}) × (${fmt(e.tEnt_C, 1)} − ${fmt(e.ti_C, 1)}) = ${fmt(q, 0)} kJ`);
  if (e.pullDown_h !== 24) memoria.push(`Em ${fmt(e.pullDown_h, 1)} h: equivalente em 24 h = ${fmt(q, 0)} × 24 / ${fmt(e.pullDown_h, 1)} = ${fmt(kJ, 0)} kJ/dia`);
  memoria.push(`Potência: ${fmt(q, 0)} / (3.600 × ${fmt(e.pullDown_h, 1)} h) = ${fmt((q / (3600 * e.pullDown_h)) * 1000, 1)} W`);
  return { id: 'garrafas', nome: 'Garrafas que entram', kJ_dia: kJ, memoria, avisos };
}

/** Densidade típica de estoque: 42 a 78 garrafas/m³. */
export const DENSIDADE_GARRAFAS: [number, number] = [42, 78];

export function conferirDensidade(garrafas: number, volumeM3: number): Aviso[] {
  if (!(garrafas > 0) || !(volumeM3 > 0)) return [];
  const d = garrafas / volumeM3;
  const [a, b] = DENSIDADE_GARRAFAS;
  return d < a || d > b
    ? [aviso('densidade', `${fmt(d, 0)} garrafas por m³: o comum é de ${a} a ${b}. Confira o número de garrafas ou o volume.`)]
    : [];
}

export interface Inercia {
  /** Constante de tempo (h). */
  tau_h: number;
  /** Temperatura (°C) depois de h horas sem energia. */
  tempAposHoras(h: number): number;
  /** Horas até chegar a tLimite (°C); Infinity se nunca chega. */
  horasAte(tLimite_C: number): number;
}

/** τ = C_total / (UA × 3,6); T(t) = T_amb − (T_amb − T_0)·e^(−t/τ). Só as garrafas (ar e estrutura fora: conservador). */
export function inercia(e: { cTotal_kJ_K: number; ua_W_K: number; t0_C: number; tAmb_C: number }): Inercia {
  const tau = e.cTotal_kJ_K / (e.ua_W_K * 3.6);
  return {
    tau_h: tau,
    tempAposHoras: (h) => e.tAmb_C - (e.tAmb_C - e.t0_C) * Math.exp(-h / tau),
    horasAte: (tl) => {
      if (tl <= e.t0_C) return 0;
      if (tl >= e.tAmb_C) return Infinity;
      return -tau * Math.log((e.tAmb_C - tl) / (e.tAmb_C - e.t0_C));
    },
  };
}
