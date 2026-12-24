/**
 * Lembra o aviso de fluido que o técnico fechou no X. Ele só volta quando o técnico escolher o fluido de novo
 * (ou se o manifold passar para outro gás, que é outro aviso).
 */
import { useEffect, useState } from 'preact/hooks';

const CHAVE = 'refrigeracao.avisoFluido.v1';

function carregar(): string | null {
  try { return localStorage.getItem(CHAVE); } catch { return null; }
}

let fechado: string | null = carregar();
const ouvintes = new Set<(v: string | null) => void>();

export const avisoFechado = () => fechado;

function gravar(v: string | null): void {
  if (v === fechado) return;
  fechado = v;
  try { if (v === null) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, v); } catch { /* vale até fechar o app */ }
  ouvintes.forEach((f) => f(v));
}

export const fecharAvisoFluido = (chave: string) => gravar(chave);
/** O técnico escolheu o fluido (ou o modo) de novo: o aviso pode aparecer outra vez. */
export const reabrirAvisoFluido = () => gravar(null);

export function useAvisoFechado(): string | null {
  const [v, setV] = useState(fechado);
  useEffect(() => {
    ouvintes.add(setV);
    setV(fechado);
    return () => { ouvintes.delete(setV); };
  }, []);
  return v;
}
