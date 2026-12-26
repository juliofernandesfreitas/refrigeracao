/**
 * O que a tela em escala tem de diferente no Vulkan: a linha de líquido sobe de dentro do tanque, segue deitada com o
 * filtro secador e o visor e só depois sobe para a válvula (docs/simulador-vulkan/27 §11). O Canvas 2D continua com o
 * arranjo de escala/arranjoEscala.ts; tudo o que não está aqui vem de lá.
 */
import { ret, type Ponto, type Retangulo } from '../canvas/desenho';
import type { TextoPeca } from '../escala/textosPeca';
import type { PlanoLinha } from '../canvas/LineComponentsRenderer';
import type { AlvoToque } from '../canvas/ZoomSuave';
import {
  ALTURAS, CORPO, X_LIQUIDO, montarTracado, sondasDe as sondasDoCanvas, type SondaEscala, type Tracado,
} from '../escala/arranjoEscala';
import {
  alvosEscala, caixasDaLinha, rotulosEscala, setasDe as setasDoCanvas, type RotuloEscala,
} from '../escala/conteudoEscala';

/** Tubo pescador: onde ele desce no tanque e até que altura (mm). */
export const PESCADOR = Object.freeze({ x: 2752, fundo: 1484, topo: CORPO.tanque.y - 14 });
const Y = 1075;

/**
 * Filtro e visor numa forma só (native/shaders/linha_liquido.glsl). `escala`: quantas vezes maiores que o real; `centro`
 * é o ponto x = 128 mm do desenho das peças, no meio dos `comprimento` mm que ele cobre. `corte`: a vista de baixo.
 */
export const LINHA_LIQUIDO = Object.freeze({ escala: 1.8, centro: Object.freeze({ x: 3070, y: Y }), corte: Y + 132, comprimento: 320, meiaAltura: 31 });
/** Posições no desenho das peças (mm reais): zero na face de entrada do filtro. */
const naPeca = (mm: number) => LINHA_LIQUIDO.centro.x + (mm - 128) * LINHA_LIQUIDO.escala;
export const FILTRO: Ponto = Object.freeze({ x: naPeca(50.7), y: Y });
export const VISOR: Ponto = Object.freeze({ x: naPeca(218), y: Y });

const p = (x: number, y: number): Ponto => ({ x, y });
const montar = (hermetico: boolean) => montarTracado(hermetico, {
  linha_liquido: [p(CORPO.condensador.x + CORPO.condensador.w, ALTURAS.condensador[4]), p(PESCADOR.x, ALTURAS.condensador[4]), p(PESCADOR.x, Y), FILTRO],
  linha_liquido_apos_filtro: [FILTRO, p(X_LIQUIDO, Y), p(X_LIQUIDO, ALTURAS.evaporador[0]), p(2960, ALTURAS.evaporador[0])],
});
const HERMETICO = montar(true), SEMI = montar(false);
export const tracadoDe = (hermetico: boolean): Tracado => (hermetico ? HERMETICO : SEMI);

const naLinhaDeLiquido = (q: Ponto) => q.x === X_LIQUIDO;
export const setasDe = (hermetico: boolean): readonly Ponto[] => [
  ...setasDoCanvas(hermetico).filter((q) => !naLinhaDeLiquido(q)), p(X_LIQUIDO, 440), p(X_LIQUIDO, 900), p(PESCADOR.x, 1220),
];

export const sondasDe = (hermetico: boolean): readonly SondaEscala[] => sondasDoCanvas(hermetico).map((s) => (
  s.id === 'DT' ? { ...s, contatos: [p(naPeca(-26), Y), p(naPeca(139.7), Y)], etiqueta: p(3172, Y - 63) } : s));

/** Caixas das peças; a segunda de cada uma é o corte, para o toque enquadrar as duas vistas. */
const caixaDaPeca = (c: Ponto, meia: number, cima: number, baixo: number): readonly Retangulo[] => [Y, LINHA_LIQUIDO.corte].map((y) => (
  ret(c.x - meia, y - cima, 2 * meia, cima + baixo)));
const CAIXAS: Readonly<Record<string, readonly Retangulo[]>> = Object.freeze({
  filtro_secador: caixaDaPeca(FILTRO, 127, 53, 53), visor_liquido: caixaDaPeca(VISOR, 108, 29, 27),
});

export function alvosDe(hermetico: boolean, linha: PlanoLinha): readonly AlvoToque[] {
  const a = alvosEscala(hermetico, linha, sondasDe(hermetico));
  const linhas = caixasDaLinha(tracadoDe(hermetico), ['linha_liquido', 'linha_liquido_apos_filtro'], 24).map((caixa) => ({ id: 'linha_liquido' as const, caixa }));
  return a.filter((x) => x.id !== 'linha_liquido').flatMap((x) => (CAIXAS[x.id]?.map((caixa) => ({ id: x.id, caixa })) ?? [x])).concat(linhas);
}

/** Os alertas contornam só a peça, não o corte. */
export const alvosDosAlertas = (alvos: readonly AlvoToque[]): readonly AlvoToque[] => alvos.filter((a) => a.caixa !== CAIXAS[a.id]?.[1]);

/** Rótulos no lugar novo; os do filtro e do visor somem ao aproximar, porque o corte aparece ali. */
export const LONGE: ReadonlySet<string> = new Set(['Compressor', 'Filtro secador', 'Visor']);
const LUGAR: Readonly<Record<string, Pick<RotuloEscala, 'x' | 'y' | 'lado'>>> = Object.freeze({
  'Filtro secador': { x: FILTRO.x + 18, y: Y + 90, lado: 'center' }, Visor: { x: VISOR.x, y: Y + 66, lado: 'center' },
  Tanque: { x: 3000, y: 1290, lado: 'center' },
});
export const rotulosDe = (...x: Parameters<typeof rotulosEscala>): readonly RotuloEscala[] => (
  rotulosEscala(...x).map((r) => ({ ...r, ...LUGAR[r.texto] })));

const NO_DESENHO = `Está ${LINHA_LIQUIDO.escala.toLocaleString('pt-BR')} vez maior que os outros equipamentos, para dar para ver por dentro.`;
const ILUSTRATIVO = 'O estado do refrigerante, antes e depois do filtro, vem do cenário. Cores e movimento do fluido são ilustrativos.';
const TEXTOS: Readonly<Record<string, readonly TextoPeca[]>> = Object.freeze({
  filtro_secador: [
    { rotulo: 'Tamanho real', texto: `13,9 × 5,8 cm. Publicado pelo fabricante (referência Danfoss DML 083S). ${NO_DESENHO}` },
    { rotulo: 'O que é real nesta animação', texto: `${ILUSTRATIVO} O interior segue a construção publicada, com medidas internas propostas.` },
  ],
  visor_liquido: [
    { rotulo: 'Tamanho real', texto: `11,9 cm de comprimento, com a cabeça de 2,7 cm. Publicado pelo fabricante (referência Danfoss SGP 10s N). ${NO_DESENHO}` },
    { rotulo: 'O que é real nesta animação', texto: `${ILUSTRATIVO} A cor do indicador mostra umidade; as bolhas mostram vapor. Uma coisa não depende da outra.` },
  ],
});
/** Para a ficha da peça no Vulkan. */
export const textosDaLinhaLiquido = (alvo: string): readonly TextoPeca[] => TEXTOS[alvo] ?? [];
