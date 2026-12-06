import { describe, expect, it } from 'vitest';
import { resolucaoFisica, taxaDosIntervalos } from '../src/ui/taxaTela';

const repetir = (ms: number, n = 60) => Array.from({ length: n }, () => ms);

describe('taxa da tela', () => {
  it('reconhece 120, 90 e 60 Hz pelos intervalos entre quadros', () => {
    expect(taxaDosIntervalos(repetir(8.33))).toBe(120);
    expect(taxaDosIntervalos(repetir(11.1))).toBe(90);
    expect(taxaDosIntervalos(repetir(16.7))).toBe(60);
  });
  it('usa a mediana: alguns quadros perdidos não derrubam a leitura', () => {
    expect(taxaDosIntervalos([...repetir(8.3, 50), ...repetir(16.7, 10), 40])).toBe(120);
  });
  it('sem quadros suficientes não inventa número', () => {
    expect(taxaDosIntervalos(repetir(8.3, 5))).toBeNull();
  });
  it('resolução física com o lado maior primeiro', () => {
    expect(resolucaoFisica(411.43, 891.43, 3.5)).toBe('3120 × 1440');
    // O navegador arredonda a largura em CSS: QHD+ (3,5) e FHD+ (2,625) do mesmo celular.
    expect(resolucaoFisica(411, 891, 3.5)).toBe('3120 × 1440');
    expect(resolucaoFisica(411, 891, 2.625)).toBe('2340 × 1080');
    expect(resolucaoFisica(0, 800, 3)).toBeNull();
  });
});

describe('escolha da taxa da tela', () => {
  it('120 Hz por padrão; aceita só 60, 90 ou 120', async () => {
    const { lerTaxaEscolhida } = await import('../src/ui/taxaTela');
    expect(lerTaxaEscolhida(null)).toBe(120);
    expect(lerTaxaEscolhida('60')).toBe(60);
    expect(lerTaxaEscolhida('90')).toBe(90);
    expect(lerTaxaEscolhida('144')).toBe(120);
    expect(lerTaxaEscolhida('lixo')).toBe(120);
  });
  it('explica o que ficou valendo', async () => {
    const { resumoTaxa } = await import('../src/ui/taxaTela');
    expect(resumoTaxa(120, null, false)).toMatch(/só pode ser escolhida no app Android/);
    expect(resumoTaxa(120, null, true)).toMatch(/versão nova do app/);
    expect(resumoTaxa(90, { alvo: 90, aplicada: 90, disponiveis: [60, 90, 120] }, true)).toBe('Usando 90 Hz em todo o app.');
    expect(resumoTaxa(90, { alvo: 90, aplicada: 60, disponiveis: [60, 120] }, true))
      .toBe('Este celular não tem 90 Hz nesta resolução: ficou em 60 Hz (a tela tem 60, 120 Hz).');
  });
});
