import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Cartao } from './campos';
import { Icone } from './comp/Icone';
import { FotoOuDesenho, FrenteControlador, fotoDoCatalogo, resumoControlador } from './comp/Ilustracoes';
import { CONTROLADORES, acharControlador, marcas, modelosDaMarca, vistaDaLigacao } from '../core/controladores/catalogo';
import { textoDoBorne } from '../core/controladores/borne';
import { buscarEm, buscarModelos } from '../core/controladores/busca';
import { GeradorParametros } from './GeradorParametros';
import { DiagramaEletrico } from './DiagramaEletrico';
import { DesenhosLigacao } from './DesenhosLigacao';
import { acharCircuito } from '../core/diagramas/catalogo';
import type { Cadastro } from './cadastro';
import {
  CATEGORIAS, FUNCOES_BORNE, nomeCategoria,
  type Borne, type Categoria, type Controlador, type FuncaoBorne, type Parametro,
} from '../core/controladores/tipos';

/** Último modelo aberto: fica guardado no celular para voltar direto nele no próximo atendimento. */
const CHAVE = 'refrigeracao.controlador.v1';

function lerUltimo(): string | null {
  try { return (JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as { id?: string } | null)?.id ?? null; } catch { return null; }
}

/** Número como o técnico lê: vírgula decimal e sinal de menos de verdade. */
export function numero(n: number): string {
  const t = Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(n).toFixed(1).replace('.', ',');
  return n < 0 ? `−${t}` : t;
}

const comUnidade = (n: number, u: Parametro['unidade']) => (u === 'código' ? numero(n) : `${numero(n)} ${u}`);

/** Valor padrão por extenso: nas escolhas, o que o número quer dizer. */
export function padraoTexto(p: Parametro): string {
  if (p.padrao === undefined) return p.padraoManual ?? 'Não informado pelo fabricante';
  const o = p.opcoes?.find((x) => x.valor === p.padrao);
  return o ? `${o.visor ?? numero(o.valor)} · ${o.rotulo}` : comUnidade(p.padrao, p.unidade);
}

type Aba = 'parametros' | 'ligacao' | 'manual' | 'gerar';

/**
 * Consulta › Controladores: funções, faixas e padrões de fábrica e a ligação dos bornes, por marca e modelo.
 * Os dados vêm de assets/controladores (um JSON por modelo) e funcionam sem internet.
 */
export function Controladores({ cadastro, inicial }: { cadastro?: Cadastro; /** Modelo que já abre escolhido (vindo de uma busca). */ inicial?: string } = {}) {
  const [id, setId] = useState<string | null>(() => acharControlador(inicial ?? lerUltimo())?.id ?? null);
  const c = acharControlador(id);
  const [marca, setMarca] = useState<string>(() => c?.marca ?? marcas()[0]);
  const [abaEscolhida, setAba] = useState<Aba>('parametros');
  // O Gerador só aparece nos modelos que dizem o papel de cada função (setpoint, degelo…); nos outros fica de fora.
  const temGerador = !!c?.parametros.some((p) => p.papel);
  // A aba Manual só existe nos modelos cuja ficha traz especificações, alarmes ou procedimentos do manual.
  const temManual = !!c && !!(c.especificacoes?.length || c.sinalizacoes?.length || c.procedimentos?.length);
  const aba: Aba = (abaEscolhida === 'gerar' && !temGerador) || (abaEscolhida === 'manual' && !temManual) ? 'parametros' : abaEscolhida;
  const [texto, setTexto] = useState('');
  const [todos, setTodos] = useState(false);
  const [categoria, setCategoria] = useState<Categoria | null>(null);

  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify({ id })); } catch { /* sem armazenamento */ } }, [id]);

  const [busca, setBusca] = useState('');
  const achadosModelos = useMemo(() => buscarModelos(CONTROLADORES, busca), [busca]);
  const buscandoModelo = busca.trim() !== '';
  const cabecaRef = useRef<HTMLDivElement>(null);
  const topoRef = useRef<HTMLDivElement>(null);
  // Modelo novo: a ficha começa do zero (aba, busca de função e categoria da anterior não ficam).
  const escolherModelo = (m: Controlador) => { setId(m.id); setMarca(m.marca); setCategoria(null); setAba('parametros'); setTexto(''); setTodos(false); };
  const trocarControladora = () => { setId(null); setCategoria(null); setAba('parametros'); setTexto(''); setTodos(false); };
  // A cada troca de tela (biblioteca ↔ ficha) leva a rolagem ao começo do conteúdo, descontando o topo fixo do app.
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    const el = (id ? cabecaRef : topoRef).current;
    if (!el) return;
    const topo = document.querySelector('.painel-topo')?.getBoundingClientRect().bottom ?? 0;
    window.scrollBy?.({ top: el.getBoundingClientRect().top - topo - 8 });
  }, [id]);
  const buscandoTodos = todos && texto.trim() !== '';

  if (c) {
    return (
      <div ref={cabecaRef} key={c.id} class="ctrl-tela">
        <section class="ctrl-cabeca" aria-label="Modelo escolhido">
          <button type="button" class="ctrl-trocar" onClick={trocarControladora}><Icone nome="esquerda" tamanho={16} />Trocar controladora</button>
          <div class="vitrine"><FotoOuDesenho foto={fotoDoCatalogo(c.id)} alt={`Foto do ${c.marca} ${c.modelo}`} desenho={<FrenteControlador c={c} />} /></div>
          <p class="ctrl-marca">{c.marca}</p>
          <h2 class="ctrl-modelo">{c.modelo}</h2>
          <p class="ctrl-resumo">{c.resumo}</p>
        </section>

        <div class="ctrl-abas" role="tablist" aria-label="Conteúdo do modelo">
          <button type="button" role="tab" aria-selected={aba === 'parametros'} class={aba === 'parametros' ? 'ativa' : ''} onClick={() => setAba('parametros')}><Icone nome="ajustes" tamanho={22} espessura={2} />Parâmetros</button>
          <button type="button" role="tab" aria-selected={aba === 'ligacao'} class={aba === 'ligacao' ? 'ativa' : ''} onClick={() => setAba('ligacao')} aria-label="Diagrama elétrico"><Icone nome="raio" tamanho={22} espessura={2} />Diagrama</button>
          {temManual && <button type="button" role="tab" aria-selected={aba === 'manual'} class={aba === 'manual' ? 'ativa' : ''} onClick={() => setAba('manual')}><Icone nome="livro" tamanho={22} espessura={2} />Manual</button>}
          {temGerador && <button type="button" role="tab" aria-selected={aba === 'gerar'} class={aba === 'gerar' ? 'ativa' : ''} onClick={() => setAba('gerar')}><Icone nome="ia" tamanho={22} espessura={2} />Gerar</button>}
        </div>

        {aba === 'parametros' && (
          <Parametros c={c} texto={texto} setTexto={setTexto} todos={buscandoTodos} setTodos={setTodos} marcarTodos={todos}
            categoria={categoria} setCategoria={setCategoria} abrirModelo={escolherModelo} />
        )}
        {aba === 'ligacao' && <Ligacao c={c} />}
        {aba === 'manual' && temManual && <ManualDoModelo c={c} />}
        {aba === 'gerar' && temGerador && <GeradorParametros c={c} cadastro={cadastro} abrirModelo={escolherModelo} />}
      </div>
    );
  }

  return (
    <div ref={topoRef} class="ctrl-tela">
      <Cartao titulo="Marca e modelo">
        <div class="busca-fluido ctrl-busca-modelo">
          <label class="busca-fluido-campo">
            <span class="ctrl-rotulo">Buscar controladora</span>
            <span class="busca-fluido-caixa">
              <Icone nome="lupa" />
              <input type="search" value={busca} placeholder="Fabricante, modelo ou código. Ex.: full gauge, tc900, mt-512"
                autocomplete="off" autocorrect="off" spellcheck={false} enterKeyHint="search"
                onInput={(e) => setBusca((e.target as HTMLInputElement).value)} />
              {busca && (
                <button type="button" class="busca-fluido-limpar" aria-label="Limpar busca" onClick={() => setBusca('')}>
                  <Icone nome="fechar" />
                </button>
              )}
            </span>
          </label>
        </div>
        {!buscandoModelo && (
          <>
            <p class="ctrl-rotulo" id="ctrl-marca">Marca</p>
            <div class="chips" role="group" aria-labelledby="ctrl-marca">
              {marcas().map((m) => (
                <button type="button" class={`chip chip-grande${marca === m ? ' ativo' : ''}`} aria-pressed={marca === m} onClick={() => setMarca(m)}>{m}</button>
              ))}
            </div>
          </>
        )}
        <p class="ctrl-rotulo" id="ctrl-modelo">Modelo</p>
        <div class="ctrl-catalogo" role="group" aria-labelledby="ctrl-modelo">
          {(buscandoModelo ? achadosModelos : modelosDaMarca(marca)).map((m) => (
            <button type="button" class={`ctrl-item${id === m.id ? ' ativo' : ''}`} aria-pressed={id === m.id}
              onClick={() => escolherModelo(m)}>
              <span class="vitrine"><FotoOuDesenho foto={fotoDoCatalogo(m.id)} alt={`Foto do ${m.marca} ${m.modelo}`} desenho={<FrenteControlador c={m} />} /></span>
              <span class="ctrl-item-nome">{m.modelo}</span>
              <span class="ctrl-item-sub">{buscandoModelo ? `${m.marca} · ${resumoControlador(m)}` : resumoControlador(m)}</span>
            </button>
          ))}
        </div>
        <p class="nota" aria-live="polite">
          {buscandoModelo
            ? (achadosModelos.length === 0 ? 'Nenhuma controladora encontrada. Confira o nome ou apague parte do texto.' : `${achadosModelos.length} ${achadosModelos.length === 1 ? 'controladora encontrada' : 'controladoras encontradas'}.`)
            : `${CONTROLADORES.length} modelos no catálogo. Outras marcas (Ageon, Carel, Danfoss…) entram como novos arquivos, sem mudar o app.`}
        </p>
      </Cartao>

      <p class="nota ctrl-vazio">Escolha a marca e o modelo para ver as funções, o diagrama elétrico e o manual.</p>
    </div>
  );
}

function Parametros({ c, texto, setTexto, todos, marcarTodos, setTodos, categoria, setCategoria, abrirModelo }: {
  c: Controlador;
  texto: string; setTexto: (t: string) => void;
  /** Busca valendo para todo o catálogo agora (marcado e com texto). */
  todos: boolean; marcarTodos: boolean; setTodos: (v: boolean) => void;
  categoria: Categoria | null; setCategoria: (c: Categoria | null) => void;
  abrirModelo: (c: Controlador) => void;
}) {
  const achados = useMemo(() => buscarEm(todos ? CONTROLADORES : [c], texto), [c, texto, todos]);
  const usadas = CATEGORIAS.filter((k) => c.parametros.some((p) => p.categoria === k.id));
  const lista = todos || !categoria ? achados : achados.filter((a) => a.parametro.categoria === categoria);

  return (
    <>
      <Cartao titulo="Como entrar nas funções">
        <p class="ctrl-acesso">{c.acesso}</p>
      </Cartao>

      <div class="busca-fluido ctrl-busca">
        <label class="busca-fluido-campo">
          <span class="ctrl-rotulo">Buscar função</span>
          <span class="busca-fluido-caixa">
            <Icone nome="lupa" />
            <input type="search" value={texto} placeholder="Ex.: F01, r.d, degelo, retardo"
              autocomplete="off" autocorrect="off" spellcheck={false} enterKeyHint="search"
              onInput={(e) => setTexto((e.target as HTMLInputElement).value)} />
            {texto && (
              <button type="button" class="busca-fluido-limpar" aria-label="Limpar busca" onClick={() => setTexto('')}>
                <Icone nome="fechar" />
              </button>
            )}
          </span>
        </label>
        <label class="ctrl-todos">
          <input type="checkbox" checked={marcarTodos} onChange={(e) => setTodos((e.target as HTMLInputElement).checked)} />
          Buscar em todos os modelos
        </label>
      </div>

      {!todos && (
        <div class="chips ctrl-categorias" role="group" aria-label="Categoria">
          <button type="button" class={`chip${categoria === null ? ' ativo' : ''}`} aria-pressed={categoria === null} onClick={() => setCategoria(null)}>Todas</button>
          {usadas.map((k) => (
            <button type="button" class={`chip${categoria === k.id ? ' ativo' : ''}`} aria-pressed={categoria === k.id} onClick={() => setCategoria(k.id)}>{k.nome}</button>
          ))}
        </div>
      )}

      <p class="nota" aria-live="polite">
        {lista.length === 0 ? 'Nenhuma função encontrada.' : `${lista.length} ${lista.length === 1 ? 'função' : 'funções'}${todos ? ' em todos os modelos' : ''}.`}
      </p>

      <ul class="ctrl-lista">
        {lista.map(({ controlador, parametro: p }) => (
          <li class="ctrl-param" key={`${controlador.id}.${p.codigo}`}>
            <div class="ctrl-param-topo">
              <span class="ctrl-codigo">{p.codigo}</span>
              <div class="ctrl-param-nome">
                <h3>{p.nome}</h3>
                <span class={`ctrl-cat ctrl-cat-${p.categoria}`}>{nomeCategoria(p.categoria)}</span>
              </div>
            </div>
            {todos && (
              <button type="button" class="ctrl-de-modelo" onClick={() => abrirModelo(controlador)}>
                {controlador.marca} {controlador.modelo}<Icone nome="direita" tamanho={16} />
              </button>
            )}
            <p class="ctrl-descricao">{p.descricao}</p>
            <dl class="ctrl-valores">
              <div><dt>Faixa</dt><dd>{p.faixaManual ?? (p.opcoes ? `${numero(p.min)} a ${numero(p.max)}` : `${numero(p.min)} a ${comUnidade(p.max, p.unidade)}`)}</dd></div>
              <div><dt>Padrão de fábrica</dt><dd>{p.padraoManual && !p.opcoes ? p.padraoManual : padraoTexto(p)}</dd></div>
            </dl>
            {p.opcoes && (
              <ul class="ctrl-opcoes">
                {p.opcoes.map((o) => <li><strong>{o.visor ?? numero(o.valor)}</strong> {o.rotulo}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** O que o manual traz além dos parâmetros: procedimentos, alarmes e códigos de erro, especificações técnicas. */
function ManualDoModelo({ c }: { c: Controlador }) {
  return (
    <>
      {c.procedimentos && c.procedimentos.length > 0 && (
        <Cartao titulo="Procedimentos de configuração">
          <div class="ctrl-proc">
            {c.procedimentos.map((p, i) => (
              <details key={p.titulo} open={i === 0}>
                <summary>{p.titulo}</summary>
                <ol>{p.passos.map((s) => <li>{s}</li>)}</ol>
              </details>
            ))}
          </div>
        </Cartao>
      )}
      {c.sinalizacoes && c.sinalizacoes.length > 0 && (
        <Cartao titulo="Alarmes e códigos de erro">
          <ul class="ctrl-linhas ctrl-alarmes">
            {c.sinalizacoes.map((s) => (
              <li>
                <strong class={`ctrl-alarme-cod${s.codigo.length > 6 ? ' longo' : ''}`}>{s.codigo}</strong>
                <div class="ctrl-linha-texto">
                  <p>{s.significado}</p>
                  {s.acao && <p class="nota">{s.acao}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
      {c.especificacoes && c.especificacoes.length > 0 && (
        <Cartao titulo="Especificações técnicas">
          <dl class="ctrl-valores ctrl-espec">
            {c.especificacoes.map((e) => <div><dt>{e.item}</dt><dd>{e.valor}</dd></div>)}
          </dl>
        </Cartao>
      )}
      <p class="nota">Fonte: {c.conferencia.fonte}{c.conferencia.versaoManual ? ` (${c.conferencia.versaoManual})` : ''}.</p>
    </>
  );
}

/** Cor de identificação de cada função no desenho (a fiação de verdade segue a NBR 5410). */
const ORDEM_FUNCOES: FuncaoBorne[] = ['alimentacao', 'sensor_s1', 'sensor_s2', 'sensor_s3', 'sensor_s4', 'sensor_s5', 'sensor_s6', 'sensor_p1', 'valvula', 'comum', 'rele_compressor', 'rele_degelo', 'rele_ventilador', 'rele_alarme', 'rele_aux', 'rele_aux3', 'rele_aux4', 'rele_luz', 'rele_termostato', 'rele_umidade', 'rele_bomba', 'rele_d1', 'rele_d2', 'rele_d3', 'rele_d4', 'rele_d5', 'rele_d6', 'saida_analogica', 'entrada', 'serial'];

function Ligacao({ c }: { c: Controlador }) {
  const bornes = [...c.ligacao.bornes].sort((a, b) => a.numero - b.numero);
  const usadas = ORDEM_FUNCOES.filter((f) => bornes.some((b) => b.funcao === f));
  // Modelo com circuito cadastrado (assets/diagramas): diagrama gráfico interativo, com a figura do manual logo abaixo
  // para conferir. Sem circuito, vale a figura fixa do manual ou, sem ela, a régua simples.
  const vista = vistaDaLigacao(c, !!acharCircuito(c.id));
  const fixo = vista === 'desenho_fixo';
  const circuito = vista === 'interativo' ? acharCircuito(c.id) : undefined;
  return (
    <>
      {fixo && <DesenhosLigacao c={c} />}
      <div class="alerta critico" role="note">
        <Icone nome="alerta" />
        <div>
          {c.ligacao.avisos.map((a) => <p>{a}</p>)}
        </div>
      </div>

      {c.ligacao.semEsquema ? (
        <Cartao titulo="Esquema de ligação">
          <p>O manual de uso deste modelo não traz o esquema de ligação, e o app não inventa números de bornes. Use a etiqueta colada no módulo base e o manual de instalação do fabricante.</p>
        </Cartao>
      ) : (
        <>
      {fixo ? null : circuito ? <><DiagramaEletrico c={c} circuito={circuito} />{(c.ligacao.desenhos?.length ?? 0) > 0 && <DesenhosLigacao c={c} />}</> : (
      <Cartao titulo="Régua de bornes" classe="ctrl-desenho-cartao">
        <Bornes bornes={bornes} />
        <ul class="ctrl-legenda" aria-label="Legenda das cores">
          {usadas.map((f) => <li><span class={`ctrl-cor ctrl-f-${f}`} aria-hidden="true" />{FUNCOES_BORNE[f]}</li>)}
        </ul>
        <p class="nota">Cores só para identificar no app. Na fiação: neutro azul-claro e terra verde-amarelo (NBR 5410).</p>
      </Cartao>
      )}

      <Cartao titulo="Tabela de ligação">
        <ul class="ctrl-linhas ctrl-bornes">
          {bornes.map((b) => {
            const t = textoDoBorne(b);
            return (
              <li>
                <span class={`ctrl-num ctrl-f-${b.funcao}`}><span class="so-leitor">Borne </span>{b.numero}</span>
                <div class="ctrl-linha-texto">
                  <p class="ctrl-linha-titulo">{t.titulo}</p>
                  {t.ligacao && <p>{t.ligacao}</p>}
                  {b.detalhe && <p class="nota">{b.detalhe}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Cartao>

        </>
      )}

      <Cartao titulo="Relés de saída">
        <ul class="ctrl-reles">
          {c.ligacao.reles.map((r) => (
            <li>
              <span class={`ctrl-cor ctrl-f-${r.funcao}`} aria-hidden="true" />
              <div>
                <p class="ctrl-rele-nome">{FUNCOES_BORNE[r.funcao]} {r.bornes.length > 0 && <span class="nota">bornes {r.bornes.join(' e ')}</span>}</p>
                <p class="ctrl-rele-max">
                  Máx. {r.correnteMax_A !== undefined && `${numero(r.correnteMax_A)} A · `}{numero(r.tensaoMax_V)} Vac{r.potenciaMax && ` · ${r.potenciaMax}`}{r.contato && ` · contato ${r.contato}`}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p class="nota">Acima desses limites, ligue a carga por contatora e use o relé do controlador só para a bobina.</p>
      </Cartao>

      <Cartao titulo="Dados do modelo">
        <dl class="ctrl-valores">
          <div><dt>Alimentação</dt><dd>{c.alimentacao}</dd></div>
          {c.sensores && <div><dt>Sensores</dt><dd>{c.sensores.join('; ')}</dd></div>}
        </dl>
      </Cartao>
    </>
  );
}

/** Régua de bornes desenhada em SVG: cada borne com o número e a cor da função; o fio desce até o nome. */
function Bornes({ bornes }: { bornes: Borne[] }) {
  const L = 44, G = 6, M = 8;
  const largura = M * 2 + bornes.length * L + (bornes.length - 1) * G;
  const altura = 214;
  return (
    <div class="ctrl-desenho">
      <svg viewBox={`0 0 ${largura} ${altura}`} width="100%" style={`max-width:${largura}px`} role="img"
        aria-label={`Régua de bornes: ${bornes.map((b) => `${b.numero} ${FUNCOES_BORNE[b.funcao]}`).join(', ')}`}>
        <rect x="1" y="1" width={largura - 2} height="62" rx="8" class="ctrl-svg-corpo" />
        {bornes.map((b, i) => {
          const x = M + i * (L + G);
          const cx = x + L / 2;
          return (
            <g class={`ctrl-f-${b.funcao}`}>
              <rect x={x} y="9" width={L} height="46" rx="6" class="ctrl-svg-borne" />
              <circle cx={cx} cy="22" r="5" class="ctrl-svg-parafuso" />
              <text x={cx} y="47" text-anchor="middle" class="ctrl-svg-num">{b.numero}</text>
              <line x1={cx} y1="63" x2={cx} y2="92" class="ctrl-svg-fio" />
              <text x={cx} y="98" transform={`rotate(90 ${cx} 98)`} class="ctrl-svg-rotulo">{FUNCOES_BORNE[b.funcao]}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
