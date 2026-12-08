/** Modo de teste: liga manifold e vacuômetro de mentira (Ajustes), para ver as telas sem o aparelho na mão. */
import { useEffect, useState } from 'preact/hooks';

const CHAVE = 'refrigeracao.modoTesteInstrumentos';
const ouvintes = new Set<(ligado: boolean) => void>();

export function modoTesteLigado(): boolean {
  try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; }
}

export function definirModoTeste(ligado: boolean) {
  try { localStorage.setItem(CHAVE, ligado ? '1' : '0'); } catch { /* sem armazenamento: vale só até fechar */ }
  ouvintes.forEach((f) => f(ligado));
}

export function useModoTeste(): [boolean, (v: boolean) => void] {
  const [ligado, setLigado] = useState(modoTesteLigado);
  useEffect(() => { ouvintes.add(setLigado); return () => { ouvintes.delete(setLigado); }; }, []);
  return [ligado, definirModoTeste];
}
