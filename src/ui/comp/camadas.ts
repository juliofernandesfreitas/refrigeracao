/**
 * Pilha de janelas abertas (folhas e modais). O botão Voltar do celular fecha a de cima antes de qualquer outra coisa.
 */
import { useEffect, useRef } from 'preact/hooks';

const pilha: Array<() => void> = [];

/** Fecha a janela mais recente; devolve false se não havia nenhuma aberta. */
export function fecharCamadaDoTopo(): boolean {
  const fechar = pilha[pilha.length - 1];
  if (!fechar) return false;
  fechar();
  return true;
}

/** Registra a janela na pilha enquanto ela estiver aberta. */
export function useCamada(aberta: boolean, aoFechar: () => void) {
  const atual = useRef(aoFechar);
  atual.current = aoFechar;
  useEffect(() => {
    if (!aberta) return;
    const fechar = () => atual.current();
    pilha.push(fechar);
    return () => {
      const i = pilha.lastIndexOf(fechar);
      if (i >= 0) pilha.splice(i, 1);
    };
  }, [aberta]);
}
