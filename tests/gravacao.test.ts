import { describe, expect, it } from 'vitest';
import {
  CARENCIA_MS, Gravador, PASSO_INICIAL_S, datalogDaGravacao, fmtRelogio, guardarGravacao, lerListaGravacoes, psiPara, tabelaDaGravacao, textoDaGravacao,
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
  it('começa na primeira leitura e anota uma leitura por segundo, sem pular nenhuma', () => {
    const t = montar();
    expect(t.g.atual()).toBeNull();
    lerPor(t, 30);
    const g = t.g.atual()!;
    expect(g).not.toBeNull();
    expect(PASSO_INICIAL_S).toBe(1);
    expect(g.manifold.map((p) => p[0])).toEqual(Array.from({ length: 30 }, (_, i) => i));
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
    expect(t.salvas[0].fim).toBe(t.salvas[0].inicio + 29_000);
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
    expect(t.salvas[0].manifold.length).toBe(20);
    expect(t.salvas[0].vacuometro.length).toBe(30);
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

  it('gravação longa: guarda todos os segundos, sem rarear', () => {
    const t = montar();
    lerPor(t, 2 * 3600 + 1);
    const g = t.g.atual()!;
    expect(g.passo).toBe(1);
    expect(g.manifold).toHaveLength(2 * 3600 + 1);
    expect(g.manifold.at(-1)![0]).toBe(2 * 3600);
  });

  it('temperatura da câmara anotada à mão entra no datalog, no segundo em que foi anotada', () => {
    const t = montar();
    expect(t.g.anotarCamara(3)).toBe(false);
    lerPor(t, 12);
    expect(t.g.anotarCamara(-2.46)).toBe(true);
    lerPor(t, 8);
    expect(t.g.anotarCamara(-3)).toBe(true);
    const g = t.g.atual()!;
    expect(g.camara).toEqual([[12, -2.5], [20, -3]]);
    const linhas = datalogDaGravacao(g);
    expect(linhas.find((l) => l.s === 12)!.camara).toBe(-2.5);
    expect(linhas.filter((l) => l.camara !== null)).toHaveLength(2);
    expect(lerListaGravacoes(JSON.stringify([g]))[0].camara).toEqual(g.camara);
  });

  it('o datalog junta manifold, vacuômetro e câmara, uma linha por segundo, do segundo 0 ao fim', () => {
    const g: Gravacao = {
      id: 'x', inicio: 0, fim: 5000, passo: 1, fluido: null, obs: '',
      manifold: [[0, 60, 250, 8, 40], [1, 61, 251, 8.1, 40.1], [3, 62, 252, null, null]],
      vacuometro: [[0.4, 900, -20, 28], [1.4, 880, -20.5, 28], [5, null, null, 28]],
      avisos: [], camara: [[2, -1]],
    };
    const l = datalogDaGravacao(g);
    expect(l.map((x) => x.s)).toEqual([0, 1, 2, 3, 5]);
    expect(l[0]).toMatchObject({ baixa: 60, alta: 250, microns: 900, camara: null });
    expect(l[1]).toMatchObject({ baixa: 61, microns: 880 });
    expect(l[2]).toMatchObject({ baixa: null, camara: -1 });
    expect(l[4]).toMatchObject({ baixa: null, microns: null, arVac: 28 });
    const tab = tabelaDaGravacao(g, 'psig').split('\n');
    expect(tab).toHaveLength(6);
    expect(tab[0]).toBe('Tempo;Hora;Baixa (psig);Alta (psig);Pinça baixa (°C);Pinça alta (°C);Vácuo (µ);Evap. água (°C);Ar vacuômetro (°C);Câmara (°C)');
    expect(tab[1].startsWith('00:00;')).toBe(true);
    expect(tab[3]).toContain(';-1,0');
    expect(fmtRelogio(75)).toBe('01:15');
    expect(fmtRelogio(3725)).toBe('1:02:05');
  });

  it('uma gravação de 2 horas gera 7.200 linhas de datalog', () => {
    const t = montar();
    lerPor(t, 7200);
    expect(datalogDaGravacao(t.g.atual()!)).toHaveLength(7200);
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
    expect(b.salvas[0].manifold.at(-1)![0]).toBeGreaterThan(45);
    // Sem instrumento: depois da carência, salva o que tinha.
    const c = montar(aberta, a.agora());
    c.passar(CARENCIA_MS - 10_000); c.g.tick();
    expect(c.salvas).toHaveLength(0);
    c.passar(10_000); c.g.tick();
    expect(c.salvas).toHaveLength(1);
    expect(c.salvas[0].fim).toBe(aberta.inicio + 19_000);
    // O app ficou fechado muito tempo: salva como estava assim que abre, sem esperar.
    const d = montar(aberta, a.agora() + 10 * 60_000);
    expect(d.salvas).toHaveLength(1);
    expect(d.g.atual()).toBeNull();
  });
});

describe('guardar e ler', () => {
  const g = (id: string, inicio: number): Gravacao => ({
    id, inicio, fim: inicio + 10_000, passo: 1, fluido: null, obs: '', manifold: [[0, 60, 250, null, null], [1, 61, 251, 8, 40]], vacuometro: [], avisos: [], camara: [],
  });

  it('lê só o que é gravação, da mais nova para a mais antiga', () => {
    const s = JSON.stringify([g('a', 1), { id: 3 }, g('b', 2), 'x']);
    expect(lerListaGravacoes(s).map((x) => x.id)).toEqual(['b', 'a']);
    expect(lerListaGravacoes('{')).toEqual([]);
    expect(lerListaGravacoes(null)).toEqual([]);
  });

  it('guarda sem cortar nenhuma e troca a de mesmo id', () => {
    let l: Gravacao[] = [];
    for (let i = 0; i < 10; i++) l = guardarGravacao(l, g(`g${i}`, i));
    expect(l).toHaveLength(10);
    expect(l[0].id).toBe('g9');
    l = guardarGravacao(l, { ...g('g3', 3), obs: 'padaria' });
    expect(l).toHaveLength(10);
    expect(l.find((x) => x.id === 'g3')!.obs).toBe('padaria');
  });

  it('converte a pressão para a unidade do app e monta o texto e a tabela', () => {
    expect(psiPara(14.5038, 'bar')!).toBeCloseTo(1, 3);
    expect(psiPara(null, 'bar')).toBeNull();
    const t = textoDaGravacao(g('a', Date.UTC(2026, 11, 8, 15)), 'psig');
    expect(t).toContain('Baixa: 60,0 a 61,0 psig');
    expect(t).toContain('Pinça de alta: 40,0 a 40,0 °C');
    const tab = tabelaDaGravacao(g('a', 0), 'psig').split('\n');
    expect(tab[0]).toBe('Tempo;Hora;Baixa (psig);Alta (psig);Pinça baixa (°C);Pinça alta (°C)');
    expect(tab[1].endsWith(';60,0;250,0;;')).toBe(true);
  });
});
