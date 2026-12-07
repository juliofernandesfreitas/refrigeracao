import { describe, expect, it } from 'vitest';
import { limparEstadoPreso, type HistoricoLike } from '../src/ui/historico';

/** Histórico de navegador mínimo: pilha de estados, posição atual e o mesmo que uma recarga faz (a pilha sobrevive, a memória do app não). */
function navegadorFalso() {
  const pilha: unknown[] = [null];
  let pos = 0;
  const h: HistoricoLike & { voltar(): unknown } = {
    get state() { return pilha[pos]; },
    replaceState(d) { pilha[pos] = d; },
    voltar() { if (pos > 0) pos--; return pilha[pos]; },
  };
  const empurrar = (d: unknown) => { pilha.splice(pos + 1); pilha.push(d); pos++; };
  return { h, empurrar };
}

describe('estado preso no histórico depois de recarregar', () => {
  it('sem limpar: Voltar de qualquer subtela cai em Atualizações (o bug)', () => {
    const { h, empurrar } = navegadorFalso();
    empurrar({ sub: 'atualizacoes', nivel: 1 }); // Mais › Atualizações
    // "Atualizar agora" recarrega a página: o app nasce em Mais, mas o estado da entrada continua {sub:'atualizacoes'}.
    empurrar({ sub: 'sobre', nivel: 2 });        // abre qualquer outra subtela (nível calculado em cima do estado velho)
    expect((h.voltar() as { sub: string }).sub).toBe('atualizacoes'); // popstate → setSub('atualizacoes')
  });

  it('limpando ao abrir o app: Voltar volta ao menu Mais', () => {
    const { h, empurrar } = navegadorFalso();
    empurrar({ sub: 'atualizacoes', nivel: 1 });
    expect(limparEstadoPreso(h)).toBe(true);     // app reabriu
    empurrar({ sub: 'sobre', nivel: 1 });        // agora o nível parte de 0
    expect(h.voltar()).toBe(null);               // popstate → sub = null (menu Mais)
  });

  it('não mexe numa entrada limpa', () => {
    const { h } = navegadorFalso();
    expect(limparEstadoPreso(h)).toBe(false);
    expect(h.state).toBe(null);
  });

  it('também solta o Resultado preso', () => {
    const { h, empurrar } = navegadorFalso();
    empurrar({ resultado: true });
    expect(limparEstadoPreso(h)).toBe(true);
    expect(h.state).toBe(null);
  });

  it('também solta a ficha de equipamento presa', () => {
    const { h, empurrar } = navegadorFalso();
    empurrar({ equip: 'e1' });
    expect(limparEstadoPreso(h)).toBe(true);
    expect(h.state).toBe(null);
  });

  it('preserva estados que não são do app (outras bibliotecas)', () => {
    const { h, empurrar } = navegadorFalso();
    empurrar({ outra: 1 });
    expect(limparEstadoPreso(h)).toBe(false);
    expect(h.state).toEqual({ outra: 1 });
  });
});
