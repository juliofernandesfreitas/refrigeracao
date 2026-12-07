/**
 * Contorno das caixas: nas cores da bandeira do Brasil (verde, amarelo, azul e branco),
 * em laranja papaya, ou nenhum. Vale em qualquer tema; só põe data-contorno no <html>,
 * o resto fica em estilo/contorno.css.
 */
import { useEffect, useState } from 'preact/hooks';

const CHAVE = 'refrigeracao.contorno.v1';

export type EstiloContorno = 'bandeira' | 'papaya' | 'nenhum';
export const ESTILOS_CONTORNO: { id: EstiloContorno; nome: string }[] = [
  { id: 'bandeira', nome: 'Verde e amarelo' },
  { id: 'papaya', nome: 'Laranja papaya' },
  { id: 'nenhum', nome: 'Nenhum' },
];

/** Bandeira por padrão; só muda se a pessoa escolheu 'papaya' ou 'nenhum'. */
export function lerEstiloContorno(guardado: string | null): EstiloContorno {
  return guardado === 'nenhum' || guardado === 'papaya' ? guardado : 'bandeira';
}

/** Ligado por padrão; só desliga se a pessoa desligou ('nenhum'). */
export function lerContorno(guardado: string | null): boolean {
  return lerEstiloContorno(guardado) !== 'nenhum';
}

function carregar(): EstiloContorno {
  try { return lerEstiloContorno(localStorage.getItem(CHAVE)); } catch { return 'bandeira'; }
}

export function aplicarContorno(estilo: EstiloContorno): void {
  const raiz = document.documentElement;
  if (estilo === 'nenhum') delete raiz.dataset.contorno; else raiz.dataset.contorno = estilo;
}

// Aplica já ao carregar o módulo, antes da primeira pintura da tela.
if (typeof document !== 'undefined') aplicarContorno(carregar());

export function useContorno(): [EstiloContorno, (v: EstiloContorno) => void] {
  const [estilo, setEstilo] = useState<EstiloContorno>(carregar);
  useEffect(() => {
    aplicarContorno(estilo);
    try { localStorage.setItem(CHAVE, estilo); } catch { /* sem armazenamento */ }
  }, [estilo]);
  return [estilo, setEstilo];
}
