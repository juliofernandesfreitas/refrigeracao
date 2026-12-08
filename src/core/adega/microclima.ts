/**
 * Microclima alvo da adega por uso e avisos de setpoint e umidade. Ficha F-007, seção 1.1.
 * Umidade que o equipamento tira (paradoxo do SHR), seção 1.2.
 */
import type { Faixa } from '../perfis';
import { type Aviso, aviso, fmt } from '../cargaTermica/tipos';

export type UsoAdega = 'guarda' | 'barricas' | 'servico_espumante' | 'servico_branco_rose' | 'servico_tinto_jovem' | 'servico_tinto_encorpado';

export interface FaixaAdega { nome: string; t: Faixa; tPadrao: number; ur: Faixa; urPadrao: number; urAceitavel?: Faixa }

export const MICROCLIMA_ADEGA: Record<UsoAdega, FaixaAdega> = {
  guarda: { nome: 'Guarda (envelhecimento)', t: [12, 14], tPadrao: 13, ur: [60, 65], urPadrao: 65, urAceitavel: [50, 70] },
  barricas: { nome: 'Sala de barricas', t: [12, 15], tPadrao: 13, ur: [75, 85], urPadrao: 80 },
  servico_espumante: { nome: 'Serviço: espumantes', t: [5, 8], tPadrao: 6, ur: [55, 70], urPadrao: 65 },
  servico_branco_rose: { nome: 'Serviço: brancos e rosés', t: [7, 12], tPadrao: 9, ur: [55, 70], urPadrao: 65 },
  servico_tinto_jovem: { nome: 'Serviço: tintos jovens', t: [11, 16], tPadrao: 14, ur: [55, 70], urPadrao: 65 },
  servico_tinto_encorpado: { nome: 'Serviço: tintos encorpados', t: [15, 18], tPadrao: 16, ur: [55, 70], urPadrao: 60 },
};

export function conferirMicroclima(uso: UsoAdega, tC: number, urPct: number): Aviso[] {
  const f = MICROCLIMA_ADEGA[uso];
  const r: Aviso[] = [];
  if (tC < f.t[0] || tC > f.t[1]) r.push(aviso('micro_t', `Para ${f.nome.toLowerCase()}, o alvo é de ${fmt(f.t[0], 0)} a ${fmt(f.t[1], 0)} °C.`));
  if (uso === 'guarda' && urPct < 50) r.push(aviso('micro_ur_baixa', 'Abaixo de 50% de umidade as rolhas ressecam e o vinho oxida.'));
  if ((uso === 'barricas' ? urPct > 85 : urPct > 70)) r.push(aviso('micro_ur_alta', 'Acima de 70 a 75% de umidade aparece mofo em rótulos e rolhas.'));
  if (uso !== 'guarda' && uso !== 'barricas' && urPct < 55) r.push(aviso('micro_ur_servico', 'Para serviço, a umidade fica de 55 a 70%.'));
  return r;
}

/** Calor latente de vaporização adotado (kJ/kg). */
export const H_FG = 2450;

/** SHR de referência: climatizador de adega 0,92; ar-condicionado de conforto (split comum) 0,75. */
export const SHR_CLIMATIZADOR_ADEGA = 0.92;
export const SHR_SPLIT_CONFORTO = 0.75;

/** Água que o equipamento tira do ar: q_lat = q_sens·(1 − SHR)/SHR; ṁ = q_lat·3,6/h_fg. */
export function aguaRemovida(qSens_W: number, shr: number): { qLat_W: number; kg_h: number } {
  const qLat = (qSens_W * (1 - shr)) / shr;
  return { qLat_W: qLat, kg_h: (qLat * 3.6) / H_FG };
}
