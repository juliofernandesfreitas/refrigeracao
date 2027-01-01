/**
 * Regras da órbita da Órbita (modo Científico), separadas do desenho para serem testadas: o que cada elemento gráfico quer dizer.
 *   ângulo    = lugar no circuito, só a ordem; os trechos iguais não representam comprimento
 *   raio      = temperatura, linear
 *   espessura = pressão absoluta, em escala logarítmica
 *   cor       = temperatura (repete o raio, para ler de longe)
 *   textura   = fase, decidida pelos valores medidos e nunca presumida
 */
export type Fase = 'liquido' | 'mistura' | 'vapor' | 'indefinida';
export const N = 8, T0 = -34, T1 = 104, R0 = 78, R1 = 182;
export const raio = (t: number) => R0 + ((Math.max(T0, Math.min(T1, t)) - T0) / (T1 - T0)) * (R1 - R0);
export const foraDaEscala = (t: number) => t < T0 || t > T1;
/** 5 px a 100 kPa e 18 px a 4000 kPa, absolutos. */
export const espessura = (kPa: number) => 5 + 13 * Math.max(0, Math.min(1, Math.log(kPa / 100) / Math.log(40)));

export interface Entrada { tEvap: number | null; tSaidaEvap: number | null; tSuccao: number | null; tDescarga: number | null; tOrvalho: number | null; tBolha: number | null; tLiquido: number | null; pBaixa: number; pAlta: number }
/** Os oito estados; null quando falta qualquer medida: a órbita só se desenha inteira. */
export function estados(e: Entrada): number[] | null {
  const r = [e.tEvap, e.tEvap, e.tSaidaEvap, e.tSuccao, e.tDescarga, e.tOrvalho, e.tBolha, e.tLiquido];
  return r.every((t): t is number => t !== null) ? r : null;
}
/** Fase de cada trecho i, entre o estado i e o seguinte. Sem superaquecimento ou sem sub-resfriamento, a medida não prova a fase. */
export function fases(e: Entrada): Fase[] {
  const dif = (a: number | null, b: number | null) => (a === null || b === null ? 0 : a - b), sa = dif(e.tSaidaEvap, e.tEvap), tot = dif(e.tSuccao, e.tEvap), sr = dif(e.tBolha, e.tLiquido);
  return ['mistura', sa > 0 ? 'vapor' : 'indefinida', sa > 0 && tot > 0 ? 'vapor' : 'indefinida', tot > 0 ? 'vapor' : 'indefinida', dif(e.tDescarga, e.tOrvalho) > 0 ? 'vapor' : 'indefinida', 'mistura', sr > 0 ? 'liquido' : 'indefinida', 'mistura'];
}
/** Pressão ao longo da órbita: só muda na compressão (trecho 3) e na expansão (trecho 7). As perdas de carga não são medidas. */
export function pressao(e: Entrada, s: number) { const f = s - Math.floor(s), i = Math.floor(s) % N; return i < 3 ? e.pBaixa : i === 3 ? e.pBaixa + (e.pAlta - e.pBaixa) * f : i < 7 ? e.pAlta : e.pAlta + (e.pBaixa - e.pAlta) * f; }
export const Q = 24;
export function curva(T: number[]) { const m: number[] = []; for (let i = 0; i < N; i++) for (let q = 0; q < Q; q++) { const f = q / Q, s = f * f * (3 - 2 * f); m.push(T[i] + (T[(i + 1) % N] - T[i]) * s); } return m; }
