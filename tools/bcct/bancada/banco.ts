/**
 * BCCT · etapa R, Fase 2 · gerador do banco sintético (BCCT-08 §5.2; BCCT-16 §4).
 *
 * Cada caso é a máquina sem falha, mais o efeito que a tabela de sentidos (C3) dá para a falha, mais o ruído dos
 * instrumentos. O gerador não completa a literatura: sentido sem magnitude, evidência ausente ou condição diferente não
 * viram número, e a falha que fica sem nenhum caso é listada com o motivo. Nada aqui lê o motor avaliado.
 *
 * Caso simulado verifica e compara; não valida (BCCT-12 §7.9).
 */
import { gerador } from './aleatorio';
import { normal, validarContrato, type Linha, type Maquina, type Tabela } from './contratos';
import { sorteador, type Correlacao, type EntradaIncerta } from './incerteza';
import { mesmaEscala } from './medidas';

/** Máquina sem falha (contrato C8) e o caminho dela no repositório, para o validador. */
export interface Referencia { doc: Maquina; caminho: string }
/** `valores`: na unidade de cada indicador; `null` no que a fonte não traz. */
interface Partida { id: string; valores: Readonly<Record<string, number | null>> }
export interface PedidoDeBanco {
  tabela: Tabela;
  /** Caminho da tabela no repositório, para o validador. */
  caminho: string;
  referencias: readonly Referencia[];
  /** Incerteza-padrão de cada indicador, na unidade dele; u = 0 é declarado, não suposto. */
  ruido: { entradas: readonly Omit<EntradaIncerta, 'x'>[]; correlacoes?: readonly Correlacao[] };
  repeticoes: number;
  semente: number;
}
export interface Caso {
  id: string;
  /** `null`: máquina sem falha. */
  falha: string | null;
  severidade: string | null;
  referencia: string;
  ficticio: boolean;
  /** O que o instrumento mostraria; `null` quando a tabela não sustenta um número. */
  valores: Record<string, number | null>;
  sem_ruido: Record<string, number | null>;
  sem_valor: Record<string, string>;
  /** Linha da tabela (posição em /linhas) de onde saiu cada efeito. */
  linhas: Record<string, number>;
}
export interface Banco {
  ficticio: boolean;
  semente: number;
  casos: Caso[];
  fora: { falha: string; linhas: number[]; motivo: string }[];
  resumo: { casos: number; sem_falha: number; falhas_na_tabela: number; falhas_com_caso: string[]; falhas_sem_caso: string[] };
}

type Numerada = Linha & { posicao: number };
const chave = ({ severidade: _s, falhas_simultaneas: _f, ...resto }: Record<string, unknown>) => JSON.stringify(normal(resto));

/** Por que a linha não dá número; `null` quando dá. */
function semNumero(l: Linha, temperatura: boolean): string | null {
  if (l.sentido === 'sem-evidencia' || l.sentido === 'depende') return `${l.sentido}: a tabela não dá um sentido`;
  if (!l.magnitude) return l.sentido === 'sem-mudanca' ? null : 'sem-magnitude: a tabela dá o sentido, não o tamanho';
  if (temperatura && l.magnitude.base === 'relativa-a-referencia') return 'fracao-de-temperatura: o zero da escala mudaria o resultado';
  return null;
}

export function gerarBanco(raiz: string, pedido: PedidoDeBanco): Banco {
  const { tabela, caminho, referencias, ruido, repeticoes, semente } = pedido;
  const exigir = (tipo: 'C3' | 'C8', doc: Tabela | Maquina, onde: string) => {
    const erros = validarContrato(raiz, doc, onde);
    if (erros.length || doc.contrato !== tipo) throw new Error(`${onde} não é uma ${tipo} válida: ${erros.map((e) => `${e.regra} em ${e.local}`).join('; ')}`);
  };
  exigir('C3', tabela, caminho);
  for (const r of referencias) exigir('C8', r.doc, r.caminho);
  if (!Number.isInteger(repeticoes) || repeticoes < 1) throw new RangeError(`número de repetições inválido: ${repeticoes}`);

  const indicadores = tabela.indicadores.map((i) => i.id);
  // Fração só tem sentido numa diferença (GRZ-0013); sem GRZ, não dá para saber se o valor em K é uma.
  const temperaturas = new Set(tabela.indicadores.filter((i) => mesmaEscala(i.unidade, 'K') && i.grz !== 'GRZ-0013').map((i) => i.id));
  const entradas = indicadores.map((nome): EntradaIncerta => {
    const e = ruido.entradas.find((y) => y.nome === nome);
    if (!e) throw new RangeError(`${nome}: falta declarar o ruído; use u = 0 se não houver`);
    return { ...e, x: 0 };
  });
  const porCondicao = new Map<string, Partida>();
  for (const { doc } of referencias) {
    const valores = Object.fromEntries(tabela.indicadores.map((i) => {
      const m = doc.indicadores.find((y) => y.id === i.id);
      if (m && (m.grz !== i.grz || !mesmaEscala(m.unidade, i.unidade))) throw new RangeError(`referência ${doc.id}: ${i.id} está em ${m.unidade}, ${m.grz}; a tabela usa ${i.unidade}, ${i.grz}`);
      return [i.id, m ? Number(m.valor) : null];
    }));
    const k = chave(doc.condicoes);
    if (porCondicao.has(k) || referencias.filter((y) => y.doc.id === doc.id).length > 1) throw new RangeError(`referência ${doc.id}: outra já tem as mesmas condições ou o mesmo id`);
    porCondicao.set(k, { id: doc.id, valores });
  }
  const semPartida = (r: Partida): Record<string, string> => Object.fromEntries(indicadores.filter((i) => r.valores[i] === null).map((i) => [i, 'sem-valor-de-referencia: a fonte da máquina sem falha não traz este indicador']));

  const g = gerador(semente);
  const sortear = sorteador(entradas, ruido.correlacoes ?? [], g);
  const ficticio = tabela.ficticio || referencias.some((r) => r.doc.ficticio);
  const casos: Caso[] = [];
  const caso = (r: Partida, falha: string | null, severidade: string | null, sem_ruido: Caso['sem_ruido'], sem_valor: Caso['sem_valor'], linhas: Caso['linhas']) => {
    const erro = sortear();
    const valores = Object.fromEntries(indicadores.map((i, n) => { const v = sem_ruido[i]; return [i, v === null ? null : v + erro[n]]; }));
    casos.push({ id: `caso-${casos.length + 1}`, falha, severidade, referencia: r.id, ficticio, valores, sem_ruido, sem_valor, linhas });
  };
  for (const r of porCondicao.values()) for (let n = 0; n < repeticoes; n++) caso(r, null, null, { ...r.valores }, semPartida(r), {});

  // Um grupo é uma falha, com uma severidade, numa condição.
  const grupos = new Map<string, Numerada[]>();
  tabela.linhas.forEach((l, posicao) => {
    const k = JSON.stringify([l.falha, normal(l.condicoes)]);
    grupos.set(k, [...(grupos.get(k) ?? []), { ...l, posicao }]);
  });
  const fora: Banco['fora'] = [];
  for (const linhas of grupos.values()) {
    const { falha, condicoes } = linhas[0];
    const recusar = (motivo: string) => fora.push({ falha, linhas: linhas.map((l) => l.posicao), motivo });
    if (condicoes.falhas_simultaneas.length) { recusar('falhas-simultaneas: o banco tem uma falha por caso'); continue; }
    const r = porCondicao.get(chave(condicoes));
    if (!r) { recusar('sem-referencia: nenhuma máquina sem falha nas mesmas condições'); continue; }
    const uteis = new Map<string, Numerada>();
    const sem_valor: Record<string, string> = Object.fromEntries(indicadores.map((i) => [i, 'sem-linha: a tabela não trata deste indicador nestas condições']));
    for (const l of linhas) {
      const motivo = semNumero(l, temperaturas.has(l.indicador));
      if (motivo) sem_valor[l.indicador] = motivo;
      else { uteis.set(l.indicador, l); delete sem_valor[l.indicador]; }
    }
    for (const [i, motivo] of Object.entries(semPartida(r))) { uteis.delete(i); sem_valor[i] ??= motivo; }
    if (!uteis.size) { recusar([...new Set(linhas.map((l) => sem_valor[l.indicador]))].join('; ')); continue; }
    for (let n = 0; n < repeticoes; n++) {
      const sem_ruido = Object.fromEntries(indicadores.map((i) => {
        const l = uteis.get(i);
        const partida = r.valores[i];
        if (!l || partida === null) return [i, null];
        const m = l.magnitude;
        if (!m) return [i, partida];
        // Faixa: sorteio uniforme. A fonte não diz qual valor é mais provável, e isto é escolha da simulação.
        const efeito = m.valor !== undefined ? Number(m.valor) : Number(m.min) + (Number(m.max) - Number(m.min)) * g.uniforme();
        return [i, partida + (m.base === 'absoluta' ? efeito : efeito * partida)];
      }));
      caso(r, falha, condicoes.severidade as string, sem_ruido, { ...sem_valor }, Object.fromEntries([...uteis].map(([i, l]) => [i, l.posicao])));
    }
  }

  const comCaso = new Set(casos.map((c) => c.falha));
  const falhas = tabela.falhas.map((f) => f.id);
  return {
    ficticio, semente, casos, fora,
    resumo: { casos: casos.length, sem_falha: casos.filter((c) => c.falha === null).length, falhas_na_tabela: falhas.length, falhas_com_caso: falhas.filter((f) => comCaso.has(f)), falhas_sem_caso: falhas.filter((f) => !comCaso.has(f)) },
  };
}
