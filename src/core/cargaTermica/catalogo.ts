/**
 * Catálogo de produtos e embalagens (src/data/produtos.json, schema em produtos.schema.json).
 * Aqui ficam as checagens que o JSON Schema não consegue fazer. Ficha F-002, seção 4.
 */
import dados from '../../data/produtos.json';
import { type Aviso, aviso, erro, finito } from './tipos';
import { type PropriedadesTermicas, siebel } from './produto';
import type { PontoRespiracao } from './respiracao';

export type Categoria =
  | 'carnes' | 'aves' | 'pescados' | 'laticinios' | 'sorvetes_congelados'
  | 'frutas' | 'hortalicas' | 'flores' | 'bebidas' | 'outros';

export const CATEGORIAS_QUE_RESPIRAM: Categoria[] = ['frutas', 'hortalicas', 'flores'];

export interface ProdutoCatalogo {
  id: string;
  nome: string;
  sinonimos?: string[];
  categoria: Categoria;
  termico?: { tf_C: number; c1_kJ_kgK: number; c2_kJ_kgK?: number; hif_kJ_kg?: number; xw?: number; podeCongelar: boolean };
  respiracao?: { pontos: PontoRespiracao[] };
  armazenagem?: { tMin_C?: number; tMax_C?: number; urMin_pct?: number; urMax_pct?: number; vidaUtil?: string };
  volumeBruto_m3_t?: number;
  fonte: { ref: string; tabela?: string; observacao?: string };
  status: 'aprovado' | 'pendente';
  observacao?: string;
}

export interface EmbalagemCatalogo {
  id: string;
  nome: string;
  cMin_kJ_kgK: number;
  cMax_kJ_kgK: number;
  fonte: { ref: string; tabela?: string; observacao?: string };
  status: 'aprovado' | 'pendente';
  observacao?: string;
}

export interface Catalogo {
  versao: string;
  fontes: Record<string, string>;
  volumeBrutoPorCategoria_m3_t: Partial<Record<Categoria, number>>;
  fracaoUtilPaletes: number;
  produtos: ProdutoCatalogo[];
  embalagens: EmbalagemCatalogo[];
}

export const CATALOGO = dados as unknown as Catalogo;

/** Checagens de consistência que o schema não faz. Erros impedem o uso do catálogo. */
export function validarCatalogo(cat: Catalogo): Aviso[] {
  const avisos: Aviso[] = [];
  const ids = new Set<string>();
  for (const p of [...cat.produtos, ...cat.embalagens]) {
    if (ids.has(p.id)) avisos.push(erro('cat_id_repetido', `Id repetido no catálogo: ${p.id}.`));
    ids.add(p.id);
    if (!(p.fonte.ref in cat.fontes)) avisos.push(erro('cat_fonte', `${p.id}: fonte "${p.fonte.ref}" não cadastrada.`));
  }
  for (const p of cat.produtos) {
    const respira = CATEGORIAS_QUE_RESPIRAM.includes(p.categoria);
    if (respira && !p.respiracao) avisos.push(erro('cat_sem_resp', `${p.id}: produto que respira sem dados de respiração.`));
    if (!respira && p.respiracao) avisos.push(erro('cat_resp_indevida', `${p.id}: só frutas, hortaliças e flores respiram.`));
    const pts = p.respiracao?.pontos ?? [];
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].Rmin_mW_kg > pts[i].Rmax_mW_kg) avisos.push(erro('cat_resp_faixa', `${p.id}: respiração mínima maior que a máxima.`));
      if (i > 0 && pts[i].t_C <= pts[i - 1].t_C) avisos.push(erro('cat_resp_ordem', `${p.id}: pontos de respiração fora de ordem de temperatura.`));
    }
    const t = p.termico;
    if (t) {
      if (finito(t.c2_kJ_kgK) && t.c2_kJ_kgK >= t.c1_kJ_kgK) avisos.push(aviso('cat_c2', `${p.id}: c₂ deveria ser menor que c₁.`));
      if (finito(t.hif_kJ_kg) && finito(t.xw) && Math.abs(t.hif_kJ_kg - 334 * t.xw) > 0.15 * 334 * t.xw)
        avisos.push(aviso('cat_hif_xw', `${p.id}: calor latente longe de 334 × X_w.`));
    }
    const a = p.armazenagem;
    if (a && finito(a.tMin_C) && finito(a.tMax_C) && a.tMin_C > a.tMax_C) avisos.push(erro('cat_arm_t', `${p.id}: temperatura mínima maior que a máxima.`));
    if (a && finito(a.urMin_pct) && finito(a.urMax_pct) && a.urMin_pct > a.urMax_pct) avisos.push(erro('cat_arm_ur', `${p.id}: UR mínima maior que a máxima.`));
  }
  for (const e of cat.embalagens)
    if (e.cMin_kJ_kgK > e.cMax_kJ_kgK) avisos.push(erro('cat_emb_c', `${e.id}: calor específico mínimo maior que o máximo.`));
  return avisos;
}

export const produtoPorId = (id: string, cat: Catalogo = CATALOGO) => cat.produtos.find((p) => p.id === id);
export const embalagemPorId = (id: string, cat: Catalogo = CATALOGO) => cat.embalagens.find((e) => e.id === id);

/**
 * Propriedades térmicas: catálogo → Siebel (X_w) → bloquear.
 * Faltas do catálogo (c₂, h_if) são completadas por Siebel quando há X_w.
 */
export function resolverPropriedades(op: { produtoId?: string; xw?: number }, cat: Catalogo = CATALOGO):
  { props: PropriedadesTermicas | null; avisos: Aviso[] } {
  const xwOk = finito(op.xw) && op.xw >= 0 && op.xw <= 1;
  if (op.xw !== undefined && !xwOk) return { props: null, avisos: [erro('xw', 'Fração de água deve ficar entre 0 e 1.')] };
  const p = op.produtoId ? produtoPorId(op.produtoId, cat) : undefined;
  if (op.produtoId && !p) return { props: null, avisos: [erro('produto_desconhecido', `Produto "${op.produtoId}" não está no catálogo.`)] };
  const t = p?.termico;
  if (t) {
    const xw = xwOk ? op.xw! : t.xw;
    const s = finito(xw) ? siebel(xw) : null;
    return {
      props: {
        tf_C: t.tf_C, c1_kJ_kgK: t.c1_kJ_kgK,
        c2_kJ_kgK: t.c2_kJ_kgK ?? s?.c2_kJ_kgK, hif_kJ_kg: t.hif_kJ_kg ?? s?.hif_kJ_kg,
        podeCongelar: t.podeCongelar, origem: 'catalogo',
      },
      avisos: [],
    };
  }
  if (xwOk) return { props: siebel(op.xw!), avisos: [aviso('siebel', 'Propriedades estimadas (Siebel) pela fração de água.')] };
  return {
    props: null,
    avisos: [erro('produto_sem_props', p
      ? `${p.nome} não tem propriedades térmicas no catálogo: informe a fração de água.`
      : 'Escolha um produto do catálogo ou informe a fração de água.')],
  };
}

/** Calor específico de embalagem do catálogo: usa o máximo (lado conservador). */
export function calorEspecificoEmbalagem(id: string, cat: Catalogo = CATALOGO): number | null {
  return embalagemPorId(id, cat)?.cMax_kJ_kgK ?? null;
}

/** Volume bruto estimado da câmara (m³), só para pré-dimensionamento. Não entra na carga. */
export function volumeBrutoEstimado_m3(categoria: Categoria, massa_kg: number, cat: Catalogo = CATALOGO): number | null {
  const f = cat.volumeBrutoPorCategoria_m3_t[categoria];
  return f === undefined ? null : (massa_kg / 1000) * f;
}
