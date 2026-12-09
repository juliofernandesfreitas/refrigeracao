// Gera a prévia do mostrador (opção 1) e as folhas com as opções, a partir dos SVG de faces.py.
//   python3 relogio/mostrador/opcoes/faces.py && node relogio/mostrador/opcoes/previa.cjs [pasta-da-folha]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const aqui = __dirname;
const fontes = path.resolve(aqui, '../../app/src/main/res/font');
// Fontes embutidas (data:), porque a página em branco não carrega file://.
const f64 = (n) => `url(data:font/ttf;base64,${fs.readFileSync(path.join(fontes, n)).toString('base64')})`;
const css = `@font-face{font-family:SG;src:${f64('space_grotesk_medium.ttf')};font-weight:500 700}
@font-face{font-family:SG;src:${f64('space_grotesk_regular.ttf')};font-weight:400}
@font-face{font-family:JB;src:${f64('jetbrains_mono_medium.ttf')}}`;
(async () => {
  const b = await chromium.launch();
  const svgs = ['a', 'b', 'c'].map((n) => fs.readFileSync(path.join(aqui, `face-${n}.svg`), 'utf8'));
  // Prévia do Wear OS: 450×450, só a opção 1.
  const p1 = await b.newPage({ viewport: { width: 450, height: 450 }, deviceScaleFactor: 1 });
  await p1.setContent(`<html><head><style>${css} body{margin:0;background:#000}</style></head><body>${svgs[0]}</body></html>`);
  await p1.evaluate(() => document.fonts.ready); await p1.waitForTimeout(300);
  await p1.screenshot({ path: path.resolve(aqui, '../src/main/res/drawable-nodpi/preview.png') });
  // Folha das opções (para mostrar ao Júlio).
  const saida = process.argv[2];
  if (saida) {
    const nomes = ['1 · HUD Manifold', '2 · Manômetros', '3 · Ponteiros'];
    const p = await b.newPage({ viewport: { width: 1500, height: 560 }, deviceScaleFactor: 2 });
    await p.setContent(`<html><head><style>${css}
      body{margin:0;background:#07090a;display:flex;gap:30px;padding:30px 30px 0;font-family:SG;color:#88989E}
      .w{display:flex;flex-direction:column;align-items:center;gap:14px}
      .c{width:450px;height:450px;border-radius:50%;box-shadow:0 0 0 10px #1a1f22,0 0 0 12px #2a3236}
      .t{font-size:18px;letter-spacing:2px;color:#ECF3F5}</style></head>
      <body>${svgs.map((s, i) => `<div class=w><div class=c>${s}</div><div class=t>${nomes[i]}</div></div>`).join('')}</body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(saida, 'mostrador-opcoes.png') });
    // Segunda leva (opções 4 a 7), em grade 2×2 para ver no celular.
    const mais = ['d', 'e', 'f', 'g'].map((n) => fs.readFileSync(path.join(aqui, `face-${n}.svg`), 'utf8'));
    const nomes2 = ['4 · Anel lateral', '5 · Anéis', '6 · Gráfico grande', '7 · Blocos'];
    const q = await b.newPage({ viewport: { width: 1020, height: 1080 }, deviceScaleFactor: 2 });
    await q.setContent(`<html><head><style>${css}
      body{margin:0;background:#07090a;display:grid;grid-template-columns:450px 450px;gap:24px 60px;padding:30px;font-family:SG;color:#88989E}
      .w{display:flex;flex-direction:column;align-items:center;gap:12px}
      .c{width:450px;height:450px;border-radius:50%;box-shadow:0 0 0 10px #1a1f22,0 0 0 12px #2a3236}
      .t{font-size:18px;letter-spacing:2px;color:#ECF3F5}</style></head>
      <body>${mais.map((s, i) => `<div class=w><div class=c>${s}</div><div class=t>${nomes2[i]}</div></div>`).join('')}</body></html>`);
    await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(300);
    await q.screenshot({ path: path.join(saida, 'mostrador-opcoes-2.png') });
  }
  await b.close();
})();
