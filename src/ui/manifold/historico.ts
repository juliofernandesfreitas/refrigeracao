/** Tema Manifold › Serviços › Histórico: atendimentos e gravações dos instrumentos em uma lista só, do mais novo para o mais antigo. */
import { duracaoS, ultimaLeitura, type Gravacao } from '../../core/gravacao';
import type { Atendimento } from '../atendimentos';

export interface ItemHistorico {
  id: string;
  /** Data que ordena a lista (ms). */
  quando: number;
  atendimento: Atendimento | null;
  gravacoes: Gravacao[];
}

/** Quanto tempo depois do fim da gravação o atendimento ainda conta como da mesma visita. */
const FOLGA_MS = 60 * 60 * 1000;

const fimDe = (g: Gravacao) => g.fim ?? ultimaLeitura(g);

/**
 * Junta a gravação ao atendimento salvo na mesma visita: salvo durante a gravação ou até uma hora depois dela.
 * Com mais de um atendimento na janela, fica com o mais perto do fim da gravação.
 */
export function juntarHistorico(atendimentos: readonly Atendimento[], gravacoes: readonly Gravacao[]): ItemHistorico[] {
  const itens: ItemHistorico[] = atendimentos.map((a) => ({ id: a.id, quando: Date.parse(a.atualizado) || 0, atendimento: a, gravacoes: [] }));
  for (const g of gravacoes) {
    const fim = fimDe(g);
    const candidatos = itens.filter((i) => i.atendimento && i.quando >= g.inicio && i.quando <= fim + FOLGA_MS);
    const dono = candidatos.sort((a, b) => Math.abs(a.quando - fim) - Math.abs(b.quando - fim))[0];
    if (dono) dono.gravacoes.push(g);
    else itens.push({ id: g.id, quando: g.inicio, atendimento: null, gravacoes: [g] });
  }
  return itens.sort((a, b) => b.quando - a.quando);
}

/** "42 min" somando as gravações da visita. */
export const segundosGravados = (i: ItemHistorico): number => i.gravacoes.reduce((s, g) => s + duracaoS(g), 0);

/** "23 dez", ou com o ano quando não é o de agora. */
export function diaCurto(ms: number, agora = new Date()): string {
  const d = new Date(ms);
  if (d.toDateString() === agora.toDateString()) return 'Hoje';
  const mes = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  return `${d.getDate()} ${mes}${d.getFullYear() === agora.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
}
