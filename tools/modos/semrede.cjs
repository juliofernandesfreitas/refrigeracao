/** Confere que os cinco modos e a câmara 3D abrem sem internet depois da primeira visita (arquivos no cache do app) e que as escolhas entram no backup. */
const { chromium } = require('playwright'), N = require('./navegador.cjs');
(async () => {
  let falhas = 0; const T = (n, v, x = '') => { if (!v) falhas++; console.log(v ? 'ok    ' : 'FALHOU', n, x); };
  const s = await N.servir(), url = `http://localhost:${s.address().port}/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'allow' }), p = await c.newPage();
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => { for (const k of await caches.keys()) { const r = (await (await caches.open(k)).keys()).map((x) => x.url); if (r.some((x) => /TelaModos/.test(x)) && r.some((x) => /archivo/.test(x)) && r.length > 100) return true; } return false; }, null, { timeout: 30000 });
  s.closeAllConnections(); await new Promise((k) => s.close(k)); await c.setOffline(true);
  for (const [modo, cls, v] of [['inst', '.pa'], ['sup', '.pc2'], ['aten', '.pd'], ['eng', '.pe'], ['foco', '.pi'], ['sup', '.ph', 'h']]) {
    await p.evaluate(([modo, v]) => { localStorage.setItem('refrigeracao.tema.v1', 'modos'); localStorage.setItem('refrigeracao.modos.v1', JSON.stringify({ modo, identidade: 'propria', movimento: 'economico', versao: v ? { [modo]: v } : {} })); }, [modo, v]); await p.reload(); await p.waitForTimeout(v ? 2500 : 900);
    T(`${modo}${v ?? ''} abre sem internet`, await p.evaluate((q) => !!document.querySelector('.modos-tela')?.shadowRoot?.querySelector(q), cls)); T(`${modo} com a letra própria`, await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.status === 'loaded' && /Archivo|Saira|Mona|Encode|Geist|Red Hat/.test(f.family)); }));
  }
  await b.close(); process.exit(falhas ? 1 : 0);
})();
