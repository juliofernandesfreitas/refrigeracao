import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AMOSTRAS, CANAIS, amostrar, mecanismoAlternativo, valorEm } from '../src/mecanismos';
import { ILUSTRATIVO } from '../src/modelo-tecnico';

const R = 0.03, L = 0.1;
const m = mecanismoAlternativo({ manivela: R, biela: L });
const curso = (fase: number) => R * (1 - Math.cos(2 * Math.PI * fase));
const pistao = (fase: number) => curso(fase) + L - Math.sqrt(L * L - R * R * Math.sin(2 * Math.PI * fase) ** 2);

describe('tabela de movimentos', () => {
  it('guarda um quadro por amostra do ciclo, com os canais na ordem do contrato', () => {
    expect(CANAIS).toEqual(['tx', 'ty', 'ex', 'ey', 'angulo', 'mistura', 'opacidade', 'reserva']);
    const t = amostrar('x', ILUSTRATIVO, (fase) => ({ tx: fase }));
    expect(t.amostras).toHaveLength(AMOSTRAS * CANAIS.length);
    expect(t.amostras.slice(0, 8)).toEqual([0, 0, 0, 0, 0, 0, 1, 0]);
    expect(t.amostras[8 * 32]).toBeCloseTo(0.25, 9);
  });

  it('interpola entre as amostras e fecha o ciclo na primeira', () => {
    const t = amostrar('x', ILUSTRATIVO, (fase) => ({ ty: fase < 0.5 ? 0 : 1 }));
    expect(valorEm(t, 'ty', 0.25)).toBe(0);
    expect(valorEm(t, 'ty', (AMOSTRAS - 0.5) / AMOSTRAS)).toBeCloseTo(0.5, 9);
    expect(valorEm(t, 'ty', 1.75)).toBe(1);
  });

  it('o ângulo vai pelo caminho mais curto, sem dar meia-volta ao fechar o ciclo', () => {
    const t = amostrar('x', ILUSTRATIVO, (fase) => ({ angulo: 2 * Math.PI * fase }));
    const meio = valorEm(t, 'angulo', (AMOSTRAS - 0.5) / AMOSTRAS);
    expect(Math.cos(meio)).toBeCloseTo(Math.cos(-Math.PI / AMOSTRAS), 6);
    expect(Math.sin(meio)).toBeCloseTo(Math.sin(-Math.PI / AMOSTRAS), 6);
  });
});

describe('mecanismo do compressor alternativo', () => {
  it('pistão, manivela e biela obedecem à geometria declarada', () => {
    for (const fase of [0, 0.1, 0.25, 0.5, 0.8]) {
      expect(valorEm(m.manivela, 'ty', fase)).toBeCloseTo(curso(fase), 4);
      expect(valorEm(m.pistao, 'ty', fase)).toBeCloseTo(pistao(fase), 4);
      // A biela liga o pino da manivela (primeiro ponto) ao pino do pistão (segundo ponto).
      expect(valorEm(m.biela, 'ty', fase)).toBeCloseTo(curso(fase), 4);
      expect(valorEm(m.biela, 'ty', fase) + valorEm(m.biela, 'ey', fase)).toBeCloseTo(pistao(fase), 4);
    }
    expect(valorEm(m.pistao, 'ty', 0.5)).toBeCloseTo(2 * R, 9);
  });

  it('o gás acompanha o pistão e muda de cor na compressão', () => {
    for (const fase of [0, 0.3, 0.7]) {
      expect(valorEm(m.gas, 'ty', fase) + valorEm(m.gas, 'ey', fase)).toBeCloseTo(valorEm(m.pistao, 'ty', fase), 9);
    }
    expect(valorEm(m.gas, 'mistura', 0)).toBe(1);
    expect(valorEm(m.gas, 'mistura', 0.3)).toBe(0);
    expect(valorEm(m.gas, 'mistura', 0.97)).toBe(1);
  });

  it('cada válvula abre só na sua janela do giro', () => {
    expect(valorEm(m.valvulaSuccao, 'angulo', 0.27)).toBeCloseTo(0.55, 6);
    expect(valorEm(m.valvulaSuccao, 'angulo', 0.7)).toBe(0);
    expect(valorEm(m.valvulaDescarga, 'angulo', 0.9)).toBeCloseTo(-0.6, 6);
    expect(valorEm(m.valvulaDescarga, 'angulo', 0.4)).toBe(0);
  });

  it('só a parte geométrica se diz cinemática; válvulas e gás são ilustrativos', () => {
    for (const t of [m.pistao, m.manivela, m.biela]) {
      expect(t.fidelidade.nivel).toBe('cinematico');
      expect(t.fidelidade.hipoteses.length).toBeGreaterThan(0);
    }
    for (const t of [m.gas, m.valvulaSuccao, m.valvulaDescarga]) expect(t.fidelidade.nivel).toBe('ilustrativo');
  });

  it('cada movimento aponta uma peça do modelo técnico', () => {
    expect([m.pistao, m.manivela, m.biela, m.gas, m.valvulaSuccao, m.valvulaDescarga].map((t) => t.peca)).toEqual([
      'compressor.pistao', 'compressor.virabrequim', 'compressor.biela', 'compressor.cilindro',
      'compressor.valvula_succao', 'compressor.valvula_descarga',
    ]);
  });

  it('o módulo não importa ciência nem desenho', () => {
    const pasta = new URL('../src/mecanismos/', import.meta.url);
    for (const nome of readdirSync(pasta).filter((n) => n.endsWith('.ts'))) {
      const fora = [...readFileSync(new URL(nome, pasta), 'utf8').matchAll(/from '(\.\.[^']*)'/g)].map((x) => x[1]);
      expect(fora.filter((x) => x !== '../modelo-tecnico'), nome).toEqual([]);
    }
  });
});
