import { describe, it, expect } from 'vitest';
import { calcularProduto, casoProduto, siebel, type EntradaProduto } from '../src/core/cargaTermica/produto';
import { calcularRespiracao, respiracaoEm } from '../src/core/cargaTermica/respiracao';
import { resolverPropriedades } from '../src/core/cargaTermica/catalogo';

const props = (id: string) => resolverPropriedades({ produtoId: id }).props!;
const bovina = (extra: Partial<EntradaProduto> = {}): EntradaProduto => ({
  nome: 'Bovina', props: props('carne_bovina_magra'), m_kg: 1000, t1_C: 5, tFinal_C: -18, n_h: 12, ...extra,
});
const erros = (r: { avisos: { nivel: string; codigo: string }[] }) => r.avisos.filter((a) => a.nivel === 'erro').map((a) => a.codigo);

describe('Q_3: casos que se excluem (T7)', () => {
  it('escolhe um caso só pelas temperaturas', () => {
    expect(casoProduto(5, 2, -1.7)).toBe('sem_congelar');
    expect(casoProduto(5, -1.7, -1.7)).toBe('sem_congelar');
    expect(casoProduto(5, -18, -1.7)).toBe('congelando');
    expect(casoProduto(-5, -18, -1.7)).toBe('ja_congelado');
  });

  it('congelamento de 1.000 kg de carne bovina de 5 a −18 °C em 12 h (caso de teste da ficha)', () => {
    const r = calcularProduto(bovina(), -20);
    expect(erros(r)).toEqual([]);
    expect(r.caso).toBe('congelando');
    expect(r.partes.acima_kJ).toBeCloseTo(23383, 0);
    expect(r.partes.latente_kJ).toBeCloseTo(234000, 0);
    expect(r.partes.abaixo_kJ).toBeCloseTo(34719, 0);
    expect(r.energia_kJ).toBeCloseTo(292102, 0);
    expect(r.q_kW).toBeCloseTo(6.762, 3);
    expect(r.kJ_dia).toBeCloseTo(584204, 0);
  });

  it('sem congelar usa só c₁; já congelado usa só c₂, sem latente', () => {
    const a = calcularProduto(bovina({ t1_C: 30, tFinal_C: 2, n_h: 24 }), 0);
    expect(a.caso).toBe('sem_congelar');
    expect(a.energia_kJ).toBeCloseTo(1000 * 3.49 * 28, 6);
    expect(a.kJ_dia).toBeCloseTo(a.energia_kJ, 6);
    const b = calcularProduto(bovina({ t1_C: -10, tFinal_C: -20, n_h: 24 }), -22);
    expect(b.caso).toBe('ja_congelado');
    expect(b.partes.latente_kJ).toBe(0);
    expect(b.energia_kJ).toBeCloseTo(1000 * 2.13 * 10, 6);
  });

  it('produto que não pode congelar é bloqueado abaixo de t_f', () => {
    const r = calcularProduto({ nome: 'Cerveja', props: props('cerveja'), m_kg: 500, t1_C: 20, tFinal_C: -4, n_h: 24 }, -5);
    expect(erros(r)).toContain('produto_nao_congela');
    expect(r.kJ_dia).toBeNaN();
  });

  it('produto não esfria abaixo do ar da câmara', () => {
    expect(erros(calcularProduto(bovina({ tFinal_C: -25 }), -20))).toContain('produto_abaixo_ar');
  });

  it('produto entrando mais frio que a temperatura final: carga 0 e aviso', () => {
    const r = calcularProduto(bovina({ t1_C: 0, tFinal_C: 2 }), 2);
    expect(r.kJ_dia).toBe(0);
    expect(r.avisos.map((a) => a.codigo)).toContain('produto_entra_frio');
  });

  it('CF só aumenta a parte sensível acima de t_f e não muda a energia (T6)', () => {
    const sem = calcularProduto(bovina(), -20);
    const com = calcularProduto(bovina({ cf: 0.67 }), -20);
    expect(com.energia_kJ).toBeCloseTo(sem.energia_kJ, 6);
    expect(com.dimensionamento_kJ - sem.dimensionamento_kJ).toBeCloseTo(23383 / 0.67 - 23383, 0);
    expect(erros(calcularProduto(bovina({ cf: 0.4 }), -20))).toContain('produto_cf');
  });

  it('embalagem entra à parte da massa do produto (T9)', () => {
    const r = calcularProduto(bovina({ t1_C: 30, tFinal_C: 2, n_h: 24, embalagens: [{ nome: 'Papelão', m_kg: 50, c_kJ_kgK: 1.88 }] }), 0);
    expect(r.partes.embalagens_kJ).toBeCloseTo(50 * 1.88 * 28, 6);
    expect(r.energia_kJ).toBeCloseTo(1000 * 3.49 * 28 + 50 * 1.88 * 28, 6);
  });

  it('validações de massa e pull-down', () => {
    expect(erros(calcularProduto(bovina({ m_kg: -1 }), -20))).toContain('produto_massa');
    expect(erros(calcularProduto(bovina({ n_h: 0 }), -20))).toContain('produto_n');
    expect(erros(calcularProduto(bovina({ n_h: 80 }), -20))).toContain('produto_n');
  });
});

describe('Siebel e propriedades', () => {
  it('equações de Siebel', () => {
    const s = siebel(0.75);
    expect(s.c1_kJ_kgK).toBeCloseTo(0.837 + 3.349 * 0.75, 6);
    expect(s.c2_kJ_kgK).toBeCloseTo(0.84 + 1.26 * 0.75, 6);
    expect(s.hif_kJ_kg).toBeCloseTo(250.5, 6);
    expect(s.tf_C).toBe(-2);
  });

  it('catálogo → Siebel → bloquear', () => {
    expect(resolverPropriedades({ produtoId: 'frango' }).props!.origem).toBe('catalogo');
    expect(resolverPropriedades({ xw: 0.8 }).props!.origem).toBe('siebel');
    expect(resolverPropriedades({}).props).toBeNull();
    expect(resolverPropriedades({ produtoId: 'batata' }).props).toBeNull();
    expect(resolverPropriedades({ produtoId: 'batata', xw: 0.79 }).props!.origem).toBe('siebel');
    expect(resolverPropriedades({ produtoId: 'xyz' }).avisos[0].codigo).toBe('produto_desconhecido');
    expect(resolverPropriedades({ xw: 1.2 }).avisos[0].codigo).toBe('xw');
  });
});

describe('Respiração (T8)', () => {
  it('20 t de maçã a 0 °C', () => {
    const r = calcularRespiracao({ nome: 'Maçã', mEstoque_kg: 20000, pontos: [{ t_C: 0, Rmin_mW_kg: 12.1, Rmax_mW_kg: 12.1 }] }, 0);
    expect(r.kJ_dia).toBeCloseTo(20908.8, 1);
  });

  it('interpolação log-linear e lado conservador (máximo)', () => {
    const pts = [{ t_C: 0, Rmin_mW_kg: 5, Rmax_mW_kg: 10 }, { t_C: 10, Rmin_mW_kg: 30, Rmax_mW_kg: 40 }];
    expect(respiracaoEm(pts, 5).R_mW_kg).toBeCloseTo(20, 6);
    expect(respiracaoEm(pts, 0).R_mW_kg).toBe(10);
  });

  it('avisa quando a câmara está mais quente que a tabela', () => {
    const r = respiracaoEm([{ t_C: 0, Rmin_mW_kg: 12, Rmax_mW_kg: 12 }], 5);
    expect(r.avisos.map((a) => a.codigo)).toContain('resp_acima_tabela');
    expect(respiracaoEm([{ t_C: 0, Rmin_mW_kg: 12, Rmax_mW_kg: 12 }], 1.5).avisos).toEqual([]);
  });

  it('avisa estoque menor que a entrada do dia', () => {
    const r = calcularRespiracao({ nome: 'Maçã', mEstoque_kg: 100, mDia_kg: 500, pontos: [{ t_C: 0, Rmin_mW_kg: 12, Rmax_mW_kg: 12 }] }, 0);
    expect(r.avisos.map((a) => a.codigo)).toContain('resp_estoque_menor');
  });
});
