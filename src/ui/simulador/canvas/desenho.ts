/**
 * Utilidades de desenho do simulador (Canvas 2D). Coordenadas normalizadas 0..1 do quadrado 1:1
 * (as mesmas de GEOMETRIA em src/core/simulador); L é o lado do quadrado em pixels do aparelho.
 */

/** Contexto 2D usado pelos renderizadores (o da tela e o das camadas em cache). */
export type Ctx2D = CanvasRenderingContext2D;

export interface Retangulo {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Ponto {
  readonly x: number;
  readonly y: number;
}

export const ret = (x: number, y: number, w: number, h: number): Retangulo => Object.freeze({ x, y, w, h });
export const pt = (x: number, y: number): Ponto => Object.freeze({ x, y });

/** Retângulo com centro (cx, cy) e tamanho w × h. */
export const retCentro = (cx: number, cy: number, w: number, h: number): Retangulo => ret(cx - w / 2, cy - h / 2, w, h);

export function expandir(r: Retangulo, m: number): Retangulo {
  return ret(r.x - m, r.y - m, r.w + 2 * m, r.h + 2 * m);
}

export function unir(a: Retangulo, b: Retangulo): Retangulo {
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y);
  const x1 = Math.max(a.x + a.w, b.x + b.w), y1 = Math.max(a.y + a.h, b.y + b.h);
  return ret(x0, y0, x1 - x0, y1 - y0);
}

export function contem(r: Retangulo, p: Ponto): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function sobrepoe(a: Retangulo, b: Retangulo): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Larguras dos traços, em fração do lado do quadrado. */
export const LARGURA = Object.freeze({
  parede: 0.026, // tubo de cobre (por fora)
  nucleo: 0.015, // fluido dentro do tubo
  tuboFino: 0.0055, // capilar do bulbo, equalizador
  contorno: 0.0045,
  fio: 0.0035,
});

/** Fonte dos rótulos (Atkinson Hyperlegible, a mesma do app). */
export function fonte(L: number, escala = 1, peso = 600): string {
  return `${peso} ${Math.max(8, Math.round(0.032 * L * escala))}px 'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible Next', system-ui, sans-serif`;
}

/** Caminho de retângulo arredondado em pixels (sem depender de ctx.roundRect, que falta em WebViews antigas). */
export function caminhoRetArredondado(ctx: Ctx2D, x: number, y: number, w: number, h: number, raio: number): void {
  const r = Math.max(0, Math.min(raio, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/** Retângulo normalizado → caminho arredondado em pixels. */
export function caminhoRet(ctx: Ctx2D, L: number, r: Retangulo, raio: number): void {
  caminhoRetArredondado(ctx, r.x * L, r.y * L, r.w * L, r.h * L, raio * L);
}

/** Polilinha normalizada em pares planos [x0, y0, x1, y1, ...]. */
export function caminhoPolilinha(ctx: Ctx2D, L: number, pontos: readonly number[]): void {
  ctx.beginPath();
  ctx.moveTo(pontos[0] * L, pontos[1] * L);
  for (let i = 2; i < pontos.length; i += 2) ctx.lineTo(pontos[i] * L, pontos[i + 1] * L);
}

/** Comprimento de uma polilinha plana. */
export function comprimentoPolilinha(p: readonly number[]): number {
  let c = 0;
  for (let i = 2; i < p.length; i += 2) c += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return c;
}

/** Gerador pseudoaleatório com semente (mulberry32): a geada e a sujeira saem sempre iguais. */
export function aleatorio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Texto com contorno da cor de fundo (fica legível por cima de tubos e aletas). */
export function textoComHalo(ctx: Ctx2D, texto: string, x: number, y: number, cor: string, halo: string, L: number): void {
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, 0.008 * L);
  ctx.strokeStyle = halo;
  ctx.strokeText(texto, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(texto, x, y);
}
