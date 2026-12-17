/**
 * BCCT · etapa K · unidades e checagem dimensional (tools/bcct/unidades.ts e dimensoes.ts).
 *
 * Verificação matemática no sentido mais estreito: as duas leituras (unidade e expressão) dão a dimensão certa
 * e recusam o que não fecha. Consistência dimensional não prova validade física: a forma integrada de
 * Clausius-Clapeyron é homogênea e, mesmo assim, erra dezenas de por cento fora do seu domínio.
 */
import { describe, it, expect } from 'vitest';
import { ADIMENSIONAL, dimensaoDeObjeto, iguais, lerUnidade, paraSI, paraSIExato, textoDimensao } from '../../tools/bcct/unidades';
import { conferirExpressao } from '../../tools/bcct/dimensoes';

const D = {
  P: dimensaoDeObjeto({ massa: 1, comprimento: -1, tempo: -2 }),
  T: dimensaoDeObjeto({ temperatura_termodinamica: 1 }),
  h: dimensaoDeObjeto({ comprimento: 2, tempo: -2 }),
  v: dimensaoDeObjeto({ comprimento: 3, massa: -1 }),
  R: dimensaoDeObjeto({ comprimento: 2, tempo: -2, temperatura_termodinamica: -1 }),
};
const VARIAVEIS = new Map([
  ['P', D.P],
  ['P1', D.P],
  ['P2', D.P],
  ['T', D.T],
  ['T1', D.T],
  ['T2', D.T],
  ['h_lv', D.h],
  ['v_v', D.v],
  ['v_l', D.v],
  ['R_esp', D.R],
]);
const codigos = (expr: string) => conferirExpressao(expr, VARIAVEIS).map((p) => p.codigo);

describe('BCCT · unidades', () => {
  it('lê unidades compostas, prefixos e expoentes colados', () => {
    expect(iguais(lerUnidade('J/(kg*K)').dim, D.R)).toBe(true);
    expect(iguais(lerUnidade('m3/kg').dim, D.v)).toBe(true);
    expect(iguais(lerUnidade('kg m^-3').dim, lerUnidade('kg/m3').dim)).toBe(true);
    expect(lerUnidade('kPa').fator).toBe(1000);
    expect(lerUnidade('bar').fator).toBe(1e5);
    expect(lerUnidade('g/cm3').fator).toBeCloseTo(1000, 12);
    expect(lerUnidade('cm3/g').fator).toBeCloseTo(1e-3, 15);
    expect(iguais(lerUnidade('Pa/K').dim, dimensaoDeObjeto({ massa: 1, comprimento: -1, tempo: -2, temperatura_termodinamica: -1 }))).toBe(true);
  });

  it('°C é afim: converte valor de temperatura com o deslocamento de 273,15 K', () => {
    const c = lerUnidade('°C');
    expect(paraSI(0.01, c)).toBeCloseTo(273.16, 12);
    expect(paraSI(-273.15, c)).toBeCloseTo(0, 12);
    expect(iguais(c.dim, D.T)).toBe(true);
  });

  it('conversão decimal exata: 0,01 °C é exatamente o ponto triplo, sem o erro da soma em ponto flutuante', () => {
    expect(0.01 + 273.15).not.toBe(273.16);
    expect(paraSIExato('0.01', lerUnidade('°C'))).toBe(273.16);
    expect(paraSIExato('101.325', lerUnidade('kPa'))).toBe(101325);
    expect(paraSIExato('-1.5e-3', lerUnidade('MPa'))).toBe(-1500);
    expect(() => paraSIExato('1,5', lerUnidade('Pa'))).toThrow();
  });

  it('recusa unidade afim composta, prefixo duplo, símbolo desconhecido e unidade vazia', () => {
    expect(() => lerUnidade('°C/s')).toThrow();
    expect(() => lerUnidade('kkPa')).toThrow();
    expect(() => lerUnidade('psi')).toThrow();
    expect(() => lerUnidade('')).toThrow();
  });

  it('o texto da dimensão é legível', () => {
    expect(textoDimensao(D.R)).toBe('L^2 T^-2 Θ^-1');
    expect(textoDimensao(ADIMENSIONAL)).toBe('1');
  });
});

describe('BCCT · checagem dimensional das expressões', () => {
  it('as quatro formas da equação de Clapeyron e de Clausius-Clapeyron são homogêneas', () => {
    expect(codigos('dP/dT = h_lv / (T * (v_v - v_l))')).toEqual([]);
    expect(codigos('h_lv = T * dP/dT * (v_v - v_l)')).toEqual([]);
    expect(codigos('(1/P) * dP/dT = h_lv / (R_esp * T^2)')).toEqual([]);
    expect(codigos('ln(P2/P1) = -(h_lv/R_esp) * (1/T2 - 1/T1)')).toEqual([]);
  });

  it('acusa equação dimensionalmente inconsistente (falta o T no denominador)', () => {
    expect(codigos('dP/dT = h_lv / (v_v - v_l)')).toEqual(['dimensao-inconsistente']);
  });

  it('acusa soma de grandezas incompatíveis', () => {
    expect(codigos('h_lv = T + P')).toEqual(['soma-incompativel']);
  });

  it('acusa logaritmo de grandeza com dimensão', () => {
    expect(codigos('ln(P2) = h_lv/(R_esp*T)')).toEqual(['argumento-dimensional']);
  });

  it('acusa variável não declarada e expoente não numérico', () => {
    expect(codigos('P = rho * R_esp * T')).toEqual(['variavel-nao-declarada']);
    expect(codigos('P = P1^T')).toEqual(['expoente-dimensional']);
  });

  it('não avalia código: texto que não é expressão da gramática é recusado, não executado', () => {
    // Se algo fosse executado, process.exit encerraria o teste; aqui o nome só é lido como variável não declarada.
    expect(codigos('P = process.exit(1)')).toEqual(['variavel-nao-declarada']);
    expect(codigos('P = constructor["constructor"]("return 1")()')).toEqual(['expressao-invalida']);
    expect(codigos('P = P1 = P2')).toEqual(['expressao-invalida']);
  });

  it('expoente fracionário e raiz quadrada dividem a dimensão', () => {
    expect(codigos('sqrt(h_lv) = (h_lv)^(1/2)')).toEqual([]);
  });
});
