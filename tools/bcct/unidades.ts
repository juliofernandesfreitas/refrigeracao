/**
 * BCCT · etapa K · unidades e dimensões (BCCT-12 §5.3, checagem dimensional).
 *
 * Analisador de símbolos de unidade do SI (com prefixos) e de algumas unidades fora do SI aceitas
 * (bar, L, °C, min, h). Converte uma unidade em fator, deslocamento e vetor de dimensões nas sete grandezas
 * de base. Não avalia expressão nenhuma: lê só símbolos, operadores * · / ^, parênteses e expoentes inteiros.
 *
 * Fontes: BIPM-SI-2019, Tabela 4 (unidades derivadas com nome especial, p. 133), Tabela 8 (unidades fora do SI,
 * p. 140), temperatura Celsius (p. 129) e prefixos do SI (Tabela 7 do mesmo documento, valores de uso comum).
 * Consistência dimensional não é prova de validade física: uma equação errada pode ser homogênea.
 */

/** Ordem das grandezas de base, com os nomes usados no esquema de GRZ. */
export const BASES = [
  'comprimento',
  'massa',
  'tempo',
  'corrente_eletrica',
  'temperatura_termodinamica',
  'quantidade_de_materia',
  'intensidade_luminosa',
] as const;
export type Base = (typeof BASES)[number];
export type Dimensao = readonly number[]; // sete expoentes, na ordem de BASES

export const ADIMENSIONAL: Dimensao = [0, 0, 0, 0, 0, 0, 0];

const d = (L = 0, M = 0, T = 0, I = 0, Th = 0, N = 0, J = 0): Dimensao => [L, M, T, I, Th, N, J];

export function dimensaoDeObjeto(o: Partial<Record<Base, number>> | undefined): Dimensao {
  return BASES.map((b) => Number(o?.[b] ?? 0));
}

export function somar(a: Dimensao, b: Dimensao): Dimensao {
  return a.map((x, i) => x + b[i]);
}
export function subtrair(a: Dimensao, b: Dimensao): Dimensao {
  return a.map((x, i) => x - b[i]);
}
export function escalar(a: Dimensao, k: number): Dimensao {
  return a.map((x) => x * k);
}
export function iguais(a: Dimensao, b: Dimensao): boolean {
  return a.every((x, i) => Math.abs(x - b[i]) < 1e-12);
}
export function ehAdimensional(a: Dimensao): boolean {
  return iguais(a, ADIMENSIONAL);
}

const SIMBOLO_BASE = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];
/** Texto legível de uma dimensão: L² M T⁻² Θ⁻¹ … */
export function textoDimensao(a: Dimensao): string {
  const nomes = ['L', 'M', 'T', 'I', 'Θ', 'N', 'J'];
  const partes = a.map((x, i) => (x === 0 ? '' : x === 1 ? nomes[i] : `${nomes[i]}^${x}`)).filter(Boolean);
  return partes.length ? partes.join(' ') : '1';
}
export { SIMBOLO_BASE };

interface DefUnidade {
  fator: number;
  dim: Dimensao;
  /** Unidade afim (°C): só pode aparecer sozinha. */
  deslocamento?: number;
  /** Aceita prefixo do SI. */
  prefixavel: boolean;
}

/** Unidades reconhecidas. O grama é a raiz do quilograma para os prefixos. */
const UNIDADES: Record<string, DefUnidade> = {
  m: { fator: 1, dim: d(1), prefixavel: true },
  g: { fator: 1e-3, dim: d(0, 1), prefixavel: true },
  s: { fator: 1, dim: d(0, 0, 1), prefixavel: true },
  A: { fator: 1, dim: d(0, 0, 0, 1), prefixavel: true },
  K: { fator: 1, dim: d(0, 0, 0, 0, 1), prefixavel: true },
  mol: { fator: 1, dim: d(0, 0, 0, 0, 0, 1), prefixavel: true },
  cd: { fator: 1, dim: d(0, 0, 0, 0, 0, 0, 1), prefixavel: true },
  // Tabela 4 do SI (p. 133)
  Hz: { fator: 1, dim: d(0, 0, -1), prefixavel: true },
  N: { fator: 1, dim: d(1, 1, -2), prefixavel: true },
  Pa: { fator: 1, dim: d(-1, 1, -2), prefixavel: true },
  J: { fator: 1, dim: d(2, 1, -2), prefixavel: true },
  W: { fator: 1, dim: d(2, 1, -3), prefixavel: true },
  C: { fator: 1, dim: d(0, 0, 1, 1), prefixavel: true },
  V: { fator: 1, dim: d(2, 1, -3, -1), prefixavel: true },
  ohm: { fator: 1, dim: d(2, 1, -3, -2), prefixavel: true },
  'Ω': { fator: 1, dim: d(2, 1, -3, -2), prefixavel: true },
  // Tabela 8 do SI (p. 140) e Celsius (p. 129)
  bar: { fator: 1e5, dim: d(-1, 1, -2), prefixavel: true },
  L: { fator: 1e-3, dim: d(3), prefixavel: true },
  min: { fator: 60, dim: d(0, 0, 1), prefixavel: false },
  h: { fator: 3600, dim: d(0, 0, 1), prefixavel: false },
  '°C': { fator: 1, dim: d(0, 0, 0, 0, 1), deslocamento: 273.15, prefixavel: false },
};

const PREFIXOS: Record<string, number> = {
  G: 1e9,
  M: 1e6,
  k: 1e3,
  h: 1e2,
  da: 1e1,
  d: 1e-1,
  c: 1e-2,
  m: 1e-3,
  'µ': 1e-6,
  u: 1e-6,
  n: 1e-9,
};

export interface Unidade {
  /** Valor em SI = fator × valor + deslocamento. */
  fator: number;
  deslocamento: number;
  dim: Dimensao;
}

/** Um símbolo simples, com prefixo opcional; nunca aceita prefixo duplo. */
function simbolo(s: string): Unidade | null {
  const direto = UNIDADES[s];
  if (direto) return { fator: direto.fator, deslocamento: direto.deslocamento ?? 0, dim: direto.dim };
  for (const [p, f] of Object.entries(PREFIXOS).sort((a, b) => b[0].length - a[0].length)) {
    if (s.startsWith(p) && s.length > p.length) {
      const u = UNIDADES[s.slice(p.length)];
      if (u && u.prefixavel && u.deslocamento === undefined) return { fator: f * u.fator, deslocamento: 0, dim: u.dim };
    }
  }
  return null;
}

/**
 * Lê uma unidade composta: "J/(kg*K)", "m3/kg", "kg m^-3", "Pa/K", "°C", "1".
 * Lança Error com mensagem em português quando não reconhece.
 */
export function lerUnidade(texto: string): Unidade {
  const t = texto.trim();
  if (t === '' ) throw new Error('unidade vazia');
  // Unidade afim só sozinha.
  const afim = UNIDADES[t];
  if (afim?.deslocamento !== undefined) return { fator: afim.fator, deslocamento: afim.deslocamento, dim: afim.dim };

  let i = 0;
  const fim = () => i >= t.length;
  const espaco = () => {
    while (!fim() && t[i] === ' ') i++;
  };

  function expoente(): number {
    espaco();
    let sinal = 1;
    let txt = '';
    if (t[i] === '^') {
      i++;
      espaco();
      if (t[i] === '-' || t[i] === '+') {
        sinal = t[i] === '-' ? -1 : 1;
        i++;
      }
      while (!fim() && /[0-9]/.test(t[i])) txt += t[i++];
      if (!txt) throw new Error(`expoente inválido em “${texto}”`);
      return sinal * Number.parseInt(txt, 10);
    }
    while (!fim() && /[0-9]/.test(t[i])) txt += t[i++];
    if (!txt) return 1;
    // expoente colado ao símbolo (m3, s2), como no exemplo do BCCT-12 §5.3
    const n = Number.parseInt(txt, 10);
    if (txt.length > 1 && txt.startsWith('0')) throw new Error(`expoente inválido em “${texto}”`);
    return n;
  }

  function atomo(): Unidade {
    espaco();
    if (t[i] === '(') {
      i++;
      const u = produto();
      espaco();
      if (t[i] !== ')') throw new Error(`parêntese não fechado em “${texto}”`);
      i++;
      return u;
    }
    if (t[i] === '1') {
      i++;
      return { fator: 1, deslocamento: 0, dim: ADIMENSIONAL };
    }
    let s = '';
    while (!fim() && /[A-Za-zµΩ°]/.test(t[i])) s += t[i++];
    if (!s) throw new Error(`símbolo esperado na posição ${i + 1} de “${texto}”`);
    const u = simbolo(s);
    if (!u) throw new Error(`unidade desconhecida “${s}” em “${texto}”`);
    if (u.deslocamento) throw new Error(`“${s}” é unidade afim (°C) e só pode aparecer sozinha`);
    return u;
  }

  function potencia(): Unidade {
    const a = atomo();
    const e = expoente();
    return { fator: a.fator ** e, deslocamento: 0, dim: escalar(a.dim, e) };
  }

  function produto(): Unidade {
    let u = potencia();
    for (;;) {
      espaco();
      if (fim() || t[i] === ')') return u;
      let dividir = false;
      if (t[i] === '*' || t[i] === '·' || t[i] === '.') i++;
      else if (t[i] === '/') {
        dividir = true;
        i++;
      }
      // espaço entre símbolos também é produto (kg m^-3)
      const v = potencia();
      u = dividir
        ? { fator: u.fator / v.fator, deslocamento: 0, dim: subtrair(u.dim, v.dim) }
        : { fator: u.fator * v.fator, deslocamento: 0, dim: somar(u.dim, v.dim) };
    }
  }

  const u = produto();
  espaco();
  if (!fim()) throw new Error(`sobra “${t.slice(i)}” em “${texto}”`);
  return u;
}

/** Converte um valor numa unidade para SI. */
export function paraSI(valor: number, unidade: Unidade): number {
  return unidade.fator * valor + unidade.deslocamento;
}

/** Literal decimal como m × 10^e, sem passar por ponto flutuante. */
function decimalExato(s: string): { m: bigint; e: number } {
  const r = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s.trim());
  const inteiro = r?.[2] ?? '';
  const fracao = r?.[3] ?? '';
  if (!r || inteiro + fracao === '') throw new Error(`“${s}” não é literal decimal`);
  return { m: BigInt(`${r[1] === '-' ? '-' : ''}${inteiro + fracao}`), e: Number(r[4] ?? 0) - fracao.length };
}

/**
 * Converte um literal decimal para SI fazendo a conta em decimal exato e arredondando uma vez só, no fim.
 *
 * Motivo (achado do piloto da etapa K): em ponto flutuante, 0,01 °C + 273,15 dá 273,159 999 999 999 97 K,
 * um pouco abaixo do ponto triplo (273,16 K), e uma implementação que confere o domínio com rigor recusa um
 * valor que, escrito em decimal, está exatamente no limite. Aqui o resultado é o double mais próximo do valor
 * decimal exato, o mesmo que Number("273.16"). Fator e deslocamento entram pela sua forma decimal mais curta
 * (String(x)); para unidades compostas com prefixos o fator já pode trazer erro relativo da ordem de 1e-16.
 */
export function paraSIExato(literal: string, unidade: Unidade): number {
  const a = decimalExato(literal);
  const f = decimalExato(String(unidade.fator));
  const d = decimalExato(String(unidade.deslocamento));
  const m = a.m * f.m;
  const e = a.e + f.e;
  const emin = Math.min(e, d.e);
  const soma = m * 10n ** BigInt(e - emin) + d.m * 10n ** BigInt(d.e - emin);
  return Number(`${soma}e${emin}`);
}
