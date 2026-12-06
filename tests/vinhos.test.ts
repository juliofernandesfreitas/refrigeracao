import { describe, expect, it } from 'vitest';
import { GUARDA_VINHO, SERVICO_VINHO, faixaParaAdega, servicoVinho, sugerirServico } from '../src/core/adega/vinhos';

describe('temperatura de serviço por tipo de vinho', () => {
  it('tabela coerente: ideal dentro da faixa, faixa em ordem, ids únicos, do mais frio ao mais quente', () => {
    expect(new Set(SERVICO_VINHO.map((v) => v.id)).size).toBe(SERVICO_VINHO.length);
    for (const v of SERVICO_VINHO) {
      expect(v.faixa[0]).toBeLessThanOrEqual(v.faixa[1]);
      expect(v.ideal).toBeGreaterThanOrEqual(v.faixa[0]);
      expect(v.ideal).toBeLessThanOrEqual(v.faixa[1]);
    }
    const ideais = SERVICO_VINHO.map((v) => v.ideal);
    expect([...ideais].sort((a, b) => a - b)).toEqual(ideais);
  });

  it('valores pedidos: champanhe a 6 °C, tinto encorpado a 17 °C; guarda a 12–14 °C', () => {
    expect(servicoVinho('champanhe_brut')).toMatchObject({ ideal: 6, faixa: [6, 8] });
    expect(servicoVinho('tinto_encorpado')).toMatchObject({ ideal: 17, faixa: [16, 18] });
    expect(GUARDA_VINHO).toMatchObject({ faixa: [12, 14], ideal: 13 });
  });

  it('um tipo só: a temperatura ideal dele', () => {
    expect(sugerirServico(['champanhe_brut'])).toEqual({ zonas: [{ faixa: [6, 8], setpoint: 6, tipos: ['champanhe_brut'] }] });
  });

  it('nenhum tipo: nenhuma zona', () => {
    expect(sugerirServico([])).toEqual({ zonas: [] });
  });

  it('champanhe e tinto encorpado não cabem juntos: duas zonas, e numa zona só manda o champanhe', () => {
    const s = sugerirServico(['tinto_encorpado', 'champanhe_brut']);
    expect(s.zonas).toEqual([
      { faixa: [6, 8], setpoint: 6, tipos: ['champanhe_brut'] },
      { faixa: [16, 18], setpoint: 17, tipos: ['tinto_encorpado'] },
    ]);
    expect(s.umaZonaSo).toEqual({ setpoint: 6, esquentar: [{ tipo: 'tinto_encorpado', faixa: [16, 18] }] });
  });

  it('brancos e rosé cabem juntos: faixa comum de 8 a 9 °C', () => {
    const s = sugerirServico(['branco_leve', 'rose', 'branco_sobremesa']);
    expect(s.zonas).toHaveLength(1);
    expect(s.zonas[0].faixa).toEqual([8, 9]);
    expect(s.zonas[0].setpoint).toBe(8.5);
    expect(s.umaZonaSo).toBeUndefined();
  });

  it('tinto leve e médio só se encontram em 14 °C: grava 13,5 a 14,5 °C na adega', () => {
    const s = sugerirServico(['tinto_leve', 'tinto_medio']);
    expect(s.zonas).toEqual([{ faixa: [14, 14], setpoint: 14, tipos: ['tinto_leve', 'tinto_medio'] }]);
    expect(faixaParaAdega(s.zonas[0])).toEqual([13.5, 14.5]);
  });

  it('três grupos: espumante, branco encorpado e tinto encorpado', () => {
    const s = sugerirServico(['tinto_encorpado', 'branco_encorpado', 'champanhe_brut']);
    expect(s.zonas.map((z) => z.setpoint)).toEqual([6, 11, 17]);
    expect(s.umaZonaSo?.esquentar.map((e) => e.tipo)).toEqual(['branco_encorpado', 'tinto_encorpado']);
  });
});
