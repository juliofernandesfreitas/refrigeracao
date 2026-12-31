/**
 * BCCT · etapa R, Fase 2 · propagação de incerteza: GUM de primeira ordem e Monte Carlo.
 *
 * O modelo é uma função TypeScript revisada junto com o código. Nada aqui interpreta fórmula escrita em documento.
 *
 * Fontes: JCGM 100:2008 (bcct/fontes/JCGM-100-2008.yaml) e JCGM 101:2008, abertos em 2026-12-25; páginas impressas.
 */
import { lerUnidade } from '../unidades';
import { gerador, type Gerador } from './aleatorio';
import { validarContrato, type Entrada, type Incertezas } from './contratos';
import { abrangencia, foraDoDominio, lerDominio, problemaDaUnidade, semidefinidaPositiva } from './medidas';

/** Estimativa `x` com incerteza-padrão `u`, na mesma unidade. `graus`: Infinity quando `u` é tida como conhecida. */
export interface EntradaIncerta { nome: string; x: number; u: number; distribuicao: string; graus: number }
export interface Correlacao { a: string; b: string; r: number }
export type Modelo = (x: readonly number[]) => number;
export interface Intervalo { inferior: number; superior: number }

/** Matriz de correlação, na ordem das entradas. */
function matriz(entradas: readonly EntradaIncerta[], correlacoes: readonly Correlacao[]): number[][] {
  const indice = new Map(entradas.map((e, i) => [e.nome, i]));
  if (!entradas.length || indice.size !== entradas.length) throw new RangeError('as entradas precisam de nomes diferentes, e de pelo menos uma');
  for (const e of entradas) if (!Number.isFinite(e.x) || !(e.u >= 0 && e.u < Infinity) || !(e.graus >= 1)) throw new RangeError(`${e.nome}: x finito, u ≥ 0 e graus ≥ 1`);
  const m: number[][] = entradas.map((_, i) => entradas.map((_, j) => (i === j ? 1 : 0)));
  const vistos = new Set<string>();
  for (const { a, b, r } of correlacoes) {
    const [i, j] = [indice.get(a), indice.get(b)];
    const par = [a, b].sort().join(' ');
    if (i === undefined || j === undefined || i === j || !(Math.abs(r) <= 1) || vistos.has(par)) throw new RangeError(`correlação inválida entre ${a} e ${b}: r = ${r}`);
    vistos.add(par);
    m[i][j] = m[j][i] = r;
  }
  if (!semidefinidaPositiva(m)) throw new RangeError('a matriz de correlação não é possível');
  return m;
}

/** Um ponto sem resposta não é descartado: tirá-lo da conta mudaria a distribuição sem avisar. */
function avaliar(f: Modelo, x: readonly number[]): number {
  const y = f(x);
  if (!Number.isFinite(y)) throw new RangeError(`o modelo não deu número em (${x.join('; ')}): a incerteza alcança valores fora do domínio dele`);
  return y;
}

/** Fator k que dá a abrangência `p`; por bisseção. */
function fatorK(p: number, graus: number): number {
  let [a, b] = [0, 1];
  const distribuicao = Number.isFinite(graus) ? 't-student' : 'normal';
  while (abrangencia(distribuicao, b, graus) < p) b *= 2;
  for (let n = 0; n < 50; n++) { const m = (a + b) / 2; if (abrangencia(distribuicao, m, graus) < p) a = m; else b = m; }
  return (a + b) / 2;
}

export interface PropagacaoGUM {
  y: number;
  u: number;
  /** Mudança em y quando cada entrada anda um u (5.1.3, nota 2, p. 19), e o que a reta deixa de fora nesse passo. */
  parcelas: { nome: string; efeito: number; curvatura: number }[];
  /** Graus de liberdade efetivos; `null` quando a fórmula não se aplica. */
  graus: number | null;
  /** Supõe que y tem distribuição normal ou t. `null` quando não há base para declará-lo. */
  intervalo: Intervalo | null;
  avisos: string[];
}

/** Lei de propagação de primeira ordem, com correlação: JCGM 100, 5.2.2, eq. (16), p. 21. */
export function propagarGUM(f: Modelo, entradas: readonly EntradaIncerta[], opcoes: { correlacoes?: readonly Correlacao[]; p?: number } = {}): PropagacaoGUM {
  const { correlacoes = [], p = 0.95 } = opcoes;
  if (!(p > 0 && p < 1)) throw new RangeError(`abrangência inválida: ${p}`);
  const r = matriz(entradas, correlacoes);
  const x = entradas.map((e) => e.x);
  const y = avaliar(f, x);
  const parcelas = entradas.map((e, i) => {
    const [mais, menos] = [e.u, -e.u].map((passo) => avaliar(f, x.map((v, j) => (j === i ? v + passo : v))));
    return { nome: e.nome, efeito: (mais - menos) / 2, curvatura: (mais + menos) / 2 - y };
  });
  let variancia = 0;
  for (let i = 0; i < r.length; i++) for (let j = 0; j < r.length; j++) variancia += r[i][j] * parcelas[i].efeito * parcelas[j].efeito;
  const u = Math.sqrt(Math.max(variancia, 0));

  const avisos: string[] = [];
  // Welch–Satterthwaite (G.4.1, eq. (G.2b), p. 73) supõe parcelas independentes.
  const correlacionada = r.some((l, i) => l.some((v, j) => i !== j && v !== 0 && parcelas[i].efeito !== 0 && parcelas[j].efeito !== 0));
  const finitos = entradas.some((e, i) => Number.isFinite(e.graus) && parcelas[i].efeito !== 0);
  let graus: number | null = Infinity;
  if (finitos && correlacionada) { graus = null; avisos.push('graus-efetivos-indefinidos: a fórmula de Welch–Satterthwaite não vale para entradas correlacionadas'); }
  else if (finitos) graus = u ** 4 / parcelas.reduce((s, q, i) => s + q.efeito ** 4 / entradas[i].graus, 0);

  // Derivada nula com curvatura: o zero é da aproximação, não da medição (JCGM 101, 9.4.2.2.1, p. 43).
  const falsoZero = u === 0 && parcelas.some((q) => q.curvatura !== 0);
  if (falsoZero) avisos.push('modelo-nao-linear: a primeira ordem dá u = 0 e não serve neste ponto; use Monte Carlo');
  let intervalo: Intervalo | null = null;
  if (graus !== null && !falsoZero) {
    const k = fatorK(p, graus); // graus não inteiros entram como estão: a norma admite interpolar (G.4.1, nota 1, p. 73)
    intervalo = { inferior: y - k * u, superior: y + k * u };
  }
  return { y, u, parcelas, graus, intervalo, avisos };
}

/** Fator L com L·Lᵀ = m. Aceita r = ±1, em que a matriz é só semidefinida (JCGM 101, C.5.2, notas, p. 62). */
function cholesky(m: readonly (readonly number[])[]): number[][] {
  const l = m.map((linha) => linha.map(() => 0));
  for (let i = 0; i < m.length; i++) for (let j = 0; j <= i; j++) {
    const s = m[i][j] - l[i].reduce((soma, v, k) => (k < j ? soma + v * l[j][k] : soma), 0);
    l[i][j] = i === j ? Math.sqrt(Math.max(s, 0)) : l[j][j] > 1e-7 ? s / l[j][j] : 0;
  }
  return l;
}

/** Sorteia as entradas juntas, com a correlação declarada. O vetor devolvido é reaproveitado a cada chamada. */
export function sorteador(entradas: readonly EntradaIncerta[], correlacoes: readonly Correlacao[], g: Gerador): () => readonly number[] {
  const l = cholesky(matriz(entradas, correlacoes));
  for (const { a, b, r } of correlacoes) {
    const fora = entradas.find((e) => (e.nome === a || e.nome === b) && e.distribuicao !== 'normal');
    if (r !== 0 && fora) throw new RangeError(`${a} e ${b}: a norma só dá a amostragem da conjunta normal, e ${fora.nome} é ${fora.distribuicao} (JCGM 101, 6.4.8.4, nota 2, p. 24)`);
  }
  const x = entradas.map(() => 0);
  return () => {
    const z = entradas.map((e) => g.padronizada(e.distribuicao, e.graus));
    for (let i = 0; i < x.length; i++) {
      let s = 0;
      for (let j = 0; j <= i; j++) s += l[i][j] * z[j];
      x[i] = entradas[i].x + entradas[i].u * s;
    }
    return x;
  };
}

export interface PropagacaoMonteCarlo { media: number; u: number; intervalo: Intervalo; semente: number; M: number }
export interface OpcoesMonteCarlo {
  semente: number;
  /** Número de sorteios. */
  M: number;
  p?: number;
  correlacoes?: readonly Correlacao[];
  /** simetrico: a mesma probabilidade fora de cada lado. */
  intervalo?: 'simetrico' | 'mais-curto';
}

/** Propagação de distribuições: JCGM 101, 7.2 a 7.7, pp. 28 a 30. */
export function propagarMonteCarlo(f: Modelo, entradas: readonly EntradaIncerta[], opcoes: OpcoesMonteCarlo): PropagacaoMonteCarlo {
  const { semente, M, p = 0.95, correlacoes = [], intervalo: tipo = 'simetrico' } = opcoes;
  if (!(p > 0 && p < 1)) throw new RangeError(`abrangência inválida: ${p}`);
  const minimo = Math.ceil(1e4 / (1 - p) - 1e-6);
  if (!Number.isInteger(M) || M < minimo) throw new RangeError(`M = ${M}: use pelo menos ${minimo} sorteios (JCGM 101, 7.2.2, p. 28)`);
  const sortear = sorteador(entradas, correlacoes, gerador(semente));
  const valores = new Float64Array(M);
  for (let n = 0; n < M; n++) valores[n] = avaliar(f, sortear());
  const media = valores.reduce((s, v) => s + v, 0) / M;
  const u = Math.sqrt(valores.reduce((s, v) => s + (v - media) ** 2, 0) / (M - 1)); // eq. (17), p. 30
  valores.sort();
  // 7.7.2, p. 30; a posição na norma começa em 1.
  const q = Math.min(M - 1, Math.floor(p * M + 0.5));
  let inicio = Math.floor((M - q + 1) / 2) - 1;
  if (tipo === 'mais-curto') for (let i = 0; i + q < M; i++) if (valores[i + q] - valores[i] < valores[inicio + q] - valores[inicio]) inicio = i;
  return { media, u, intervalo: { inferior: valores[inicio], superior: valores[inicio + q] }, semente, M };
}

// ------------------------------------------------------------------------------------------------ leituras do C4

export interface Leitura { valor: number; unidade: string }

/**
 * Leituras com a incerteza declarada num C4, em SI. O documento passa antes pelo validador, e a leitura fora do domínio do
 * instrumento é recusada. `ficticio` acompanha o resultado: dado inventado nunca vira evidência.
 */
export function doContrato(raiz: string, doc: Incertezas, caminho: string, leituras: Readonly<Record<string, Leitura>>): { entradas: EntradaIncerta[]; correlacoes: Correlacao[]; avisos: string[]; ficticio: boolean } {
  const erros = validarContrato(raiz, doc, caminho);
  if (erros.length || doc.contrato !== 'C4') throw new Error(`${caminho} não é um C4 válido: ${erros.map((e) => `${e.regra} em ${e.local}`).join('; ')}`);
  const avisos: string[] = [];
  const entradas = Object.entries(leituras).map(([id, leitura]) => {
    const e = doc.entradas.find((y) => y.id === id);
    if (!e) throw new RangeError(`${id} não está em ${caminho}`);
    return daLeitura(raiz, e, leitura, avisos);
  });
  const usadas = new Set(entradas.map((e) => e.nome));
  const correlacoes = doc.correlacoes.filter((c) => usadas.has(c.a) && usadas.has(c.b)).map((c) => ({ a: c.a, b: c.b, r: Number(c.r) }));
  return { entradas, correlacoes, avisos, ficticio: doc.ficticio };
}

function daLeitura(raiz: string, e: Entrada, { valor, unidade }: Leitura, avisos: string[]): EntradaIncerta {
  if (!Number.isFinite(valor)) throw new RangeError(`${e.id}: a leitura não é número`);
  const problema = problemaDaUnidade(raiz, { nome: e.grandeza, grz: e.grz, grz_justificativa: e.grz_justificativa, unidade }, false);
  if (problema) throw new RangeError(`${e.id}: unidade da leitura: ${problema.mensagem}`);
  const [lida, da] = [lerUnidade(unidade), lerUnidade(e.unidade)];
  if (lida.dim.join() !== da.dim.join()) throw new RangeError(`${e.id}: a unidade “${unidade}” não é da mesma grandeza que “${e.unidade}”`);
  const { absoluta, relativa } = e.incerteza_padrao;
  // 1 % de uma leitura em °C não é 1 % da mesma leitura em K.
  if (relativa !== undefined && unidade !== e.unidade_da_leitura) throw new RangeError(`${e.id}: a unidade da leitura precisa ser “${e.unidade_da_leitura}”, a da parte relativa`);

  const eixos = (e.dominio?.variaveis ?? []).filter((v) => v.grandeza === e.grz);
  if (!e.dominio || eixos.length !== 1) avisos.push(`${e.id}: dominio-nao-conferido: o documento não dá uma faixa única para a leitura`);
  else {
    const falha = (m: string) => { throw new RangeError(`${e.id}: domínio: ${m}`); };
    const instrumento = lerDominio(raiz, e.dominio, falha);
    const ponto = lerDominio(raiz, { variaveis: [{ nome: eixos[0].nome, grandeza: eixos[0].grandeza, unidade, valores: [valor] }] }, falha);
    const outros = [...instrumento.eixos.map((y) => y.nome), ...Object.keys(instrumento.categorias)].filter((n) => n !== eixos[0].nome);
    const fora = foraDoDominio(ponto, instrumento, new Set(outros.map((n) => n.toLowerCase())));
    if (fora.length) falha(fora.join('; '));
    if (outros.length) avisos.push(`${e.id}: dominio-nao-conferido: ${outros.join(', ')}`);
  }
  return {
    nome: e.id, x: valor * lida.fator + lida.deslocamento, u: Number(absoluta ?? 0) * da.fator + Number(relativa ?? 0) * Math.abs(valor) * lida.fator,
    distribuicao: e.distribuicao, graus: e.graus_de_liberdade === 'infinito' ? Infinity : e.graus_de_liberdade,
  };
}
