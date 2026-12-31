/** Lê o arquivo de amostras brutas e devolve as séries de cada trecho, prontas para refazer as contas. */
import type { Serie } from './resultado';
export function lerBruto(csv: string, intervalos: Record<string, { de: string }>): Record<string, Serie[]> {
  const r: Record<string, Map<string, Serie>> = {};
  for (const l of csv.split('\n')) {
    const c = l.split(';'); if (c.length < 9 || c[0] === 'ensaio') continue; const [, , trecho, fonte, t, v, un, conf] = c, i = intervalos[trecho]; if (!i) continue;
    const m = (r[trecho] ??= new Map()); let s = m.get(fonte); if (!s) m.set(fonte, (s = { id: fonte, un, conf, t: [], v: [] }));
    s.t.push(Number(BigInt(t) - BigInt(i.de)) / 1000); s.v.push(v === '' ? null : Number(v));
  }
  return Object.fromEntries(Object.entries(r).map(([k, m]) => [k, [...m.values()]]));
}
