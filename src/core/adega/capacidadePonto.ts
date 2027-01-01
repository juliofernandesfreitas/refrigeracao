/**
 * Capacidade estimada do compressor no ponto medido, a partir do valor do catálogo:
 * Q = Q_cat × [ρ_v(Te)·(h_v(Te) − h_L)] / [o mesmo na condição do catálogo].
 * Supõe o mesmo rendimento volumétrico e o mesmo superaquecimento nos dois pontos: é estimativa. A curva do fabricante vale mais.
 */
import dados from '../../data/capacidade-ponto.json';
import type { Aplicacao, Compressor } from '../compressores';

/** Evaporação e líquido do catálogo (°C). Evaporação de compressores.json; líquido a 32,2 °C da condição ASHRAE (a confirmar por modelo). */
export const CONDICAO: Record<Aplicacao, { evap: number; liq: number }> = {
  LBP: { evap: -23.3, liq: 32.2 }, MBP: { evap: -6.7, liq: 32.2 }, HBP: { evap: 7.2, liq: 32.2 },
};

const tabelas = dados.fluidos as Record<string, { rhoV: number[]; hV: number[]; hL: number[] }>;
function ler(tab: number[], min: number, t: number): number | null {
  const x = t - min, i = Math.floor(x);
  if (!(x >= 0) || x > tab.length - 1) return null;
  return i === tab.length - 1 ? tab[i] : tab[i] + (x - i) * (tab[i + 1] - tab[i]);
}

/** Efeito por volume aspirado (kJ/m³); null fora da tabela. */
export function efeitoVolumetrico(fluido: string, evapC: number, liqC: number): number | null {
  const f = tabelas[fluido];
  if (!f) return null;
  const rho = ler(f.rhoV, dados.evapMin, evapC), hv = ler(f.hV, dados.evapMin, evapC), hl = ler(f.hL, dados.liqMin, liqC);
  return rho === null || hv === null || hl === null ? null : rho * (hv - hl);
}

export function capacidadeNoPonto(c: Compressor, evapC: number, liqC: number): { W: number; razao: number; memoria: string } | null {
  const ref = CONDICAO[c.aplicacao[0]];
  const a = efeitoVolumetrico(c.fluido, evapC, liqC), b = efeitoVolumetrico(c.fluido, ref.evap, ref.liq);
  if (a === null || b === null || !(a > 0)) return null;
  const n = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
  return { W: (c.capacidade_W * a) / b, razao: a / b,
    memoria: `${c.capacidade_W} W (catálogo, evaporação ${n(ref.evap)} °C) × ${n(a, 0)} / ${n(b, 0)} kJ/m³ = ${n((c.capacidade_W * a) / b, 0)} W (evaporação ${n(evapC)} °C, líquido ${n(liqC)} °C)` };
}
