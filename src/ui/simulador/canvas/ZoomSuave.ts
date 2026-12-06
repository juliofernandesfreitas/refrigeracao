/**
 * Zoom suave do simulador: só contas (sem Canvas e sem DOM), para poder testar.
 *
 * A vista é uma janela quadrada sobre o desenho normalizado (0..1): escala ≥ 1 e o centro (cx, cy).
 * A janela visível começa em (cx − 0,5/escala, cy − 0,5/escala) e tem lado 1/escala.
 *
 * - vistaParaCaixa(): enquadra uma peça (com folga), deixando livre a faixa de baixo que o cartão de
 *   inspeção ocupa (insetInferior), para o cartão não cobrir a peça ampliada.
 * - aproximarVista(): anda um pouco por quadro em direção à vista alvo (amortecimento exponencial das
 *   bordas da janela), sem alocar memória.
 * - zoomNoPonto() e arrastarVista(): pinça e arrasto (o arrasto só vale com escala > 1).
 * - alvoNoPonto(): qual peça foi tocada (a menor caixa que contém o ponto).
 */
import type { Ponto, Retangulo } from './desenho';

export interface Vista {
  escala: number;
  cx: number;
  cy: number;
}

/** Aproximação máxima (o compressor inteiro ainda cabe com folga). */
export const ESCALA_MAX = 6;
/** Abaixo disto conta como 100% (sem zoom). */
export const EPS_ESCALA = 0.002;
/** Constante de tempo da aproximação suave (s): ~0,45 s até chegar. */
export const TAU_ZOOM = 0.12;

export const vistaInicial = (): Vista => ({ escala: 1, cx: 0.5, cy: 0.5 });

export const comZoom = (v: Vista): boolean => v.escala > 1 + EPS_ESCALA;

export function copiarVista(de: Vista, para: Vista): Vista {
  para.escala = de.escala; para.cx = de.cx; para.cy = de.cy;
  return para;
}

/**
 * Mantém a escala entre 1 e o máximo e a janela dentro do desenho. Com insetInferior (fração da tela
 * coberta embaixo), a janela pode descer um pouco além da borda para a peça de baixo ficar acima do cartão.
 * Altera e devolve a própria vista.
 */
export function limitarVista(v: Vista, escalaMax = ESCALA_MAX, insetInferior = 0): Vista {
  const s = Math.min(escalaMax, Math.max(1, Number.isFinite(v.escala) ? v.escala : 1));
  const meia = 0.5 / s;
  v.escala = s;
  v.cx = Math.min(1 - meia, Math.max(meia, Number.isFinite(v.cx) ? v.cx : 0.5));
  const yMax = s > 1 + EPS_ESCALA ? 1 - meia + insetInferior / s : 1 - meia;
  v.cy = Math.min(yMax, Math.max(meia, Number.isFinite(v.cy) ? v.cy : 0.5));
  return v;
}

/** Canto de cima à esquerda da janela visível. */
export function origemX(v: Vista): number { return v.cx - 0.5 / v.escala; }
export function origemY(v: Vista): number { return v.cy - 0.5 / v.escala; }

export interface OpcoesEnquadrar {
  /** Folga em volta da peça (fração do desenho). */
  readonly margem?: number;
  readonly escalaMax?: number;
  /** Fração da altura da tela coberta embaixo (cartão compacto). */
  readonly insetInferior?: number;
}

/** Vista que enquadra a caixa, centrada na parte da tela que fica acima do cartão. */
export function vistaParaCaixa(c: Retangulo, op: OpcoesEnquadrar = {}): Vista {
  const m = op.margem ?? 0.03, max = op.escalaMax ?? ESCALA_MAX, inset = Math.min(0.6, Math.max(0, op.insetInferior ?? 0));
  const s = Math.max(1, Math.min(max, 1 / (c.w + 2 * m), (1 - inset) / (c.h + 2 * m)));
  const v: Vista = { escala: s, cx: c.x + c.w / 2, cy: c.y + c.h / 2 + inset / (2 * s) };
  return limitarVista(v, max, inset);
}

/** Ponto do desenho sob a posição (fx, fy) da tela, em frações do lado do quadro (0..1). */
export function telaParaNormal(v: Vista, fx: number, fy: number): Ponto {
  return { x: origemX(v) + fx / v.escala, y: origemY(v) + fy / v.escala };
}

/** Pinça: muda a escala pelo fator mantendo parado o ponto sob (fx, fy). Altera e devolve a vista. */
export function zoomNoPonto(v: Vista, fator: number, fx: number, fy: number, escalaMax = ESCALA_MAX, insetInferior = 0): Vista {
  const px = origemX(v) + fx / v.escala, py = origemY(v) + fy / v.escala;
  const s = Math.min(escalaMax, Math.max(1, v.escala * (Number.isFinite(fator) && fator > 0 ? fator : 1)));
  v.escala = s;
  v.cx = px - fx / s + 0.5 / s;
  v.cy = py - fy / s + 0.5 / s;
  return limitarVista(v, escalaMax, insetInferior);
}

/** Arrasto de (dfx, dfy) frações da tela: o desenho acompanha o dedo. Sem zoom, não faz nada. */
export function arrastarVista(v: Vista, dfx: number, dfy: number, escalaMax = ESCALA_MAX, insetInferior = 0): Vista {
  if (!comZoom(v)) return v;
  v.cx -= dfx / v.escala;
  v.cy -= dfy / v.escala;
  return limitarVista(v, escalaMax, insetInferior);
}

/** Diferença entre duas vistas em fração do desenho (bordas da janela). */
export function distanciaVista(a: Vista, b: Vista): number {
  const la = 1 / a.escala, lb = 1 / b.escala;
  return Math.max(Math.abs(origemX(a) - origemX(b)), Math.abs(origemY(a) - origemY(b)), Math.abs(la - lb));
}

/**
 * Um passo de dt segundos da vista atual em direção à alvo: as bordas da janela se aproximam de forma
 * exponencial (o zoom "desliza" e freia no fim). Altera a atual; devolve true enquanto ainda anda.
 * Não aloca memória.
 */
export function aproximarVista(atual: Vista, alvo: Vista, dtS: number, tau = TAU_ZOOM): boolean {
  if (distanciaVista(atual, alvo) < 1e-4) {
    copiarVista(alvo, atual);
    return false;
  }
  const dt = Number.isFinite(dtS) ? Math.max(0, dtS) : 0;
  const k = 1 - Math.exp(-dt / tau);
  const la = 1 / atual.escala, lb = 1 / alvo.escala;
  const xa = origemX(atual), ya = origemY(atual);
  const lado = la + (lb - la) * k;
  const x0 = xa + (origemX(alvo) - xa) * k, y0 = ya + (origemY(alvo) - ya) * k;
  atual.escala = 1 / lado;
  atual.cx = x0 + lado / 2;
  atual.cy = y0 + lado / 2;
  return true;
}

export interface AlvoToque {
  readonly id: string;
  readonly caixa: Retangulo;
}

/** Peça tocada: a menor caixa que contém o ponto (com uma folga para o dedo). null fora de tudo. */
export function alvoNoPonto(alvos: readonly AlvoToque[], p: Ponto, folga = 0.006): string | null {
  let melhor: string | null = null, area = Infinity;
  for (const a of alvos) {
    const c = a.caixa;
    if (p.x < c.x - folga || p.x > c.x + c.w + folga || p.y < c.y - folga || p.y > c.y + c.h + folga) continue;
    const ar = c.w * c.h;
    if (ar < area) { area = ar; melhor = a.id; }
  }
  return melhor;
}

/** Caixa que junta todas as caixas de um id (linhas têm mais de uma). null se o id não existe. */
export function caixaDoAlvo(alvos: readonly AlvoToque[], id: string): Retangulo | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const a of alvos) {
    if (a.id !== id) continue;
    x0 = Math.min(x0, a.caixa.x); y0 = Math.min(y0, a.caixa.y);
    x1 = Math.max(x1, a.caixa.x + a.caixa.w); y1 = Math.max(y1, a.caixa.y + a.caixa.h);
  }
  return x0 === Infinity ? null : Object.freeze({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
}

/** Percentual mostrado no botão de zoom (100%, 250%...). */
export function rotuloEscala(v: Vista): string {
  return `${Math.round(v.escala * 100)}%`;
}
