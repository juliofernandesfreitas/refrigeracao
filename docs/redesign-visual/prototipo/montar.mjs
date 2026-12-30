/** Monta o protótipo num HTML só, sem internet. Uso: node docs/redesign-visual/prototipo/montar.mjs (não faz parte do build do app). */
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
const r = await build({ entryPoints: [aqui('src/entrada.tsx')], bundle: true, minify: true, write: false, outdir: 'x', format: 'iife', target: 'chrome120', jsx: 'automatic', jsxImportSource: 'preact', loader: { '.woff2': 'dataurl' }, charset: 'utf8' });
/* Letra do sistema: cada font-size em px passa a seguir a escala; de 30 px para cima, a escala dos números. */
const letra = (css) => css.replace(/font-size:\s*([\d.]+)px/g, (_, n) => `font-size:calc(${n}px*var(${+n >= 30 ? '--ln' : '--lz'},1))`);
const t = (e) => r.outputFiles.find((f) => f.path.endsWith(e)).text;
writeFileSync(aqui('propostas.html'), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>Refrigeração: quatro propostas visuais</title><style>${letra(t('.css'))}</style></head><body><div id="app"></div><script>${t('.js').replaceAll('</script', '<\\/script')}</script></body></html>\n`);
console.log('propostas.html pronto');
