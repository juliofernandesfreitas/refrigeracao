/**
 * Carga de produto (Q_3), pull-down, fator CF e embalagens. Ficha F-002, seção 1.
 * Fonte: ASHRAE Handbook Refrigeration, Ch. 24 (via base enviada pelo Júlio, Bloco 5).
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';

export interface PropriedadesTermicas {
  tf_C: number;
  c1_kJ_kgK: number;
  c2_kJ_kgK?: number;
  hif_kJ_kg?: number;
  podeCongelar: boolean;
  origem: 'catalogo' | 'siebel' | 'informado';
}

/** t_f padrão quando o produto não está no catálogo (Siebel). */
export const TF_PADRAO_SIEBEL = -2.0;

/** Equações de Siebel pela fração mássica de água X_w (0 a 1). */
export function siebel(xw: number): PropriedadesTermicas {
  return {
    tf_C: TF_PADRAO_SIEBEL,
    c1_kJ_kgK: 0.837 + 3.349 * xw,
    c2_kJ_kgK: 0.84 + 1.26 * xw,
    hif_kJ_kg: 334 * xw,
    podeCongelar: true,
    origem: 'siebel',
  };
}

/** Os três caminhos se excluem (trava T7): o app nunca soma as 4 etapas livremente. */
export type CasoProduto = 'sem_congelar' | 'congelando' | 'ja_congelado';

export function casoProduto(t1_C: number, tFinal_C: number, tf_C: number): CasoProduto {
  if (t1_C <= tf_C) return 'ja_congelado';
  return tFinal_C < tf_C ? 'congelando' : 'sem_congelar';
}

export interface EntradaEmbalagem {
  nome: string;
  m_kg: number;
  c_kJ_kgK: number;
}

export interface EntradaProduto {
  nome: string;
  props: PropriedadesTermicas;
  /** Massa líquida, sem embalagem (T9): por dia no regime diário, por lote no regime de lote. */
  m_kg: number;
  t1_C: number;
  /** Temperatura final do produto (faz o papel de t_2 ou t_3). */
  tFinal_C: number;
  /** Tempo de pull-down (h). */
  n_h: number;
  /** Fator de taxa de resfriamento, 0,5 a 1,0. Padrão 1. */
  cf?: number;
  embalagens?: EntradaEmbalagem[];
}

export interface ResultadoProduto extends ResultadoParcela {
  caso: CasoProduto | null;
  partes: { acima_kJ: number; latente_kJ: number; abaixo_kJ: number; embalagens_kJ: number };
  /** Energia de um lote (ou de um dia de entrada), sem CF. */
  energia_kJ: number;
  /** Energia de dimensionamento: parte sensível acima de t_f dividida por CF (T6). */
  dimensionamento_kJ: number;
  n_h: number;
  /** Potência de dimensionamento durante o pull-down (kW). */
  q_kW: number;
}

export const CF_SUGESTOES = { bovina: 0.67, carnes: 0.8 } as const;

export function calcularProduto(e: EntradaProduto, ti_C: number): ResultadoProduto {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const p = e.props;
  const cf = e.cf ?? 1;
  const nome = `Produto: ${e.nome}`;

  if (!finito(e.m_kg) || e.m_kg < 0) avisos.push(erro('produto_massa', `${e.nome}: massa deve ser ≥ 0.`));
  if (!finito(e.n_h) || e.n_h <= 0 || e.n_h > 72)
    avisos.push(erro('produto_n', `${e.nome}: tempo de pull-down deve ficar entre 0 e 72 h.`));
  if (!finito(cf) || cf < 0.5 || cf > 1) avisos.push(erro('produto_cf', `${e.nome}: CF deve ficar entre 0,5 e 1,0.`));
  if (!finito(e.t1_C) || !finito(e.tFinal_C)) avisos.push(erro('produto_temp', `${e.nome}: informe as temperaturas.`));
  else if (e.tFinal_C < ti_C - 1)
    avisos.push(erro('produto_abaixo_ar',
      `${e.nome}: o produto não chega a ${fmt(e.tFinal_C, 1)} °C numa câmara a ${fmt(ti_C, 1)} °C (não esfria abaixo do ar).`));
  for (const emb of e.embalagens ?? []) {
    if (!finito(emb.m_kg) || emb.m_kg < 0) avisos.push(erro('embalagem_massa', `Embalagem ${emb.nome}: massa deve ser ≥ 0.`));
    if (!finito(emb.c_kJ_kgK) || emb.c_kJ_kgK <= 0)
      avisos.push(erro('embalagem_c', `Embalagem ${emb.nome}: falta o calor específico.`));
  }

  const vazio = (caso: CasoProduto | null): ResultadoProduto => ({
    id: 'produto', nome, kJ_dia: NaN, memoria, avisos, caso,
    partes: { acima_kJ: NaN, latente_kJ: NaN, abaixo_kJ: NaN, embalagens_kJ: NaN },
    energia_kJ: NaN, dimensionamento_kJ: NaN, n_h: e.n_h, q_kW: NaN,
  });
  if (temErro(avisos)) return vazio(null);

  const caso = casoProduto(e.t1_C, e.tFinal_C, p.tf_C);
  if (caso === 'congelando' && !p.podeCongelar)
    avisos.push(erro('produto_nao_congela', `${e.nome} não deve congelar: a temperatura final ${fmt(e.tFinal_C, 1)} °C está abaixo do ponto de congelamento ${fmt(p.tf_C, 1)} °C.`));
  if (caso !== 'sem_congelar' && !finito(p.c2_kJ_kgK))
    avisos.push(erro('produto_sem_c2', `${e.nome}: falta c₂ (abaixo do congelamento). Informe a fração de água para estimar.`));
  if (caso === 'congelando' && !finito(p.hif_kJ_kg))
    avisos.push(erro('produto_sem_hif', `${e.nome}: falta o calor latente. Informe a fração de água para estimar.`));
  if (temErro(avisos)) return vazio(caso);

  if (p.origem === 'siebel') memoria.push('Propriedades estimadas (Siebel) pela fração de água.');

  let acima = 0, latente = 0, abaixo = 0;
  if (e.t1_C < e.tFinal_C) {
    avisos.push(aviso('produto_entra_frio',
      `${e.nome} entra mais frio (${fmt(e.t1_C, 1)} °C) que a temperatura final: carga do produto considerada 0.`));
  } else if (caso === 'sem_congelar') {
    acima = e.m_kg * p.c1_kJ_kgK * (e.t1_C - e.tFinal_C);
    memoria.push(`Sensível sem congelar: ${fmt(e.m_kg)} kg × ${fmt(p.c1_kJ_kgK)} × (${fmt(e.t1_C, 1)} − ${fmt(e.tFinal_C, 1)}) = ${fmt(acima, 0)} kJ`);
  } else if (caso === 'congelando') {
    acima = e.m_kg * p.c1_kJ_kgK * (e.t1_C - p.tf_C);
    latente = e.m_kg * p.hif_kJ_kg!;
    abaixo = e.m_kg * p.c2_kJ_kgK! * (p.tf_C - e.tFinal_C);
    memoria.push(`Sensível até t_f: ${fmt(e.m_kg)} kg × ${fmt(p.c1_kJ_kgK)} × (${fmt(e.t1_C, 1)} − (${fmt(p.tf_C, 1)})) = ${fmt(acima, 0)} kJ`);
    memoria.push(`Latente: ${fmt(e.m_kg)} kg × ${fmt(p.hif_kJ_kg!)} = ${fmt(latente, 0)} kJ`);
    memoria.push(`Sensível abaixo de t_f: ${fmt(e.m_kg)} kg × ${fmt(p.c2_kJ_kgK!)} × (${fmt(p.tf_C, 1)} − (${fmt(e.tFinal_C, 1)})) = ${fmt(abaixo, 0)} kJ`);
  } else {
    abaixo = e.m_kg * p.c2_kJ_kgK! * (e.t1_C - e.tFinal_C);
    memoria.push(`Já congelado, sem latente: ${fmt(e.m_kg)} kg × ${fmt(p.c2_kJ_kgK!)} × (${fmt(e.t1_C, 1)} − (${fmt(e.tFinal_C, 1)})) = ${fmt(abaixo, 0)} kJ`);
  }

  let embalagens = 0;
  if (e.t1_C > e.tFinal_C) {
    for (const emb of e.embalagens ?? []) {
      const q = emb.m_kg * emb.c_kJ_kgK * (e.t1_C - e.tFinal_C);
      embalagens += q;
      memoria.push(`Embalagem ${emb.nome}: ${fmt(emb.m_kg)} kg × ${fmt(emb.c_kJ_kgK)} × ${fmt(e.t1_C - e.tFinal_C, 1)} K = ${fmt(q, 0)} kJ`);
    }
  }

  const energia = acima + latente + abaixo + embalagens;
  const dimensionamento = acima / cf + latente + abaixo + embalagens;
  if (cf < 1 && acima > 0)
    memoria.push(`CF ${fmt(cf)} só na parte sensível acima de t_f: ${fmt(acima, 0)} / ${fmt(cf)} = ${fmt(acima / cf, 0)} kJ (a energia não muda)`);
  const q_kW = dimensionamento / (3600 * e.n_h);
  const kJ_dia = dimensionamento * (24 / e.n_h);
  memoria.push(`Potência no pull-down: ${fmt(dimensionamento, 0)} kJ / (3.600 × ${fmt(e.n_h, 1)} h) = ${fmt(q_kW, 3)} kW`);
  memoria.push(`Equivalente em 24 h: ${fmt(dimensionamento, 0)} × 24 / ${fmt(e.n_h, 1)} = ${fmt(kJ_dia, 0)} kJ/dia`);

  return {
    id: 'produto', nome, kJ_dia, memoria, avisos, caso,
    partes: { acima_kJ: acima, latente_kJ: latente, abaixo_kJ: abaixo, embalagens_kJ: embalagens },
    energia_kJ: energia, dimensionamento_kJ: dimensionamento, n_h: e.n_h, q_kW,
  };
}
