// Transforma os SVG gerados por colecao.py em PNG (fundo, ponteiros e prévia de cada mostrador)
// e, se receber uma pasta, monta a folha com as prévias de todos.
//   python3 relogio/mostrador/colecao.py && node relogio/mostrador/render.cjs [pasta-da-folha]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const aqui = __dirname;
const fontes = path.resolve(aqui, '../app/src/main/res/font');
// Fontes embutidas (data:), porque a página em branco não carrega file://.
const f64 = (n) => `url(data:font/ttf;base64,${fs.readFileSync(path.join(fontes, n)).toString('base64')})`;
const css = `@font-face{font-family:SG;src:${f64('space_grotesk_medium.ttf')};font-weight:500 800}
@font-face{font-family:SG;src:${f64('space_grotesk_regular.ttf')};font-weight:400}
@font-face{font-family:JB;src:${f64('jetbrains_mono_medium.ttf')}}`;

(async () => {
  const lista = JSON.parse(fs.readFileSync(path.join(aqui, 'gerado/renders.json'), 'utf8'));
  const b = await chromium.launch();
  for (const r of lista) {
    const p = await b.newPage({ viewport: { width: r.w, height: r.h }, deviceScaleFactor: r.escala });
    const svg = fs.readFileSync(r.svg, 'utf8');
    await p.setContent(`<html><head><style>${css} html,body{margin:0;background:transparent} svg{display:block}</style></head><body>${svg}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: r.png, omitBackground: !!r.transparente });
    await p.close();
  }
  const saida = process.argv[2];
  if (saida) {
    const previas = lista.filter((r) => r.nome);
    const cols = 3;
    const linhas = Math.ceil(previas.length / cols);
    const p = await b.newPage({ viewport: { width: cols * 510 + 30, height: linhas * 530 + 30 }, deviceScaleFactor: 2 });
    const cartoes = previas.map((r, i) => `<div class=w><div class=c>${fs.readFileSync(r.svg, 'utf8')}</div><div class=t>${i + 1} · ${r.nome}</div></div>`).join('');
    await p.setContent(`<html><head><style>${css}
      body{margin:0;background:#07090a;display:grid;grid-template-columns:repeat(${cols},450px);gap:30px 60px;padding:30px;font-family:SG}
      .w{display:flex;flex-direction:column;align-items:center;gap:12px}
      .c{width:450px;height:450px;border-radius:50%;box-shadow:0 0 0 10px #1a1f22,0 0 0 12px #2a3236}
      .t{font-size:18px;letter-spacing:2px;color:#ECF3F5}</style></head><body>${cartoes}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(saida, 'mostradores-colecao.png') });
  }
  await b.close();
})();
