import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEM_ESTATISTICA } from '../src/bluetooth/cms061';
import { codigoDoEndereco, codigoValido, linkDe, novoCodigo } from '../src/transmissao/link';
import { pacoteTransmissao } from '../src/transmissao/pacote';
import { Painel, tempo } from '../src/transmissao/pagina/estado';
import { Recusado, Transmissao, type Servidor } from '../src/transmissao/sessao';

const T0 = 1_800_000_000_000;
const H = 3600_000;
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(T0); });
afterEach(() => { vi.useRealTimers(); });

/** Servidor de mentira com um banco em memória, que confirma só com internet, como o de verdade. */
function montar(op: { rede?: boolean; autorizado?: boolean; diferenca?: number; guardado?: string } = {}) {
  let rede = op.rede ?? true;
  const banco = new Map<string, { dono: string; expira: number; leitura?: { em: number; json: string } }>();
  const conexao = new Set<(c: boolean) => void>();
  const espera: (() => void)[] = [];
  const comRede = () => (rede ? Promise.resolve() : new Promise<void>((ok) => espera.push(ok)));
  let recusar = false;
  const enviadas: number[] = [];
  const srv: Servidor = {
    entrar: async () => 'conta-1',
    ouvirConexao: (f) => { conexao.add(f); f(rede); return () => { conexao.delete(f); }; },
    agora: () => Date.now() + (op.diferenca ?? 0),
    criar: async (c, s) => { await comRede(); if (op.autorizado === false) throw new Recusado(); banco.set(c, s); },
    mandar: async (c, leitura) => { await comRede(); const s = banco.get(c); if (!s || recusar) throw new Recusado(); s.leitura = leitura; enviadas.push(leitura.em); },
    apagar: async (c) => { await comRede(); banco.delete(c); },
    desligar: vi.fn(), reconectar: vi.fn(),
  };
  let memoria = op.guardado ?? null;
  let ligado = true;
  const t = new Transmissao({
    servidor: async () => srv, pacote: () => ({ json: '{"v":1}', ligado }), aoMudar: () => undefined,
    memoria: { ler: () => memoria, gravar: (s) => { memoria = s; } },
  });
  return {
    t, srv, banco, enviadas, memoria: () => memoria, instrumento: (l: boolean) => { ligado = l; }, recusar: () => { recusar = true; },
    rede: (r: boolean) => { rede = r; conexao.forEach((f) => f(r)); if (r) espera.splice(0).forEach((f) => f()); },
    andar: async (s: number) => { for (let i = 0; i < s; i++) { await vi.advanceTimersByTimeAsync(1000); t.passo(true); await vi.advanceTimersByTimeAsync(0); } },
  };
}

describe('código e link da transmissão', () => {
  it('22 letras, sem repetir, e nunca termina em sinal que o WhatsApp corta', () => {
    const cs = Array.from({ length: 500 }, () => novoCodigo());
    expect(new Set(cs).size).toBe(500);
    for (const c of cs) { expect(codigoValido(c)).toBe(true); expect(c).toMatch(/[A-Za-z0-9]$/); }
  });
  it('o código vai depois do # e volta igual', () => {
    const c = novoCodigo();
    const l = new URL(linkDe(c, 'https://x.app'));
    expect(l.pathname + l.search).not.toContain(c);
    expect(codigoDoEndereco(l.hash)).toBe(c);
    expect(codigoDoEndereco('#../tecnicos')).toBeNull();
  });
});

describe('sessão do técnico', () => {
  it('abre com o prazo na hora do servidor e manda a cada segundo', async () => {
    const m = montar({ diferenca: 60_000 });
    await m.t.iniciar(2);
    const { codigo, expira, fase } = m.t.estado();
    expect(fase).toBe('ativa');
    expect(expira).toBe(T0 + 60_000 + 2 * H);
    expect(m.banco.get(codigo!)?.dono).toBe('conta-1');
    await m.andar(10);
    expect(m.enviadas.length).toBe(11);
    expect(m.enviadas[0]).toBe(T0 + 60_000);
  });
  it('sem instrumento, só um sinal de vida a cada 10 s', async () => {
    const m = montar();
    m.instrumento(false);
    await m.t.iniciar(1);
    await m.andar(20);
    expect(m.enviadas.length).toBe(3);
  });
  it('conta fora da lista: diz qual é a conta e não deixa nada guardado', async () => {
    const m = montar({ autorizado: false });
    await m.t.iniciar(1);
    expect(m.t.estado()).toMatchObject({ fase: 'parada', contaRecusada: 'conta-1' });
    expect(m.memoria()).toBeNull();
  });
  it('sem internet, desiste em 15 s sem criar sessão', async () => {
    const m = montar({ rede: false });
    void m.t.iniciar(1);
    await m.andar(16);
    expect(m.t.estado().fase).toBe('parada');
    expect(m.t.estado().erro).toMatch(/internet/);
    m.rede(true);
    await m.andar(1);
    expect(m.banco.size).toBe(0);
  });
  it('leituras sem internet não formam fila: ao voltar, vai a de agora', async () => {
    const m = montar();
    await m.t.iniciar(1);
    await m.andar(4);
    const antes = m.enviadas.length;
    m.rede(false);
    await m.andar(60);
    expect(m.enviadas.length).toBe(antes);
    m.rede(true);
    await m.andar(1);
    // Uma ao voltar e a do segundo seguinte; nenhuma medida enquanto estava sem internet.
    const novas = m.enviadas.slice(antes);
    expect(novas).toEqual([T0 + 64_000, T0 + 65_000]);
  });
  it('rede lenta: não espera a confirmação para mandar a próxima, e com ela entupida pula em vez de fazer fila', async () => {
    const m = montar();
    await m.t.iniciar(1);
    const confirmar: (() => void)[] = [];
    const saiu: number[] = [];
    m.srv.mandar = (_c, l) => { saiu.push(l.em); return new Promise((ok) => confirmar.push(ok)); };
    await m.andar(3);
    expect(saiu.length).toBe(3);
    await m.andar(5);
    expect(saiu.length).toBe(8);
    expect(m.srv.reconectar).not.toHaveBeenCalled();
    // Muda há mais de 8 s: religa e volta a mandar a de agora, sem esperar as que ficaram na conexão velha.
    await m.andar(2);
    expect(m.srv.reconectar).toHaveBeenCalledOnce();
    expect(saiu.at(-1)).toBe(Date.now());
  });
  it('medição nova sai na hora, até umas duas por segundo; sem novidade, repete a cada 2 s', async () => {
    const m = montar();
    await m.t.iniciar(1);
    await vi.advanceTimersByTimeAsync(0);
    const mandou = async (ms: number, passos: number, nova: boolean) => { const n = m.enviadas.length; for (let i = 0; i < passos; i++) { await vi.advanceTimersByTimeAsync(ms); m.t.passo(nova); } await vi.advanceTimersByTimeAsync(0); return m.enviadas.length - n; };
    expect(await mandou(200, 50, true)).toBe(25);
    expect(await mandou(500, 20, false)).toBe(5);
  });
  it('sem conexão, religa a cada 8 s em vez de esperar o Firebase', async () => {
    const m = montar();
    await m.t.iniciar(1);
    m.rede(false);
    await m.andar(25);
    expect(vi.mocked(m.srv.reconectar).mock.calls.length).toBe(4);
  });
  it('leituras que ficaram presas numa queda e voltam recusadas não encerram a transmissão', async () => {
    const m = montar();
    await m.t.iniciar(1);
    const recusar: (() => void)[] = [];
    const mandar = m.srv.mandar;
    m.srv.mandar = () => new Promise((_ok, falha) => recusar.push(() => falha(new Recusado())));
    await m.andar(6);
    m.rede(false);
    await m.andar(20);
    m.srv.mandar = mandar;
    m.rede(true);
    expect(recusar.length).toBeGreaterThan(3);
    recusar.forEach((f) => f());
    await m.andar(3);
    expect(m.t.estado().fase).toBe('ativa');
    expect(m.enviadas.at(-1)).toBe(Date.now());
  });
  it('encerrar sem internet fica pendente até o servidor confirmar', async () => {
    const m = montar();
    await m.t.iniciar(1);
    m.rede(false);
    void m.t.encerrar();
    await m.andar(30);
    expect(m.t.estado().fase).toBe('encerrando');
    expect(JSON.parse(m.memoria()!).encerrar).toBe(true);
    m.rede(true);
    await m.andar(1);
    expect(m.t.estado()).toMatchObject({ fase: 'parada', codigo: null });
    expect(m.t.estado().aviso).toMatch(/encerrada/);
    expect(m.banco.size).toBe(0);
    expect(m.memoria()).toBeNull();
    expect(m.srv.desligar).toHaveBeenCalled();
  });
  it('acabou o prazo: apaga sozinha', async () => {
    const m = montar();
    await m.t.iniciar(1);
    vi.setSystemTime(T0 + H + 1);
    await m.andar(1);
    expect(m.t.estado().fase).toBe('parada');
    expect(m.banco.size).toBe(0);
  });
  it('app reaberto: continua a que está no prazo e apaga a vencida ou a que faltou encerrar', async () => {
    const c = novoCodigo();
    const no = montar({ guardado: JSON.stringify({ codigo: c, expira: T0 + H, encerrar: false }) });
    no.banco.set(c, { dono: 'conta-1', expira: T0 + H });
    await no.t.retomar();
    expect(no.t.estado()).toMatchObject({ fase: 'ativa', codigo: c });
    for (const g of [{ expira: T0 - 1, encerrar: false }, { expira: T0 + H, encerrar: true }]) {
      const m = montar({ guardado: JSON.stringify({ codigo: c, ...g }) });
      m.banco.set(c, { dono: 'conta-1', expira: g.expira });
      await m.t.retomar();
      expect(m.t.estado().fase).toBe('parada');
      expect(m.banco.size).toBe(0);
    }
  });
  it('servidor recusando seguido: para e avisa', async () => {
    const m = montar();
    await m.t.iniciar(1);
    m.recusar();
    await m.andar(8);
    expect(m.t.estado()).toMatchObject({ fase: 'parada' });
    expect(m.t.estado().erro).toMatch(/parou de aceitar/);
  });
  it('cada transmissão tem um código novo', async () => {
    const m = montar();
    await m.t.iniciar(1);
    const a = m.t.estado().codigo;
    await m.t.encerrar();
    await m.t.iniciar(1);
    expect(m.t.estado().codigo).not.toBe(a);
  });
});

const base = { erro: null, reconectando: false } as const;
const instrumentos = (quando: number) => ({
  manifold: { ...base, quando, estado: 'lendo' as const, aparelho: 'AA:BB:CC', leitura: { pBaixa: 118.6, pAlta: 336.2, tBaixa: 9.5, tAlta: 38, fluido: 'R410A' } },
  vacuometro: { ...base, quando, quandoVacuo: quando - 1000, estado: 'lendo' as const, aparelho: 'T552', leitura: { microns: 900, tAr: 30, tAgua: -16, deltaT: -46, bateria: 60 } },
  alicate: null, estatistica: SEM_ESTATISTICA,
});
const cfg = { fluido: 'R22', altitude: 0 };

describe('o que vai ao visitante', () => {
  it('leva valores e idade, sem o endereço do aparelho', () => {
    const p = pacoteTransmissao(instrumentos(T0 - 500), cfg, T0);
    expect(p.manifold).toMatchObject({ pBaixa: 118.6, idadeMs: 500 });
    expect(p.vacuometro).toMatchObject({ micron: 900, idadeMs: 1500 });
    expect(JSON.stringify(p)).not.toContain('AA:BB');
    expect(p.alicate).toBeUndefined();
  });
  it('leitura velha vai sem valor e sem idade', () => {
    expect(pacoteTransmissao(instrumentos(T0 - 9000), cfg, T0).manifold).toEqual({ conectado: true });
  });
});

describe('leituras desatualizadas na página', () => {
  const chegar = (p: Painel, em: number, quando = em) => p.receber({ em, json: JSON.stringify(pacoteTransmissao(instrumentos(quando), cfg, em)) });
  it('viva até 6 s, atrasada até 15 s e depois sem valor, mesmo sem chegar nada', () => {
    const p = new Painel();
    chegar(p, T0);
    expect(p.retrato(T0 + 6000).manifold).toMatchObject({ frescor: 'viva' });
    expect(p.retrato(T0 + 6001).manifold).toMatchObject({ frescor: 'atrasada', dados: { pBaixa: 118.6 } });
    expect(p.retrato(T0 + 15_001).manifold).toMatchObject({ frescor: 'sem', dados: null, idade: 15_001 });
    expect(p.retrato(T0 + 30_001).semSinal).toBe(true);
  });
  it('celular mandando com o instrumento mudo: a idade é da medição, não do envio', () => {
    const p = new Painel();
    chegar(p, T0);
    for (let s = 2; s <= 20; s += 2) chegar(p, T0 + s * 1000, T0);
    const r = p.retrato(T0 + 20_000);
    expect(r.semSinal).toBe(false);
    expect(r.manifold).toMatchObject({ frescor: 'sem', dados: null });
  });
  it('instrumento desligado some na hora e não volta com o valor antigo', () => {
    const p = new Painel();
    chegar(p, T0);
    p.receber({ em: T0 + 1000, json: '{"v":1}' });
    expect(p.retrato(T0 + 1000).manifold.frescor).toBe('desligado');
    p.receber({ em: T0 + 2000, json: '{"v":1,"manifold":{"conectado":true}}' });
    expect(p.retrato(T0 + 2000).manifold).toMatchObject({ frescor: 'sem', dados: null });
  });
  it('ignora fora de ordem e conteúdo estragado', () => {
    const p = new Painel();
    chegar(p, T0 + 5000);
    p.receber({ em: T0, json: '{"v":1}' });
    for (const x of [null, 'x', { em: 1 }, { em: T0 + 9000, json: '{' }, { em: T0 + 9000, json: 'null' }]) p.receber(x);
    expect(p.retrato(T0 + 5000).manifold.frescor).toBe('viva');
  });
  it('tempo por extenso', () => {
    expect([tempo(4200), tempo(185_000), tempo(3_900_000)]).toEqual(['4 s', '3 min', '1 h 05 min']);
  });
});
