/**
 * Gerador de Parâmetros: tipos comuns ao intérprete do texto, às regras e ao mapeamento para o controlador.
 * Tudo aqui é determinístico e roda sem internet: o mesmo pedido dá sempre a mesma tabela.
 */
import type { Papel } from '../tipos';

export type Aplicacao = 'congelados' | 'resfriados' | 'cervejeira' | 'adega' | 'balcao';
export type TipoDegelo = 'natural' | 'eletrico' | 'gas_quente';
export type ModoVentilador = 'com_compressor' | 'continuo';

export const APLICACOES: readonly { id: Aplicacao; nome: string }[] = [
  { id: 'congelados', nome: 'Congelados' },
  { id: 'resfriados', nome: 'Resfriados' },
  { id: 'cervejeira', nome: 'Cervejeira' },
  { id: 'adega', nome: 'Adega' },
  { id: 'balcao', nome: 'Balcão frigorífico' },
];

export const TIPOS_DEGELO: readonly { id: TipoDegelo; nome: string }[] = [
  { id: 'natural', nome: 'Natural (parada)' },
  { id: 'eletrico', nome: 'Elétrico (resistência)' },
  { id: 'gas_quente', nome: 'Gás quente' },
];

export const nomeAplicacao = (a: Aplicacao) => APLICACOES.find((x) => x.id === a)!.nome;
export const nomeDegelo = (d: TipoDegelo) => TIPOS_DEGELO.find((x) => x.id === d)!.nome;

/** O que o técnico pediu. Tudo é opcional: o que faltar vira padrão técnico seguro, marcado "assumido". */
export interface Pedido {
  aplicacao?: Aplicacao;
  /** °C */
  setpoint?: number;
  /** °C */
  diferencial?: number;
  degelo?: TipoDegelo;
  degelosPorDia?: number;
  /** Horas entre o início de um degelo e o do próximo. */
  intervaloDegeloH?: number;
  /** Minutos. */
  duracaoDegeloMin?: number;
  /** °C no sensor do evaporador. */
  fimDegeloC?: number;
  /** Tempo mínimo de compressor desligado, em minutos. */
  retardoCompressorMin?: number;
  /** Gotejamento (drenagem) depois do degelo, em minutos. */
  gotejamentoMin?: number;
  /** 1 = só ambiente; 2 = ambiente e evaporador. */
  sensores?: 1 | 2;
  ventilador?: ModoVentilador;
  ventiladorNoDegelo?: boolean;
  alarmeAltaC?: number;
  alarmeBaixaC?: number;
}

export type CampoPedido = keyof Pedido;

/**
 * De onde veio cada valor:
 * - informado: o técnico disse (texto ou atalho);
 * - calculado: regra aplicada sobre o que foi informado (ex.: 4 degelos por dia → intervalo de 6 h);
 * - assumido: o técnico não disse nada; entrou um padrão técnico seguro que precisa ser revisado.
 */
export type Origem = 'informado' | 'calculado' | 'assumido';

/** Valor de engenharia, antes de virar código: temperatura em °C, tempo em minutos, escolha pelo significado. */
export interface ValorReceita {
  valor: number | string;
  origem: Origem;
  justificativa: string;
  /** Preenchido quando uma regra de segurança mudou o que foi pedido. */
  ajuste?: string;
}

export type Receita = Partial<Record<Papel, ValorReceita>>;

export interface Aviso { nivel: 'atencao' | 'critico'; texto: string }
