/**
 * Arranjo da tela cheia horizontal: onde fica cada equipamento, em milímetros e na mesma escala.
 *
 * O estado do fluido continua vindo da BCCT, ponto a ponto (CircuitPathSampler). Aqui só muda o caminho
 * desenhado: cada trecho da BCCT corresponde a um trecho deste traçado, na mesma ordem e fração.
 */
import { circuitPathSampler, type PipeSegment } from '../../../core/simulador';
import type { Ponto, Retangulo } from '../canvas/desenho';
import { MEDIDAS } from './medidas';

const caixa = (x: number, y: number, w: number, h: number): Retangulo => Object.freeze({ x, y, w, h });

export type Trecho =
  | 'descarga' | 'condensador' | 'linha_liquido' | 'linha_liquido_apos_filtro' | 'linha_bifasica' | 'evaporador' | 'succao';

export interface PontoTracado extends Ponto {
  /** Comprimento desde a saída do compressor (mm). */
  readonly l: number;
  readonly trecho: Trecho;
}

/** Curva em U da serpentina: meia volta de `r` em torno de (x, y), do passe de cima para o de baixo. */
export interface CurvaTracado extends Ponto {
  readonly r: number;
  /** 1 = a curva fica à direita dos passes; -1 = à esquerda. */
  readonly lado: 1 | -1;
  readonly l0: number;
  readonly l1: number;
  readonly trecho: Trecho;
}

export interface Tracado {
  readonly pontos: readonly PontoTracado[];
  readonly curvas: readonly CurvaTracado[];
  readonly total: number;
  readonly faixa: Readonly<Record<Trecho, readonly [number, number]>>;
}

/** Curva em U ou reta, em pontos: a curva é um semicírculo de `r`. */
function serpentina(c: Retangulo, ys: readonly number[], entraPelaDireita: boolean, recuo: number): Ponto[] {
  const x0 = c.x + recuo, x1 = c.x + c.w - recuo, saida: Ponto[] = [];
  let indo = entraPelaDireita ? -1 : 1;
  saida.push({ x: entraPelaDireita ? c.x + c.w : c.x, y: ys[0] });
  ys.forEach((y, i) => {
    const fim = indo > 0 ? x1 : x0;
    if (i === ys.length - 1) { saida.push({ x: indo > 0 ? c.x + c.w : c.x, y }); return; }
    saida.push({ x: fim, y });
    const r = (ys[i + 1] - y) / 2;
    for (let k = 1; k <= 12; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / 12;
      saida.push({ x: fim + indo * r * Math.cos(a), y: y + r + r * Math.sin(a) });
    }
    indo = -indo;
  });
  return saida;
}

/** Imagem do compressor hermético: 380 × 440 mm em volta do eixo, com a base em y = CHAO. */
export const EIXO_COMPRESSOR = 891;
const X_SUCCAO = 200, X_DESCARGA_REAL = 1200, MOLDURA = 34;
const PASSES = [95, 206, 317, 429, 540].map((y) => y / 635);
const p = (x: number, y: number): Ponto => ({ x, y });

/** Mesmas posições de modelagem/render/trocador.py. */
function ventiladores(c: Retangulo, n: number, k: number): readonly Ponto[] {
  const passo = (c.w - 2 * MOLDURA * k - 116 * k) / n;
  return Object.freeze(Array.from({ length: n }, (_, i) => p(c.x + (MOLDURA + 58) * k + passo * (i + 0.5), c.y + c.h / 2)));
}

/** Posições próprias do desenho "Fora de escala" (native/arranjoVulkan.ts), em mm: `dx` e `dy` menores que o normal deixam o mundo maior. */
export interface Lugares {
  readonly dx: number;
  readonly dy: number;
  readonly eixo: number;
  /** Lado esquerdo de cada um. */
  readonly evaporador: number;
  readonly condensador: number;
}

/**
 * O arranjo com a evaporadora e o condensador em `k` do tamanho real (1 = em escala). Só o Vulkan usa outro valor
 * (native/arranjoVulkan.ts); o Canvas 2D fica com o real. O que está à direita do condensador ou abaixo da evaporadora
 * acompanha o espaço que sobra, `dx` e `dy`, e as outras peças aparecem maiores na tela. `folga`: quanto o condensador, e o
 * que vem depois dele, vai para a direita.
 */
export function criarArranjo(k: number, folga = 0, lugares?: Lugares) {
  const dx = lugares?.dx ?? MEDIDAS.condensador.largura * (1 - k) - folga, dy = lugares?.dy ?? MEDIDAS.evaporador.altura * (1 - k);
  const EIXO = lugares?.eixo ?? EIXO_COMPRESSOR;
  /** Quanto o compressor, e o que fica ao lado dele, anda para a direita. */
  const anda = EIXO - EIXO_COMPRESSOR, X_DESCARGA = X_DESCARGA_REAL + anda;
  const MUNDO = Object.freeze({ largura: 3500 - dx, altura: 1613 - dy });
  /** Altura do chão: compressor, condensador e tanque se apoiam nele. */
  const CHAO = 1541 - dy;

  const CORPO = Object.freeze({
    evaporador: caixa(lugares?.evaporador ?? 330, 150, MEDIDAS.evaporador.largura * k, MEDIDAS.evaporador.altura * k),
    condensador: caixa(lugares?.condensador ?? 1330 + folga, CHAO - MEDIDAS.condensador.altura * k, MEDIDAS.condensador.largura * k, MEDIDAS.condensador.altura * k),
    hermetico: caixa(EIXO - MEDIDAS.compressorHermetico.largura / 2, CHAO - MEDIDAS.compressorHermetico.altura,
      MEDIDAS.compressorHermetico.largura, MEDIDAS.compressorHermetico.altura),
    semi: caixa(EIXO - MEDIDAS.compressorSemiHermetico.largura / 2, CHAO - 76 - MEDIDAS.compressorSemiHermetico.altura,
      MEDIDAS.compressorSemiHermetico.largura, MEDIDAS.compressorSemiHermetico.altura),
    tanque: caixa(2680 - dx, 1329 - dy, MEDIDAS.tanque.largura, MEDIDAS.tanque.altura),
  });

  /** Conexões do MTZ80 no plano do desenho (docs 26 §11.3): alturas do fabricante, rebatidas para os lados. */
  const CONEXAO = Object.freeze({
    succao: Object.freeze({ x: EIXO - 171, y: CHAO - 265 }),
    descarga: Object.freeze({ x: EIXO + 171, y: CHAO - 74 }),
  });

  const X_LIQUIDO = 3390 - dx;
  /** Recuo das curvas da serpentina e da moldura do gabinete. */
  const RECUO_CURVA = 135 * k;

  const ALTURAS = Object.freeze({
    evaporador: Object.freeze(PASSES.map((f) => CORPO.evaporador.y + f * CORPO.evaporador.h)),
    condensador: Object.freeze(PASSES.map((f) => CORPO.condensador.y + f * CORPO.condensador.h)),
  });

  const Y_DESCARGA_SEMI = Math.min(ALTURAS.condensador[0], CORPO.semi.y - 60);
  const Y_SOLENOIDE = 680 - dy / 2;
  /** Peças da linha de líquido: centro e tamanho aproximado, a confirmar no catálogo. */
  const PECAS = Object.freeze({
    filtro_secador: caixa(X_LIQUIDO - 64, 1130 - dy - 72, 128, 144),
    visor_liquido: caixa(X_LIQUIDO - 32, 900 - dy - 32, 64, 64),
    solenoide: caixa(X_LIQUIDO - 74, Y_SOLENOIDE - 32, 110, 64),
    expansao: caixa(2905 - dx, ALTURAS.evaporador[0] - 84, 110, 120),
    bulbo: caixa(160, 725 - dy, 24, 80),
    pressostato_alta: caixa(1105 + anda, 1296 - dy, 56, 68),
    pressostato_baixa: caixa(392, 1330 - dy, 56, 68),
  });
  /** Tomada da equalização externa na sucção: depois do bulbo, no sentido do fluxo. */
  const Y_EQUALIZADOR = 845 - dy;

  /** `outros`: trechos com caminho próprio (o Vulkan muda a linha de líquido: native/arranjoVulkan.ts). */
  function montarTracado(hermetico: boolean, outros: Partial<Record<Trecho, readonly Ponto[]>> = {}): Tracado {
    const { evaporador: ev, condensador: co } = CORPO, ye = ALTURAS.evaporador, yc = ALTURAS.condensador;
    const semi = CORPO.semi;
    // Condensador baixo: a descarga sobe do compressor e só depois desce até a entrada
    const descargaSemi = Y_DESCARGA_SEMI < yc[0]
      ? [p(EIXO, Y_DESCARGA_SEMI), p(X_DESCARGA, Y_DESCARGA_SEMI), p(X_DESCARGA, yc[0])] : [p(EIXO, yc[0])];
    const trechos: readonly (readonly [Trecho, readonly Ponto[]])[] = [
      ['descarga', hermetico
        ? [p(CONEXAO.descarga.x, CONEXAO.descarga.y), p(X_DESCARGA, CONEXAO.descarga.y), p(X_DESCARGA, yc[0]), p(co.x, yc[0])]
        : [p(EIXO, semi.y), ...descargaSemi, p(co.x, yc[0])]],
      ['condensador', serpentina(co, yc, false, RECUO_CURVA)],
      ['linha_liquido', [p(co.x + co.w, yc[4]), p(X_LIQUIDO, yc[4]), p(X_LIQUIDO, 1130 - dy)]],
      ['linha_liquido_apos_filtro', [p(X_LIQUIDO, 1130 - dy), p(X_LIQUIDO, ye[0]), p(2960 - dx, ye[0])]],
      ['linha_bifasica', [p(2960 - dx, ye[0]), p(ev.x + ev.w, ye[0])]],
      ['evaporador', serpentina(ev, ye, true, RECUO_CURVA)],
      ['succao', hermetico
        ? [p(ev.x, ye[4]), p(X_SUCCAO, ye[4]), p(X_SUCCAO, CONEXAO.succao.y), p(CONEXAO.succao.x, CONEXAO.succao.y)]
        : [p(ev.x, ye[4]), p(X_SUCCAO, ye[4]), p(X_SUCCAO, CHAO - 38), p(EIXO, CHAO - 38), p(EIXO, semi.y + semi.h)]],
    ];
    const pontos: PontoTracado[] = [], faixa = {} as Record<Trecho, readonly [number, number]>;
    let l = 0;
    for (const [trecho, padrao] of trechos) {
      const inicio = l, lista = outros[trecho] ?? padrao;
      lista.forEach((q, i) => {
        if (i === 0) { pontos.push({ ...q, l, trecho }); return; }
        const de = lista[i - 1], dist = Math.hypot(q.x - de.x, q.y - de.y), n = Math.max(1, Math.ceil(dist / 24));
        for (let k = 1; k <= n; k++) pontos.push({ x: de.x + ((q.x - de.x) * k) / n, y: de.y + ((q.y - de.y) * k) / n, l: l + (dist * k) / n, trecho });
        l += dist;
      });
      faixa[trecho] = Object.freeze([inicio, l] as const);
    }
    const curvas = ([['condensador', co, yc, 1], ['evaporador', ev, ye, -1]] as const).flatMap(([trecho, c, ys, primeira]) => (
      ys.slice(1).map((y, i): CurvaTracado => {
        const lado = (i % 2 ? -primeira : primeira) as 1 | -1, x = lado > 0 ? c.x + c.w - RECUO_CURVA : c.x + RECUO_CURVA;
        const em = (alvo: number) => pontos.find((q) => q.trecho === trecho && Math.abs(q.x - x) < 0.01 && Math.abs(q.y - alvo) < 0.01)!.l;
        return Object.freeze({ x, y: (y + ys[i]) / 2, r: (y - ys[i]) / 2, lado, l0: em(ys[i]), l1: em(y), trecho });
      })));
    return Object.freeze({ curvas: Object.freeze(curvas), pontos: Object.freeze(pontos.map((x) => Object.freeze(x))), total: l, faixa: Object.freeze(faixa) });
  }

  const TRACADO_HERMETICO = montarTracado(true), TRACADO_SEMI = montarTracado(false);

  const Y_LIQUIDO = ALTURAS.condensador[4];

  function sondasDe(hermetico: boolean): readonly SondaEscala[] {
    return Object.freeze<SondaEscala[]>([
      { id: 'SH', texto: 'SH', contatos: [p(X_SUCCAO, 985 - dy)], etiqueta: p(340, 985 - dy) },
      { id: 'PB', texto: 'Baixa', contatos: [p(X_SUCCAO, 1095 - dy)], etiqueta: p(368, 1095 - dy) },
      hermetico
        ? { id: 'PA', texto: 'Alta', contatos: [p(X_DESCARGA, Math.max(1120 - dy, ALTURAS.condensador[0] + 55))], etiqueta: p(1085 + anda, Math.max(985 - dy, ALTURAS.condensador[0] - 70)) }
        : { id: 'PA', texto: 'Alta', contatos: [p(1240 + anda, ALTURAS.condensador[0])], etiqueta: p(1240 + anda, ALTURAS.condensador[0] + 120) },
      { id: 'SC', texto: 'SC', contatos: [p(2600 - dx, Y_LIQUIDO)], etiqueta: p(2600 - dx, Y_LIQUIDO - 110) },
      { id: 'DT', texto: 'ΔT', contatos: [p(X_LIQUIDO, 1040 - dy), p(X_LIQUIDO, 1222 - dy)], etiqueta: p(3215 - dx, 1222 - dy) },
    ]);
  }

  /** Tomada de cada pressostato: do tubo até a caixa dele. */
  function tomadaDoPressostato(id: 'pressostato_alta' | 'pressostato_baixa', hermetico: boolean): readonly Ponto[] {
    if (id === 'pressostato_alta') {
      const c = PECAS.pressostato_alta;
      return hermetico
        ? [p(c.x + c.w, c.y + c.h / 2), p(X_DESCARGA, c.y + c.h / 2)]
        : [p(c.x + c.w / 2, c.y), p(c.x + c.w / 2, Y_DESCARGA_SEMI)];
    }
    const c = PECAS.pressostato_baixa;
    return hermetico
      ? [p(c.x + c.w / 2, c.y), p(c.x + c.w / 2, CONEXAO.succao.y)]
      : [p(c.x + c.w / 2, c.y + c.h), p(c.x + c.w / 2, CHAO - 38)];
  }

  const CENTROS_VENTILADOR = Object.freeze({
    condensador: ventiladores(CORPO.condensador, 2, k),
    evaporador: ventiladores(CORPO.evaporador, 3, k),
  });
  return Object.freeze({
    k, dx, dy, EIXO, anda, MUNDO, CHAO, CORPO, CONEXAO, X_LIQUIDO, ALTURAS, PECAS, Y_SOLENOIDE, Y_DESCARGA_SEMI, Y_EQUALIZADOR, montarTracado,
    TRACADO_HERMETICO, TRACADO_SEMI, sondasDe, tomadaDoPressostato, CENTROS_VENTILADOR,
  });
}
export type ArranjoEscala = ReturnType<typeof criarArranjo>;

/** Tudo no tamanho real. */
export const REAL = criarArranjo(1);
export const {
  MUNDO, CHAO, CORPO, CONEXAO, ALTURAS, PECAS, Y_EQUALIZADOR, TRACADO_HERMETICO, TRACADO_SEMI, sondasDe, tomadaDoPressostato, CENTROS_VENTILADOR,
} = REAL;

const SEGMENTOS: Readonly<Record<Trecho, readonly PipeSegment[]>> = Object.freeze({
  descarga: ['descarga'],
  condensador: ['condensador_passe_1', 'condensador_curva_1', 'condensador_passe_2', 'condensador_curva_2', 'condensador_passe_3'],
  linha_liquido: ['linha_liquido'],
  linha_liquido_apos_filtro: ['linha_liquido_apos_filtro'],
  linha_bifasica: ['linha_bifasica'],
  evaporador: ['evaporador_passe_1', 'evaporador_curva_1', 'evaporador_passe_2', 'evaporador_curva_2', 'evaporador_passe_3'],
  succao: ['succao'],
});

/** Trecho da BCCT (s inicial e final) de cada trecho deste traçado. */
export const FAIXA_S: Readonly<Record<Trecho, readonly [number, number]>> = Object.freeze(Object.fromEntries(
  (Object.keys(SEGMENTOS) as Trecho[]).map((t) => {
    const ts = SEGMENTOS[t].map((seg) => circuitPathSampler.trecho(seg));
    return [t, Object.freeze([ts[0].sInicio, ts[ts.length - 1].sFim] as const)];
  }),
) as Record<Trecho, readonly [number, number]>);

/** O s da BCCT do ponto a `l` mm da saída do compressor, dentro do trecho dado. */
export function sNoTrecho(t: Tracado, trecho: Trecho, l: number): number {
  const [l0, l1] = t.faixa[trecho], [s0, s1] = FAIXA_S[trecho];
  const f = Math.min(1, Math.max(0, (l - l0) / (l1 - l0)));
  // Um passo para dentro: na divisa exata, a BCCT já responde pelo trecho seguinte.
  return Math.min(s0 + (s1 - s0) * f, s1 - 1e-7);
}

export function trechoEm(t: Tracado, l: number): Trecho {
  for (const nome of Object.keys(t.faixa) as Trecho[]) if (l < t.faixa[nome][1]) return nome;
  return 'succao';
}

export interface SondaEscala {
  readonly id: 'SC' | 'SH' | 'PA' | 'PB' | 'DT';
  readonly texto: string;
  readonly contatos: readonly Ponto[];
  readonly etiqueta: Ponto;
}

