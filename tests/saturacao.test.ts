import { describe, it, expect } from 'vitest';
import ref from './fixtures/tabela_pdf_barg.json';
import { pressaoSaturacao, temperaturaSaturacao, type Lado } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR, pressaoAtmosferica } from '../src/core/unidades';

describe('tabelas de saturação contra o material de referência', () => {
  for (const [col, valores] of Object.entries(ref.colunas)) {
    const [id, lado] = col.split(':') as [string, Lado];
    it(`${id} (${lado}) bate com a tabela em bar(g) dentro de 0,35 K`, () => {
      ref.temperaturas.forEach((t, i) => {
        const barg = (valores as (number | null)[])[i];
        if (barg === null) return;
        const tCalc = temperaturaSaturacao(id, barg * 100 + P_ATM_NIVEL_MAR, lado);
        expect(tCalc, `${id} ${lado} a ${t} °C`).not.toBeNull();
        expect(Math.abs(tCalc! - t), `${id} ${lado} a ${t} °C`).toBeLessThan(0.35);
      });
    });
  }

  it('ida e volta pressão ↔ temperatura', () => {
    for (const t of [-35.5, -10.2, 0, 7.3, 45.8]) {
      const p = pressaoSaturacao('R410A', t, 'orvalho')!;
      expect(temperaturaSaturacao('R410A', p, 'orvalho')!).toBeCloseTo(t, 2);
    }
  });

  it('CO₂ não tem saturação acima do ponto crítico', () => {
    expect(temperaturaSaturacao('R744', 9000, 'bolha')).toBeNull();
  });
});

describe('correção de altitude', () => {
  it('atmosfera padrão nas cidades do material', () => {
    expect(pressaoAtmosferica(0)).toBeCloseTo(101.33, 1);
    expect(pressaoAtmosferica(760)).toBeCloseTo(92.52, 1);
    expect(pressaoAtmosferica(850)).toBeCloseTo(91.52, 1);
    expect(pressaoAtmosferica(1172)).toBeCloseTo(88.02, 1);
  });

  it('erro de saturação em BH sem correção (R-134a +0,91 K, R-600a +1,72 K a 0 °C)', () => {
    for (const [id, erro] of [['R134a', 0.91], ['R600a', 1.72], ['R410A', 0.38]] as const) {
      const pAbs = pressaoSaturacao(id, 0, 'bolha')!;
      const leituraKPa = pAbs - pressaoAtmosferica(850);
      const tErrada = temperaturaSaturacao(id, leituraKPa + P_ATM_NIVEL_MAR, 'bolha')!;
      expect(tErrada).toBeCloseTo(erro, 1);
    }
  });
});
