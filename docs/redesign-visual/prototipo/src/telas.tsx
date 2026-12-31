/** As telas do estudo, sem comparador: usadas pelo protótipo e pelo Refrigeração Lab. */
import type { VNode } from 'preact';
import { Rola, faixaLetra, useEstado } from './base';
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
import { AppModos } from './modos';
import { AppQuatro, type Identidade } from './quatro';
import './comum.css'; import './a.css'; import './b.css'; import './c.css'; import './d.css'; import './a2.css'; import './c2.css'; import './e.css'; import './f.css'; import './h.css'; import './i.css'; import './j.css'; import './modos.css'; import './tamanho.css';

export type V = 'a1' | 'a2' | 'b' | 'c1' | 'c2' | 'd' | 'e' | 'f' | 'h' | 'i1' | 'i2' | 'j';
export const NOMES: Record<V, string> = { a1: 'Bancada analógica', a2: 'Bancada digital', b: 'Isoterma refinada', c1: 'Supervisório clássico', c2: 'Supervisório avançado', d: 'Visita', e: 'Central de engenharia', f: 'Espaço adaptativo', h: 'Digital Twin, conceito', i1: 'Minimalismo técnico', i2: 'Foco', j: 'Futurismo científico' };
export const VS = Object.keys(NOMES) as V[];
const PAR: Partial<Record<V, V>> = { a1: 'a2', a2: 'a1', c1: 'c2', c2: 'c1', i1: 'i2', i2: 'i1' };
export const COMPAT: Record<string, V> = { a: 'a1', c: 'c1', i: 'i1' };
const NOVAS: Partial<Record<V, () => VNode>> = { e: PropE, f: PropF, h: () => <PropH />, j: () => <PropJ /> };
export function Versao(x: { v: V; troca: (n: V) => void }): VNode { const z = useEstado().zoom; return <div class={`lz lz${faixaLetra(z)}`}><Uma {...x} /></div>; }
function Uma(x: { v: V; troca: (n: V) => void; semTroca?: boolean }): VNode { return <Rola key={x.v}><Crua {...x} /></Rola>; }
function Crua({ v, troca, semTroca }: { v: V; troca: (n: V) => void; semTroca?: boolean }): VNode {
  const Nova = NOVAS[v]; if (Nova) return <Nova />;
  const par = PAR[v], t = par && !semTroca ? () => troca(par) : undefined;
  return v === 'a1' || v === 'a2' ? <PropA digital={v === 'a2'} aoTrocar={t} /> : v === 'b' ? <PropB /> : v === 'i1' ? <PropI aoTrocar={t} /> : v === 'i2' ? <PropI2 aoTrocar={t} /> : v === 'c1' ? <PropC aoTrocar={t} /> : v === 'c2' ? <PropC2 aoTrocar={t} /> : <PropD />;
}
export const Lz = ({ children }: { children: VNode }) => { const z = useEstado().zoom; return <div class={`lz lz${faixaLetra(z)}`}>{children}</div>; };
export const Quatro = ({ identidade }: { identidade?: Identidade }) => <Lz><AppQuatro identidade={identidade} versao={(v) => <Uma v={v as V} troca={() => {}} semTroca />} /></Lz>;
export const Modos = () => <Lz><AppModos versao={(v) => <Uma v={v as V} troca={() => {}} semTroca />} /></Lz>;

