import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { useCamada } from './camadas';

/** Quantas folhas estão abertas (uma pode abrir por cima de outra). */
let abertas = 0;

interface Props {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ComponentChildren;
  /** Texto do botão de cima (padrão "Pronto"). */
  rotuloFechar?: string;
}

/** Folha que sobe da parte de baixo da tela, ao alcance do polegar. */
export function Folha({ aberta, titulo, aoFechar, children, rotuloFechar = 'Pronto' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // O botão Voltar do celular fecha a folha de cima.
  useCamada(aberta, aoFechar);
  useEffect(() => {
    if (!aberta) return;
    ref.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); };
    ref.current?.addEventListener('keydown', tecla);
    const el = ref.current;
    abertas += 1;
    document.body.classList.add('com-folha');
    return () => {
      el?.removeEventListener('keydown', tecla);
      abertas -= 1;
      if (abertas === 0) document.body.classList.remove('com-folha');
    };
  }, [aberta]);
  if (!aberta) return null;
  // Vai direto no <body>: aberta de dentro do painel do topo, a folha não pode herdar o empilhamento nem as cores dele.
  return createPortal(
    <div class="folha-fundo" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div class="folha" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}>
        <span class="folha-alca" aria-hidden="true" />
        <div class="folha-topo">
          <h2>{titulo}</h2>
          <button type="button" class="botao botao-principal botao-pilula" onClick={aoFechar}>{rotuloFechar}</button>
        </div>
        <div class="folha-corpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
