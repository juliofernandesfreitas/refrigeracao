/** Comparador: alterna as propostas com a mesma leitura. No celular, a proposta ocupa a tela; no computador, dá para ver as quatro lado a lado. */
import { render, type ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { muda, useEstado, type Cenario, type Letra } from './base';
import { PropA } from './a';
import { PropB } from './b';
import { PropC } from './c';
import { PropD } from './d';
import './comum.css'; import './a.css'; import './b.css'; import './c.css'; import './d.css';

const PROPS: Record<Letra, [string, ComponentType]> = { a: ['Bancada', PropA], b: ['Isoterma', PropB], c: ['Supervisório', PropC], d: ['Visita', PropD] };
const LETRAS = Object.keys(PROPS) as Letra[];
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

function Comparador() {
  const e = useEstado();
  const [p, setP] = useState<Letra>((q.get('p') as Letra) || 'a');
  const [todas, setTodas] = useState(q.has('todas') || !q.has('p'));
  const [menu, setMenu] = useState(false);
  const [largo, setLargo] = useState(innerWidth >= 760);
  useEffect(() => { const f = () => setLargo(innerWidth >= 760); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { muda({ toques: 0 }); }, [p]);
  const Tela = PROPS[p][1];
  const conta = (ev: Event) => { if ((ev.target as Element).closest('.p')) muda({ toques: e.toques + 1 }); };
  if (q.has('so')) return <Tela />;
  const opcoes = <>
    <div class="k-g"><span>Leitura simulada</span><div class="k-ops">{CENS.map(([id, n]) => <button aria-pressed={e.cen === id} onClick={() => muda({ cen: id, hold: false })}>{n}</button>)}</div></div>
    <div class="k-g"><span>Tema</span><div class="k-ops">{(['claro', 'escuro'] as const).map((l) => <button aria-pressed={e.luz === l} onClick={() => muda({ luz: l })}>{l === 'claro' ? 'Claro' : 'Escuro'}</button>)}</div></div>
    <Quadros />
    <div class="k-g"><span>Toques desde que abriu a proposta: {e.toques}</span><div class="k-ops"><button onClick={() => muda({ toques: 0 })}>Zerar</button></div></div>
    <small>Protótipo da etapa 1: só a medição ao vivo está desenhada. Nenhum número vem de um aparelho real; as contas são as do núcleo do app.</small>
  </>;
  if (!largo) return (
    <div class="k k-fone"><div class="k-bar">{LETRAS.map((l) => <button aria-pressed={l === p} onClick={() => { setP(l); setMenu(false); }} aria-label={PROPS[l][0]}>{l.toUpperCase()}</button>)}<span>{PROPS[p][0]}</span><span class="k-esp" /><button aria-pressed={menu} onClick={() => setMenu(!menu)}>Opções</button></div>
      {menu && <div class="k-menu">{opcoes}</div>}<div class="k-palco" onClickCapture={conta}><Tela key={p} /></div></div>
  );
  return (
    <div class="k k-largo"><aside class="k-lado"><h1>Quatro propostas para o Refrigeração</h1>
      <div class="k-g"><span>Proposta</span><div class="k-ops"><button aria-pressed={todas} onClick={() => setTodas(true)}>As quatro lado a lado</button>{LETRAS.map((l) => <button aria-pressed={!todas && l === p} onClick={() => { setP(l); setTodas(false); }}>{l.toUpperCase()}, {PROPS[l][0]}</button>)}</div></div>{opcoes}</aside>
      <div class="k-palco" onClickCapture={conta}>{(todas ? LETRAS : [p]).map((l) => { const T = PROPS[l][1]; return <figure key={l}><figcaption>{l.toUpperCase()}, {PROPS[l][0]}</figcaption><div class="k-tela"><T /></div></figure>; })}</div></div>
  );
}
render(<Comparador />, document.getElementById('app')!);
