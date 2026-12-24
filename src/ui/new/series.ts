/**
 * Séries dos gráficos do tema New, tiradas da gravação real (uma leitura por segundo).
 * Pressões na unidade do app; SA e SR com a mesma regra do painel ao vivo
 * (orvalho para o SA, bolha para o SR, pressão corrigida pela altitude). Sem leitura → null (buraco na curva).
 */
import type { Gravacao, PontoManifold, PontoVacuometro } from '../../core/gravacao';
import { temperaturaSaturacao } from '../../core/saturacao';
import { manometricaParaAbsoluta, type UnidadePressao } from '../../core/unidades';
import { psiPara } from '../../bluetooth/painel';
import { fluidoDaConta, type EscolhaFluido } from '../../core/fluidoManifold';
import { baldes } from './geometria';

export interface PontoSerie {
  /** Hora do ponto (ms). */
  quando: number;
  baixa: number | null;
  alta: number | null;
  sa: number | null;
  sr: number | null;
  /** Saturações e pinças (°C), para a tabela e a exportação. */
  tEvap: number | null;
  tCond: number | null;
  tBaixa: number | null;
  tAlta: number | null;
}

export interface SeriesManifold {
  pontos: (PontoSerie | null)[];
  baixa: (number | null)[];
  alta: (number | null)[];
  sa: (number | null)[];
  sr: (number | null)[];
  fluido: string;
}

/** Contas de um ponto gravado (psig) no fluido e na altitude dados. */
export function contasDoPonto(p: PontoManifold, inicio: number, fluido: string, unidade: UnidadePressao, altitude: number): PontoSerie {
  const [t, pb, pa, tb, ta] = p;
  const tEvap = pb === null ? null : temperaturaSaturacao(fluido, manometricaParaAbsoluta(pb, 'psig', altitude), 'orvalho');
  const tCond = pa === null ? null : temperaturaSaturacao(fluido, manometricaParaAbsoluta(pa, 'psig', altitude), 'bolha');
  return {
    quando: inicio + t * 1000,
    baixa: pb === null ? null : psiPara(pb, unidade),
    alta: pa === null ? null : psiPara(pa, unidade),
    sa: tEvap !== null && tb !== null ? tb - tEvap : null,
    sr: tCond !== null && ta !== null ? tCond - ta : null,
    tEvap, tCond, tBaixa: tb, tAlta: ta,
  };
}

/**
 * Fluido da conta. Gravação terminada: o escolhido à mão naquele serviço, senão o do manifold naquele dia; a escolha
 * de agora não mexe nela. Em andamento: a mesma regra do painel ao vivo.
 */
export function fluidoDaGravacao(g: Gravacao | null, e: EscolhaFluido): string {
  if (g && g.fim !== null) return g.fluidoManual ?? fluidoDaConta(g.fluido, { fluido: e.fluido });
  return fluidoDaConta(g?.fluido, e);
}

/** Os últimos `minutos` da gravação em `n` pontos iguais até `agora` (ms). */
export function seriesManifold(g: Gravacao | null, agora: number, minutos: number, n: number, escolha: EscolhaFluido, unidade: UnidadePressao, altitude: number): SeriesManifold {
  const fluido = fluidoDaGravacao(g, escolha);
  const vazio = new Array<null>(n).fill(null);
  if (!g || g.manifold.length === 0) return { pontos: vazio, baixa: vazio, alta: vazio, sa: vazio, sr: vazio, fluido };
  const ate = (agora - g.inicio) / 1000;
  const pts = baldes(g.manifold, ate - minutos * 60, ate, n).map((p) => (p ? contasDoPonto(p, g.inicio, fluido, unidade, altitude) : null));
  return {
    pontos: pts,
    baixa: pts.map((p) => p?.baixa ?? null),
    alta: pts.map((p) => p?.alta ?? null),
    sa: pts.map((p) => p?.sa ?? null),
    sr: pts.map((p) => p?.sr ?? null),
    fluido,
  };
}

/** Acima de 20.000 mícrons o testo não mede: o ponto fica no topo da escala. */
export const FUNDO_VACUO = 20000;

/** Vácuo (mícrons) dos últimos `minutos` em `n` pontos. */
export function serieVacuo(g: Gravacao | null, agora: number, minutos: number, n: number): (number | null)[] {
  if (!g || g.vacuometro.length === 0) return new Array<null>(n).fill(null);
  const ate = (agora - g.inicio) / 1000;
  return baldes<PontoVacuometro>(g.vacuometro, ate - minutos * 60, ate, n).map((p) => (p ? (p[1] ?? FUNDO_VACUO) : null));
}

/** Linhas para o CSV do histórico (separador ";" e vírgula decimal, como as planilhas em português abrem). */
export function csvDoHistorico(pontos: readonly (PontoSerie | null)[], fluido: string, unidade: string): string {
  const f = (v: number | null, c = 1) => (v === null ? '' : v.toFixed(c).replace('.', ','));
  const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour12: false });
  const linhas = [
    ['Hora', 'Fluido', `Baixa (${unidade})`, `Alta (${unidade})`, 'SA (K)', 'SR (K)', 'Evap. (°C)', 'Cond. (°C)', 'Pinça baixa (°C)', 'Pinça alta (°C)'],
    ...pontos.filter((p): p is PontoSerie => p !== null).map((p) => [
      hora(p.quando), fluido, f(p.baixa, 2), f(p.alta, 2), f(p.sa), f(p.sr), f(p.tEvap), f(p.tCond), f(p.tBaixa), f(p.tAlta),
    ]),
  ];
  return `﻿${linhas.map((l) => l.join(';')).join('\r\n')}`;
}
