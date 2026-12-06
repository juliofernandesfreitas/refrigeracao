import { describe, it, expect } from 'vitest';
import Ajv2020 from 'ajv/dist/2020';
import schema from '../src/data/produtos.schema.json';
import dados from '../src/data/produtos.json';
import { CATALOGO, validarCatalogo, calorEspecificoEmbalagem, volumeBrutoEstimado_m3 } from '../src/core/cargaTermica/catalogo';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validar = ajv.compile(schema);
const clone = () => JSON.parse(JSON.stringify(dados));

describe('catálogo de produtos', () => {
  it('o JSON segue o schema', () => {
    const ok = validar(dados);
    expect(validar.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it('passa nas checagens que o schema não faz', () => {
    expect(validarCatalogo(CATALOGO).filter((a) => a.nivel === 'erro')).toEqual([]);
  });

  it('schema recusa respiração em carne e fruta sem respiração', () => {
    const a = clone();
    a.produtos.find((p: { id: string }) => p.id === 'carne_bovina_magra').respiracao = { pontos: [{ t_C: 0, Rmin_mW_kg: 1, Rmax_mW_kg: 1 }] };
    expect(validar(a)).toBe(false);
    const b = clone();
    delete b.produtos.find((p: { id: string }) => p.id === 'maca').respiracao;
    expect(validar(b)).toBe(false);
  });

  it('schema exige c₂ e h_if (ou X_w) quando o produto pode congelar', () => {
    const a = clone();
    delete a.produtos.find((p: { id: string }) => p.id === 'frango').termico.hif_kJ_kg;
    expect(validar(a)).toBe(false);
    a.produtos.find((p: { id: string }) => p.id === 'frango').termico.xw = 0.74;
    expect(validar(a)).toBe(true);
  });

  it('checagens extras pegam id repetido e pontos fora de ordem', () => {
    const a = clone();
    a.produtos.push({ ...a.produtos[0] });
    a.produtos.find((p: { id: string }) => p.id === 'maca').respiracao.pontos = [
      { t_C: 5, Rmin_mW_kg: 20, Rmax_mW_kg: 20 }, { t_C: 0, Rmin_mW_kg: 12, Rmax_mW_kg: 12 },
    ];
    const codigos = validarCatalogo(a).map((x) => x.codigo);
    expect(codigos).toContain('cat_id_repetido');
    expect(codigos).toContain('cat_resp_ordem');
  });

  it('embalagem usa o calor específico máximo; volume bruto por categoria', () => {
    expect(calorEspecificoEmbalagem('papelao')).toBe(1.88);
    expect(calorEspecificoEmbalagem('nada')).toBeNull();
    expect(volumeBrutoEstimado_m3('carnes', 10000)).toBeCloseTo(20, 9);
  });
});
