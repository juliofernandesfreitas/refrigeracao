/**
 * Contorno das caixas nas cores da bandeira do Brasil (verde, amarelo, azul e branco).
 * Vale em qualquer tema; só põe data-contorno no <html>, o resto fica em estilo/contorno.css.
 */
import { useEffect, useState } from 'preact/hooks';

const CHAVE = 'refrigeracao.contorno.v1';

/** Ligado por padrão; só desliga se a pessoa desligou ('nenhum'). */
export function lerContorno(guardado: string | null): boolean {
  return guardado !== 'nenhum';
}

function carregar(): boolean {
  try { return lerContorno(localStorage.getItem(CHAVE)); } catch { return true; }
}

export function aplicarContorno(ligado: boolean): void {
  const raiz = document.documentElement;
  if (ligado) raiz.dataset.contorno = 'bandeira'; else delete raiz.dataset.contorno;
}

// Aplica já ao carregar o módulo, antes da primeira pintura da tela.
if (typeof document !== 'undefined') aplicarContorno(carregar());

export function useContorno(): [boolean, (v: boolean) => void] {
  const [ligado, setLigado] = useState<boolean>(carregar);
  useEffect(() => {
    aplicarContorno(ligado);
    try { localStorage.setItem(CHAVE, ligado ? 'bandeira' : 'nenhum'); } catch { /* sem armazenamento */ }
  }, [ligado]);
  return [ligado, setLigado];
}
