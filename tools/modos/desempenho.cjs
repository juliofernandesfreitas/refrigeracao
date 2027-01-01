/**
 * Trabalho da linha principal do aplicativo real, com manifold de teste ao vivo. Não é medida de celular: serve para comparar telas e achar tarefas longas.
 * Usa a mesma contagem do Refrigeração Lab (docs/redesign-visual/lab/web/resultado.ts). Uso: node tools/modos/desempenho.cjs [versões] [freio da CPU]
 */
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), path = require('node:path'), N = require('./navegador.cjs');
const m = { exports: {} }; new Function('module', 'exports', buildSync({ entryPoints: [path.resolve(__dirname, '../../docs/redesign-visual/lab/web/resultado.ts')], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text)(m, m.exports);
const { cadencia } = m.exports, SO = process.argv[2]?.split(','), FREIO = Number(process.argv[3] ?? 4);
const V = { a1: 'inst', a2: 'inst', c2: 'sup', c1: 'sup', d: 'aten', e: 'eng', h: 'sup', i1: 'foco', i2: 'foco' }, TOQUE = { a1: '.jan', a2: '.rg', c2: '.md2', c1: '.c-b', d: '.d-heroi', e: '.e-te', h: '.h-vs button', i1: '.i-lb', i2: '.i2-p button' };
const NOMES = /^(FunctionCall|FireAnimationFrame|TimerFire|Layout|UpdateLayoutTree|PrePaint|Paint|EventDispatch|RunMicrotasks|v8\.callFunction)$/;
(async () => {
  const s = await N.servir(), b = await chromium.launch(), casos = [...Object.keys(V), 'manifold', 'hud-painel'].filter((x) => !SO || SO.includes(x));
  for (const v of casos) {
    const p = await N.abrir(b, s.address().port, { tema: V[v] ? 'modos' : v, modos: V[v] ? { modo: V[v], versao: { [V[v]]: v } } : {}, dpr: 3 }); await p.waitForTimeout(3500);
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: FREIO });
    const mede = async (nome, f) => {
      await b.startTracing(p, { categories: ['devtools.timeline', 'toplevel'] });
      const q = p.evaluate(() => new Promise((k) => { const o = [], t0 = performance.now(), g = (t) => { o.push(t); if (performance.now() - t0 < 5000) requestAnimationFrame(g); else k(o); }; requestAnimationFrame(g); })); await f(); const t = await q;
      const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents, princ = ev.find((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain' && ev.some((x) => x.pid === e.pid && x.tid === e.tid && x.name === 'FireAnimationFrame')), tarefas = ev.filter((e) => e.ph === 'X' && princ && e.pid === princ.pid && e.tid === princ.tid && /RunTask$/.test(e.name)).map((e) => e.dur / 1000).sort((x, y) => y - x);
      const c = cadencia(t.map((x) => (x - t[0]) * 1000), 5e6, 1000 / 60); console.log(`${v.padEnd(10)} ${nome.padEnd(8)} maiores tarefas ${tarefas.slice(0, 3).map((x) => x.toFixed(1)).join(' ')} ms; acima de 8 ms: ${tarefas.filter((x) => x > 8).length}; soma ${tarefas.reduce((x, y) => x + y, 0).toFixed(0)} ms; quadros perdidos ${c?.perdidos}, pior ${c?.pior.toFixed(0)} ms`);
    };
    await mede('leitura', async () => {}); if (V[v]) await mede('gestos', async () => { for (let i = 0; i < 2; i++) { await p.locator(TOQUE[v]).first().click(); await p.waitForTimeout(700); await p.locator('.fo-x').click(); await p.waitForTimeout(600); } });
    if (p.erros.length) console.log(v, p.erros[0]); await p.context().close();
  }
  await b.close(); s.close();
})();
