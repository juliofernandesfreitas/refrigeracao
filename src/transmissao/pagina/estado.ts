/** O que o visitante vê, sem tela nem rede: guarda a última medição de cada instrumento e diz se ainda vale. */
import type { AlicateVisto, ManifoldVisto, PacoteTransmissao, VacuometroVisto } from '../pacote';

export const VIVA_MS = 6000;
export const VALE_MS = 15_000;
/** O celular do técnico manda ao menos a cada 10 s, mesmo sem instrumento. */
export const SEM_SINAL_MS = 30_000;

/** desligado: não está em uso. sem: ligado, mas sem medição que valha. */
export type Frescor = 'viva' | 'atrasada' | 'sem' | 'desligado';
export interface Visto<T> { frescor: Frescor; dados: T | null; idade: number | null }
export interface Retrato {
  semSinal: boolean;
  /** Há quanto tempo chegou o último pacote; null se nenhum chegou. */
  idade: number | null;
  manifold: Visto<ManifoldVisto>;
  vacuometro: Visto<VacuometroVisto>;
  alicate: Visto<AlicateVisto>;
}

const NOMES = ['manifold', 'vacuometro', 'alicate'] as const;
type Nome = (typeof NOMES)[number];
const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export class Painel {
  private em: number | null = null;
  private ligados = new Set<Nome>();
  private ultimas = new Map<Nome, { dados: unknown; medida: number }>();

  /** leitura = { em, json } como está no banco. Ignora o que não entende e o que é mais velho que o último. */
  receber(leitura: unknown): void {
    if (!objeto(leitura) || typeof leitura.em !== 'number' || typeof leitura.json !== 'string') return;
    if (this.em !== null && leitura.em <= this.em) return;
    let p: PacoteTransmissao;
    try { p = JSON.parse(leitura.json) as PacoteTransmissao; } catch { return; }
    if (!objeto(p) || p.v !== 1) return;
    this.em = leitura.em;
    this.ligados.clear();
    for (const n of NOMES) {
      const i = p[n];
      // Desligado pelo técnico: some na hora, e ao religar não volta com o valor antigo.
      if (!objeto(i)) { this.ultimas.delete(n); continue; }
      this.ligados.add(n);
      if (typeof i.idadeMs === 'number') this.ultimas.set(n, { dados: i, medida: leitura.em - Math.max(0, i.idadeMs) });
    }
  }

  retrato(agora: number): Retrato {
    const ver = (n: Nome): Visto<never> => {
      if (!this.ligados.has(n)) return { frescor: 'desligado', dados: null, idade: null };
      const u = this.ultimas.get(n);
      if (!u) return { frescor: 'sem', dados: null, idade: null };
      const idade = Math.max(0, agora - u.medida);
      return { frescor: idade <= VIVA_MS ? 'viva' : idade <= VALE_MS ? 'atrasada' : 'sem', dados: idade <= VALE_MS ? (u.dados as never) : null, idade };
    };
    const idade = this.em === null ? null : Math.max(0, agora - this.em);
    return { semSinal: idade !== null && idade > SEM_SINAL_MS, idade, manifold: ver('manifold'), vacuometro: ver('vacuometro'), alicate: ver('alicate') };
  }
}

/** "4 s", "3 min", "1 h 05 min". */
export function tempo(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
}
