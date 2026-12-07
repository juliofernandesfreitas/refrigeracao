import { describe, it, expect } from 'vitest';
import { CATALOGO_VAZIO, lerCatalogo, montarEntrada } from '../src/ui/equalizar';

const ctx = { fluido: 'R404A', perfil: 'ref_media', compressor: 'alternativo_scroll' as const, unidade: 'kPa' as const, altitude: '0' };
const campos = { pBaixa: '300', tSuccao: '0', pAlta: '2000', tLiquido: '40' };

describe('entrada da equalização', () => {
  it('só monta com as quatro leituras do manifold', () => {
    expect(montarEntrada(ctx, { pBaixa: '300' }, CATALOGO_VAZIO)).toBeNull();
    expect(montarEntrada(ctx, campos, CATALOGO_VAZIO)!.leituras.pAlta).toBe(2000);
  });
  it('converte BTU/h para kW e aceita vírgula', () => {
    const e = montarEntrada(ctx, campos, { ...CATALOGO_VAZIO, unidade: 'btuh', capCompressor: '34121,4', capExpansao: '17060,7' })!;
    expect(e.capCompressor).toBeCloseTo(10, 3);
    expect(e.capExpansao).toBeCloseTo(5, 3);
  });
  it('trocador só entra com capacidade e DT; envelope só com o que foi digitado', () => {
    const so = montarEntrada(ctx, campos, { ...CATALOGO_VAZIO, capEvaporador: '5' })!;
    expect(so.capEvaporador).toBeUndefined();
    const e = montarEntrada(ctx, campos, { ...CATALOGO_VAZIO, capEvaporador: '5', dtEvaporador: '8', tCondMax: '55' })!;
    expect(e.capEvaporador).toEqual({ kW: 5, dtNominal: 8 });
    expect(e.envelope).toEqual({ tCondMax: 55 });
  });
  it('catálogo salvo corrompido volta ao vazio', () => {
    expect(lerCatalogo('{ruim')).toEqual(CATALOGO_VAZIO);
    expect(lerCatalogo(null)).toEqual(CATALOGO_VAZIO);
    expect(lerCatalogo('{"unidade":"btuh","capCompressor":"9"}').capCompressor).toBe('9');
  });
});
