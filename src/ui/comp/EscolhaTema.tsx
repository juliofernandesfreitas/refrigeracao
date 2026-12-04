import { TEMAS, type Tema } from '../tema';

/** Miniatura do tema: painel do topo, dois cartões e a barra de baixo, nas cores dele. */
function Miniatura({ id }: { id: Tema }) {
  return (
    <span class={`tema-mini tema-mini-${id}`} aria-hidden="true">
      <span class="tema-mini-topo" />
      <span class="tema-mini-cartao" />
      <span class="tema-mini-cartao curto" />
    </span>
  );
}

/** Lista de temas para escolher um (botões de rádio grandes, com miniatura). */
export function EscolhaTema({ valor, aoEscolher }: { valor: Tema; aoEscolher: (t: Tema) => void }) {
  return (
    <div class="tema-lista" role="radiogroup" aria-label="Tema">
      {TEMAS.map((t) => (
        <button type="button" role="radio" aria-checked={valor === t.id} class={`tema-opcao${valor === t.id ? ' ativo' : ''}`}
          onClick={() => aoEscolher(t.id)}>
          <Miniatura id={t.id} />
          <span class="menu-item-texto">
            <span class="menu-item-titulo">{t.nome}</span>
            <span class="menu-item-sub">{t.descricao}</span>
          </span>
          <span class="tema-marca" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
