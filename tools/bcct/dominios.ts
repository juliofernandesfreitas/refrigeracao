/**
 * BCCT · complementação da etapa K+ (K-AUD-09 e KP-03) · domínios e cobertura demonstrada.
 *
 * Quatro domínios, que não se confundem:
 *
 *   - declarado: onde a entrada diz valer (campo `dominio` da entrada, com a fonte);
 *   - investigado: o que um caso CV examinou (campo `dominio_investigado` do caso); todo ponto executado cabe nele;
 *   - verificado: a cobertura demonstrada pelos casos de verificação que passam executando a implementação da entrada;
 *   - validado: a cobertura demonstrada pelos casos de validação empírica aprovados (VC1; VC2 só com os dados
 *     independentes do ajuste).
 *
 * Cobertura demonstrada (KP-03):
 *
 *   - por padrão, só os pontos efetivamente testados: o mínimo e o máximo dos pontos não formam uma região;
 *   - uma região entre pontos só conta quando o caso declara, com justificativa, o espaçamento máximo admitido em cada
 *     eixo (cobertura.espacamento_maximo), e então só a célula da grade cujos cantos foram todos testados no mesmo caso,
 *     com cada lado dentro do espaçamento: interpolação declarada, nunca implícita;
 *   - extrapolação nunca é coberta: fora da envoltória dos pontos testados não há célula;
 *   - ponto fora do domínio declarado não amplia a cobertura (fica listado à parte);
 *   - abrangência calculada: nenhuma, pontual (só pontos), regional (ao menos uma região com extensão) ou abrangente
 *     (a cobertura contém todo o domínio declarado, por categoria, menos as regiões excluídas). A contenção é conferida
 *     de forma exata, com limites abertos e fechados, por compressão de coordenadas: cada eixo é partido nos pontos de
 *     quebra (extremos dos intervalos e das células) e nos intervalos abertos entre eles, e um representante de cada
 *     pedaço é testado; como todos os conjuntos são uniões de produtos de intervalos com extremos entre esses pontos, a
 *     pertinência é constante em cada pedaço.
 *
 * Os números são os do SI, convertidos do literal decimal de uma vez (paraSIExato). Nenhuma expressão é avaliada.
 * Restrições matemáticas e condições de contorno ficam registradas em texto: não são mecanizadas.
 */

export interface Intervalo {
  /** −Infinity: sem limite inferior. */
  min: number;
  /** +Infinity: sem limite superior. */
  max: number;
  minIncluso: boolean;
  maxIncluso: boolean;
}
export interface EixoDominio {
  nome: string;
  grandeza: string;
  /** Unidade SI do eixo (a da GRZ): os números do conjunto estão nela. */
  unidade: string;
  /** União de intervalos; valores discretos viram intervalos degenerados fechados. */
  conjunto: Intervalo[];
  discreto: boolean;
  /** Incerteza da coordenada, em SI, quando declarada: registrada, não altera a cobertura. */
  incerteza?: { valor: number; natureza: string };
}
export interface RegiaoExcluida {
  eixos: Record<string, Intervalo[]>;
  motivo: string;
}
export interface Dominio {
  eixos: EixoDominio[];
  categorias: Record<string, string[]>;
  excluidas: RegiaoExcluida[];
  restricoes: string[];
  condicoesDeContorno: string[];
  hipoteses: string[];
}

export type Abrangencia = 'nenhuma' | 'pontual' | 'regional' | 'abrangente';
export const ORDEM_ABRANGENCIA: readonly Abrangencia[] = ['nenhuma', 'pontual', 'regional', 'abrangente'];

export interface Ponto {
  coordenadas: Record<string, number>;
  categorias: Record<string, string>;
  cv: string;
  caso: string;
}
export interface Regiao {
  intervalos: Record<string, Intervalo>;
  categorias: Record<string, string>;
  cv: string;
}
export interface Interpolacao {
  cv: string;
  revisao: string;
  /** As regiões contam só com revisão R1 ou acima (etapa L, AF-06). */
  conta: boolean;
  espacamento: Record<string, number>;
}
export interface Cobertura {
  abrangencia: Abrangencia;
  /** Eixos em que a cobertura foi calculada, com a unidade SI. */
  eixos: { nome: string; grandeza: string; unidade: string }[];
  pontos: Ponto[];
  /** Regiões com extensão positiva em ao menos um eixo (células de interpolação declarada). */
  regioes: Regiao[];
  /** Pontos aprovados fora do domínio declarado: não contam. */
  foraDoDeclarado: Ponto[];
  cvs: string[];
  /** Interpolação declarada por caso: espaçamento em SI por eixo, revisão do caso e se as regiões contaram (AF-06). */
  interpolacao: Interpolacao[];
  /** Por que a abrangência não pôde ser conferida por inteiro (grade grande demais); ausente quando conferida. */
  naoConferida?: string;
}

// ------------------------------------------------------------------------------------------------ conjuntos

export const pertence = (x: number, i: Intervalo) => (i.minIncluso ? x >= i.min : x > i.min) && (i.maxIncluso ? x <= i.max : x < i.max);
export const pertenceAUniao = (x: number, u: readonly Intervalo[]) => u.some((i) => pertence(x, i));
export const ponto = (x: number): Intervalo => ({ min: x, max: x, minIncluso: true, maxIncluso: true });
export const vazio = (i: Intervalo) => i.min > i.max || (i.min === i.max && !(i.minIncluso && i.maxIncluso));

/** A coordenada está no domínio (categorias, eixos e fora das regiões excluídas)? Categoria não declarada não restringe. */
export function noDominio(d: Dominio, coordenadas: Readonly<Record<string, number>>, categorias: Readonly<Record<string, string>>): { dentro: boolean; motivo?: string } {
  for (const [k, vs] of Object.entries(d.categorias)) {
    if (!(k in categorias)) return { dentro: false, motivo: `categoria ${k} não informada` };
    if (!vs.includes(categorias[k])) return { dentro: false, motivo: `${k} = ${categorias[k]}, fora de {${vs.join(', ')}}` };
  }
  for (const e of d.eixos) {
    const x = coordenadas[e.nome];
    if (x === undefined) return { dentro: false, motivo: `sem coordenada ${e.nome}` };
    if (!pertenceAUniao(x, e.conjunto)) return { dentro: false, motivo: `${e.nome} = ${x} ${e.unidade}, fora de ${textoConjunto(e.conjunto)}` };
  }
  for (const r of d.excluidas) {
    if (Object.entries(r.eixos).every(([n, u]) => coordenadas[n] !== undefined && pertenceAUniao(coordenadas[n], u))) return { dentro: false, motivo: `na região excluída (${r.motivo})` };
  }
  return { dentro: true };
}

export function textoIntervalo(i: Intervalo): string {
  if (i.min === i.max && i.minIncluso && i.maxIncluso) return `{${fmt(i.min)}}`;
  return `${i.minIncluso ? '[' : '('}${i.min === -Infinity ? '−∞' : fmt(i.min)}; ${i.max === Infinity ? '+∞' : fmt(i.max)}${i.maxIncluso ? ']' : ')'}`;
}
export const textoConjunto = (u: readonly Intervalo[]) => u.map(textoIntervalo).join(' ∪ ') || '∅';
const fmt = (x: number) => Number(x.toPrecision(12)).toString();

// ------------------------------------------------------------------------------------------------ cobertura

/**
 * Limite de células candidatas por grupo de pontos (pontos testados × combinações de eixos com espaçamento); acima dele a
 * região não é calculada (e nada é concedido).
 */
export const LIMITE_GRADE = 200_000;

/**
 * Regiões cobertas por um conjunto de pontos testados de um mesmo caso e de uma mesma combinação de categorias.
 * Sem espaçamento declarado num eixo, nenhuma célula se estende nele. Cada célula é o produto, eixo a eixo, de um valor
 * testado ou de um par de valores testados vizinhos com distância ≤ espaçamento; conta só se todos os cantos foram
 * testados. Células adjacentes ao longo de um único eixo variável são fundidas (caso unidimensional).
 *
 * Etapa L (AF-09): as células são enumeradas a partir dos pontos testados, cada um como canto inferior, e não pela grade
 * cheia dos valores (que contava ~(2n−1)^k combinações, quase todas degeneradas). O conjunto de células é o mesmo: toda
 * célula válida tem o canto inferior testado. O custo passa a ser pontos × (2^k − 1).
 */
export function regioesCobertas(
  pontos: readonly Readonly<Record<string, number>>[],
  eixos: readonly string[],
  espacamento: Readonly<Record<string, number>>,
): { regioes: Record<string, Intervalo>[]; naoCalculada?: string } {
  const comEsp = eixos.map((e, i) => (espacamento[e] !== undefined ? i : -1)).filter((i) => i >= 0);
  if (pontos.length < 2 || !comEsp.length) return { regioes: [] };
  const chave = (c: readonly number[]) => c.map((x) => String(x)).join('|');
  const coords = pontos.map((p) => eixos.map((e) => p[e]));
  const testados = new Set(coords.map(chave));
  const unicos = [...new Map(coords.map((c) => [chave(c), c])).values()];
  // Próximo valor testado em cada eixo com espaçamento, se a distância não passa do espaçamento.
  const proximo = eixos.map((e, i) => {
    const d = espacamento[e];
    const m = new Map<number, number>();
    if (d === undefined) return m;
    const vs = [...new Set(coords.map((c) => c[i]))].sort((a, b) => a - b);
    for (let k = 0; k + 1 < vs.length; k++) if (vs[k + 1] - vs[k] <= d) m.set(vs[k], vs[k + 1]);
    return m;
  });
  const subconjuntos = (1 << comEsp.length) - 1;
  const total = unicos.length * subconjuntos;
  if (total > LIMITE_GRADE) return { regioes: [], naoCalculada: `${total} células candidatas (${unicos.length} pontos × ${subconjuntos} combinações de eixos) acima do limite de ${LIMITE_GRADE}` };
  const celulas: [number, number][][] = [];
  for (const c of unicos) {
    for (let m = 1; m <= subconjuntos; m++) {
      const cel: [number, number][] = c.map((x) => [x, x]);
      let ok = true;
      comEsp.forEach((i, b) => {
        if (!ok || !(m & (1 << b))) return;
        const nx = proximo[i].get(c[i]);
        if (nx === undefined) ok = false;
        else cel[i] = [c[i], nx];
      });
      if (!ok) continue;
      let cantos: number[][] = [[]];
      for (const [a, b] of cel) cantos = cantos.flatMap((q) => (a === b ? [[...q, a]] : [[...q, a], [...q, b]]));
      if (cantos.every((q) => testados.has(chave(q)))) celulas.push(cel);
    }
  }
  // Fusão de células que variam num só eixo e encostam nele (mesmos valores nos outros eixos): só para a leitura.
  const variavel = (c: [number, number][]) => {
    const v = c.map(([a, b], i) => (a !== b ? i : -1)).filter((i) => i >= 0);
    return v.length === 1 ? v[0] : -1;
  };
  const comparar = (x: [number, number][], y: [number, number][]) => {
    for (let i = 0; i < x.length; i++) if (x[i][0] !== y[i][0] || x[i][1] !== y[i][1]) return x[i][0] - y[i][0] || x[i][1] - y[i][1];
    return 0;
  };
  const fundidas: [number, number][][] = [];
  /** Célula fundida aberta por (eixo variável, valores dos outros eixos, fim atual no eixo variável). */
  const abertas = new Map<string, [number, number][]>();
  const chaveAberta = (c: [number, number][], v: number, fim: number) => `${v}|${c.map(([a, b], i) => (i === v ? '*' : `${a},${b}`)).join(';')}|${fim}`;
  for (const c of [...celulas].sort(comparar)) {
    const v = variavel(c);
    if (v < 0) {
      fundidas.push(c.map(([a, b]) => [a, b] as [number, number]));
      continue;
    }
    const k = chaveAberta(c, v, c[v][0]);
    const ult = abertas.get(k);
    if (ult) {
      abertas.delete(k);
      ult[v] = [ult[v][0], c[v][1]];
      abertas.set(chaveAberta(ult, v, ult[v][1]), ult);
    } else {
      const nova = c.map(([a, b]) => [a, b] as [number, number]);
      fundidas.push(nova);
      abertas.set(chaveAberta(nova, v, nova[v][1]), nova);
    }
  }
  return { regioes: fundidas.map((c) => Object.fromEntries(eixos.map((e, i) => [e, { min: c[i][0], max: c[i][1], minIncluso: true, maxIncluso: true }]))) };
}

/** Produto cartesiano das categorias declaradas: cada combinação precisa de cobertura completa para “abrangente”. */
function combinacoes(cats: Readonly<Record<string, string[]>>): Record<string, string>[] {
  let out: Record<string, string>[] = [{}];
  for (const [k, vs] of Object.entries(cats)) out = out.flatMap((c) => vs.map((v) => ({ ...c, [k]: v })));
  return out;
}

/**
 * A cobertura (pontos e regiões) contém todo o domínio declarado? Exato, por compressão de coordenadas. Pontos e regiões
 * com categoria que o domínio declarado não tem não contam (cobrem só uma parte daquela condição).
 */
export function contemODominio(d: Dominio, pontos: readonly Ponto[], regioes: readonly Regiao[]): { contem: boolean; naoConferida?: string } {
  const chavesDecl = Object.keys(d.categorias);
  const restritas = (c: Record<string, string>) => Object.keys(c).some((k) => !chavesDecl.includes(k));
  const caixas = [
    ...pontos.filter((p) => !restritas(p.categorias)).map((p) => ({ categorias: p.categorias, intervalos: Object.fromEntries(Object.entries(p.coordenadas).map(([n, x]) => [n, ponto(x)])) })),
    ...regioes.filter((r) => !restritas(r.categorias)),
  ];
  for (const comb of combinacoes(d.categorias)) {
    const daComb = caixas.filter((c) => chavesDecl.every((k) => c.categorias[k] === comb[k]));
    if (!daComb.length && d.eixos.length) return { contem: false };
    // Representantes por eixo.
    const reps: number[][] = [];
    let total = 1;
    for (const e of d.eixos) {
      const quebras = new Set<number>();
      const juntar = (i: Intervalo) => [i.min, i.max].filter(Number.isFinite).forEach((x) => quebras.add(x));
      e.conjunto.forEach(juntar);
      d.excluidas.forEach((r) => (r.eixos[e.nome] ?? []).forEach(juntar));
      daComb.forEach((c) => c.intervalos[e.nome] && juntar(c.intervalos[e.nome]));
      const q = [...quebras].sort((a, b) => a - b);
      const r: number[] = [...q];
      for (let k = 0; k + 1 < q.length; k++) {
        const m = q[k] + (q[k + 1] - q[k]) / 2;
        if (m > q[k] && m < q[k + 1]) r.push(m);
      }
      if (q.length) r.push(q[0] - Math.max(1, Math.abs(q[0])), q[q.length - 1] + Math.max(1, Math.abs(q[q.length - 1])));
      else r.push(0);
      reps.push(r);
      total *= r.length;
    }
    if (total > LIMITE_GRADE) return { contem: false, naoConferida: `${total} representantes acima do limite de ${LIMITE_GRADE}` };
    const idx = d.eixos.map(() => 0);
    for (let n = 0; n < total; n++) {
      const coord = Object.fromEntries(d.eixos.map((e, i) => [e.nome, reps[i][idx[i]]]));
      if (noDominio(d, coord, comb).dentro && !daComb.some((c) => d.eixos.every((e) => c.intervalos[e.nome] !== undefined && pertence(coord[e.nome], c.intervalos[e.nome])))) return { contem: false };
      for (let i = 0; i < idx.length; i++) {
        idx[i]++;
        if (idx[i] < reps[i].length) break;
        idx[i] = 0;
      }
    }
  }
  return { contem: true };
}

/** Abrangência calculada de uma cobertura, em relação ao domínio declarado (sem ele, no máximo regional). */
export function abrangenciaDe(pontos: readonly Ponto[], regioes: readonly Regiao[], declarado: Dominio | null): { abrangencia: Abrangencia; naoConferida?: string } {
  if (!pontos.length) return { abrangencia: 'nenhuma' };
  if (declarado) {
    const c = contemODominio(declarado, pontos, regioes);
    if (c.contem) return { abrangencia: 'abrangente' };
    if (c.naoConferida) return { abrangencia: regioes.length ? 'regional' : 'pontual', naoConferida: c.naoConferida };
  }
  return { abrangencia: regioes.length ? 'regional' : 'pontual' };
}

export const rankAbrangencia = (a: string) => ORDEM_ABRANGENCIA.indexOf(a as Abrangencia);
