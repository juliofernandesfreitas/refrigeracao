import { describe, expect, it } from 'vitest';
import { CATALOGO_COMPRESSORES } from '../src/core/compressores';
import { CONTROLADORES } from '../src/core/controladores/catalogo';
import { botoesDoControlador, formaDoCompressor, hpNumero, resumoControlador } from '../src/ui/comp/Ilustracoes';

describe('ilustrações do catálogo', () => {
  it('lê a potência como fração', () => {
    expect(hpNumero('1/6')).toBeCloseTo(0.1667);
    expect(hpNumero('1 1/2')).toBe(1.5);
    expect(hpNumero('3')).toBe(3);
  });

  it('dá uma forma a todo compressor do catálogo', () => {
    for (const c of CATALOGO_COMPRESSORES.compressores) {
      expect(['domestico', 'comercial', 'vertical', 'scroll', 'inverter']).toContain(formaDoCompressor(c));
    }
  });

  it('separa scroll, inverter, vertical e hermético pelo modelo', () => {
    const forma = (modelo: string) => formaDoCompressor(CATALOGO_COMPRESSORES.compressores.find((c) => c.modelo === modelo)!);
    expect(forma('ZB21KQE-TFD')).toBe('scroll');
    expect(forma('CR24K6-PFV')).toBe('scroll');
    expect(forma('VEMC9C')).toBe('inverter');
    expect(forma('MTZ28JE4AVE')).toBe('vertical');
    expect(forma('EM2U60HLP')).toBe('domestico');
    expect(forma('NJ9232GK')).toBe('comercial');
  });

  it('acha as teclas e o resumo de cada controlador', () => {
    for (const c of CONTROLADORES) {
      expect(botoesDoControlador(c).length).toBeGreaterThanOrEqual(2);
      expect(resumoControlador(c)).toMatch(/saída.*sensor/);
    }
    const tlz = CONTROLADORES.find((c) => c.id === 'coel_tlz11')!;
    expect(botoesDoControlador(tlz)).toEqual(['P', '▲', '▼']);
    expect(botoesDoControlador(CONTROLADORES.find((c) => c.id === 'fullgauge_tc900e_power')!)).toEqual(['SET', '▲', '▼']);
  });
});
