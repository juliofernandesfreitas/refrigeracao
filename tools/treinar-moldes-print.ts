/**
 * Gera src/foto/moldesPrint.ts a partir dos prints de teste (tests/fixtures/prints) e das leituras feitas à mão.
 * Rodar: npx esbuild tools/treinar-moldes-print.ts --bundle --platform=node --format=esm --outfile=/tmp/treinar.mjs && node /tmp/treinar.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { paraCinza } from '../src/foto/imagem';
import { fimDaBarraAzul, linhasDeTexto, vetorGlifo, type Glifo } from '../src/foto/printApp';
import { MOLDE_A, MOLDE_L } from '../src/foto/moldesPrint';
import { LEITURAS_PRINTS } from '../tests/fixtures/prints/leituras';

const acc = new Map<string, { n: number; v: number[]; prop: number }>();
const somar = (chave: string, v: number[], prop: number) => {
  const a = acc.get(chave) ?? { n: 0, v: new Array(v.length).fill(0), prop: 0 };
  a.n++; a.prop += prop; v.forEach((x, i) => (a.v[i] += x));
  acc.set(chave, a);
};
const moldaveis = (g: Glifo[]) => g.filter((x) => !'.-°'.includes(x.c));

for (const [arquivo, lt] of Object.entries(LEITURAS_PRINTS)) {
  const img = jpeg.decode(readFileSync(`tests/fixtures/prints/${arquivo}`), { useTArray: true });
  const { cinza, saturacao } = paraCinza(img.width, img.height, img.data);
  const fim = fimDaBarraAzul(cinza, saturacao);
  if (fim === null) throw new Error(`${arquivo}: barra azul não achada`);
  const linhas = linhasDeTexto(cinza, saturacao, fim);
  const iP = linhas.findIndex((l) => l.esquerda.length === 1 && l.direita.length === 1
    && l.esquerda[0].some((g) => g.c === '.') && l.direita[0].some((g) => g.c === '.'));
  const temps = linhas.slice(iP + 1)
    .filter((l) => l.esquerda.length <= 2 && l.direita.length <= 2 && [...l.esquerda, ...l.direita].some((g) => g.some((x) => x.c === '°')))
    .slice(0, 3);
  const f = (x: number) => x.toFixed(1);
  const pares: [Glifo[], string][] = [
    [linhas[iP].esquerda[0], f(lt.pBaixa)], [linhas[iP].direita[0], f(lt.pAlta)],
    [temps[0].esquerda[0], f(lt.ev) + 'C'], [temps[0].direita[0], f(lt.co) + 'C'],
    [temps[1].esquerda[0], f(lt.tl) + 'C'], [temps[1].direita.at(-1)!, f(lt.th) + 'C'],
    [temps[2].esquerda[0], f(lt.sh) + 'C'], [temps[2].direita[0], f(lt.sc) + 'C'],
  ];
  for (const [grupo, texto] of pares) {
    const gs = moldaveis(grupo);
    const esperado = texto.replace(/[.\-]/g, '');
    if (gs.length !== esperado.length) throw new Error(`${arquivo}: "${texto}" tem ${gs.length} glifos (${grupo.map((g) => g.c).join('')})`);
    gs.forEach((g, i) => somar(esperado[i], vetorGlifo(cinza, g), (g.x1 - g.x0 + 1) / (g.y1 - g.y0 + 1)));
  }
}

const linhasTs = [...acc.entries()].sort().map(([c, a]) => {
  const v = a.v.map((x) => Math.min(9, Math.round((x / a.n) * 9))).join('');
  return `  { c: '${c}', prop: ${(a.prop / a.n).toFixed(3)}, v: '${v}' }, // ${a.n} amostras`;
});
writeFileSync('src/foto/moldesPrint.ts', `/**
 * Moldes dos caracteres do print do app do manifold (gerado por tools/treinar-moldes-print.ts, não editar à mão).
 * Cada molde: grade ${MOLDE_L}×${MOLDE_A} com a tinta de 0 a 9 por célula, linha a linha, e a proporção largura/altura.
 */
export const MOLDE_L = ${MOLDE_L};
export const MOLDE_A = ${MOLDE_A};

const BRUTOS: { c: string; prop: number; v: string }[] = [
${linhasTs.join('\n')}
];

export const MOLDES: { c: string; prop: number; v: number[] }[] = BRUTOS.map((m) => ({ c: m.c, prop: m.prop, v: [...m.v].map((d) => Number(d) / 9) }));
`);
console.log('moldes:', [...acc.keys()].sort().join(' '));
