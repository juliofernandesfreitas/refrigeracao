import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEM_ESTATISTICA, lerQuadros, montarQuadro } from '../src/bluetooth/cms061';
import { Gravador, type Gravacao } from '../src/core/gravacao';
import { Acompanhante, codigoNoTexto, type Leitor, type Recebidas } from '../src/transmissao/acompanhar';
import { linkDe, novoCodigo } from '../src/transmissao/link';
import { pacoteTransmissao, type Instrumentos } from '../src/transmissao/pacote';

const T0 = 1_800_000_000_000;
const H = 3600_000;
const ok = { erro: null, reconectando: false } as const;
const alicate = lerQuadros(montarQuadro({ funcao: 3, contagem: 1234, casas: 2 }))[0];
const instrumentos = (quando: number): Instrumentos => ({
  manifold: { ...ok, quando, estado: 'lendo', aparelho: 'AA:BB:CC', leitura: { pBaixa: 118.64, pAlta: 336.27, tBaixa: 9.55, tAlta: 38.04, fluido: 'R410A' } },
  vacuometro: { ...ok, quando, quandoVacuo: quando, estado: 'lendo', aparelho: 'T552', leitura: { microns: 912.4, tAr: 30, tAgua: -16, deltaT: -46, bateria: 60 } },
  alicate: { ...ok, quando, estado: 'lendo', leitura: alicate, aparelhos: [], falta: null }, estatistica: SEM_ESTATISTICA,
});
const cfg = { fluido: 'R22', altitude: 760 };
const pacote = (em: number, quando = em) => ({ em, json: JSON.stringify(pacoteTransmissao(instrumentos(quando), cfg, em)) });

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(T0); });
afterEach(() => { vi.useRealTimers(); });

/** `diferenca`: quanto o relógio deste celular está atrasado em relação ao servidor. */
async function montar(diferenca = 0) {
  let f: Parameters<Leitor['ouvir']>[1] | null = null;
  const soltou = vi.fn(), reconectar = vi.fn();
  const entregas: (Recebidas | null)[] = [];
  const a = new Acompanhante({
    leitor: async () => ({ agora: () => Date.now() + diferenca, reconectar, ouvir: (_c, x) => { f = x; x.conexao(true); return soltou; } }),
    entregar: (r) => { entregas.push(r); }, aoMudar: () => undefined,
  });
  await a.iniciar('A'.repeat(22));
  return { a, soltou, reconectar, entregas, ultima: () => entregas.at(-1), dados: (leitura: unknown, expira = T0 + diferenca + H) => f!.dados({ expira, leitura }), fim: () => f!.fim() };
}

describe('achar o código', () => {
  it('no link, na mensagem inteira e sozinho', () => {
    const c = novoCodigo(), l = linkDe(c, 'https://x.app');
    for (const t of [l, `Acompanhe as leituras ao vivo: ${l}`, `${l}\nabre aí`, ` ${c} `]) expect(codigoNoTexto(t)).toBe(c);
  });
  it('recusa o que não é', () => {
    for (const t of ['', 'oi', 'https://x.app/acompanhar.html', `https://x.app/#${'A'.repeat(30)}`, 'https://x.app/#../tecnicos']) expect(codigoNoTexto(t)).toBeNull();
  });
});

describe('leituras de outro celular', () => {
  it('chegam como o instrumento mandou, sem arredondar, com o gás e a altitude de lá', async () => {
    const m = await montar();
    m.dados(pacote(T0));
    expect(m.ultima()).toEqual({
      manifold: { estado: 'lendo', quando: T0, leitura: instrumentos(T0).manifold!.leitura },
      vacuometro: { estado: 'lendo', quando: T0, leitura: instrumentos(T0).vacuometro!.leitura },
      alicate: { estado: 'lendo', quando: T0, leitura: alicate }, altitude: 760,
    });
    expect(m.a.estado()).toMatchObject({ fase: 'ativa', conectado: true, atraso: null });
  });
  it('fluido escolhido à mão lá vale aqui', async () => {
    const m = await montar();
    m.dados({ em: T0, json: JSON.stringify(pacoteTransmissao(instrumentos(T0), { fluido: 'R404A', fluidoManual: true, altitude: 0 }, T0)) });
    expect(m.ultima()!.manifold).toMatchObject({ leitura: { fluido: 'R404A' } });
  });
  it('cabe folgado no limite das regras do banco', () => {
    expect(pacote(T0).json.length).toBeLessThan(2500);
    expect(pacote(T0).json).not.toContain('AA:BB');
  });
  it('relógio dos celulares diferente não muda a idade', async () => {
    const m = await montar(90_000);
    m.dados(pacote(T0 + 90_000 - 2000));
    expect(m.ultima()!.manifold).toMatchObject({ estado: 'lendo', quando: T0 - 2000 });
  });
  it('sem medição nova: avisa depois de 6 s e tira o valor depois de 15 s, mesmo com o outro celular no ar', async () => {
    const m = await montar();
    m.dados(pacote(T0));
    vi.setSystemTime(T0 + 9000);
    m.dados(pacote(T0 + 9000, T0));
    expect(m.a.estado().atraso).toBe(9000);
    expect(m.ultima()!.manifold.estado).toBe('lendo');
    vi.setSystemTime(T0 + 15_500);
    m.a.passo();
    expect(m.ultima()!.manifold).toEqual({ estado: 'sem' });
    vi.setSystemTime(T0 + 17_000);
    m.dados(pacote(T0 + 17_000));
    expect(m.a.estado().atraso).toBeNull();
    expect(m.ultima()!.manifold.estado).toBe('lendo');
  });
  it('nada chega há mais de 14 s: religa a conexão daqui, e de novo só depois de outros 14 s', async () => {
    const m = await montar();
    m.dados(pacote(T0));
    for (let s = 1; s <= 14; s++) { vi.setSystemTime(T0 + s * 1000); m.a.passo(); }
    expect(m.reconectar).not.toHaveBeenCalled();
    for (let s = 15; s <= 28; s++) { vi.setSystemTime(T0 + s * 1000); m.a.passo(); }
    expect(m.reconectar).toHaveBeenCalledOnce();
    expect(m.a.estado().fase).toBe('ativa');
  });
  it('a mesma medição não vira outra: o objeto entregue é o mesmo até chegar uma nova', async () => {
    const m = await montar();
    m.dados(pacote(T0));
    m.a.passo();
    const [x, y] = m.entregas.slice(-2).map((r) => (r!.manifold as { leitura: unknown }).leitura);
    expect(x).toBe(y);
  });
  it('desligado lá some na hora', async () => {
    const m = await montar();
    m.dados(pacote(T0));
    m.dados({ em: T0 + 500, json: '{"v":1}' });
    expect(m.ultima()!.manifold).toEqual({ estado: 'parado' });
  });
  it('encerrou, venceu ou parou: devolve as telas e solta a conexão', async () => {
    const encerrar = [(m: Awaited<ReturnType<typeof montar>>) => m.fim(), (m: Awaited<ReturnType<typeof montar>>) => { vi.setSystemTime(T0 + H); m.a.passo(); }, (m: Awaited<ReturnType<typeof montar>>) => m.a.parar()];
    for (const f of encerrar) {
      vi.setSystemTime(T0);
      const m = await montar();
      m.dados(pacote(T0));
      f(m);
      expect(m.ultima()).toBeNull();
      expect(m.soltou).toHaveBeenCalledOnce();
      expect(m.a.estado().fase).toBe('parada');
      const n = m.entregas.length;
      m.dados(pacote(T0 + 1000));
      expect(m.entregas.length).toBe(n);
    }
  });
  it('link que não abre e servidor mudo dizem o motivo', async () => {
    const m = await montar();
    m.fim();
    expect(m.a.estado().erro).toMatch(/não abre/);
    const n = await montar();
    await vi.advanceTimersByTimeAsync(15_001);
    expect(n.a.estado()).toMatchObject({ fase: 'parada' });
    expect(n.a.estado().erro).toMatch(/internet/);
  });
  it('outro celular com o app antigo: pede para atualizar em vez de mostrar pela metade', async () => {
    const m = await montar();
    m.dados({ em: T0, json: '{"v":1,"manifold":{"conectado":true,"pBaixa":1,"idadeMs":0}}' });
    expect(m.a.estado().erro).toMatch(/app antigo/);
  });
  it('conteúdo estranho não passa para as telas', async () => {
    const m = await montar();
    m.dados({ em: T0, json: JSON.stringify({ v: 1, manifold: { idadeMs: 0 }, alicate: { idadeMs: 0 }, bruto: { altitude: 'x', manifold: { pBaixa: '9', pAlta: 1e999, fluido: { a: 1 } }, alicate: { funcao: '__proto__', fator: 0, casas: 99, texto: 5 } } }) });
    expect(m.ultima()!.manifold).toMatchObject({ leitura: { pBaixa: null, pAlta: null, fluido: null } });
    expect(m.ultima()!.alicate).toMatchObject({ leitura: { funcao: 'outra', fator: 1, casas: 7, texto: '—', valor: null } });
    expect(m.ultima()!.altitude).toBeNull();
  });
});

it('a gravação das leituras de outro celular fica marcada; a dos instrumentos daqui, não', () => {
  let fora = true;
  const salvas: Gravacao[] = [];
  let t = T0;
  const g = new Gravador({ agora: () => t, deOutroCelular: () => fora, aoFechar: (x) => { salvas.push(x); } });
  const gravar = () => { for (let i = 0; i < 12; i++) { t += 1000; g.manifold({ estado: 'lendo', reconectando: false, leitura: { pBaixa: 1, pAlta: 2, tBaixa: 3, tAlta: 4, fluido: null } }); } g.manifold({ estado: 'parado', reconectando: false, leitura: null }); };
  gravar();
  fora = false;
  gravar();
  expect(salvas.map((x) => x.deOutroCelular)).toEqual([true, undefined]);
});
