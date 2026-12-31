/** Sondas do lado da página. Os tempos vão para memória reservada antes; as contas são feitas só no fim. */
import type { Bruto } from './ponte';

export const percentil = (o: ArrayLike<number>, p: number) => (o.length ? o[Math.max(0, Math.min(o.length - 1, Math.ceil(p * o.length) - 1))] : NaN);

export function sondarPagina(): () => Record<string, Bruto> {
  const t = new Float64Array(8192); let n = 0, id = 0;
  const passo = (x: number) => { if (n < t.length) t[n++] = x; id = requestAnimationFrame(passo); };
  id = requestAnimationFrame(passo);
  const tem = (PerformanceObserver.supportedEntryTypes ?? []) as readonly string[], obs: PerformanceObserver[] = [], soma: Record<string, [number, number]> = {};
  for (const tipo of ['longtask', 'long-animation-frame']) {
    if (!tem.includes(tipo)) continue;
    soma[tipo] = [0, 0];
    const o = new PerformanceObserver((l) => { for (const e of l.getEntries()) { soma[tipo][0]++; soma[tipo][1] = Math.max(soma[tipo][1], e.duration); } }); o.observe({ type: tipo }); obs.push(o);
  }
  return () => {
    cancelAnimationFrame(id); obs.forEach((o) => o.disconnect());
    const iv = new Float64Array(Math.max(0, n - 1)); for (let i = 1; i < n; i++) iv[i - 1] = t[i] - t[i - 1]; iv.sort();
    const longo = (tipo: string): Bruto => (soma[tipo] ? { ok: true, valor: soma[tipo][0], un: 'durante o teste', n: soma[tipo][0], maiorMs: soma[tipo][1] } : { ok: false, motivo: 'Este WebView não oferece' });
    const m = (performance as { memory?: { usedJSHeapSize: number } }).memory;
    return {
      pagina: iv.length ? { ok: true, valor: percentil(iv, 0.5), un: 'ms entre pedidos de quadro (mediana)', n: iv.length, intervaloMs: (t[n - 1] - t[0]) / iv.length, p95: percentil(iv, 0.95), p99: percentil(iv, 0.99) } : { ok: false, motivo: 'A página não recebeu quadros' },
      tarefasLongas: longo('longtask'), quadrosLongos: longo('long-animation-frame'),
      memJs: m?.usedJSHeapSize ? { ok: true, valor: m.usedJSHeapSize / 1048576, un: 'MB', n: 1 } : { ok: false, motivo: 'Este WebView não oferece' },
    };
  };
}
