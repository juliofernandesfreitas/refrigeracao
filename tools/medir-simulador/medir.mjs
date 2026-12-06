/**
 * Mede o custo de cada quadro do simulador no Chromium sem tela (headless), nas cenas de cenas.ts.
 *
 *   node tools/medir-simulador/medir.mjs [lado=768] [vezes mais lento=1,4]
 *
 * "gravar" = só as chamadas do motor (JS); "pintado" = com a rasterização do quadro forçada.
 * O orçamento a 120 Hz é 8,33 ms por quadro. A CPU mais lenta (Emulation.setCPUThrottlingRate) simula um
 * aparelho mais fraco; não substitui o ensaio no Galaxy S25 Ultra.
 */
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

// Playwright fica fora do package.json (vem instalado no ambiente de teste): require segue o NODE_PATH.
const { chromium } = createRequire(import.meta.url)('playwright');
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const lado = Number(process.argv[2] ?? 768);
const lentidoes = (process.argv[3] ?? '1,4').split(',').map(Number);

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 5199, strictPort: false } });
await servidor.listen();
const url = `http://localhost:${servidor.config.server.port}/tools/medir-simulador/index.html`;
const navegador = await chromium.launch();
try {
  const resultado = { navegador: navegador.version(), lado, quadros: 600, cenas: {} };
  for (const lento of lentidoes) {
    const pagina = await navegador.newPage();
    const cdp = await pagina.context().newCDPSession(pagina);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento });
    await pagina.goto(url);
    await pagina.waitForFunction(() => typeof window.medir === 'function');
    resultado.cenas[`cpu ${lento}x`] = await pagina.evaluate(([l]) => window.medir(l, 120, 600), [lado]);
    await pagina.close();
  }
  console.log(JSON.stringify(resultado, null, 1));
} finally {
  await navegador.close();
  await servidor.close();
}
