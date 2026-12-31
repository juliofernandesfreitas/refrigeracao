import { describe, expect, it } from 'vitest';
import { comCasas, fracaoPressao } from '../src/ui/hud/pecas';

describe('mostradores dos temas da Central', () => {
  it('o arco usa a escala do manômetro em qualquer unidade', () => {
    expect(fracaoPressao('baixa', '125', 'psig')).toBeCloseTo(0.5, 6);
    expect(fracaoPressao('alta', '300', 'psig')).toBeCloseTo(0.5, 6);
    expect(fracaoPressao('baixa', '861,845', 'kPa')).toBeCloseTo(0.5, 3);
  });
  it('sem leitura ou em vácuo o arco fica apagado; acima do fundo a escala cresce', () => {
    expect(fracaoPressao('baixa', undefined, 'psig')).toBe(0);
    expect(fracaoPressao('baixa', '-10', 'psig')).toBe(0);
    expect(fracaoPressao('baixa', '400', 'psig')).toBeCloseTo(400 / 450, 6);
  });
  it('a pressão mantém a casa decimal e não inventa valor sem leitura', () => {
    expect(comCasas('38', 'psig')).toBe('38,0');
    expect(comCasas('', 'psig')).toBe('');
  });
});
