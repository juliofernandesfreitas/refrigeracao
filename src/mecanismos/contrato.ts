/**
 * Movimento de uma peça como tabela: um quadro por instante do ciclo (ADR-020). É a única descrição do
 * movimento: o motor nativo (e, no futuro, o 3D) só interpola e aplica, sem conta de mecanismo.
 * Não desenha nada e não calcula refrigeração.
 */
import type { Fidelidade } from '../modelo-tecnico';

/** Quadros por ciclo. */
export const AMOSTRAS = 128;

/**
 * Canais de um quadro, nesta ordem. tx, ty movem a peça inteira; ex, ey somam ao segundo ponto (cápsula),
 * aos dois últimos vértices (quadrilátero), às meias medidas (caixa) ou a (raio, varredura) do arco.
 * angulo gira em torno do pivô da forma; mistura leva da cor à segunda cor; opacidade multiplica o alfa.
 */
export const CANAIS = ['tx', 'ty', 'ex', 'ey', 'angulo', 'mistura', 'opacidade', 'reserva'] as const;
export type Canal = (typeof CANAIS)[number];
export type Quadro = Partial<Record<Exclude<Canal, 'reserva'>, number>>;

export interface Movimento {
  /** Peça do modelo técnico que se move. */
  readonly peca: string;
  /** O que o movimento afirma: cinemático obedece a uma geometria declarada; ilustrativo só mostra. */
  readonly fidelidade: Fidelidade;
  /** AMOSTRAS quadros de CANAIS.length números, em unidades do desenho e radianos. */
  readonly amostras: readonly number[];
}

/** Monta a tabela a partir do quadro em cada fase (0 a 1) do ciclo. */
export function amostrar(peca: string, fidelidade: Fidelidade, quadro: (fase: number) => Quadro): Movimento {
  const amostras: number[] = [];
  for (let i = 0; i < AMOSTRAS; i++) {
    const q = quadro(i / AMOSTRAS);
    amostras.push(q.tx ?? 0, q.ty ?? 0, q.ex ?? 0, q.ey ?? 0, q.angulo ?? 0, q.mistura ?? 0, q.opacidade ?? 1, 0);
  }
  return Object.freeze({ peca, fidelidade, amostras: Object.freeze(amostras) });
}

const VOLTA = Math.PI * 2;

/** O mesmo valor que o motor usa: interpolação linear e cíclica; o ângulo vai pelo caminho mais curto. */
export function valorEm(m: Movimento, canal: Canal, fase: number): number {
  const x = (fase - Math.floor(fase)) * AMOSTRAS;
  const i = Math.floor(x) % AMOSTRAS, k = CANAIS.indexOf(canal);
  const a = m.amostras[i * CANAIS.length + k], b = m.amostras[((i + 1) % AMOSTRAS) * CANAIS.length + k];
  let passo = b - a;
  if (canal === 'angulo') passo -= VOLTA * Math.round(passo / VOLTA);
  return a + passo * (x - Math.floor(x));
}
