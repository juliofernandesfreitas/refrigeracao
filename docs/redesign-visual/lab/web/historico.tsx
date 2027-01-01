/** Comparar antes e depois: os últimos testes do Painel de métricas, dois a dois. */
import { useState } from 'preact/hooks';
import type { Item } from './metricas';
import { Escolha, grava, le } from './pecas';
import { fmtV, vista } from './relatorio';

export interface Guardada { quando: string; nome: string; vals: Record<string, [number, string]> }
export interface Mudanca { id: string; nome: string; un: string; antes: number; depois: number; /** em %, nulo quando o antes é zero */ pct: number | null }
const K = 'lab.painel.hist.v1', MAX = 10;
export const lista = () => le<Guardada[]>(K, []);
/** Entra só número: texto e "indisponível" não têm diferença a mostrar. */
export const guardar = (quando: string, itens: Item[]) => { const g: Guardada = { quando, nome: '', vals: Object.fromEntries(itens.filter((i) => typeof i.valor === 'number').map((i) => [i.id, [i.valor as number, i.un ?? '']])) }; grava(K, [g, ...lista().filter((x) => x.quando !== quando)].slice(0, MAX)); };
/** Unidade diferente não se compara. Maior mudança primeiro. */
export function diferencas(a: Guardada, b: Guardada, nome: (id: string) => string): Mudanca[] {
  return Object.entries(b.vals).filter(([id, [, un]]) => a.vals[id]?.[1] === un).map(([id, [v, un]]) => { const x = a.vals[id][0]; return { id, nome: nome(id), un, antes: x, depois: v, pct: x === 0 ? (v === 0 ? 0 : null) : ((v - x) / Math.abs(x)) * 100 }; }).sort((p, q) => Math.abs(q.pct ?? Infinity) - Math.abs(p.pct ?? Infinity) || p.nome.localeCompare(q.nome));
}
const rot = (g: Guardada) => g.nome || new Date(g.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function Comparacao({ itens }: { itens: Item[] }) {
  const [l, setL] = useState(lista), [a, setA] = useState(l[1]?.quando ?? ''), [b, setB] = useState(l[0]?.quando ?? ''), [todas, setT] = useState(false);
  if (l.length === 0) return null;
  const nomeia = (q: string, nome: string) => { const n = l.map((x) => (x.quando === q ? { ...x, nome: nome.slice(0, 24) } : x)); setL(n); grava(K, n); }, A = l.find((x) => x.quando === a), B = l.find((x) => x.quando === b), nomes = new Map(itens.map((i) => [i.id, i.nome])), d = A && B && A !== B ? diferencas(A, B, (id) => nomes.get(id) ?? id) : [], ver = todas ? d : d.filter((x) => x.pct == null || Math.abs(x.pct) >= 10);
  return <><h2>Comparar antes e depois</h2><p>{l.length < 2 ? 'Teste de novo em outra condição, por exemplo com o celular quente, para comparar.' : 'O Lab guarda os 10 últimos testes. Dê um nome para reconhecer cada um.'}</p>
    {[...(l.length > 1 && A ? [A] : []), ...(B && B !== A ? [B] : [])].map((g) => <label class="mt-l" key={g.quando}><span>Nome de {new Date(g.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span><input value={g.nome} maxLength={24} placeholder="Frio, quente, economia" onInput={(e) => nomeia(g.quando, e.currentTarget.value)} /></label>)}
    {l.length > 1 && <><Escolha nome="Antes" ops={l.map((g): [string, string] => [g.quando, rot(g)])} v={a} muda={setA} /><Escolha nome="Depois" ops={l.map((g): [string, string] => [g.quando, rot(g)])} v={b} muda={setB} />
      {a === b ? <p>Escolha dois testes diferentes.</p> : <><Escolha nome="Mostrar" ops={[['0', 'Mudou 10% ou mais'], ['1', 'Tudo']]} v={todas ? '1' : '0'} muda={(v) => setT(v === '1')} />
        {ver.length === 0 ? <p>Nada mudou 10% ou mais.</p> : <ul class="lab-lin hs">{ver.map((x) => <li key={x.id}><div class="lab-cab"><strong>{x.nome}</strong><b>{x.pct == null ? 'era zero' : `${x.pct > 0 ? 'subiu' : x.pct < 0 ? 'desceu' : 'igual'}${x.pct ? ` ${fmtV(Math.round(Math.abs(x.pct)))}%` : ''}`}</b></div><span>de {vista(x.antes, x.un)} para {vista(x.depois, x.un)}</span></li>)}</ul>}
        <p class="lab-nota">Um teste contra outro é indício, não prova: os valores variam sozinhos. Repita antes de concluir. Para comparar versões, use Testes de desempenho.</p></>}</>}</>;
}
