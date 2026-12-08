/**
 * Psicrometria do ar úmido (ASHRAE Handbook Fundamentals, cap. 1; Hyland-Wexler).
 * Ficha F-002, Bloco 4, seção 4 (docs/teoria/carga-termica/01-clima-envoltoria-infiltracao.md).
 * Pressão pela altitude igual à do resto do app (pressaoAtmosferica de src/core/unidades.ts).
 */
import { pressaoAtmosferica } from '../unidades';

export type EntradaUmidade =
  | { tipo: 'UR'; urPct: number }
  | { tipo: 'TBU'; tbuC: number }
  | { tipo: 'TORV'; torvC: number };

export interface EntradaPsicrometrica {
  tbsC: number;
  umidade: EntradaUmidade;
  altitudeM?: number;
  pressaoKPa?: number;
}

export interface EstadoAr {
  tbsC: number;
  pKPa: number;
  pwsKPa: number;
  pwKPa: number;
  urPct: number;
  /** kg de vapor por kg de ar seco. */
  wKgKg: number;
  /** kJ por kg de ar seco. */
  hKJkg: number;
  /** kg de ar úmido por m³. */
  rhoKgM3: number;
  /** m³ por kg de ar seco. */
  vM3kg: number;
  torvC: number;
  tbuC: number;
  /** Orvalho abaixo de 0 °C: o valor é ponto de geada. */
  geada: boolean;
}

/** Pressão de saturação (kPa): sobre gelo abaixo de 0 °C, sobre água acima. */
export function pressaoSaturacao(tC: number): number {
  const T = tC + 273.15;
  let ln: number;
  if (tC < 0) {
    ln = -5.6745359e3 / T + 6.3925247 - 9.677843e-3 * T + 6.2215701e-7 * T ** 2
      + 2.0747825e-9 * T ** 3 - 9.484024e-13 * T ** 4 + 4.1635019 * Math.log(T);
  } else {
    ln = -5.8002206e3 / T + 1.3914993 - 4.8640239e-2 * T + 4.1764768e-5 * T ** 2
      - 1.4452093e-8 * T ** 3 + 6.5459673 * Math.log(T);
  }
  return Math.exp(ln) / 1000;
}

const wDePw = (pw: number, p: number) => (0.621945 * pw) / (p - pw);
const pwDeW = (w: number, p: number) => (w * p) / (0.621945 + w);

/** W pela TBU (t* = TBU), fórmulas 33 e 35 do cap. 1. */
function wPorTbu(t: number, tbu: number, p: number): number {
  const wsStar = wDePw(pressaoSaturacao(tbu), p);
  return tbu >= 0
    ? ((2501 - 2.326 * tbu) * wsStar - 1.006 * (t - tbu)) / (2501 + 1.86 * t - 4.186 * tbu)
    : ((2830 - 0.24 * tbu) * wsStar - 1.006 * (t - tbu)) / (2830 + 1.86 * t - 2.1 * tbu);
}

function bissecao(f: (x: number) => number, a: number, b: number, tol = 1e-4): number {
  let fa = f(a);
  for (let i = 0; i < 200 && b - a > tol; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if ((fa <= 0 && fm <= 0) || (fa > 0 && fm > 0)) { a = m; fa = fm; } else b = m;
  }
  return (a + b) / 2;
}

export const entalpia = (tC: number, w: number) => 1.006 * tC + w * (2501 + 1.86 * tC);

/** Estado do ar. Lança erro com entrada fora da faixa (TBS −50 a 60 °C, UR 0 a 100%, TBU ≤ TBS, altitude −100 a 3.000 m). */
export function estadoAr(e: EntradaPsicrometrica): EstadoAr {
  const t = e.tbsC;
  if (!Number.isFinite(t) || t < -50 || t > 60) throw new RangeError('TBS fora de −50 a 60 °C.');
  const alt = e.altitudeM ?? 0;
  if (e.pressaoKPa === undefined && (!Number.isFinite(alt) || alt < -100 || alt > 3000)) throw new RangeError('Altitude fora de −100 a 3.000 m.');
  const p = e.pressaoKPa ?? pressaoAtmosferica(alt);
  const pws = pressaoSaturacao(t);
  let pw: number;
  const u = e.umidade;
  if (u.tipo === 'UR') {
    if (!Number.isFinite(u.urPct) || u.urPct <= 0 || u.urPct > 100) throw new RangeError('UR fora de 0 a 100%.');
    pw = (u.urPct / 100) * pws;
  } else if (u.tipo === 'TBU') {
    if (!Number.isFinite(u.tbuC) || u.tbuC > t) throw new RangeError('TBU maior que TBS.');
    pw = pwDeW(wPorTbu(t, u.tbuC, p), p);
    if (!(pw > 0)) throw new RangeError('TBU baixa demais para esta TBS.');
  } else {
    if (!Number.isFinite(u.torvC) || u.torvC > t) throw new RangeError('Orvalho maior que TBS.');
    pw = pressaoSaturacao(u.torvC);
  }
  const w = wDePw(pw, p);
  const h = entalpia(t, w);
  const v = (0.287042 * (t + 273.15) * (1 + 1.607858 * w)) / p;
  const torv = bissecao((x) => pressaoSaturacao(x) - pw, -80, t);
  const tbu = u.tipo === 'TBU' ? u.tbuC : bissecao((x) => wPorTbu(t, x, p) - w, Math.min(torv, t) - 1, t);
  return {
    tbsC: t, pKPa: p, pwsKPa: pws, pwKPa: pw, urPct: (100 * pw) / pws, wKgKg: w, hKJkg: h,
    rhoKgM3: (1 + w) / v, vM3kg: v, torvC: torv, tbuC: tbu, geada: torv < 0,
  };
}
