/**
 * Onde cada coisa fica na cena: no retrato, o quadrado do circuito da BCCT; na paisagem, o mesmo trajeto
 * alargado, com as peças e os textos maiores. Só o desenho muda: as posições da BCCT são lidas, nunca alteradas.
 */
import { GEOMETRIA } from '../../../core/simulador';
import { ret, type Retangulo } from '../canvas/desenho';
import { CASCOS } from '../canvas/SerpentineRenderer';
import { CAIXAS, type IdPeca } from '../canvas/LineComponentsRenderer';
import { ampliar, type Alinhamento, type Grupo } from './pintorCena';

export type Orientacao = 'retrato' | 'paisagem';

export interface Arranjo {
  readonly largura: number;
  readonly altura: number;
  readonly letra: number;
  /** x na cena de um x do desenho original (tubos e linhas finas). */
  readonly x: (x: number) => number;
  /** Ampliação das peças da linha e do compressor antigo. */
  readonly escalaPeca: number;
  /** Deslocamento extra das peças ao lado da linha da direita. */
  readonly folgaDireita: number;
  /** Altura nova do centro das peças que mudam de lugar. */
  readonly yPeca: Partial<Readonly<Record<IdPeca, number>>>;
  /** Altura nova das sondas (pelo texto da etiqueta). */
  readonly ySonda: Readonly<Record<string, number>>;
  readonly cascos: { readonly condensador: Retangulo; readonly evaporador: Retangulo };
  readonly xRotuloTrocador: { readonly condensador: number; readonly evaporador: number };
  /** Rótulo que, ampliado no lugar de origem, cairia sobre outro: posição na cena. */
  readonly rotuloPeca: Partial<Readonly<Record<IdPeca, { x: number; y: number; alinhamento: Alinhamento }>>>;
  /** Sobe (negativo) os rótulos da expansão, para não encostarem no nome do evaporador. */
  readonly dyRotuloExpansao: number;
  /** Compressor em corte: centro vertical e ampliação do desenho (o tubo fica na linha da direita). */
  readonly compressor: { readonly y: number; readonly escala: number };
}

const centroDe = (r: Retangulo) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export const RETRATO: Arranjo = Object.freeze({
  largura: 1,
  // Folga embaixo para o rótulo do bulbo, que passa do quadrado do circuito.
  altura: Math.max(1, CASCOS.evaporador.y + CASCOS.evaporador.h + 0.03),
  letra: 1,
  x: (x: number) => x,
  escalaPeca: 1,
  folgaDireita: 0,
  yPeca: Object.freeze({}),
  ySonda: Object.freeze({}),
  cascos: CASCOS,
  xRotuloTrocador: Object.freeze({
    condensador: centroDe(CASCOS.condensador).x, evaporador: centroDe(CASCOS.evaporador).x,
  }),
  compressor: Object.freeze({ y: 0.5, escala: 0.45 }),
  rotuloPeca: Object.freeze({}),
  dyRotuloExpansao: 0,
});

/** Pontos (x original, x na paisagem): as curvas dos trocadores e as colunas andam sem se deformar. */
const MAPA = [
  [0, 0.08], [0.17, 0.25], [0.25, 0.44], [0.28, 0.47], [0.70, 1.03], [0.73, 1.06], [0.765, 1.09],
  [0.775, 1.195], [1, 1.42],
] as const;

function xPaisagem(x: number): number {
  for (let i = 1; i < MAPA.length; i++) {
    if (x > MAPA[i][0]) continue;
    const [x0, y0] = MAPA[i - 1], [x1, y1] = MAPA[i];
    return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
  }
  return x + 0.42;
}

export const PAISAGEM: Arranjo = Object.freeze({
  largura: 1.48,
  altura: 1.05,
  letra: 1.25,
  x: xPaisagem,
  escalaPeca: 1.35,
  folgaDireita: 0.02,
  yPeca: Object.freeze({ tanque_liquido: 0.31, pressostato_alta: 0.292, pressostato_baixa: 0.708 }),
  ySonda: Object.freeze({ Alta: 0.265, Baixa: 0.735, SH: 0.78 }),
  cascos: Object.freeze({ condensador: ret(0.41, 0.012, 0.68, 0.25), evaporador: ret(0.41, 0.757, 0.68, 0.188) }),
  xRotuloTrocador: Object.freeze({ condensador: 0.727, evaporador: 0.722 }),
  compressor: Object.freeze({ y: 0.505, escala: 1 }),
  // Do outro lado da linha, abaixo das etiquetas das sondas (à esquerda está o pressostato de baixa).
  rotuloPeca: Object.freeze({
    acumulador: Object.freeze({ x: xPaisagem(GEOMETRIA.xDireita) + 0.052, y: 0.838, alinhamento: 'left' as const }),
  }),
  dyRotuloExpansao: -0.018,
});

export const arranjoDe = (orientacao: Orientacao): Arranjo => (orientacao === 'paisagem' ? PAISAGEM : RETRATO);

/** Centro de cada peça no desenho original. */
const CENTROS: Readonly<Record<IdPeca, { x: number; y: number }>> = Object.freeze({
  tanque_liquido: centroDe(CAIXAS.tanque),
  filtro_secador: centroDe(CAIXAS.filtro),
  visor_liquido: centroDe(CAIXAS.visor),
  solenoide: { x: GEOMETRIA.xEsquerda, y: GEOMETRIA.ySolenoide },
  expansao: { x: GEOMETRIA.xEsquerda, y: GEOMETRIA.yExpansao },
  separador_oleo: centroDe(CAIXAS.separador),
  pressostato_alta: centroDe(CAIXAS.pressostatoAlta),
  pressostato_baixa: centroDe(CAIXAS.pressostatoBaixa),
  acumulador: centroDe(CAIXAS.acumulador),
});

const AO_LADO_DA_DIREITA: readonly IdPeca[] = ['pressostato_alta', 'pressostato_baixa'];

/** Grupo de uma peça: ampliada em torno do próprio centro, no lugar novo dele. */
export function grupoDaPeca(a: Arranjo, id: IdPeca): Grupo {
  const de = CENTROS[id];
  const x = a.x(de.x) + (AO_LADO_DA_DIREITA.includes(id) ? a.folgaDireita : 0);
  return ampliar(de, { x, y: a.yPeca[id] ?? de.y }, a.escalaPeca);
}

/** Grupo das linhas finas: só andam para o lado (e para cima ou para baixo, se pedirem). */
export function grupoDasLinhas(a: Arranjo, dy = 0): Grupo {
  return { ponto: (x, y) => [a.x(x), y + dy], escala: 1 };
}

export const deslocamentoDaPeca = (a: Arranjo, id: IdPeca): number => (a.yPeca[id] ?? CENTROS[id].y) - CENTROS[id].y;
