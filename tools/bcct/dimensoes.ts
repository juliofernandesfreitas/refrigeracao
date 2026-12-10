/**
 * BCCT · etapa K · checagem dimensional das expressões das equações (BCCT-12 §5.3, item 1).
 *
 * Lê a expressão textual de uma forma de EQ e calcula a dimensão de cada lado a partir das grandezas (GRZ)
 * das variáveis. Nunca calcula valor: não há eval, Function nem avaliação numérica de variável. Os únicos
 * números lidos são literais (por exemplo o 2 de T^2 ou o 1 de 1/T), convertidos por Number() a partir do
 * próprio token.
 *
 * Gramática:
 *   igualdade := expr ('=' expr)?
 *   expr      := termo (('+' | '-') termo)*
 *   termo     := unario (('*' | '·' | '/') unario)*
 *   unario    := ('-' | '+')? potencia
 *   potencia  := primario ('^' expoente)?
 *   primario  := numero | variavel | diferencial | funcao '(' expr ')' | '(' expr ')'
 *   expoente  := numero | '(' numero ('/' numero)? ')' | '-' numero
 *   diferencial := 'd' variavel  (ex.: dP, quando “dP” não é variável declarada)  |  'd(' variavel ')'
 * Funções: ln, log, log10, exp (argumento adimensional, resultado adimensional), sqrt (metade da dimensão),
 * abs (mesma dimensão).
 *
 * Consistência dimensional não prova validade física.
 */
import { ADIMENSIONAL, type Dimensao, ehAdimensional, escalar, iguais, somar, subtrair, textoDimensao } from './unidades';

export interface ProblemaDimensional {
  codigo: 'expressao-invalida' | 'variavel-nao-declarada' | 'dimensao-inconsistente' | 'soma-incompativel' | 'argumento-dimensional' | 'expoente-dimensional';
  mensagem: string;
}

type Token = { t: 'num' | 'id' | 'op' | 'abre' | 'fecha' | 'igual'; v: string; pos: number };

function tokens(expr: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const c = expr[i];
    if (c === ' ' || c === '\t') {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      let s = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) s += expr[i++];
      if ((expr[i] === 'e' || expr[i] === 'E') && /[-+0-9]/.test(expr[i + 1] ?? '')) {
        s += expr[i++];
        if (expr[i] === '-' || expr[i] === '+') s += expr[i++];
        while (i < expr.length && /[0-9]/.test(expr[i])) s += expr[i++];
      }
      out.push({ t: 'num', v: s, pos: i });
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let s = '';
      while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) s += expr[i++];
      out.push({ t: 'id', v: s, pos: i });
      continue;
    }
    if ('+-*/^·'.includes(c)) {
      out.push({ t: 'op', v: c, pos: i++ });
      continue;
    }
    if (c === '(') {
      out.push({ t: 'abre', v: c, pos: i++ });
      continue;
    }
    if (c === ')') {
      out.push({ t: 'fecha', v: c, pos: i++ });
      continue;
    }
    if (c === '=') {
      out.push({ t: 'igual', v: c, pos: i++ });
      continue;
    }
    throw new Erro('expressao-invalida', `caractere inesperado “${c}” na posição ${i + 1}`);
  }
  return out;
}

class Erro extends Error {
  constructor(
    public codigo: ProblemaDimensional['codigo'],
    mensagem: string,
  ) {
    super(mensagem);
  }
}

const FUNCOES_ADIMENSIONAIS = new Set(['ln', 'log', 'log10', 'exp']);

/** Dimensão de uma expressão sem '='. Lança Erro. */
function dimensaoDe(ts: Token[], variaveis: ReadonlyMap<string, Dimensao>): Dimensao {
  let k = 0;
  const ver = () => ts[k];
  const pegar = () => ts[k++];

  function numeroLiteral(): number {
    const tk = pegar();
    if (!tk || tk.t !== 'num') throw new Erro('expressao-invalida', 'número esperado no expoente');
    const n = Number(tk.v);
    if (!Number.isFinite(n)) throw new Erro('expressao-invalida', `número inválido “${tk.v}”`);
    return n;
  }

  function expoente(): number {
    const tk = ver();
    if (tk?.t === 'op' && tk.v === '-') {
      pegar();
      return -numeroLiteral();
    }
    if (tk?.t === 'abre') {
      pegar();
      let sinal = 1;
      if (ver()?.t === 'op' && ver()!.v === '-') {
        pegar();
        sinal = -1;
      }
      let n = numeroLiteral();
      if (ver()?.t === 'op' && ver()!.v === '/') {
        pegar();
        const den = numeroLiteral();
        if (den === 0) throw new Erro('expressao-invalida', 'divisão por zero no expoente');
        n = n / den;
      }
      if (pegar()?.t !== 'fecha') throw new Erro('expressao-invalida', 'parêntese do expoente não fechado');
      return sinal * n;
    }
    if (tk?.t === 'num') return numeroLiteral();
    throw new Erro('expoente-dimensional', 'expoente não numérico: a dimensão do resultado não fica definida');
  }

  function primario(): Dimensao {
    const tk = pegar();
    if (!tk) throw new Erro('expressao-invalida', 'expressão incompleta');
    if (tk.t === 'num') return ADIMENSIONAL;
    if (tk.t === 'abre') {
      const dd = expr();
      if (pegar()?.t !== 'fecha') throw new Erro('expressao-invalida', 'parêntese não fechado');
      return dd;
    }
    if (tk.t === 'id') {
      const nome = tk.v;
      if (ver()?.t === 'abre' && !variaveis.has(nome)) {
        pegar();
        if (nome === 'd') {
          const alvo = pegar();
          if (alvo?.t !== 'id' || !variaveis.has(alvo.v)) throw new Erro('variavel-nao-declarada', `d(${alvo?.v ?? ''}): variável não declarada`);
          if (pegar()?.t !== 'fecha') throw new Erro('expressao-invalida', 'parêntese de d( ) não fechado');
          return variaveis.get(alvo.v)!;
        }
        const arg = expr();
        if (pegar()?.t !== 'fecha') throw new Erro('expressao-invalida', `parêntese de ${nome}( ) não fechado`);
        if (FUNCOES_ADIMENSIONAIS.has(nome)) {
          if (!ehAdimensional(arg)) throw new Erro('argumento-dimensional', `o argumento de ${nome}( ) tem dimensão ${textoDimensao(arg)}; deve ser adimensional`);
          return ADIMENSIONAL;
        }
        if (nome === 'sqrt') return escalar(arg, 0.5);
        if (nome === 'abs') return arg;
        throw new Erro('expressao-invalida', `função desconhecida “${nome}”`);
      }
      if (variaveis.has(nome)) return variaveis.get(nome)!;
      if (nome.length > 1 && nome.startsWith('d') && variaveis.has(nome.slice(1))) return variaveis.get(nome.slice(1))!;
      throw new Erro('variavel-nao-declarada', `“${nome}” não está em variaveis`);
    }
    throw new Erro('expressao-invalida', `símbolo inesperado “${tk.v}”`);
  }

  function potencia(): Dimensao {
    const base = primario();
    if (ver()?.t === 'op' && ver()!.v === '^') {
      pegar();
      return escalar(base, expoente());
    }
    return base;
  }

  function unario(): Dimensao {
    if (ver()?.t === 'op' && (ver()!.v === '-' || ver()!.v === '+')) pegar();
    return potencia();
  }

  function termo(): Dimensao {
    let dd = unario();
    while (ver()?.t === 'op' && '*·/'.includes(ver()!.v)) {
      const op = pegar().v;
      const b = unario();
      dd = op === '/' ? subtrair(dd, b) : somar(dd, b);
    }
    return dd;
  }

  function expr(): Dimensao {
    let dd = termo();
    while (ver()?.t === 'op' && (ver()!.v === '+' || ver()!.v === '-')) {
      pegar();
      const b = termo();
      if (!iguais(dd, b)) throw new Erro('soma-incompativel', `soma ou diferença de grandezas de dimensões ${textoDimensao(dd)} e ${textoDimensao(b)}`);
    }
    return dd;
  }

  const r = expr();
  if (k !== ts.length) throw new Erro('expressao-invalida', `sobra a partir de “${ts[k].v}”`);
  return r;
}

/**
 * Confere uma expressão: cada lado tem dimensão definida e, se houver '=', os dois lados são iguais.
 * Devolve a lista de problemas (vazia quando consistente).
 */
export function conferirExpressao(expressao: string, variaveis: ReadonlyMap<string, Dimensao>): ProblemaDimensional[] {
  try {
    const ts = tokens(expressao);
    const iguais_ = ts.map((t, i) => (t.t === 'igual' ? i : -1)).filter((i) => i >= 0);
    if (iguais_.length > 1) return [{ codigo: 'expressao-invalida', mensagem: 'mais de um “=” na mesma forma' }];
    if (iguais_.length === 0) {
      dimensaoDe(ts, variaveis);
      return [];
    }
    const esquerda = dimensaoDe(ts.slice(0, iguais_[0]), variaveis);
    const direita = dimensaoDe(ts.slice(iguais_[0] + 1), variaveis);
    if (!iguais(esquerda, direita)) {
      return [{ codigo: 'dimensao-inconsistente', mensagem: `lado esquerdo ${textoDimensao(esquerda)} ≠ lado direito ${textoDimensao(direita)}` }];
    }
    return [];
  } catch (e) {
    if (e instanceof Erro) return [{ codigo: e.codigo, mensagem: e.message }];
    throw e;
  }
}
