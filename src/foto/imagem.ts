/**
 * Processamento simples de imagem, sem bibliotecas (roda no celular, sem internet).
 * Trabalha com imagens em tons de cinza: { largura, altura, px } com valores 0..255.
 */

export interface Cinza {
  largura: number;
  altura: number;
  px: Uint8ClampedArray;
}

export interface Ponto { x: number; y: number }

/** RGBA (ImageData) → cinza. Guarda também a saturação, útil para separar o visor dos botões azuis. */
export function paraCinza(largura: number, altura: number, rgba: Uint8ClampedArray | Uint8Array): { cinza: Cinza; saturacao: Uint8ClampedArray } {
  const n = largura * altura;
  const px = new Uint8ClampedArray(n);
  const sat = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    px[i] = (r * 299 + g * 587 + b * 114) / 1000;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    sat[i] = max === 0 ? 0 : ((max - min) * 255) / max;
  }
  return { cinza: { largura, altura, px }, saturacao: sat };
}

/** Limiar de Otsu (separa claro de escuro) sobre uma lista de valores 0..255. */
export function otsu(valores: ArrayLike<number>): number {
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < valores.length; i++) hist[valores[i] | 0]++;
  const total = valores.length;
  let soma = 0;
  for (let i = 0; i < 256; i++) soma += i * hist[i];
  let somaB = 0, pesoB = 0, melhor = 0, limiar = 127;
  for (let t = 0; t < 256; t++) {
    pesoB += hist[t];
    if (pesoB === 0) continue;
    const pesoF = total - pesoB;
    if (pesoF === 0) break;
    somaB += t * hist[t];
    const mB = somaB / pesoB, mF = (soma - somaB) / pesoF;
    const entre = pesoB * pesoF * (mB - mF) * (mB - mF);
    if (entre > melhor) { melhor = entre; limiar = t; }
  }
  return limiar;
}

/** Interpolação bilinear de um ponto (x, y) na imagem. */
export function amostra(img: Cinza, x: number, y: number): number {
  const { largura: w, altura: h, px } = img;
  if (x < 0 || y < 0 || x > w - 1 || y > h - 1) return 0;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1);
  const fx = x - x0, fy = y - y0;
  const a = px[y0 * w + x0], b = px[y0 * w + x1], c = px[y1 * w + x0], d = px[y1 * w + x1];
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}

/**
 * Homografia que leva o retângulo [0,L]×[0,A] para o quadrilátero (sup. esq., sup. dir., inf. dir., inf. esq.).
 * Devolve a função de mapeamento (destino → origem).
 */
export function homografia(q: [Ponto, Ponto, Ponto, Ponto], L: number, A: number): (u: number, v: number) => Ponto {
  // Mapeia o quadrado unitário no quadrilátero (Heckbert).
  const [p0, p1, p2, p3] = q;
  const sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y;
  let a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number;
  if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) {
    a = p1.x - p0.x; b = p2.x - p1.x; c = p0.x; d = p1.y - p0.y; e = p2.y - p1.y; f = p0.y; g = 0; h = 0;
  } else {
    const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y;
    const det = dx1 * dy2 - dx2 * dy1;
    g = (sx * dy2 - dx2 * sy) / det;
    h = (dx1 * sy - sx * dy1) / det;
    a = p1.x - p0.x + g * p1.x; b = p3.x - p0.x + h * p3.x; c = p0.x;
    d = p1.y - p0.y + g * p1.y; e = p3.y - p0.y + h * p3.y; f = p0.y;
  }
  return (u, v) => {
    const s = u / L, t = v / A;
    const den = g * s + h * t + 1;
    return { x: (a * s + b * t + c) / den, y: (d * s + e * t + f) / den };
  };
}

/** Recorta e endireita o quadrilátero para um retângulo L×A. */
export function endireitar(img: Cinza, q: [Ponto, Ponto, Ponto, Ponto], L: number, A: number): Cinza {
  const m = homografia(q, L, A);
  const px = new Uint8ClampedArray(L * A);
  for (let v = 0; v < A; v++) {
    for (let u = 0; u < L; u++) {
      const p = m(u + 0.5, v + 0.5);
      px[v * L + u] = amostra(img, p.x, p.y);
    }
  }
  return { largura: L, altura: A, px };
}

/** Recorta um retângulo (em pixels) de uma imagem. */
export function recortar(img: Cinza, x0: number, y0: number, w: number, h: number): Cinza {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0));
  w = Math.min(img.largura - x0, Math.round(w)); h = Math.min(img.altura - y0, Math.round(h));
  const px = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = img.px[(y0 + y) * img.largura + x0 + x];
  return { largura: w, altura: h, px };
}

export interface Componente {
  area: number;
  x0: number; y0: number; x1: number; y1: number;
  /** Extremos usados para achar os cantos do quadrilátero. */
  cantos: [Ponto, Ponto, Ponto, Ponto];
}

/** Componentes conexos (4-vizinhança) dos pixels marcados. */
export function componentes(mascara: Uint8Array, w: number, h: number, areaMinima: number): Componente[] {
  const rotulo = new Int32Array(w * h);
  const fila = new Int32Array(w * h);
  const lista: Componente[] = [];
  let atual = 0;
  for (let i = 0; i < w * h; i++) {
    if (!mascara[i] || rotulo[i]) continue;
    atual++;
    let ini = 0, fim = 0;
    fila[fim++] = i; rotulo[i] = atual;
    let area = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    let mSoma = -Infinity, mmSoma = Infinity, mDif = -Infinity, mmDif = Infinity;
    let pSE: Ponto = { x: 0, y: 0 }, pID: Ponto = { x: 0, y: 0 }, pSD: Ponto = { x: 0, y: 0 }, pIE: Ponto = { x: 0, y: 0 };
    while (ini < fim) {
      const k = fila[ini++];
      const x = k % w, y = (k - x) / w;
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const s = x + y, d = x - y;
      if (s < mmSoma) { mmSoma = s; pSE = { x, y }; }
      if (s > mSoma) { mSoma = s; pID = { x, y }; }
      if (d > mDif) { mDif = d; pSD = { x, y }; }
      if (d < mmDif) { mmDif = d; pIE = { x, y }; }
      const viz = [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1];
      for (const v of viz) if (v >= 0 && mascara[v] && !rotulo[v]) { rotulo[v] = atual; fila[fim++] = v; }
    }
    if (area >= areaMinima) lista.push({ area, x0, y0, x1, y1, cantos: [pSE, pSD, pID, pIE] });
  }
  return lista;
}
