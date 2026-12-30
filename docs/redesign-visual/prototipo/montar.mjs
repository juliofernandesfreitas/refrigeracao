/** Monta o protótipo num HTML só, sem internet. Uso: node docs/redesign-visual/prototipo/montar.mjs (não faz parte do build do app). */
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
/* Paletas lidas do CSS de cada proposta: uma fonte só, usada pelo app com modos e pelo "Montar a minha". */
const ORIG = { a1: ['a', 'pa'], a2: ['a2', 'pa', 'pdig'], b: ['b', 'pb1'], c1: ['c', 'pc'], c2: ['c2', 'pc2'], d: ['d', 'pd'], e: ['e', 'pe'], f: ['f', 'pf'], h: ['h', 'ph'], i1: ['i', 'pi'], j: ['j', 'pj'] };
const css = (n) => readFileSync(aqui(`src/${n}.css`), 'utf8');
const paletas = Object.fromEntries(Object.entries(ORIG).map(([v, [arq, ...cl]]) => {
  const txt = (arq === 'a2' ? css('a') : '') + css(arq), p = { claro: {}, escuro: {} };
  for (const c of cl) for (const [, luz, corpo] of txt.matchAll(new RegExp(`(?:^|\\n|\\})\\s*\\.${c}(?:\\[data-luz=(claro|escuro)\\])?\\s*\\{([^}]*)\\}`, 'g'))) for (const [, k, x] of corpo.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) for (const l of luz ? [luz] : ['claro', 'escuro']) p[l][k] = x.trim();
  return [v, Object.fromEntries(['claro', 'escuro'].map((l) => [l, Object.fromEntries(['fundo', 'sup', 'sup2', 'tinta', 'suave', 'linha', 'verde', 'faixa', 'baixa', 'alta', 'alarme', 'acento'].map((k) => [k, p[l][k] ?? (k === 'faixa' ? p[l].verde : k === 'acento' ? p[l].tinta : k === 'baixa' || k === 'alta' ? undefined : p[l].tinta)]))]))];
}));
const r = await build({ define: { PALETAS: JSON.stringify(paletas) }, metafile: true, entryPoints: [aqui('src/entrada.tsx')], bundle: true, minify: true, write: false, outdir: 'x', format: 'iife', target: 'chrome120', jsx: 'automatic', jsxImportSource: 'preact', loader: { '.woff2': 'dataurl' }, charset: 'utf8' });
/* Letra do sistema: cada font-size em px passa a seguir a escala; de 30 px para cima, a escala dos números. */
const letra = (css) => css.replace(/font-size:\s*([\d.]+)px/g, (_, n) => `font-size:calc(${n}px*var(${+n >= 30 ? '--ln' : '--lz'},1))`);
const t = (e) => r.outputFiles.find((f) => f.path.endsWith(e)).text;
writeFileSync(aqui('propostas.html'), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>Refrigeração: quatro propostas visuais</title><style>${letra(t('.css'))}</style></head><body><div id="app"></div><script>${t('.js').replaceAll('</script', '<\\/script')}</script></body></html>\n`);
if (process.argv.includes('--tamanho')) { const o = Object.values(r.metafile.outputs).find((x) => x.entryPoint); console.log(Object.entries(o.inputs).filter(([k]) => k.includes('prototipo/src') || k.includes('src/data') || k.includes('src/core')).map(([k, v]) => [Math.round(v.bytesInOutput / 1024 * 10) / 10, k.split('/').slice(-1)[0]]).sort((a, b) => b[0] - a[0]).map((x) => x.join(' KB ')).join('\n')); }
console.log('propostas.html pronto');
