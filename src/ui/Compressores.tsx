import { useMemo, useRef, useState } from 'preact/hooks';
import {
  APLICACOES, CATALOGO_COMPRESSORES, FABRICANTES, NOME_APLICACAO, NOME_FABRICANTE, buscarCompressores, fichaTecnica, fluidosDoCatalogo,
  textoCapacidade, textoCorrente, textoEletrica, type Aplicacao, type Compressor, type Fabricante,
} from '../core/compressores';
import { Expansivel } from './comp/Expansivel';
import { Icone } from './comp/Icone';
import { FotoOuDesenho, IlustraCompressor, NOME_FORMA, fotoDoCatalogo, formaDoCompressor } from './comp/Ilustracoes';

/** Copia o texto; devolve o aviso que o técnico vê (o app roda sem internet, então só a área de transferência local). */
async function copiar(texto: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(texto);
    return 'Ficha copiada. Cole numa conversa ou nota.';
  } catch {
    return 'Não deu para copiar neste celular.';
  }
}

/** Grupo de botões de filtro: tocar de novo no escolhido tira o filtro. */
function Filtro<T extends string>({ rotulo, opcoes, valor, aoEscolher }: {
  rotulo: string;
  opcoes: readonly { id: T; nome: string }[];
  valor: T | null;
  aoEscolher: (v: T | null) => void;
}) {
  return (
    <div class="comp-filtro" role="group" aria-label={rotulo}>
      <span class="selecao-rotulo">{rotulo}</span>
      <div class="chips">
        {opcoes.map((o) => (
          <button type="button" key={o.id} class={`chip${valor === o.id ? ' ativo' : ''}`} aria-pressed={valor === o.id}
            onClick={() => aoEscolher(valor === o.id ? null : o.id)}>{o.nome}</button>
        ))}
      </div>
    </div>
  );
}

function Dado({ nome, valor, destaque }: { nome: string; valor: string; destaque?: boolean }) {
  return (
    <div class={`comp-dado${destaque ? ' destaque' : ''}`}>
      <dt>{nome}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

function CartaoCompressor({ c, aviso, aoCopiar }: { c: Compressor; aviso: boolean; aoCopiar: (c: Compressor) => void }) {
  const forma = formaDoCompressor(c);
  return (
    <article class="cartao comp-cartao" aria-label={`${NOME_FABRICANTE[c.fabricante]} ${c.modelo}`}>
      <header class="comp-topo">
        <div class="vitrine comp-vitrine">
          <FotoOuDesenho foto={fotoDoCatalogo(c.id, forma)} alt={`Foto do compressor ${c.modelo}`}
            desenho={<IlustraCompressor forma={forma} capacitor={c.partida === 'CSIR' || c.partida === 'CSR' || c.partida === 'PSC'} />} />
        </div>
        <div class="comp-nome">
          <span class="comp-fabricante">{NOME_FABRICANTE[c.fabricante]}</span>
          <h3 class="comp-modelo">{c.modelo}</h3>
          <span class="comp-forma">{NOME_FORMA[forma]}</span>
          <div class="comp-faixas" aria-label="Aplicação">
            {c.aplicacao.map((a) => <span key={a} class="comp-faixa" title={NOME_APLICACAO[a]}>{a}</span>)}
          </div>
        </div>
      </header>
      <dl class="comp-dados">
        <Dado nome="Fluido" valor={c.fluido} destaque />
        <Dado nome="Tensão" valor={textoEletrica(c.eletrica)} destaque />
        <Dado nome="Potência" valor={`${c.potencia_hp} HP`} />
        <Dado nome="Capacidade" valor={textoCapacidade(c)} />
        <Dado nome="RLA (nominal)" valor={textoCorrente(c.rla_A)} destaque />
        <Dado nome="LRA (rotor bloq.)" valor={c.lra_A === null ? 'partida pelo drive' : textoCorrente(c.lra_A)} destaque />
        <Dado nome="Motor / partida" valor={c.partida} />
        <Dado nome="Óleo" valor={c.oleo} />
      </dl>
      {c.obs && <p class="nota comp-obs">{c.obs}</p>}
      {!c.conferido && <p class="nota comp-tipico">Valor típico de catálogo: confirme na etiqueta do compressor.</p>}
      <button type="button" class="botao botao-principal comp-copiar" onClick={() => aoCopiar(c)}>
        <Icone nome={aviso ? 'ok' : 'enviar'} tamanho={20} />
        {aviso ? 'Copiado' : 'Copiar ficha técnica'}
      </button>
    </article>
  );
}

/**
 * Consulta › Compressores: digita o modelo da etiqueta (ou um pedaço) e vê a ficha elétrica e frigorífica.
 * Catálogo embutido no app (src/data/compressores.json): funciona sem internet.
 */
export function Compressores({ inicial = '' }: { /** Modelo que já abre digitado (vindo de uma busca). */ inicial?: string } = {}) {
  const [texto, setTexto] = useState(inicial);
  const [fabricante, setFabricante] = useState<Fabricante | null>(null);
  const [fluido, setFluido] = useState<string | null>(null);
  const [aplicacao, setAplicacao] = useState<Aplicacao | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const todos = CATALOGO_COMPRESSORES.compressores;
  const fluidos = useMemo(() => fluidosDoCatalogo(todos), [todos]);
  const achados = useMemo(() => buscarCompressores(texto, { fabricante, fluido, aplicacao }), [texto, fabricante, fluido, aplicacao]);
  const ativos = [fabricante && NOME_FABRICANTE[fabricante], fluido, aplicacao].filter(Boolean) as string[];
  const filtrando = ativos.length > 0;
  const resumoFiltros = filtrando ? ativos.join(' · ') : 'nenhum';

  const aoCopiar = async (c: Compressor) => {
    setMensagem(await copiar(fichaTecnica(c)));
    setCopiado(c.id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setCopiado(null); setMensagem(''); }, 2500);
  };
  const limparFiltros = () => { setFabricante(null); setFluido(null); setAplicacao(null); };

  return (
    <>
      <section class="cartao comp-busca">
        <label class="busca-fluido-campo">
          <span class="selecao-rotulo">Modelo do compressor</span>
          <span class="busca-fluido-caixa">
            <Icone nome="lupa" />
            <input ref={campo} type="search" value={texto} placeholder="Ex.: EM2U60HLP, NJ9232, zb21"
              inputMode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck={false}
              enterKeyHint="search" aria-label="Modelo do compressor"
              onInput={(e) => setTexto((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setTexto(''); }} />
            {texto && (
              <button type="button" class="busca-fluido-limpar" aria-label="Limpar busca"
                onClick={() => { setTexto(''); campo.current?.focus(); }}>
                <Icone nome="fechar" tamanho={18} />
              </button>
            )}
          </span>
        </label>
        <Expansivel classe="comp-filtros" titulo="Filtros" resumo={resumoFiltros}>
          <Filtro rotulo="Fabricante" valor={fabricante} aoEscolher={setFabricante}
            opcoes={FABRICANTES.map((f) => ({ id: f, nome: f === 'copeland' ? 'Copeland' : NOME_FABRICANTE[f] }))} />
          <Filtro rotulo="Fluido refrigerante" valor={fluido} aoEscolher={setFluido} opcoes={fluidos.map((f) => ({ id: f, nome: f }))} />
          <Filtro rotulo="Faixa de aplicação" valor={aplicacao} aoEscolher={setAplicacao} opcoes={APLICACOES.map((a) => ({ id: a, nome: a }))} />
          <p class="nota comp-legenda">
            LBP: {NOME_APLICACAO.LBP}. MBP: {NOME_APLICACAO.MBP}. HBP: {NOME_APLICACAO.HBP}.
          </p>
        </Expansivel>
      </section>

      <p class="comp-contagem" role="status" aria-live="polite">
        {achados.length === 1 ? '1 compressor' : `${achados.length} compressores`}
        {filtrando && <button type="button" class="botao botao-texto" onClick={limparFiltros}>Limpar filtros</button>}
      </p>

      {achados.map((c) => <CartaoCompressor key={c.id} c={c} aviso={copiado === c.id} aoCopiar={aoCopiar} />)}

      {achados.length === 0 && (
        <p class="nota comp-vazio">
          Nenhum compressor com {texto.trim() ? `“${texto.trim()}”` : 'esses filtros'}. Tente só o começo do código, como NJ92 ou ZB21, ou tire algum filtro.
        </p>
      )}

      <p class="nota">{CATALOGO_COMPRESSORES.aviso}</p>
      <p class="nota">Capacidade na condição ASHRAE da primeira faixa de cada modelo. LBP: {CATALOGO_COMPRESSORES.condicoesCapacidade.LBP}. MBP: {CATALOGO_COMPRESSORES.condicoesCapacidade.MBP}. HBP: {CATALOGO_COMPRESSORES.condicoesCapacidade.HBP}.</p>
      <div class="comp-aviso-copia" role="status" aria-live="polite">{mensagem}</div>
    </>
  );
}
