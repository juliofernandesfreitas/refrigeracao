/**
 * O alicate do técnico em 3D, no desenho do CMS061 (com a marca JF Refrigera), o fio e as pontas de prova.
 * Medidas em larguras do corpo: u para a direita, v para cima (0 = topo do corpo azul), f para a frente.
 */
import { Dados, type V3 } from './motor3d';

export const X_GARRA = 3.2;
export const GIRO_DO_APARELHO = 0.46;
const W = 3.05, GIRO = GIRO_DO_APARELHO, ALTURA_FIO = 0.2;
const cg = Math.cos(GIRO), sg = Math.sin(GIRO);
const AZUL: V3 = [0.13, 0.27, 0.95], LARANJA: V3 = [1, 0.25, 0.02], CINZA: V3 = [0.17, 0.18, 0.2], TECLA: V3 = [0.3, 0.32, 0.35], ESCURO: V3 = [0.05, 0.055, 0.065];
const COBRE: V3 = [0.9, 0.45, 0.19], METAL: V3 = [0.75, 0.78, 0.82];
export const COR_FIO = { vermelho: [0.85, 0.07, 0.09] as V3, preto: [0.15, 0.16, 0.19] as V3, azul: [0.05, 0.3, 0.85] as V3 };

/** 0 fosco, 1 brilhante, 2 metal, 3 cobre trançado. */
const material = (c: V3) => (c === COBRE ? 3 : c === METAL ? 2 : c === AZUL || c === CINZA ? 0 : 1);

type P2 = [number, number];
type Vert = { p: V3; n: V3; uv?: P2 };
const tri = (d: Dados, c: V3, ...v: Vert[]) => v.forEach((x) => d.por(...x.p, ...x.n, ...c, ...(x.uv ?? [-1, material(c)])));
const quad = (d: Dados, c: V3, a: Vert, b: Vert, e: Vert, f: Vert) => { tri(d, c, a, b, e); tri(d, c, e, b, f); };
const unir = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Do desenho do aparelho para a cena: ele fica um pouco virado para quem olha. */
const dir = (u: number, v: number, f: number): V3 => [u * sg - f * cg, v, u * cg + f * sg];
const lugar = (u: number, v: number, f: number): V3 => { const q = dir(u * W, (v - ALTURA_FIO) * W, f * W); return [q[0] + X_GARRA, q[1], q[2]]; };

/** Contorno com os cantos arredondados: cada ponto traz o raio do canto. */
function contorno(pts: [number, number, number][]): P2[] {
  const s: P2[] = [];
  pts.forEach(([x, y, r], i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), k = Math.min(r, la / 2, lb / 2);
    const p: P2 = [x + ((a[0] - x) * k) / la, y + ((a[1] - y) * k) / la], q: P2 = [x + ((b[0] - x) * k) / lb, y + ((b[1] - y) * k) / lb];
    for (let j = 0; j <= 7; j++) { const t = j / 7, m = 1 - t; s.push([m * m * p[0] + 2 * m * t * x + t * t * q[0], m * m * p[1] + 2 * m * t * y + t * t * q[1]]); }
  });
  return s;
}
const retangulo = (u: number, v: number, l: number, h: number, r: number) =>
  contorno([[u - l / 2, v + h / 2, r], [u + l / 2, v + h / 2, r], [u + l / 2, v - h / 2, r], [u - l / 2, v - h / 2, r]]);

/** Bloco com a forma do contorno; cada nível diz quanto recua da borda e a que frente está. A tampa pode levar a figura. */
function bloco(d: Dados, c: V3, forma: P2[], niveis: [number, number][], figura = false) {
  const n = forma.length, cu = forma.reduce((s, p) => s + p[0], 0) / n, cv = forma.reduce((s, p) => s + p[1], 0) / n;
  const fora = forma.map((_, i): P2 => {
    const a = forma[(i + n - 1) % n], b = forma[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
  const em = (i: number, [rec, f]: [number, number]): P2 & { f?: number } => [forma[i % n][0] - fora[i % n][0] * rec, forma[i % n][1] - fora[i % n][1] * rec];
  // Normal de cada nível: média das faixas de cima e de baixo, para a borda sair redonda.
  const inclina = niveis.map((_, k): P2 => {
    let a = 0, b = 0;
    for (const j of [k - 1, k]) if (j >= 0 && j < niveis.length - 1) { const df = niveis[j + 1][1] - niveis[j][1], dr = niveis[j + 1][0] - niveis[j][0], l = Math.hypot(df, dr) || 1; a += df / l; b += dr / l; }
    const l = Math.hypot(a, b) || 1;
    return [a / l, b / l];
  });
  const vert = (i: number, k: number): Vert => {
    const q = em(i, niveis[k]), o = fora[i % n], [a, b] = inclina[k];
    return { p: lugar(q[0], q[1], niveis[k][1]), n: dir(o[0] * a, o[1] * a, b) };
  };
  for (let k = 0; k < niveis.length - 1; k++) for (let i = 0; i < n; i++) quad(d, c, vert(i, k), vert(i + 1, k), vert(i, k + 1), vert(i + 1, k + 1));
  const topo = niveis.length - 1, f = niveis[topo][1], tampa = (u: number, v: number): Vert => ({ p: lugar(u, v, f), n: dir(0, 0, 1), uv: figura ? [(u + PAINEL.u) / (2 * PAINEL.u), (PAINEL.v - v) / PAINEL.h] : undefined });
  for (let i = 0; i < n; i++) { const a = em(i, niveis[topo]), b = em(i + 1, niveis[topo]); tri(d, c, tampa(cu, cv), tampa(a[0], a[1]), tampa(b[0], b[1])); }
}
const redondo = (tras: number, frente: number, r: number): [number, number][] =>
  [[r, tras], [r * 0.3, tras + r * 0.3], [0, tras + r], [0, frente - r], [r * 0.3, frente - r * 0.3], [r, frente]];

const PAINEL = { u: 0.43, v: -0.25, h: 2.45 };
const curva = (p: P2[], t: number): P2 => {
  // Catmull-Rom pelos pontos medidos na foto.
  const x = Math.min(0.9999, Math.max(0, t)) * (p.length - 1), i = Math.floor(x), k = x - i, g = (j: number) => p[Math.max(0, Math.min(p.length - 1, j))];
  const c = (e: 0 | 1) => { const a = g(i - 1)[e], b = g(i)[e], f = g(i + 1)[e], h = g(i + 2)[e]; return b + 0.5 * k * (f - a + k * (2 * a - 5 * b + 4 * f - h + k * (3 * (b - f) + h - a))); };
  return [c(0), c(1)];
};
const FORA: P2[] = [[0.485, -0.06], [0.475, 0.1], [0.44, 0.28], [0.385, 0.45], [0.33, 0.58], [0.26, 0.655], [0.14, 0.675], [0.006, 0.678]];
const DENTRO: P2[] = [[0.17, -0.06], [0.215, 0.03], [0.225, 0.14], [0.2, 0.27], [0.165, 0.38], [0.13, 0.45], [0.075, 0.475], [0.006, 0.478]];

/** Metade da garra: perfil arredondado entre a curva de fora e a de dentro. */
function garra(d: Dados, lado: 1 | -1) {
  const N = 36, perfil: [number, number, number, number][] = [], r = 0.045, fx = 0.135;
  for (let q = 0; q < 4; q++) for (let i = 0; i <= 5; i++) {
    const a = ((q + i / 5) * Math.PI) / 2, s = Math.cos(a), f = Math.sin(a);
    perfil.push([q === 0 || q === 3 ? 1 : -1, (q < 2 ? fx - r : r - fx) + f * r, s, f]);
  }
  const v = (i: number, k: number): Vert => {
    const [l, f, s, nf] = perfil[k % perfil.length], a = curva(FORA, i / N), b = curva(DENTRO, i / N), w = Math.hypot(a[0] - b[0], a[1] - b[1]), e: P2 = [(a[0] - b[0]) / w, (a[1] - b[1]) / w];
    const m = (l * (w / 2 - r) + s * r) + w / 2;
    return { p: lugar(lado * (b[0] + e[0] * m), b[1] + e[1] * m, f), n: dir(lado * e[0] * s, e[1] * s, nf) };
  };
  for (let i = 0; i < N; i++) for (let k = 0; k < perfil.length; k++) quad(d, LARANJA, v(i, k), v(i + 1, k), v(i, k + 1), v(i + 1, k + 1));
  const a = curva(FORA, 1), b = curva(DENTRO, 1), n = dir(-lado, 0, 0), meio: Vert = { p: lugar(lado * a[0], (a[1] + b[1]) / 2, 0), n };
  for (let k = 0; k < perfil.length; k++) tri(d, ESCURO, meio, { ...v(N, k), n }, { ...v(N, k + 1), n });
}

/** Peça torneada entre dois pontos: perfil de [posição 0 a 1, raio, cor]. */
function torno(d: Dados, a: V3, b: V3, perfil: [number, number, V3][]) {
  const e = unir([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), r = unir(Math.abs(e[1]) > 0.9 ? [e[1], -e[0], 0] : [-e[2], 0, e[0]]);
  const s: V3 = [e[1] * r[2] - e[2] * r[1], e[2] * r[0] - e[0] * r[2], e[0] * r[1] - e[1] * r[0]], N = 24, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (let k = 0; k < perfil.length - 1; k++) {
    const [t0, r0, c] = perfil[k], [t1, r1] = perfil[k + 1], inc = (r0 - r1) / ((t1 - t0) * L || 1e-6), l = Math.hypot(1, inc);
    const v = (i: number, t: number, raio: number): Vert => {
      const x = (i / N) * 2 * Math.PI, o = [0, 1, 2].map((j) => r[j] * Math.cos(x) + s[j] * Math.sin(x));
      return { p: [0, 1, 2].map((j) => a[j] + e[j] * t * L + o[j] * raio) as V3, n: [0, 1, 2].map((j) => (o[j] + e[j] * inc) / l) as V3 };
    };
    for (let i = 0; i < N; i++) quad(d, c, v(i, t0, r0), v(i + 1, t0, r0), v(i, t1, r1), v(i + 1, t1, r1));
  }
}
/** Cabo flexível: curva de Bézier. */
function cabo(d: Dados, p: [V3, V3, V3, V3], raio: number, c: V3) {
  const N = 48, M = 14, em = (t: number) => [0, 1, 2].map((j) => (1 - t) ** 3 * p[0][j] + 3 * (1 - t) ** 2 * t * p[1][j] + 3 * (1 - t) * t * t * p[2][j] + t ** 3 * p[3][j]) as V3;
  const v = (i: number, k: number): Vert => {
    const q = em(i / N), a = em(Math.max(0, i / N - 0.01)), b = em(Math.min(1, i / N + 0.01)), e = unir([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const r = unir([e[1], -e[0], 0.001]), s: V3 = [e[1] * r[2] - e[2] * r[1], e[2] * r[0] - e[0] * r[2], e[0] * r[1] - e[1] * r[0]], x = (k / M) * 2 * Math.PI;
    const n = [0, 1, 2].map((j) => r[j] * Math.cos(x) + s[j] * Math.sin(x)) as V3;
    return { p: [0, 1, 2].map((j) => q[j] + n[j] * raio) as V3, n };
  };
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) quad(d, c, v(i, k), v(i + 1, k), v(i, k + 1), v(i + 1, k + 1));
}

function aparelho(d: Dados) {
  garra(d, 1); garra(d, -1);
  // Gatilho que abre a garra, no lado esquerdo.
  bloco(d, LARANJA, contorno([[-0.5, 0.02, 0.05], [-0.42, -0.1, 0.02], [-0.42, -0.95, 0.02], [-0.56, -0.9, 0.05], [-0.77, -0.66, 0.06], [-0.76, -0.56, 0.05]]), redondo(-0.1, 0.09, 0.035));
  bloco(d, ESCURO, retangulo(0.53, -0.42, 0.06, 0.2, 0.02), redondo(-0.06, 0.06, 0.02));
  bloco(d, AZUL, contorno([[-0.495, 0, 0.05], [0.495, 0, 0.05], [0.53, -0.55, 0.4], [0.53, -2.2, 0.5], [0.475, -2.82, 0.16], [-0.475, -2.82, 0.16], [-0.53, -2.2, 0.5], [-0.53, -0.55, 0.4]]), redondo(-0.17, 0.17, 0.06));
  bloco(d, CINZA, retangulo(0, PAINEL.v - PAINEL.h / 2, 0.9, PAINEL.h + 0.04, 0.07), redondo(0.1, 0.184, 0.012));
  bloco(d, ESCURO, retangulo(0, PAINEL.v - PAINEL.h / 2, 2 * PAINEL.u, PAINEL.h, 0.055), [[0, 0.17], [0, 0.186], [0.006, 0.192]], true);
  const tecla = (f: P2[]) => bloco(d, TECLA, f, [[0, 0.18], [0, 0.206], [0.014, 0.216]], true);
  for (const [u, v, l, h, r] of TECLAS) tecla(retangulo(u, PAINEL.v - v, l, h, r));
}
/** Centro, largura, altura e canto de cada tecla (altura contada do topo do painel). */
const TECLAS: [number, number, number, number, number][] = [
  ...[-0.285, -0.095, 0.095, 0.285].map((u): [number, number, number, number, number] => [u, 1.31, 0.13, 0.095, 0.035]),
  [-0.26, 1.54, 0.19, 0.115, 0.035], [-0.26, 1.81, 0.2, 0.17, 0.05],
  [0.16, 1.51, 0.19, 0.1, 0.09], [0.16, 1.93, 0.19, 0.1, 0.09], [-0.03, 1.72, 0.1, 0.2, 0.09], [0.35, 1.72, 0.1, 0.2, 0.09], [0.16, 1.72, 0.115, 0.115, 0.035],
];

/** Lugar da tecla F1 a F4 (0 a 3) no desenho da frente, em % da largura e da altura. */
export function lugarDaTeclaF(i: number) {
  const [u, v, l, h] = TECLAS[i], larg = 2 * PAINEL.u;
  return { x: ((u - l / 2 + PAINEL.u) / larg) * 100, y: ((v - h / 2) / PAINEL.h) * 100, l: (l / larg) * 100, h: (h / PAINEL.h) * 100 };
}

const ISOLADO: number = 0.27;
/** Corrente: o fio atravessa a garra. */
export function montarCorrente(): Dados {
  const d = new Dados(), v = COR_FIO.vermelho;
  aparelho(d);
  torno(d, [-9, 0, 0], [8, 0, 0], [[0, 0, v], [0, ISOLADO, v], [0.19, ISOLADO, v], [0.191, 0.15, COBRE], [0.84, 0.15, COBRE], [0.841, ISOLADO, v], [1, ISOLADO, v], [1, 0, v]]);
  return d;
}

/** Pontas de prova: dos plugues embaixo do aparelho até os dois lugares medidos. */
function pontas(d: Dados, vermelha: V3, preta: V3) {
  for (const [u, c, ponta, lado] of [[-0.12, COR_FIO.vermelho, vermelha, 1], [0.27, COR_FIO.preto, preta, -1]] as [number, V3, V3, number][]) {
    const e = unir([-0.02 - 0.06 * lado, -1, 0.3]), em = (t: number): V3 => [ponta[0] + e[0] * t, ponta[1] + e[1] * t, ponta[2] + e[2] * t], fim = em(3.3);
    torno(d, ponta, fim, [[0, 0.01, METAL], [0.05, 0.05, METAL], [0.2, 0.05, METAL], [0.2, 0.12, c], [0.27, 0.15, c], [0.3, 0.17, c], [0.3, 0.3, c], [0.335, 0.3, c], [0.335, 0.17, c], [0.55, 0.19, c], [0.9, 0.15, c], [0.97, 0.09, c], [1, 0.06, c]]);
    const boca = lugar(u, -2.8, 0), plugue: V3 = [boca[0], boca[1] - 0.75, boca[2]];
    torno(d, boca, plugue, [[0, 0.2, c], [0.6, 0.2, c], [0.75, 0.13, c], [1, 0.075, c]]);
    cabo(d, [plugue, [plugue[0] - 0.3, plugue[1] - 1, plugue[2]], [fim[0] - (lado > 0 ? 0.4 : 1.3), fim[1] - 4, fim[2] + 1.2], em(3.28)], 0.075, c);
  }
}

/** Tensão: a garra fica livre e as duas pontas de prova encostam nos dois fios. */
export function montarTensao(continua: boolean): Dados {
  const d = new Dados(), f = (t: number) => (t + 9) / 10.4;
  aparelho(d);
  for (const [z, c, x] of [[0.75, COR_FIO.vermelho, -3.6], [-0.75, continua ? COR_FIO.preto : COR_FIO.azul, -0.35]] as [number, V3, number][]) {
    torno(d, [-9, -0.1, z], [1.4, -0.1, z], [[0, 0, c], [0, 0.2, c], [f(x - 0.55), 0.2, c], [f(x - 0.549), 0.11, COBRE], [f(x + 0.55), 0.11, COBRE], [f(x + 0.551), 0.2, c], [1, 0.2, c], [1, 0, c]]);
  }
  pontas(d, [-3.6, -0.2, 0.77], [-0.35, -0.2, -0.73]);
  return d;
}

export type Peca = 'resistor' | 'capacitor' | 'diodo' | 'fio';
/** Resistência, capacitor, diodo e continuidade: as pontas encostam nos dois terminais da peça. */
export function montarPeca(peca: Peca): Dados {
  const d = new Dados(), y = -0.62, a: V3 = [-4.3, y, 0], b: V3 = [0.3, y, 0], t = 0.055;
  aparelho(d);
  const bege: V3 = [0.82, 0.66, 0.42], faixas: V3[] = [[0.75, 0.1, 0.08], [0.08, 0.08, 0.1], [0.85, 0.35, 0.05]], branco: V3 = [0.85, 0.87, 0.9], preto: V3 = [0.1, 0.1, 0.12];
  const ponta: [number, number, V3][] = [[0, 0, METAL], [0, t, METAL]], fim: [number, number, V3][] = [[1, t, METAL], [1, 0, METAL]];
  if (peca === 'fio') torno(d, a, b, [[0, 0, COBRE], [0, 0.11, COBRE], [0.25, 0.11, COBRE], [0.25, 0.24, COR_FIO.vermelho], [0.75, 0.24, COR_FIO.vermelho], [0.75, 0.11, COBRE], [1, 0.11, COBRE], [1, 0, COBRE]]);
  if (peca === 'resistor') torno(d, a, b, [...ponta, [0.27, t, bege], [0.275, 0.3, bege], [0.31, 0.38, bege], [0.36, 0.38, bege], [0.4, 0.31, faixas[0]], [0.435, 0.31, bege], [0.47, 0.31, faixas[1]], [0.505, 0.31, bege], [0.54, 0.31, faixas[2]], [0.575, 0.31, bege], [0.64, 0.38, bege], [0.69, 0.38, bege], [0.725, 0.3, bege], [0.73, t, METAL], ...fim]);
  if (peca === 'diodo') torno(d, a, b, [...ponta, [0.33, t, preto], [0.335, 0.3, preto], [0.35, 0.34, preto], [0.56, 0.34, branco], [0.61, 0.34, preto], [0.655, 0.34, preto], [0.67, 0.3, preto], [0.675, t, METAL], ...fim]);
  if (peca === 'capacitor') torno(d, a, b, [...ponta, [0.27, t, preto], [0.271, 0.42, preto], [0.3, 0.46, branco], [0.44, 0.46, COR_FIO.azul], [0.5, 0.46, branco], [0.7, 0.46, branco], [0.725, 0.42, METAL], [0.73, t, METAL], ...fim]);
  pontas(d, [-3.7, y - 0.08, 0.02], [-0.25, y - 0.08, 0.02]);
  return d;
}

export interface VisorDesenhado { texto: string; unidade: string; nome: string; manual: boolean; /** Fundo da faixa e quanto dela está em uso (0 a 1). */ escala: number | null; parte: number }
const S = 744;
/** Painel inteiro: marca, visor com o valor de agora e as teclas. */
export function pintarFrente(cv: HTMLCanvasElement, { texto, unidade, nome, manual, escala, parte }: VisorDesenhado) {
  cv.width = 640; cv.height = Math.round(PAINEL.h * S);
  const x = cv.getContext('2d')!, letra = getComputedStyle(document.body).fontFamily, U = (u: number) => (u + PAINEL.u) * S, V = (v: number) => v * S;
  const caixa = (cor: string, u: number, v: number, l: number, h: number, r: number) => { x.fillStyle = cor; x.beginPath(); x.roundRect(U(u - l / 2), V(v - h / 2), l * S, h * S, r * S); x.fill(); };
  const t = (s: string, u: number, v: number, tam: number, cor: string, peso = 600, max?: number) => { x.font = `${peso} ${tam * S}px ${letra}`; x.fillStyle = cor; x.fillText(s, U(u), V(v), max && max * S); };
  x.fillStyle = '#0B0C0E'; x.fillRect(0, 0, cv.width, cv.height);
  x.textBaseline = 'middle';
  // Marca
  x.textAlign = 'left';
  t('JF', -0.37, 0.115, 0.13, '#FF7A1A', 800);
  const larg = x.measureText('JF').width / S;
  t('Refrigera', -0.37 + larg + 0.025, 0.12, 0.105, '#E9EEF5', 700);
  // Visor
  x.fillStyle = '#04070C'; x.fillRect(U(-0.345), V(0.2), 0.69 * S, 0.95 * S);
  x.textAlign = 'center';
  const ac = /AC/.test(nome), dc = /DC/.test(nome), sig = ac ? '~' : dc ? '⎓' : '';
  const chip = (s: string, u: number, l: number, cor = '#fff') => { caixa('#3E86C8', u, 0.235, l, 0.058, 0.01); t(s, u, 0.238, 0.044, cor, 600, l - 0.02); };
  chip(ac ? `${unidade},AC` : dc ? `${unidade},DC` : unidade, -0.255, 0.16, '#5CF2FF'); chip(manual ? 'Manu' : 'Auto', -0.1, 0.13); chip(escala ? `${escala} ${unidade}` : '', 0.065, 0.18); chip('', 0.25, 0.17);
  x.strokeStyle = '#fff'; x.lineWidth = 0.007 * S;
  x.strokeRect(U(0.262), V(0.222), 0.06 * S, 0.027 * S); x.fillStyle = '#fff'; x.fillRect(U(0.268), V(0.228), 0.044 * S, 0.016 * S);
  x.beginPath(); x.moveTo(U(0.2), V(0.224)); x.lineTo(U(0.226), V(0.246)); x.lineTo(U(0.213), V(0.257)); x.lineTo(U(0.213), V(0.213)); x.lineTo(U(0.226), V(0.224)); x.lineTo(U(0.2), V(0.246)); x.lineWidth = 0.005 * S; x.stroke();
  x.strokeStyle = '#EAF4FF'; x.lineWidth = 0.008 * S; x.beginPath(); x.roundRect(U(-0.335), V(0.28), 0.67 * S, 0.645 * S, 0.03 * S); x.stroke();
  x.textAlign = 'right';
  let g = 0.25;
  do { x.font = `600 ${g * S}px ${letra}`; g -= 0.008; } while (x.measureText(texto).width > 0.6 * S && g > 0.08);
  x.fillStyle = '#FFE23A'; x.fillText(texto, U(0.305), V(0.5));
  t(unidade, 0.29, 0.67, 0.09, '#FFE23A', 600);
  if (sig === '~') t('~', 0.15, 0.67, 0.12, '#EAF4FF', 700);
  if (sig === '⎓') { x.fillStyle = '#EAF4FF'; x.fillRect(U(0.08), V(0.65), 0.075 * S, 0.012 * S); for (let i = 0; i < 3; i++) x.fillRect(U(0.08 + i * 0.0275), V(0.675), 0.02 * S, 0.012 * S); }
  x.fillStyle = '#EAF4FF'; x.fillRect(U(-0.28), V(0.79), 0.56 * S, 0.008 * S);
  for (let i = 0; i <= 40; i++) x.fillRect(U(-0.28 + i * 0.014) - 1, V(0.79), 2.5, (i % 10 ? 0.022 : 0.04) * S);
  if (parte) { x.fillStyle = '#FFE23A'; x.fillRect(U(-0.28), V(0.79), 0.56 * S * parte, 0.018 * S); }
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(U(-0.28 + 0.56 * parte), V(0.785)); x.lineTo(U(-0.292 + 0.56 * parte), V(0.765)); x.lineTo(U(-0.268 + 0.56 * parte), V(0.765)); x.fill();
  x.textAlign = 'center';
  if (escala) for (let i = 0; i <= 4; i++) t(String(Math.round((escala * i) / 4 * 10) / 10), -0.28 + i * 0.14, 0.86, 0.04, '#EAF4FF');
  // Teclas de função do visor
  x.fillStyle = '#4C93D6'; x.fillRect(U(-0.345), V(0.945), 0.69 * S, 0.205 * S);
  [-0.1, 0, 0.1].forEach((u, i) => caixa(i ? '#9CCBEE' : '#4FE3D0', u, 0.965, 0.085, 0.016, 0.008));
  x.textAlign = 'center';
  ['A≅', 'V≅', 'Ω⊳|', 'NCV'].forEach((s, i) => { const u = -0.2575 + i * 0.1717; caixa('#D5EBFA', u, 1.065, 0.163, 0.145, 0.012); t(s, u, 1.07, 0.062, '#0D1A28', 700); });
  // Teclas
  const luz = (u: number, v: number, l: number, h: number, r: number, cor = '#565B63') => {
    caixa('#020203', u, v, l + 0.03, h + 0.03, r + 0.01); caixa(cor, u, v, l, h, r);
  };
  for (const [u, v, l, h, r] of TECLAS) luz(u, v, l, h, r);
  ['F1', 'F2', 'F3', 'F4'].forEach((s, i) => t(s, -0.285 + i * 0.19, 1.315, 0.066, '#F3F6FA', 600));
  t('BLE', -0.26, 1.435, 0.05, '#C9D0D8', 600); t('Tab ⇌', -0.26, 1.545, 0.056, '#F3F6FA', 600);
  caixa('#A9B8C6', -0.26, 1.81, 0.15, 0.125, 0.03);
  x.strokeStyle = '#1C2733'; x.lineWidth = 0.009 * S; x.beginPath(); x.arc(U(-0.26), V(1.815), 0.03 * S, -0.9, Math.PI + 0.9); x.moveTo(U(-0.26), V(1.77)); x.lineTo(U(-0.26), V(1.81)); x.stroke();
  t('DMM/OSC', -0.26, 1.955, 0.052, '#C9D0D8', 600);
  const seta = (u: number, v: number, a: number) => { x.save(); x.translate(U(u), V(v)); x.rotate(a); x.fillStyle = '#F3F6FA'; x.beginPath(); x.moveTo(0, -0.026 * S); x.lineTo(0.026 * S, 0.02 * S); x.lineTo(-0.026 * S, 0.02 * S); x.fill(); x.restore(); };
  seta(0.16, 1.51, 0); seta(0.16, 1.93, Math.PI); seta(-0.03, 1.72, -Math.PI / 2); seta(0.35, 1.72, Math.PI / 2);
  t('A', 0.16, 1.725, 0.075, '#F3F6FA', 600);
  t('V Ω', -0.1, 2.13, 0.065, '#F3F6FA', 700); t('COM', 0.28, 2.13, 0.065, '#F3F6FA', 700);
  t('CAT III 1000V', 0.09, 2.25, 0.046, '#C9D0D8', 600); t('CAT IV 600V', 0.09, 2.32, 0.046, '#C9D0D8', 600);
}
