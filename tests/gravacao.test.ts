import { describe, expect, it } from 'vitest';
import {
  CARENCIA_MS, Gravador, MAX_PONTOS, PASSO_INICIAL_S, guardarGravacao, lerListaGravacoes, psiPara, rarear, tabelaDaGravacao, textoDaGravacao,
  type Gravacao, type LeituraManifoldGravada, type LeituraVacuometroGravada, type SituacaoInstrumento,
} from '../src/core/gravacao';

const LM: LeituraManifoldGravada = { pBaixa: 60, pAlta: 250, tBaixa: 8, tAlta: 40, fluido: 'R410A' };
const LV: LeituraVacuometroGravada = { microns: 800, tAgua: -20, tAr: 28 };
const lendo = <L,>(leitura: L): SituacaoInstrumento<L> => ({ estado: 'lendo', reconectando: false, leitura });
const caiu = { estado: 'erro' as const, reconectando: true, leitura: null };
const desistiu = { estado: 'erro' as const, reconectando: false, leitura: null };
const parado = { estado: 'parado' as const, reconectando: false, leitura: null };

function montar(aberta: Gravacao | null = null, inicio = 1_000_000) {
  let agora = inicio;
  const salvas: Gravacao[] = [];
  let atual: Gravacao | null = null;
  const g = new Gravador({ agora: () => agora, novoId: () => `g${salvas.length}`, aoFechar: (x) => salvas.push(x), aoMudar: (x) => { atual = x; } }, aberta);
  return { g, salvas, atual: () => atual, passar: (ms: number) => { agora += ms; }, agora: () => agora };
}

/** Manda uma leitura por segundo durante `s` segundos. */
function lerPor(t: ReturnType<typeof montar>, s: number, qual: 'manifold' | 'vacuometro' = 'manifold') {
  for (let i = 0; i < s; i++) {
    if (qual === 'manifold') t.g.manifold(lendo(LM)); else t.g.vacuometro(lendo(LV));
    t.passar(1000);
  }
}

describe('gravação automática', () => {
  it('começa na primeira leitura e anota um ponto a cada 5 s', () => {
    const t = montar();
    expect(t.g.atual()).toBeNull();
    lerPor(t, 30);
    const g = t.g.atual()!;
    expect(g).not.toBeNull();
    expect(g.manifold.map((p) => p[0])).toEqual([0, 5, 10, 15, 20, 25]);
    expect(g.manifold[0]).toEqual([0, 60, 250, 8, 40]);
    expect(g.fluido).toBe('R410A');
    expect(t.atual()).not.toBeNull();
  });

  it('desconectar à mão salva na hora', () => {
    const t = montar();
    lerPor(t, 30);
    t.g.manifold(parado);
    expect(t.g.atual()).toBeNull();
    expect(t.salvas).toHaveLength(1);
    expect(t.salvas[0].fim).toBe(t.salvas[0].inicio + 25_000);
  });

  it('queda com reconexão sozinha continua na mesma gravação', () => {
    const t = montar();
    lerPor(t, 20);
    t.g.manifold(caiu);
    t.passar(50_000); t.g.tick();
    lerPor(t, 20);
    t.g.manifold(parado);
    expect(t.salvas).toHaveLength(1);
    const ts = t.salvas[0].manifold.map((p) => p[0]);
    expect(ts[0]).toBe(0);
    expect(ts.at(-1)).toBeGreaterThan(60);
  });

  it('se não voltar, espera 2 minutos e salva sozinho', () => {
    const t = montar();
    lerPor(t, 20);
    t.g.manifold(caiu);
    t.passar(60_000);
    t.g.manifold(desistiu);
    t.passar(CARENCIA_MS - 1000); t.g.tick();
    expect(t.salvas).toHaveLength(0);
    // Conectou de novo antes de acabar a carência: mesma gravação.
    lerPor(t, 10);
    t.g.manifold(desistiu);
    t.passar(CARENCIA_MS); t.g.tick();
    expect(t.salvas).toHaveLength(1);
    expect(t.g.atual()).toBeNull();
  });

  it('manifold e vacuômetro juntos ficam na mesma gravação; só fecha quando os dois saem', () => {
    const t = montar();
    for (let i = 0; i < 20; i++) { t.g.manifold(lendo(LM)); t.g.vacuometro(lendo(LV)); t.passar(1000); }
    t.g.manifold(parado);
    expect(t.salvas).toHaveLength(0);
    lerPor(t, 10, 'vacuometro');
    t.g.vacuometro(parado);
    expect(t.salvas).toHaveLength(1);
    expect(t.salvas[0].manifold.length).toBe(4);
    expect(t.salvas[0].vacuometro.length).toBe(6);
    expect(t.salvas[0].vacuometro[0]).toEqual([0, 800, -20, 28]);
  });

  it('conexão rápida demais (menos de 3 pontos) não vira gravação', () => {
    const t = montar();
    lerPor(t, 6);
    t.g.manifold(parado);
    expect(t.salvas).toHaveLength(0);
    expect(t.g.atual()).toBeNull();
  });

  it('"salvar agora" fecha e a próxima leitura começa outra', () => {
    const t = montar();
    lerPor(t, 20);
    t.g.fechar();
    expect(t.salvas).toHaveLength(1);
    lerPor(t, 20);
    expect(t.g.atual()!.manifold[0][0]).toBe(0);
    expect(t.g.atual()!.id).not.toBe(t.salvas[0].id);
  });

  it('"Encerrar e salvar": salva e não grava mais até desconectar e conectar de novo', () => {
    const t = montar();
    lerPor(t, 20);
    t.g.encerrar();
    expect(t.salvas).toHaveLength(1);
    expect(t.g.pausado()).toBe(true);
    lerPor(t, 30);
    expect(t.g.atual()).toBeNull();
    t.g.manifold(parado);
    expect(t.g.pausado()).toBe(false);
    lerPor(t, 20);
    expect(t.g.atual()).not.toBeNull();
  });

  it('"Gravar de novo" depois de encerrar, sem desconectar', () => {
    const t = montar();
    lerPor(t, 20);
    t.g.encerrar();
    lerPor(t, 10);
    expect(t.g.atual()).toBeNull();
    t.g.retomar();
    lerPor(t, 10);
    expect(t.g.atual()!.id).not.toBe(t.salvas[0].id);
  });

  it('gravação longa: rareia os pontos e dobra o passo', () => {
    const t = montar();
    lerPor(t, (MAX_PONTOS + 1) * PASSO_INICIAL_S);
    const g = t.g.atual()!;
    expect(g.passo).toBe(PASSO_INICIAL_S * 2);
    expect(g.manifold.length).toBeLessThanOrEqual(MAX_PONTOS / 2 + 2);
    expect(rarear([1, 2, 3, 4, 5, 6])).toEqual([1, 3, 5, 6]);
  });

  it('a gravação que estava aberta quando o app fechou continua se o instrumento voltar a tempo', () => {
    const a = montar();
    lerPor(a, 20);
    const aberta = JSON.parse(JSON.stringify(a.g.atual())) as Gravacao;
    const b = montar(aberta, a.agora() + 30_000);
    lerPor(b, 10);
    b.g.manifold(parado);
    expect(b.salvas).toHaveLength(1);
    expect(b.salvas[0].id).toBe(aberta.id);
    expect(b.salvas[0].manifold.at(-1)![0]).toBeGreaterThan(50);
    // Sem instrumento: depois da carência, salva o que tinha.
    const c = montar(aberta, a.agora());
    c.passar(CARENCIA_MS - 10_000); c.g.tick();
    expect(c.salvas).toHaveLength(0);
    c.passar(10_000); c.g.tick();
    expect(c.salvas).toHaveLength(1);
    expect(c.salvas[0].fim).toBe(aberta.inicio + 15_000);
  });
});

describe('guardar e ler', () => {
  const g = (id: string, inicio: number): Gravacao => ({
    id, inicio, fim: inicio + 10_000, passo: 5, fluido: null, obs: '', manifold: [[0, 60, 250, null, null], [5, 61, 251, 8, 40]], vacuometro: [], avisos: [],
  });

  it('lê só o que é gravação, da mais nova para a mais antiga', () => {
    const s = JSON.stringify([g('a', 1), { id: 3 }, g('b', 2), 'x']);
    expect(lerListaGravacoes(s).map((x) => x.id)).toEqual(['b', 'a']);
    expect(lerListaGravacoes('{')).toEqual([]);
    expect(lerListaGravacoes(null)).toEqual([]);
  });

  it('corta as mais antigas quando passa do limite', () => {
    let l: Gravacao[] = [];
    for (let i = 0; i < 10; i++) l = guardarGravacao(l, g(`g${i}`, i), 1000);
    expect(l.length).toBeLessThan(10);
    expect(l[0].id).toBe('g9');
  });

  it('converte a pressão para a unidade do app e monta o texto e a tabela', () => {
    expect(psiPara(14.5038, 'bar')!).toBeCloseTo(1, 3);
    expect(psiPara(null, 'bar')).toBeNull();
    const t = textoDaGravacao(g('a', Date.UTC(2026, 11, 8, 15)), 'psig');
    expect(t).toContain('Baixa: 60,0 a 61,0 psig');
    expect(t).toContain('Pinça de alta: 40,0 a 40,0 °C');
    const tab = tabelaDaGravacao(g('a', 0), 'psig').split('\n');
    expect(tab[0]).toBe('Hora;Baixa (psig);Alta (psig);Pinça baixa (°C);Pinça alta (°C)');
    expect(tab[1].endsWith(';60,0;250,0;;')).toBe(true);
  });
});
