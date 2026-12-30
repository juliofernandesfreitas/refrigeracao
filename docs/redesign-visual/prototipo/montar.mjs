/** Monta o protótipo num HTML só, sem internet. Uso: node docs/redesign-visual/prototipo/montar.mjs (não faz parte do build do app). */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { empacota } from './comum.mjs';
const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
const r = await empacota(aqui('src/entrada.tsx'));
writeFileSync(aqui('propostas.html'), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>Refrigeração: quatro propostas visuais</title><style>${r.css}</style></head><body><div id="app"></div><script>${r.js}</script></body></html>\n`);
if (process.argv.includes('--tamanho')) { const o = Object.values(r.meta.outputs).find((x) => x.entryPoint); console.log(Object.entries(o.inputs).filter(([k]) => k.includes('prototipo/src') || k.includes('src/data') || k.includes('src/core')).map(([k, v]) => [Math.round(v.bytesInOutput / 1024 * 10) / 10, k.split('/').slice(-1)[0]]).sort((a, b) => b[0] - a[0]).map((x) => x.join(' KB ')).join('\n')); }
console.log('propostas.html pronto');
