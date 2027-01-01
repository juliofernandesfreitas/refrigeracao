import { describe, expect, it } from 'vitest';
// @ts-expect-error: módulo de tela em JavaScript, sem tipos
import { ALAVANCAS, CONTROLES, SETAS } from '../src/camara-fria/navegar.js';

interface Controle { nome: string; icone: string; dica: string; esq?: string; dir?: string }

describe('controles de navegação dos simuladores 3D', () => {
  const lista = Object.entries(CONTROLES as Record<string, Controle>);
  it('tem o dedo, os sete controles e a caneta', () => {
    expect(lista).toHaveLength(9);
    expect(new Set(lista.map(([, c]) => c.nome)).size).toBe(9);
  });
  it('cada controle tem desenho, dica e peças que existem', () => {
    for (const [k, c] of lista) {
      expect(c.icone && c.dica, k).toBeTruthy();
      for (const p of [c.esq, c.dir]) if (p) expect(p in SETAS || p in ALAVANCAS, `${k}: ${p}`).toBe(true);
    }
  });
});
