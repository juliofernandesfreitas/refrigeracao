/** Estudo do app único: sete modos sobre a mesma leitura. Só a experiência de medir troca; o estado e as funções são os mesmos. */
import { useState } from 'preact/hooks';
import type { VNode } from 'preact';
import { Ic, useEstado, useGuardado, type NomeIc } from './base';
import { regras } from './identidade';

export interface Modo { id: string; nome: string; ic: NomeIc; para: string; v: string[]; vn: string[] }
export const MODOS: Modo[] = [
  { id: 'inst', nome: 'Instrumentação', ic: 'mostrador', para: 'Ler pressões e saturação como num manifold', v: ['a1', 'a2'], vn: ['Analógico', 'Digital'] },
  { id: 'cien', nome: 'Científico', ic: 'curva', para: 'Ver o ciclo e as grandezas no gráfico', v: ['b', 'j'], vn: ['Isoterma', 'Órbita'] },
  { id: 'sup', nome: 'Supervisório', ic: 'planta', para: 'Achar cada medida no lugar da instalação', v: ['c1', 'c2', 'h'], vn: ['Clássico', 'Avançado', '3D'] },
  { id: 'aten', nome: 'Atendimento', ic: 'chegar', para: 'Seguir a visita, da chegada ao registro', v: ['d'], vn: ['Visita'] },
  { id: 'eng', nome: 'Engenharia', ic: 'livro', para: 'Todos os indicadores na mesma mesa', v: ['e'], vn: ['Central'] },
  { id: 'pers', nome: 'Personalizado', ic: 'ajuste', para: 'A tela que você montou', v: ['f'], vn: ['Meus espaços'] },
  { id: 'foco', nome: 'Foco', ic: 'olho', para: 'Uma grandeza por vez, para ler de longe', v: ['i1', 'i2'], vn: ['Mínimo', 'Foco'] },
];
export const troca = { ms: 0, n: 0 };

export function AppModos({ versao }: { versao: (v: string) => VNode }) {
  const e = useEstado(), [m, setM] = useGuardado('m.modo', () => Math.max(0, MODOS.findIndex((x) => x.id === new URLSearchParams(location.search).get('modo')))), [sub, setSub] = useGuardado<Record<string, number>>('m.sub', {}), [uni, setUni] = useGuardado('m.uni', new URLSearchParams(location.search).has('uni')), [ab, setAb] = useState(false);
  const M = MODOS[m], i = sub[M.id] ?? 0;
  /** Tempo até o primeiro quadro depois da troca, medido neste aparelho. */
  const mede = (f: () => void) => { const t = performance.now(); f(); requestAnimationFrame(() => requestAnimationFrame(() => { troca.ms = performance.now() - t; troca.n++; })); };
  return (
    <div class={`mo${uni ? ' mo-uni' : ''}`} data-luz={e.luz}>
      {uni && <style>{regras('.mo-uni', 'refri', 'archivo', e.luz)}</style>}
      <div class="mo-barra"><button class="mo-m" aria-expanded={ab} onClick={() => setAb(!ab)}><Ic n={M.ic} t={22} /><span>{M.nome}</span><Ic n="abaixo" t={18} /></button>
        {M.v.length > 1 && <div class="mo-v" role="group" aria-label={`Versões do modo ${M.nome}`}>{M.vn.map((n, k) => <button aria-pressed={k === i} onClick={() => mede(() => setSub({ ...sub, [M.id]: k }))}>{n}</button>)}</div>}</div>
      <div class="mo-tela" key={M.v[i]}>{versao(M.v[i])}</div>
      {ab && <div class="mo-fundo" onClick={() => setAb(false)}><nav class="mo-lista" aria-label="Modos" onClick={(ev) => ev.stopPropagation()}>{MODOS.map((x, k) => <button aria-current={k === m ? 'page' : undefined} onClick={() => { setAb(false); mede(() => setM(k)); }}><Ic n={x.ic} t={26} /><span><strong>{x.nome}</strong>{x.para}</span></button>)}
        <button class="mo-id" role="switch" aria-checked={uni} onClick={() => setUni(!uni)}><span><strong>Identidade única</strong>{uni ? 'Mesmas cores e letra em todos os modos' : 'Cada modo com as próprias cores e letra'}</span><i /></button></nav></div>}
    </div>
  );
}
