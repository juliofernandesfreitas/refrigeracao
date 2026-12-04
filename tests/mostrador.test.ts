import { describe, expect, it } from 'vitest';
import { caminhoArco, escalaMostrador, fracao, pontoArco } from '../src/ui/mostrador';

describe('mostrador de ponteiro', () => {
  it('a escala contém a faixa inteira, começa em 0 e termina em múltiplo de 5', () => {
    expect(escalaMostrador([5, 12], 7.6)).toEqual([0, 20]);
    expect(escalaMostrador([3, 8], 6.8)).toEqual([0, 15]);
    expect(escalaMostrador([0, 3], 1)).toEqual([0, 10]);
  });

  it('faixa negativa abre a escala abaixo de zero', () => {
    const [a, b] = escalaMostrador([-2, 3], 0);
    expect(a).toBe(-5);
    expect(b).toBeGreaterThanOrEqual(3);
  });

  it('sem faixa, usa o valor para montar a escala', () => {
    expect(escalaMostrador(null, 7)).toEqual([0, 15]);
    expect(escalaMostrador(null, null)).toEqual([0, 20]);
  });

  it('a fração fica presa entre 0 e 1', () => {
    expect(fracao(10, [0, 20])).toBe(0.5);
    expect(fracao(-4, [0, 20])).toBe(0);
    expect(fracao(99, [0, 20])).toBe(1);
    expect(fracao(5, [5, 5])).toBe(0);
  });

  it('o arco vai da esquerda (0) ao topo (0,5) e à direita (1)', () => {
    expect(pontoArco(0).x).toBeCloseTo(16);
    expect(pontoArco(0).y).toBeCloseTo(56);
    const topo = pontoArco(0.5);
    expect(topo.x).toBeCloseTo(60);
    expect(topo.y).toBeCloseTo(12);
    expect(pontoArco(1).x).toBeCloseTo(104);
    expect(caminhoArco(0, 1)).toBe('M16.00 56.00 A44 44 0 0 1 104.00 56.00');
  });
});
