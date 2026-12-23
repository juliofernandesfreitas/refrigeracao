/**
 * BCCT · etapa K+ · classes de erro das implementações de referência (K-AUD-04).
 *
 * O compilador só aceita como “recusa correta” um ErroDeDominio: a implementação reconheceu que a entrada está
 * fora do domínio declarado da fonte. Qualquer outra exceção (erro de programação, falha numérica, entrada
 * inválida, valor lançado que não é Error) é classificada à parte e faz o caso falhar.
 */

/** Entrada válida, mas fora do domínio de validade declarado pela fonte (ex.: T fora de 273,16 K a 647,096 K). */
export class ErroDeDominio extends RangeError {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeDominio';
  }
}

/** Entrada que não é um valor físico admissível em nenhum domínio (não finita, negativa onde só cabe positivo). */
export class ErroDeEntrada extends RangeError {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeEntrada';
  }
}
