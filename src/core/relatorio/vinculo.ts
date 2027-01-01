/** Quais gravações dos instrumentos são de uma visita, pelo horário. */
import { ultimaLeitura, type Gravacao } from '../gravacao';

/** Quanto tempo depois do fim da gravação a visita salva ainda é a mesma (a regra do histórico). */
const FOLGA_MS = 60 * 60 * 1000;

/** As gravações em andamento em `quando` ou encerradas há até 1 h, fora as já ligadas a outra visita. */
export function gravacoesNaHora(gravacoes: readonly Gravacao[], quando: number, ocupadas: ReadonlySet<string>): string[] {
  return gravacoes
    .filter((g) => !ocupadas.has(g.id) && g.inicio <= quando && quando <= (g.fim ?? Math.max(quando, ultimaLeitura(g))) + FOLGA_MS)
    .map((g) => g.id);
}

interface Visita { id: string; criado: string; gravacoes?: string[] }

/** A lista guardada na visita; nas visitas salvas antes dela, o horário em que foram criadas. */
export function gravacoesSugeridas(a: Visita, visitas: readonly Visita[], gravacoes: readonly Gravacao[]): string[] {
  if (a.gravacoes) return a.gravacoes;
  const ocupadas = new Set(visitas.filter((v) => v.id !== a.id).flatMap((v) => v.gravacoes ?? []));
  return gravacoesNaHora(gravacoes, Date.parse(a.criado), ocupadas);
}

/** As gravações que a visita passa a ter ao ser salva agora: as que já eram dela mais as de agora. */
export function gravacoesAoSalvar(base: Visita | undefined, visitas: readonly Visita[], gravacoes: readonly Gravacao[], agora: number): string[] {
  const ocupadas = new Set(visitas.filter((v) => v.id !== base?.id).flatMap((v) => v.gravacoes ?? []));
  return [...new Set([...(base ? gravacoesSugeridas(base, visitas, gravacoes) : []), ...gravacoesNaHora(gravacoes, agora, ocupadas)])];
}
