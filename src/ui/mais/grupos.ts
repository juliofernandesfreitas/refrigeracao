/** Só um grupo do Mais pode ficar aberto; toda entrada no menu começa recolhida. */
export type GrupoMais = 'manifold' | 'consulta' | 'configuracoes' | 'app';
export const GRUPO_INICIAL: GrupoMais | null = null;
export function alternarGrupo(atual: GrupoMais | null, escolhido: GrupoMais): GrupoMais | null {
  return atual === escolhido ? null : escolhido;
}
