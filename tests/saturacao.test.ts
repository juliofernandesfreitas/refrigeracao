import { describe, it, expect } from 'vitest';
import ref from './fixtures/tabela_pdf_barg.json';
import { pressaoSaturacao, satDoCampo, temperaturaSaturacao, type Lado } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR, manometricaParaAbsoluta, pressaoAtmosferica } from '../src/core/unidades';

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

describe('satDoCampo (temperatura de saturação sob o campo de pressão)', () => {
  const sat = (txt: string, lado: Lado, id = 'R410A', un: 'psig' | 'bar' | 'kPa' | 'kgfcm2' = 'bar', alt = 0) =>
    satDoCampo(id, txt, un, alt, lado);

  it('campo vazio ou só sinal/ponto: sem resultado', () => {
    for (const t of ['', '  ', '-', '.', ',']) expect(sat(t, 'orvalho').estado).toBe('vazio');
  });

  it('texto que não é número: inválido', () => {
    for (const t of ['abc', '1,2,3', '--5']) expect(sat(t, 'orvalho').estado).toBe('invalido');
  });

  it('fluido desconhecido não quebra', () => {
    expect(sat('5', 'bolha', 'XYZ').estado).toBe('vazio');
  });

  it('igual ao cálculo usado no Diagnóstico (aceita vírgula, unidade e altitude)', () => {
    for (const [txt, un, alt] of [['4,5', 'bar', 0], ['68', 'psig', 850], ['300', 'kPa', 0]] as const) {
      const p = manometricaParaAbsoluta(Number(txt.replace(',', '.')), un, alt);
      for (const lado of ['bolha', 'orvalho'] as const) {
        const r = satDoCampo('R407C', txt, un, alt, lado);
        expect(r.estado).toBe('ok');
        expect(r.t).toBe(temperaturaSaturacao('R407C', p, lado));
      }
    }
  });

  it('mistura: orvalho > bolha na mesma pressão', () => {
    expect(sat('4', 'orvalho', 'R407C').t!).toBeGreaterThan(sat('4', 'bolha', 'R407C').t!);
  });

  it('pressão fora da tabela: abaixo e acima', () => {
    expect(sat('-0,99', 'orvalho')).toMatchObject({ estado: 'fora', fora: 'abaixo' });
    expect(sat('-5', 'orvalho')).toMatchObject({ estado: 'fora', fora: 'abaixo' });
    expect(sat('9000', 'bolha', 'R744')).toMatchObject({ estado: 'fora', fora: 'acima' });
    expect(sat('500', 'bolha')).toMatchObject({ estado: 'fora', fora: 'acima' });
  });
});
