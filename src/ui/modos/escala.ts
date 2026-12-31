import { pressaoSaturacao } from '../../core/saturacao';
import { psigDe } from './sessao';

/** Fim de escala redondo que cabe a condição de trabalho do fluido. Guardado: é pedido a cada leitura. */
const fundos = new Map<string, number>();
export function fundo(id: string, lado: 'baixa' | 'alta', patm: number): number {
  const chave = `${id}|${lado}|${Math.round(patm)}`, ja = fundos.get(chave); if (ja) return ja;
  const p = pressaoSaturacao(id, lado === 'baixa' ? 18 : 62, lado === 'baixa' ? 'orvalho' : 'bolha') ?? 3500;
  const m = Math.max(psigDe(p, patm), lado === 'baixa' ? 80 : 260), q = lado === 'baixa' ? 20 : 100;
  const r = Math.ceil(m / q) * q; fundos.set(chave, r); return r;
}
