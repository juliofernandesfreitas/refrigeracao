// Capturas da prévia em tela de celular. uso: node capturar.cjs <previa.html> <pasta>
const { chromium } = require('playwright');
(async () => {
  const [, , pagina, pasta] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2, hasTouch: true });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => m.type() === 'error' && erros.push(m.text()));
  await p.goto('file://' + pagina);
  await p.waitForFunction(() => window.previa);
  const foto = async (nome, mudar) => {
    await p.evaluate(mudar);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${pasta}/${nome}.png` });
  };
  await foto('1-conjunto', () => {});
  await foto('2-peca', () => { previa.estado.sel = 'pistao_1'; previa.atualizar(); });
  await foto('3-carcaca', () => { const e = previa.estado; e.sel = null; e.carcaca = 0.55; document.getElementById('carcaca').value = 55; previa.atualizar(); });
  await foto('4-mecanismo', () => { previa.aba('mec'); previa.estado.theta = 135; document.getElementById('theta').value = 135; previa.atualizar(); });
  await foto('5-mecanismo-biela', () => { previa.estado.sel = 'biela_1'; previa.estado.theta = 40; document.getElementById('theta').value = 40; previa.atualizar(); });
  await p.setViewportSize({ width: 892, height: 412 });
  await foto('6-paisagem', () => { previa.aba('geral'); const e = previa.estado; e.carcaca = 0; document.getElementById('carcaca').value = 0; previa.atualizar(); });
  // toque real: procura uma peça no centro do palco
  await p.setViewportSize({ width: 412, height: 892 });
  await p.evaluate(() => { previa.aba('geral'); });
  await p.waitForTimeout(300);
  const c = await p.locator('#tela').boundingBox();
  const tocadas = [];
  for (const [fx, fy] of [[0.5, 0.3], [0.5, 0.5], [0.6, 0.62], [0.4, 0.7]]) {
    await p.touchscreen.tap(c.x + c.width * fx, c.y + c.height * fy);
    await p.waitForTimeout(150);
    tocadas.push(await p.evaluate(() => previa.estado.sel));
    await p.evaluate(() => { previa.estado.sel = null; previa.atualizar(); });
  }
  console.log('toques:', tocadas.join(', '), '| erros:', erros.length ? erros : 'nenhum');
  await b.close();
})();
