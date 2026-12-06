import { describe, it, expect } from 'vitest';
import {
  calcularPessoas, calcularIluminacao, calcularMotor, calcularEmpilhadeiras, calcularAntiSuor, rendimentoTipico,
} from '../src/core/cargaTermica/internas';

const codigos = (r: { avisos: { codigo: string }[] }) => r.avisos.map((a) => a.codigo);

describe('Q_4: cargas internas', () => {
  it('pessoas em câmara: 272 − 6·t, com 1,25 para entrada frequente', () => {
    expect(calcularPessoas({ modelo: 'camara', n: 2, h: 4 }, -20).kJ_dia).toBeCloseTo(2 * 392 * 4 * 3.6, 6);
    expect(calcularPessoas({ modelo: 'camara', n: 2, h: 4, entradaFrequente: true }, -20).kJ_dia).toBeCloseTo(2 * 392 * 1.25 * 4 * 3.6, 6);
  });

  it('pessoas em adega guardam a parte latente', () => {
    const r = calcularPessoas({ modelo: 'adega', n: 10, h: 3, atividade: 'leve' }, 15);
    expect(r.kJ_dia).toBeCloseTo(10 * 117 * 3 * 3.6, 6);
    expect(r.latente_kJ_dia).toBeCloseTo(10 * 45 * 3 * 3.6, 6);
  });

  it('iluminação com reator ferromagnético e aviso de faixa', () => {
    const r = calcularIluminacao({ tipo: 'tradicional', W_m2: 12, area_m2: 50, h: 8, reator: true });
    expect(r.kJ_dia).toBeCloseTo(12 * 50 * 1.23 * 8 * 3.6, 6);
    expect(codigos(calcularIluminacao({ tipo: 'led', W_m2: 12, area_m2: 50, h: 8 }))).toContain('ilum_faixa');
  });

  it('motores: casos A, B e C', () => {
    const P = 746;
    expect(calcularMotor({ caso: 'A', nome: 'a', P_eixo_W: P, eta: 0.8, h: 10 }).kJ_dia).toBeCloseTo((P / 0.8) * 10 * 3.6, 6);
    expect(calcularMotor({ caso: 'B', nome: 'b', P_eixo_W: P, h: 10 }).kJ_dia).toBeCloseTo(P * 10 * 3.6, 6);
    expect(calcularMotor({ caso: 'C', nome: 'c', P_eixo_W: P, eta: 0.8, h: 10 }).kJ_dia).toBeCloseTo((P * 0.2 / 0.8) * 10 * 3.6, 6);
    expect(codigos(calcularMotor({ caso: 'A', nome: 'x', P_eixo_W: P, eta: 1.2, h: 10 }))).toContain('motor_eta');
  });

  it('rendimento sugerido reproduz a tabela em W/HP', () => {
    expect(746 / rendimentoTipico(0.25 * 746).eta).toBeCloseTo(1246, 6);
    expect(746 / rendimentoTipico(2 * 746).eta).toBeCloseTo(1084, 6);
    expect(746 / rendimentoTipico(10 * 746).eta).toBeCloseTo(865, 6);
    expect(calcularMotor({ caso: 'A', nome: 'v', P_eixo_W: 746, h: 1 }).kJ_dia).toBeCloseTo(1084 * 3.6, 6);
  });

  it('empilhadeiras e anti-suor', () => {
    expect(calcularEmpilhadeiras({ n: 1, P_kW: 4, h: 2 }).kJ_dia).toBe(4 * 2 * 3600);
    expect(codigos(calcularEmpilhadeiras({ n: 1, P_kW: 8, h: 2 }))).toContain('empil_faixa');
    expect(calcularAntiSuor({ nPortas: 2, W_porta: 200, congelado: true }).kJ_dia).toBeCloseTo(2 * 200 * 24 * 3.6, 6);
    expect(codigos(calcularAntiSuor({ nPortas: 1, W_porta: 200, congelado: false }))).toContain('antisuor_faixa');
  });
});
