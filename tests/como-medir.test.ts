import { describe, expect, it } from 'vitest';
import { COMO_MEDIR } from '../src/ui/comoMedir';
import { EXTRAS, OBRIGATORIOS } from '../src/ui/leituras';

describe('como tirar cada leitura (botão "?")', () => {
  it('toda leitura de "Leituras que ajudam" tem explicação', () => {
    for (const e of EXTRAS) expect(COMO_MEDIR[e.k], e.k).toBeDefined();
  });

  it('as quatro leituras do manifold também têm explicação', () => {
    for (const o of OBRIGATORIOS) expect(COMO_MEDIR[o.k], o.k).toBeDefined();
  });

  it('não explica leitura que não existe na tela', () => {
    const ks = new Set([...OBRIGATORIOS, ...EXTRAS].map((e) => e.k));
    for (const k of Object.keys(COMO_MEDIR)) expect(ks.has(k), k).toBe(true);
  });

  it('cada explicação diz o que é, onde medir, o instrumento e tem passo a passo', () => {
    for (const [k, t] of Object.entries(COMO_MEDIR)) {
      expect(t.oQue.length, k).toBeGreaterThan(40);
      expect(t.onde.length, k).toBeGreaterThan(20);
      expect(t.instrumento.length, k).toBeGreaterThan(5);
      expect(t.passos.length, k).toBeGreaterThanOrEqual(3);
    }
  });
});
