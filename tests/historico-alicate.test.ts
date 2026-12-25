import { describe, expect, it } from 'vitest';
import { lerQuadros, montarQuadro } from '../src/bluetooth/cms061';
import { alisar, semTremor, HistoricoAlicate, HistoricoPressoes, LIMITE_MS, partidasDe, trechosDaPressao, valorEm, csvDoAlicate, eixoDoValor, realce, referenciaDaCor, trechosDoGrafico } from '../src/core/historicoAlicate';

const corrente = (a: number, estado = 4, funcao = 3) => lerQuadros(montarQuadro({ funcao, contagem: Math.round(Math.abs(a) * 100), casas: 2, negativo: a < 0, estado }))[0];
const T0 = new Date(2026, 11, 24, 20, 14, 8, 200).getTime();

describe('leituras guardadas do alicate', () => {
  it('numera, guarda o texto do visor e para enquanto está pausado', () => {
    const h = new HistoricoAlicate();
    h.anotar(corrente(8.42), T0);
    h.pausar(T0 + 100);
    h.anotar(corrente(9), T0 + 200);
    h.retomar();
    h.anotar(corrente(8.5), T0 + 400);
    expect(h.pontos.map((p) => [p.n, p.texto, p.v])).toEqual([[1, '08,42', 8.42], [2, '08,50', 8.5]]);
    h.apagar();
    h.anotar(corrente(1), T0 + 600);
    expect(h.pontos.map((p) => p.n)).toEqual([1]);
  });
  it('Segurar e Pico ficam na tabela, mas interrompem a linha', () => {
    const h = new HistoricoAlicate();
    [corrente(8), corrente(8, 5), corrente(40, 4 | (1 << 17)), corrente(8)].forEach((l, i) => h.anotar(l, T0 + i * 200));
    expect(h.pontos).toHaveLength(4);
    expect(trechosDoGrafico(h.pontos, T0, T0 + 1000, 100).map((x) => x.length)).toEqual([1, 1]);
  });
  it('não passa de cerca de uma hora', () => {
    const h = new HistoricoAlicate();
    for (let i = 0; i <= 80; i++) h.anotar(corrente(8), T0 + i * 60_000);
    expect(h.pontos.at(-1)!.t - h.pontos[0].t).toBeLessThanOrEqual(LIMITE_MS + 60_000);
  });
});

describe('gráfico do alicate', () => {
  it('mostra só a função atual e corta onde a conexão caiu', () => {
    const h = new HistoricoAlicate();
    h.anotar(corrente(220, 4, 1), T0);
    [0.2, 0.4, 5, 5.2].forEach((s) => h.anotar(corrente(8), T0 + s * 1000));
    const t = trechosDoGrafico(h.pontos, T0, T0 + 6000, 100);
    expect(t.map((x) => x.map((p) => p.t - T0))).toEqual([[200, 400], [5000, 5200]]);
  });
  it('a linha termina exatamente nas bordas da janela', () => {
    const h = new HistoricoAlicate();
    [8, 9, 10].forEach((a, i) => h.anotar(corrente(a), T0 + i * 200));
    const [t] = trechosDoGrafico(h.pontos, T0 + 100, T0 + 300, 100);
    expect(t.map((p) => [p.t - T0, p.v])).toEqual([[100, 8.5], [200, 9], [300, 9.5]]);
  });
  it('o pico da partida não some na janela longa', () => {
    const h = new HistoricoAlicate();
    for (let i = 0; i < 9000; i++) h.anotar(corrente(i === 4321 ? 21.6 : 8.4), T0 + i * 200);
    const [t] = trechosDoGrafico(h.pontos, T0, T0 + 1_800_000, 200);
    expect(t.length).toBeLessThan(420);
    expect(Math.max(...t.map((p) => p.v))).toBe(21.6);
    expect(t.every((p, i) => i === 0 || p.t > t[i - 1].t)).toBe(true);
  });
  it('eixo começa no zero e cabe o maior valor; o zoom chega perto do valor de agora', () => {
    const e = eixoDoValor([0, 21.6, 8.4], 8.4, 1, 2);
    expect(e).toMatchObject({ lo: 0, hi: 25 });
    const z = eixoDoValor([0, 21.6, 8.4], 8.4, 8, 2);
    expect(z.lo).toBeGreaterThan(0);
    expect(z.lo).toBeLessThan(8.4);
    expect(z.hi).toBeGreaterThan(8.4);
    expect(z.hi - z.lo).toBeLessThan(6);
    expect(eixoDoValor([0, 21.6], 0, 8, 2).lo).toBe(0);
  });
  it('eixo com negativo (DC), garra vazia e sem leitura', () => {
    expect(eixoDoValor([-4, 4], 4, 1, 2)).toMatchObject({ lo: expect.any(Number) });
    expect(eixoDoValor([-4, 4], 4, 1, 2).lo).toBeLessThanOrEqual(-4);
    for (const e of [eixoDoValor([0, 0], 0, 1, 2), eixoDoValor([], null, 4, 9)]) {
      expect(e.hi).toBeGreaterThan(e.lo);
      expect(e.marcas.length).toBeLessThan(9);
    }
  });
  it('só o pico muda de cor: tensão parada continua na cor normal', () => {
    const ref = referenciaDaCor([0, 0, 0, 0, 0, 21.6, 8.4, 8.4, 8.4]);
    expect(ref).toBe(8.4);
    expect(realce(8.9, ref)).toBe(0);
    expect(realce(21.6, ref)).toBe(1);
    expect(realce(220, referenciaDaCor([220, 221, 219]))).toBe(0);
    expect(realce(0, 0)).toBe(0);
  });
  it('planilha com o texto do visor', () => {
    const h = new HistoricoAlicate();
    h.anotar(corrente(8.42), T0);
    expect(csvDoAlicate(h.pontos)).toBe('\uFEFFNº;Função;Valor;Unidade;Data;Hora\r\n1;Corrente AC;08,42;A;24/12/2026;20:14:08,200\r\n');
  });
});

describe('partidas do compressor', () => {
  const serie = (f: (s: number) => number, segundos: number, ini = T0, h = new HistoricoAlicate()) => { for (let i = 0; i < segundos * 5; i++) h.anotar(corrente(f(i / 5)), ini + i * 200); return h; };
  const ciclo = (s: number) => (s % 40 < 5 || s % 40 >= 30 ? 0 : 8.4 + 12 * Math.exp(-(s % 40 - 5) * 1.3));
  it('acha cada partida, a mais nova primeiro, com o pico e o tempo a partir dela', () => {
    const p = partidasDe(serie(ciclo, 115).pontos);
    expect(p.map((x) => (x.t0 - T0) / 1000)).toEqual([85, 45, 5]);
    expect(p[0].pico).toBeCloseTo(20.4, 1);
    expect(p[0].pontos[0].t).toBe(-2000);
    expect(p[0].pontos.at(-1)!.t).toBe(14_000);
  });
  it('conectar com o compressor rodando, oscilar ou parar não é partida', () => {
    expect(partidasDe(serie((s) => (s > 20 ? 0 : 8.4 + Math.sin(s)), 30).pontos)).toEqual([]);
  });
  it('partida depois de a conexão cair não é inventada', () => {
    const h = serie(() => 0, 4);
    expect(partidasDe(serie(() => 8, 4, T0 + 60_000, h).pontos)).toEqual([]);
  });
  it('só vale para corrente', () => {
    const h = new HistoricoAlicate();
    for (let i = 0; i < 40; i++) h.anotar(corrente(i < 20 ? 0 : 220, 4, 1), T0 + i * 200);
    expect(partidasDe(h.pontos)).toEqual([]);
  });
});

describe('pressões do manifold na mesma hora', () => {
  it('uma por segundo, corta no silêncio e lê o valor numa hora', () => {
    const h = new HistoricoPressoes();
    for (const s of [0, 0.3, 1, 2, 20, 21]) h.anotar(100 + s, null, T0 + s * 1000);
    expect(h.pontos).toHaveLength(5);
    const t = trechosDaPressao(h.pontos, 'baixa', T0, T0 + 30_000, 100);
    expect(t.map((x) => x.length)).toEqual([3, 2]);
    expect(valorEm(t, T0 + 1500)).toBeCloseTo(101.5, 6);
    expect(valorEm(t, T0 + 10_000)).toBeNull();
    expect(trechosDaPressao(h.pontos, 'alta', T0, T0 + 30_000, 100)).toEqual([]);
  });
});

describe('curva lisa do desenho', () => {
  const a = [0, 0, 21, 14, 9, 8, 8.4, 8.1].map((v, i) => ({ t: i * 200, v }));
  it('passa em todas as leituras e não inventa pico nem vale', () => {
    const b = alisar(a, 20);
    expect(b.length).toBeGreaterThan(a.length * 5);
    for (const p of a) expect(b).toContainEqual(p);
    for (const q of b) {
      const i = Math.min(a.length - 2, Math.floor(q.t / 200)), [x, y] = [a[i].v, a[i + 1].v];
      expect(q.v).toBeGreaterThanOrEqual(Math.min(x, y)); expect(q.v).toBeLessThanOrEqual(Math.max(x, y));
    }
  });
  it('leituras já juntas ficam como estão', () => expect(alisar(a, 500)).toEqual(a));
  it('o tremor menor que um pixel some; o pico e o degrau ficam como lidos', () => {
    const a = Array.from({ length: 60 }, (_, i) => ({ t: i * 200, v: i === 30 ? 21 : i < 30 ? 0 : 8 + (i % 2 ? 0.05 : -0.05) }));
    const b = semTremor(a, 0.2);
    expect(b[30].v).toBe(21); expect(b[29].v).toBe(0); expect(b[31].v).toBeCloseTo(7.95 + 0.1 * (31 % 2), 5);
    for (let i = 36; i < 55; i++) expect(Math.abs(b[i].v - 8)).toBeLessThan(0.02);
    b.forEach((p, i) => expect(Math.abs(p.v - a[i].v)).toBeLessThan(0.4));
  });
});
