/**
 * Balanço de massa de vapor d'água da adega, por dia (PET-AD-004). Não prevê a umidade relativa final: compara a água
 * que entra com a que o equipamento tira enquanto cuida do calor sensível.
 */
import { aguaRemovida } from './microclima';

/** O que entra de água e o calor sensível do dia, sem folga de segurança nem horas de compressor. */
export interface AguaDaAdega {
  /** Água trazida pelo ar (kg/dia). Negativa quando o ar de fora é mais seco que o da adega e leva água embora. */
  ar_kg_dia: number;
  pessoas_kg_dia: number;
  sensivel_kJ_dia: number;
}

/**
 * Água que o equipamento tira por dia (kg). Ele liga para tirar o calor sensível e, junto, condensa a água que o
 * SHR dele dá: q_lat = q_sens·(1 − SHR)/SHR. Por isso não depende das horas ligado.
 */
export const aguaTirada = (sensivel_kJ_dia: number, shr: number) => aguaRemovida(sensivel_kJ_dia / 86.4, shr).kg_h * 24;

/** Horas por dia que a capacidade sensível leva para tirar o calor sensível do dia. */
export const horasLigado = (sensivel_kJ_dia: number, qS_W: number) => sensivel_kJ_dia / (qS_W * 3.6);
