/** Meta de vácuo (mícrons) escolhida no tema New, guardada no celular. Padrão: 500, o usual antes do decaimento. */
import { useEffect, useState } from 'preact/hooks';
import { META_MICRONS } from '../VacuometroTesto';

export const CHAVE_META_VACUO = 'refrigeracao.vacuometro.meta.v1';

export function lerMetaVacuo(): number {
  try {
    const n = Number(localStorage.getItem(CHAVE_META_VACUO));
    return Number.isFinite(n) && n >= 10 && n <= 5000 ? Math.round(n) : META_MICRONS;
  } catch { return META_MICRONS; }
}

const ouvintes = new Set<(n: number) => void>();

export function gravarMetaVacuo(n: number): void {
  const v = Math.round(Math.min(5000, Math.max(10, n)));
  try { localStorage.setItem(CHAVE_META_VACUO, String(v)); } catch { /* sem armazenamento: vale até fechar */ }
  ouvintes.forEach((f) => f(v));
}

export function useMetaVacuo(): number {
  const [m, setM] = useState(lerMetaVacuo);
  useEffect(() => { ouvintes.add(setM); return () => { ouvintes.delete(setM); }; }, []);
  return m;
}
