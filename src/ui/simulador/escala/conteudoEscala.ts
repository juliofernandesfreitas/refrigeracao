/**
 * O que a tela em escala mostra, em milímetros e sem desenhar nada: estado do fluido ao longo do caminho, onde se
 * toca, alertas e textos. O Canvas 2D (telaEscala.ts) e o Vulkan (native/cenaEscala.ts) leem daqui.
 */
import {
  circuitPathSampler, compressor, type CircuitDiagramState, type ComponenteCircuito, type DiagnosticScenario,
} from '../../../core/simulador';
import { expandir, ret, type Ponto, type Retangulo } from '../canvas/desenho';
import { planoCompressor, type PlanoCompressor } from '../canvas/CompressorRenderer';
import type { IdPeca, PlanoLinha } from '../canvas/LineComponentsRenderer';
import { fatorVelocidade, type IdAlvo } from '../canvas/RefrigerationCanvas';
import { TOKENS_ESCURO, codigoFase, corDoAlerta, textoDoSelo, zonaTermica } from '../canvas/SimulatorColorTokens';
import type { AlvoToque } from '../canvas/ZoomSuave';
import {
  ALTURAS, EIXO_COMPRESSOR, PECAS, REAL, Y_EQUALIZADOR, sNoTrecho, trechoEm, type ArranjoEscala, type SondaEscala, type Tracado, type Trecho,
} from './arranjoEscala';
import { MEDIDAS } from './medidas';
import { limitar } from './mtz80/cinematica';

const T = TOKENS_ESCURO;
/** Passo da tabela do caminho (mm). */
export const PASSO = 8;
/** Vapor da descarga, em mm/s na velocidade natural: comprimido para o olho acompanhar (ilustrativo). */
const VELOCIDADE_VAPOR = 900;
export const LARGURA_TUBO: Readonly<Record<Trecho, number>> = Object.freeze({
  descarga: 36, condensador: 36, linha_liquido: 30, linha_liquido_apos_filtro: 30, linha_bifasica: 30, evaporador: 36, succao: 40,
});
export const TRECHOS = Object.keys(LARGURA_TUBO) as Trecho[];
/** Parte da largura do tubo que mostra o fluido. */
export const NUCLEO = 0.58;

/** Caminho em passos iguais, com o estado do fluido em cada ponto. */
export interface Tabela {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly dx: Float32Array;
  readonly dy: Float32Array;
  readonly trecho: Uint8Array;
  readonly s: Float32Array;
  readonly fase: Uint8Array;
  readonly titulo: Float32Array;
  readonly velocidade: Float32Array;
}

export function montarTabela(t: Tracado): Tabela {
  const n = Math.floor(t.total / PASSO), f = () => new Float32Array(n);
  const tab: Tabela = { n, x: f(), y: f(), dx: f(), dy: f(), trecho: new Uint8Array(n), s: f(), fase: new Uint8Array(n), titulo: f(), velocidade: f() };
  let k = 0;
  for (let i = 0; i < n; i++) {
    const l = (i + 0.5) * PASSO;
    while (k + 2 < t.pontos.length && t.pontos[k + 1].l <= l) k++;
    const a = t.pontos[k], b = t.pontos[k + 1], d = Math.max(1e-6, b.l - a.l), u = limitar((l - a.l) / d);
    tab.x[i] = a.x + (b.x - a.x) * u;
    tab.y[i] = a.y + (b.y - a.y) * u;
    tab.dx[i] = (b.x - a.x) / d;
    tab.dy[i] = (b.y - a.y) / d;
    const nome = trechoEm(t, l);
    tab.trecho[i] = TRECHOS.indexOf(nome);
    tab.s[i] = sNoTrecho(t, nome, l);
  }
  return tab;
}

/** Estado físico, título e velocidade do fluido em cada passo do caminho, como a BCCT responde. */
export function preencherTabela(t: Tabela, cen: DiagnosticScenario, tempo: number, soEvaporador = false): void {
  const ev = TRECHOS.indexOf('evaporador');
  for (let i = 0; i < t.n; i++) {
    if (soEvaporador && t.trecho[i] !== ev) continue;
    const e = circuitPathSampler.amostrar(t.s[i], cen, tempo).estado;
    t.fase[i] = codigoFase(e.fase);
    t.titulo[i] = e.titulo;
    t.velocidade[i] = VELOCIDADE_VAPOR * fatorVelocidade(t.fase[i], e.titulo);
  }
}

/** Trechos retos do caminho de uma linha, como caixas em volta do tubo. */
export function caixasDaLinha(t: Tracado, trechos: readonly Trecho[], folga: number): readonly Retangulo[] {
  const saida: Retangulo[] = [], pts = t.pontos.filter((p) => trechos.includes(p.trecho));
  let ini = 0;
  for (let i = 1; i <= pts.length; i++) {
    const p = pts[i], a = pts[ini], b = pts[i - 1];
    const segue = p && ((Math.abs(p.x - a.x) < 0.5 && Math.abs(b.x - a.x) < 0.5) || (Math.abs(p.y - a.y) < 0.5 && Math.abs(b.y - a.y) < 0.5));
    if (segue) continue;
    if (Math.hypot(b.x - a.x, b.y - a.y) > 1) {
      saida.push(ret(Math.min(a.x, b.x) - folga, Math.min(a.y, b.y) - folga, Math.abs(b.x - a.x) + 2 * folga, Math.abs(b.y - a.y) + 2 * folga));
    }
    ini = i - 1;
  }
  return Object.freeze(saida);
}

export interface RotuloEscala { readonly texto: string; readonly medida?: string; readonly x: number; readonly y: number; readonly lado: 'left' | 'center' | 'right'; readonly k: number }

export interface AlertaEscala {
  readonly caixas: readonly Retangulo[];
  readonly cor: string;
  readonly corSelo: string;
  readonly largura: number;
  readonly traco: number[];
  readonly velocidade: number;
}

/** Onde as setas do sentido ficam (o sentido vem do próprio caminho). */
export function setasDe(hermetico: boolean, a: ArranjoEscala = REAL): readonly Ponto[] {
  const { dy, X_LIQUIDO: x, k } = a, linha = [{ x, y: 440 }, { x, y: 1320 - dy }];
  return hermetico
    ? [{ x: 200, y: 1190 - dy }, { x: 560, y: a.CONEXAO.succao.y }, { x: 1200, y: k < 1 ? 1418 - dy : 1060 }, ...linha]
    : [{ x: 200, y: 1250 - dy }, { x: 640, y: a.CHAO - 38 }, { x: 1040, y: a.Y_DESCARGA_SEMI }, ...linha];
}

const n2 = (mm: number) => (mm / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Capilar do bulbo e, com equalização externa, o tubo até a sucção depois do bulbo. */
export function tubosFinosEscala(linha: PlanoLinha): readonly (readonly Ponto[])[] {
  const y = ALTURAS.evaporador[0], em = (ps: readonly (readonly [number, number])[]) => ps.map(([px, py]) => ({ x: px, y: py }));
  const capilar = em([[2960, y - 55], [2960, 130], [2790, 130], [2790, 815], [172, 815], [172, 800]]);
  return linha.expansao.equalizacao === 'EXTERNAL'
    ? [capilar, em([[2945, y - 37], [2830, y - 37], [2830, Y_EQUALIZADOR], [200, Y_EQUALIZADOR]])] : [capilar];
}

export const tracadoDe = (hermetico: boolean, a: ArranjoEscala = REAL): Tracado => (hermetico ? a.TRACADO_HERMETICO : a.TRACADO_SEMI);
const tem = (linha: PlanoLinha, id: IdPeca) => linha.pecas.some((p) => p.id === id);

/** Onde se toca, e em quê. */
export function alvosEscala(hermetico: boolean, linha: PlanoLinha, sondas: readonly SondaEscala[], { CORPO, PECAS, ...resto }: ArranjoEscala = REAL): readonly AlvoToque[] {
  const a: AlvoToque[] = [], por = (id: IdAlvo, caixa: Retangulo) => a.push({ id, caixa }), t = hermetico ? resto.TRACADO_HERMETICO : resto.TRACADO_SEMI;
  por('compressor', hermetico ? CORPO.hermetico : CORPO.semi);
  por('condensador', CORPO.condensador);
  por('evaporador', CORPO.evaporador);
  for (const p of linha.pecas) {
    if (p.id === 'tanque_liquido') por(p.id, CORPO.tanque);
    else if (p.id in PECAS) por(p.id, PECAS[p.id as keyof typeof PECAS]);
  }
  por('bulbo', PECAS.bulbo);
  for (const c of caixasDaLinha(t, ['descarga'], 26)) por('linha_descarga', c);
  for (const c of caixasDaLinha(t, ['succao'], 26)) por('linha_succao', c);
  for (const c of caixasDaLinha(t, ['linha_liquido', 'linha_liquido_apos_filtro'], 24)) por('linha_liquido', c);
  for (const s of sondas) por(`sonda_${s.id}`, ret(s.etiqueta.x - 70, s.etiqueta.y - 40, 140, 80));
  return Object.freeze(a);
}

function caixasDoComponente(c: ComponenteCircuito, t: Tracado, alvos: readonly AlvoToque[]): readonly Retangulo[] {
  if (c === 'linha_descarga') return caixasDaLinha(t, ['descarga'], 34);
  if (c === 'linha_succao') return caixasDaLinha(t, ['succao'], 36);
  return alvos.filter((a) => a.id === c).map((a) => expandir(a.caixa, 18));
}

export function alertasEscala(e: CircuitDiagramState, hermetico: boolean, alvos: readonly AlvoToque[], a: ArranjoEscala = REAL): readonly AlertaEscala[] {
  return e.destaques.map((d) => {
    const zona = zonaTermica(d.componente, e.efeitos), critico = d.nivel === 'critico' && !d.secundario;
    return {
      caixas: caixasDoComponente(d.componente, tracadoDe(hermetico, a), alvos), cor: corDoAlerta(T, zona), corSelo: textoDoSelo(T, zona),
      largura: d.secundario ? 6 : critico ? 11 : 8, traco: critico ? [36, 20] : [24, 18], velocidade: critico ? 130 : 70,
    };
  }).filter((x) => x.caixas.length > 0);
}

export function rotulosEscala(e: CircuitDiagramState, hermetico: boolean, linha: PlanoLinha, a: ArranjoEscala = REAL): readonly RotuloEscala[] {
  const r: RotuloEscala[] = [], por = (texto: string, x: number, y: number, lado: RotuloEscala['lado'] = 'left', medida?: string, k = 1.04) => r.push({ texto, x, y, lado, medida, k });
  const { k: reducao, dx, dy } = a, { evaporador: ev, condensador: co, hermetico: he, semi } = a.CORPO, menor = reducao < 1;
  const parado = e.cenario.id === 'CONDENSADOR_SUJO';
  por('Evaporadora', 380, 895 - dy, 'left', `${n2(MEDIDAS.evaporador.largura)} m`);
  const [xc, yc] = menor ? [co.x + 20, co.y - 48] : [co.x + co.w + 30, 905];
  por('Condensador', xc, yc, 'left', `${n2(MEDIDAS.condensador.largura)} m`);
  if (parado) por('Ventilador parado', xc, menor ? yc - 70 : 980, 'left', undefined, 0.86);
  if (hermetico) por('Compressor', EIXO_COMPRESSOR - (menor ? 105 : 0), he.y - 58, 'center', `${Math.round(he.h / 10)} cm`);
  else {
    por('Compressor', semi.x - 45, semi.y + 130, 'right');
    por('medida a confirmar', semi.x - 45, semi.y + 200, 'right', undefined, 0.8);
  }
  if (tem(linha, 'tanque_liquido')) por('Tanque', 2950 - dx, 1282 - dy, 'center');
  if (tem(linha, 'filtro_secador')) por('Filtro secador', 3275 - dx, 1130 - dy, 'right');
  if (tem(linha, 'visor_liquido')) por('Visor', 3310 - dx, 900 - dy, 'right');
  if (tem(linha, 'solenoide')) por('Solenoide', 3280 - dx, a.Y_SOLENOIDE, 'right');
  por('VET', 2985 - dx, 345, 'center');
  por('Bulbo', 140, 765 - dy, 'right', undefined, 0.8);
  if (tem(linha, 'pressostato_alta')) {
    if (hermetico) por('Pressostatos', 420, 1446 - dy, 'center', undefined, 0.9); else por('Pressostatos', 462, 1367 - dy, 'left', undefined, 0.8);
  }
  return r;
}

/** O semi-hermético em corte. A descarga quente já ganha a caixa de alerta da tela: a borda colorida do corte repetiria o aviso. */
export function planoSemi(estado: CircuitDiagramState): PlanoCompressor {
  return planoCompressor(compressor('alternativo', 'semi_hermetico'), estado.efeitos.filter((e) => e !== 'descarga_quente'));
}
