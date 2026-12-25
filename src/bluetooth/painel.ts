/**
 * Contas do painel ao vivo do manifold: pressões na unidade do app, mínimo e máximo desde que conectou,
 * saturação de evaporação (orvalho) e de condensação (bolha), pinças, SA e SR.
 * Mesma regra do Diagnóstico: orvalho para o SA, bolha para o SR, pressão corrigida pela altitude.
 */
import type { LeituraElitech } from './elitech';
import { fluidoDaConta, type EscolhaFluido } from '../core/fluidoManifold';
import { temperaturaSaturacao } from '../core/saturacao';
import { UNIDADES, manometricaParaAbsoluta, type UnidadePressao } from '../core/unidades';

const KPA_POR_PSI = 6.894757;

/** Pressão do manifold (psi manométrico) na unidade escolhida no app. */
export function psiPara(psi: number, unidade: UnidadePressao): number {
  return (psi * KPA_POR_PSI) / UNIDADES.find((u) => u.id === unidade)!.kPaPorUnidade;
}

/** Mínimo e máximo das pressões (em psi, como o manifold manda). */
export interface Extremos {
  pBaixa: [number, number] | null;
  pAlta: [number, number] | null;
}

export const SEM_EXTREMOS: Extremos = { pBaixa: null, pAlta: null };

const juntar = (f: [number, number] | null, v: number | null): [number, number] | null =>
  v === null ? f : f ? [Math.min(f[0], v), Math.max(f[1], v)] : [v, v];

/** Soma uma leitura aos extremos. */
export function somarExtremos(e: Extremos, l: LeituraElitech): Extremos {
  return { pBaixa: juntar(e.pBaixa, l.pBaixa), pAlta: juntar(e.pAlta, l.pAlta) };
}

export interface ContasPainel {
  /** Fluido usado na conta (o escolhido à mão; senão o do manifold; se ele não for conhecido, o do app). */
  fluido: string;
  pBaixa: number | null;
  pAlta: number | null;
  /** Saturação de evaporação (orvalho), °C. */
  tEvap: number | null;
  /** Saturação de condensação (bolha), °C. */
  tCond: number | null;
  tBaixa: number | null;
  tAlta: number | null;
  /** Superaquecimento total (pinça da baixa − evaporação). */
  sa: number | null;
  /** Sub-resfriamento (condensação − pinça da alta). */
  sr: number | null;
}

export function contasDoPainel(l: LeituraElitech, escolha: EscolhaFluido, unidade: UnidadePressao, altitude: number): ContasPainel {
  const fluido = fluidoDaConta(l.fluido, escolha);
  const tEvap = l.pBaixa === null ? null : temperaturaSaturacao(fluido, manometricaParaAbsoluta(l.pBaixa, 'psig', altitude), 'orvalho');
  const tCond = l.pAlta === null ? null : temperaturaSaturacao(fluido, manometricaParaAbsoluta(l.pAlta, 'psig', altitude), 'bolha');
  return {
    fluido,
    pBaixa: l.pBaixa === null ? null : psiPara(l.pBaixa, unidade),
    pAlta: l.pAlta === null ? null : psiPara(l.pAlta, unidade),
    tEvap, tCond,
    tBaixa: l.tBaixa, tAlta: l.tAlta,
    sa: tEvap !== null && l.tBaixa !== null ? l.tBaixa - tEvap : null,
    sr: tCond !== null && l.tAlta !== null ? tCond - l.tAlta : null,
  };
}

/** Fundo da escala do mostrador em psi: 250 na baixa e 600 na alta (como os manômetros), crescendo se passar. */
export function fundoEscalaPsi(lado: 'baixa' | 'alta', maiorPsi: number): number {
  const base = lado === 'baixa' ? 250 : 600;
  const passo = lado === 'baixa' ? 50 : 100;
  return Math.max(base, Math.ceil((maiorPsi * 1.1) / passo) * passo);
}
