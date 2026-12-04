/** Geometria dos mostradores de ponteiro (só desenho; nada de regra de diagnóstico). */
import type { Faixa } from '../core/perfis';

/** Centro e raio do arco no viewBox 0 0 120 64 do mostrador. */
export const CENTRO = { x: 60, y: 56 };
export const RAIO = 44;

const arredondarPara5 = (v: number) => Math.ceil(v / 5) * 5;

/**
 * Escala [mín, máx] do mostrador: começa em 0 (ou abaixo, se a faixa for negativa)
 * e vai além do fim da faixa o mesmo tanto que a largura da faixa, com pelo menos 50 % de folga.
 */
export function escalaMostrador(faixa: Faixa | null, valor: number | null): [number, number] {
  if (faixa) {
    const min = Math.min(0, Math.floor(faixa[0] / 5) * 5);
    const largura = faixa[1] - faixa[0];
    const max = arredondarPara5(Math.max(faixa[1] + largura, faixa[1] * 1.5, faixa[1] + 1));
    return [min, max];
  }
  const v = valor ?? 10;
  return [Math.min(0, Math.floor(v / 5) * 5), arredondarPara5(Math.max(Math.abs(v) * 2, 10))];
}

/** Fração 0 a 1 do valor dentro da escala, presa nas pontas (ponteiro encosta no fim). */
export function fracao(valor: number, escala: [number, number]): number {
  const [a, b] = escala;
  if (b <= a) return 0;
  return Math.min(1, Math.max(0, (valor - a) / (b - a)));
}

/** Ponto no arco (semicírculo de 180° a 0°) para a fração f, no raio r. */
export function pontoArco(f: number, r = RAIO): { x: number; y: number } {
  const ang = Math.PI * (1 - f);
  return { x: CENTRO.x + r * Math.cos(ang), y: CENTRO.y - r * Math.sin(ang) };
}

/** Caminho SVG do arco entre as frações f0 e f1. */
export function caminhoArco(f0: number, f1: number, r = RAIO): string {
  const p0 = pontoArco(f0, r), p1 = pontoArco(f1, r);
  const n = (x: number) => x.toFixed(2);
  return `M${n(p0.x)} ${n(p0.y)} A${r} ${r} 0 0 1 ${n(p1.x)} ${n(p1.y)}`;
}
