/**
 * Tipos comuns do módulo de carga térmica de câmaras (ficha F-002).
 * Unidades internas: energia em kJ por 24 h, potência em kW, temperatura em °C, massa em kg.
 */

export type NivelAviso = 'erro' | 'aviso';

export interface Aviso {
  /** erro bloqueia o cálculo; aviso calcula e mostra. */
  nivel: NivelAviso;
  codigo: string;
  texto: string;
}

export interface ResultadoParcela {
  id: string;
  nome: string;
  /** Energia em kJ por 24 h. NaN quando a parcela tem erro. */
  kJ_dia: number;
  /** Parte latente, quando conhecida (kJ por 24 h). */
  latente_kJ_dia?: number;
  /** Números usados em cada fórmula, para conferir. */
  memoria: string[];
  avisos: Aviso[];
}

export const erro = (codigo: string, texto: string): Aviso => ({ nivel: 'erro', codigo, texto });
export const aviso = (codigo: string, texto: string): Aviso => ({ nivel: 'aviso', codigo, texto });

export const temErro = (avisos: Aviso[]): boolean => avisos.some((a) => a.nivel === 'erro');

/** Número no formato brasileiro (vírgula decimal, ponto de milhar). */
export function fmt(n: number, casas = 2): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: 0 });
}

export const finito = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
