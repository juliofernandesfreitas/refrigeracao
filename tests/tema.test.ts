import { describe, expect, it } from 'vitest';
import { TEMAS, atributosDoTema, lerTema } from '../src/ui/tema';

describe('tema', () => {
  it('valor guardado desconhecido ou ausente volta para automático', () => {
    expect(lerTema(null)).toBe('auto');
    expect(lerTema('roxo')).toBe('auto');
    expect(lerTema('clean')).toBe('clean');
    expect(lerTema('new')).toBe('new');
  });

  it('cada tema vira os atributos certos no <html>', () => {
    expect(atributosDoTema('auto')).toEqual({ theme: null, visual: null });
    expect(atributosDoTema('claro')).toEqual({ theme: 'light', visual: null });
    expect(atributosDoTema('escuro')).toEqual({ theme: 'dark', visual: null });
    expect(atributosDoTema('clean')).toEqual({ theme: 'light', visual: 'clean' });
    expect(atributosDoTema('clean-escuro')).toEqual({ theme: 'dark', visual: 'clean' });
    expect(atributosDoTema('futuro')).toEqual({ theme: 'dark', visual: 'futuro' });
    expect(atributosDoTema('new')).toEqual({ theme: 'dark', visual: 'new' });
  });

  it('lista tem os temas antigos e o clean', () => {
    expect(TEMAS.map((t) => t.id)).toEqual(['auto', 'claro', 'escuro', 'clean', 'clean-escuro', 'futuro', 'new']);
    expect(TEMAS.find((t) => t.id === 'new')?.nome).toBe('New');
  });
});
