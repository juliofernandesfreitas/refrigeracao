import { describe, expect, it } from 'vitest';
import { BARRA_PADRAO, MAX_ATALHOS, alternarAtalho, lerBarra, moverAtalho } from '../src/ui/barra';

describe('barra de atalhos', () => {
  it('sem nada guardado, ou guardado estragado, usa o padrão', () => {
    expect(lerBarra(null)).toEqual(BARRA_PADRAO);
    expect(lerBarra('{quebrado')).toEqual(BARRA_PADRAO);
    expect(lerBarra(JSON.stringify({ estilo: 'roxo', atalhos: [] }))).toEqual(BARRA_PADRAO);
  });

  it('descarta atalho desconhecido, repetido ou a mais', () => {
    const b = lerBarra(JSON.stringify({ estilo: 'bolha', atalhos: ['vet', 'xyz', 'vet', 'pt', 'diag', 'linha', 'faixas'] }));
    expect(b.estilo).toBe('bolha');
    expect(b.atalhos).toEqual(['vet', 'pt', 'diag', 'linha']);
    expect(b.atalhos.length).toBe(MAX_ATALHOS);
  });

  it('liga e desliga atalho sem esvaziar nem passar do máximo', () => {
    expect(alternarAtalho(['diag'], 'diag')).toEqual(['diag']);
    expect(alternarAtalho(['diag', 'pt'], 'pt')).toEqual(['diag']);
    expect(alternarAtalho(['diag'], 'vet')).toEqual(['diag', 'vet']);
    expect(alternarAtalho(['diag', 'pt', 'estatica', 'vet'], 'linha')).toEqual(['diag', 'pt', 'estatica', 'vet']);
  });

  it('muda a ordem sem sair das pontas', () => {
    expect(moverAtalho(['diag', 'pt', 'vet'], 'vet', -1)).toEqual(['diag', 'vet', 'pt']);
    expect(moverAtalho(['diag', 'pt'], 'diag', -1)).toEqual(['diag', 'pt']);
    expect(moverAtalho(['diag', 'pt'], 'pt', 1)).toEqual(['diag', 'pt']);
  });
});
