/** Câmera da tela em escala: enquadra o mundo em milímetros numa tela de qualquer proporção. Só números. */
import type { Ponto, Retangulo } from '../canvas/desenho';
import { MUNDO } from './arranjoEscala';

export interface VistaMm {
  /** Ponto do mundo no centro da tela (mm). */
  cx: number;
  cy: number;
  /** 1 = circuito inteiro. */
  zoom: number;
}

export const ZOOM_MAX = 9;
/** Constante de tempo da aproximação (s): chega em cerca de meio segundo. */
const TAU = 0.13;

export const vistaInteira = (): VistaMm => ({ cx: MUNDO.largura / 2, cy: MUNDO.altura / 2, zoom: 1 });

export function copiarVistaMm(de: VistaMm, para: VistaMm): void {
  para.cx = de.cx; para.cy = de.cy; para.zoom = de.zoom;
}

/** Pixels por milímetro com o circuito inteiro na tela. */
export function escalaBase(w: number, h: number): number {
  return Math.min(w / MUNDO.largura, h / MUNDO.altura);
}

function limitarEixo(c: number, visivel: number, total: number): number {
  return visivel >= total ? total / 2 : Math.min(total - visivel / 2, Math.max(visivel / 2, c));
}

/** Mantém o zoom na faixa e a câmera sobre o desenho. `coberto`: fração da largura coberta à direita pela ficha. */
export function limitarVistaMm(v: VistaMm, w: number, h: number, coberto = 0): void {
  v.zoom = Math.min(ZOOM_MAX, Math.max(1, v.zoom));
  const e = escalaBase(w, h) * v.zoom;
  v.cx = limitarEixo(v.cx, w / e, MUNDO.largura + (v.zoom > 1.001 ? (2 * coberto * w) / e : 0));
  v.cy = limitarEixo(v.cy, h / e, MUNDO.altura);
}

/** Aproxima sobre a caixa e a deixa no meio da parte livre da tela. */
export function vistaDaCaixa(c: Retangulo, w: number, h: number, coberto = 0): VistaMm {
  const livre = w * (1 - coberto), base = escalaBase(w, h);
  const zoom = Math.min(ZOOM_MAX, Math.max(1.35, Math.min((livre * 0.82) / c.w, (h * 0.78) / c.h, base * 6) / base));
  const v = { cx: c.x + c.w / 2 + (w * coberto) / 2 / (base * zoom), cy: c.y + c.h / 2, zoom };
  limitarVistaMm(v, w, h, coberto);
  return v;
}

/** Anda até o alvo; devolve false quando chegou. O zoom anda em proporção, para parecer uniforme. */
export function aproximarVistaMm(v: VistaMm, alvo: VistaMm, dt: number): boolean {
  if (v.zoom === alvo.zoom && v.cx === alvo.cx && v.cy === alvo.cy) return false;
  const k = 1 - Math.exp(-dt / TAU);
  v.zoom *= (alvo.zoom / v.zoom) ** k;
  v.cx += (alvo.cx - v.cx) * k;
  v.cy += (alvo.cy - v.cy) * k;
  if (Math.abs(v.zoom / alvo.zoom - 1) < 0.0008 && Math.hypot(v.cx - alvo.cx, v.cy - alvo.cy) * v.zoom < 0.7) copiarVistaMm(alvo, v);
  return true;
}

export function telaParaMundo(v: VistaMm, w: number, h: number, x: number, y: number): Ponto {
  const e = escalaBase(w, h) * v.zoom;
  return { x: v.cx + (x - w / 2) / e, y: v.cy + (y - h / 2) / e };
}

/** Pinça: muda o zoom mantendo parado o ponto (x, y) da tela. */
export function pincarVistaMm(v: VistaMm, fator: number, x: number, y: number, w: number, h: number, coberto = 0): void {
  const antes = telaParaMundo(v, w, h, x, y);
  v.zoom = Math.min(ZOOM_MAX, Math.max(1, v.zoom * fator));
  const depois = telaParaMundo(v, w, h, x, y);
  v.cx += antes.x - depois.x;
  v.cy += antes.y - depois.y;
  limitarVistaMm(v, w, h, coberto);
}

/**
 * Ponto do dedo (pixels da janela) na tela deitada. Com o celular em pé, a tela cheia é desenhada girada 90°
 * no sentido horário: o x da tela é o y da janela, e o y conta da direita para a esquerda.
 */
export function dedoNaTela(clienteX: number, clienteY: number, janelaW: number, girada: boolean): Ponto {
  return girada ? { x: clienteY, y: janelaW - clienteX } : { x: clienteX, y: clienteY };
}
