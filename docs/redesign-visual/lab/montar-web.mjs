/** Gera os arquivos web do Lab. Uso: node docs/redesign-visual/lab/montar-web.mjs <pasta de saída>. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { empacota } from '../prototipo/comum.mjs';
const saida = process.argv[2]; if (!saida) throw new Error('informe a pasta de saída');
const { js, css } = await empacota(fileURLToPath(new URL('web/lab.tsx', import.meta.url)));
const erros = "window.__labErros=[];addEventListener('error',function(e){__labErros.push(String(e.message)+' '+(e.filename||'').split('/').pop()+':'+e.lineno)});addEventListener('unhandledrejection',function(e){__labErros.push('promessa: '+String(e.reason))});";
mkdirSync(`${saida}/public`, { recursive: true });
writeFileSync(`${saida}/public/index.html`, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Refrigeração Lab</title><script>${erros}</script><link rel="stylesheet" href="lab.css"></head><body><div id="app"></div><script src="lab.js"></script></body></html>\n`);
writeFileSync(`${saida}/public/lab.js`, js); writeFileSync(`${saida}/public/lab.css`, css);
for (const f of ['cordova.js', 'cordova_plugins.js']) writeFileSync(`${saida}/public/${f}`, '');
writeFileSync(`${saida}/capacitor.config.json`, JSON.stringify({ appId: 'app.refrigeracao.lab', appName: 'Refrigeração Lab', webDir: 'dist', loggingBehavior: 'none' }));
writeFileSync(`${saida}/capacitor.plugins.json`, '[]');
console.log('web do Lab pronta');
