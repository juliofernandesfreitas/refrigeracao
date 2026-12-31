/** Refaz o resumo a partir das amostras brutas e compara com o JSON exportado. Uso: node recalcular.mjs <ensaio.json> <ensaio-amostras.csv.gz> */
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const usa = async (f) => { const r = await build({ entryPoints: [fileURLToPath(new URL(f, import.meta.url))], bundle: true, write: false, format: 'esm', target: 'es2022' }); return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); };
const { lerBruto } = await usa('../web/bruto.ts'), { resumir } = await usa('../web/resultado.ts');
const j = JSON.parse(readFileSync(process.argv[2], 'utf8')), tr = j.dados.trechos, s = lerBruto(gunzipSync(readFileSync(process.argv[3])).toString('utf8'), Object.fromEntries(tr.map((x) => [x.chave, x])));
let mal = 0; const cmp = (a, b, onde) => { if (a && typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b ?? {})])) if (k !== 'perdidas') cmp(a[k], b?.[k], `${onde}.${k}`); return; } if (!(a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= Math.max(1e-3, Math.abs(a) * 1e-4)))) { mal++; if (mal < 20) console.log('difere', onde, a, b); } };
// Fonte ligada e sem nenhuma amostra não gera linha no arquivo: o zero dela só existe no JSON.
for (const x of tr) { const n = resumir(s[x.chave] ?? [], x.durUs), v = structuredClone(x.resumo); for (const k of Object.keys(v.cobertura)) if (!(k in n.cobertura) && v.cobertura[k] === 0) delete v.cobertura[k]; for (const k of ['tarefasLongas', 'quadrosLongos']) if (v[k] === 0 && n[k] === null) v[k] = null;
  // Do Lab 0.2: sem este campo, e com cada resposta contada como um quadro.
  // Até o Lab 0.3 não havia registro de movimento: os campos da regra 2 não existem no arquivo.
  if (v.foraNaRetomada === undefined) { delete n.foraNaRetomada; if (v.apresentado) v.apresentado.porSegundo = n.apresentado?.porSegundo; }
  cmp(v, n, x.chave); }
console.log(mal ? `${mal} diferenças` : `${tr.length} trechos conferidos: o resumo é igual ao recalculado das amostras brutas`); process.exit(mal ? 1 : 0);
