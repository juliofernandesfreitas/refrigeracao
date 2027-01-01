/** Conferência da carga calculada com a adega funcionando, e a tendência das conferências guardadas. */
import { type ProjetoAdega, calcularAdega } from './cargaAdega';

/** Mínimo de adegas para o app falar em tendência (escolha do app, a confirmar). */
export const MINIMO_TENDENCIA = 5;

export interface Conferencia {
  id: string;
  data: string;
  nome: string;
  medida_W: number;
  calculada_W: number;
  fracao: number;
  capacidade_W: number;
  origemCapacidade: 'estimada' | 'fabricante';
  ciclos: number;
  horas: number;
  ti_C: number;
  sala_C: number;
}

/** Média de 24 h calculada com as temperaturas do dia, sem a segurança e sem dividir pelas horas ligado. */
export function calculadaNasCondicoes(p: ProjetoAdega, medido: { ti_C: number; sala_C: number; salaUr?: number; rua_C?: number; semSol?: boolean }): number | null {
  const r = calcularAdega({
    ...p, ti_C: medido.ti_C,
    // Dia nublado ou noite: sem latitude, a conta deixa de fora o sol pelo vidro.
    ...(medido.semSol ? { latitude: undefined } : {}),
    sala: { tC: medido.sala_C, urPct: medido.salaUr ?? p.sala.urPct },
    rua: { tC: medido.rua_C ?? p.rua.tC, urPct: p.rua.urPct },
  });
  return r.ok && r.fechamento ? r.fechamento.Q24h_kJ_dia / 86.4 : null;
}

export const cargaMedida = (capacidade_W: number, fracao: number) => capacidade_W * fracao;

export interface Tendencia { n: number; razaoMedia: number; menor: number; maior: number; texto: string }

/** razão = calculada / medida. Acima de 1, a conta dá para mais. */
export function tendencia(lista: readonly Conferencia[]): Tendencia | null {
  const r = lista.filter((c) => c.medida_W > 0 && c.calculada_W > 0).map((c) => c.calculada_W / c.medida_W);
  if (r.length === 0) return null;
  // Média geométrica: errar o dobro e errar a metade se compensam.
  const razaoMedia = Math.exp(r.reduce((a, x) => a + Math.log(x), 0) / r.length);
  const pct = Math.round(Math.abs(razaoMedia - 1) * 100);
  const texto = r.length < MINIMO_TENDENCIA
    ? `${r.length} de ${MINIMO_TENDENCIA} conferências: ainda é pouco para falar em tendência.`
    : pct < 10 ? `Em ${r.length} conferências, a conta ficou perto do medido (${pct}% de diferença média).`
      : `Em ${r.length} conferências, a conta deu em média ${pct}% para ${razaoMedia > 1 ? 'mais' : 'menos'}. O app não muda a fórmula sozinho.`;
  return { n: r.length, razaoMedia, menor: Math.min(...r), maior: Math.max(...r), texto };
}
