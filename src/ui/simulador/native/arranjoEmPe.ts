/**
 * "Fora de escala" com o celular em pé (só no Vulkan): as mesmas peças, do mesmo tamanho, em três andares. Em cima a
 * evaporadora; no meio o condensador, o tanque e a linha de líquido; embaixo o compressor, com o acumulador de um lado e o
 * separador do outro. Só o lugar das peças e o caminho dos tubos são daqui: estado, medidas e textos são os de sempre.
 */
import type { CircuitDiagramState } from '../../../core/simulador';
import type { PlanoLinha } from '../canvas/LineComponentsRenderer';
import { ret, type Ponto, type Retangulo } from '../canvas/desenho';
import type { PontoTracado, SondaEscala, Tracado, Trecho } from '../escala/arranjoEscala';
import { rotulosEscala, type RotuloEscala } from '../escala/conteudoEscala';
import { alvosDoArranjo, type ArranjoVulkan, type IdVaso } from './arranjoVulkan';
import type { PecasOpcionais } from './pecasOpcionais';

const p = (x: number, y: number): Ponto => ({ x, y });
const LARGURA = 1740;
/** Alto da evaporadora, pé do condensador e do tanque, e chão do compressor (mm). */
const EVAPORADORA = 175, MEIO = 1345, CHAO = 2210;
/** Colunas da sucção, da descarga (que sobe ao condensador) e da linha de líquido; eixos do compressor, do separador e do tanque. */
const X_SUCCAO = 65, X_DESCARGA = 135, X_LIQUIDO = 1650, EIXO = 860, X_SEPARADOR = 1560, X_TANQUE = 975;
/** Alturas dos tubos deitados: descarga até o condensador, descarga do semi-hermético e volta do acumulador. */
const Y_DESCARGA = CHAO - 700, Y_SEMI = CHAO - 529, Y_ACUMULADOR = CHAO - 556;

export function arranjoEmPe(b: ArranjoVulkan, pecas: PecasOpcionais): ArranjoVulkan {
  const anda = (c: Retangulo, x: number, y: number) => ret(x, y, c.w, c.h), aoCompressor = (c: Retangulo) => ret(c.x + EIXO - b.EIXO, c.y + CHAO - b.CHAO, c.w, c.h);
  const CORPO = Object.freeze({
    evaporador: anda(b.CORPO.evaporador, 235, EVAPORADORA), condensador: anda(b.CORPO.condensador, 200, MEIO - b.CORPO.condensador.h),
    hermetico: aoCompressor(b.CORPO.hermetico), semi: aoCompressor(b.CORPO.semi), tanque: anda(b.CORPO.tanque, X_TANQUE - 113, MEIO - b.CORPO.tanque.h),
  });
  const { evaporador: ev, condensador: co, semi } = CORPO;
  const levou = { evaporador: p(ev.x - b.CORPO.evaporador.x, ev.y - b.CORPO.evaporador.y), condensador: p(co.x - b.CORPO.condensador.x, co.y - b.CORPO.condensador.y) };
  const alturas = (id: 'evaporador' | 'condensador') => Object.freeze(b.ALTURAS[id].map((y) => y + levou[id].y));
  const ventiladores = (id: 'evaporador' | 'condensador') => Object.freeze(b.CENTROS_VENTILADOR[id].map((c) => p(c.x + levou[id].x, c.y + levou[id].y)));
  const ALTURAS = Object.freeze({ evaporador: alturas('evaporador'), condensador: alturas('condensador') });
  const CENTROS_VENTILADOR = Object.freeze({ evaporador: ventiladores('evaporador'), condensador: ventiladores('condensador') });
  const CONEXAO = Object.freeze({ succao: Object.freeze(p(EIXO - 171, CHAO - 265)), descarga: Object.freeze(p(EIXO + 171, CHAO - 74)) });

  const VASOS = Object.freeze({
    separador_oleo: Object.freeze({ ...b.VASOS.separador_oleo, x: X_SEPARADOR, base: CHAO - 121 }),
    acumulador: Object.freeze({ ...b.VASOS.acumulador, x: X_SUCCAO + 40 * b.VASOS.acumulador.escala, base: CHAO - 41 }),
    tanque_liquido: Object.freeze({ ...b.VASOS.tanque_liquido, x: X_TANQUE, base: MEIO }),
  });
  const noVaso = (id: IdVaso, x: number, z: number): Ponto => p(VASOS[id].x + x * VASOS[id].escala, VASOS[id].base - z * VASOS[id].escala);
  const caixaDoVaso = (id: IdVaso): Retangulo => {
    const [x0, x1, z0, z1] = VASOS[id].corpo, a = noVaso(id, x0, z1), c = noVaso(id, x1, z0);
    return ret(a.x, a.y, c.x - a.x, c.y - a.y);
  };
  const { sai, entra, escala: kTanque } = VASOS.tanque_liquido, PESCADOR = Object.freeze({ x: X_TANQUE, fundo: MEIO - 16 * kTanque, topo: MEIO - 484 * kTanque });

  const Y = MEIO - sai * kTanque, LINHA_LIQUIDO = Object.freeze({ ...b.LINHA_LIQUIDO, centro: Object.freeze(p(X_TANQUE + 365, Y)), corte: Y + 132 });
  const naPeca = (mm: number) => LINHA_LIQUIDO.centro.x + (mm - 128) * LINHA_LIQUIDO.escala;
  const FILTRO = Object.freeze(p(naPeca(50.7), Y)), VISOR = Object.freeze(p(naPeca(218), Y));
  const V = Object.freeze(p(1575, ALTURAS.evaporador[0])), VALVULA = Object.freeze({ ...b.VALVULA, eixo: V, baixo: V.y + 205 });
  const BULBO = Object.freeze({ ...b.BULBO, zero: Object.freeze(p(123, ALTURAS.evaporador[4])) });
  const Y_SOLENOIDE = (VALVULA.baixo + Y) / 2, SOLENOIDE = Object.freeze({ ...b.SOLENOIDE, eixo: Object.freeze(p(X_LIQUIDO, Y_SOLENOIDE)) });

  /** Capilar e equalização passam por baixo da evaporadora. */
  const Y_CAPILAR = ev.y + ev.h + 75, Y_EQUALIZADOR = Y_CAPILAR + 40;
  const tubosFinosDe: ArranjoVulkan['tubosFinosDe'] = (linha) => {
    const [capilar, equalizacao] = b.tubosFinosDe(linha), k = VALVULA.escala, x = BULBO.zero.x + 50.2 * k, y = BULBO.zero.y + 10.5 * k;
    return [
      { ...capilar, pontos: [p(x, y), p(x, Y_CAPILAR), p(1490, Y_CAPILAR), p(1490, V.y - 36 * k), p(V.x - 20 * k, V.y - 36 * k)] },
      ...(equalizacao ? [{ ...equalizacao, pontos: [p(X_SUCCAO, Y_EQUALIZADOR), p(1512, Y_EQUALIZADOR), p(1512, V.y + 19 * k), p(V.x, V.y + 19 * k)] }] : []),
    ];
  };

  /** Colunas ao lado do separador: no semi-hermético a descarga chega por cima, então a subida fica ao lado. */
  const X_ENTRA = [1400, 1370], X_SAI = [1400, 1420], X_VOLTA = [EIXO - 327, 430];
  function descargaDe(h: boolean): readonly Ponto[] {
    const i = h ? 0 : 1, e = noVaso('separador_oleo', 0, 76).y, s = noVaso('separador_oleo', 0, 202).y;
    const saida = h ? [CONEXAO.descarga] : [p(EIXO, semi.y), p(EIXO, Y_SEMI)], nivel = h ? CONEXAO.descarga.y : Y_SEMI;
    const passa = pecas.separadorOleo ? [p(X_ENTRA[i], nivel), p(X_ENTRA[i], e), p(X_SEPARADOR, e), p(X_SEPARADOR, s), p(X_SAI[i], s)] : [p(X_SAI[i], nivel)];
    return [...saida, ...passa, p(X_SAI[i], Y_DESCARGA), p(X_DESCARGA, Y_DESCARGA), p(X_DESCARGA, ALTURAS.condensador[0]), p(co.x, ALTURAS.condensador[0])];
  }
  function succaoDe(h: boolean): readonly Ponto[] {
    const fim = h ? CONEXAO.succao : p(EIXO, semi.y + semi.h), desce = [p(ev.x, ALTURAS.evaporador[4]), p(X_SUCCAO, ALTURAS.evaporador[4])];
    const chega = (x: number) => (h ? [p(x, CONEXAO.succao.y), fim] : [p(x, CHAO - 38), p(EIXO, CHAO - 38), fim]);
    if (!pecas.acumuladorSuccao) return [...desce, ...chega(X_SUCCAO)];
    const volta = X_VOLTA[h ? 0 : 1], xSai = noVaso('acumulador', 40, 0).x;
    return [...desce, p(X_SUCCAO, CHAO - 71), p(xSai, CHAO - 71), p(xSai, Y_ACUMULADOR), p(volta, Y_ACUMULADOR), ...chega(volta)];
  }

  const X_DEGRAU = co.x + co.w + 24, Y_ENTRA = MEIO - entra * kTanque;
  function montarTracado(h: boolean): Tracado {
    const base = b.tracadoDe(h);
    const serpentina = (id: 'evaporador' | 'condensador') => base.pontos.filter((q) => q.trecho === id).map((q) => p(q.x + levou[id].x, q.y + levou[id].y));
    const trechos: readonly (readonly [Trecho, readonly Ponto[]])[] = [
      ['descarga', descargaDe(h)], ['condensador', serpentina('condensador')],
      ['linha_liquido', [p(co.x + co.w, ALTURAS.condensador[4]), p(X_DEGRAU, ALTURAS.condensador[4]), p(X_DEGRAU, Y_ENTRA), p(X_TANQUE, Y_ENTRA), p(X_TANQUE, Y), FILTRO]],
      ['linha_liquido_apos_filtro', [FILTRO, p(X_LIQUIDO, Y), p(X_LIQUIDO, VALVULA.baixo), p(V.x, VALVULA.baixo), V]],
      ['linha_bifasica', [V, p(ev.x + ev.w, V.y)]], ['evaporador', serpentina('evaporador')], ['succao', succaoDe(h)],
    ];
    const pontos: PontoTracado[] = [], faixa = {} as Record<Trecho, readonly [number, number]>;
    let l = 0;
    for (const [trecho, lista] of trechos) {
      const inicio = l;
      lista.forEach((q, i) => {
        if (i === 0) { pontos.push({ ...q, l, trecho }); return; }
        const de = lista[i - 1], d = Math.hypot(q.x - de.x, q.y - de.y), n = Math.max(1, Math.ceil(d / 24 - 1e-6));
        for (let k = 1; k <= n; k++) pontos.push({ x: de.x + ((q.x - de.x) * k) / n, y: de.y + ((q.y - de.y) * k) / n, l: l + (d * k) / n, trecho });
        l += d;
      });
      faixa[trecho] = Object.freeze([inicio, l] as const);
    }
    const curvas = base.curvas.map((c) => {
      const d = levou[c.trecho as 'evaporador' | 'condensador'], dl = faixa[c.trecho][0] - base.faixa[c.trecho][0];
      return Object.freeze({ ...c, x: c.x + d.x, y: c.y + d.y, l0: c.l0 + dl, l1: c.l1 + dl });
    });
    return Object.freeze({ curvas: Object.freeze(curvas), pontos: Object.freeze(pontos.map((x) => Object.freeze(x))), total: l, faixa: Object.freeze(faixa) });
  }
  const TRACADO_HERMETICO = montarTracado(true), TRACADO_SEMI = montarTracado(false);
  const tracadoDe = (h: boolean): Tracado => (h ? TRACADO_HERMETICO : TRACADO_SEMI);

  const pressostatosDe: ArranjoVulkan['pressostatosDe'] = (h) => {
    const base = b.pressostatosDe(h);
    const por = (q: typeof base.kp5, x: number, y: number) => {
      const dx = x - q.tubo.x, dy = y - q.tubo.y;
      return Object.freeze({ ...q, tubo: p(x, y), lugar: p(q.lugar.x + dx, q.lugar.y + dy), caixa: ret(q.caixa.x + dx, q.caixa.y + dy, q.caixa.w, q.caixa.h) });
    };
    return Object.freeze({ kp5: por(base.kp5, 1230, Y_DESCARGA), acb: por(base.acb, h ? 1220 : 1100, h ? CONEXAO.descarga.y : Y_SEMI) });
  };
  const pressostatoDe: ArranjoVulkan['pressostatoDe'] = (id, h) => {
    if (id === 'pressostato_alta') return { caixa: pressostatosDe(h).kp5.caixa, tomada: [] };
    const y = pecas.acumuladorSuccao ? Y_ACUMULADOR : h ? CONEXAO.succao.y : CHAO - 106, x = 320;
    return { caixa: ret(x - 28, y + (h || pecas.acumuladorSuccao ? 55 : -123), 56, 68), tomada: h || pecas.acumuladorSuccao ? [p(x, y + 55), p(x, y)] : [p(x, y - 55), p(x, CHAO - 38)] };
  };

  const setasDe = (h: boolean): readonly Ponto[] => [
    p(X_SUCCAO, 1050), p(X_SUCCAO, CHAO - 480), p(X_DESCARGA, MEIO + 40), p(700, Y_DESCARGA), p(X_LIQUIDO, (Y_SOLENOIDE + 122 + Y) / 2),
    ...(h || pecas.separadorOleo ? [p(X_SAI[h ? 0 : 1], CHAO - 440)] : []), ...(h ? [p(1400, CHAO - 135)] : [p(1240, Y_SEMI)]),
    ...(pecas.acumuladorSuccao ? [p(X_VOLTA[h ? 0 : 1], CHAO - 450)] : []), ...(h ? [] : [p(640, CHAO - 38)]),
  ];

  const sondasDe = (h: boolean): readonly SondaEscala[] => {
    const xAlta = X_SAI[h ? 0 : 1], volta = X_VOLTA[h ? 0 : 1];
    const lugar: Readonly<Record<SondaEscala['id'], readonly [readonly Ponto[], Ponto]>> = {
      SH: [[p(X_SUCCAO, 760)], p(X_SUCCAO + 135, 760)],
      PB: pecas.acumuladorSuccao ? [[p(volta, CHAO - (h ? 345 : 400))], h ? p(volta - 160, CHAO - 345) : p(volta + 150, CHAO - 400)]
        : [[p(X_SUCCAO, CHAO - 400)], p(X_SUCCAO + 200, CHAO - 400)],
      PA: [[p(xAlta, Y_DESCARGA + 85)], p(xAlta + 170, Y_DESCARGA + 85)],
      SC: [[p(X_DEGRAU, (ALTURAS.condensador[4] + Y_ENTRA) / 2)], p(X_DEGRAU, MEIO + 75)],
      DT: [[p(naPeca(-26), Y), p(naPeca(139.7), Y)], p(naPeca(62), Y - 100)],
    };
    return b.sondasDe(h).map((s) => ({ ...s, contatos: lugar[s.id][0], etiqueta: lugar[s.id][1] }));
  };

  const arranjo = {
    ...b, EIXO, CHAO, CORPO, ALTURAS, CENTROS_VENTILADOR, CONEXAO, X_LIQUIDO, Y_SOLENOIDE, Y_EQUALIZADOR, TRACADO_HERMETICO, TRACADO_SEMI,
    // As contas que partem do chão ou do eixo do arranjo deitado (cenaEscala.ts) valem aqui com estes dois
    anda: EIXO - (b.EIXO - b.anda), dy: b.CHAO + b.dy - CHAO,
    MUNDO: Object.freeze({ largura: LARGURA, altura: CHAO + 90 }), PESCADOR, LINHA_LIQUIDO, FILTRO, VISOR, VALVULA, BULBO, SOLENOIDE,
    VASOS, noVaso, caixaDoVaso, pressostatoDe, pressostatosDe, tubosFinosDe, tracadoDe, setasDe, sondasDe,
  };

  type Lugar = Pick<RotuloEscala, 'x' | 'y' | 'lado'> & Partial<Pick<RotuloEscala, 'k' | 'texto' | 'medida'>>;
  function rotulosDe(e: CircuitDiagramState, h: boolean, linha: PlanoLinha): readonly RotuloEscala[] {
    const { kp5, acb } = pressostatosDe(h), acu = caixaDoVaso('acumulador'), cartucho = linha.expansao.cartucho;
    const onde: Readonly<Record<string, Lugar>> = {
      Evaporadora: { x: ev.x + ev.w / 2, y: ev.y - 50, lado: 'center', k: 0.95 },
      VET: { x: 1725, y: V.y - 135, lado: 'right', k: 0.85, ...(cartucho ? { medida: `orifício ${cartucho}` } : {}) },
      Bulbo: { x: 150, y: BULBO.zero.y - 85, lado: 'center', k: 0.75 },
      Solenoide: { x: X_LIQUIDO - 162, y: Y_SOLENOIDE, lado: 'right', k: 0.9 },
      'Filtro secador': { x: FILTRO.x + 32, y: Y + 92, lado: 'center', k: 0.8 }, Visor: { x: VISOR.x, y: Y + 70, lado: 'center', k: 0.8 },
      Condensador: { x: co.x + co.w / 2, y: co.y - 50, lado: 'center', k: 0.95 }, 'Ventilador parado': { x: co.x + co.w / 2, y: co.y - 112, lado: 'center', k: 0.8 },
      Tanque: { x: X_TANQUE + 115, y: MEIO - 200, lado: 'left', k: 0.85, texto: 'Tanque de líquido', medida: '47 cm' },
      Compressor: h ? { x: EIXO, y: CHAO - 480, lado: 'center', k: 0.9 } : { x: semi.x + semi.w + 28, y: CHAO - 330, lado: 'left', k: 0.9 },
      'medida a confirmar': { x: semi.x + semi.w + 28, y: CHAO - 272, lado: 'left', k: 0.62 },
    };
    const r: RotuloEscala[] = rotulosEscala(e, h, linha, arranjo).flatMap((q) => (onde[q.texto] ? [{ ...q, ...onde[q.texto] }] : []));
    if (linha.pecas.some((q) => q.id === 'pressostato_alta')) {
      r.push({ texto: 'KP5', x: kp5.caixa.x + kp5.caixa.w + 16, y: kp5.caixa.y + 62, lado: 'left', k: 0.78 },
        { texto: 'ACB', x: acb.caixa.x + acb.caixa.w + 14, y: acb.caixa.y + 46, lado: 'left', k: 0.78 });
    }
    if (pecas.separadorOleo) r.push({ texto: 'Separador', x: X_SEPARADOR, y: caixaDoVaso('separador_oleo').y - 34, lado: 'center', k: 0.8 });
    if (pecas.acumuladorSuccao) r.push({ texto: 'Acumulador', x: acu.x + acu.w + 14, y: CHAO - 150, lado: 'left', k: 0.75 });
    return r;
  }

  return Object.freeze({ ...arranjo, ...alvosDoArranjo(arranjo, pecas, true), rotulosDe });
}
