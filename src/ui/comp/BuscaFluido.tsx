import { useId, useMemo, useRef, useState } from 'preact/hooks';
import { FLUIDOS, type Fluido, type GrupoFluido } from '../../core/saturacao';
import { buscarFluidos, fluidoFora, fluidosDoGrupo, GRUPOS_FLUIDO } from '../buscaFluido';
import { corDaBotija } from '../../core/botijas';
import { Botija, DefsBotija, partesDoRotulo } from './Botija';
import { Folha } from './Folha';
import { Icone } from './Icone';

function classeCurta(f: Fluido): string {
  if (!f.classe.startsWith('sem')) return f.classe;
  return f.classe.includes('inflamável') ? 'inflamável' : 'sem classe';
}

const POR_ID = new Map(FLUIDOS.map((f) => [f.id, f]));

/** Mais usados, com os últimos escolhidos na frente (mesmo que sejam de outro grupo). */
function comRecentes(recentes: readonly string[]): Fluido[] {
  const frente = recentes.map((id) => POR_ID.get(id)).filter((f) => f !== undefined);
  return [...frente, ...fluidosDoGrupo('comum').filter((f) => !recentes.includes(f.id))];
}

/** Deixa o nome comprido quebrar só antes do parêntese: "R-1234ze" + "(E)", nunca depois do "R-". */
const semQuebra = (numero: string) => numero.replace('-', '\u2011').replace('(', '\u200B(');

/** "A1 · mistura" */
const resumo = (f: Fluido) => `${classeCurta(f)}${f.tipo === 'mistura' ? ' · mistura' : ''}`;
const nomeDaCor = (f: Fluido) => corDaBotija(f.id)?.nome ?? 'Sem cor na norma';

interface Props {
  /** Fluido escolhido agora (ganha o tique). */
  valor: string;
  aoEscolher: (id: string) => void;
  /** Usados por último: abrem a lista dos mais usados. */
  recentes?: readonly string[];
}

/** Fluido escolhido, com a botija dele, e o botão que abre a biblioteca para trocar. */
export function TrocaFluido({ valor, aoEscolher, recentes }: Props) {
  const [aberta, setAberta] = useState(false);
  // Equipamento salvo pode ter um fluido que saiu do app: mostra o código e deixa trocar.
  const f = POR_ID.get(valor);
  const { numero, nome } = partesDoRotulo(f?.rotulo ?? valor);
  return (
    <>
      <DefsBotija />
      <button type="button" class="fluido-atual" onClick={() => setAberta(true)} aria-label={`Fluido ${f?.rotulo ?? valor}. Trocar fluido`}>
        {f && <span class="vitrine"><Botija f={f} /></span>}
        <span class="fluido-atual-texto">
          <span class="ctrl-item-nome">{semQuebra(numero)}</span>
          {nome && <span class="ctrl-item-sub">{nome}</span>}
          {f && <span class="ctrl-item-sub">{resumo(f)}</span>}
          <span class="fluido-atual-trocar">Trocar fluido<Icone nome="direita" tamanho={18} /></span>
        </span>
      </button>
      <Folha aberta={aberta} titulo="Fluido refrigerante" aoFechar={() => setAberta(false)}>
        <BuscaFluido valor={valor} recentes={recentes} aoEscolher={(id) => { aoEscolher(id); setAberta(false); }} />
      </Folha>
    </>
  );
}

/**
 * Biblioteca de fluidos, no mesmo jeito da de controladoras: campo de pesquisa ("404", "R410", "propano"),
 * grupos em botões e um cartão por fluido com a botija na cor da norma e o nome escrito nela.
 */
export function BuscaFluido({ valor, aoEscolher, recentes = [] }: Props) {
  const [texto, setTexto] = useState('');
  const [grupo, setGrupo] = useState<GrupoFluido>(() => (recentes.includes(valor) ? 'comum' : POR_ID.get(valor)?.grupo ?? 'comum'));
  const campo = useRef<HTMLInputElement>(null);
  const idLista = useId();
  const buscando = texto.trim() !== '';
  const achados = useMemo(() => buscarFluidos(texto), [texto]);
  const fora = buscando ? fluidoFora(texto) : null;
  const lista = buscando ? achados : grupo === 'comum' ? comRecentes(recentes) : fluidosDoGrupo(grupo);

  const escolher = (id: string) => {
    aoEscolher(id);
    setTexto('');
    campo.current?.blur();
  };

  return (
    <div class="busca-fluido">
      <label class="busca-fluido-campo">
        <span class="busca-fluido-caixa">
          <Icone nome="lupa" />
          <input ref={campo} type="search" aria-label="Buscar fluido" value={texto} placeholder="Ex.: 404, R410, 290"
            inputMode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck={false}
            enterKeyHint="search" aria-controls={idLista}
            onInput={(e) => setTexto((e.target as HTMLInputElement).value)}
            onFocus={(e) => {
              // O teclado sobe: leva o campo para o alto para os resultados aparecerem embaixo dele.
              const el = (e.currentTarget as HTMLElement).closest('.busca-fluido-campo');
              setTimeout(() => el?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }), 250);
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

      {!buscando && (
        <div class="chips" role="group" aria-label="Grupo de fluidos">
          {GRUPOS_FLUIDO.map((g) => (
            <button key={g.id} type="button" class={`chip${grupo === g.id ? ' ativo' : ''}`} aria-pressed={grupo === g.id}
              onClick={() => setGrupo(g.id)}>{g.nome}</button>
          ))}
        </div>
      )}
      {lista.length > 0 && (
        <>
          <DefsBotija />
          <ul class="fluido-catalogo" id={idLista} aria-label={buscando ? 'Fluidos encontrados' : 'Fluidos do grupo'}>
            {lista.map((f) => {
              const { numero, nome } = partesDoRotulo(f.rotulo);
              return (
                <li key={f.id}>
                  <button type="button" class={`ctrl-item fluido-item${f.id === valor ? ' ativo' : ''}`}
                    aria-pressed={f.id === valor} onClick={() => escolher(f.id)}>
                    <span class="vitrine"><Botija f={f} /></span>
                    <span class="ctrl-item-nome">{semQuebra(numero)}</span>
                    {nome && <span class="ctrl-item-sub">{nome}</span>}
                    <span class="ctrl-item-sub">{resumo(f)}</span>
                    <span class="ctrl-item-sub">{nomeDaCor(f)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p class="nota">
            Confirme sempre o gás pelo rótulo. As cores são as tradicionais da norma AHRI Guideline N; desde 2020 ela
            recomenda botija nova toda cinza. Aqui, cinza é fluido sem cor na norma e faixa vermelha é inflamável.
          </p>
        </>
      )}
      {fora && (
        <p class="nota busca-fluido-vazio">O {fora.rotulo} não está no app: {fora.motivo}. Use a tabela do fabricante.</p>
      )}
      {buscando && achados.length === 0 && !fora && (
        <p class="nota busca-fluido-vazio">Nenhum fluido com “{texto.trim()}”. Tente só os números, como 404 ou 134.</p>
      )}
    </div>
  );
}
