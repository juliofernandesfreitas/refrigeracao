import { describe, expect, it } from 'vitest';
import { VigiaInstrumento, juntarQuedas, lerQuedasDoRelogio, quedasEmCsv, resumoQuedas, type Queda } from '../src/relogio/quedas';

const T0 = 1_796_700_000_000;
const q = (n: number, segundos: number, trecho: Queda['trecho'] = 'celular-relogio'): Queda =>
  ({ id: `r-${n}`, trecho, caminho: 'bluetooth', inicio: T0 + n * 60_000, fim: T0 + n * 60_000 + segundos * 1000 });

describe('registro das quedas', () => {
  it('não repete a mesma queda', () => {
    expect(juntarQuedas([q(1, 10)], [q(1, 10), q(2, 5)]).map((x) => x.id)).toEqual(['r-2', 'r-1']);
  });

  it('guarda as 500 mais novas', () => {
    const r = juntarQuedas([], Array.from({ length: 501 }, (_, n) => q(n, 5)));
    expect(r).toHaveLength(500);
    expect(r[0].id).toBe('r-500');
    expect(r.at(-1)!.id).toBe('r-1');
  });

  it('soma por trecho, só do período pedido', () => {
    const lista = [q(1, 10), q(2, 30), q(3, 7, 'instrumento-celular')];
    expect(resumoQuedas(lista, T0)).toEqual([
      { trecho: 'instrumento-celular', vezes: 1, totalMs: 7000, maiorMs: 7000 },
      { trecho: 'celular-relogio', vezes: 2, totalMs: 40000, maiorMs: 30000 },
    ]);
    expect(resumoQuedas(lista, T0 + 3 * 60_000)).toEqual([{ trecho: 'instrumento-celular', vezes: 1, totalMs: 7000, maiorMs: 7000 }]);
  });

  it('planilha com cabeçalho e uma linha por queda', () => {
    const linhas = quedasEmCsv([q(1, 10), { ...q(2, 5, 'instrumento-celular'), aparelho: 'manifold' }]).trim().split('\r\n');
    expect(linhas).toHaveLength(3);
    expect(linhas[0]).toContain('Trecho;Caminho;Aparelho;Início;Fim;Duração (s)');
    expect(linhas[1]).toMatch(/^Celular → relógio;Bluetooth;;.*;10$/);
    expect(linhas[2]).toMatch(/^Instrumento → celular;Bluetooth;Manifold;.*;5$/);
  });
});

describe('quedas vindas do relógio', () => {
  it('lê as válidas e larga as estragadas', () => {
    const json = JSON.stringify({ quedas: [
      { id: 'r-1', caminho: 'internet', inicio: T0, fim: T0 + 20_000 },
      { id: 'r-2', caminho: 'fio', inicio: T0, fim: T0 + 1 },
      { id: 'r-3', caminho: 'bluetooth', inicio: T0, fim: T0 },
      null,
    ] });
    expect(lerQuedasDoRelogio(json)).toEqual([{ id: 'r-1', trecho: 'celular-relogio', caminho: 'internet', inicio: T0, fim: T0 + 20_000 }]);
    expect(lerQuedasDoRelogio('{quebrado')).toEqual([]);
  });
});

describe('queda entre o instrumento e o celular', () => {
  const lendo = (s: number) => ({ estado: 'lendo' as const, quando: T0 + s * 1000 });

  it('leitura que some e volta vira uma queda', () => {
    const v = new VigiaInstrumento('manifold');
    expect(v.olhar(lendo(0))).toBeNull();
    expect(v.olhar(lendo(1))).toBeNull();
    expect(v.olhar({ estado: 'erro', quando: null })).toBeNull();
    expect(v.olhar(lendo(13))).toEqual({ id: `manifold-${T0 + 1000}`, trecho: 'instrumento-celular', caminho: 'bluetooth', aparelho: 'manifold', inicio: T0 + 1000, fim: T0 + 13_000 });
    expect(v.olhar(lendo(14))).toBeNull();
  });

  it('desconectar de propósito não é queda', () => {
    const v = new VigiaInstrumento('manifold');
    v.olhar(lendo(0));
    v.olhar({ estado: 'parado', quando: null });
    expect(v.olhar(lendo(60))).toBeNull();
  });

  it('parado mais de 2 h é instrumento desligado, não queda', () => {
    const v = new VigiaInstrumento('vacuometro');
    v.olhar(lendo(0));
    expect(v.olhar(lendo(2 * 3600 + 1))).toBeNull();
  });
});
