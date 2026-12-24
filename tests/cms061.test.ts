import { describe, expect, it } from 'vitest';
import {
  SEM_ESTATISTICA, TECLAS, teclasParaDescobrir, comandoTecla, correnteParaDiagnostico, escalaDe, lerQuadros, marcasDaEscala, modoManual, montarQuadro, nomeDeAlicate, somarEstatistica, textoDoVisor,
} from '../src/bluetooth/cms061';

const hex = (s: string) => Uint8Array.from(s.trim().split(/\s+/).map((x) => parseInt(x, 16)));
const um = (s: string) => lerQuadros(hex(s))[0];

// Quadros reais de um aparelho da mesma família (15 bytes), publicados na especificação do dmm-tools.
describe('quadros do CMS061', () => {
  it('−1,0054 V DC com HOLD e AUTO', () => {
    const l = um('24 00 F0 46 27 80 A1 09 F0 46 27 80 05 00 00');
    expect(l).toMatchObject({ funcao: 'vdc', nome: 'Tensão DC', unidade: 'V', texto: '-1,0054', hold: true, auto: true, rel: false, sub: null });
    expect(l.valor).toBeCloseTo(-1.0054, 6);
  });
  it('corrente AC e DC', () => {
    const ac = um('E3 10 F0 4E 00 00 A2 19 F0 00 00 00 04 00 00');
    expect(ac).toMatchObject({ funcao: 'aac', unidade: 'A', texto: '0,078' });
    expect(um('A4 00 F0 4D 0B 00 A2 09 F0 00 00 00 04 00 00')).toMatchObject({ funcao: 'adc', texto: '0,2893' });
  });
  it('57,1 mV AC: mostra em mV e guarda em V', () => {
    const l = um('59 10 F0 3B 02 00 A2 19 F0 00 00 00 00 00 00');
    expect(l).toMatchObject({ funcao: 'vac', unidade: 'mV', texto: '57,1', auto: false });
    expect(l.valor).toBeCloseTo(0.0571, 9);
  });
  it('fora de faixa (OL) não vira número', () => {
    expect(um('1F 00 F0 19 11 11 A2 09 F0 00 00 00 04 00 00')).toMatchObject({ valor: null, texto: 'OL' });
  });
  it('frequência com o duty no visor de cima', () => {
    const l = um('A3 11 F0 53 C3 00 E2 19 F0 77 11 00 04 00 00');
    expect(l).toMatchObject({ funcao: 'hz', unidade: 'Hz', texto: '50,003' });
    expect(l.sub).toMatchObject({ funcao: 'duty', unidade: '%', texto: '44,71' });
  });
  it('NCV mostra EF e os traços', () => {
    expect(lerQuadros(montarQuadro({ funcao: 13, contagem: 0, casas: 1 }))[0]).toMatchObject({ funcao: 'ncv', texto: 'EF', valor: null });
    expect(lerQuadros(montarQuadro({ funcao: 13, contagem: 3, casas: 1 }))[0].texto).toBe('– – –');
  });
  it('osciloscópio: sem leitura', () => {
    expect(lerQuadros(montarQuadro({ funcao: 15, contagem: 421, casas: 2, estado: 0x40000 }))[0]).toMatchObject({ osciloscopio: true, valor: null, texto: '—' });
  });
  it('prefixo ou casas decimais não confirmados não viram número', () => {
    for (const p of [0, 7]) expect(lerQuadros(montarQuadro({ funcao: 3, contagem: 842, casas: 2, prefixo: p }))[0]).toMatchObject({ valor: null, texto: '—' });
    expect(lerQuadros(montarQuadro({ funcao: 3, contagem: 842, casas: 5 }))[0].valor).toBeNull();
  });
  it('ignora pedaço curto e quadro com o último byte FF, e lê dois quadros juntos', () => {
    expect(lerQuadros(hex('E3 10 F0'))).toHaveLength(0);
    expect(lerQuadros(hex('E3 10 F0 4E 00 00 A2 19 F0 00 00 00 04 00 FF'))).toHaveLength(0);
    const q = montarQuadro({ funcao: 3, contagem: 842, casas: 2 });
    expect(lerQuadros(Uint8Array.from([...q, ...q]))).toHaveLength(2);
  });
});

const ac = (contagem: number, estado = 4, casas = 2, prefixo = 4) => lerQuadros(montarQuadro({ funcao: 3, contagem, casas, estado, prefixo }))[0];

describe('corrente para o Diagnóstico', () => {
  it('só corrente AC normal', () => {
    expect(correnteParaDiagnostico(ac(842))).toBeCloseTo(8.42, 6);
    expect(correnteParaDiagnostico(ac(500, 4, 0, 3))).toBeCloseTo(0.5, 6);
    expect(correnteParaDiagnostico(lerQuadros(montarQuadro({ funcao: 2, contagem: 842, casas: 2 }))[0])).toBeNull();
  });
  it('sem HOLD, REL, MIN, MAX, Inrush, borne errado nem osciloscópio', () => {
    for (const bit of [0, 1, 4, 5, 16, 17, 18]) expect(correnteParaDiagnostico(ac(842, 1 << bit)), `bit ${bit}`).toBeNull();
  });
  it('garra vazia (menos de 0,1 A) não entra', () => {
    expect(correnteParaDiagnostico(ac(0))).toBeNull();
    expect(correnteParaDiagnostico(ac(9))).toBeNull();
    expect(correnteParaDiagnostico(ac(10))).toBeCloseTo(0.1, 6);
  });
});

describe('mínimo, média e máximo', () => {
  it('soma na mesma unidade mesmo com a faixa automática trocando o prefixo', () => {
    let e = SEM_ESTATISTICA;
    for (const l of [ac(500, 4, 0, 3), ac(150), ac(250)]) e = somarEstatistica(e, l);
    expect(e.min).toBeCloseTo(0.5, 6);
    expect(e.max).toBeCloseTo(2.5, 6);
    expect(e.soma / e.n).toBeCloseTo(1.5, 6);
  });
  it('zera ao trocar de função e ao ligar o REL; HOLD, Inrush e OL não contam', () => {
    let e = somarEstatistica(SEM_ESTATISTICA, ac(842));
    e = somarEstatistica(e, ac(9999, 1));
    e = somarEstatistica(e, ac(9999, 1 << 17));
    expect(e.n).toBe(1);
    expect(somarEstatistica(e, ac(10, 2)).n).toBe(1);
    expect(somarEstatistica(e, ac(10, 2)).max).toBeCloseTo(0.1, 6);
    expect(somarEstatistica(e, lerQuadros(montarQuadro({ funcao: 1, contagem: 22000 / 2, casas: 2 }))[0]).max).toBeCloseTo(110, 6);
  });
});

describe('escala, teclas e nome', () => {
  it('fundo de escala como no visor', () => {
    expect([2, 1, 0].map((c) => escalaDe(ac(1, 4, c)))).toEqual([20, 200, 600]);
    expect([4, 3, 2, 1].map((casas) => escalaDe(lerQuadros(montarQuadro({ funcao: 0, contagem: 1, casas }))[0]))).toEqual([2, 20, 200, 1000]);
    expect(escalaDe(lerQuadros(montarQuadro({ funcao: 13, contagem: 1, casas: 1 }))[0])).toBeNull();
  });
  it('escala fixa na continuidade (200 Ω) e no diodo (3 V), também em OL, como no visor', () => {
    const l = (funcao: number, casas: number) => lerQuadros(montarQuadro({ funcao, contagem: 0, casas, estado: 0 }))[0];
    expect(l(11, 7).texto).toBe('OL');
    expect([l(11, 7), l(11, 2), l(10, 7), l(10, 4)].map(escalaDe)).toEqual([200, 200, 3, 3]);
    expect(escalaDe(l(4, 7))).toBeNull(); // resistência em OL: o quadro não diz a faixa
  });
  it('resistência para em 100 MΩ, como no visor; as faixas menores não mudam', () => {
    const l = (casas: number, prefixo: number) => lerQuadros(montarQuadro({ funcao: 4, contagem: 1, casas, prefixo }))[0];
    expect(escalaDe(l(2, 6))).toBeCloseTo(100, 9);
    expect([l(3, 6), l(2, 5), l(4, 5), l(2, 4)].map(escalaDe)).toEqual([20, 200, 2, 200]);
  });
  it('faixas de capacitância e frequência do visor: 2 nF, 20 Hz, 200 Hz e 2 kHz', () => {
    const f = (funcao: number, casas: number, prefixo: number) => escalaDe(lerQuadros(montarQuadro({ funcao, contagem: 0, casas, prefixo }))[0]);
    expect([f(5, 3, 1), f(6, 3, 4), f(6, 2, 4), f(6, 4, 5)]).toEqual([2, 20, 200, 2]);
  });
  it('zeros à esquerda, como nas fotos do visor', () => {
    const v = (funcao: number, contagem: number, casas: number, prefixo = 4, negativo = false) =>
      textoDoVisor(lerQuadros(montarQuadro({ funcao, contagem, casas, prefixo, negativo }))[0]);
    expect([v(3, 0, 0), v(3, 0, 1), v(3, 0, 2), v(2, 4, 1), v(2, 44, 2)]).toEqual(['0000', '000,0', '00,00', '000,4', '00,44']);
    expect([v(0, 1, 4), v(0, 0, 3), v(0, 0, 2), v(1, 0, 1)]).toEqual(['0,0001', '00,000', '000,00', '0000,0']);
    expect([v(1, 145, 2, 3), v(0, 155, 3, 3), v(0, 20, 3, 3, true)]).toEqual(['001,45', '00,155', '-00,020']);
    expect([v(5, 0, 3, 1), v(6, 0, 3), v(6, 0, 2), v(6, 0, 4, 5), v(7, 0, 1)]).toEqual(['0,000', '00,000', '000,00', '0,0000', '000,0']);
    expect([v(3, 842, 2), v(1, 2203, 1), v(4, 0, 7)]).toEqual(['08,42', '0220,3', 'OL']);
  });
  it('números da régua como no visor', () => {
    expect([200, 20, 100, 2, 3, 600, 1000].map(marcasDaEscala)).toEqual([[0, 50, 100, 150, 200], [0, 5, 10, 15, 20], [0, 25, 50, 75, 100], [0, 1, 2], [0, 1, 2, 3], [0, 150, 300, 450, 600], [0, 200, 400, 600, 800, 1000]]);
  });
  it('MANUAL: função com faixa e sem AUTO; ciclo ativo e NCV não têm faixa', () => {
    const l = (funcao: number, estado: number) => lerQuadros(montarQuadro({ funcao, contagem: 1, casas: 1, estado }))[0];
    expect([l(1, 0), l(1, 4), l(11, 0), l(10, 0), l(7, 0), l(13, 0)].map(modoManual)).toEqual([true, false, true, true, false, false]);
  });
  it('teclas do iMeter, brilho e toque demorado', () => {
    expect(TECLAS.map((t) => t.codigo)).toEqual([1, 2, 3, 4, 5, 6, 0x0d, 9]);
    expect([...comandoTecla(0x0d)]).toEqual([0x0d, 1]);
    expect([...comandoTecla(3, true)]).toEqual([3, 0]);
    expect(teclasParaDescobrir().map((t) => t.codigo)).toEqual([1, 2, 3, 5, 6, 0x0d, 9]);
  });
  it('reconhece o anúncio', () => {
    expect(['BDM', 'CMS061', ' bdm '].map(nomeDeAlicate)).toEqual([true, true, true]);
    expect(nomeDeAlicate('CMS061\0\0')).toBe(true);
    expect(['LMG-10W', 'T552 SN:1', '', 'BDM-X9000 TV'].map(nomeDeAlicate)).toEqual([false, false, false, false]);
  });
});
