/**
 * O que a tela em escala tem de diferente no Vulkan: a linha de líquido sobe de dentro do tanque, segue deitada com o
 * filtro secador e o visor e só depois sobe para a válvula (docs/simulador-vulkan/27 §11). A válvula de expansão recebe o
 * líquido por baixo e o bulbo fica no trecho deitado da sucção (29 §8). O acumulador entra na sucção e o
 * separador de óleo na descarga, conforme o menu "Peças" (30 §5). O Canvas 2D continua com o arranjo de escala/arranjoEscala.ts; tudo o que não está aqui vem de lá.
 */
import { ret, type Ponto, type Retangulo } from '../canvas/desenho';
import type { TextoPeca } from '../escala/textosPeca';
import type { PlanoLinha } from '../canvas/LineComponentsRenderer';
import type { AlvoToque } from '../canvas/ZoomSuave';
import type { CircuitDiagramState, DiagnosticScenario } from '../../../core/simulador';
import { aberturaVET } from '../canvas/RefrigerationCanvas';
import {
  EIXO_COMPRESSOR, criarArranjo, type ArranjoEscala, type SondaEscala, type Tracado, type Trecho,
} from '../escala/arranjoEscala';
import {
  LARGURA_TUBO, alertasEscala, alvosEscala, caixasDaLinha, rotulosEscala, setasDe as setasDoCanvas, type AlertaEscala, type RotuloEscala,
} from '../escala/conteudoEscala';
import { PECAS_PADRAO, idDasPecas, type PecasOpcionais } from './pecasOpcionais';
import { arranjoEmPe } from './arranjoEmPe';
import { PECA_ACB } from './pressostatos';

const p = (x: number, y: number): Ponto => ({ x, y });
/** Rótulos no lugar novo; os do filtro e do visor somem ao aproximar, porque o corte aparece ali. */
export const LONGE: ReadonlySet<string> = new Set(['Compressor', 'Filtro secador', 'Visor', 'VET', 'Bulbo', 'Tanque de líquido', 'Separador', 'Acumulador', 'Solenoide', 'KP5', 'ACB']);
/**
 * O que a válvula mostra em cada cenário, sem unidade. `abertura` e `oscila`: as mesmas do Canvas 2D (aberturaVET).
 * `calor` do bulbo: o que equilibra carga = equalização + mola nessa abertura (0,125 + 0,2·h) / 0,45, como na prévia (29 §6).
 * No retorno de líquido a válvula alimenta demais com o bulbo frio: não há equilíbrio, e as setas de força não aparecem.
 */
export function estadoDaValvula(cenario: DiagnosticScenario) {
  const perfil = cenario.perfil, regula = perfil.tituloSuccao >= 1;
  const abertura = aberturaVET({ ...cenario, perfil: { ...perfil, oscilacao: null } }, 0);
  return Object.freeze({
    abertura, oscila: aberturaVET(cenario, 0) - abertura, regula, calor: regula ? (0.125 + 0.2 * abertura) / 0.45 : 0.12, titulo: perfil.tituloEntradaEvaporador,
  });
}

/**
 * Tamanhos da evaporadora e do condensador no desenho, em fração do real, e o desenho "fora": evaporadora e condensador
 * pela metade, as outras peças também menores na tela e tudo mais espaçado (escolha do proprietário, 2026-12-27). Só no Vulkan.
 */
export const TAMANHOS = Object.freeze([1, 0.8, 0.6, 0.5, 'fora'] as const);
export type TamanhoTrocadores = (typeof TAMANHOS)[number];
/** O que se desenha: um dos tamanhos ou o "Fora de escala" rearranjado para a tela em pé (arranjoEmPe.ts). */
export type Desenho = TamanhoTrocadores | 'fora_em_pe';

type DoRotulo = [estado: CircuitDiagramState, hermetico: boolean, linha: PlanoLinha];

export type IdVaso = 'separador_oleo' | 'acumulador' | 'tanque_liquido';
/** Com o condensador reduzido, o tubo passa por cima do separador e desce entre os dois. */
const FOLGA_SEPARADOR = 75;
/** "Fora de escala": onde fica cada peça (mm) e quantas vezes o separador e o acumulador são maiores que o real. */
const LUGARES_FORA = Object.freeze({ dx: -50, dy: 0, eixo: EIXO_COMPRESSOR + 90, evaporador: 620, condensador: 1830 });
const SEPARADOR_FORA = 210, ESCALA_VASOS = 1.25, ESCALA_VASOS_FORA = 1.1, ESCALA_TANQUE_FORA = 0.8;

/**
 * "Fora de escala": grossura dos tubos igual à das conexões das peças, para não haver redução na emenda. Metade do cobre =
 * grossura × 0,54 = raio da conexão × escala da peça: acumulador e separador 11,2 × 1,1; saída da válvula 6,35 × 1,8; solenoide 5,4 × 1,8.
 */
const TUBO_FORA: Readonly<Record<Trecho, number>> = Object.freeze({
  descarga: 22.8, condensador: 18, linha_liquido: 18, linha_liquido_apos_filtro: 18, linha_bifasica: 21.2, evaporador: 18, succao: 22.8,
});

/** O que os alvos do toque e os alertas precisam saber do lugar de cada peça. */
type LugaresDosAlvos = ArranjoEscala & {
  readonly LINHA_LIQUIDO: { readonly centro: Ponto; readonly corte: number };
  readonly FILTRO: Ponto;
  readonly VISOR: Ponto;
  readonly VALVULA: { readonly escala: number; readonly eixo: Ponto };
  readonly BULBO: { readonly escala: number; readonly zero: Ponto; readonly eixoTubo: number };
  readonly SOLENOIDE: { readonly escala: number; readonly eixo: Ponto };
  readonly caixaDoVaso: (id: IdVaso) => Retangulo;
  readonly pressostatoDe: (id: 'pressostato_alta' | 'pressostato_baixa', hermetico: boolean) => { readonly caixa: Retangulo };
  readonly pressostatosDe: (hermetico: boolean) => { readonly kp5: { readonly caixa: Retangulo } };
  readonly tracadoDe: (hermetico: boolean) => Tracado;
};

/** Onde se toca e o que os alertas contornam: a mesma regra na tela deitada e em pé. */
export function alvosDoArranjo(a: LugaresDosAlvos, pecas: PecasOpcionais, fora: boolean) {
  const { LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, SOLENOIDE, caixaDoVaso, pressostatoDe, pressostatosDe, tracadoDe, sondasDe } = a;
  const doBulbo = (x: number, y: number) => p(BULBO.zero.x + x * BULBO.escala, BULBO.zero.y - (y - BULBO.eixoTubo) * BULBO.escala);
  /** Caixas das peças; a segunda de cada uma é o corte, para o toque enquadrar as duas vistas. */
  const caixaDaPeca = (c: Ponto, meia: number, cima: number, baixo: number): readonly Retangulo[] => [LINHA_LIQUIDO.centro.y, LINHA_LIQUIDO.corte].map((y) => (
    ret(c.x - meia, y - cima, 2 * meia, cima + baixo)));
  const CAIXAS: Readonly<Record<string, readonly Retangulo[]>> = Object.freeze({
    // Corpo, elemento e porca da válvula; do bulbo, só ele e as cintas
    expansao: [ret(VALVULA.eixo.x - 56 * VALVULA.escala, VALVULA.eixo.y - 50 * VALVULA.escala, 94 * VALVULA.escala, 112 * VALVULA.escala)],
    bulbo: [ret(doBulbo(-20, 104).x, doBulbo(-20, 104).y, 56 * BULBO.escala, 40 * BULBO.escala)],
    solenoide: [ret(SOLENOIDE.eixo.x - 79 * SOLENOIDE.escala, SOLENOIDE.eixo.y - 73 * SOLENOIDE.escala, 94 * SOLENOIDE.escala, 129 * SOLENOIDE.escala)],
    filtro_secador: caixaDaPeca(FILTRO, 127, 53, 53), visor_liquido: caixaDaPeca(VISOR, 108, 29, 27),
  });

  /** As caixas dos trechos retos, sem a parte do tubo que passa por dentro do separador ou do acumulador. */
  function caixasPorFora(hermetico: boolean, trecho: 'descarga' | 'succao', folga: number): readonly Retangulo[] {
    const caixas = caixasDaLinha(tracadoDe(hermetico), [trecho], folga);
    if (!(trecho === 'descarga' ? pecas.separadorOleo : pecas.acumuladorSuccao)) return caixas;
    const v = caixaDoVaso(trecho === 'descarga' ? 'separador_oleo' : 'acumulador'), dentro = (x: number, y: number) => x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h;
    return caixas.flatMap((c) => {
      const x0 = c.x + folga, x1 = c.x + c.w - folga, y0 = c.y + folga, y1 = c.y + c.h - folga;
      if (dentro(x0, y0) && dentro(x1, y1)) return [];
      if (dentro(x1, y1)) return [x1 - x0 > y1 - y0 ? ret(c.x, c.y, v.x - c.x, c.h) : ret(c.x, c.y, c.w, v.y - c.y)];
      return [c];
    });
  }

  function alvosDe(hermetico: boolean, linha: PlanoLinha): readonly AlvoToque[] {
    const todos = alvosEscala(hermetico, linha, sondasDe(hermetico), a), tubos = ['linha_liquido', 'linha_succao', 'linha_descarga'];
    const em = (id: AlvoToque['id'], caixas: readonly Retangulo[]) => caixas.map((caixa) => ({ id, caixa }));
    return todos.filter((x) => !tubos.includes(x.id)).flatMap((x) => {
      if (fora && x.id === 'pressostato_alta') return em(x.id, [pressostatosDe(hermetico).kp5.caixa]);
      if (x.id === 'pressostato_alta' || x.id === 'pressostato_baixa') return em(x.id, [pressostatoDe(x.id, hermetico).caixa]);
      return em(x.id, x.id === 'tanque_liquido' ? [caixaDoVaso(x.id)] : CAIXAS[x.id] ?? [x.caixa]);
    }).concat(
      pecas.separadorOleo ? em('separador_oleo', [caixaDoVaso('separador_oleo')]) : [], pecas.acumuladorSuccao ? em('acumulador', [caixaDoVaso('acumulador')]) : [],
      em('linha_descarga', caixasPorFora(hermetico, 'descarga', 26)), em('linha_succao', caixasPorFora(hermetico, 'succao', 26)),
      em('linha_liquido', caixasDaLinha(tracadoDe(hermetico), ['linha_liquido', 'linha_liquido_apos_filtro'], 24)));
  }

  /** Os alertas contornam só a peça, não o corte. */
  const alvosDosAlertas = (alvos: readonly AlvoToque[]): readonly AlvoToque[] => alvos.filter((a) => a.caixa !== CAIXAS[a.id]?.[1]);

  /** Os alertas do Canvas 2D, com o contorno da sucção e da descarga no caminho daqui. */
  const alertasDe = (e: CircuitDiagramState, hermetico: boolean, alvos: readonly AlvoToque[]): readonly AlertaEscala[] => e.destaques.flatMap((d) => (
    alertasEscala({ ...e, destaques: [d] }, hermetico, alvosDosAlertas(alvos), a).map((q) => (
      d.componente === 'linha_succao' ? { ...q, caixas: caixasPorFora(hermetico, 'succao', 36) }
        : d.componente === 'linha_descarga' ? { ...q, caixas: caixasPorFora(hermetico, 'descarga', 34) } : q))));
  return { alvosDe, alvosDosAlertas, alertasDe };
}

function criarArranjoVulkan(tamanho: TamanhoTrocadores, pecas: PecasOpcionais) {
  const fora = tamanho === 'fora', k = fora ? 0.5 : tamanho, aoLado = fora ? SEPARADOR_FORA : 0, escalaVasos = fora ? ESCALA_VASOS_FORA : ESCALA_VASOS;
  const desce = k < 1 && pecas.separadorOleo;
  const arranjo = criarArranjo(k, desce ? FOLGA_SEPARADOR : 0, fora ? LUGARES_FORA : undefined), { dx, dy, EIXO, ALTURAS, CHAO, CONEXAO, CORPO, X_LIQUIDO, Y_EQUALIZADOR, montarTracado } = arranjo;

  /** Os tubos das serpentinas encolhem com os trocadores; os das linhas, não. */
  const larguraTubo = (t: Trecho) => (fora ? TUBO_FORA[t] : LARGURA_TUBO[t] * (t === 'evaporador' || t === 'condensador' ? k : 1));
  /**
   * Tanque de líquido vertical (referência Rotamil TLU140V05), entre a saída do condensador e o filtro. Só no Vulkan; o
   * Canvas 2D fica com o deitado. `entra` e `sai`: alturas da entrada lateral e da saída da válvula, no desenho da peça.
   */
  const ESCALA_TANQUE = fora ? ESCALA_TANQUE_FORA : 1;
  const TANQUE = Object.freeze({ x: 2715 - dx, base: CHAO, escala: ESCALA_TANQUE, corpo: [-113, 113, 0, 562] as const, entra: 100, sai: 535.3 });
  /** Tubo pescador: onde ele desce no tanque e até que altura (mm). */
  const PESCADOR = Object.freeze({ x: TANQUE.x, fundo: CHAO - 16 * ESCALA_TANQUE, topo: CHAO - 484 * ESCALA_TANQUE });
  /** A linha de líquido sai deitada da válvula de serviço do tanque e segue reta pelo filtro e pelo visor. */
  const Y = CHAO - TANQUE.sai * ESCALA_TANQUE;

  /**
   * Filtro e visor numa forma só (native/shaders/linha_liquido.glsl). `escala`: quantas vezes maiores que o real; `centro`
   * é o ponto x = 128 mm do desenho das peças, no meio dos `comprimento` mm que ele cobre. `corte`: a vista de baixo.
   */
  const LINHA_LIQUIDO = Object.freeze({ escala: 1.8, centro: Object.freeze({ x: 3080 - dx, y: Y }), corte: Y + 132, comprimento: 320, meiaAltura: 31 });
  /** Posições no desenho das peças (mm reais): zero na face de entrada do filtro. */
  const naPeca = (mm: number) => LINHA_LIQUIDO.centro.x + (mm - 128) * LINHA_LIQUIDO.escala;
  const FILTRO: Ponto = Object.freeze({ x: naPeca(50.7), y: Y });
  const VISOR: Ponto = Object.freeze({ x: naPeca(218), y: Y });

  /** Coluna da sucção: mais à esquerda que no Canvas, para o bulbo caber no trecho deitado, logo na saída do evaporador. */
  const X_SUCCAO = 140, X_SUCCAO_CANVAS = 200;
  /**
   * Válvula de expansão, `escala` vezes maior que o real. `eixo`: cruzamento da haste com a saída; `centro` e `meia`: o que a
   * forma cobre, em mm da peça a partir do eixo (x no sentido da saída, que no desenho aponta para a esquerda; y para cima).
   */
  const VALVULA = Object.freeze({
    escala: 1.8, eixo: p(2960 - dx, ALTURAS.evaporador[0]), centro: p(14, -12), meia: p(52, 62), baixo: Math.min(ALTURAS.evaporador[0] + 205, Y - 305),  // a solenoide precisa caber na subida
  });
  /** Bulbo e cintas por cima da sucção. `centro` no desenho das peças: o eixo do tubo fica em y = 78. */
  const BULBO = Object.freeze({ escala: 1.8, zero: p(232, ALTURAS.evaporador[4]), eixoTubo: 78, centro: p(16.5, 78), meia: p(37.5, 46) });
  const doBulbo = (x: number, y: number) => p(BULBO.zero.x + x * BULBO.escala, BULBO.zero.y - (y - BULBO.eixoTubo) * BULBO.escala);

  /** Solenoide na subida da linha de líquido, com a bobina para a esquerda. `centro` e `meia`: o que a forma cobre, em mm da peça (x no sentido do líquido, z no eixo da bobina). */
  const Y_SOLENOIDE = Math.min(Math.max(arranjo.Y_SOLENOIDE, VALVULA.baixo + 155), Y - 145);  // com os trocadores reduzidos, a subida é curta
  const SOLENOIDE = Object.freeze({ escala: 1.8, eixo: p(X_LIQUIDO, Y_SOLENOIDE), centro: p(0, 32), meia: p(68, 50) });

  /** Capilar (até o capilar enrolado) e equalização externa (da sucção, depois do bulbo, até atrás do corpo da válvula). */
  function tubosFinosDe(linha: PlanoLinha): readonly { readonly largura: number; readonly cor: string; readonly pontos: readonly Ponto[] }[] {
    const { x, y } = VALVULA.eixo, k = VALVULA.escala, sai = doBulbo(50.2, 67.5);
    const capilar = { largura: 3.2, cor: '#C3CBD6', pontos: [sai, p(sai.x, 815 - dy), p(2790 - dx, 815 - dy), p(2790 - dx, y - 36 * k), p(x - 20 * k, y - 36 * k)] };
    if (linha.expansao.equalizacao !== 'EXTERNAL') return [capilar];
    return [capilar, { largura: 11, cor: '#B87348', pontos: [p(X_SUCCAO, Y_EQUALIZADOR), p(2815 - dx, Y_EQUALIZADOR), p(2815 - dx, y + 19 * k), p(x, y + 19 * k)] }];
  }

  /**
   * Separador (referência OUB 4), acumulador (referência ACM) e tanque de líquido em corte. `x`: eixo; `base`: zero da altura da peça; `escala`: vezes o tamanho real; `corpo`: x0, x1, z0, z1 da peça, para o toque.
   */
  const VASOS = Object.freeze({
    separador_oleo: Object.freeze({ x: 1233 + aoLado, base: 1420 - dy, escala: escalaVasos, corpo: [-92, 82, 0, 263] as const }),
    acumulador: Object.freeze({ x: 140 + 40 * escalaVasos, base: 1500 - dy, escala: escalaVasos, corpo: [-64, 64, -20, 320] as const }),
    tanque_liquido: TANQUE,
  });
  /** Do desenho da peça (mm reais, z para cima) para o mundo. */
  const noVaso = (id: IdVaso, x: number, z: number): Ponto => p(VASOS[id].x + x * VASOS[id].escala, VASOS[id].base - z * VASOS[id].escala);
  const caixaDoVaso = (id: IdVaso): Retangulo => {
    const [x0, x1, z0, z1] = VASOS[id].corpo, a = noVaso(id, x0, z1), b = noVaso(id, x1, z0);
    return ret(a.x, a.y, b.x - a.x, b.y - a.y);
  };
  const ENTRA_SEP = noVaso('separador_oleo', 0, 76).y, SAI_SEP = noVaso('separador_oleo', 0, 202).y;
  /** Colunas da descarga ao lado do separador e da sucção que sai do acumulador; o semi-hermético pede outro caminho. */
  const X_SEP = fora ? { entra: [1296, 1284], sai: [1296, 1328] } as const : { entra: [1106, 1074], sai: [1106, 1118] } as const;
  const Y_SOBE = 985 - dy, X_ACU = fora ? [654, 330] as const : [600, 318] as const;
  /** Altura do tubo depois do separador. */
  const Y_SEP = desce ? 1036 - dy : ALTURAS.condensador[0];

  /** A descarga passando pelo separador: entra embaixo, atravessa a peça e sai em cima. */
  function descargaComSeparador(h: boolean): readonly Ponto[] {
    const i = h ? 0 : 1, xe = X_SEP.entra[i], xs = X_SEP.sai[i], x = VASOS.separador_oleo.x, y = ALTURAS.condensador[0], xd = CORPO.condensador.x - 37;
    const antes = h ? [p(CONEXAO.descarga.x, CONEXAO.descarga.y), p(xe, CONEXAO.descarga.y)] : [p(EIXO, CORPO.semi.y), p(EIXO, 1012 - dy), p(xe, 1012 - dy)];
    return [...antes, p(xe, ENTRA_SEP), p(x, ENTRA_SEP), p(x, SAI_SEP), p(xs, SAI_SEP), p(xs, Y_SEP), ...(desce ? [p(xd, Y_SEP), p(xd, y)] : []), p(CORPO.condensador.x, y)];
  }
  /** A sucção passando pelo acumulador: desce de um lado, sai pelo outro e segue por cima. */
  function succaoComAcumulador(h: boolean): readonly Ponto[] {
    const fundo = 1470 - dy, sai = noVaso('acumulador', 40, 0).x, x = X_ACU[h ? 0 : 1];
    return [p(CORPO.evaporador.x, ALTURAS.evaporador[4]), p(X_SUCCAO, ALTURAS.evaporador[4]), p(X_SUCCAO, fundo), p(sai, fundo), p(sai, Y_SOBE), p(x, Y_SOBE), ...(h
      ? [p(x, CONEXAO.succao.y), p(CONEXAO.succao.x, CONEXAO.succao.y)]
      : [p(x, CHAO - 38), p(EIXO, CHAO - 38), p(EIXO, CORPO.semi.y + CORPO.semi.h)])];
  }

  /** Do condensador ao tanque: reto no tamanho real; com o condensador reduzido, a saída fica mais baixa e o tubo sobe até a entrada. */
  const SAI_COND = p(CORPO.condensador.x + CORPO.condensador.w, ALTURAS.condensador[4]), ENTRA_TANQUE = CHAO - TANQUE.entra * ESCALA_TANQUE, X_DEGRAU = SAI_COND.x + 24;
  const ateOTanque = Math.abs(SAI_COND.y - ENTRA_TANQUE) < 1 ? [SAI_COND, p(TANQUE.x, SAI_COND.y)]
    : [SAI_COND, p(X_DEGRAU, SAI_COND.y), p(X_DEGRAU, ENTRA_TANQUE), p(TANQUE.x, ENTRA_TANQUE)];

  const montar = (hermetico: boolean) => montarTracado(hermetico, {
    ...(pecas.separadorOleo ? { descarga: descargaComSeparador(hermetico) } : {}),
    linha_liquido: [...ateOTanque, p(TANQUE.x, Y), FILTRO],
    linha_liquido_apos_filtro: [FILTRO, p(X_LIQUIDO, Y), p(X_LIQUIDO, VALVULA.baixo), p(VALVULA.eixo.x, VALVULA.baixo), VALVULA.eixo],
    linha_bifasica: [VALVULA.eixo, p(CORPO.evaporador.x + CORPO.evaporador.w, VALVULA.eixo.y)],
    succao: pecas.acumuladorSuccao ? succaoComAcumulador(hermetico) : [p(CORPO.evaporador.x, ALTURAS.evaporador[4]), p(X_SUCCAO, ALTURAS.evaporador[4]), ...(hermetico
      ? [p(X_SUCCAO, CONEXAO.succao.y), p(CONEXAO.succao.x, CONEXAO.succao.y)]
      : [p(X_SUCCAO, CHAO - 38), p(EIXO, CHAO - 38), p(EIXO, CORPO.semi.y + CORPO.semi.h)])],
  });
  const HERMETICO = montar(true), SEMI = montar(false);
  const tracadoDe = (hermetico: boolean): Tracado => (hermetico ? HERMETICO : SEMI);

  const naLinhaDeLiquido = (q: Ponto) => q.x === X_LIQUIDO;
  /** Onde o Canvas põe a seta da sucção: à esquerda do compressor. */
  const naSuccao = (q: Ponto) => q.x < CORPO.semi.x;
  const setasDe = (hermetico: boolean): readonly Ponto[] => [
    ...setasDoCanvas(hermetico, arranjo).filter((q) => !naLinhaDeLiquido(q) && !(naSuccao(q) ? pecas.acumuladorSuccao : pecas.separadorOleo))
      .map((q) => (q.x === X_SUCCAO_CANVAS ? p(X_SUCCAO, q.y) : q)),
    ...(pecas.acumuladorSuccao ? [p(X_SUCCAO, 1010 - dy), ...(hermetico ? [p(450, Y_SOBE), p(X_ACU[0], 1210 - dy)] : [p(X_ACU[1], 1200 - dy), p(640, CHAO - 38)])] : []),
    ...(pecas.separadorOleo ? [p(1290 + aoLado, Y_SEP), hermetico ? p(X_SEP.entra[0], 1390 - dy) : p(X_SEP.entra[1], 1190 - dy)] : []),
    p(3200 - dx, VALVULA.baixo), ...(Y - Y_SOLENOIDE > 215 ? [p(X_LIQUIDO, (Y_SOLENOIDE + 122 + Y) / 2)] : []),
  ];

  const sondasDe = (hermetico: boolean): readonly SondaEscala[] => arranjo.sondasDe(hermetico).map((s) => {
    const em = (contato: Ponto, etiqueta: Ponto) => ({ ...s, contatos: [contato], etiqueta });
    if (s.id === 'SC') return em(p(X_DEGRAU, (SAI_COND.y + ENTRA_TANQUE) / 2), p(X_DEGRAU, ENTRA_TANQUE - 110));
    if (s.id === 'DT') return { ...s, contatos: [p(naPeca(-26), Y), p(naPeca(139.7), Y)], etiqueta: p(3172 - dx, Y - 63) };
    if (s.id === 'SH' && pecas.acumuladorSuccao) return em(p(X_SUCCAO, 930 - dy), p(62, 930 - dy));
    if (s.id === 'PB' && pecas.acumuladorSuccao) return hermetico ? em(p(X_ACU[0], 1120 - dy), p(470, 1120 - dy)) : em(p(X_ACU[1], 1345 - dy), p(470, 1345 - dy));
    if (s.id === 'PA' && pecas.separadorOleo) return hermetico ? em(p(X_SEP.sai[0], (desce ? 1095 : 1010) - dy), fora ? p(X_SEP.sai[0], 930 - dy) : p(976, 1010 - dy)) : em(p((desce ? 1125 : 1160) + aoLado, Y_SEP), p(1100 + aoLado, 890 - dy));
    return { ...s, contatos: s.contatos.map((q) => (q.x === X_SUCCAO_CANVAS ? p(X_SUCCAO, q.y) : q)) };
  });

  /** Caixa e tomada de cada pressostato: saem do caminho das duas peças. */
  function pressostatoDe(id: 'pressostato_alta' | 'pressostato_baixa', hermetico: boolean): { readonly caixa: Retangulo; readonly tomada: readonly Ponto[] } {
    if (id === 'pressostato_alta' && pecas.separadorOleo) {
      const x = (desce ? 1350 : 1235) + (fora ? SEPARADOR_FORA + 40 : 0);
      return { caixa: ret(x - 28, 861 - dy, 56, 68), tomada: [p(x, 929 - dy), p(x, Y_SEP)] };
    }
    if (id === 'pressostato_baixa' && pecas.acumuladorSuccao) {
      return hermetico ? { caixa: ret(302, 1048 - dy, 56, 68), tomada: [p(330, 1048 - dy), p(330, Y_SOBE)] }
        : { caixa: ret(420, 1046 - dy, 56, 68), tomada: [p(420, 1080 - dy), p(X_ACU[1], 1080 - dy)] };
    }
    return { caixa: arranjo.PECAS[id], tomada: arranjo.tomadaDoPressostato(id, hermetico) };
  }

  /**
   * Pressostatos de alta do desenho "Fora de escala" (34): o KP5 no lugar da caixa "A" e o ACB na descarga, perto do
   * compressor. `centro`, `meia` e `corpo` em mm da peça (z para cima); `tubo`: altura do tubo onde cada um está ligado.
   */
  function pressostatosDe(hermetico: boolean) {
    const descarga = tracadoDe(hermetico).pontos.filter((q) => q.trecho === 'descarga');
    const alturaDoTubo = (x: number, vale: (y: number) => boolean) => descarga.filter((q) => vale(q.y)).reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).y;
    const por = (id: string, escala: number, x: number, y: number, eixo: number, base: number, centro: Ponto, meia: Ponto, corpo: readonly [number, number, number, number]) => {
      const zero = p(x - eixo * escala, y - 17 + base * escala);
      const [x0, x1, z0, z1] = corpo;
      return Object.freeze({
        id, escala, tubo: p(x, y), centro, meia, lugar: p(zero.x + centro.x * escala, zero.y - centro.y * escala),
        caixa: ret(zero.x + x0 * escala, zero.y - z1 * escala, (x1 - x0) * escala, (z1 - z0) * escala),
      });
    };
    const xKp5 = 1560, xAcb = hermetico ? 1225 : 1170;
    return Object.freeze({
      kp5: por('pressostato_alta', 1.6, xKp5, alturaDoTubo(xKp5, () => true), 24.5, -28.6, p(42, 20), p(46, 54), [0, 84, -28.6, 70.5]),
      acb: por(PECA_ACB, 1.6, xAcb, alturaDoTubo(xAcb, (y) => (hermetico ? y === CONEXAO.descarga.y : y < CORPO.semi.y)), 0, 0, p(0, 31.5), p(16, 34.5), [-12, 12, 0, 66]),
    });
  }

  const { alvosDe, alvosDosAlertas, alertasDe } = alvosDoArranjo({
    ...arranjo, LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, SOLENOIDE, caixaDoVaso, pressostatoDe, pressostatosDe, tracadoDe, sondasDe,
  }, pecas, fora);

  const LUGAR: Readonly<Record<string, Pick<RotuloEscala, 'x' | 'y' | 'lado'> & Partial<Pick<RotuloEscala, 'k'>>>> = Object.freeze({
    'Filtro secador': { x: FILTRO.x + 32, y: Y + 90, lado: 'center', k: 0.86 }, Visor: { x: VISOR.x, y: Y + 66, lado: 'center' },
    ...(fora ? { Evaporadora: { x: CORPO.evaporador.x + CORPO.evaporador.w / 2, y: CORPO.evaporador.y + CORPO.evaporador.h + 52, lado: 'center' } } : {}),
    Solenoide: { x: X_LIQUIDO - 162, y: Y_SOLENOIDE, lado: 'right' },
    Tanque: { x: 3115 - dx, y: 1330 - dy, lado: 'center' }, VET: { x: 3090 - dx, y: 190, lado: 'left' }, Bulbo: { x: 236, y: ALTURAS.evaporador[4] - 82, lado: 'center' },
  });
  function rotulosDe(...x: DoRotulo): readonly RotuloEscala[] {
    const hermetico = x[1], cartucho = x[2].expansao.cartucho;
    const r = rotulosEscala(...x, arranjo).map((q): RotuloEscala => ({
      ...q, ...LUGAR[q.texto], ...(q.texto === 'VET' && cartucho ? { medida: `orifício ${cartucho}` } : {}),
      ...(q.texto === 'medida a confirmar' && pecas.acumuladorSuccao ? { k: 0.68 } : {}),
      ...(q.texto === 'Tanque' ? { texto: 'Tanque de líquido', medida: '47 cm', k: 0.9 } : {}),
      ...(q.texto === 'Compressor' && hermetico && fora ? { x: EIXO, y: 1072 - dy, k: 0.96 } : {}),
      ...(q.texto === 'Compressor' && hermetico && !fora && pecas.separadorOleo ? { x: 838, y: 1092 - dy, k: 0.96 } : {}),
    })).filter((q) => q.texto !== 'Pressostatos' || !pecas.acumuladorSuccao);  // o tubo passa onde ficava o nome; as letras A e B continuam
    if (fora && x[2].pecas.some((q) => q.id === 'pressostato_alta')) {
      const { kp5, acb } = pressostatosDe(hermetico);
      r.push({ texto: 'KP5', x: kp5.caixa.x + kp5.caixa.w + 16, y: kp5.caixa.y + 62, lado: 'left', k: 0.78 },
        hermetico ? { texto: 'ACB', x: acb.tubo.x, y: acb.caixa.y - 26, lado: 'center', k: 0.78 } : { texto: 'ACB', x: acb.caixa.x - 14, y: acb.caixa.y + 50, lado: 'right', k: 0.78 });
    }
    if (pecas.separadorOleo) r.push({ texto: 'Separador', ...(fora ? { x: 1555, y: 1300 - dy, lado: 'left' } : { x: desce ? 1245 : 1237, y: (desce ? 988 : 1058) - dy, lado: 'center' }), k: 0.78 });
    if (pecas.acumuladorSuccao) r.push({ texto: 'Acumulador', ...(hermetico ? p(292, 1330 - dy) : p(380, 1425 - dy)), lado: 'left', k: 0.84 });
    return r;
  }

  return Object.freeze({
    ...arranjo, fora, larguraTubo, PESCADOR, LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, SOLENOIDE, VASOS, noVaso, caixaDoVaso, pressostatoDe, pressostatosDe, tubosFinosDe, tracadoDe, setasDe, sondasDe,
    alvosDe, alvosDosAlertas, alertasDe, rotulosDe,
  });
}
export type ArranjoVulkan = ReturnType<typeof criarArranjoVulkan>;

const PRONTOS = new Map<string, ArranjoVulkan>();
/** O arranjo de cada tamanho e escolha do menu "Peças" é montado uma vez só. */
export function arranjoVulkan(k: Desenho = 1, pecas: PecasOpcionais = PECAS_PADRAO): ArranjoVulkan {
  const chave = `${k} ${idDasPecas(pecas)}`, a = PRONTOS.get(chave) ?? (k === 'fora_em_pe' ? arranjoEmPe(arranjoVulkan('fora', pecas), pecas) : criarArranjoVulkan(k, pecas));
  PRONTOS.set(chave, a);
  return a;
}

/** No tamanho real e com todas as peças. */
export const {
  PESCADOR, LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, noVaso, caixaDoVaso, tubosFinosDe, tracadoDe, setasDe, sondasDe, alvosDe, alvosDosAlertas, alertasDe, rotulosDe,
} = arranjoVulkan();

const NO_DESENHO = `Está ${LINHA_LIQUIDO.escala.toLocaleString('pt-BR')} vez maior que os outros equipamentos, para dar para ver por dentro.`;
const ILUSTRATIVO = 'O estado do refrigerante, antes e depois do filtro, vem do cenário. Cores e movimento do fluido são ilustrativos.';
const TEXTOS: Readonly<Record<string, readonly TextoPeca[]>> = Object.freeze({
  filtro_secador: [
    { rotulo: 'Tamanho real', texto: `13,9 × 5,8 cm. Publicado pelo fabricante (referência Danfoss DML 083S). ${NO_DESENHO}` },
    { rotulo: 'O que é real nesta animação', texto: `${ILUSTRATIVO} O interior segue a construção publicada, com medidas internas propostas.` },
  ],
  expansao: [
    { rotulo: 'Tamanho real', texto: `9 cm de ponta a ponta e 6,5 cm do topo do elemento à rosca de entrada. Publicado pelo fabricante (referência Danfoss TE2 068Z3445). ${NO_DESENHO}` },
    { rotulo: 'Como ela regula', texto: 'Por cima do diafragma empurra a carga do bulbo. Por baixo empurram a pressão da saída do evaporador (equalização) e a mola. Se o bulbo esquenta, a agulha desce e abre. Se esfria, a mola fecha.' },
    { rotulo: 'Setas no corte', texto: 'Rosa: carga do bulbo. Azul: equalização. Cinza: mola. Mostram só o sentido e quem ganha, sem valor em bar. No retorno de líquido elas somem, porque ali a válvula alimenta demais e as forças não se equilibram.' },
    { rotulo: 'O que é real nesta animação', texto: 'Diafragma, haste, agulha e molas se movem juntos conforme a abertura do cenário. O curso, a sede e o cone são propostos: o fabricante não publica. Cores e caminho do fluido são ilustrativos. O desenho é da versão com equalização externa.' },
  ],
  bulbo: [
    { rotulo: 'Tamanho real', texto: `5 cm de comprimento e 1,45 cm de diâmetro. Publicado pelo fabricante (referência Danfoss TE2 068Z3445). ${NO_DESENHO}` },
    { rotulo: 'O que tem dentro', texto: 'Um fluido próprio, separado do refrigerante do sistema (rosa no desenho). Quando a sucção esquenta, mais dele vira vapor e a pressão sobe pelo capilar até o diafragma.' },
    { rotulo: 'O que é real nesta animação', texto: 'O nível dentro do bulbo é ilustrativo. O bulbo está preso à 1 hora no trecho deitado, antes da tomada de equalização. O capilar está mais comprido que o real, que tem 1,5 m, para alcançar a válvula neste desenho.' },
  ],
  solenoide: [
    { rotulo: 'Tamanho real', texto: `11,1 cm de comprimento e 7,8 cm do tubo ao topo da bobina. Publicado pelo fabricante (referência Danfoss EVR 6, 10 mm). ${NO_DESENHO} O modelo certo e a posição de montagem para esta instalação são a confirmar.` },
    { rotulo: 'Como funciona', texto: 'Com a bobina ligada, o campo magnético puxa o núcleo e abre um furo pequeno, o piloto. A pressão em cima do diafragma escapa para a saída, e a pressão da entrada levanta o diafragma. Sem energia, a mola fecha o piloto e o diafragma fecha a passagem.' },
    { rotulo: 'O que é real nesta animação', texto: 'Ela aparece sempre ligada, porque nenhum cenário a desliga. O estado do refrigerante vem do cenário. O curso das peças, as linhas do campo magnético e o caminho do líquido são ilustrativos ou propostos.' },
  ],
  separador_oleo: [
    { rotulo: 'Tamanho real', texto: '26,3 cm de altura e 13,1 cm de diâmetro no flange. Publicado pelo fabricante (referência Danfoss OUB 4). Está 1,25 vez maior que os outros equipamentos. O modelo certo para este compressor é a confirmar.' },
    { rotulo: 'Como funciona', texto: 'O vapor quente entra por baixo, contorna a câmara de óleo e atravessa a malha, que segura o óleo. O óleo desce para a câmara. Quando a boia sobe, a agulha abre e a pressão da descarga empurra o óleo de volta ao compressor. Depois a agulha fecha.' },
    { rotulo: 'O que é real nesta animação', texto: 'Boia, alavanca e agulha se movem juntas. O tempo do ciclo, o nível, o curso e as medidas internas são ilustrativos ou propostos. O ponto onde a linha de óleo chega ao compressor é a confirmar no manual dele.' },
  ],
  acumulador: [
    { rotulo: 'Tamanho real', texto: '32,7 cm de altura e 12,7 cm de diâmetro, com tubos de 22,4 mm. Publicado pelo fabricante (referência Sanhua ACM-P00127-181). Está 1,25 vez maior que os outros equipamentos. O modelo certo para esta instalação é a confirmar.' },
    { rotulo: 'Como funciona', texto: 'O que volta do evaporador bate no defletor. O líquido fica no fundo e o vapor sai pelo alto do tubo em U. O óleo volta aos poucos pelo furo na curva de baixo.' },
    { rotulo: 'No retorno de líquido', texto: 'O cenário mostra líquido chegando ao compressor. Por isso o acumulador aparece cheio: quando enche, ele deixa de segurar. O acumulador protege, mas não corrige a causa do retorno.' },
    { rotulo: 'O que é real nesta animação', texto: 'O estado do refrigerante vem do cenário. O nível, o movimento e a posição dos tubos por dentro são ilustrativos ou propostos.' },
  ],
  tanque_liquido: [
    { rotulo: 'Tamanho real', texto: '46,8 cm de altura e 21,9 cm de diâmetro, 14 litros. Publicado pelo fabricante (referência Rotamil TLU140V05). A válvula em cima e os tubos estão maiores, para dar para ver. O modelo certo para esta instalação é a confirmar.' },
    { rotulo: 'Onde ele fica', texto: 'Sempre entre a saída do condensador e o filtro secador. O líquido escorre do condensador para dentro dele. Na unidade condensadora ele costuma ficar de pé na mesma base do compressor.' },
    { rotulo: 'Como funciona', texto: 'Guarda o líquido que sai do condensador. O tubo pescador puxa o líquido perto do fundo, para não levar vapor. Se o nível cai até a ponta dele, começa a passar vapor para a linha.' },
    { rotulo: 'O que é real nesta animação', texto: 'O nível é ilustrativo e segue o cenário: médio no normal e baixo na falta de gás. As medidas internas, a altura da entrada e o tubo pescador são propostos. A válvula de serviço e o plugue fusível mostram só onde ficam.' },
  ],
  visor_liquido: [
    { rotulo: 'Tamanho real', texto: `11,9 cm de comprimento, com a cabeça de 2,7 cm. Publicado pelo fabricante (referência Danfoss SGP 10s N). ${NO_DESENHO}` },
    { rotulo: 'O que é real nesta animação', texto: `${ILUSTRATIVO} A cor do indicador mostra umidade; as bolhas mostram vapor. Uma coisa não depende da outra.` },
  ],
});
/** Para a ficha da peça no Vulkan. */
export function textosDaLinhaLiquido(alvo: string, tamanho: TamanhoTrocadores = 1): readonly TextoPeca[] {
  const t = TEXTOS[alvo] ?? [], br = (n: number) => `${n.toLocaleString('pt-BR')} vez maior`;
  if (tamanho !== 'fora') return t;
  if (alvo === 'tanque_liquido') return [...t, { rotulo: 'Desenho reduzido', texto: `Aparece com ${ESCALA_TANQUE_FORA * 100}% do tamanho das outras peças, no desenho "Fora de escala". A medida escrita é a real.` }];
  return t.map((x) => ({ ...x, texto: x.texto.replace(br(ESCALA_VASOS), br(ESCALA_VASOS_FORA)) }));
}
