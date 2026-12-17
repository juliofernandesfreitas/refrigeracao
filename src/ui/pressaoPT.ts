/**
 * Preferência da tela P×T: pressão manométrica ou absoluta e, se o técnico tiver barômetro,
 * a pressão atmosférica medida (substitui a estimada pela altitude). Chave própria, sem mexer em
 * 'refrigeracao.config.v1'. Os cálculos continuam sempre em pressão absoluta.
 */
import { useEffect, useState } from 'preact/hooks';
import { atmosferaLocal, type TipoPressao } from '../core/unidades';
import type { RefPressao } from './new/Regua';

export interface PreferenciaPressaoPT {
  tipo: TipoPressao;
  /** Pressão atmosférica medida (kPa), ou null para estimar pela altitude. */
  patmMedidaKPa: number | null;
}

const CHAVE = 'refrigeracao.pressaoPT.v1';
const PADRAO: PreferenciaPressaoPT = { tipo: 'manometrica', patmMedidaKPa: null };

export function lerPreferenciaPressaoPT(): PreferenciaPressaoPT {
  try {
    const s = localStorage.getItem(CHAVE);
    if (!s) return PADRAO;
    const j = JSON.parse(s);
    return {
      tipo: j?.tipo === 'absoluta' ? 'absoluta' : 'manometrica',
      patmMedidaKPa: typeof j?.patmMedidaKPa === 'number' && Number.isFinite(j.patmMedidaKPa) ? j.patmMedidaKPa : null,
    };
  } catch {
    return PADRAO;
  }
}

export function usePreferenciaPressaoPT(): [PreferenciaPressaoPT, (m: Partial<PreferenciaPressaoPT>) => void] {
  const [p, setP] = useState<PreferenciaPressaoPT>(lerPreferenciaPressaoPT);
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* sem armazenamento: segue sem salvar */ }
  }, [p]);
  return [p, (m) => setP((x) => ({ ...x, ...m }))];
}

/** Referência de pressão (tipo + atmosfera local) a usar na tela. */
export function referenciaPressao(p: PreferenciaPressaoPT, altitudeM: number): RefPressao {
  const a = atmosferaLocal(altitudeM, p.patmMedidaKPa);
  return { tipo: p.tipo, patmKPa: a.kPa, origem: a.origem };
}
