import { describe, expect, it } from 'vitest';
import { NOVIDADES, dataDaNovidade, temNaoVista } from '../src/ui/novidades';

describe('histórico de versões', () => {
  it('ids no formato certo, únicos e do mais novo para o mais antigo', () => {
    const ids = NOVIDADES.map((n) => n.id);
    for (const id of ids) expect(id).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort().reverse()).toEqual(ids);
  });

  it('toda versão tem título e ao menos um item', () => {
    for (const n of NOVIDADES) {
      expect(n.titulo.trim()).not.toBe('');
      expect(n.itens.length).toBeGreaterThan(0);
    }
  });

  it('ponto de novidade: aparece se nunca viu ou viu uma mais antiga', () => {
    expect(temNaoVista(null)).toBe(true);
    expect(temNaoVista('2000-01-01 00:00')).toBe(true);
    expect(temNaoVista(NOVIDADES[0].id)).toBe(false);
  });

  it('data por extenso', () => {
    expect(dataDaNovidade('2026-12-04 09:58')).toBe('4 de dezembro de 2026, 09:58');
  });
});
