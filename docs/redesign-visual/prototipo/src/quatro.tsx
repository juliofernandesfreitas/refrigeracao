/**
 * App com quatro modos, os confirmados pelo Júlio, com duas identidades. O estudo de sete modos continua em modos.tsx, sem mudança.
 * Aqui só há apresentação e navegação. A leitura vem da sessão comum (base.tsx) e cada módulo de medir só é montado quando escolhido.
 * Para trazer outra versão no futuro, basta acrescentar uma linha em QUATRO.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { VNode } from 'preact';
import { Ic, muda, preparado, useEstado } from './base';
import { VIVA, regras } from './identidade';
import { MODOS, type Modo } from './modos';
import { Mov, type Movimento } from './movimento';
import './quatro.css';

export type Identidade = 'uni' | 'propria';
const de = (id: string, m: Partial<Modo> = {}): Modo => ({ ...MODOS.find((x) => x.id === id)!, ...m });
export const QUATRO: Modo[] = [de('inst'), de('sup', { v: ['c2', 'c1'], vn: ['Avançado', 'Clássico'] }), de('aten'), de('eng')];

/** O que a pessoa escolheu fica guardado neste aparelho. Um ensaio usa `q.fixo` e não mexe na escolha dela. */
export interface Escolhas { modo: string; sub: Record<string, number>; ident: Identidade; mov: Movimento }
const CH = 'refri.quatro.v1', PADRAO: Escolhas = { modo: 'inst', sub: {}, ident: 'uni', mov: 'economico' };
export const lerEscolhas = (): Escolhas => { try { return { ...PADRAO, ...(JSON.parse(localStorage.getItem(CH) ?? '{}') as Partial<Escolhas>) }; } catch { return PADRAO; } };

const Opcao = <T extends string>({ nome, ops, v, poe }: { nome: string; ops: [T, string][]; v: T; poe: (v: T) => void }) => <div class="qt-op" role="group" aria-label={nome}><span>{nome}</span><div>{ops.map(([k, n]) => <button aria-pressed={k === v} onClick={() => poe(k)}>{n}</button>)}</div></div>;

export function AppQuatro({ versao, identidade }: { versao: (v: string) => VNode; identidade?: Identidade }) {
  const e = useEstado(), fixo = preparado<Partial<Escolhas>>('q.fixo'), [x, setX] = useState<Escolhas>(() => ({ ...lerEscolhas(), ...fixo, ...(identidade ? { ident: identidade } : {}) })), [ab, setAb] = useState(() => !!preparado('q.menu'));
  const poe = (m: Partial<Escolhas>) => { const n = { ...x, ...m }; setX(n); if (!fixo) try { localStorage.setItem(CH, JSON.stringify(n)); } catch { /* vale até fechar */ } };
  const M = QUATRO.find((m) => m.id === x.modo) ?? QUATRO[0], i = Math.min(x.sub[M.id] ?? 0, M.v.length - 1), v = M.v[i];
  // A leitura muda a cada segundo; o módulo cuida dela sozinho e só é trocado quando a versão muda.
  const tela = useMemo(() => versao(v), [v]), css = useMemo(() => (x.ident === 'uni' ? regras('.qt-uni', VIVA[M.id][e.luz], 'archivo', e.luz) : ''), [x.ident, M.id, e.luz]);
  useEffect(() => { if (!ab) return; const f = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setAb(false); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [ab]);
  return <Mov.Provider value={x.mov}><div class={`mo qt qt-${x.ident}`} data-luz={e.luz} data-modo={M.id}>
    {css && <style>{css}</style>}
    <div class="mo-barra"><button class="mo-m" aria-expanded={ab} onClick={() => setAb(!ab)}><Ic n={M.ic} t={24} /><span>{M.nome}</span><Ic n="abaixo" t={18} /></button>
      {M.v.length > 1 && <div class="mo-v" role="group" aria-label={`Versões do modo ${M.nome}`}>{M.vn.map((n, k) => <button aria-pressed={k === i} onClick={() => poe({ sub: { ...x.sub, [M.id]: k } })}>{n}</button>)}</div>}</div>
    <div class="mo-tela" key={v}>{tela}</div>
    {ab && <div class="mo-fundo" onClick={() => setAb(false)}><nav class="mo-lista" aria-label="Modos e aparência" onClick={(ev) => ev.stopPropagation()}>
      {QUATRO.map((m) => <button class="qt-m" data-modo={m.id} aria-current={m === M ? 'page' : undefined} onClick={() => { setAb(false); poe({ modo: m.id }); }}><i class="qt-ic"><Ic n={m.ic} t={26} /></i><span><strong>{m.nome}</strong>{m.para}</span></button>)}
      <div class="qt-ap"><Opcao nome="Identidade" ops={[['uni', 'Unificada'], ['propria', 'De cada modo']]} v={x.ident} poe={(ident) => poe({ ident })} />
        <Opcao nome="Tema" ops={[['claro', 'Claro'], ['escuro', 'Escuro']]} v={e.luz} poe={(luz) => muda({ luz })} />
        <Opcao nome="Animação" ops={[['economico', 'Econômica'], ['continuo', 'Contínua']]} v={x.mov} poe={(mov) => poe({ mov })} />
        <p>Na econômica, ventiladores e bolhas descansam 6 s depois do último toque. São ilustração: parados no desenho não querem dizer parados na máquina.</p></div>
    </nav></div>}
  </div></Mov.Provider>;
}
