import { TEMAS, type Tema } from '../tema';
import { MODOS, useEscolhas } from '../modos/escolhas';

/** Miniatura do tema: painel do topo, dois cartões e a barra de baixo, nas cores dele. */
function Miniatura({ id }: { id: string }) {
  return (
    <span class={`tema-mini tema-mini-${id}`} aria-hidden="true">
      <span class="tema-mini-topo" />
      <span class="tema-mini-cartao" />
      <span class="tema-mini-cartao curto" />
    </span>
  );
}

interface Opcao { mini: string; nome: string; descricao: string; ativo: boolean; toca: () => void }
const Botao = ({ o }: { o: Opcao }) => (
  <button type="button" role="radio" aria-checked={o.ativo} class={`tema-opcao${o.ativo ? ' ativo' : ''}`} onClick={o.toca}>
    <Miniatura id={o.mini} />
    <span class="menu-item-texto">
      <span class="menu-item-titulo">{o.nome}</span>
      <span class="menu-item-sub">{o.descricao}</span>
    </span>
    <span class="tema-marca" aria-hidden="true" />
  </button>
);

/** Lista de temas para escolher um (botões de rádio grandes, com miniatura). Cada modo do tema Modos tem o próprio botão. */
export function EscolhaTema({ valor, aoEscolher }: { valor: Tema; aoEscolher: (t: Tema) => void }) {
  const [{ modo }, escolher] = useEscolhas();
  return (
    <div role="radiogroup" aria-label="Tema">
      <div class="tema-lista">
        {TEMAS.filter((t) => t.id !== 'modos').map((t) => <Botao key={t.id} o={{ mini: t.id, nome: t.nome, descricao: t.descricao, ativo: valor === t.id, toca: () => aoEscolher(t.id) }} />)}
      </div>
      <p class="tema-grupo">Modos de medir</p>
      <div class="tema-lista tema-modos">
        {MODOS.map((m) => <Botao key={m.id} o={{ mini: `modo-${m.id}`, nome: m.nome, descricao: m.para, ativo: valor === 'modos' && modo === m.id, toca: () => { escolher({ modo: m.id }); aoEscolher('modos'); } }} />)}
      </div>
    </div>
  );
}
