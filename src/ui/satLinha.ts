import { FLUIDOS, satDoCampo, type Lado } from '../core/saturacao';
import { fmt } from './campos';
import type { Config } from './config';
import { lerNumero } from './campos';

export type PapelSat = 'baixa' | 'alta' | 'estatica';

const REGRA: Record<PapelSat, { sigla: string; lado: Lado; nome: string }> = {
  baixa: { sigla: 'Ev', lado: 'orvalho', nome: 'orvalho' },
  alta: { sigla: 'Co', lado: 'bolha', nome: 'bolha' },
  // Parada e equalizada, a carga está quase toda líquida: vale a bolha (a mesma do teste de estática).
  estatica: { sigla: 'Sat.', lado: 'bolha', nome: 'bolha' },
};

/**
 * Texto discreto sob o campo de pressão: "Ev: −9,3 °C" (mistura: "Ev (orvalho): …").
 * Vazio enquanto o técnico digita ou quando não há o que mostrar; fora da tabela, só uma nota curta.
 */
export function linhaSat(cfg: Config, texto: string, papel: PapelSat): string {
  const { sigla, lado, nome } = REGRA[papel];
  const r = satDoCampo(cfg.fluido, texto, cfg.unidade, lerNumero(cfg.altitude) ?? 0, lado);
  if (r.estado === 'vazio' || r.estado === 'invalido') return '';
  const mistura = FLUIDOS.find((f) => f.id === cfg.fluido)?.tipo === 'mistura';
  const rotulo = mistura ? `${sigla} (${nome})` : sigla;
  if (r.estado === 'fora') return `${rotulo}: fora da tabela do fluido`;
  return `${rotulo}: ${fmt(r.t)} °C`.replace('-', '−');
}
