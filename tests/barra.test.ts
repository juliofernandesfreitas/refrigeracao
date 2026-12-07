import { describe, expect, it } from 'vitest';
import { ABAS, BARRA_PADRAO, lerBarra } from '../src/ui/barra';

describe('barra de baixo', () => {
  it('tem cinco abas fixas, sempre na mesma ordem', () => {
    expect(ABAS.map((a) => a.id)).toEqual(['diag', 'consulta', 'aparelhos', 'servico', 'ajustes']);
    expect(ABAS.map((a) => a.nome)).toEqual(['Diagnóstico', 'Consulta', 'Aparelhos', 'Serviço', 'Ajustes']);
  });

  it('sem nada guardado, ou guardado estragado, usa o padrão', () => {
    expect(lerBarra(null)).toEqual(BARRA_PADRAO);
    expect(lerBarra('{quebrado')).toEqual(BARRA_PADRAO);
    expect(lerBarra(JSON.stringify({ estilo: 'roxo' }))).toEqual(BARRA_PADRAO);
  });

  it('guarda só o estilo; a lista de atalhos das versões antigas é ignorada', () => {
    const b = lerBarra(JSON.stringify({ estilo: 'bolha', atalhos: ['vet', 'pt', 'diag'] }));
    expect(b).toEqual({ estilo: 'bolha' });
  });
});
