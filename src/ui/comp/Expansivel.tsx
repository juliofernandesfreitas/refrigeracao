import type { ComponentChildren } from 'preact';

/** Linha de 56 px que abre e fecha um bloco, com um resumo à direita (ex.: "2 de 6"). */
export function Expansivel({ titulo, resumo, aberto, children, classe }: {
  titulo: string; resumo?: string; aberto?: boolean; children: ComponentChildren; classe?: string;
}) {
  return (
    <details class={`expansivel ${classe ?? ''}`} open={aberto}>
      <summary>
        <span class="expansivel-titulo">{titulo}</span>
        {resumo && <span class="expansivel-resumo">{resumo}</span>}
        <svg class="expansivel-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </summary>
      <div class="expansivel-corpo">{children}</div>
    </details>
  );
}
