import { describe, expect, it } from 'vitest';
import { CABECALHO_PADRAO, alternarItem, lerCabecalho } from '../src/ui/cabecalho';
import { JANELA_SAIDA_MS, passoDoVoltar } from '../src/ui/saida';

describe('cabeçalho', () => {
  it('sem nada guardado, ou guardado estragado, usa o padrão (fixo, com tudo)', () => {
    expect(lerCabecalho(null)).toEqual(CABECALHO_PADRAO);
    expect(lerCabecalho('{quebrado')).toEqual(CABECALHO_PADRAO);
    expect(CABECALHO_PADRAO.fixo).toBe(true);
    expect(CABECALHO_PADRAO.itens).toEqual(['fluido', 'sistema', 'unidade', 'altitude']);
  });

  it('guarda fixo/rolável e os itens escolhidos, na ordem de sempre', () => {
    const c = lerCabecalho(JSON.stringify({ fixo: false, itens: ['altitude', 'fluido', 'xyz', 'fluido'] }));
    expect(c).toEqual({ fixo: false, itens: ['fluido', 'altitude'] });
  });

  it('aceita lista vazia (o título da tela sempre fica)', () => {
    expect(lerCabecalho(JSON.stringify({ fixo: true, itens: [] })).itens).toEqual([]);
  });

  it('liga e desliga um item sem bagunçar a ordem', () => {
    expect(alternarItem(['fluido', 'unidade'], 'sistema')).toEqual(['fluido', 'sistema', 'unidade']);
    expect(alternarItem(['fluido', 'sistema'], 'fluido')).toEqual(['sistema']);
  });
});

describe('saída segura', () => {
  it('1º Voltar avisa; o 2º dentro de 2 s confirma; depois de 2 s volta a avisar', () => {
    expect(passoDoVoltar(null, 10_000)).toBe('avisar');
    expect(passoDoVoltar(10_000, 10_000 + JANELA_SAIDA_MS)).toBe('confirmar');
    expect(passoDoVoltar(10_000, 10_000 + JANELA_SAIDA_MS + 1)).toBe('avisar');
  });
});
