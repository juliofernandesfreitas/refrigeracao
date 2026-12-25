/**
 * BCCT · etapa R, Fase 1 · unidades, domínios e distribuições usados pelos contratos (contratos.ts).
 *
 * As grandezas vêm do registro (bcct/grandezas/) e a leitura de unidades e intervalos, de unidades.ts, grandezas.ts e
 * dominios.ts. Nada aqui cria grandeza: a que falta fica como pendência no documento.
 *
 * Fonte das distribuições: JCGM-100-2008, aberto em 2026-12-25 (mesmo hash de bcct/fontes/JCGM-100-2008.yaml).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { textoIntervalo, vazio, type Dominio, type EixoDominio, type Intervalo } from '../dominios';
import { CLASSE_DIMENSIONAL, unidadeAceita, type GrandezaSemantica } from '../grandezas';
import { formaSimbolica, lerUnidade, paraSIExato, type Unidade } from '../unidades';
import { lerYaml } from '../validador';

// ------------------------------------------------------------------------------------------------ grandezas e unidades

interface Grandeza extends GrandezaSemantica { unidadeSi: string }

const registros = new Map<string, Map<string, Grandeza>>();
export function grandezasDoRegistro(raiz: string): Map<string, Grandeza> {
  let m = registros.get(raiz);
  if (!m) {
    m = new Map();
    const pasta = join(raiz, 'bcct/grandezas');
    for (const f of readdirSync(pasta).filter((n) => /^GRZ-.*\.yaml$/.test(n))) {
      const g = lerYaml(readFileSync(join(pasta, f), 'utf8')) as { id: string; especie: string; unidade_si: string; unidades_aceitas?: { unidade: string }[] };
      const textos = [g.unidade_si, ...(g.unidades_aceitas ?? []).map((u) => u.unidade)];
      m.set(g.id, { id: g.id, especie: g.especie, unidadeSi: g.unidade_si, aceitas: new Map(textos.map((t) => [formaSimbolica(lerUnidade(t)), t])) });
    }
    registros.set(raiz, m);
  }
  return m;
}

export const tentarUnidade = (t: string): Unidade | null => { try { return lerUnidade(t); } catch { return null; } };

/** Escritas de temperatura fora do K e de porcentagem, que nenhuma grandeza sem GRZ justifica. */
const RE_ESCRITA_RECUSADA = /[°º%]|\bdeg|celsius|fahrenheit|rankine|por ?cento|percent/i;

export interface Medida { nome: string; grz: string | null; grz_justificativa?: string; unidade: string }

/**
 * A unidade serve para a grandeza? Com GRZ, só as unidades que ela declara. Sem GRZ, com justificativa: qualquer uma, menos
 * porcentagem e escala de temperatura; “C” e “F” são coulomb e farad, e não servem para temperatura.
 * `variacao`: incerteza ou diferença, em que a escala deslocada (°C) não cabe.
 */
export function problemaDaUnidade(raiz: string, m: Medida, variacao: boolean): { tipo: 'grz' | 'unidade'; mensagem: string } | null {
  if (m.grz === null) {
    if (!m.grz_justificativa) return { tipo: 'grz', mensagem: `${m.nome}: grz nulo exige grz_justificativa` };
    if (RE_ESCRITA_RECUSADA.test(m.unidade)) return { tipo: 'unidade', mensagem: `“${m.unidade}”: use K para temperatura e fração no lugar de porcentagem` };
    if (/temperatura/i.test(m.nome) && /^[CF]$/.test(m.unidade.trim())) return { tipo: 'unidade', mensagem: `“${m.unidade}” é ${m.unidade.trim() === 'C' ? 'coulomb' : 'farad'}, não temperatura: use K` };
    return null;
  }
  const g = grandezasDoRegistro(raiz).get(m.grz);
  if (!g) return { tipo: 'grz', mensagem: `${m.grz} não está em bcct/grandezas/` };
  const u = tentarUnidade(m.unidade);
  if (!u || !unidadeAceita(g, u)) return { tipo: 'unidade', mensagem: `“${m.unidade}” não é unidade de ${m.grz}: use ${[...g.aceitas.values()].join(', ')}` };
  if (variacao && u.deslocamento !== 0) return { tipo: 'unidade', mensagem: `“${m.unidade}” tem deslocamento: incerteza e diferença de temperatura vão em ${g.unidadeSi}` };
  return null;
}

// ------------------------------------------------------------------------------------------------ domínio

type Limites = { min?: string | number; max?: string | number; min_incluso?: boolean; max_incluso?: boolean };
export interface DominioEscrito {
  variaveis?: { nome: string; grandeza: string; unidade: string; intervalos?: Limites[]; valores?: (string | number)[] }[];
  categorias?: Record<string, string[]>;
  excluidas?: { variaveis: Record<string, Limites[]>; motivo: string }[];
  fontes?: { ref: string; local: string }[];
}

/** Domínio de comum.schema.json lido em SI; os problemas vão para `erro`. */
export function lerDominio(raiz: string, d: DominioEscrito, erro: (mensagem: string) => void): Dominio {
  const unidades = new Map<string, Unidade>();
  const intervalo = (l: Limites, u: Unidade, onde: string): Intervalo[] => {
    const iv = {
      min: l.min === undefined ? -Infinity : paraSIExato(String(l.min), u), max: l.max === undefined ? Infinity : paraSIExato(String(l.max), u),
      minIncluso: l.min_incluso === true, maxIncluso: l.max_incluso === true,
    };
    if (!vazio(iv)) return [iv];
    erro(`${onde}: intervalo vazio ${textoIntervalo(iv)}`);
    return [];
  };
  const eixos: EixoDominio[] = [];
  for (const v of d.variaveis ?? []) {
    if (unidades.has(v.nome)) { erro(`o eixo ${v.nome} aparece mais de uma vez`); continue; }
    const g = grandezasDoRegistro(raiz).get(v.grandeza);
    if (g?.especie === CLASSE_DIMENSIONAL) { erro(`${v.nome}: ${v.grandeza} é classe dimensional e não identifica uma grandeza`); continue; }
    const p = problemaDaUnidade(raiz, { nome: v.nome, grz: v.grandeza, unidade: v.unidade }, false);
    if (p || !g) { erro(`${v.nome}: ${p?.mensagem}`); continue; }
    const u = lerUnidade(v.unidade);
    unidades.set(v.nome, u);
    const conjunto = [...(v.intervalos ?? []), ...(v.valores ?? []).map((x) => ({ min: x, max: x, min_incluso: true, max_incluso: true }))].flatMap((l) => intervalo(l, u, v.nome));
    eixos.push({ nome: v.nome, grandeza: v.grandeza, unidade: g.unidadeSi, conjunto, discreto: v.valores !== undefined });
  }
  const excluidas = (d.excluidas ?? []).map((r) => ({
    motivo: r.motivo,
    eixos: Object.fromEntries(Object.entries(r.variaveis).flatMap(([n, ls]) => {
      const u = unidades.get(n);
      if (!u) { erro(`região excluída: ${n} não é eixo do domínio`); return []; }
      return [[n, ls.flatMap((l) => intervalo(l, u, n))]];
    })),
  }));
  return { eixos, categorias: d.categorias ?? {}, excluidas, restricoes: [], condicoesDeContorno: [], hipoteses: [] };
}

// ------------------------------------------------------------------------------------------------ distribuições

/**
 * Meia-largura ÷ desvio-padrão das distribuições limitadas: retangular √3 (4.3.7, eq. (7), p. 13), triangular √6 (4.3.9,
 * eq. (9b), p. 14) e em U √2 (H.1.3.4, p. 82).
 */
export const MEIA_LARGURA: Readonly<Record<string, number>> = { retangular: Math.sqrt(3), triangular: Math.sqrt(6), 'em-u': Math.SQRT2 };

/** Divisor que leva o declarado à incerteza-padrão; `null` quando a combinação não faz sentido. */
export function divisor(tipo: string, k: number | null, distribuicao: string): number | null {
  if (tipo === 'padrao') return k === null ? 1 : null;
  if (tipo === 'expandida') return k !== null && k > 0 ? k : null; // 4.3.3, p. 12
  if (tipo === 'limite' && k === null) return MEIA_LARGURA[distribuicao] ?? null;
  return null;
}

const simpson = (f: (x: number) => number, a: number, b: number, n = 2000) => {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
};

/**
 * Probabilidade de abrangência de ±k·u. Numa distribuição limitada ela chega a 1 em k = MEIA_LARGURA: um k maior descreve
 * valores que a própria distribuição exclui (JCGM 100, G.1.3, nota, p. 70, para a retangular).
 */
export function abrangencia(distribuicao: string, k: number, graus: number): number {
  const m = MEIA_LARGURA[distribuicao];
  if (m !== undefined) {
    const x = Math.min(k / m, 1);
    return distribuicao === 'retangular' ? x : distribuicao === 'triangular' ? 1 - (1 - x) ** 2 : (2 / Math.PI) * Math.asin(x);
  }
  if (distribuicao === 't-student' && Number.isFinite(graus)) {
    // t = √ν·tan θ leva a densidade a cos^(ν−1) θ, num intervalo finito.
    const f = (t: number) => Math.cos(t) ** (graus - 1);
    return simpson(f, 0, Math.atan(k / Math.sqrt(graus))) / simpson(f, 0, Math.PI / 2);
  }
  return Math.sqrt(2 / Math.PI) * simpson((x) => Math.exp((-x * x) / 2), 0, Math.min(k, 40));
}

/** Matriz de correlação possível: semidefinida positiva, por eliminação simétrica com pivô na diagonal. */
export function semidefinidaPositiva(m: readonly (readonly number[])[], tol = 1e-9): boolean {
  const a = m.map((l) => [...l]);
  const resta = a.map((_, i) => i);
  while (resta.length) {
    const p = resta.reduce((x, y) => (a[y][y] > a[x][x] ? y : x));
    if (a[p][p] < -tol) return false;
    resta.splice(resta.indexOf(p), 1);
    if (a[p][p] <= tol) {
      // Pivô máximo nulo: tudo o que sobra precisa ser nulo.
      return resta.every((i) => a[i][i] >= -tol && Math.abs(a[p][i]) <= Math.sqrt(tol) && resta.every((j) => i === j || Math.abs(a[i][j]) <= Math.sqrt(tol)));
    }
    for (const i of resta) for (const j of resta) a[i][j] -= (a[i][p] * a[p][j]) / a[p][p];
  }
  return true;
}

/** Quantil 0,975 da normal padrão. */
const Z95 = 1.959963984540054;

/** Intervalo de Wilson, 95 %, para `x` ocorrências em `n` casos independentes (`n` > 0). Fonte primária (1927): a confirmar. */
export function wilson95(x: number, n: number): { inferior: number; superior: number } {
  if (!Number.isInteger(x) || !Number.isInteger(n) || n <= 0 || x < 0 || x > n) throw new RangeError(`contagem inválida: ${x} de ${n}`);
  const p = x / n;
  const z2 = Z95 * Z95;
  const centro = (p + z2 / (2 * n)) / (1 + z2 / n);
  const meia = (Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return { inferior: x === 0 ? 0 : centro - meia, superior: x === n ? 1 : centro + meia };
}
