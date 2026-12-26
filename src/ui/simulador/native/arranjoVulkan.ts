/**
 * O que a tela em escala tem de diferente no Vulkan: a linha de líquido sobe de dentro do tanque, segue deitada com o
 * filtro secador e o visor e só depois sobe para a válvula (docs/simulador-vulkan/27 §11). A válvula de expansão recebe o
 * líquido por baixo e o bulbo fica no trecho deitado da sucção (29 §8). O Canvas 2D continua com o arranjo de
 * escala/arranjoEscala.ts; tudo o que não está aqui vem de lá.
 */
import { ret, type Ponto, type Retangulo } from '../canvas/desenho';
import type { TextoPeca } from '../escala/textosPeca';
import type { PlanoLinha } from '../canvas/LineComponentsRenderer';
import type { AlvoToque } from '../canvas/ZoomSuave';
import type { CircuitDiagramState, DiagnosticScenario } from '../../../core/simulador';
import { aberturaVET } from '../canvas/RefrigerationCanvas';
import {
  EIXO_COMPRESSOR, criarArranjo, type SondaEscala, type Tracado, type Trecho,
} from '../escala/arranjoEscala';
import {
  LARGURA_TUBO, alertasEscala, alvosEscala, caixasDaLinha, rotulosEscala, setasDe as setasDoCanvas, type AlertaEscala, type RotuloEscala,
} from '../escala/conteudoEscala';

const p = (x: number, y: number): Ponto => ({ x, y });
/** Rótulos no lugar novo; os do filtro e do visor somem ao aproximar, porque o corte aparece ali. */
export const LONGE: ReadonlySet<string> = new Set(['Compressor', 'Filtro secador', 'Visor', 'VET', 'Bulbo']);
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

/** Tamanhos da evaporadora e do condensador no desenho, em fração do real. Só no Vulkan. */
export const TAMANHOS = Object.freeze([1, 0.8, 0.6, 0.5] as const);
export type TamanhoTrocadores = (typeof TAMANHOS)[number];

type DoRotulo = [estado: CircuitDiagramState, hermetico: boolean, linha: PlanoLinha];

function criarArranjoVulkan(k: TamanhoTrocadores) {
  const arranjo = criarArranjo(k), { dx, dy, ALTURAS, CHAO, CONEXAO, CORPO, X_LIQUIDO, Y_EQUALIZADOR, montarTracado } = arranjo;

  /** Os tubos das serpentinas encolhem com os trocadores; os das linhas, não. */
  const larguraTubo = (t: Trecho) => LARGURA_TUBO[t] * (t === 'evaporador' || t === 'condensador' ? k : 1);
  /** Tubo pescador: onde ele desce no tanque e até que altura (mm). */
  const PESCADOR = Object.freeze({ x: 2752 - dx, fundo: 1484 - dy, topo: CORPO.tanque.y - 14 });
  const Y = 1075 - dy;

  /**
   * Filtro e visor numa forma só (native/shaders/linha_liquido.glsl). `escala`: quantas vezes maiores que o real; `centro`
   * é o ponto x = 128 mm do desenho das peças, no meio dos `comprimento` mm que ele cobre. `corte`: a vista de baixo.
   */
  const LINHA_LIQUIDO = Object.freeze({ escala: 1.8, centro: Object.freeze({ x: 3070 - dx, y: Y }), corte: Y + 132, comprimento: 320, meiaAltura: 31 });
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
    escala: 1.8, eixo: p(2960 - dx, ALTURAS.evaporador[0]), centro: p(14, -12), meia: p(52, 62), baixo: ALTURAS.evaporador[0] + 205,
  });
  /** Bulbo e cintas por cima da sucção. `centro` no desenho das peças: o eixo do tubo fica em y = 78. */
  const BULBO = Object.freeze({ escala: 1.8, zero: p(232, ALTURAS.evaporador[4]), eixoTubo: 78, centro: p(16.5, 78), meia: p(37.5, 46) });
  const doBulbo = (x: number, y: number) => p(BULBO.zero.x + x * BULBO.escala, BULBO.zero.y - (y - BULBO.eixoTubo) * BULBO.escala);

  /** Capilar (até o capilar enrolado) e equalização externa (da sucção, depois do bulbo, até atrás do corpo da válvula). */
  function tubosFinosDe(linha: PlanoLinha): readonly { readonly largura: number; readonly cor: string; readonly pontos: readonly Ponto[] }[] {
    const { x, y } = VALVULA.eixo, k = VALVULA.escala, sai = doBulbo(50.2, 67.5);
    const capilar = { largura: 3.2, cor: '#C3CBD6', pontos: [sai, p(sai.x, 815 - dy), p(2790 - dx, 815 - dy), p(2790 - dx, y - 36 * k), p(x - 20 * k, y - 36 * k)] };
    if (linha.expansao.equalizacao !== 'EXTERNAL') return [capilar];
    return [capilar, { largura: 11, cor: '#B87348', pontos: [p(X_SUCCAO, Y_EQUALIZADOR), p(2815 - dx, Y_EQUALIZADOR), p(2815 - dx, y + 19 * k), p(x, y + 19 * k)] }];
  }

  const montar = (hermetico: boolean) => montarTracado(hermetico, {
    linha_liquido: [p(CORPO.condensador.x + CORPO.condensador.w, ALTURAS.condensador[4]), p(PESCADOR.x, ALTURAS.condensador[4]), p(PESCADOR.x, Y), FILTRO],
    linha_liquido_apos_filtro: [FILTRO, p(X_LIQUIDO, Y), p(X_LIQUIDO, VALVULA.baixo), p(VALVULA.eixo.x, VALVULA.baixo), VALVULA.eixo],
    linha_bifasica: [VALVULA.eixo, p(CORPO.evaporador.x + CORPO.evaporador.w, VALVULA.eixo.y)],
    succao: [p(CORPO.evaporador.x, ALTURAS.evaporador[4]), p(X_SUCCAO, ALTURAS.evaporador[4]), ...(hermetico
      ? [p(X_SUCCAO, CONEXAO.succao.y), p(CONEXAO.succao.x, CONEXAO.succao.y)]
      : [p(X_SUCCAO, CHAO - 38), p(EIXO_COMPRESSOR, CHAO - 38), p(EIXO_COMPRESSOR, CORPO.semi.y + CORPO.semi.h)])],
  });
  const HERMETICO = montar(true), SEMI = montar(false);
  const tracadoDe = (hermetico: boolean): Tracado => (hermetico ? HERMETICO : SEMI);

  const naLinhaDeLiquido = (q: Ponto) => q.x === X_LIQUIDO;
  const setasDe = (hermetico: boolean): readonly Ponto[] => [
    ...setasDoCanvas(hermetico, arranjo).filter((q) => !naLinhaDeLiquido(q)).map((q) => (q.x === X_SUCCAO_CANVAS ? p(X_SUCCAO, q.y) : q)),
    p(3200 - dx, VALVULA.baixo), p(X_LIQUIDO, 900 - dy * 0.75), p(PESCADOR.x, 1220 - dy),
  ];

  const sondasDe = (hermetico: boolean): readonly SondaEscala[] => arranjo.sondasDe(hermetico).map((s) => (
    s.id === 'DT' ? { ...s, contatos: [p(naPeca(-26), Y), p(naPeca(139.7), Y)], etiqueta: p(3172 - dx, Y - 63) }
      : { ...s, contatos: s.contatos.map((q) => (q.x === X_SUCCAO_CANVAS ? p(X_SUCCAO, q.y) : q)) }));

  /** Caixas das peças; a segunda de cada uma é o corte, para o toque enquadrar as duas vistas. */
  const caixaDaPeca = (c: Ponto, meia: number, cima: number, baixo: number): readonly Retangulo[] => [Y, LINHA_LIQUIDO.corte].map((y) => (
    ret(c.x - meia, y - cima, 2 * meia, cima + baixo)));
  const CAIXAS: Readonly<Record<string, readonly Retangulo[]>> = Object.freeze({
    // Corpo, elemento e porca da válvula; do bulbo, só ele e as cintas
    expansao: [ret(VALVULA.eixo.x - 56 * VALVULA.escala, VALVULA.eixo.y - 50 * VALVULA.escala, 94 * VALVULA.escala, 112 * VALVULA.escala)],
    bulbo: [ret(doBulbo(-20, 104).x, doBulbo(-20, 104).y, 56 * BULBO.escala, 40 * BULBO.escala)],
    filtro_secador: caixaDaPeca(FILTRO, 127, 53, 53), visor_liquido: caixaDaPeca(VISOR, 108, 29, 27),
  });

  function alvosDe(hermetico: boolean, linha: PlanoLinha): readonly AlvoToque[] {
    const a = alvosEscala(hermetico, linha, sondasDe(hermetico), arranjo);
    const linhas = caixasDaLinha(tracadoDe(hermetico), ['linha_liquido', 'linha_liquido_apos_filtro'], 24).map((caixa) => ({ id: 'linha_liquido' as const, caixa }));
    const succao = caixasDaLinha(tracadoDe(hermetico), ['succao'], 26).map((caixa) => ({ id: 'linha_succao' as const, caixa }));
    return a.filter((x) => x.id !== 'linha_liquido' && x.id !== 'linha_succao').flatMap((x) => (CAIXAS[x.id]?.map((caixa) => ({ id: x.id, caixa })) ?? [x])).concat(succao, linhas);
  }

  /** Os alertas contornam só a peça, não o corte. */
  const alvosDosAlertas = (alvos: readonly AlvoToque[]): readonly AlvoToque[] => alvos.filter((a) => a.caixa !== CAIXAS[a.id]?.[1]);

  /** Os alertas do Canvas 2D, com o contorno da sucção no caminho daqui. */
  const alertasDe = (e: CircuitDiagramState, hermetico: boolean, alvos: readonly AlvoToque[]): readonly AlertaEscala[] => e.destaques.flatMap((d) => (
    alertasEscala({ ...e, destaques: [d] }, hermetico, alvosDosAlertas(alvos), arranjo).map((a) => (
      d.componente === 'linha_succao' ? { ...a, caixas: caixasDaLinha(tracadoDe(hermetico), ['succao'], 36) } : a))));

  const LUGAR: Readonly<Record<string, Pick<RotuloEscala, 'x' | 'y' | 'lado'>>> = Object.freeze({
    'Filtro secador': { x: FILTRO.x + 18, y: Y + 90, lado: 'center' }, Visor: { x: VISOR.x, y: Y + 66, lado: 'center' },
    Tanque: { x: 3000 - dx, y: 1290 - dy, lado: 'center' }, VET: { x: 3090 - dx, y: 190, lado: 'left' }, Bulbo: { x: 236, y: ALTURAS.evaporador[4] - 82, lado: 'center' },
  });
  const rotulosDe = (...x: DoRotulo): readonly RotuloEscala[] => (
    rotulosEscala(...x, arranjo).map((r) => ({
      ...r, ...LUGAR[r.texto], ...(r.texto === 'VET' && x[2].expansao.cartucho ? { medida: `orifício ${x[2].expansao.cartucho}` } : {}),
    })));

  return Object.freeze({
    ...arranjo, larguraTubo, PESCADOR, LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, tubosFinosDe, tracadoDe, setasDe, sondasDe, alvosDe, alvosDosAlertas, alertasDe, rotulosDe });
}
export type ArranjoVulkan = ReturnType<typeof criarArranjoVulkan>;

const PRONTOS = new Map<TamanhoTrocadores, ArranjoVulkan>();
/** O arranjo de cada tamanho é montado uma vez só. */
export function arranjoVulkan(k: TamanhoTrocadores = 1): ArranjoVulkan {
  const a = PRONTOS.get(k) ?? criarArranjoVulkan(k);
  PRONTOS.set(k, a);
  return a;
}

/** No tamanho real. */
export const {
  PESCADOR, LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, tubosFinosDe, tracadoDe, setasDe, sondasDe, alvosDe, alvosDosAlertas, alertasDe, rotulosDe,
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
  visor_liquido: [
    { rotulo: 'Tamanho real', texto: `11,9 cm de comprimento, com a cabeça de 2,7 cm. Publicado pelo fabricante (referência Danfoss SGP 10s N). ${NO_DESENHO}` },
    { rotulo: 'O que é real nesta animação', texto: `${ILUSTRATIVO} A cor do indicador mostra umidade; as bolhas mostram vapor. Uma coisa não depende da outra.` },
  ],
});
/** Para a ficha da peça no Vulkan. */
export const textosDaLinhaLiquido = (alvo: string): readonly TextoPeca[] => TEXTOS[alvo] ?? [];
