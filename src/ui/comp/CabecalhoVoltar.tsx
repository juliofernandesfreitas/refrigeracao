import type { ComponentChildren } from 'preact';
import { Icone } from './Icone';

/** Linha do painel do topo com botão Voltar redondo, título e subtítulo (Resultado, telas de Ajustes). */
export function CabecalhoVoltar({ titulo, sub, rotuloVoltar, aoVoltar, acoes }: {
  titulo: string; sub?: string; rotuloVoltar: string; aoVoltar: () => void;
  /** Botões à direita (ex.: ajuda `?`). */
  acoes?: ComponentChildren;
}) {
  return (
    <div class="painel-linha painel-voltar">
      <button type="button" class="botao-voltar" onClick={aoVoltar} aria-label={rotuloVoltar}>
        <Icone nome="esquerda" tamanho={22} espessura={2.6} />
      </button>
      <div class="painel-titulo">
        <h1>{titulo}</h1>
        {sub && <p class="painel-sub">{sub}</p>}
      </div>
      {acoes && <div class="painel-acoes">{acoes}</div>}
    </div>
  );
}
