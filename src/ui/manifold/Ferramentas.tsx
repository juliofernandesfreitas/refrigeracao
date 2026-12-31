/** Tema Manifold › Ferramentas: as doze em quatro grupos, com busca que também acha fluido, compressor e controlador. */
import { cls } from '../comp/familia';
import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { NOME_FABRICANTE, buscarCompressores } from '../../core/compressores';
import { buscarModelos } from '../../core/controladores/busca';
import { CONTROLADORES } from '../../core/controladores/catalogo';
import { buscarFluidos } from '../buscaFluido';
import { TrocaFluido } from '../comp/BuscaFluido';
import { FichaFluido } from '../FichaFluido';
import { Icone } from '../comp/Icone';
import { GRUPOS_FERRAMENTAS, buscarFerramentas, type Ferramenta } from './telas';
import { Grade, Linha, Lista } from './pecas';

/** Quantos itens de cada catálogo a busca mostra (o resto está na ferramenta). */
const LIMITE = 5;

interface PropsFerramentas {
  /** `arg`: o fluido, o compressor ou o controlador que já abre escolhido. */
  aoAbrir: (id: Ferramenta, arg?: string) => void;
  texto: string; setTexto: (t: string) => void;
}
/** A busca (campo e achados) é a mesma em todos os temas; o que muda é como as ferramentas aparecem sem busca. */
export function Ferramentas({ aoAbrir, texto, setTexto, children }: PropsFerramentas & { children?: ComponentChildren }) {
  const q = texto.trim();
  const achados = useMemo(() => (q.length < 2 ? null : {
    ferramentas: buscarFerramentas(q),
    fluidos: buscarFluidos(q).slice(0, LIMITE),
    compressores: buscarCompressores(q).slice(0, LIMITE),
    controladores: buscarModelos(CONTROLADORES, q).slice(0, LIMITE),
  }), [q]);
  const vazio = achados && Object.values(achados).every((l) => l.length === 0);
  return (
    <>
      <label class={cls('mf-busca')}>
        <Icone nome="lupa" />
        <input type="search" value={texto} placeholder="Ferramenta, gás ou modelo" aria-label="Buscar ferramenta, gás, compressor ou controlador"
          autocomplete="off" autocorrect="off" spellcheck={false} enterKeyHint="search" onInput={(e) => setTexto((e.target as HTMLInputElement).value)} />
        {texto && <button type="button" aria-label="Limpar busca" onClick={() => setTexto('')}><Icone nome="fechar" tamanho={20} /></button>}
      </label>
      {!achados && (children ?? GRUPOS_FERRAMENTAS.map((g) => (
        <section class={cls('mf-secao')} key={g.nome}><h2>{g.nome}</h2><Grade itens={g.itens} aoAbrir={aoAbrir} /></section>
      )))}
      {achados && (
        <div aria-live="polite">
          {achados.ferramentas.length > 0 && <Lista>{achados.ferramentas.map((f) => <Linha key={f.id} icone={f.icone} titulo={f.nome} aoTocar={() => aoAbrir(f.id)} />)}</Lista>}
          {achados.fluidos.length > 0 && (
            <section class={cls('mf-secao')}><h2>Fluidos</h2><Lista>{achados.fluidos.map((f) => <Linha key={f.id} titulo={f.rotulo} aoTocar={() => aoAbrir('fluido', f.id)} />)}</Lista></section>
          )}
          {achados.compressores.length > 0 && (
            <section class={cls('mf-secao')}><h2>Compressores</h2><Lista>{achados.compressores.map((c) => <Linha key={c.id} titulo={c.modelo} sub={`${NOME_FABRICANTE[c.fabricante]}, ${c.fluido}`} aoTocar={() => aoAbrir('compressores', c.modelo)} />)}</Lista></section>
          )}
          {achados.controladores.length > 0 && (
            <section class={cls('mf-secao')}><h2>Controladores</h2><Lista>{achados.controladores.map((c) => <Linha key={c.id} titulo={c.modelo} sub={c.marca} aoTocar={() => aoAbrir('controladores', c.id)} />)}</Lista></section>
          )}
          {vazio && <p class="nota">Nada encontrado para “{q}”. Tente só o número do gás ou uma parte do modelo.</p>}
        </div>
      )}
    </>
  );
}

/** Ficha de um fluido, com a botija e a troca para ver outro (não muda o fluido das contas). */
export function TelaFluido({ inicial, recentes }: { inicial: string; recentes: readonly string[] }) {
  const [id, setId] = useState(inicial);
  return (
    <>
      <TrocaFluido valor={id} aoEscolher={setId} recentes={recentes} />
      <FichaFluido id={id} />
      <p class="nota">Só consulta: o fluido das contas continua o mesmo.</p>
    </>
  );
}
