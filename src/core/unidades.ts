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
