import { readFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { describe, expect, it } from 'vitest';
import { paraCinza } from '../src/foto/imagem';
import { avaliarPrint, lerImagem } from '../src/foto/leitorLocal';
import { lerPrint } from '../src/foto/printApp';
import { camposDaLeitura } from '../src/foto/visor';
import { LEITURAS_PRINTS } from './fixtures/prints/leituras';

function abrir(arquivo: string) {
  const img = jpeg.decode(readFileSync(`tests/fixtures/prints/${arquivo}`), { useTArray: true });
  return paraCinza(img.width, img.height, img.data);
}

describe('print da tela do app do manifold', () => {
  for (const [arquivo, esperado] of Object.entries(LEITURAS_PRINTS)) {
    it(`lê ${arquivo}`, () => {
      const { cinza, saturacao } = abrir(arquivo);
      expect(lerPrint(cinza, saturacao)).toEqual({ ...esperado, numeroFluido: '22' });
    });
  }

  it('não confunde outra imagem com o print', () => {
    const w = 400, h = 900;
    const branca = new Uint8ClampedArray(w * h * 4).fill(255);
    const { cinza, saturacao } = paraCinza(w, h, branca);
    expect(lerPrint(cinza, saturacao)).toBeNull();
  });

  it('confere pela tabela P×T e acha o R22 mesmo com outro fluido no app', () => {
    for (const arquivo of Object.keys(LEITURAS_PRINTS)) {
      const r = lerImagem(abrir(arquivo), 'R410A')!;
      expect(r.print).toBe(true);
      expect(r.fluido).toBe('R22');
      expect(r.leitura.unidade).toBe('psig');
      expect(r.conferencia).toEqual({ conferida: true, avisos: [] });
    }
  });

  it('preenche os campos do diagnóstico com baixa, alta, TLOW e THIGH', () => {
    const r = lerImagem(abrir('print-01.jpg'), 'R22')!;
    expect(camposDaLeitura(r.leitura, 'psig')).toEqual({ pBaixa: '36,5', pAlta: '198,5', tSuccao: '8,8', tLiquido: '36,8' });
  });

  it('percebe quando o app do manifold está em bar', () => {
    const psiParaBar = (p: number) => Math.round((p / 14.5038) * 100) / 100;
    const l = LEITURAS_PRINTS['print-01.jpg'];
    const r = avaliarPrint({ ...l, pBaixa: psiParaBar(l.pBaixa), pAlta: psiParaBar(l.pAlta), numeroFluido: '22' }, 'R22');
    expect(r.leitura.unidade).toBe('bar');
    expect(r.conferencia.conferida).toBe(true);
  });

  it('avisa quando um número do print não bate', () => {
    const l = LEITURAS_PRINTS['print-01.jpg'];
    const r = avaliarPrint({ ...l, pBaixa: 56.5, numeroFluido: '22' }, 'R22');
    expect(r.conferencia.conferida).toBe(false);
    expect(r.fluido).toBe('R22');
    expect(r.conferencia.avisos.length).toBeGreaterThan(0);
  });
});
