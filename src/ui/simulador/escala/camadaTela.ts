import type { Camada } from '../canvas/RefrigerationCanvas';

/** Camada retangular fora da tela, em pixels do aparelho. */
export function criarCamadaTela(w: number, h: number, opaca: boolean): Camada {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { ctx: c.getContext('2d', { alpha: !opaca }) as CanvasRenderingContext2D, imagem: c };
}
