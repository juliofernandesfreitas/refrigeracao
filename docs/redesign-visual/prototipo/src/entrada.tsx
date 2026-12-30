/** Comparador: alterna as propostas com a mesma leitura. No celular, a proposta ocupa a tela; no computador, dá para ver as quatro lado a lado. */
import { render, type VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { muda, useEstado, type Cenario, type Zoom } from './base';
import { PropA } from './a';
import { PropB } from './b';
import { PropC } from './c';
import { PropC2 } from './c2';
import { PropD } from './d';
import { PropE } from './e';
import { PropF } from './f';
import { PropH } from './h';
import { PropI } from './i';
import { PropI2 } from './i2';
import { PropJ } from './j';
import { AppModos, MODOS, troca } from './modos';
import { Controles, Minha, useMinha } from './minha';
import './comum.css'; import './a.css'; import './b.css'; import './c.css'; import './d.css'; import './a2.css'; import './c2.css'; import './e.css'; import './f.css'; import './h.css'; import './i.css'; import './j.css'; import './modos.css';

type V = 'a1' | 'a2' | 'b' | 'c1' | 'c2' | 'd' | 'e' | 'f' | 'h' | 'i1' | 'i2' | 'j';
const NOMES: Record<V, string> = { a1: 'Bancada analógica', a2: 'Bancada digital', b: 'Isoterma refinada', c1: 'Supervisório clássico', c2: 'Supervisório avançado', d: 'Visita', e: 'Central de engenharia', f: 'Espaço adaptativo', h: 'Digital Twin, conceito', i1: 'Minimalismo técnico', i2: 'Foco', j: 'Futurismo científico' };
const VS = Object.keys(NOMES) as V[];
const PAR: Partial<Record<V, V>> = { a1: 'a2', a2: 'a1', c1: 'c2', c2: 'c1', i1: 'i2', i2: 'i1' };
const COMPAT: Record<string, V> = { a: 'a1', c: 'c1', i: 'i1' };
const NOVAS: Partial<Record<V, () => VNode>> = { e: PropE, f: PropF, h: () => <PropH />, j: () => <PropJ /> };
function Versao(x: { v: V; troca: (n: V) => void }): VNode { const z = useEstado().zoom; return <div class={`lz lz${Math.round(z * 100)}`}><Uma {...x} /></div>; }
function Uma({ v, troca, semTroca }: { v: V; troca: (n: V) => void; semTroca?: boolean }): VNode {
  const Nova = NOVAS[v]; if (Nova) return <Nova />;
  const par = PAR[v], t = par && !semTroca ? () => troca(par) : undefined;
  return v === 'a1' || v === 'a2' ? <PropA digital={v === 'a2'} aoTrocar={t} /> : v === 'b' ? <PropB /> : v === 'i1' ? <PropI aoTrocar={t} /> : v === 'i2' ? <PropI2 aoTrocar={t} /> : v === 'c1' ? <PropC aoTrocar={t} /> : v === 'c2' ? <PropC2 aoTrocar={t} /> : <PropD />;
}
/** Quadro do comparador: o botão de alternar troca a versão só dentro dele. */
function Quadro({ v }: { v: V }) {
  const [x, setX] = useState(v);
  return <figure><figcaption>{x.toUpperCase()}, {NOMES[x]}</figcaption><div class="k-tela"><Versao v={x} troca={setX} /></div></figure>;
}
const CENS: [Cenario, string][] = [['desvio', 'Com desvios'], ['faixa', 'Dentro das faixas'], ['sinal', 'Sem sinal']];
const q = new URLSearchParams(location.search);

/** Quadros medidos neste aparelho, nos últimos 2 segundos. Não é estimativa e vale só para o aparelho em uso. */
function Quadros() {
  const [on, setOn] = useState(false), [r, setR] = useState('');
  useEffect(() => {
    if (!on) return;
    let id = 0, ant = 0, ini = 0; const v: number[] = [];
    const f = (t: number) => { if (ant) v.push(t - ant); else ini = t; ant = t;
      if (t - ini > 2000) { const o = [...v].sort((a, b) => a - b), med = o[o.length >> 1], p95 = o[Math.floor(o.length * 0.95)]; setR(`${Math.round(1000 / med)} por segundo; 95% em até ${p95.toFixed(1).replace('.', ',')} ms`); v.length = 0; ini = t; } id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [on]);
  return <div class="k-g"><span>Quadros medidos neste aparelho</span><div class="k-ops"><button aria-pressed={on} onClick={() => { setR(''); setOn(!on); }}>{on ? 'Parar medição' : 'Medir agora'}</button></div>{on && <small>{r || 'Medindo por 2 segundos'}</small>}</div>;
}

type Vista = 'versoes' | 'modos' | 'minha';
const VISTAS_K: [Vista, string][] = [['versoes', 'Versões'], ['modos', 'App com modos'], ['minha', 'Montar a minha']];
const Lz = ({ children }: { children: VNode }) => { const z = useEstado().zoom; return <div class={`lz lz${Math.round(z * 100)}`}>{children}</div>; };
const Modos = () => <Lz><AppModos versao={(v) => <Uma v={v as V} troca={() => {}} semTroca />} /></Lz>;

function Comparador() {
  const e = useEstado(), ini = q.get('p') ?? '', m = useMinha(), quadro = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState<Vista>((q.get('v') as Vista) || 'versoes');
  const [p, setP] = useState<V>(COMPAT[ini] ?? (VS.includes(ini as V) ? (ini as V) : 'a1'));
  const [modo, setModo] = useState<'todas' | 'duas' | 'uma'>(q.has('todas') || !ini ? 'todas' : 'uma');
  const [duas, setDuas] = useState<[V, V]>(['a1', 'a2']);
  const [menu, setMenu] = useState(false);
  const [largo, setLargo] = useState(innerWidth >= 760);
  useEffect(() => { const f = () => setLargo(innerWidth >= 760); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { muda({ toques: 0 }); }, [p, vista]);
  const conta = (ev: Event) => { if ((ev.target as Element).closest('.p,.mm,.mo')) muda({ toques: e.toques + 1 }); };
  const tela = vista === 'modos' ? <Modos /> : vista === 'minha' ? <Lz><Minha c={m.c} /></Lz> : <Versao v={p} troca={setP} />;
  if (q.has('so')) return tela;
  const opcoes = <>
    <div class="k-g"><span>Leitura simulada</span><div class="k-ops k-lin">{CENS.map(([id, n]) => <button aria-pressed={e.cen === id} onClick={() => muda({ cen: id, hold: false, verificarC: null, vistosC: [] })}>{n}</button>)}</div></div>
    <div class="k-g"><span>Tema e letra do sistema</span><div class="k-ops k-lin">{(['claro', 'escuro'] as const).map((l) => <button aria-pressed={e.luz === l} onClick={() => muda({ luz: l })}>{l === 'claro' ? 'Claro' : 'Escuro'}</button>)}{([1, 1.15, 1.3] as Zoom[]).map((z) => <button aria-pressed={e.zoom === z} onClick={() => muda({ zoom: z })}>{Math.round(z * 100)}%</button>)}</div></div>
    <Quadros />
    {vista === 'modos' && troca.n > 0 && <small>Última troca de modo: {Math.round(troca.ms)} ms até aparecer, medida neste aparelho.</small>}
    <div class="k-g"><span>Toques desde que abriu: {e.toques}</span><div class="k-ops k-lin"><button onClick={() => muda({ toques: 0 })}>Zerar</button></div></div>
    <small>Protótipo, rodada 4: só a medição ao vivo está desenhada. Nenhum número vem de um aparelho real; as contas são as do núcleo do app.</small>
  </>;
  const abas = <div class="k-abas">{VISTAS_K.map(([v, n]) => <button aria-pressed={v === vista} onClick={() => { setVista(v); setMenu(!largo && v === 'minha'); }}>{n}</button>)}</div>;
  const ctl = <Controles m={m} raiz={() => quadro.current} />;
  if (!largo) return (
    <div class="k k-fone"><div class="k-bar">{vista === 'versoes' ? <select aria-label="Versão" value={p} onChange={(ev) => setP(ev.currentTarget.value as V)}>{VS.map((l) => <option value={l}>{l.toUpperCase()}, {NOMES[l]}</option>)}</select> : <strong>{VISTAS_K.find((x) => x[0] === vista)![1]}</strong>}<span class="k-esp" /><button aria-pressed={menu} onClick={() => setMenu(!menu)}>{menu ? 'Fechar' : 'Opções'}</button></div>
      {menu && <div class="k-menu">{abas}{vista === 'minha' && ctl}{opcoes}</div>}<div class="k-palco" ref={quadro} onClickCapture={conta}>{tela}</div></div>
  );
  const lista = modo === 'todas' ? VS : modo === 'duas' ? duas : [p];
  return (
    <div class="k k-largo"><aside class="k-lado"><h1>Refrigeração, estudo visual</h1>{abas}
      {vista === 'versoes' && <div class="k-g"><span>Ver</span><div class="k-ops"><button aria-pressed={modo === 'todas'} onClick={() => setModo('todas')}>As doze juntas</button><button aria-pressed={modo === 'duas'} onClick={() => setModo('duas')}>Duas lado a lado</button>
        {modo === 'duas' && ([0, 1] as const).map((i) => <select aria-label={i ? 'Segunda versão' : 'Primeira versão'} value={duas[i]} onChange={(ev) => { const n = [...duas] as [V, V]; n[i] = ev.currentTarget.value as V; setDuas(n); }}>{VS.map((l) => <option value={l}>{l.toUpperCase()}, {NOMES[l]}</option>)}</select>)}
        {VS.map((l) => <button aria-pressed={modo === 'uma' && l === p} onClick={() => { setP(l); setModo('uma'); }}>{l.toUpperCase()}, {NOMES[l]}</button>)}</div></div>}
      {vista === 'modos' && <small>Um aplicativo, {MODOS.length} modos. Toque no nome do modo para trocar: fluido, unidade, leitura parada e grandeza em foco continuam os mesmos.</small>}
      {vista === 'minha' && ctl}{opcoes}</aside>
      <div class="k-palco" ref={quadro} onClickCapture={conta}>{vista === 'versoes' ? lista.map((l, i) => <Quadro key={modo + i + l} v={l} />) : <figure><figcaption>{VISTAS_K.find((x) => x[0] === vista)![1]}</figcaption><div class="k-tela">{tela}</div></figure>}</div></div>
  );
}
render(<Comparador />, document.getElementById('app')!);
