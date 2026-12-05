/**
 * Compressor do simulador: princípio de compressão × construção da carcaça.
 * Só modelo (sem desenho). As combinações "atípicas" existem no mercado, mas são raras;
 * o simulador mostra assim mesmo e avisa. Lista de atípicas a confirmar pelo Júlio.
 */

/** Os 7 princípios de compressão mostrados no simulador. */
export const PRINCIPIOS_COMPRESSOR = [
  'alternativo', // pistão e biela
  'scroll', // espirais fixa e orbital
  'parafuso', // rotores helicoidais
  'centrifugo', // turbo, impelidor em alta rotação
  'rotativo', // pistão rolante (splits pequenos)
  'linear', // pistão acionado direto por campo eletromagnético, sem biela
  'palhetas', // rotor excêntrico com palhetas deslizantes
] as const;
export type PrincipioCompressor = (typeof PRINCIPIOS_COMPRESSOR)[number];

/** As 3 construções de carcaça. */
export const CONSTRUCOES_COMPRESSOR = ['hermetico', 'semi_hermetico', 'aberto'] as const;
export type ConstrucaoCompressor = (typeof CONSTRUCOES_COMPRESSOR)[number];

export interface CompressorConfig {
  readonly principio: PrincipioCompressor;
  readonly construcao: ConstrucaoCompressor;
}

export const NOME_PRINCIPIO: Readonly<Record<PrincipioCompressor, string>> = {
  alternativo: 'Alternativo (pistão)',
  scroll: 'Scroll',
  parafuso: 'Parafuso',
  centrifugo: 'Centrífugo (turbo)',
  rotativo: 'Rotativo (pistão rolante)',
  linear: 'Linear',
  palhetas: 'Rotativo de palhetas',
};

export const NOME_CONSTRUCAO: Readonly<Record<ConstrucaoCompressor, string>> = {
  hermetico: 'Hermético',
  semi_hermetico: 'Semi-hermético',
  aberto: 'Aberto (motor externo)',
};

/** Combinações raras e o motivo. Chave: "principio/construcao". A CONFIRMAR com o Júlio. */
const ATIPICAS: Readonly<Record<string, string>> = {
  'scroll/semi_hermetico': 'Scroll quase sempre é hermético (soldado); semi-hermético é raro.',
  'centrifugo/hermetico': 'Centrífugo costuma ser aberto ou semi-hermético; hermético soldado é raro.',
  'rotativo/semi_hermetico': 'Rotativo de pistão rolante é feito hermético (splits e geladeiras).',
  'rotativo/aberto': 'Rotativo de pistão rolante é feito hermético (splits e geladeiras).',
  'linear/semi_hermetico': 'Compressor linear só existe hermético (geladeiras).',
  'linear/aberto': 'Compressor linear só existe hermético (geladeiras).',
  'palhetas/semi_hermetico': 'Palhetas aparece hermético (pequeno) ou aberto; semi-hermético é raro.',
};

export interface Atipicidade {
  readonly atipica: boolean;
  /** Explicação curta quando atípica; vazio quando é uma combinação comum. */
  readonly motivo: string;
}

/** Função pura: diz se a combinação princípio × construção é atípica. */
export function detectarCombinacaoAtipica(c: CompressorConfig): Atipicidade {
  const motivo = ATIPICAS[`${c.principio}/${c.construcao}`];
  return Object.freeze({ atipica: motivo !== undefined, motivo: motivo ?? '' });
}

/** Cria a configuração imutável. */
export function compressor(principio: PrincipioCompressor, construcao: ConstrucaoCompressor): CompressorConfig {
  return Object.freeze({ principio, construcao });
}

/** Todas as 21 combinações (7 × 3), na ordem das listas. */
export function todasCombinacoesCompressor(): readonly CompressorConfig[] {
  return Object.freeze(PRINCIPIOS_COMPRESSOR.flatMap((p) => CONSTRUCOES_COMPRESSOR.map((c) => compressor(p, c))));
}
