/** Sondas do lado da página. Os tempos vão para memória reservada antes; as contas são feitas só no fim. */
import type { Bruto } from './ponte';

export const percentil = (o: ArrayLike<number>, p: number) => (o.length ? o[Math.max(0, Math.min(o.length - 1, Math.ceil(p * o.length) - 1))] : NaN);

/** Sempre a mesma conta, depois da medição: mostra a velocidade do chip naquele momento. Não mede o aplicativo. */
function contaFixa(): number { let melhor = Infinity, x = 1; for (let k = 0; k < 5; k++) { const t = performance.now(); for (let i = 1; i < 2_000_000; i++) x = Math.sqrt(x + i) + 1; melhor = Math.min(melhor, performance.now() - t); } return x > 0 ? melhor : NaN; }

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
  // Um temporizador de 100 ms: o quanto ele atrasa é o quanto a linha da página estava ocupada.
  const at = new Float64Array(600); let na = 0, quer = performance.now() + 100, tm = 0;
  const bate = () => { const x = performance.now(); if (na < at.length) at[na++] = Math.max(0, x - quer); quer = x + 100; tm = window.setTimeout(bate, 100); }; tm = window.setTimeout(bate, 100);
  return () => {
    clearTimeout(tm); const corre = document.getAnimations().filter((a) => a.playState === 'running').length, pecas = document.getElementsByTagName('*').length;
    cancelAnimationFrame(id); obs.forEach((o) => o.disconnect());
    const iv = new Float64Array(Math.max(0, n - 1)); for (let i = 1; i < n; i++) iv[i - 1] = t[i] - t[i - 1]; iv.sort();
    const longo = (tipo: string): Bruto => (soma[tipo] ? { ok: true, valor: soma[tipo][0], un: 'durante o teste', n: soma[tipo][0], maiorMs: soma[tipo][1], pior: soma[tipo][1] } : { ok: false, motivo: 'Este WebView não oferece' });
    const m = (performance as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit?: number } }).memory;
    const a = at.slice(0, na).sort(), nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined, conta = contaFixa();
    return {
      atrasoJs: na >= 20 ? { ok: true, valor: percentil(a, 0.95), un: 'ms (P95)', n: na, pior: a[na - 1] } : { ok: false, motivo: 'Poucas amostras' },
      animacoes: { ok: true, valor: corre, un: 'animações correndo no fim do teste', n: 1 }, pecas: { ok: true, valor: pecas, un: 'elementos na página do Lab', n: 1 },
      contaJs: { ok: true, valor: conta, un: 'ms, a melhor de 5', n: 5 }, aberturaPagina: nav?.domContentLoadedEventEnd ? { ok: true, valor: nav.domContentLoadedEventEnd, un: 'ms', n: 1 } : { ok: false, motivo: 'Este WebView não oferece' },
      pagina: iv.length ? { ok: true, valor: percentil(iv, 0.5), un: 'ms entre pedidos de quadro (mediana)', n: iv.length, intervaloMs: (t[n - 1] - t[0]) / iv.length, p95: percentil(iv, 0.95), p99: percentil(iv, 0.99), pior: iv[iv.length - 1] } : { ok: false, motivo: 'A página não recebeu quadros' },
      tarefasLongas: longo('longtask'), quadrosLongos: longo('long-animation-frame'),
      memJs: m?.usedJSHeapSize ? { ok: true, valor: m.usedJSHeapSize / 1048576, un: 'MB', n: 1 } : { ok: false, motivo: 'Este WebView não oferece' },
    };
  };
}
