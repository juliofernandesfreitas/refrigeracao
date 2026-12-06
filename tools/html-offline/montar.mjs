/**
 * Gera o HTML offline do simulador (Laboratório) num arquivo único, que abre sem internet:
 *
 *   node tools/html-offline/montar.mjs [saída=dist-offline/Simulador-de-Refrigeracao.html]
 *
 * O Vite monta tools/html-offline (imagens já viram data: URL); aqui o JS e o CSS entram no próprio HTML,
 * junto com a licença do Preact (MIT).
 */
import { build } from 'vite';
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, '../..');
const dist = join(raiz, 'dist-offline');
const saida = resolve(process.argv[2] ?? join(dist, 'Simulador-de-Refrigeracao.html'));

await build({ configFile: join(aqui, 'vite.config.ts'), logLevel: 'warn' });

let html = readFileSync(join(dist, 'index.html'), 'utf8');
const ler = (url) => readFileSync(join(dist, url.replace(/^\.\//, '')), 'utf8');
// Fecha "</script" e "</style" que apareçam dentro do código, para não encerrar a tag antes da hora.
const seguro = (s, tag) => s.replaceAll(`</${tag}`, `<\\/${tag}`);

html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, href) => `<style>${seguro(ler(href), 'style')}</style>`);
const scripts = [];
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, src) => { scripts.push(ler(src)); return ''; });
const licenca = readFileSync(join(raiz, 'node_modules/preact/LICENSE'), 'utf8').trim();
const versaoPreact = JSON.parse(readFileSync(join(raiz, 'node_modules/preact/package.json'), 'utf8')).version;
html = html.replace('</body>', `<!-- Preact ${versaoPreact} / MIT\n${licenca.replaceAll('--', '- -')}\n-->\n`
  + scripts.map((s) => `<script type="module">${seguro(s, 'script')}</script>`).join('\n') + '\n</body>');
if (/(src|href)="\.?\/?assets\//.test(html)) throw new Error('Sobrou referência a arquivo externo no HTML offline.');

for (const e of readdirSync(dist)) rmSync(join(dist, e), { recursive: true, force: true });
writeFileSync(saida, html);
console.log(`${saida} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
