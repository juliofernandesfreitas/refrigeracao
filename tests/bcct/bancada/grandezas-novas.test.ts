/** BCCT · etapa R, Fase 2 · GRZ-0013 a 0015 (RSV-0080): o que tem GRZ pode ser eixo de domínio e ser congelado. */
import { afterAll, describe, expect, it } from 'vitest';
import { cenarioReal, limpar, regras, type Doc } from './ajudantes';

afterAll(limpar);

const eixo = (grandeza: string, unidade: string) => cenarioReal((d: Doc) => {
  d.situacao = 'congelado';
  d.grandezas.find((g: Doc) => g.papel === 'entrada').grz = grandeza;
  d.grandezas.find((g: Doc) => g.papel === 'entrada').unidade = unidade;
  delete d.dominio.excluidas;
  Object.assign(d.dominio.variaveis[0], { grandeza, unidade });
}).validarOraculo();

describe('RSV-0080 · diferença de temperatura, corrente e tensão', () => {
  it.each([['GRZ-0013', 'K'], ['GRZ-0014', 'A'], ['GRZ-0014', 'mA'], ['GRZ-0015', 'V'], ['GRZ-0015', 'mV']])('oráculo com eixo %s em %s pode ser congelado', (g, u) => {
    expect(eixo(g, u)).toEqual([]);
  });
  it('diferença de temperatura não aceita °C; corrente não aceita V', () => {
    expect(eixo('GRZ-0013', '°C')).toContain('unidade-invalida');
    expect(eixo('GRZ-0014', 'V')).toContain('unidade-invalida');
  });
  it('a incerteza de uma leitura de corrente usa a GRZ', () => {
    expect(regras('incerteza-de-entrada', (d) => { Object.assign(d.entradas[3], { grandeza: 'corrente', grz: 'GRZ-0014', unidade: 'A' }); if (d.entradas[3].unidade_da_leitura) d.entradas[3].unidade_da_leitura = 'A'; })).toEqual([]);
  });
});
