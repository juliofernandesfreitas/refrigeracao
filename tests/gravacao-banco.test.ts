import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { datalogDaGravacao, type Gravacao } from '../src/core/gravacao';
import {
  CHAVE_ATUAL_ANTIGA, CHAVE_LISTA_ANTIGA, abrirBanco, bancoIndexedDB, bancoLocalStorage, memoria, type Banco,
} from '../src/ui/gravacoesBanco';

const grav = (id: string, inicio: number, n = 3): Gravacao => ({
  id, inicio, fim: null, passo: 1, fluido: 'R404A', obs: '',
  manifold: Array.from({ length: n }, (_, i) => [i, 60 + i, 250, 8, 40] as [number, number, number, number, number]),
  vacuometro: [], avisos: [{ t: 300, itens: [{ nivel: 'ok', instrumento: 'manifold', texto: 'tudo certo' }] }], camara: [[1, -2]],
});

function armazenamento(inicial: Record<string, string> = {}) {
  const m = new Map(Object.entries(inicial));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
    mapa: m,
  };
}

/** O mesmo roteiro serve para os três bancos. */
function roteiro(nome: string, abrir: () => Promise<Banco>) {
  describe(nome, () => {
    it('guarda, lista da mais nova para a mais antiga, troca pelo id e apaga', async () => {
      const b = await abrir();
      expect(await b.listar()).toEqual([]);
      await b.gravar(grav('a', 1));
      await b.gravar(grav('b', 2));
      expect((await b.listar()).map((g) => g.id)).toEqual(['b', 'a']);
      await b.gravar({ ...grav('a', 1), obs: 'padaria' });
      const lista = await b.listar();
      expect(lista).toHaveLength(2);
      expect(lista.find((g) => g.id === 'a')!.obs).toBe('padaria');
      expect(lista.find((g) => g.id === 'a')!.camara).toEqual([[1, -2]]);
      await b.apagar('b');
      expect((await b.listar()).map((g) => g.id)).toEqual(['a']);
    });

    it('guarda a gravação em andamento e a apaga', async () => {
      const b = await abrir();
      expect(await b.lerAtual()).toBeNull();
      await b.gravarAtual(grav('x', 5));
      expect((await b.lerAtual())!.id).toBe('x');
      await b.gravarAtual(null);
      expect(await b.lerAtual()).toBeNull();
    });
  });
}

roteiro('banco IndexedDB', () => bancoIndexedDB(new IDBFactory()));
roteiro('banco localStorage (sem IndexedDB)', async () => bancoLocalStorage(armazenamento()));
roteiro('banco na memória', async () => memoria());

describe('IndexedDB com datalog grande', () => {
  it('guarda e devolve uma gravação de 2 horas inteira, sem perder segundos', async () => {
    const b = await bancoIndexedDB(new IDBFactory());
    await b.gravar(grav('longa', 1, 7200));
    const volta = (await b.listar())[0];
    expect(volta.manifold).toHaveLength(7200);
    expect(datalogDaGravacao(volta)).toHaveLength(7200);
  });
});

describe('abrir o banco', () => {
  it('passa para o IndexedDB o que a versão antiga deixou no localStorage e apaga lá', async () => {
    const arm = armazenamento({
      [CHAVE_LISTA_ANTIGA]: JSON.stringify([{ ...grav('velha', 10), passo: 5, camara: undefined }]),
      [CHAVE_ATUAL_ANTIGA]: JSON.stringify(grav('aberta', 20)),
    });
    const b = await abrirBanco(new IDBFactory(), arm);
    expect((await b.listar()).map((g) => g.id)).toEqual(['velha']);
    expect((await b.listar())[0].camara).toEqual([]);
    expect((await b.lerAtual())!.id).toBe('aberta');
    expect(arm.mapa.has(CHAVE_LISTA_ANTIGA)).toBe(false);
    expect(arm.mapa.has(CHAVE_ATUAL_ANTIGA)).toBe(false);
  });

  it('sem IndexedDB usa o localStorage; sem nenhum dos dois, a memória', async () => {
    const arm = armazenamento();
    const b = await abrirBanco(null, arm);
    await b.gravar(grav('a', 1));
    expect(arm.mapa.has(CHAVE_LISTA_ANTIGA)).toBe(true);
    const m = await abrirBanco(null, null);
    await m.gravar(grav('b', 2));
    expect((await m.listar()).map((g) => g.id)).toEqual(['b']);
  });
});
