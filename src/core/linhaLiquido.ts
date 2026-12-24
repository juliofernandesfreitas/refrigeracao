/**
 * Sub-resfriamento que sobra na entrada da válvula de expansão (ficha F-001).
 * Uma subida na linha de líquido (ΔP = ρ·g·Δz) e as perdas em filtro secador e solenoide baixam a pressão
 * antes da válvula; com isso a temperatura de bolha cai e o SR medido na saída do condensador diminui.
 * Se o SR chega a zero, forma flash gas antes da válvula (perde capacidade, oscila e desgasta o orifício).
 */
import dens from '../data/densidade-liquido.json';
import { fluido, temperaturaSaturacao } from './saturacao';
import { manometricaParaAbsoluta, UNIDADES, type UnidadePressao } from './unidades';

const G = 9.80665;
const TABELA = dens.fluidos as Record<string, (number | null)[]>;

/** Densidade do líquido saturado (kg/m³) na temperatura tC, interpolando a tabela do CoolProp. */
export function densidadeLiquido(fluidoId: string, tC: number): number | null {
  const tab = TABELA[fluidoId];
  if (!tab) return null;
  const { tmin } = fluido(fluidoId);
  const i = Math.floor(tC - tmin);
  if (i < 0 || i + 1 >= tab.length) return null;
  const a = tab[i], b = tab[i + 1];
  if (a == null || b == null) return null;
  return a + (b - a) * (tC - (tmin + i));
}

/** Alguns fluidos antigos só têm pressão de vapor publicada, sem densidade. */
export const temDensidade = (fluidoId: string): boolean => TABELA[fluidoId] !== undefined;

export interface EntradaLinha {
  fluido: string;
  unidade: UnidadePressao;
  altitude: number;
  /** Pressão de alta lida no manômetro (saída do condensador ou do reservatório). */
  pAlta: number;
  /** Temperatura da linha de líquido no mesmo ponto (°C). */
  tLiquido: number;
  /** Desnível até a válvula (m): positivo = subida, negativo = descida. */
  desnivel: number;
  /** Perda em filtro secador, solenoide e tubo, na unidade do manômetro (opcional). */
  perdaExtra?: number;
}

export interface ResultadoLinha {
  /** Temperatura de bolha na pressão de alta (°C). */
  tBolha: number;
  /** SR medido no ponto da leitura (K). */
  srMedido: number;
  /** Densidade do líquido usada (kg/m³). */
  densidade: number;
  /** Perda de pressão pela coluna de líquido (kPa; negativa numa descida). */
  perdaColuna: number;
  /** Perda total até a válvula (kPa). */
  perdaTotal: number;
  /** SR consumido até a válvula (K). */
  srPerdido: number;
  /** SR que chega à válvula (K). */
  srValvula: number;
  /** Quanto SR cada metro de subida consome neste fluido e temperatura (K/m). */
  srPorMetro: number;
  /** Forma flash gas antes da válvula (SR na válvula ≤ 0). */
  flash: boolean;
}

export function srNaValvula(e: EntradaLinha): ResultadoLinha | null {
  const kPaUni = UNIDADES.find((u) => u.id === e.unidade)!.kPaPorUnidade;
  const pA = manometricaParaAbsoluta(e.pAlta, e.unidade, e.altitude);
  const tBolha = temperaturaSaturacao(e.fluido, pA, 'bolha');
  const rho = densidadeLiquido(e.fluido, e.tLiquido);
  if (tBolha === null || rho === null) return null;
  const porMetro = (rho * G) / 1000; // kPa por metro de coluna
  const perdaColuna = porMetro * e.desnivel;
  const perdaTotal = perdaColuna + (e.perdaExtra ?? 0) * kPaUni;
  const tBolhaValvula = temperaturaSaturacao(e.fluido, pA - perdaTotal, 'bolha');
  const tUmMetro = temperaturaSaturacao(e.fluido, pA - porMetro, 'bolha');
  if (tBolhaValvula === null || tUmMetro === null) return null;
  const srMedido = tBolha - e.tLiquido;
  const srValvula = tBolhaValvula - e.tLiquido;
  return {
    tBolha, srMedido, densidade: rho, perdaColuna, perdaTotal,
    srPerdido: tBolha - tBolhaValvula, srValvula, srPorMetro: tBolha - tUmMetro,
    flash: srValvula <= 0,
  };
}
