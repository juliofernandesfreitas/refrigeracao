import { describe, it, expect } from 'vitest';
import { densidadeLiquido, srNaValvula } from '../src/core/linhaLiquido';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

/** Leitura em kPa(g) ao nível do mar para uma temperatura de bolha. */
const kpag = (id: string, t: number) => pressaoSaturacao(id, t, 'bolha')! - P_ATM_NIVEL_MAR;

describe('densidade do líquido (CoolProp)', () => {
  it('R-134a a 40 °C ≈ 1147 kg/m³ e R-22 a 40 °C ≈ 1129 kg/m³', () => {
    expect(densidadeLiquido('R134a', 40)!).toBeCloseTo(1146.7, 0);
    expect(densidadeLiquido('R22', 40)!).toBeCloseTo(1128.5, 0);
  });
  it('não existe acima do ponto crítico (CO₂ a 35 °C)', () => {
    expect(densidadeLiquido('R744', 35)).toBeNull();
  });
});

describe('SR na entrada da válvula', () => {
  const base = { unidade: 'kPa' as const, altitude: 0 };

  it('sem desnível nem perda, o SR na válvula é o medido', () => {
    const r = srNaValvula({ ...base, fluido: 'R404A', pAlta: kpag('R404A', 40), tLiquido: 36, desnivel: 0 })!;
    expect(r.srMedido).toBeCloseTo(4, 1);
    expect(r.srValvula).toBeCloseTo(4, 1);
    expect(r.flash).toBe(false);
  });

  it('a perda de pressão é ρ·g·Δz e o SR perdido é ΔP / (dP/dT) na bolha', () => {
    const r = srNaValvula({ ...base, fluido: 'R404A', pAlta: kpag('R404A', 40), tLiquido: 36, desnivel: 10 })!;
    expect(r.perdaColuna).toBeCloseTo(r.densidade * 9.80665 * 10 / 1000, 3);
    const dPdT = pressaoSaturacao('R404A', 40.5, 'bolha')! - pressaoSaturacao('R404A', 39.5, 'bolha')!;
    expect(r.srPerdido).toBeCloseTo(r.perdaColuna / dPdT, 1);
    expect(r.srValvula).toBeCloseTo(r.srMedido - r.srPerdido, 6);
    expect(r.srPorMetro * 10).toBeCloseTo(r.srPerdido, 1);
  });

  it('avisa flash gas quando as perdas consomem todo o SR', () => {
    const r = srNaValvula({ ...base, fluido: 'R404A', pAlta: kpag('R404A', 40), tLiquido: 39, desnivel: 8, perdaExtra: 20 })!;
    expect(r.srMedido).toBeCloseTo(1, 1);
    expect(r.flash).toBe(true);
  });

  it('numa descida a coluna ganha pressão e o SR aumenta', () => {
    const r = srNaValvula({ ...base, fluido: 'R22', pAlta: kpag('R22', 45), tLiquido: 42, desnivel: -5 })!;
    expect(r.srValvula).toBeGreaterThan(r.srMedido);
  });

  it('usa a unidade do manômetro na perda extra', () => {
    const emKPa = srNaValvula({ ...base, fluido: 'R22', pAlta: kpag('R22', 45), tLiquido: 40, desnivel: 0, perdaExtra: 34.47 })!;
    const emPsi = srNaValvula({ unidade: 'psig', altitude: 0, fluido: 'R22', pAlta: kpag('R22', 45) / 6.894757, tLiquido: 40, desnivel: 0, perdaExtra: 5 })!;
    expect(emPsi.srValvula).toBeCloseTo(emKPa.srValvula, 2);
  });
});
