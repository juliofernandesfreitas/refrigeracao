import { describe, expect, it } from 'vitest';
import { CAMERAS, corDoRealce, ligacaoDe } from '../src/ui/alicate/cenas3d';
import { CAMERA_DE_FRENTE, limitarCamera, matrizDaCamera, projetar, medirRitmo, novoRitmo } from '../src/ui/alicate/motor3d';

const { camera: CAMERA_PADRAO, alvo } = CAMERAS['3d'];

describe('câmera da tela 3D', () => {
  it('o gráfico inteiro cabe na tela, em pé e deitada, de lado e de frente', () => {
    for (const cam of [CAMERA_PADRAO, CAMERA_DE_FRENTE]) for (const [W, H] of [[330, 330], [340, 560], [700, 260]]) {
      const m = matrizDaCamera(cam, W / H, alvo);
      for (const x of [-4.8, 4.8]) for (const y of [0, 4.8]) for (const z of [-1.6, 0.9]) {
        const p = projetar(m, [x, y, z], W, H);
        expect(p.x, `${W}x${H}`).toBeGreaterThan(0); expect(p.x).toBeLessThan(W);
        expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(H);
      }
    }
  });
  it('de frente: o mais novo à direita e o maior valor em cima', () => {
    const m = matrizDaCamera(CAMERA_DE_FRENTE, 1, alvo);
    expect(projetar(m, [4, 1, 0.9], 300, 300).x).toBeGreaterThan(projetar(m, [-4, 1, 0.9], 300, 300).x);
    expect(projetar(m, [0, 4, 0.9], 300, 300).y).toBeLessThan(projetar(m, [0, 1, 0.9], 300, 300).y);
  });
  it('o giro tem limite e o pico fica vermelho', () => {
    expect(limitarCamera({ az: 200, el: -30, dist: 1 })).toEqual({ az: 62, el: 1.5, dist: 8 });
    expect(corDoRealce(0)).toEqual([1, 0.86, 0.02]);
    expect(corDoRealce(1)).toEqual([1, 0.13, 0.3]);
  });
});

describe('o que o alicate desenhado está medindo', () => {
  it('fio na garra só na corrente; nas outras, as pontas de prova', () => {
    expect(['Corrente AC', 'Corrente DC', 'Tensão AC', 'Tensão DC', 'Frequência', 'Resistência', 'Continuidade', 'Diodo', 'Capacitância'].map(ligacaoDe))
      .toEqual(['corrente', 'corrente', 'alternada', 'continua', 'alternada', 'resistor', 'fio', 'diodo', 'capacitor']);
  });
});

describe('nitidez do 3D', () => {
  const rodar = (passo: number, quadros: number) => { const r = novoRitmo(); for (let i = 1; i <= quadros; i++) medirRitmo(r, 1000 + i * passo); return r.teto; };
  it('fica no máximo quando o celular acompanha', () => expect(rodar(33, 600)).toBe(3));
  it('cai quando os quadros atrasam', () => expect(rodar(90, 130)).toBe(2));
  it('pausa não conta como lentidão', () => expect(rodar(1000, 600)).toBe(3));
});
