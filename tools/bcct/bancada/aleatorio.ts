/**
 * BCCT · etapa R, Fase 2 · sorteio com semente, repetível em qualquer computador.
 *
 * Fonte: JCGM 101:2008, aberto em 2026-12-25 (SHA-256 6d8548af875d…), anexo C e 6.4. Páginas impressas.
 */

/** Gerador de Wichmann–Hill ampliado, na forma de 64 bits (C.3.3.2 e C.3.3.3, tabela C.2, p. 61). */
const A = [11600, 47003, 23000, 33000] as const;
const D = [2147483579, 2147483543, 2147483423, 2147483123] as const;

export interface Gerador {
  /** Retangular em [0, 1). */
  uniforme(): number;
  normal(): number;
  /** Sorteio com média 0 e desvio-padrão 1; na t de Student, com fator de escala 1, como na norma. */
  padronizada(distribuicao: string, graus: number): number;
  estado(): number[];
}

/** `semente`: inteiro de 1 a 2147483646, o mesmo que vai no campo `semente` do C6. */
export function gerador(semente: number): Gerador {
  if (!Number.isInteger(semente) || semente < 1 || semente > 2147483646) throw new RangeError(`semente inválida: ${semente}; use um inteiro de 1 a 2147483646`);
  // Uma semente vira quatro estados por uma congruência simples. Eles ficam abaixo do menor módulo, para nenhum zerar.
  let s = semente;
  const i = D.map(() => { s = (s * 48271) % 2147483647; return (s % (D[3] - 1)) + 1; });
  const uniforme = () => {
    let w = 0;
    for (let j = 0; j < 4; j++) { i[j] = (A[j] * i[j]) % D[j]; w += i[j] / D[j]; } // produto abaixo de 2⁵³: exato
    return w - Math.floor(w);
  };
  let guardada: number | null = null;
  // Box–Muller (C.4, tabela C.3, p. 62), com 1 − r no logaritmo: r pode ser 0.
  const normal = () => {
    if (guardada !== null) { const z = guardada; guardada = null; return z; }
    const raio = Math.sqrt(-2 * Math.log(1 - uniforme()));
    const angulo = 2 * Math.PI * uniforme();
    guardada = raio * Math.sin(angulo);
    return raio * Math.cos(angulo);
  };
  // C.6, tabela C.5, p. 63: aceitação e rejeição.
  const student = (graus: number): number => {
    for (;;) {
      const [r1, r2] = [uniforme(), uniforme()];
      const t = r1 < 0.5 ? 1 / (4 * r1 - 1) : 4 * r1 - 3;
      const v = r1 < 0.5 ? r2 / (t * t) : r2;
      if (v < 1 - Math.abs(t) / 2 || v < (1 + (t * t) / graus) ** (-(graus + 1) / 2)) return t;
    }
  };
  const padronizada = (distribuicao: string, graus: number) => {
    switch (distribuicao) {
      case 'normal': return normal();
      case 'retangular': return Math.sqrt(3) * (2 * uniforme() - 1);
      case 'triangular': return Math.sqrt(6) * (uniforme() + uniforme() - 1); // 6.4.5.4, p. 23
      case 'em-u': return Math.SQRT2 * Math.sin(2 * Math.PI * uniforme()); // 6.4.6.4, p. 23
      case 't-student':
        if (Number.isFinite(graus) && graus >= 1) return student(graus);
        throw new RangeError('t de Student exige graus de liberdade finitos');
      default: throw new RangeError(`distribuição desconhecida: ${distribuicao}`);
    }
  };
  return { uniforme, normal, padronizada, estado: () => [...i] };
}
