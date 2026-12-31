/**
 * Tema Modos: a tela inicial. Junta a sessão (leituras e contas que o app já tem), o modo escolhido e as ações,
 * e mostra o módulo de medir. Os módulos ficam num Shadow DOM: os estilos deles não se misturam com os dos outros temas.
 */
import './../../estilo/modos/fontes.css';
import { Component, type ComponentChildren, type VNode } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fmtRelogio } from '../../core/gravacao';
import type { Perfil } from '../../core/perfis';
import { useModoTeste } from '../../bluetooth/teste';
import casca from '../../estilo/modos/casca.css?inline';
import comum from '../../estilo/modos/comum.css?inline';
import tamanho from '../../estilo/modos/tamanho.css?inline';
import { useCamada } from '../comp/camadas';
import type { Config } from '../config';
import { useGravacaoAtual } from '../gravacoes';
import type { Campos } from '../leituras';
import { useManifoldAoVivo } from '../ManifoldBluetooth';
import { usePausa, useSegundo } from '../new/base';
import { LUZES, useLuz, useLuzResolvida } from '../tema';
import { Ic, Rolagem, Sessao, type Contexto, type NomeIc } from './base';
import { IDENTIDADES, MODOS, MOVIMENTOS, modoAtual, useEscolhas, versaoAtual, type IdModo, type Versao } from './escolhas';
import type { AcoesModos } from './funcoes';
import { regrasDaIdentidade } from './identidade';
import { faixaLetra, useEscalaDaLetra } from './letra';
import { VERSOES, carregar, pronto, type Pacote } from './modulos';
import { Mov } from './movimento';
import { Historico, montarSessao, type EntradaSessao } from './sessao';

const ICONES: Record<IdModo, NomeIc> = { inst: 'mostrador', sup: 'planta', aten: 'chegar', eng: 'livro' };
const historico = new Historico();
/** Lembretes do tipo de sistema, que valem sempre: ficam no Resultado, como na gravação, e não ocupam a tela do modo. */
const LEMBRETE = /^(Inverter|Sistema com reservatório|SA alvo)/;

export interface PropsModos {
  cfg: Config; perfil: Perfil; leituras: Campos; auto: Campos;
  /** O que o manifold está mandando agora: a curva só guarda a leitura depois de ela entrar nos campos. */
  camposBt: Campos | null;
  resultado: EntradaSessao['resultado']; diag: EntradaSessao['diag'];
  /** Onde se está medindo: o aparelho ou atendimento aberto; sem ele, o tipo de sistema. */
  local: string; equipamentos: Contexto['equipamentos']; acoes: AcoesModos; avisoAtualizacao: boolean;
}

/** Um módulo com defeito não pode levar o app junto: as leituras e a gravação seguem, e há um caminho para Medir. */
class Protecao extends Component<{ children: ComponentChildren; medir: () => void }, { falhou: boolean }> {
  state = { falhou: false };
  componentDidCatch(e: unknown) { console.error('Tema Modos:', e); this.setState({ falhou: true }); }
  render() {
    const { children, medir } = this.props;
    return this.state.falhou ? <div class="qt-falha"><p>Esta tela falhou. As leituras e a gravação continuam.</p><button onClick={medir}>Abrir Medir</button></div> : children;
  }
}

/** Caixa isolada: o que está dentro não herda os estilos do app nem os afeta. */
function Isolado({ children }: { children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), [raiz, setRaiz] = useState<ShadowRoot | null>(null);
  useLayoutEffect(() => { const d = ref.current!; setRaiz(d.shadowRoot ?? d.attachShadow({ mode: 'open' })); }, []);
  return <div class="modos-tela" ref={ref}>{raiz && createPortal(<>{children}</>, raiz as unknown as Element)}</div>;
}

function Gravando({ abrir }: { abrir: () => void }) {
  const g = useGravacaoAtual(), agora = useSegundo(!!g);
  if (!g) return null;
  const t = fmtRelogio(Math.max(0, (agora - g.inicio) / 1000));
  return <button class="qt-grav" onClick={abrir} aria-label={`Gravando há ${t}. Ver e encerrar`}><i />{t}</button>;
}

function Opcao<T extends string>({ nome, ops, v, poe }: { nome: string; ops: readonly { id: T; nome: string }[]; v: T; poe: (v: T) => void }) {
  return <div class={`qt-op${ops.length === 3 ? ' tres' : ''}`} role="group" aria-label={nome}><span>{nome}</span><div>{ops.map((o) => <button key={o.id} aria-pressed={o.id === v} onClick={() => poe(o.id)}>{o.nome}</button>)}</div></div>;
}

function Menu({ fechar, acoes, avisoAtualizacao }: { fechar: () => void; acoes: AcoesModos; avisoAtualizacao: boolean }) {
  const [x, poe] = useEscolhas(), [luz, setLuz] = useLuz();
  useCamada(true, fechar);
  const vai = (f: () => void) => () => { fechar(); f(); };
  return (
    <div class="mo-fundo" onClick={fechar}><nav class="mo-lista" aria-label="Modos e aparência" onClick={(ev) => ev.stopPropagation()} onKeyDown={(ev) => { if (ev.key === 'Escape') fechar(); }}>
      {MODOS.map((m) => <button key={m.id} class="qt-m" data-modo={m.id} aria-current={m.id === x.modo ? 'page' : undefined} onClick={vai(() => poe({ modo: m.id }))}><i class="qt-ic"><Ic n={ICONES[m.id]} t={26} /></i><span><strong>{m.nome}</strong>{m.para}</span></button>)}
      <div class="qt-atal">
        <button onClick={vai(() => acoes.lugar({ aba: 'medir', medir: 'pressoes' }))}><Ic n="mostrador" />Medir</button>
        <button onClick={vai(() => acoes.lugar({ aba: 'ferramentas' }))}><Ic n="livro" />Ferramentas</button>
        <button onClick={vai(() => acoes.lugar({ aba: 'servicos' }))}><Ic n="ficha" />Serviços</button>
        <button onClick={vai(() => acoes.abrir('ajustes'))} aria-label={avisoAtualizacao ? 'Ajustes, há novidade' : 'Ajustes'}><Ic n="ajuste" />Ajustes{avisoAtualizacao && <i class="qt-pt" />}</button>
      </div>
      <div class="qt-ap">
        <Opcao nome="Identidade" ops={IDENTIDADES} v={x.identidade} poe={(identidade) => poe({ identidade })} />
        <Opcao nome="Tema" ops={LUZES} v={luz} poe={setLuz} />
        <Opcao nome="Animação" ops={MOVIMENTOS} v={x.movimento} poe={(movimento) => poe({ movimento })} />
        <p>Na econômica, ventiladores e bolhas descansam 6 s depois do último toque. São ilustração: parados no desenho não querem dizer parados na máquina.</p>
      </div>
    </nav></div>
  );
}

/** Mostra a versão pedida; enquanto ela carrega na primeira vez, fica o fundo da barra. */
function usePacote(v: Versao): Pacote | undefined {
  const [, r] = useState(0), p = pronto(v);
  useEffect(() => { if (!pronto(v)) void carregar(v).then(() => r((x) => x + 1)); }, [v]);
  // Com a tela já no ar, busca as outras versões: a troca de modo não espera arquivo.
  useEffect(() => {
    const resto = () => { for (const x of VERSOES) if (!pronto(x)) void carregar(x).catch(() => {}); };
    const w = window as Window & { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(resto, { timeout: 4000 }) : window.setTimeout(resto, 1500);
    return () => { if (w.cancelIdleCallback) w.cancelIdleCallback(id); else clearTimeout(id); };
  }, []);
  return p;
}

export function TelaModos(p: PropsModos) {
  const { cfg, perfil, leituras, resultado, diag, acoes } = p;
  const m = useManifoldAoVivo(), desde = usePausa(), [teste] = useModoTeste(), luz = useLuzResolvida(), escala = useEscalaDaLetra();
  const [x] = useEscolhas(), M = modoAtual(x), v = versaoAtual(x), [, poe] = useEscolhas(), [menu, setMenu] = useState(false), pacote = usePacote(v);
  const aoVivo = m.estado === 'lendo' && !!m.leitura, semSinal = !aoVivo && m.reconectando;
  const L = useMemo(() => montarSessao({ cfg, perfil, leituras, auto: p.auto, resultado, diag, aoVivo, semSinal }),
    [cfg.fluido, cfg.unidade, cfg.altitude, perfil, leituras, p.auto.tArCondensador, resultado, diag, aoVivo, semSinal]);
  const emDia = !!p.camposBt && Object.entries(p.camposBt).every(([k, y]) => leituras[k] === y);
  const hist = historico.somar(L, emDia && desde === null ? m.quando : null);
  const ref = useRef(acoes); ref.current = acoes;
  const fixas = useMemo<AcoesModos>(() => ({
    abrir: (t, a) => ref.current.abrir(t, a), lugar: (l) => ref.current.lugar(l), resultado: () => ref.current.resultado(), equipamento: () => ref.current.equipamento(),
    fluido: () => ref.current.fluido(), salvar: () => ref.current.salvar(), relatar: () => ref.current.relatar(), ficha: (id) => ref.current.ficha(id), pausar: () => ref.current.pausar(),
  }), []);
  const ctx = useMemo<Contexto>(() => ({ L, hist, luz, hold: desde !== null, desde, teste, local: p.local, equipamentos: p.equipamentos, acoes: fixas }), [L, hist, luz, desde, teste, p.local, p.equipamentos]);
  const Tela = pacote?.modulo[v] as (() => VNode) | undefined, tela = useMemo(() => Tela && <Rolagem><Tela /></Rolagem>, [Tela]);
  const css = useMemo(() => (x.identidade === 'uni' ? regrasDaIdentidade(M.id, luz) : ''), [x.identidade, M.id, luz]);
  const alertas = L.alertas.filter((a) => a.nivel === 'critico' || !LEMBRETE.test(a.texto)), alerta = alertas.find((a) => a.nivel === 'critico') ?? alertas[0], grava = !!useGravacaoAtual(), medir = () => fixas.lugar({ aba: 'medir', medir: 'pressoes' });
  return (
    <Isolado>
      <style>{casca + comum}</style><style>{pacote?.estilo ?? ''}</style><style>{tamanho}</style>{css && <style>{css}</style>}
      <Sessao.Provider value={ctx}><Mov.Provider value={x.movimento}>
        <div class={`lz lz${faixaLetra(escala)}`} style={{ '--tz': String(1 / escala) } as never}>
          <div class={`mo qt qt-${x.identidade}`} data-luz={luz} data-modo={M.id}>
            <div class={`mo-barra${grava && M.versoes.length > 1 ? ' cheia' : ''}`}><button class="mo-m" aria-expanded={menu} aria-label={`Modo ${M.nome}. Trocar de modo${p.avisoAtualizacao ? ', há novidade' : ''}`} onClick={() => setMenu(!menu)}><Ic n={ICONES[M.id]} t={24} /><span>{M.nome}</span><Ic n="abaixo" t={18} />{p.avisoAtualizacao && <i class="qt-pt" />}</button>
              <Gravando abrir={() => fixas.abrir('gravacao')} />
              {M.versoes.length > 1 && <div class="mo-v" role="group" aria-label={`Versões do modo ${M.nome}`}>{M.versoes.map((y) => <button key={y.id} aria-pressed={y.id === v} onClick={() => poe({ versao: { ...x.versao, [M.id]: y.id } })}>{y.nome}</button>)}</div>}</div>
            {alerta && <button class={`qt-alerta ${alerta.nivel}`} role="status" onClick={fixas.resultado}><span>{alerta.texto}</span>{alertas.length > 1 && <small>+{alertas.length - 1}</small>}</button>}
            <div class="mo-tela" key={v}><Protecao key={v} medir={medir}>{tela}</Protecao></div>
            {menu && <Menu fechar={() => setMenu(false)} acoes={fixas} avisoAtualizacao={p.avisoAtualizacao} />}
          </div>
        </div>
      </Mov.Provider></Sessao.Provider>
    </Isolado>
  );
}
