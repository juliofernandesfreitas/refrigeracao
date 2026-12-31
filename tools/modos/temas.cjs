/**
 * Compara os 11 temas de sempre entre duas montagens, pixel a pixel, com relógio parado e leituras digitadas.
 * Uso: node tools/modos/temas.cjs <dist de antes> <dist de agora> [parte 0-3]
 */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), N = require('./navegador.cjs');
const TEMAS = ['auto', 'claro', 'escuro', 'clean', 'clean-escuro', 'futuro', 'new', 'manifold', 'hud-ciclo', 'hud-arco', 'hud-painel'], [, , A, B, parte] = process.argv;
(async () => {
  const s = [await N.servir(A), await N.servir(B)], b = await chromium.launch(), J = []; let n = 0, dif = 0;
  TEMAS.forEach((t, i) => { if (parte === undefined || i % 4 === Number(parte)) for (const cel of ['light', 'dark']) J.push([t, cel]); });
  for (const [tema, cel] of J) {
    const p = await Promise.all(s.map(async (x) => N.abrir(b, x.address().port, { tema, luz: cel === 'light' ? 'claro' : 'escuro', cel, hora: '2026-12-31T10:00:00', vivo: false, leituras: { ...N.LEITURAS, pBaixa: '40', pAlta: '215', tSuccao: '16', tLiquido: '34' }, safe: null })));
    const foto = async (nome) => { await Promise.all(p.map((x) => x.waitForTimeout(350))); const [x, y] = await Promise.all(p.map((q) => q.screenshot({ animations: 'disabled', caret: 'hide' }))); n++; if (!x.equals(y)) { dif++; console.log('DIFERENTE', tema, cel, nome); const f = `/tmp/tema-${tema}-${cel}-${nome}`; fs.writeFileSync(`${f}-a.png`, x); fs.writeFileSync(`${f}-b.png`, y); } };
    await foto('inicio'); const abas = await p[0].locator('.nav-inferior button, .mf-nav button').count();
    for (let i = 1; i < abas; i++) { await Promise.all(p.map((x) => x.locator('.nav-inferior button, .mf-nav button').nth(i).click())); await foto(`aba${i}`); await Promise.all(p.map((x) => x.evaluate(() => { const e = document.scrollingElement; e.scrollTop = 700; }))); await foto(`aba${i}-rolada`); await Promise.all(p.map((x) => x.evaluate(() => { document.scrollingElement.scrollTop = 0; }))); }
    for (const x of p) { if (x.erros.length) { dif++; console.log('ERRO', tema, x.erros[0]); } await x.context().close(); }
  }
  console.log(`${n} telas comparadas, ${dif} diferentes`); await b.close(); s.forEach((x) => x.close()); process.exit(dif ? 1 : 0);
})();
