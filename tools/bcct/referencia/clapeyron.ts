/**
 * BCCT · etapa K · implementação de referência da equação de Clapeyron (EQ-0001, forma geral) e das
 * aproximações de Clausius-Clapeyron (formas diferencial e integrada; MOD-0001).
 *
 * Só build e testes: executa os casos CV-0001 e CV-0002. Não é código do app e não muda nenhum cálculo do
 * aplicativo. As expressões textuais das entradas nunca são avaliadas: o cálculo é sempre uma função daqui.
 * Unidades SI: T em K, p em Pa, v em m³/kg, h em J/kg, R_esp em J/(kg·K).
 *
 * Complementação da K+ (KP-01): o marcador BCCT fica no bloco de comentário de cada função e liga aquela função, e não
 * o arquivo inteiro, às entradas que ela implementa.
 */
import { ErroDeDominio, ErroDeEntrada } from './erros';

function positivo(nome: string, x: number): void {
  if (!Number.isFinite(x) || x <= 0) throw new ErroDeEntrada(`${nome} deve ser finito e positivo (recebido ${x})`);
}

// BCCT: EQ-0001
/**
 * Forma geral (exata no equilíbrio de fases de substância pura): h_lv = T·(dp/dT)·(v_v − v_l).
 * Aceita v_v = v_l (ponto crítico, onde h_lv = 0); recusa v_v < v_l, que não é o par vapor/líquido.
 */
export function entalpiaDeVaporizacao(T: number, dpdT: number, v_v: number, v_l: number): number {
  positivo('T', T);
  positivo('v_v', v_v);
  positivo('v_l', v_l);
  if (!Number.isFinite(dpdT)) throw new ErroDeEntrada(`dp/dT não finito: ${dpdT}`);
  if (v_v < v_l) throw new ErroDeEntrada('v_v < v_l: os volumes não são do vapor e do líquido saturados');
  return T * dpdT * (v_v - v_l);
}

// BCCT: EQ-0001
/** Forma geral resolvida para a inclinação: dp/dT = h_lv / (T·(v_v − v_l)). Indefinida no ponto crítico. */
export function inclinacaoClapeyron(T: number, h_lv: number, v_v: number, v_l: number): number {
  positivo('T', T);
  positivo('v_v', v_v);
  positivo('v_l', v_l);
  if (!Number.isFinite(h_lv)) throw new ErroDeEntrada(`h_lv não finito: ${h_lv}`);
  if (!(v_v > v_l)) throw new ErroDeDominio('v_v − v_l deve ser positivo (no ponto crítico a forma resolvida para dp/dT é indefinida)');
  return h_lv / (T * (v_v - v_l));
}

// BCCT: EQ-0001, EQ-0002
/**
 * Clausius-Clapeyron, forma diferencial: dp/dT = p·h_lv/(R_esp·T²).
 * Hipóteses: v_l desprezível diante de v_v; vapor como gás ideal (p·v_v = R_esp·T).
 * Razão exata em relação à forma geral: (dp/dT)_CC / (dp/dT)_Clapeyron = Z_v·(1 − v_l/v_v).
 */
export function inclinacaoClausiusClapeyron(T: number, p: number, h_lv: number, R_esp: number): number {
  positivo('T', T);
  positivo('p', p);
  positivo('R_esp', R_esp);
  if (!Number.isFinite(h_lv)) throw new ErroDeEntrada(`h_lv não finito: ${h_lv}`);
  return (p * h_lv) / (R_esp * T * T);
}

// BCCT: MOD-0001, EQ-0001, EQ-0002
/**
 * Clausius-Clapeyron, forma integrada com h_lv constante (MOD-0001):
 * ln(p2/p1) = −(h_lv/R_esp)·(1/T2 − 1/T1).
 */
export function pressaoIntegrada(p1: number, T1: number, T2: number, h_lv: number, R_esp: number): number {
  positivo('p1', p1);
  positivo('T1', T1);
  positivo('T2', T2);
  positivo('R_esp', R_esp);
  if (!Number.isFinite(h_lv)) throw new ErroDeEntrada(`h_lv não finito: ${h_lv}`);
  return p1 * Math.exp(-(h_lv / R_esp) * (1 / T2 - 1 / T1));
}
