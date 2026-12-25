/**
 * BCCT · etapa R, Fase 2 · contratos 0.3: os casos de borda A1 a A7 da R-B (RSV-0083 a RSV-0086).
 *
 * Cada caso corrigido tem ao lado o vizinho que precisa continuar como estava.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { PASTA_ORACULOS, PASTA_RESULTADOS } from '../../../tools/bcct/bancada/contratos';
import { limitesDaMetrica, mesmaEscala } from '../../../tools/bcct/bancada/medidas';
import { cenarioReal, experimental, limpar, regras, unicas, validacao, type Doc } from './ajudantes';

afterAll(limpar);

const semIntervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };
const congelar = (d: Doc) => { d.situacao = 'congelado'; };
const PENDENCIA = [{ nome: 'x', grandeza: 'teste', unidade: 'K', faixa: '1 a 2', motivo: 'teste' }];

describe('A1 · fonte substituída no segundo nível', () => {
  /** Resultado com escore calibrado → C6 da calibração → oráculo → fonte que deixou de ser vigente. */
  const calibrado = (situacao: string) => {
    const c = cenarioReal((d) => { experimental(d); congelar(d); });
    const cal = structuredClone(c.resultado);
    validacao(cal);
    Object.assign(cal, { id: 'calibracao', situacao: 'congelado', metrica: 'brier', familia_da_metrica: 'brier', transformacao: 'nenhuma', tipo_de_metrica: 'calibracao', natureza_do_escore: 'probabilidade-em-avaliacao', numerador: null, valor: 0.12, intervalo: semIntervalo });
    const evidencia = c.gravar(`${PASTA_RESULTADOS}/calibracao-v1.yaml`, cal);
    const validar = () => c.validar((d) => { validacao(d); Object.assign(d, { situacao, natureza_do_escore: 'probabilidade-calibrada', evidencia_de_calibracao: evidencia }); });
    const substituirFonte = () => {
      const fonte = `bcct/fontes/${c.oraculo.fontes[0].ref}.yaml`;
      c.gravar(fonte, readFileSync(join(c.raiz, fonte), 'utf8').replace(/^situacao: .*$/m, 'situacao: substituida'));
    };
    return { validar, substituirFonte };
  };
  it('não desfaz o resultado superado', () => {
    const r = calibrado('superado');
    expect(r.validar()).toEqual([]);
    r.substituirFonte();
    expect(r.validar()).toEqual([]);
  });
  it('continua recusando o que ainda vale', () => {
    const r = calibrado('proposto');
    expect(r.validar()).toEqual([]);
    r.substituirFonte();
    expect(r.validar().sort()).toEqual(['calibracao-sem-evidencia', 'oraculo-sem-vinculo']);
  });
});

describe('A2 · nome do arquivo real', () => {
  it.each(['-v1.yaml', '--v1.yaml', '.-v1.yaml'])('%s não identifica o documento', (nome) => {
    const c = cenarioReal(congelar);
    expect(unicas(c.raiz, c.oraculo, `${PASTA_ORACULOS}/${nome}`)).toEqual(['versao-fora-do-nome']);
  });
});

describe('A3 · superado é o congelado que foi substituído', () => {
  it('não tem domínio pendente nem fonte pendente', () => {
    const c = cenarioReal(congelar);
    expect(c.validar((d) => { Object.assign(d, { situacao: 'superado', dominio_avaliado: null, dominio_pendencias: PENDENCIA }); })).toEqual(['dominio-pendente']);
    expect(regras('oraculo', (d) => { d.situacao = 'superado'; d.fontes[0].local = 'a confirmar'; })).toEqual(['fonte-a-confirmar']);
    expect(regras('tabela-de-sentidos', (d) => { d.situacao = 'superado'; Object.assign(d.linhas[0].evidencia_contraria, { busca: 'nao-procurada', fontes: [] }); })).toContain('evidencia-contraria-nao-procurada');
  });
  it('proposto continua podendo ter pendência', () => {
    const c = cenarioReal(congelar);
    expect(c.validar((d) => { Object.assign(d, { dominio_avaliado: null, dominio_pendencias: PENDENCIA }); })).toEqual([]);
  });
});

describe('A4 e A5 · o limite vem da família e da transformação declaradas', () => {
  const medir = (metrica: string, familia: string, transformacao: string, valor: number) => regras('resultado', (d) => {
    const calibracao = ['brier', 'brier-multiclasse', 'ece', 'log-loss'].includes(familia);
    Object.assign(d, {
      metrica, familia_da_metrica: familia, transformacao, numerador: null, valor, intervalo: semIntervalo,
      ...(calibracao ? { tipo_de_metrica: 'calibracao', natureza_do_escore: 'probabilidade-em-avaliacao' } : { tipo_de_metrica: 'continua', grz: 'GRZ-0001', unidade: 'kPa' }),
    });
  });
  it.each([
    ['brier-reducao-por-falha', 'brier', 'diferenca', -0.2], ['rmse-reducao-relativa', 'rmse', 'reducao-relativa', -0.3],
    ['brier-multiclasse', 'brier-multiclasse', 'nenhuma', 1.8], ['rmse-razao', 'rmse', 'razao', 3], ['log-rmse', 'rmse', 'logaritmo', -2],
    ['raiz-do-erro-quadratico-medio', 'rmse', 'nenhuma', 2], ['vies', 'outra', 'nenhuma', -4],
  ])('%s (%s, %s) aceita %d', (m, f, t, v) => { expect(medir(m, f, t, v)).toEqual([]); });
  it.each([
    ['rmse-razao', 'rmse', 'razao', -5], ['brier-multiclasse', 'brier-multiclasse', 'nenhuma', -0.4], ['brier-multiclasse', 'brier-multiclasse', 'nenhuma', 2.1],
    ['rmse-diferenca-ar-evaporacao', 'rmse', 'nenhuma', -5], ['brier-skill-score', 'brier', 'reducao-relativa', 1.2], ['delta-brier', 'brier', 'diferenca', -1.5],
    ['raiz-do-erro-quadratico-medio', 'rmse', 'nenhuma', -2],
  ])('%s (%s, %s) recusa %d', (m, f, t, v) => { expect(medir(m, f, t, v)).toEqual(['metrica-fora-do-limite']); });
  it('a família não contradiz o nome', () => {
    expect(medir('rmse-pressao', 'outra', 'nenhuma', -5)).toEqual(['metrica-incoerente']);
    expect(medir('rmse-pressao', 'mae', 'nenhuma', 5)).toEqual(['metrica-incoerente']);
    expect(medir('brier-multiclasse', 'brier', 'nenhuma', 0.4)).toEqual(['metrica-incoerente']);
  });
  it('família de calibração exige o tipo, qualquer que seja o nome', () => {
    expect(regras('resultado', (d) => { Object.assign(d, { metrica: 'erro-quadratico-de-probabilidade', familia_da_metrica: 'brier' }); })).toEqual(['metrica-de-calibracao']);
  });
  it('sem a declaração, o esquema recusa', () => {
    for (const campo of ['familia_da_metrica', 'transformacao']) expect(regras('resultado', (d) => { delete d[campo]; }), campo).toEqual(['esquema']);
  });
  it('os limites em si', () => {
    expect(limitesDaMetrica('brier', 'nenhuma')).toEqual({ min: 0, max: 1 });
    expect(limitesDaMetrica('brier-multiclasse', 'diferenca')).toEqual({ min: -2, max: 2 });
    expect(limitesDaMetrica('rmse', 'razao')).toEqual({ min: 0, max: Infinity });
    expect(limitesDaMetrica('rmse', 'reducao-relativa')).toEqual({ min: -Infinity, max: 1 });
    expect(limitesDaMetrica('outra', 'nenhuma')).toEqual({ min: -Infinity, max: Infinity });
  });
});

describe('A6 · a mesma escala escrita de dois jeitos', () => {
  it('arredondamento não separa unidades iguais, e fator diferente separa', () => {
    for (const [a, b] of [['g/cm3', 'kg/L'], ['kJ/(kg*K)', 'J/(g*K)'], ['K', '°C']]) expect(mesmaEscala(a, b), `${a} ${b}`).toBe(true);
    for (const [a, b] of [['g/cm3', 'kg/m3'], ['Pa', 'kPa'], ['m3/h', 'm3/s']]) expect(mesmaEscala(a, b), `${a} ${b}`).toBe(false);
  });
});

describe('A7 · leitura de temperatura sem GRZ', () => {
  const entrada = (grandeza: string, unidade: string, leitura: string) => regras('incerteza-de-entrada', (d) => { Object.assign(d.entradas[3], { grandeza, unidade, unidade_da_leitura: leitura }); });
  it('°C vale para a leitura de um valor de temperatura', () => {
    expect(entrada('temperatura de bulbo úmido', 'K', '°C')).toEqual([]);
  });
  it('e continua fora da incerteza, da diferença de temperatura e de outras grandezas', () => {
    expect(entrada('temperatura de bulbo úmido', '°C', '°C')).toContain('unidade-da-incerteza');
    for (const g of ['diferença de temperatura do ar', 'queda de temperatura', 'aumento de temperatura', 'superaquecimento', 'corrente']) expect(entrada(g, 'K', '°C'), g).toEqual(['unidade-da-incerteza']);
    expect(entrada('temperatura de bulbo úmido', 'K', 'C')).toContain('unidade-da-incerteza');
  });
});
