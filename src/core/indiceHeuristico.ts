/**
 * Apresentação da pontuação das hipóteses do diagnóstico (ACH-27, docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md §4.3).
 *
 * A pontuação vem de diagnostico.ts (Σ±w / Σw, pesos 2 e 1, +3 na restrição com queda no filtro acima de 2 K) e de
 * contestacao.ts (±0,3 por conferência, limitada a [−1, +1]). O domínio foi conferido por enumeração exaustiva
 * (tests/indice-heuristico.test.ts): 64 valores distintos de −1 a +1, os dois extremos atingidos. As falhas mostradas
 * sem confirmação ficam em [0,40; 1]; uma falha confirmada em campo aparece com qualquer valor do domínio, inclusive
 * negativo ou zero.
 *
 * É um índice heurístico não calibrado: mede quanto as leituras combinam com o padrão da falha, com pesos fixos que
 * não foram medidos em campo. Não é probabilidade, taxa de acerto nem nível de confiança. A calibração é a pesquisa
 * PQ-05 (docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md).
 *
 * Este módulo só formata. Nenhum cálculo, peso, limiar ou ordem do motor depende dele.
 */

export const INDICE_MINIMO = -1;
export const INDICE_MAXIMO = 1;

/** Corte que o motor usa para mostrar uma falha sem confirmação (diagnostico.ts e contestacao.ts). Só para o texto. */
export const CORTE_DE_EXIBICAO = 0.4;

/** O que o número é e o que ele não é, para a tela. */
export const EXPLICACAO_INDICE =
  'O número ao lado de cada falha é um índice heurístico não calibrado, de −1 a +1: mede quanto as leituras combinam com o padrão da falha, com pesos fixos que não foram medidos em campo. Serve só para ordenar a lista. Não é probabilidade, taxa de acerto nem nível de confiança.';

/** Versão curta, para a folha Contestar. */
export const EXPLICACAO_INDICE_CURTA =
  'Índice heurístico de −1 a +1, não calibrado: ordena a lista, mas não é probabilidade, taxa de acerto nem nível de confiança.';

/** Cabeçalho das hipóteses no contexto enviado à IA. */
export const CABECALHO_INDICE_IA =
  'Hipóteses do app agora (índice heurístico de −1 a +1, não calibrado: só ordena a lista; não é probabilidade, taxa de acerto nem nível de confiança):';

const limitar = (v: number) => Math.max(INDICE_MINIMO, Math.min(INDICE_MAXIMO, v));

/** O índice com duas casas e vírgula, sinal de menos tipográfico nos negativos: "0,72", "−0,20", "1,00". */
export function textoIndice(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const r = Math.round(limitar(v) * 100) / 100;
  const t = Math.abs(r).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return r < 0 ? `\u2212${t}` : t;
}

/** "índice 0,72", como aparece na lista. */
export const rotuloIndice = (v: number) => `índice ${textoIndice(v)}`;

/**
 * Barra divergente sobre o domínio inteiro [−1, +1], com o zero no meio: positivo cresce para a direita, negativo
 * para a esquerda. As medidas são frações da largura da barra (de 0 a 1), não porcentagens do índice.
 */
export function barraIndice(v: number): { inicio: number; largura: number } {
  const x = Number.isFinite(v) ? limitar(v) : 0;
  const meio = 0.5;
  const metade = Math.abs(x) / 2;
  return x >= 0 ? { inicio: meio, largura: metade } : { inicio: meio - metade, largura: metade };
}

/** Estilo CSS da barra (left e width a partir das frações de barraIndice). */
export function estiloBarraIndice(v: number): { left: string; width: string } {
  const { inicio, largura } = barraIndice(v);
  const css = (f: number) => `${Number((f * 100).toFixed(2))}%`;
  return { left: css(inicio), width: css(largura) };
}

/** Linha de uma hipótese no contexto enviado à IA. */
export function hipoteseParaIa(posicao: number, nome: string, v: number, confirmada: boolean): string {
  return `${posicao}. ${nome}: índice heurístico ${textoIndice(v)}${confirmada ? ' (confirmada em campo)' : ''}`;
}

/**
 * Onde a falha está agora, para a folha Contestar: descartada, confirmada, na lista (com a posição e o índice) ou fora
 * dela. Uma falha sai da lista com índice abaixo do corte ou por não caber entre as primeiras: os dois casos levam ao
 * mesmo texto, porque o diagnóstico só traz as falhas mostradas.
 */
export function situacaoNaLista(
  d: { hipoteses: readonly { falha: { id: string }; pontuacao: number; confirmada: boolean }[]; descartadas: readonly { falha: { id: string } }[] },
  falhaId: string,
): string {
  if (d.descartadas.some((x) => x.falha.id === falhaId)) return 'Descartada por você';
  const i = d.hipoteses.findIndex((h) => h.falha.id === falhaId);
  if (i >= 0 && d.hipoteses[i].confirmada) return 'Confirmada em campo';
  if (i >= 0) return `${i + 1}ª da lista, ${rotuloIndice(d.hipoteses[i].pontuacao)}`;
  return `Saiu da lista (índice abaixo de ${textoIndice(CORTE_DE_EXIBICAO)} ou fora das primeiras)`;
}
