/** Alinha o relógio da página (performance.now) ao relógio monotônico do Android. */
export interface Alinhamento { pagina: number; android: bigint; incertezaMs: number; trocas: number }
interface Rel { agora(): string }

/** Menor passo que performance.now mostra neste WebView, em ms. */
export function resolucaoDaPagina(): number { let m = Infinity; for (let i = 0; i < 40; i++) { const a = performance.now(); let b = a; while (b === a) b = performance.now(); m = Math.min(m, b - a); } return m; }
let passo = 0;

/** Várias trocas; vale a mais rápida, em que o erro possível é menor: metade da ida e volta mais a resolução da página. */
export function alinhar(rel: Rel | undefined = (globalThis as { LabRelogio?: Rel }).LabRelogio, trocas = 60): Alinhamento | null {
  if (!rel) return null;
  passo ||= resolucaoDaPagina();
  let melhor: Alinhamento | null = null;
  for (let i = 0; i < trocas; i++) { const a = performance.now(), n = BigInt(rel.agora()), b = performance.now(), inc = (b - a) / 2 + passo; if (!melhor || inc < melhor.incertezaMs) melhor = { pagina: (a + b) / 2, android: n, incertezaMs: inc, trocas }; }
  return melhor;
}
export interface Ponte { us: (paginaMs: number) => number; incertezaMs: number; desvioUs: number }
/** Converte instantes da página em µs a partir do começo do trecho. Usa os dois alinhamentos e corrige o desvio entre eles. */
export function ponte(ini: Alinhamento, fim: Alinhamento, de: bigint): Ponte {
  const base = Number(ini.android - de) / 1000, real = Number(fim.android - ini.android) / 1000, visto = (fim.pagina - ini.pagina) * 1000, k = visto > 0 ? real / visto : 1;
  return { us: (p) => base + (p - ini.pagina) * 1000 * k, incertezaMs: Math.max(ini.incertezaMs, fim.incertezaMs), desvioUs: real - visto };
}
/** Acima disto, página e tela não podem ser comparadas quadro a quadro. */
export const INCERTEZA_MAX_MS = 1;
