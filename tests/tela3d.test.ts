import { describe, expect, it } from 'vitest';
import { CAMERA_DE_FRENTE, CAMERA_PADRAO, corDoRealce, limitarCamera, matrizDaCamera, projetar } from '../src/ui/alicate/tela3d';

describe('câmera da tela 3D', () => {
  it('o gráfico inteiro cabe na tela, em pé e deitada, de lado e de frente', () => {
    for (const cam of [CAMERA_PADRAO, CAMERA_DE_FRENTE]) for (const [W, H] of [[330, 330], [340, 560], [700, 260]]) {
      const m = matrizDaCamera(cam, W / H);
      for (const x of [-4.8, 4.8]) for (const y of [0, 4.8]) for (const z of [-1.6, 0.9]) {
        const p = projetar(m, [x, y, z], W, H);
        expect(p.x, `${W}x${H}`).toBeGreaterThan(0); expect(p.x).toBeLessThan(W);
        expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(H);
      }
    }
  });
  it('de frente: o mais novo à direita e o maior valor em cima', () => {
    const m = matrizDaCamera(CAMERA_DE_FRENTE, 1);
    expect(projetar(m, [4, 1, 0.9], 300, 300).x).toBeGreaterThan(projetar(m, [-4, 1, 0.9], 300, 300).x);
    expect(projetar(m, [0, 4, 0.9], 300, 300).y).toBeLessThan(projetar(m, [0, 1, 0.9], 300, 300).y);
  });
  it('o giro tem limite e o pico fica vermelho', () => {
    expect(limitarCamera({ az: 200, el: -30, dist: 1 })).toEqual({ az: 62, el: 1.5, dist: 8 });
    expect(corDoRealce(0)).toEqual([1, 0.86, 0.02]);
    expect(corDoRealce(1)).toEqual([1, 0.13, 0.3]);
  });
});
