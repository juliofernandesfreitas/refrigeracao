/**
 * Cor da botija de cada fluido refrigerante, pela AHRI Guideline N (edição de 2017, Tabelas 1 e 2).
 *
 * São as cores tradicionais, que o técnico conhece. Desde janeiro de 2020 a própria Guideline N recomenda
 * pintar toda botija nova da mesma cor (cinza RAL 7044, PMS 413), e ela sempre disse que a cor não substitui
 * a leitura do rótulo. Fluido que não está na tabela fica na cor única: não se inventa cor aqui.
 * O hexadecimal é a versão de tela da cor Pantone (PMS) citada na norma, então é aproximado.
 */
import type { Fluido } from './saturacao';

export interface CorBotija {
  /** Nome da cor em português. */
  nome: string;
  /** Cor Pantone da norma; null quando a norma dá só o nome (branco e preto). */
  pms: string | null;
  hex: string;
}

/** Cor única recomendada desde 2020, usada também em quem nunca teve cor própria. */
export const COR_UNICA: CorBotija = { nome: 'Cinza-claro', pms: '413', hex: '#BABBB1' };
/** Vermelho da faixa de inflamável (PMS 185). */
export const VERMELHO_INFLAMAVEL = '#E4002B';

const c = (nome: string, pms: string | null, hex: string): CorBotija => ({ nome, pms, hex });
const LARANJA = c('Laranja', '021', '#FE5000');
const AZUL_CLARO = c('Azul-claro', '2975', '#99D6EA');
const CORAL = c('Coral', '177', '#FF808B');
const MOSTARDA = c('Mostarda', '124', '#EAAA00');
const CINZA_AZULADO = c('Cinza-azulado', '428', '#C1C6C8');
const VIOLETA = c('Violeta', '266', '#753BBD');
const AZUL_MARINHO = c('Azul-marinho', '302', '#003B5C');
const CINZA_ESCURO = c('Cinza-escuro', '424', '#707372');
const BRONZE = c('Marrom-claro', '465', '#B9975B');
const LAVANDA = c('Lavanda', '251', '#DD9CDF');
const AGUA = c('Verde-água', '3268', '#00AB8E');
const PETROLEO = c('Azul-petróleo', '326', '#00B2A9');

const CORES: Record<string, CorBotija> = {
  R11: LARANJA,
  R12: c('Branco', null, '#FFFFFF'),
  R13: AZUL_CLARO,
  R13B1: CORAL,
  R14: MOSTARDA,
  R22: c('Verde-claro', '352', '#8FE2B0'),
  R23: CINZA_AZULADO,
  R32: c('Azul-esverdeado', '631', '#3EB1C8'),
  R113: VIOLETA,
  R114: AZUL_MARINHO,
  R116: CINZA_ESCURO,
  R123: CINZA_AZULADO,
  R124: c('Verde-escuro', '335', '#007B5F'),
  R125: BRONZE,
  R134a: AZUL_CLARO,
  R236fa: CINZA_ESCURO,
  R245fa: c('Vinho', '194', '#9B2743'),
  R401A: CORAL,
  R401B: MOSTARDA,
  R401C: AGUA,
  R402A: c('Areia', '461', '#E9DF97'),
  R402B: c('Verde-oliva', '385', '#787121'),
  R403B: LAVANDA,
  R404A: LARANJA,
  R407A: c('Verde-limão', '368', '#78BE20'),
  R407B: c('Creme', '156', '#EFBE7D'),
  R407C: c('Marrom', '471', '#B86125'),
  R407D: c('Chocolate', '450', '#594A25'),
  R407F: c('Verde-amarelado claro', '373', '#CDEA80'),
  R407H: c('Lilás', '2573', '#B884CB'),
  R408A: c('Roxo', '248', '#A51890'),
  R409A: BRONZE,
  R410A: c('Rosa', '507', '#D592AA'),
  R411A: VIOLETA,
  R411B: PETROLEO,
  R413A: c('Azul-profundo', '3015', '#00629B'),
  R414A: c('Bege', '4545', '#D5CB9F'),
  R414B: c('Azul', '2995', '#00A9E0'),
  R416A: c('Lima', '381', '#CEDC00'),
  R417A: c('Verde', '354', '#00B140'),
  R421A: c('Verde-azulado claro', '333', '#3CDBC0'),
  R422A: c('Amarelo-alaranjado', '128', '#F3D54E'),
  R422D: c('Verde-amarelado', '375', '#97D700'),
  R423A: c('Azul-médio', '292', '#69B3E7'),
  R424A: c('Preto', null, '#1B1B1B'),
  R426A: c('Laranja-pastel', '804', '#FFAA4D'),
  R427A: c('Verde-selva', '3405', '#00AF66'),
  R428A: c('Amarelo-trânsito', '803', '#FFE900'),
  R434A: c('Amarelo-enxofre', '388', '#E0E721'),
  R437A: c('Azul-real', '286', '#0033A0'),
  R438A: c('Azul-vivo', '2727', '#307FE2'),
  R442A: c('Azul-noite', '268', '#582C83'),
  R448A: c('Azul-genciana', '300', '#005EB8'),
  R449A: c('Azul-acinzentado', '7707', '#00617F'),
  R450A: c('Azul-safira', '2955', '#003865'),
  R452A: c('Azul-metálico', '2746', '#171C8F'),
  R453A: VIOLETA,
  R455A: c('Verde-mar', '3395', '#00C389'),
  R500: c('Amarelo', '109', '#FFD100'),
  R502: LAVANDA,
  R503: AGUA,
  R507A: PETROLEO,
  R508B: AZUL_MARINHO,
  R513A: c('Azul-céu', '7460', '#0086BF'),
  R514A: c('Lilás-rosado', '523', '#C9B1D0'),
};

/** Fluidos com cor própria na norma. */
export const IDS_COM_COR: readonly string[] = Object.keys(CORES);

/** Cor própria do fluido na norma, ou null quando ela não dá cor para ele. */
export function corDaBotija(id: string): CorBotija | null {
  return CORES[id] ?? null;
}

/** Leva faixa vermelha: classes 2L, 2 e 3 da ASHRAE 34 e os sem classe que pegam fogo. */
export function inflamavel(f: Pick<Fluido, 'classe'>): boolean {
  return /^[AB][23]/.test(f.classe) || f.classe.includes('inflamável');
}

/** Luminância relativa (WCAG) de uma cor #RRGGBB. */
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Preto ou branco, o que se lê melhor em cima da cor (um dos dois sempre passa de 4,5:1). */
export function tintaSobre(hex: string): '#000000' | '#FFFFFF' {
  return contraste(hex, '#000000') >= contraste(hex, '#FFFFFF') ? '#000000' : '#FFFFFF';
}
