/**
 * Leitor do PRINT da tela do app do manifold (tela "Dashboard" do app que o HULTER usa no Bluetooth),
 * no próprio celular, sem internet.
 *
 * A tela tem: barra azul com o fluido (ex. "R22") no topo; LP e HP (pressões, números grandes);
 * MIN/AVG/MAX; e as linhas EV | CO, TLOW | THIGH e SH | SC em °C.
 * O leitor separa as linhas de texto escuro, separa os caracteres e reconhece cada um:
 * ponto, menos e grau pelo formato; algarismos e "C" comparando com moldes tirados dos prints do Júlio.
 */
import { amostra, componentes, type Cinza } from './imagem';
import { MOLDES, MOLDE_A, MOLDE_L } from './moldesPrint';

export interface LeituraPrint {
  pBaixa: number | null;
  pAlta: number | null;
  ev: number | null;
  co: number | null;
  tl: number | null;
  th: number | null;
  sh: number | null;
  sc: number | null;
  /** Algarismos do nome do fluido na barra azul (ex. "22" de "R22"), se deu para ler. */
  numeroFluido: string | null;
}

/** Caractere separado na imagem. */
export interface Glifo {
  x0: number; y0: number; x1: number; y1: number;
  /** Reconhecimento: algarismo, '.', '-', '°', 'C' ou '?'. */
  c: string;
  /** Distância até o molde escolhido (só para algarismos e C). */
  dist: number;
}

/** Linha de texto: os glifos da metade esquerda e da direita, já em grupos (um grupo = um número). */
export interface LinhaTexto {
  y0: number; y1: number;
  /** Altura dos algarismos da linha. */
  altura: number;
  esquerda: Glifo[][];
  direita: Glifo[][];
}

// ---------- Detecção do print ----------

const ehAzul = (g: number, s: number) => s > 170 && g > 35 && g < 140;

/**
 * Confere se a imagem é o print da tela do app: retrato alto, barra azul em cima e fundo branco embaixo.
 * Devolve a primeira linha abaixo da barra azul, ou null.
 */
export function fimDaBarraAzul(cinza: Cinza, saturacao: Uint8ClampedArray): number | null {
  const { largura: w, altura: h, px } = cinza;
  if (h < w * 1.5) return null;
  const fracAzul = (y: number) => {
    let n = 0;
    for (let x = 0; x < w; x++) if (ehAzul(px[y * w + x], saturacao[y * w + x])) n++;
    return n / w;
  };
  // A barra começa no topo (a barra de status do Android já é azul) e vai até ~6–15% da altura.
  let y = 0;
  while (y < h * 0.03 && fracAzul(y) < 0.5) y++;
  if (y >= h * 0.03) return null;
  while (y < h * 0.2 && fracAzul(y) >= 0.5) y++;
  if (y < h * 0.05 || y >= h * 0.2) return null;
  // Logo abaixo, fundo branco.
  let brancos = 0;
  const yb = Math.min(h - 1, y + 3);
  for (let x = 0; x < w; x++) if (px[yb * w + x] > 225 && saturacao[yb * w + x] < 40) brancos++;
  return brancos / w > 0.85 ? y : null;
}

// ---------- Glifos ----------

/** Escurecimento 0..1 de um pixel: texto escuro (#333) sobre branco, ou texto branco sobre azul. */
type Tinta = (cinza: number) => number;
const TINTA_ESCURA: Tinta = (v) => Math.min(1, Math.max(0, (255 - v) / 200));
const TINTA_BRANCA: Tinta = (v) => Math.min(1, Math.max(0, (v - 80) / 170));

/** Vetor do glifo: grade MOLDE_L × MOLDE_A com a tinta média de cada célula, de 0 a 1. */
export function vetorGlifo(cinza: Cinza, g: { x0: number; y0: number; x1: number; y1: number }, tinta: Tinta = TINTA_ESCURA): number[] {
  const w = g.x1 - g.x0 + 1, h = g.y1 - g.y0 + 1;
  const v: number[] = [];
  const passos = 3;
  for (let cy = 0; cy < MOLDE_A; cy++) {
    for (let cx = 0; cx < MOLDE_L; cx++) {
      let soma = 0;
      for (let sy = 0; sy < passos; sy++) {
        for (let sx = 0; sx < passos; sx++) {
          const x = g.x0 - 0.5 + ((cx + (sx + 0.5) / passos) * w) / MOLDE_L;
          const y = g.y0 - 0.5 + ((cy + (sy + 0.5) / passos) * h) / MOLDE_A;
          soma += tinta(amostra(cinza, Math.max(0, x), Math.max(0, y)));
        }
      }
      v.push(soma / (passos * passos));
    }
  }
  const max = Math.max(...v, 0.01);
  return v.map((x) => x / max);
}

/** Proporção largura/altura do glifo. */
const proporcao = (g: { x0: number; y0: number; x1: number; y1: number }) => (g.x1 - g.x0 + 1) / (g.y1 - g.y0 + 1);

/** Reconhece um algarismo ou "C" pelo molde mais parecido. */
function reconhecerMolde(v: number[], prop: number): { c: string; dist: number } {
  let melhor = { c: '?', dist: Infinity };
  for (const m of MOLDES) {
    let d = 0;
    for (let i = 0; i < v.length; i++) d += (v[i] - m.v[i]) ** 2;
    d = d / v.length + 0.5 * (prop - m.prop) ** 2;
    if (d < melhor.dist) melhor = { c: m.c, dist: d };
  }
  // Longe de todos os moldes: não é algarismo (letra, ícone).
  return melhor.dist > 0.09 ? { c: '?', dist: melhor.dist } : melhor;
}

/** Separa os glifos de uma faixa de linhas da máscara (componentes ligados; partes sobrepostas na horizontal viram um glifo). */
function separarGlifos(mascara: Uint8Array, w: number, y0: number, y1: number, x0 = 0, x1 = w - 1): Glifo[] {
  const lw = x1 - x0 + 1, lh = y1 - y0 + 1;
  const m = new Uint8Array(lw * lh);
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) m[y * lw + x] = mascara[(y0 + y) * w + x0 + x];
  const partes = componentes(m, lw, lh, 2)
    .map((c) => ({ x0: c.x0 + x0, x1: c.x1 + x0, y0: c.y0 + y0, y1: c.y1 + y0 }))
    .sort((a, b) => a.x0 - b.x0);
  const glifos: Glifo[] = [];
  for (const p of partes) {
    const ult = glifos[glifos.length - 1];
    if (ult) {
      const sobre = Math.min(ult.x1, p.x1) - Math.max(ult.x0, p.x0) + 1;
      const menor = Math.min(ult.x1 - ult.x0, p.x1 - p.x0) + 1;
      if (sobre > menor * 0.5) {
        ult.x0 = Math.min(ult.x0, p.x0); ult.x1 = Math.max(ult.x1, p.x1);
        ult.y0 = Math.min(ult.y0, p.y0); ult.y1 = Math.max(ult.y1, p.y1);
        continue;
      }
    }
    glifos.push({ ...p, c: '?', dist: 0 });
  }
  return glifos;
}

/** Reconhece os glifos de uma linha: pontuação pelo formato, algarismos pelo molde. */
function reconhecerLinha(cinza: Cinza, glifos: Glifo[], tinta: Tinta): number {
  const alturas = glifos.map((g) => g.y1 - g.y0 + 1);
  const H = Math.max(...alturas);
  const altos = glifos.filter((g) => g.y1 - g.y0 + 1 >= H * 0.7);
  const topo = Math.min(...altos.map((g) => g.y0));
  for (const g of glifos) {
    const h = g.y1 - g.y0 + 1, w = g.x1 - g.x0 + 1;
    const cima = (g.y0 - topo) / H, baixo = (g.y1 - topo) / H;
    if (h <= 0.5 * H && w <= 0.6 * H && baixo <= 0.55) g.c = '°';
    else if (h <= 0.3 * H && w >= 1.4 * h && cima > 0.2 && baixo < 0.85) g.c = '-';
    else if (h <= 0.35 * H && w <= 0.4 * H && cima > 0.6) g.c = '.';
    else if (h >= 0.6 * H) {
      const r = reconhecerMolde(vetorGlifo(cinza, g, tinta), proporcao(g));
      g.c = r.c; g.dist = r.dist;
    }
  }
  return H;
}

/** Junta os glifos em grupos separados por espaços maiores que meia altura de algarismo. */
function agrupar(glifos: Glifo[], H: number): Glifo[][] {
  const grupos: Glifo[][] = [];
  for (const g of glifos) {
    const ult = grupos[grupos.length - 1];
    if (ult && g.x0 - ult[ult.length - 1].x1 <= H * 0.5) ult.push(g);
    else grupos.push([g]);
  }
  return grupos;
}

/** Faixas de linhas que têm algum pixel marcado (com no mínimo `minimo` de altura). */
function faixas(mascara: Uint8Array, w: number, y0: number, y1: number, x0 = 0, x1 = w - 1, minimo = 3): [number, number][] {
  const lista: [number, number][] = [];
  let ini = -1;
  for (let y = y0; y <= y1 + 1; y++) {
    let tem = false;
    if (y <= y1) for (let x = x0; x <= x1 && !tem; x++) tem = mascara[y * w + x] === 1;
    if (tem && ini < 0) ini = y;
    if (!tem && ini >= 0) {
      if (y - ini >= minimo) lista.push([ini, y - 1]);
      ini = -1;
    }
  }
  return lista;
}

/** Linhas de texto escuro abaixo da barra azul, já reconhecidas. */
export function linhasDeTexto(cinza: Cinza, saturacao: Uint8ClampedArray, inicio: number): LinhaTexto[] {
  const { largura: w, altura: h, px } = cinza;
  const mascara = new Uint8Array(w * h);
  for (let i = inicio * w; i < w * h; i++) mascara[i] = px[i] < 130 && saturacao[i] < 70 ? 1 : 0;
  const meio = w / 2;
  const linhas: LinhaTexto[] = [];
  for (const [y0, y1] of faixas(mascara, w, inicio, h - 1)) {
    const glifos = separarGlifos(mascara, w, y0, y1);
    if (glifos.length === 0) continue;
    const H = reconhecerLinha(cinza, glifos, TINTA_ESCURA);
    const centro = (g: Glifo) => (g.x0 + g.x1) / 2;
    linhas.push({
      y0, y1, altura: H,
      esquerda: agrupar(glifos.filter((g) => centro(g) < meio), H),
      direita: agrupar(glifos.filter((g) => centro(g) >= meio), H),
    });
  }
  return linhas;
}

// ---------- Números ----------

export const textoDoGrupo = (grupo: Glifo[]) => grupo.map((g) => g.c).join('');

/** Número com uma casa decimal (como o app mostra), ex. "-10.2" ou "198.5". */
const NUMERO = /^-?\d{1,4}\.\d$/;

interface Valor { valor: number | null; tracos: boolean }

/** Valor de um grupo: número antes do "°" (temperatura) ou o grupo inteiro (pressão). */
function valorDoGrupo(grupo: Glifo[] | undefined, temperatura: boolean): Valor | null {
  if (!grupo) return null;
  let t = textoDoGrupo(grupo);
  if (temperatura) {
    const i = t.indexOf('°');
    if (i < 0) return null;
    t = t.slice(0, i);
  }
  if (/^-+(\.-*)?$/.test(t) || /^-+\.?-*$/.test(t)) return { valor: null, tracos: true };
  return NUMERO.test(t) ? { valor: Number(t), tracos: false } : null;
}

/** Linha de temperaturas: um valor em °C (ou traços) na esquerda ou na direita. */
const ehLinhaDeTemperatura = (l: LinhaTexto) =>
  l.esquerda.length <= 2 && l.direita.length <= 2
  && (valorDoGrupo(l.esquerda[0], true) !== null || valorDoGrupo(l.direita[l.direita.length - 1], true) !== null);

/** Lê os números das linhas da tela. */
export function lerLinhas(linhas: LinhaTexto[]): Omit<LeituraPrint, 'numeroFluido'> | null {
  // Pressões: primeira linha com um número com casa decimal de cada lado (as escalas dos ponteiros não têm ponto).
  const iP = linhas.findIndex((l) => l.esquerda.length === 1 && l.direita.length === 1
    && valorDoGrupo(l.esquerda[0], false) !== null && valorDoGrupo(l.direita[0], false) !== null);
  if (iP < 0) return null;
  const pBaixa = valorDoGrupo(linhas[iP].esquerda[0], false)!.valor;
  const pAlta = valorDoGrupo(linhas[iP].direita[0], false)!.valor;
  // Temperaturas: as três primeiras linhas com "°" depois das pressões: EV|CO, TLOW|THIGH, SH|SC.
  const temps = linhas.slice(iP + 1).filter(ehLinhaDeTemperatura).slice(0, 3);
  const par = (l: LinhaTexto | undefined): [number | null, number | null] => [
    l ? valorDoGrupo(l.esquerda[0], true)?.valor ?? null : null,
    l ? valorDoGrupo(l.direita[l.direita.length - 1], true)?.valor ?? null : null,
  ];
  const [ev, co] = par(temps[0]);
  const [tl, th] = par(temps[1]);
  const [sh, sc] = par(temps[2]);
  return { pBaixa, pAlta, ev, co, tl, th, sh, sc };
}

/** Algarismos do fluido escrito em branco na barra azul (lado direito do título). */
export function lerNumeroFluido(cinza: Cinza, saturacao: Uint8ClampedArray, fimBarra: number): string | null {
  const { largura: w, px } = cinza;
  const x0 = Math.round(w * 0.55);
  const mascara = new Uint8Array(w * (fimBarra + 1));
  for (let y = 0; y < fimBarra; y++) for (let x = x0; x < w; x++) {
    const i = y * w + x;
    mascara[i] = px[i] > 170 && saturacao[i] < 90 ? 1 : 0;
  }
  // A linha do título é a mais baixa dentro da barra (acima fica a barra de status do Android).
  const fx = faixas(mascara, w, Math.round(fimBarra * 0.3), fimBarra - 1, x0, w - 1, 4);
  const titulo = fx[fx.length - 1];
  if (!titulo) return null;
  const glifos = separarGlifos(mascara, w, titulo[0], titulo[1], x0, w - 1);
  if (glifos.length === 0) return null;
  reconhecerLinha(cinza, glifos, TINTA_BRANCA);
  const H = Math.max(...glifos.map((g) => g.y1 - g.y0 + 1));
  // O nome do fluido é o primeiro grupo (depois vem a setinha do menu).
  const grupo = agrupar(glifos, H)[0];
  const digitos = grupo.map((g) => g.c).filter((c) => /\d/.test(c)).join('');
  return digitos || null;
}

/** Lê o print inteiro; null se a imagem não for o print da tela do app. */
export function lerPrint(cinza: Cinza, saturacao: Uint8ClampedArray): LeituraPrint | null {
  const fim = fimDaBarraAzul(cinza, saturacao);
  if (fim === null) return null;
  const l = lerLinhas(linhasDeTexto(cinza, saturacao, fim));
  if (!l) return null;
  return { ...l, numeroFluido: lerNumeroFluido(cinza, saturacao, fim) };
}
