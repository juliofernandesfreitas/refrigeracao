import { describe, expect, it } from 'vitest';
import { voltouDeAtendimentos } from '../src/ui/historico';

describe('Voltar a partir de Atendimentos salvos', () => {
  it('Atendimentos → menu Mais arma o 2º Voltar (Diagnóstico)', () => {
    expect(voltouDeAtendimentos('atendimentos', null)).toBe(true);
  });
  it('outras subtelas e passos não armam', () => {
    expect(voltouDeAtendimentos('sobre', null)).toBe(false);
    expect(voltouDeAtendimentos('barra', 'aparencia')).toBe(false);
    expect(voltouDeAtendimentos(null, null)).toBe(false);
  });
});
