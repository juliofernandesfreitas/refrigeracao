/**
 * BCCT · etapa R, Fase 2 · métricas da bancada, nos campos de contagem do contrato C6.
 *
 * O avaliado entra como função. Aqui se conta; o significado do número depende dos casos: com caso simulado, mede a
 * concordância com a tabela de sentidos, não o acerto em campo.
 */
import type { Caso } from './banco';
import { wilson95 } from './medidas';

export type CasoMedido = Pick<Caso, 'id' | 'falha' | 'severidade' | 'referencia'>;
/** Hipóteses com o índice de cada uma; maior é mais forte. `null`: o avaliado não respondeu. */
export type Resposta = readonly { falha: string; indice: number }[] | null;

export interface CamposDaMetrica {
  metrica: string; definicao: string; familia_da_metrica: 'outra'; transformacao: 'nenhuma'; tipo_de_metrica: 'proporcao';
  total_de_casos: number; excluidos: { motivo: string; quantidade: number }[]; numerador: number; denominador: number; valor: number | null;
  grz: null; unidade: '1';
  dependencia_entre_casos: { independentes: boolean; grupos: number | null; justificativa: string };
  intervalo: { metodo: 'wilson' | 'nao-aplicavel'; nivel: number | null; inferior: number | null; superior: number | null; semente: null; justificativa: string } | null;
}

function proporcao<C extends CasoMedido>(metrica: string, definicao: string, casos: readonly C[], excluir: (c: C) => string | null, conta: (c: C) => boolean): CamposDaMetrica {
  if (new Set(casos.map((c) => c.id)).size !== casos.length) throw new RangeError('há id de caso repetido');
  const fora = new Map<string, number>();
  const avaliados = casos.filter((c) => {
    const motivo = excluir(c);
    if (motivo !== null) fora.set(motivo, (fora.get(motivo) ?? 0) + 1);
    return motivo === null;
  });
  const numerador = avaliados.filter(conta).length;
  const denominador = avaliados.length;
  // Repetição da mesma falha, severidade e máquina só muda o ruído: não é outra amostra.
  const grupos = new Set(avaliados.map((c) => JSON.stringify([c.falha, c.severidade, c.referencia]))).size;
  const independentes = grupos === denominador;
  const w = denominador > 0 && independentes ? wilson95(numerador, denominador) : null;
  return {
    metrica, definicao, familia_da_metrica: 'outra', transformacao: 'nenhuma', tipo_de_metrica: 'proporcao',
    total_de_casos: casos.length, excluidos: [...fora].map(([motivo, quantidade]) => ({ motivo, quantidade })),
    numerador, denominador, valor: denominador ? numerador / denominador : null, grz: null, unidade: '1',
    dependencia_entre_casos: independentes
      ? { independentes, grupos: null, justificativa: 'Um caso por falha, severidade e máquina.' }
      : { independentes, grupos, justificativa: 'Há repetições da mesma falha, severidade e máquina, que só mudam o ruído.' },
    intervalo: !denominador ? null : w
      ? { metodo: 'wilson', nivel: 0.95, ...w, semente: null, justificativa: 'Proporção com um caso por condição.' }
      : { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'O intervalo de Wilson supõe casos independentes, e há repetições da mesma condição.' },
  };
}

export interface Acerto {
  campos: CamposDaMetrica;
  por_falha: { falha: string; acertos: number; casos: number }[];
  /** `posicao`: a pior que a falha certa pode ter, com os empates; `null`, se não foi citada. */
  erros: { caso: string; falha: string; posicao: number | null }[];
  /** Casos que seriam acerto se o empate fosse a favor. */
  decididos_por_empate: string[];
}

/** A falha certa ficou entre as `k` primeiras? (BCCT-08 §5.2). `conhecidas`: as falhas que o avaliado sabe apontar. */
export function acertoEntreOsPrimeiros<C extends CasoMedido>(casos: readonly C[], responder: (c: C) => Resposta, { k, conhecidas }: { k: number; conhecidas: readonly string[] }): Acerto {
  if (!Number.isInteger(k) || k < 1 || k >= conhecidas.length) throw new RangeError(`k = ${k} com ${conhecidas.length} falhas: use de 1 a ${conhecidas.length - 1}`);
  const erros: Acerto['erros'] = [];
  const decididos_por_empate: string[] = [];
  const porFalha = new Map<string, { acertos: number; casos: number }>();
  const acertou = (c: C): boolean => {
    const falha = c.falha as string;
    const resposta = responder(c) ?? [];
    if (new Set(resposta.map((h) => h.falha)).size !== resposta.length) throw new RangeError(`${c.id}: falha repetida na resposta`);
    for (const h of resposta) {
      if (!Number.isFinite(h.indice)) throw new RangeError(`${c.id}: o índice de ${h.falha} não é número`);
      if (!conhecidas.includes(h.falha)) throw new RangeError(`${c.id}: ${h.falha} não está no vocabulário declarado`);
    }
    const certa = resposta.find((h) => h.falha === falha);
    const melhor = certa ? 1 + resposta.filter((h) => h.indice > certa.indice).length : Infinity;
    const pior = certa ? resposta.filter((h) => h.indice >= certa.indice).length : Infinity;
    const acerto = pior <= k;
    if (!acerto) erros.push({ caso: c.id, falha, posicao: certa ? pior : null });
    if (!acerto && melhor <= k) decididos_por_empate.push(c.id);
    const f = porFalha.get(falha) ?? { acertos: 0, casos: 0 };
    porFalha.set(falha, { acertos: f.acertos + (acerto ? 1 : 0), casos: f.casos + 1 });
    return acerto;
  };
  const campos = proporcao(
    `acerto-entre-os-${k}-primeiros`,
    `Casos em que a falha imposta fica entre as ${k} de maior índice. Empate conta contra, e caso sem resposta é erro.`,
    casos,
    (c) => (c.falha === null ? 'Caso sem falha: medido em alarme-falso.' : conhecidas.includes(c.falha) ? null : `O avaliado não conhece a falha ${c.falha}.`),
    acertou,
  );
  return { campos, por_falha: [...porFalha].map(([falha, f]) => ({ falha, ...f })), erros, decididos_por_empate };
}

/** `acusa`: o avaliado apontou alguma falha? O critério é dele, e vai declarado no resultado. */
export function alarmeFalso<C extends CasoMedido>(casos: readonly C[], acusa: (c: C) => boolean): { campos: CamposDaMetrica; casos: string[] } {
  const acusados: string[] = [];
  const campos = proporcao('alarme-falso', 'Casos sem falha em que o avaliado aponta alguma.', casos, (c) => (c.falha === null ? null : 'Caso com falha: medido em acerto.'), (c) => {
    const sim = acusa(c);
    if (sim) acusados.push(c.id);
    return sim;
  });
  return { campos, casos: acusados };
}
