/**
 * Sol que atravessa o vidro. PROPOSTA (docs/teoria/carga-termica/04-sol-pelo-vidro-proposta.md):
 * o app calcula e mostra, mas só soma na carga quando SOL_VIDRO_APROVADO virar true, com a aprovação do Júlio.
 */
import type { Orientacao, TipoVidro } from '../cargaTermica';

export const SOL_VIDRO_APROVADO = false;

/** Fator solar (SHGC). `fonte: false` = sem valor próprio: usa o teto do vidro claro equivalente, lado seguro. */
export const FATOR_SOLAR: Record<TipoVidro, { fs: number; fonte: boolean }> = {
  monolitico: { fs: 0.81, fonte: true },
  laminado: { fs: 0.81, fonte: false },
  duplo_ar: { fs: 0.7, fonte: true },
  duplo_argonio: { fs: 0.7, fonte: false },
  lowe_ar: { fs: 0.7, fonte: false },
  lowe_argonio: { fs: 0.7, fonte: false },
  triplo_lowe_argonio: { fs: 0.7, fonte: false },
};

const AZIMUTE: Record<Exclude<Orientacao, 'telhado'>, number> = { N: 0, L: 90, S: 180, O: 270 };
const rad = (g: number) => (g * Math.PI) / 180;
/** 21 de dezembro, janeiro, fevereiro e março. */
const DIAS_VERAO = [355, 21, 52, 80];

/** Radiação de dia limpo (Wh/m²·dia) na face vertical ou no teto. Hottel (direta, tropical) e Liu-Jordan (difusa). */
export function radiacaoDia(latitude: number, altitudeM: number, dia: number, face: Orientacao): number {
  const A = Math.min(2.5, Math.max(0, altitudeM / 1000));
  const d = rad(23.45 * Math.sin(rad((360 * (284 + dia)) / 365)));
  const p = rad(latitude);
  const a0 = 0.95 * (0.4237 - 0.00821 * (6 - A) ** 2);
  const a1 = 0.98 * (0.5055 + 0.00595 * (6.5 - A) ** 2);
  const k = 1.02 * (0.2711 + 0.01858 * (2.5 - A) ** 2);
  const gon = 1367 * (1 + 0.033 * Math.cos(rad((360 * dia) / 365)));
  const az = face === 'telhado' ? 0 : rad(AZIMUTE[face]);
  const passo = 0.1;
  let total = 0;
  for (let i = 0; i < 240; i++) {
    const w = rad(15 * ((i + 0.5) * passo - 12));
    const cima = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(w);
    if (cima <= 0.02) continue;
    const leste = -Math.cos(d) * Math.sin(w);
    const norte = Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(w);
    const tb = a0 + a1 * Math.exp(-k / cima);
    const direta = gon * tb;
    const difusa = gon * Math.max(0, 0.271 - 0.294 * tb) * cima;
    const horizontal = direta * cima + difusa;
    total += passo * (face === 'telhado' ? horizontal
      : direta * Math.max(0, leste * Math.sin(az) + norte * Math.cos(az)) + difusa / 2 + (0.2 * horizontal) / 2);
  }
  return total;
}

export const radiacaoVerao = (latitude: number, altitudeM: number, face: Orientacao) =>
  Math.max(...DIAS_VERAO.map((n) => radiacaoDia(latitude, altitudeM, n, face)));

export interface SolVidro { kJ_dia: number; H_Wh_m2: number; fs: number; fsComFonte: boolean }

export function solNoVidro(e: { areaM2: number; vidro: TipoVidro; fsManual?: number; latitude: number; altitudeM: number; face: Orientacao }): SolVidro {
  const H = radiacaoVerao(e.latitude, e.altitudeM, e.face);
  const fs = e.fsManual ?? FATOR_SOLAR[e.vidro].fs;
  return { kJ_dia: 3.6 * e.areaM2 * fs * H, H_Wh_m2: H, fs, fsComFonte: e.fsManual !== undefined || FATOR_SOLAR[e.vidro].fonte };
}
