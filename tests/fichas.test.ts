import { describe, expect, it } from 'vitest';
import { CONSULTA_COM_CONTEXTO, FICHAS_APARELHOS, FICHAS_CONSULTA, FICHAS_DIAG, FICHAS_SERVICO, linhaDeContexto } from '../src/ui/fichas';

const valores = { fluido: 'R-410A', sistema: 'AC capilar', unidade: 'psig', altitude: '760 m' };

describe('fichas das abas', () => {
  it('cada aba abre na ficha esperada e não repete ficha', () => {
    expect(FICHAS_DIAG[0].id).toBe('leituras');
    expect(FICHAS_CONSULTA[0].id).toBe('pt');
    expect(FICHAS_APARELHOS[0].id).toBe('vivo');
    expect(FICHAS_SERVICO[0].id).toBe('agenda');
    expect(FICHAS_SERVICO.map((f) => f.id)).toContain('equipamentos');
    for (const lista of [FICHAS_DIAG, FICHAS_CONSULTA, FICHAS_APARELHOS, FICHAS_SERVICO]) {
      expect(new Set(lista.map((f) => f.id)).size).toBe(lista.length);
    }
  });

  it('o contexto só vale nas consultas que usam fluido, unidade e altitude', () => {
    expect(CONSULTA_COM_CONTEXTO).toContain('pt');
    expect(CONSULTA_COM_CONTEXTO).not.toContain('vinhos');
    expect(CONSULTA_COM_CONTEXTO.every((f) => FICHAS_CONSULTA.some((x) => x.id === f))).toBe(true);
  });
});

describe('linha de contexto do topo', () => {
  const todos = ['fluido', 'sistema', 'unidade', 'altitude'];
  it('junta os quatro indicadores com " · "', () => {
    expect(linhaDeContexto(todos, valores, true)).toBe('R-410A · AC capilar · psig · 760 m');
  });
  it('fora do Diagnóstico o sistema não aparece', () => {
    expect(linhaDeContexto(todos, valores, false)).toBe('R-410A · psig · 760 m');
  });
  it('respeita o que foi desligado em Aparência e fica vazia sem nada', () => {
    expect(linhaDeContexto(['altitude', 'fluido'], valores, true)).toBe('R-410A · 760 m');
    expect(linhaDeContexto([], valores, true)).toBe('');
  });
});

describe('ficha Equalizar', () => {
  it('fica no Diagnóstico depois de Leituras e Estática', () => {
    expect(FICHAS_DIAG.map((f) => f.id)).toEqual(['leituras', 'estatica', 'equalizar']);
  });
});
