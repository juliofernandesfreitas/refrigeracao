import { useId, useRef, useState } from 'preact/hooks';
import { FLUIDOS, type Fluido, type GrupoFluido } from '../../core/saturacao';
import { buscarFluidos, fluidoFora, fluidosDoGrupo, GRUPOS_FLUIDO } from '../buscaFluido';
import { Icone } from './Icone';

interface Props {
  /** Fluido escolhido agora (ganha o tique na lista). */
  valor: string;
  aoEscolher: (id: string) => void;
  /** Texto acima do campo. */
  rotulo?: string;
}

function classeCurta(f: Fluido): string {
  if (!f.classe.startsWith('sem')) return f.classe;
  return f.classe.includes('inflamável') ? 'inflamável' : 'sem classe';
}

/**
 * Campo para achar o fluido digitando ("404", "R410", "290", "propano") em vez de rolar a lista.
 * Os resultados aparecem logo abaixo, em linhas grandes para tocar com o polegar.
 * "Ver todos" abre a lista inteira em grupos: os mais usados abertos e os outros a um toque.
 */
export function BuscaFluido({ valor, aoEscolher, rotulo = 'Buscar fluido' }: Props) {
  const [texto, setTexto] = useState('');
  const [todos, setTodos] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const idLista = useId();
  const achados = buscarFluidos(texto);
  const fora = texto.trim() ? fluidoFora(texto) : null;
  const [grupos, setGrupos] = useState<GrupoFluido[]>(() => {
    const atual = FLUIDOS.find((f) => f.id === valor)?.grupo;
    return atual && atual !== 'comum' ? ['comum', atual] : ['comum'];
  });
  const alternar = (g: GrupoFluido) => setGrupos((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]));

  const escolher = (id: string) => {
    aoEscolher(id);
    setTexto('');
    setTodos(false);
    campo.current?.blur();
  };

  const linha = (f: Fluido) => (
    <li key={f.id}>
      <button type="button" class={`busca-fluido-item${f.id === valor ? ' ativo' : ''}`}
        aria-pressed={f.id === valor} onClick={() => escolher(f.id)}>
        <span class="busca-fluido-nome">{f.rotulo}</span>
        <span class="busca-fluido-classe">{classeCurta(f)}{f.tipo === 'mistura' ? ' · mistura' : ''}</span>
        {f.id === valor && <Icone nome="ok" tamanho={18} />}
      </button>
    </li>
  );

  return (
    <div class="busca-fluido">
      <label class="busca-fluido-campo">
        <span class="selecao-rotulo">{rotulo}</span>
        <span class="busca-fluido-caixa">
          <Icone nome="lupa" />
          <input ref={campo} type="search" value={texto} placeholder="Ex.: 404, R410, 290"
            inputMode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck={false}
            enterKeyHint="search" aria-controls={idLista}
            onInput={(e) => setTexto((e.target as HTMLInputElement).value)}
            onFocus={(e) => {
              // O teclado sobe: leva o campo para o alto para os resultados aparecerem embaixo dele.
              const el = e.currentTarget as HTMLElement;
              setTimeout(() => el.scrollIntoView?.({ block: 'start', behavior: 'smooth' }), 250);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && achados.length > 0) { e.preventDefault(); escolher(achados[0].id); }
              if (e.key === 'Escape') setTexto('');
            }} />
          {texto && (
            <button type="button" class="busca-fluido-limpar" aria-label="Limpar busca"
              onClick={() => { setTexto(''); campo.current?.focus(); }}>
              <Icone nome="fechar" tamanho={18} />
            </button>
          )}
        </span>
      </label>

      {achados.length > 0 && (
        <ul class="busca-fluido-lista" id={idLista} aria-label="Fluidos encontrados">{achados.map(linha)}</ul>
      )}
      {!texto.trim() && todos && (
        <div class="busca-fluido-lista busca-fluido-grupos" id={idLista}>
          {GRUPOS_FLUIDO.map((g) => {
            const doGrupo = fluidosDoGrupo(g.id), aberto = grupos.includes(g.id);
            return (
              <section key={g.id}>
                <button type="button" class="busca-fluido-grupo" aria-expanded={aberto} onClick={() => alternar(g.id)}>
                  <span>{g.nome}</span><small>{doGrupo.length}</small>
                  <Icone nome={aberto ? 'acima' : 'abaixo'} tamanho={18} />
                </button>
                {aberto && <ul aria-label={g.nome}>{doGrupo.map(linha)}</ul>}
              </section>
            );
          })}
        </div>
      )}
      {fora && (
        <p class="nota busca-fluido-vazio">O {fora.rotulo} não está no app: {fora.motivo}. Use a tabela do fabricante.</p>
      )}
      {texto.trim() && achados.length === 0 && !fora && (
        <p class="nota busca-fluido-vazio">Nenhum fluido com “{texto.trim()}”. Tente só os números, como 404 ou 134.</p>
      )}
      {!texto.trim() && (
        <button type="button" class="busca-fluido-todos" aria-expanded={todos} onClick={() => setTodos((x) => !x)}>
          {todos ? 'Fechar a lista' : `Ver todos os ${FLUIDOS.length} fluidos`}
          <Icone nome={todos ? 'acima' : 'abaixo'} tamanho={18} />
        </button>
      )}
    </div>
  );
}
