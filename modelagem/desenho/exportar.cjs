// Converte as pranchas SVG em JPEG (Playwright/Chromium).
// uso: node exportar.cjs <pasta_de_saida> <prancha.svg> <nome.jpg> <largura> <altura> [...]
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const [saida, ...itens] = process.argv.slice(2);
  const navegador = await chromium.launch();
  for (let i = 0; i < itens.length; i += 4) {
    const [svg, nome, largura, altura] = itens.slice(i, i + 4);
    const pagina = await navegador.newPage({ viewport: { width: Number(largura), height: Number(altura) } });
    await pagina.goto('file://' + path.resolve(svg));
    await pagina.screenshot({ path: path.join(saida, nome), type: 'jpeg', quality: 84 });
    await pagina.close();
  }
  await navegador.close();
})();
