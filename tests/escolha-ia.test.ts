import { describe, expect, it } from 'vitest';
import { iaEmUso, lerGuardado } from '../src/foto/ia';

describe('escolha da IA que lê a foto', () => {
  it('padrão é o Claude, sem lista conhecida', () => {
    expect(lerGuardado(null)).toEqual({ escolhida: 'claude', ligadas: null });
    expect(lerGuardado('lixo')).toEqual({ escolhida: 'claude', ligadas: null });
  });

  it('ignora valores estranhos no que ficou guardado', () => {
    expect(lerGuardado('{"escolhida":"outra","ligadas":["gemini","x","claude"]}')).toEqual({ escolhida: 'claude', ligadas: ['claude', 'gemini'] });
  });

  it('usa a escolhida se estiver ligada; senão a primeira ligada', () => {
    expect(iaEmUso({ escolhida: 'gemini', ligadas: ['claude', 'gemini'] })).toBe('gemini');
    expect(iaEmUso({ escolhida: 'chatgpt', ligadas: ['claude', 'gemini'] })).toBe('claude');
    expect(iaEmUso({ escolhida: 'chatgpt', ligadas: null })).toBe('chatgpt');
    expect(iaEmUso({ escolhida: 'chatgpt', ligadas: [] })).toBeNull();
  });
});
