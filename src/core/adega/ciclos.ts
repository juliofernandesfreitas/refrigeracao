/** Liga e desliga do compressor pela corrente do alicate. Só ciclos inteiros entram no tempo ligado. */

/** [hora (s), corrente (A), baixa (psig), alta (psig), líquido (°C)] */
export type Amostra = [number, number | null, number | null, number | null, number | null];

/** Falha de leitura maior que isto quebra a sequência: o ciclo em que ela caiu não conta. */
export const FALHA_MAXIMA_S = 30;
/** Abaixo disto o resultado sai com aviso (escolha do app, a confirmar). */
export const CICLOS_MINIMOS = 3;
export const HORAS_MINIMAS = 2;

export interface ResultadoCiclos {
  situacao: 'sem-dados' | 'sem-ciclo' | 'sempre-ligado' | 'sempre-desligado' | 'ok';
  limite_A: number | null;
  ligadoAgora: boolean | null;
  ciclos: number;
  /** Fração do tempo ligado nos ciclos inteiros (0 a 1). */
  fracao: number | null;
  horas: number;
  /** Médias com o compressor ligado, sem o primeiro minuto de cada partida. */
  ligado: { corrente_A: number; baixa: number | null; alta: number | null; liquido_C: number | null } | null;
}

const quantil = (ord: number[], q: number) => ord[Math.min(ord.length - 1, Math.floor(q * ord.length))];
const media = (x: (number | null)[]) => { const v = x.filter((n): n is number => n !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/**
 * Limite entre ligado e desligado: meio do caminho entre a corrente baixa e a alta que apareceram, se estiverem bem separadas
 * (o ventilador pode ficar sempre ligado no mesmo cabo). Sem separação, 40% da corrente de etiqueta, se for conhecida.
 */
export function limiteCorrente(correntes: number[], rla_A?: number): number | null {
  if (correntes.length === 0) return null;
  const ord = correntes.map(Math.abs).sort((a, b) => a - b);
  const baixo = quantil(ord, 0.05), alto = quantil(ord, 0.9);
  if (alto > 0.2 && alto - baixo > alto * 0.5) return (alto + baixo) / 2;
  return rla_A ? 0.4 * rla_A : null;
}

export function analisarCiclos(amostras: readonly Amostra[], rla_A?: number): ResultadoCiclos {
  const a = amostras.filter((x) => x[1] !== null);
  const vazio: ResultadoCiclos = { situacao: 'sem-dados', limite_A: null, ligadoAgora: null, ciclos: 0, fracao: null, horas: 0, ligado: null };
  if (a.length < 2) return vazio;
  const horas = (a[a.length - 1][0] - a[0][0]) / 3600;
  const limite = limiteCorrente(a.map((x) => x[1]!), rla_A);
  if (limite === null) return { ...vazio, situacao: 'sem-ciclo', horas };
  const on = a.map((x) => Math.abs(x[1]!) > limite);

  let ciclos = 0, tLigado = 0, tCiclos = 0;
  let inicio: number | null = null, acumulado = 0;
  let partida: number | null = on[0] ? -Infinity : null;
  const firmes: Amostra[] = [];
  for (let i = 1; i < a.length; i++) {
    const dt = a[i][0] - a[i - 1][0];
    if (dt > FALHA_MAXIMA_S || dt < 0) { inicio = null; acumulado = 0; partida = on[i] ? a[i][0] : null; continue; }
    if (on[i - 1]) acumulado += dt;
    if (on[i] && !on[i - 1]) {
      if (inicio !== null) { ciclos++; tLigado += acumulado; tCiclos += a[i][0] - inicio; }
      inicio = a[i][0]; acumulado = 0; partida = a[i][0];
    }
    if (on[i] && partida !== null && a[i][0] - partida >= 60) firmes.push(a[i]);
  }
  const ligado = firmes.length === 0 ? null : {
    corrente_A: media(firmes.map((x) => Math.abs(x[1]!)))!, baixa: media(firmes.map((x) => x[2])), alta: media(firmes.map((x) => x[3])), liquido_C: media(firmes.map((x) => x[4])),
  };
  const base = { limite_A: limite, ligadoAgora: on[on.length - 1], ciclos, horas, ligado };
  if (ciclos > 0) return { ...base, situacao: 'ok', fracao: tLigado / tCiclos };
  if (on.every(Boolean)) return { ...base, situacao: 'sempre-ligado', fracao: 1 };
  if (on.every((x) => !x)) return { ...base, situacao: 'sempre-desligado', fracao: 0 };
  return { ...base, situacao: 'sem-ciclo', fracao: null };
}
