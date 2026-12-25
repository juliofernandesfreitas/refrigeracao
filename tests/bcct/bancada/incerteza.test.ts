/**
 * BCCT · etapa R, Fase 2 · propagação de incerteza (GUM e Monte Carlo) e sorteio com semente.
 *
 * Os valores de referência são contas exatas ou exemplos publicados: JCGM 100:2008 e JCGM 101:2008, abertos em
 * 2026-12-25. É verificação do código feita por quem o escreveu; os casos que contam são os da R-B (BCCT-16 §4, linha 3).
 */
import { describe, expect, it } from 'vitest';
import { gerador } from '../../../tools/bcct/bancada/aleatorio';
import { doContrato, propagarGUM, propagarMonteCarlo, type EntradaIncerta } from '../../../tools/bcct/bancada/incerteza';
import { RAIZ } from '../amostras';
import { caminho, ler, type Doc } from './ajudantes';

const entrada = (nome: string, x: number, u: number, distribuicao = 'normal', graus = Infinity): EntradaIncerta => ({ nome, x, u, distribuicao, graus });
const M = 1_000_000;
const quatro = (distribuicao: string, u4 = 1) => [1, 1, 1, u4].map((u, i) => entrada(`x${i}`, 0, u, distribuicao));
const soma = (x: readonly number[]) => x.reduce((a, b) => a + b, 0);

describe('sorteio com semente', () => {
  it('a mesma semente repete a sequência, e outra a muda', () => {
    const dez = (s: number) => { const g = gerador(s); return Array.from({ length: 10 }, () => g.uniforme()); };
    expect(dez(7)).toEqual(dez(7));
    expect(dez(7)).not.toEqual(dez(8));
  });
  it('os estados seguem a recorrência da tabela C.2 do JCGM 101 (p. 61), refeita com inteiros exatos', () => {
    const [a, d] = [[11600n, 47003n, 23000n, 33000n], [2147483579n, 2147483543n, 2147483423n, 2147483123n]];
    const g = gerador(2026);
    let estado = g.estado().map(BigInt);
    for (let n = 0; n < 1000; n++) {
      estado = estado.map((i, j) => (a[j] * i) % d[j]);
      const w = estado.reduce((s, i, j) => s + Number(i) / Number(d[j]), 0);
      expect(g.uniforme()).toBeCloseTo(w - Math.floor(w), 12);
    }
    expect(g.estado().map(BigInt)).toEqual(estado);
  });
  it.each([0, -1, 1.5, NaN, 2147483648])('semente %s é recusada', (s) => expect(() => gerador(s)).toThrow(/semente/));
  it.each([['normal', Infinity, 1, 3], ['retangular', Infinity, 1, 1.8], ['triangular', Infinity, 1, 2.4], ['em-u', Infinity, 1, 1.5], ['t-student', 10, 10 / 8, 4]] as const)(
    '%s: média 0 e a variância e a curtose da distribuição', (distribuicao, graus, variancia, curtose) => {
      const g = gerador(11);
      let [s1, s2, s4] = [0, 0, 0];
      for (let i = 0; i < M; i++) { const z = g.padronizada(distribuicao, graus); s1 += z; s2 += z * z; s4 += z ** 4; }
      expect(Math.abs(s1 / M)).toBeLessThan(0.005);
      expect(Math.abs(s2 / M / variancia - 1)).toBeLessThan(0.01);
      expect(Math.abs(s4 / M / (s2 / M) ** 2 / curtose - 1)).toBeLessThan(0.05);
    });
});

describe('propagação do GUM, de primeira ordem', () => {
  it('soma de quatro normais: u = 2 e ±3,92 (JCGM 101, tabela 2, p. 36)', () => {
    const r = propagarGUM(soma, quatro('normal'));
    expect(r.u).toBeCloseTo(2, 12);
    expect(r.intervalo?.inferior).toBeCloseTo(-3.92, 2);
    expect(r.intervalo?.superior).toBeCloseTo(3.92, 2);
  });
  it('graus efetivos do exemplo de G.4.1 (JCGM 100, p. 74): 19,0', () => {
    const r = propagarGUM(([a, b, c]) => a * b * c, [entrada('a', 1, 0.0025, 'normal', 9), entrada('b', 1, 0.0057, 'normal', 4), entrada('c', 1, 0.0082, 'normal', 14)]);
    expect(r.graus).toBeCloseTo(19.0, 1);
    expect(r.intervalo!.superior - 1).toBeCloseTo(2.09 * r.u, 4);
  });
  it('correlação: r = 1 soma as parcelas e r = −1 as subtrai (JCGM 100, 5.2.2, nota 1, p. 21)', () => {
    const e = [entrada('a', 10, 3), entrada('b', 5, 1)];
    expect(propagarGUM(soma, e, { correlacoes: [{ a: 'a', b: 'b', r: 1 }] }).u).toBeCloseTo(4, 12);
    expect(propagarGUM(soma, e, { correlacoes: [{ a: 'a', b: 'b', r: -1 }] }).u).toBeCloseTo(2, 12);
    expect(propagarGUM(soma, e).u).toBeCloseTo(Math.sqrt(10), 12);
  });
  it('erro comum de dois termômetros some na diferença', () => {
    const r = propagarGUM(([a, b]) => a - b, [entrada('a', 300, 0.3), entrada('b', 290, 0.3)], { correlacoes: [{ a: 'a', b: 'b', r: 1 }] });
    expect(r.y).toBe(10);
    expect(r.u).toBeCloseTo(0, 12);
  });
  it('Welch–Satterthwaite: duas parcelas iguais com 5 graus dão 10, e k sai da t de Student', () => {
    const r = propagarGUM(soma, [entrada('a', 0, 1, 't-student', 5), entrada('b', 0, 1, 't-student', 5)]);
    expect(r.graus).toBeCloseTo(10, 9);
    expect(r.intervalo!.superior / r.u).toBeCloseTo(2.23, 2); // tabela G.2, 95 %, v = 10
  });
  it('graus finitos com correlação: não há fórmula, e o intervalo não é inventado', () => {
    const r = propagarGUM(soma, [entrada('a', 0, 1, 't-student', 5), entrada('b', 0, 1)], { correlacoes: [{ a: 'a', b: 'b', r: 0.5 }] });
    expect(r.u).toBeCloseTo(Math.sqrt(3), 12);
    expect([r.graus, r.intervalo]).toEqual([null, null]);
    expect(r.avisos.join()).toMatch(/graus-efetivos/);
  });
  it('no ponto em que a derivada é nula, o u = 0 vem com aviso (JCGM 101, 9.4.2.2.1, p. 43)', () => {
    const r = propagarGUM(([a, b]) => a * a + b * b, [entrada('a', 0, 0.005), entrada('b', 0, 0.005)]);
    expect(r.u).toBe(0);
    expect(r.intervalo).toBeNull();
    expect(r.avisos.join()).toMatch(/nao-linear/);
  });
});

describe('Monte Carlo', () => {
  const mc = (f: (x: readonly number[]) => number, e: EntradaIncerta[], opcoes = {}) => propagarMonteCarlo(f, e, { semente: 3, M, ...opcoes });
  it.each([
    ['tabela 2, normais', quatro('normal'), 2, 3.92, 0.02],
    ['tabela 3, retangulares: a solução exata é ±3,88', quatro('retangular'), 2, 3.88, 0.02],
    ['tabela 4, uma retangular dez vezes maior: o GUM daria ±19,9', quatro('retangular', 10), 10.1, 17.0, 0.1],
  ] as const)('JCGM 101, %s', (_, e, u, ponta, folga) => {
    const r = mc(soma, [...e]);
    expect(Math.abs(r.media)).toBeLessThan(0.05);
    expect(Math.abs(r.u - u)).toBeLessThan(0.05);
    expect(Math.abs(r.intervalo.superior - ponta)).toBeLessThan(folga);
    expect(Math.abs(r.intervalo.inferior + ponta)).toBeLessThan(folga);
  });
  // Valores em 10⁻⁶; o intervalo é o mais curto, como na norma.
  it.each([
    [0, 0, 50, 50, 0, 150], [0.01, 0, 150, 112, 0, 367], [0.05, 0, 2551, 502, 1590, 3543],
    [0, 0.9, 50, 67, 0, 185], [0.01, 0.9, 150, 121, 13, 398], [0.05, 0.9, 2551, 504, 1628, 3555],
  ])('JCGM 101, tabelas 8 e 9: perda de comparação, x1 = %s, r = %s', (x1, rho, y, u, inferior, superior) => {
    const r = mc(([a, b]) => a * a + b * b, [entrada('a', x1, 0.005), entrada('b', 0, 0.005)], { correlacoes: [{ a: 'a', b: 'b', r: rho }], intervalo: 'mais-curto' });
    const e6 = (v: number) => v * 1e6;
    expect(Math.abs(e6(r.media) - y)).toBeLessThan(3);
    expect(Math.abs(e6(r.u) - u)).toBeLessThan(3);
    expect(Math.abs(e6(r.intervalo.superior) - superior)).toBeLessThan(25);
    expect(Math.abs(e6(r.intervalo.inferior) - inferior)).toBeLessThan(25);
  });
  it('a mesma semente dá o mesmo resultado', () => {
    const uma = () => mc(soma, quatro('triangular'), { M: 200_000 });
    expect(uma()).toEqual(uma());
  });
  it('menos sorteios que 10⁴/(1 − p) é recusado (JCGM 101, 7.2.2, p. 28)', () => expect(() => mc(soma, quatro('normal'), { M: 100_000 })).toThrow(/200000/));
  it('correlação fora da normal é recusada: a norma só dá a conjunta normal (6.4.8.4, nota 2, p. 24)', () => {
    expect(() => mc(soma, [entrada('a', 0, 1, 'retangular'), entrada('b', 0, 1)], { correlacoes: [{ a: 'a', b: 'b', r: 0.5 }] })).toThrow(/conjunta normal/);
    expect(() => mc(soma, [entrada('a', 0, 1, 'retangular'), entrada('b', 0, 1)], { M: 200_000, correlacoes: [{ a: 'a', b: 'b', r: 0 }] })).not.toThrow();
  });
  it('modelo que não dá número para um sorteio é erro, não caso descartado', () => {
    expect(() => mc(([a]) => Math.sqrt(a), [entrada('a', 0, 1)])).toThrow(/não deu número/);
    expect(() => propagarGUM(([a]) => Math.sqrt(a), [entrada('a', 0, 1)])).toThrow(/não deu número/);
  });
});

describe('leituras do contrato C4', () => {
  const doc = (): Doc => ler('incerteza-de-entrada');
  const usar = (l: unknown, d: Doc = doc()) => doContrato(RAIZ, d, caminho('incerteza-de-entrada'), l as never);
  const leitura = (valor: number, unidade: string) => ({ valor, unidade });
  it('valor e incerteza saem em SI, e o deslocamento do °C não entra na incerteza', () => {
    const { entradas } = usar({ 'temperatura-a': leitura(25, '°C'), pressao: leitura(500, 'kPa') });
    expect(entradas[0]).toMatchObject({ nome: 'temperatura-a', u: 0.2887, distribuicao: 'retangular' });
    expect(entradas[0].x).toBeCloseTo(298.15, 9);
    expect(usar({ pressao: leitura(500, 'kPa') }).ficticio).toBe(true);
    expect(entradas[1]).toMatchObject({ nome: 'pressao', x: 500_000, u: 5000, graus: Infinity });
  });
  it('incerteza com parte relativa cresce com a leitura', () => {
    const { entradas, avisos } = usar({ corrente: leitura(-50, 'A') });
    expect(entradas[0].u).toBeCloseTo(0.2887 + 0.01155 * 50, 9);
    expect(avisos.join()).toMatch(/corrente.*dominio-nao-conferido/);
  });
  it('só as correlações entre as leituras usadas vão junto', () => {
    const l = { 'temperatura-a': leitura(25, '°C'), pressao: leitura(500, 'kPa') };
    expect(usar(l).correlacoes).toEqual([]);
    expect(usar({ ...l, 'temperatura-b': leitura(20, '°C') }).correlacoes).toEqual([{ a: 'temperatura-a', b: 'temperatura-b', r: 0.5 }]);
  });
  it.each([
    ['fora do domínio', { pressao: leitura(1200, 'kPa') }, /domínio/],
    ['em unidade de outra grandeza', { pressao: leitura(5, 'K') }, /unidade/],
    ['sem GRZ, em outra dimensão', { corrente: leitura(5, 'V') }, /unidade/],
    ['que o documento não tem', { vazao: leitura(1, 'kg/s') }, /vazao/],
    ['que não é número', { pressao: leitura(NaN, 'kPa') }, /número/],
  ])('leitura %s é recusada', (_, l, motivo) => expect(() => usar(l)).toThrow(motivo));
  it('documento que o validador recusa não é usado', () => {
    const d = doc();
    d.entradas[2].incerteza_padrao.absoluta = '10';
    expect(() => usar({ pressao: leitura(500, 'kPa') }, d)).toThrow(/conversao-errada/);
  });
});
