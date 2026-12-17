/** Conversões de pressão e correção barométrica por altitude. */

export type UnidadePressao = 'psig' | 'bar' | 'kPa' | 'kgfcm2';

export const UNIDADES: { id: UnidadePressao; rotulo: string; kPaPorUnidade: number }[] = [
  { id: 'psig', rotulo: 'psig', kPaPorUnidade: 6.894757 },
  { id: 'bar', rotulo: 'bar', kPaPorUnidade: 100 },
  { id: 'kPa', rotulo: 'kPa', kPaPorUnidade: 1 },
  { id: 'kgfcm2', rotulo: 'kgf/cm²', kPaPorUnidade: 98.0665 },
];

export const P_ATM_NIVEL_MAR = 101.325;

/** Pressão atmosférica padrão (kPa) na altitude h (m). */
export function pressaoAtmosferica(altitudeM: number): number {
  return 101.325 * Math.pow(1 - 2.25577e-5 * altitudeM, 5.25588);
}

function fator(u: UnidadePressao): number {
  return UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;
}

/**
 * Converte a leitura do manômetro (pressão relativa à atmosfera local) em pressão absoluta (kPa).
 * Vale para analógico e para a pressão mostrada no digital: os dois medem contra a atmosfera
 * do local. (A compensação do digital só corrige a temperatura de saturação que ele mesmo mostra.)
 */
export function manometricaParaAbsoluta(leitura: number, unidade: UnidadePressao, altitudeM: number): number {
  return leitura * fator(unidade) + pressaoAtmosferica(altitudeM);
}

/** Pressão absoluta (kPa) para leitura manométrica ao nível do mar na unidade escolhida. */
export function absolutaParaManometrica(pAbsKPa: number, unidade: UnidadePressao): number {
  return (pAbsKPa - P_ATM_NIVEL_MAR) / fator(unidade);
}

/** Referência da leitura de pressão: manométrica (contra a atmosfera local) ou absoluta (contra o vácuo). */
export type TipoPressao = 'manometrica' | 'absoluta';

/** Nome da unidade conforme a referência: psig/psia, barg/bara, kPa(g)/kPa(a), kgf/cm²(g)/(a). */
export function rotuloPressao(unidade: UnidadePressao, tipo: TipoPressao): string {
  const g = tipo === 'manometrica';
  switch (unidade) {
    case 'psig': return g ? 'psig' : 'psia';
    case 'bar': return g ? 'barg' : 'bara';
    case 'kPa': return g ? 'kPa(g)' : 'kPa(a)';
    case 'kgfcm2': return g ? 'kgf/cm²(g)' : 'kgf/cm²(a)';
  }
}

export interface AtmosferaLocal {
  /** Pressão atmosférica local (kPa absolutos). */
  kPa: number;
  /** 'medida': informada pelo técnico (barômetro); 'estimada': calculada pela altitude. */
  origem: 'medida' | 'estimada';
}

/**
 * Atmosfera usada para passar de absoluta a manométrica. A medida (se válida) substitui a estimada pela
 * altitude: nunca se somam as duas correções.
 */
export function atmosferaLocal(altitudeM: number, medidaKPa?: number | null): AtmosferaLocal {
  if (medidaKPa !== undefined && medidaKPa !== null && Number.isFinite(medidaKPa) && medidaKPa >= 50 && medidaKPa <= 110) {
    return { kPa: medidaKPa, origem: 'medida' };
  }
  return { kPa: pressaoAtmosferica(altitudeM), origem: 'estimada' };
}

/** Pressão absoluta (kPa) → valor na unidade e na referência pedidas. */
export function absolutaParaLeitura(pAbsKPa: number, unidade: UnidadePressao, tipo: TipoPressao, patmKPa: number): number {
  return (tipo === 'absoluta' ? pAbsKPa : pAbsKPa - patmKPa) / fator(unidade);
}

/** Valor digitado/lido na unidade e na referência dadas → pressão absoluta (kPa), a base dos cálculos. */
export function leituraParaAbsoluta(leitura: number, unidade: UnidadePressao, tipo: TipoPressao, patmKPa: number): number {
  return leitura * fator(unidade) + (tipo === 'absoluta' ? 0 : patmKPa);
}
