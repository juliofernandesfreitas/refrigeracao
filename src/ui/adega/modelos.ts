/** Modelos prontos de adega (ponto de partida: os valores são escolhas do app, a confirmar) e os salvos pelo técnico. */
import { FORM_PADRAO, type FormAdega, type IdSuperficie, type SuperficieForm } from '../cargaAdega';

type SupParcial = Partial<Record<IdSuperficie, Partial<SuperficieForm>>>;
export interface ModeloAdega { id: string; nome: string; campos: Partial<Omit<FormAdega, 'superficies'>>; superficies: SupParcial }

const todas = (m: Partial<SuperficieForm>): SupParcial => ({ frente: m, fundo: m, esquerda: m, direita: m });

export const MODELOS: ModeloAdega[] = [
  { id: 'residencial', nome: 'Residencial de vidro', superficies: { frente: { vidroTodo: true } },
    campos: { uso: 'guarda', usoPorta: 'normal', pessoasN: '1', pessoasH: '0,5', luzWm2: '4', luzH: '2', repDia: '0' } },
  { id: 'restaurante', nome: 'Restaurante', superficies: { frente: { vidroTodo: true } },
    campos: { uso: 'guarda', usoPorta: 'intenso', pessoasN: '1', pessoasH: '2', luzWm2: '4', luzH: '10', repDia: '24' } },
  { id: 'loja', nome: 'Loja', superficies: { frente: { vidroTodo: true } },
    campos: { uso: 'guarda', usoPorta: 'intenso', pessoasN: '2', pessoasH: '3', luzWm2: '6', luzH: '10', repDia: '24' } },
  { id: 'barricas', nome: 'Sala de barricas', superficies: todas({ construcao: 'alvenaria' }),
    campos: { uso: 'barricas', usoPorta: 'longa-estocagem', pessoasN: '1', pessoasH: '1', luzWm2: '2', luzH: '2', repDia: '0' } },
];

/** O que é da obra, e não do modelo. */
const DA_OBRA = ['modo', 'nome', 'c', 'l', 'a', 'local', 'altitude', 'latitude', 'ruaT', 'ruaUr', 'salaT', 'salaUr', 'arSala'] as const;

/** Começa do modelo e mantém as medidas, o local e a sala. Nada do modelo conta como informado. */
export function aplicarModelo(f: FormAdega, m: ModeloAdega): FormAdega {
  const daObra = Object.fromEntries(DA_OBRA.map((k) => [k, f[k]])) as Partial<FormAdega>;
  return {
    ...FORM_PADRAO, ...m.campos, ...daObra,
    superficies: FORM_PADRAO.superficies.map((s) => ({ ...s, ...m.superficies[s.id], id: s.id })),
    informados: f.informados.filter((x) => (DA_OBRA as readonly string[]).includes(x)),
  };
}

// ---------- Modelos do técnico ----------

export const CHAVE_MODELOS = 'refrigeracao.modelosAdega.v1';
const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function lerModelos(txt: string | null): ModeloAdega[] {
  try {
    const x: unknown = JSON.parse(txt ?? '[]');
    return Array.isArray(x) ? x.filter((m): m is ModeloAdega => objeto(m) && typeof m.id === 'string' && typeof m.nome === 'string' && objeto(m.campos) && objeto(m.superficies)) : [];
  } catch { return []; }
}

export function criarModelo(f: FormAdega, nome: string, id: string): ModeloAdega {
  const campos = { ...f } as Partial<FormAdega>;
  for (const k of [...DA_OBRA, 'superficies', 'informados'] as const) delete campos[k];
  // A área digitada é da obra; "parede toda de vidro" acompanha as medidas.
  return { id, nome: nome.trim(), campos, superficies: Object.fromEntries(f.superficies.map((s) => [s.id, { ...s, area: '' }])) };
}
