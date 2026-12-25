import { describe, expect, it, vi } from 'vitest';
import { COMANDO_VELHO_MS, ControleTestes, type Comando } from '../src/relogio/testes';
import { AJUSTES_PADRAO } from '../src/core/testesCampo';
import { pacoteRelogio, temInstrumento } from '../src/relogio/pacote';
import { intervaloEnvio } from '../src/relogio/ponte';
import type { SituacaoAoVivo } from '../src/bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../src/bluetooth/vacuometroAoVivo';

const T0 = 1_800_000_000_000;
const CFG = { fluido: 'R410A', altitude: 0 } as const;
const manifold = (quando: number, pAlta: number | null = 300, pBaixa: number | null = 120): SituacaoAoVivo => ({
  estado: 'lendo', quando, erro: null, reconectando: false, aparelho: 'LMG-10W',
  leitura: { pBaixa, pAlta, tBaixa: null, tAlta: null, fluido: 'R410A' },
});
const vacuo = (quando: number, microns: number | null): SituacaoVacuometro => ({
  estado: 'lendo', quando, quandoVacuo: quando, erro: null, reconectando: false, aparelho: 'T552',
  leitura: { microns, tAr: 30, tAgua: -16, deltaT: -46, bateria: 60 },
});
const cmd = (c: Partial<Comando>) => JSON.stringify({ id: 'a', t: T0, tipo: 'teste', teste: 'estanqueidade', acao: 'iniciar', ...c });
const novo = (guardado: string | null = null) => { const guardar = vi.fn<(j: string) => void>(); return { c: new ControleTestes(guardar, guardado), guardar }; };

describe('testes no celular, comandados pelo relógio', () => {
  it('inicia com a leitura do manifold e devolve a confirmação', () => {
    const { c } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(cmd({}), T0 + 100);
    const e = c.estado(T0 + 100);
    expect(e.estanqueidade).toMatchObject({ estado: 'rodando', inicial: 300, atual: 300 });
    expect(e.ultimoComando).toEqual({ id: 'a', ok: true });
    expect(c.algumRodando()).toBe(true);
  });

  it('a mesma situação repetida não vale como leitura nova', () => {
    const { c } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(cmd({}), T0);
    for (let s = 1; s <= 8; s++) { c.manifold(manifold(T0), CFG); c.tique(T0 + s * 1000); }
    expect(c.estado(T0 + 8000).estanqueidade.semLeitura).toBe(true);
    c.manifold(manifold(T0 + 8000), CFG);
    expect(c.estado(T0 + 8000).estanqueidade).toMatchObject({ semLeitura: false, falhas: 1, falhaMs: 8000 });
  });

  it('o vacuômetro alimenta o teste de vácuo', () => {
    const { c } = novo();
    c.vacuometro(vacuo(T0, 400));
    c.receber(cmd({ teste: 'vacuo' }), T0);
    c.vacuometro(vacuo(T0 + 1000, 950));
    expect(c.estado(T0 + 1000).vacuo).toMatchObject({ estado: 'rodando', inicial: 400, atual: 950 });
  });

  it('vacuômetro mandando só temperatura conta como falta de leitura', () => {
    const { c } = novo();
    c.vacuometro(vacuo(T0, 400));
    c.receber(cmd({ teste: 'vacuo' }), T0);
    for (let s = 1; s <= 8; s++) c.vacuometro({ ...vacuo(T0 + s * 1000, 400), quandoVacuo: T0 });
    c.tique(T0 + 8000);
    expect(c.estado(T0 + 8000).vacuo.semLeitura).toBe(true);
  });

  it('outra máquina com o mesmo defeito alarma de novo; reconexão sozinha não', () => {
    const { c } = novo();
    const alarmes = () => c.estado(T0).eventos.filter((e) => e.chave === 'hpMax').length;
    c.manifold(manifold(T0, 460), CFG);
    c.manifold({ ...manifold(T0, 460), estado: 'erro', reconectando: true }, CFG);
    c.manifold(manifold(T0 + 1000, 460), CFG);
    expect(alarmes()).toBe(1);
    c.manifold({ ...manifold(T0, 460), estado: 'parado' }, CFG);
    c.manifold(manifold(T0 + 2000, 470), CFG);
    expect(alarmes()).toBe(2);
  });

  it('o comando de iniciar leva os ajustes: começa do lado certo mesmo se a outra mensagem atrasar', () => {
    const { c } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(cmd({ ajustes: { ...AJUSTES_PADRAO, estanqLado: 'LP' } }), T0);
    expect(c.estado(T0)).toMatchObject({ estanqueidade: { inicial: 120, canal: 'lp' }, ajustes: { estanqLado: 'LP' } });
  });

  it('ajuste atrasado vale (o relógio é o dono), mas um mais velho não desfaz o mais novo', () => {
    const { c } = novo();
    const ajuste = (id: string, t: number, hpMax: number) => cmd({ id, t, tipo: 'ajustes', ajustes: { ...AJUSTES_PADRAO, hpMax } });
    c.receber(ajuste('x', T0, 500), T0 + 20_000);
    expect(c.estado(T0).ajustes.hpMax).toBe(500);
    c.receber(ajuste('y', T0 - 5000, 400), T0 + 21_000);
    expect(c.estado(T0).ajustes.hpMax).toBe(500);
  });

  it('comando repetido age uma vez só, também depois de reabrir o app', () => {
    const { c, guardar } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(cmd({}), T0);
    c.receber(cmd({ id: 'b', acao: 'zerar' }), T0 + 1000);
    c.manifold(manifold(T0 + 1000), CFG);
    c.receber(cmd({}), T0 + 1000);
    expect(c.estado(T0 + 1000).estanqueidade.estado).toBe('pronto');
    expect(c.estado(T0 + 1000).ultimoComando).toEqual({ id: 'b', ok: true });
    const { c: d } = novo(guardar.mock.calls.at(-1)![0]);
    d.manifold(manifold(T0 + 2000), CFG);
    d.receber(cmd({}), T0 + 2000);
    expect(d.estado(T0 + 2000).estanqueidade.estado).toBe('pronto');
  });

  it('repetir o mesmo início não recomeça o teste e mantém a confirmação', () => {
    const { c } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(cmd({}), T0);
    const antes = c.estado(T0 + 3000);
    c.receber(cmd({}), T0 + 3000);
    expect(c.estado(T0 + 3000)).toEqual(antes);
  });

  it.each(['iniciar', 'zerar'] as const)('comando atrasado (%s) não muda nada', (acao) => {
    const { c } = novo();
    c.manifold(manifold(T0), CFG);
    if (acao === 'zerar') c.receber(cmd({ id: 'i' }), T0);
    c.manifold(manifold(T0 + 6_001), CFG);
    const antes = c.estado(T0 + 6_001).estanqueidade;
    c.receber(cmd({ acao }), T0 + 6_001);
    expect(c.estado(T0 + 6_001).estanqueidade).toEqual(antes);
    expect(c.estado(T0 + 6_001).ultimoComando).toEqual({ id: 'a', ok: false, motivo: 'Comando atrasado' });
  });

  it('o celular recusa antes de o relógio desistir de esperar (8 s)', () => {
    expect(COMANDO_VELHO_MS).toBeLessThan(8_000);
  });

  it('vacuômetro ligado mas acima da faixa: diz isso, e não que falta leitura', () => {
    const { c } = novo();
    c.vacuometro(vacuo(T0, null));
    c.receber(cmd({ teste: 'vacuo' }), T0);
    expect(c.estado(T0).ultimoComando).toEqual({ id: 'a', ok: false, motivo: 'Vácuo acima da faixa do vacuômetro' });
  });

  it('recusa com o motivo quando não há leitura', () => {
    const { c } = novo();
    c.receber(cmd({}), T0);
    expect(c.estado(T0).ultimoComando).toEqual({ id: 'a', ok: false, motivo: 'Sem leitura de pressão' });
  });

  it.each(['', 'x', 'null', '7', '[]', cmd({ teste: 'outro' as never }), cmd({ acao: 'explodir' as never }), cmd({ id: undefined }), cmd({ t: 'ontem' as never }),
    JSON.stringify({ id: 'z', t: T0, tipo: 'ajustes', ajustes: { ...AJUSTES_PADRAO, estanqDuracaoMin: 0 } }),
    JSON.stringify({ id: 'z', t: T0, tipo: 'ajustes', ajustes: { hpMax: 10 } })])('ignora comando inválido (%s)', (json) => {
    const { c } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(json, T0);
    expect(c.estado(T0)).toMatchObject({ ultimoComando: null, ajustes: AJUSTES_PADRAO, estanqueidade: { estado: 'pronto' } });
  });

  it('ajustes do relógio valem na hora e ficam guardados', () => {
    const { c, guardar } = novo();
    const ajustes = { ...AJUSTES_PADRAO, hpMax: 250 };
    c.receber(JSON.stringify({ id: 'z', t: T0, tipo: 'ajustes', ajustes }), T0);
    c.manifold(manifold(T0), CFG);
    expect(c.estado(T0).ajustes).toEqual(ajustes);
    expect(c.estado(T0).eventos[0].chave).toBe('hpMax');
    expect(novo(guardar.mock.calls.at(-1)![0]).c.estado(T0).ajustes).toEqual(ajustes);
  });

  it('grava a cada mudança e, rodando, a cada 10 s, não a cada leitura', () => {
    const { c, guardar } = novo();
    c.manifold(manifold(T0), CFG);
    expect(guardar).not.toHaveBeenCalled();
    c.receber(cmd({}), T0);
    expect(guardar).toHaveBeenCalledTimes(1);
    for (let s = 1; s <= 30; s++) { c.manifold(manifold(T0 + s * 1000), CFG); c.tique(T0 + s * 1000); }
    expect(guardar).toHaveBeenCalledTimes(4);
    c.receber(cmd({ id: 'p', t: T0 + 30_000, acao: 'pausar' }), T0 + 30_500);
    expect(guardar).toHaveBeenCalledTimes(5);
    for (let s = 31; s <= 60; s++) { c.manifold(manifold(T0 + s * 1000), CFG); c.tique(T0 + s * 1000); }
    expect(guardar).toHaveBeenCalledTimes(5);
  });

  it('falta de espaço para gravar não derruba o teste', () => {
    const c = new ControleTestes(() => { throw new Error('cheio'); }, null);
    c.manifold(manifold(T0), CFG);
    expect(() => c.receber(cmd({}), T0)).not.toThrow();
    expect(c.estado(T0).estanqueidade.estado).toBe('rodando');
  });

  it('retoma o teste guardado; guardado estragado começa do zero', () => {
    const { c, guardar } = novo();
    c.manifold(manifold(T0), CFG);
    c.receber(cmd({}), T0);
    expect(novo(guardar.mock.calls[0][0]).c.estado(T0 + 1000).estanqueidade).toMatchObject({ estado: 'rodando', inicial: 300 });
    for (const g of ['', '{', 'null', '{"motor":5,"ids":3,"ajustes":[]}']) expect(novo(g).c.estado(T0).ajustes).toEqual(AJUSTES_PADRAO);
  });

  it('o pacote com dois testes e dez eventos continua pequeno', () => {
    const { c } = novo();
    c.manifold(manifold(T0, 300.123456), CFG);
    c.vacuometro(vacuo(T0, 400));
    c.receber(cmd({}), T0);
    c.receber(cmd({ id: 'b', teste: 'vacuo' }), T0);
    for (let i = 1; i <= 30; i++) c.manifold(manifold(T0 + i * 60_000, i % 2 ? 500 : 300), CFG);
    const testes = c.estado(T0 + 30 * 60_000);
    expect(testes.eventos).toHaveLength(10);
    const p = pacoteRelogio(manifold(T0 + 30 * 60_000), vacuo(T0 + 30 * 60_000, 400), CFG, T0 + 30 * 60_000, false, testes);
    expect(p.testes).toEqual(testes);
    expect(p.v).toBe(1);
    expect(JSON.stringify(p).length).toBeLessThan(8000);
  });

  it('teste rodando com o instrumento caído continua mandando a cada segundo', () => {
    expect(intervaloEnvio(temInstrumento(null, null, true), false, 0)).toBe(1000);
    expect(intervaloEnvio(temInstrumento(null, null, false), false, 0)).toBe(3000);
  });
});
