/**
 * Tema Modos: peças comuns dos módulos de medir. Um módulo só desenha: recebe a sessão pronta e as ações do app.
 * Não faz conta, não guarda leitura, não fala com o Bluetooth e não conhece os outros módulos.
 */
import type { ComponentChildren, ComponentType } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fluido, pressaoSaturacao } from '../../core/saturacao';
import type { UnidadePressao } from '../../core/unidades';
import { useCamada } from '../comp/camadas';
import { FUNCOES, limpo, lugarDa, noLugar, type AcoesModos, type Funcao, type Letra } from './funcoes';
import { CASAS, faixaTxt, fmt, sitTxt, type Grandeza, type Lida, type Ponto, type Sit } from './sessao';

export { fluido, pressaoSaturacao, noLugar };
export { faixaTxt, fmt, fmtP, psigDe, psigPara, rotUn, sitTxt } from './sessao';
export type { Grandeza, Lida, Ponto, Sit, Funcao };

export type Luz = 'claro' | 'escuro';
export type Peca = 'Condensador' | 'Compressor' | 'Linha de líquido' | 'Válvula de expansão' | 'Câmara' | 'Linha de sucção' | 'Sistema';
/** O que os módulos recebem do app, de uma fonte só. */
export interface Contexto {
  L: Lida; hist: Ponto[]; luz: Luz;
  /** Tela parada pelo técnico, e desde quando. A gravação continua. */
  hold: boolean; desde: number | null;
  /** Instrumentos de mentira ligados em Ajustes. */
  teste: boolean;
  local: string; equipamentos: { id: string; nome: string; sub: string }[];
  acoes: AcoesModos;
}
export const Sessao = createContext<Contexto | null>(null);

/* ---------- Onde a pessoa está dentro de cada modo: sobrevive à troca de modo e à ida a outra tela ---------- */
export interface Vista { posA: number; nivelC: 1 | 2 | 3; pecaC: Peca; vistosC: string[]; verificarC: string | null }
let vista: Vista = { posA: 3, nivelC: 2, pecaC: 'Sistema', vistosC: [], verificarC: null };
const ouvintes = new Set<() => void>();
export function muda(m: Partial<Vista>) { vista = { ...vista, ...m }; ouvintes.forEach((f) => f()); }
const guardados = new Map<string, unknown>();
export function useGuardado<T>(chave: string, ini: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => (guardados.has(chave) ? (guardados.get(chave) as T) : ini));
  return [v, (x) => { guardados.set(chave, x); setV(() => x); }];
}

/** Troca de fora o que um módulo guardou: a moldura das outras telas usa isto para voltar ao modo já no lugar certo. */
export const guardar = (chave: string, x: unknown): void => { guardados.set(chave, x); };

export interface Estado extends Contexto, Vista { fluido: string; unidade: UnidadePressao }
export function useEstado(): Estado {
  const c = useContext(Sessao)!, [, r] = useState(0);
  useEffect(() => { const f = () => r((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  return { ...c, ...vista, fluido: c.L.fluido, unidade: c.L.unidade };
}
const horaTxt = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/* ---------- Janelas ---------- */
export type Janela = { t: 'busca' } | { t: 'fluido' } | { t: 'valor'; id: string } | { t: 'funcao'; f: Funcao } | { t: 'livre'; titulo: string; Corpo: ComponentType<{ abrir: (j: Janela) => void }> } | null;
/** Janela aberta no módulo. O fluido e as funções não são refeitos aqui: abrem a tela que o app já tem. */
export function useJanela(): [Janela, (j: Janela) => void] {
  const { acoes } = useContext(Sessao)!, [j, setJ] = useState<Janela>(null), a = useRef(acoes); a.current = acoes;
  const abrir = useMemo(() => (n: Janela) => { if (n?.t === 'fluido') { setJ(null); a.current.fluido(); } else if (n?.t === 'funcao') { setJ(null); n.f.ir(a.current); } else setJ(n); }, []);
  return [j, abrir];
}

function Folha({ titulo, fechar, children, alta }: { titulo: string; fechar: () => void; children: ComponentChildren; alta?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // O Voltar do Android fecha a janela antes de sair do modo.
  useCamada(true, fechar);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div class="fo-fundo" onClick={fechar}>
      <div class={`fo${alta ? ' fo-alta' : ''}`} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}
        onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') fechar(); }}>
        <div class="fo-topo"><h2>{titulo}</h2><button class="fo-x" onClick={fechar} aria-label="Fechar"><Ic n="fechar" /></button></div>
        <div class="fo-corpo">{children}</div>
      </div>
    </div>
  );
}

function Busca({ p, abrir, fechar }: { p: Letra; abrir: (j: Janela) => void; fechar: () => void }) {
  const [t, setT] = useState('');
  const partes = limpo(t).split(/\s+/).filter(Boolean);
  const achadas = FUNCOES.filter((f) => { const alvo = limpo(`${f.nome} ${f.tb}`); return partes.every((x) => alvo.includes(x)); });
  const lugares = [...new Set(achadas.map((f) => lugarDa(f, p)))];
  return (
    <Folha titulo="Todas as funções" fechar={fechar} alta>
      <label class="fo-busca"><Ic n="lupa" /><input type="search" placeholder="Buscar, ex.: degelo" value={t} onInput={(e) => setT(e.currentTarget.value)} /></label>
      {achadas.length === 0 && <p class="fo-vazio">Nada com “{t}”. Tente o nome do aparelho, da peça ou da medida.</p>}
      {lugares.map((lu) => (
        <section class="fo-grupo" key={lu}><h3>{lu}</h3>
          {achadas.filter((f) => lugarDa(f, p) === lu).map((f) => <button class="fo-item" key={f.nome} onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" /></button>)}
        </section>
      ))}
    </Folha>
  );
}

/** De onde vem o número: medido ou calculado, a conta com os valores da tela e a origem da faixa. */
export function DetalheValor({ g }: { g: Grandeza }) {
  const e = useEstado(), pressao = g.id === 'pBaixa' || g.id === 'pAlta';
  return (
    <div class="dv">
      <p class="dv-num"><Num v={g.valor} casas={pressao ? CASAS[e.unidade] : 1} /> {g.valor !== null && <span>{g.un}</span>}</p>
      <p class="dv-sit"><Sinal g={g} /></p>
      <dl>
        <dt>{g.tipo === 'medido' ? (g.valor === null ? 'Onde medir' : 'Medido') : 'Calculado'}</dt><dd>{g.conta}</dd>
        <dt>Referência</dt><dd>{g.faixa ? `${faixaTxt(g.faixa)}. ${g.origem}` : g.origem}</dd>
      </dl>
    </div>
  );
}

export function Janelas({ p, j, abrir }: { p: Letra; j: Janela; abrir: (j: Janela) => void }) {
  const e = useEstado(), fechar = () => abrir(null);
  if (!j) return null;
  if (j.t === 'busca') return <Busca p={p} abrir={abrir} fechar={fechar} />;
  if (j.t === 'livre') return <Folha titulo={j.titulo} fechar={fechar}><j.Corpo abrir={abrir} /></Folha>;
  if (j.t === 'valor') { const g = e.L.g[j.id]; return <Folha titulo={g.nome} fechar={fechar}><DetalheValor g={g} /></Folha>; }
  return null;
}

/* ---------- Peças de desenho ---------- */
/** Número com o sinal de menos tipográfico e os decimais menores. */
export function Num({ v, casas = 1 }: { v: number | null; casas?: number }) {
  const [i, d] = fmt(v, casas).split(',');
  return <span class="num">{i}{d && <span class="num-d">,{d}</span>}</span>;
}
/** Situação: forma e palavra, nunca só a cor. */
export function Forma({ sit }: { sit: Sit }) {
  return <svg class="forma" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
    {sit === 'acima' ? <path d="M6 1l5.4 9.6H.6z" /> : sit === 'abaixo' ? <path d="M6 11L.6 1.4h10.8z" /> : sit === 'dentro' ? <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="2" /> : <path d="M2 6h8" stroke="currentColor" stroke-width="2" />}
  </svg>;
}
export const Sinal = ({ g }: { g: Grandeza }) => <span class={`sinal s-${g.sit ?? 'sem'}`}><Forma sit={g.sit} />{sitTxt(g)}</span>;

const IC = {
  lupa: <><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5.5 5.5" /></>,
  fechar: <path d="M6 6l12 12M18 6L6 18" />, direita: <path d="M9.5 6l6 6-6 6" />, abaixo: <path d="M6 9.5l6 6 6-6" />, voltar: <path d="M14.5 6l-6 6 6 6" />,
  pausa: <path d="M8.5 5v14M15.5 5v14" />, tocar: <path d="M8 5l11 7-11 7z" />,
  gota: <path class="d" d="M12 3.5c3.6 4.4 5.5 7.4 5.5 10.2a5.5 5.5 0 0 1-11 0C6.500 10.900 8.400 7.900 12 3.500z" />,
  mostrador: <><path class="d" d="M4 17a9 9 0 1 1 16 0z" /><path d="M12 14l4-5.500" /></>,
  vacuo: <><circle class="d" cx="12" cy="12" r="8.500" /><path d="M12 7v10M9 14l3 3 3-3" /></>,
  raio: <path class="d" d="M13 3L5 13.500h6L10 21l8-10.500h-6z" />,
  livro: <><path class="d" d="M5 4h14v16H5z" /><path d="M9 4v16M12 9h4M12 13h4" /></>,
  ficha: <><path class="d" d="M5 5h14v16H5z" /><path d="M9 3v4M15 3v4M8.500 12h7M8.500 16h4" /></>,
  ajuste: <><path d="M4 8h9M18 8h2M4 16h2M11 16h9" /><circle class="d" cx="15.500" cy="8" r="2.500" /><circle class="d" cx="8.500" cy="16" r="2.500" /></>,
  laudo: <><path class="d" d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  planta: <><path class="d" d="M4 5h7v5H4zM13 14h7v5h-7z" /><path d="M11 7.500h5.500V14M13 16.500H7.500V10" /></>,
  curva: <path d="M4 4v16h16M7 15l4-5 3 3 5-7" />, subir: <path d="M12 20V5M6 11l6-6 6 6" />, trocar: <path d="M4 8h15l-3.500-3.500M20 16H5l3.500 3.500" />,
  olho: <><path class="d" d="M2.500 12C5 7 8.300 5 12 5s7 2 9.500 7c-2.500 5-5.800 7-9.500 7s-7-2-9.500-7z" /><circle cx="12" cy="12" r="2.800" /></>,
  menu: <path d="M4 8h16M4 16h16" />, mais: <path d="M12 5v14M5 12h14" />, menos: <path d="M5 12h14" />, abrir: <path d="M14 4h6v6M20 4l-7.500 7.500M10 20H4v-6M4 20l7.500-7.500" />,
  chegar: <><path class="d" d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z" /><circle cx="12" cy="10" r="2.300" /></>,
} as const;
export type NomeIc = keyof typeof IC;
export const Ic = ({ n, t = 24 }: { n: NomeIc; t?: number }) => <svg class="ic" viewBox="0 0 24 24" width={t} height={t} aria-hidden="true">{IC[n]}</svg>;

/** Moldura rolável de uma versão: guarda a posição para as janelas abrirem sempre na parte visível e pinta as áreas seguras com o fundo dela. */
export function Rolagem({ children }: { children: ComponentChildren }) {
  const cx = useRef<HTMLDivElement>(null), { luz } = useEstado();
  useLayoutEffect(() => {
    const x = cx.current!, mede = () => { const c = getComputedStyle(x); x.style.setProperty('--rt', `${x.scrollTop}px`); x.style.setProperty('--rh', `${x.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)}px`); x.classList.toggle('rola-alta', x.scrollHeight > x.clientHeight + 1); };
    const o = new ResizeObserver(mede); o.observe(x); if (x.firstElementChild) o.observe(x.firstElementChild);
    x.addEventListener('scroll', mede, { passive: true }); mede();
    return () => { o.disconnect(); x.removeEventListener('scroll', mede); };
  }, []);
  useLayoutEffect(() => { const x = cx.current!, p = x.querySelector('.p'); if (p) { const c = getComputedStyle(p); x.style.background = /^(rgba\(0, 0, 0, 0\)|transparent)$/.test(c.backgroundColor) ? c.getPropertyValue('--fundo') : c.backgroundColor; } }, [luz, children]);
  return <div class="rola" ref={cx}>{children}</div>;
}

/** De onde vem o que está na tela. Tocar abre os instrumentos. */
export function Aviso({ lida }: { lida: Lida }) {
  const e = useEstado(), o = lida.origem;
  const t = e.hold && e.desde !== null ? `Parada às ${horaTxt(e.desde)}` : o === 'aoVivo' ? (e.teste ? 'Modo de teste' : 'Ao vivo') : o === 'semSinal' ? 'Sem sinal, última leitura' : o === 'digitado' ? 'Leituras digitadas' : 'Sem leitura';
  return <button class={`aviso o-${e.teste && o === 'aoVivo' ? 'teste' : o}${lida.semSinal ? ' aviso-sinal' : ''}`} onClick={() => e.acoes.abrir('instrumentos')} aria-label={`${t}. Ver instrumentos`}>{t}</button>;
}
/** Botão principal da leitura: com o manifold ligado, para e volta; sem ele, leva a Medir, onde se conecta ou digita. */
export function useLer(): { ic: NomeIc; curto: string; nome: string; parada: boolean; f: () => void } {
  const { L, hold, acoes } = useEstado();
  if (hold) return { ic: 'tocar', curto: 'Ler', nome: 'Voltar a ler', parada: true, f: acoes.pausar };
  if (L.origem === 'aoVivo') return { ic: 'pausa', curto: 'Parar', nome: 'Parar leitura', parada: false, f: acoes.pausar };
  return { ic: 'mostrador', curto: 'Medir', nome: 'Medir', parada: false, f: () => acoes.lugar({ aba: 'medir', medir: 'pressoes' }) };
}
/** Segurar o dedo no instrumento para e volta a leitura, como a tecla HOLD de um manifold. */
export function useSegurar() {
  const { L, hold, acoes } = useEstado(), t = useRef(0), solta = () => clearTimeout(t.current), pode = hold || L.origem === 'aoVivo';
  useEffect(() => solta, []);
  return { onPointerDown: () => { if (pode) t.current = window.setTimeout(() => { navigator.vibrate?.(18); acoes.pausar(); }, 550); }, onPointerUp: solta, onPointerCancel: solta, onPointerLeave: solta };
}
/** As três avaliações em destaque. Sistema sem faixa de SA no evaporador (capilar) mostra o DTD no lugar. */
export const tresDe = (L: Lida): string[] => (L.perfil.saEvap ? ['saEvap', 'saTotal', 'sr'] : ['saTotal', 'sr', 'dtd']);
