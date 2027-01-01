/**
 * Evaporadora preta de teto da adega: Serraff Force Dual, família FD 250, versão da linha Cave.
 * Números transcritos do catálogo 2025B enviado pelo Júlio (página 7, "Dados técnicos"). Não é regra da BCCT: só a tela 3D usa.
 */
import { interpolar } from '../camara-fria/equipamentos';

const KCAL_H_EM_W = 4186.8 / 3600;
/** Evaporação (°C) das colunas da tabela. */
export const TE_CAVE = [-25, -20, -15, -10, -5, 0, 5, 10] as const;
export interface Cave { modelo: string; ventiladores: number; comp: number; vazao: number; potencia: number; cap: readonly number[] }
/** Comprimento (m), vazão (m³/h), potência dos ventiladores (W) e capacidade (kcal/h, R-404A) por evaporação. */
export const CAVES: readonly Cave[] = [
  { modelo: 'FD 25130', ventiladores: 1, comp: 0.56, vazao: 1250, potencia: 132, cap: [1550, 1577, 1649, 1740, 1868, 1993, 2130, 2253] },
  { modelo: 'FD 25230', ventiladores: 2, comp: 0.96, vazao: 2500, potencia: 264, cap: [3101, 3154, 3298, 3479, 3735, 4002, 4284, 4506] },
  { modelo: 'FD 25330', ventiladores: 3, comp: 1.365, vazao: 3750, potencia: 396, cap: [4727, 4780, 4873, 5060, 5335, 5663, 6001, 6249] },
  { modelo: 'FD 25430', ventiladores: 4, comp: 1.765, vazao: 5000, potencia: 528, cap: [6281, 6366, 6574, 7006, 7518, 8110, 8611, 9046] },
];
/** Altura e largura (m), iguais nos quatro tamanhos. */
export const CAVE_ALTURA = 0.225, CAVE_LARGURA = 0.45;
/** O catálogo manda dividir a tabela por 1,55 para DT de 8 K, que é o DT da conta de adega do app. */
export const DT_CAVE = 8;
const DIVISOR_DT8 = 1.55;
/** Espaço (m) ao lado da evaporadora para a válvula de expansão e a parede. */
export const FOLGA_VALVULA = 0.5;

/** Capacidade (W) com DT de 8 K nesta evaporação. */
export const capacidadeCave = (e: Cave, evap: number) => (interpolar(TE_CAVE, e.cap, evap) * KCAL_H_EM_W) / DIVISOR_DT8;
/** Cabe neste comprimento (m) de adega? */
export const cabeCave = (e: Cave, comprimento: number) => e.comp + FOLGA_VALVULA <= comprimento + 1e-6;

export interface CaveEscolhida { e: Cave; cap: number; falta: boolean }
/** A menor que atende `w` watts e cabe no comprimento. Se nenhuma atende, a maior que cabe, com `falta`. */
export function escolherCave(w: number, evap: number, comprimento: number): CaveEscolhida {
  const cabem = CAVES.filter((e) => cabeCave(e, comprimento)), lista = cabem.length ? cabem : [CAVES[0]];
  const serve = lista.find((e) => capacidadeCave(e, evap) >= w), e = serve ?? lista[lista.length - 1];
  return { e, cap: capacidadeCave(e, evap), falta: !serve };
}
