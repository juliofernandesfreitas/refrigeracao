/**
 * Verificador de condensação no vidro da adega (lado de fora). Ficha F-007, seção 1.5.
 * T_s,ext = T_ext − (U/h_ext)·(T_ext − T_int); sua quando T_s,ext ≤ T_orvalho do ar de fora.
 */
import { estadoAr, pressaoSaturacao } from '../cargaTermica/psicrometria';
import { type TipoVidro, VIDROS, vidro } from '../cargaTermica/transmissao';
import { fmt } from '../cargaTermica/tipos';

/** h_ext com ar parado na sala (W/(m²·K)). */
export const H_EXT_VIDRO = 7.7;
/** Margem sugerida (P4): o U é de centro de vidro, a borda e o caixilho condensam antes. */
export const MARGEM_VIDRO_K = 2;

export interface ResultadoVidro {
  tSup_C: number;
  tOrv_C: number;
  folgaK: number;
  resultado: 'seco' | 'limite' | 'condensa';
  /** Maior UR da sala sem condensar, nesta temperatura (%). */
  urMaximaSala: number;
  /** O vidro mais simples da lista que fica seco com a margem; null se nenhum. */
  vidroMinimo: TipoVidro | null;
  texto: string;
  memoria: string;
}

export const tSuperficieVidro = (u: number, tExt: number, tInt: number, hExt = H_EXT_VIDRO) => tExt - (u / hExt) * (tExt - tInt);

export function verificarCondensacao(e: { vidro: TipoVidro; tInt_C: number; tExt_C: number; urExtPct: number; altitudeM: number; hExt?: number }): ResultadoVidro {
  const h = e.hExt ?? H_EXT_VIDRO;
  const v = vidro(e.vidro);
  const fora = estadoAr({ tbsC: e.tExt_C, umidade: { tipo: 'UR', urPct: e.urExtPct }, altitudeM: e.altitudeM });
  const ts = tSuperficieVidro(v.u, e.tExt_C, e.tInt_C, h);
  const folga = ts - fora.torvC;
  const urMax = Math.min(100, (100 * pressaoSaturacao(ts)) / pressaoSaturacao(e.tExt_C));
  const passa = (u: number) => tSuperficieVidro(u, e.tExt_C, e.tInt_C, h) - fora.torvC >= MARGEM_VIDRO_K;
  const minimo = VIDROS.find((x) => passa(x.u))?.id ?? null;
  const resultado = folga >= MARGEM_VIDRO_K ? 'seco' : folga > 0 ? 'limite' : 'condensa';
  const sugestao = minimo && minimo !== e.vidro ? `troque por ${vidro(minimo).nome.toLowerCase()}` : 'use vidro aquecido';
  const texto = resultado === 'seco'
    ? `Vidro seco: ${fmt(folga, 1)} K acima do orvalho. Sua a partir de ${fmt(urMax, 0)}% de umidade na sala.`
    : resultado === 'limite'
      ? `Vidro seco, mas no limite (${fmt(folga, 1)} K): a borda e o caixilho são mais frios que o centro e podem suar.`
      : `O vidro vai suar por fora: ${sugestao}.`;
  const memoria = `T_s = ${fmt(e.tExt_C, 1)} − (${fmt(v.u, 1)} / ${fmt(h, 1)}) × (${fmt(e.tExt_C, 1)} − ${fmt(e.tInt_C, 1)}) = ${fmt(ts, 1)} °C; orvalho da sala ${fmt(fora.torvC, 1)} °C`;
  return { tSup_C: ts, tOrv_C: fora.torvC, folgaK: folga, resultado, urMaximaSala: urMax, vidroMinimo: minimo, texto, memoria };
}
