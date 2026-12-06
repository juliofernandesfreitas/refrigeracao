import type { ComponentChildren } from 'preact';
import { Icone, type NomeIcone } from './Icone';

/** Grupo recolhível: o cartão inteiro do cabeçalho abre e fecha suas opções. */
export function SecaoMenu({ titulo, children, id, icone, aberta = true, aoAlternar, cor }: {
  titulo: string; children: ComponentChildren; id?: string; icone?: NomeIcone; aberta?: boolean; aoAlternar?: () => void;
  /** Cor do grupo (degradê leve do cartão e ícone). */
  cor?: string;
}) {
  const fechavel = !!aoAlternar;
  return (
    <section class={`menu-secao${fechavel ? ' menu-grupo' : ''}`} aria-labelledby={id} style={cor ? { '--cor-grupo': cor } : undefined}>
      {fechavel ? (
        <button type="button" class="menu-secao-titulo menu-secao-botao" id={id} aria-expanded={aberta} aria-controls={id ? `${id}-opcoes` : undefined} onClick={(evento) => {
          const cartao = evento.currentTarget;
          aoAlternar?.();
          requestAnimationFrame(() => cartao.scrollIntoView({ block: 'nearest', behavior: 'auto' }));
        }}>
          {icone && <span class="menu-item-icone" aria-hidden="true"><Icone nome={icone} /></span>}
          <span class="menu-grupo-titulo">{titulo}</span>
          <span class="menu-secao-seta" aria-hidden="true"><Icone nome="abaixo" tamanho={16} /></span>
        </button>
      ) : (
        <h2 class="menu-secao-titulo" id={id}>{titulo}</h2>
      )}
      {fechavel ? <div class="menu-grupo-opcoes" id={id ? `${id}-opcoes` : undefined} hidden={!aberta}>{aberta && children}</div> : <div class="menu-cartao">{children}</div>}
    </section>
  );
}

interface ItemProps {
  icone: NomeIcone;
  titulo: string;
  sub?: string;
  /** Texto curto à direita (ex.: "0.1.18"). */
  valor?: string;
  /** Ponto vermelho de "novo". */
  aviso?: boolean;
  aoTocar: () => void;
}

/** Linha do menu (64 px) que abre outra tela: ícone, título, resumo e seta. */
export function ItemMenu({ icone, titulo, sub, valor, aviso, aoTocar }: ItemProps) {
  return (
    <button type="button" class="menu-item" onClick={aoTocar}>
      <span class="menu-item-icone"><Icone nome={icone} /></span>
      <span class="menu-item-texto">
        <span class="menu-item-titulo">{titulo}{aviso && <span class="menu-ponto" aria-label="Novidade não vista" />}</span>
        {sub && <span class="menu-item-sub">{sub}</span>}
      </span>
      {valor && <span class="menu-item-valor">{valor}</span>}
      <span class="menu-item-seta"><Icone nome="direita" tamanho={18} /></span>
    </button>
  );
}

/** Linha do menu com conteúdo próprio à direita (chave, chips…), sem abrir outra tela. */
export function LinhaMenu({ icone, titulo, sub, children, empilhar }: {
  icone?: NomeIcone; titulo: string; sub?: string; children: ComponentChildren; empilhar?: boolean;
}) {
  return (
    <div class={`menu-linha${empilhar ? ' empilhada' : ''}`}>
      <div class="menu-linha-topo">
        {icone && <span class="menu-item-icone"><Icone nome={icone} /></span>}
        <span class="menu-item-texto">
          <span class="menu-item-titulo">{titulo}</span>
          {sub && <span class="menu-item-sub">{sub}</span>}
        </span>
        {!empilhar && children}
      </div>
      {empilhar && <div class="menu-linha-corpo">{children}</div>}
    </div>
  );
}
