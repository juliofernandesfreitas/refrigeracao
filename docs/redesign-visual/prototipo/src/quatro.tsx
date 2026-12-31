/** App com quatro modos, os confirmados pelo Júlio. O estudo de sete modos continua em modos.tsx, sem mudança. */
import { useState } from 'preact/hooks';
import type { VNode } from 'preact';
import { Ic, useEstado, useGuardado } from './base';
import { VIVA, regras } from './identidade';
import { MODOS, type Modo } from './modos';
import './quatro.css';

export type Identidade = 'uni' | 'propria';
const de = (id: string, m: Partial<Modo> = {}): Modo => ({ ...MODOS.find((x) => x.id === id)!, ...m });
export const QUATRO: Modo[] = [de('inst'), de('sup', { v: ['c2', 'c1'], vn: ['Avançado', 'Clássico'] }), de('aten'), de('eng')];

export function AppQuatro({ versao, identidade }: { versao: (v: string) => VNode; identidade: Identidade }) {
  const e = useEstado(), q = new URLSearchParams(location.search), [m, setM] = useGuardado('q.modo', () => Math.max(0, QUATRO.findIndex((x) => x.id === q.get('modo')))), [sub, setSub] = useGuardado<Record<string, number>>('q.sub', () => ({ [q.get('modo') ?? '']: Number(q.get('sub') ?? 0) })), [ab, setAb] = useState(q.has('menu'));
  const M = QUATRO[m], i = sub[M.id] ?? 0;
  return <div class={`mo qt qt-${identidade}`} data-luz={e.luz} data-modo={M.id}>
    {identidade === 'uni' && <style>{regras('.qt-uni', VIVA[M.id][e.luz], 'archivo', e.luz)}</style>}
    <div class="mo-barra"><button class="mo-m" aria-expanded={ab} onClick={() => setAb(!ab)}><Ic n={M.ic} t={24} /><span>{M.nome}</span><Ic n="abaixo" t={18} /></button>
      {M.v.length > 1 && <div class="mo-v" role="group" aria-label={`Versões do modo ${M.nome}`}>{M.vn.map((n, k) => <button aria-pressed={k === i} onClick={() => setSub({ ...sub, [M.id]: k })}>{n}</button>)}</div>}</div>
    <div class="mo-tela" key={M.v[i]}>{versao(M.v[i])}</div>
    {ab && <div class="mo-fundo" onClick={() => setAb(false)}><nav class="mo-lista" aria-label="Modos" onClick={(ev) => ev.stopPropagation()}>{QUATRO.map((x, k) => <button data-modo={x.id} aria-current={k === m ? 'page' : undefined} onClick={() => { setAb(false); setM(k); }}><i class="qt-ic"><Ic n={x.ic} t={26} /></i><span><strong>{x.nome}</strong>{x.para}</span></button>)}</nav></div>}
  </div>;
}
