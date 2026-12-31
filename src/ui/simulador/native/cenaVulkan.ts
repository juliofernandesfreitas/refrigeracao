/**
 * Cena do simulador em Vulkan (V0.2): a lista de formas e rótulos que o motor nativo desenha.
 *
 * Toda a informação de refrigeração vem pronta da BCCT (CircuitDiagramState e CircuitPathSampler) e das
 * funções plano*() do Canvas 2D: mesmas posições, cores, velocidades e alertas. O nativo não calcula nada.
 *
 * Formato binário RSC1 (little-endian), lido por native/vk_engine/render2d/cena.hpp:
 *   "RSC1" u32 versão | f32 largura altura | f32 fundo[4] halo[4] | f32 períodoPulso
 *   f32 huntingFim huntingAmplitude huntingPeríodo | f32 tempoVolta | f32 aproxima ao tocar (0 ou 1)
 *   u32 nFormas nRótulos nPartes nÁreas nMovimentos
 *   formas:     32 f32 cada (g[4] tipo raio borda marcas cor[4] cor2[4] tau[2] f[2]
 *                            p[4] movimento escalaMovimento pivô[2] material hachura parte reservado)
 *   rótulos:    f32 x y tamanho âncora[2] | u32 alinhamento (+256 = com halo, +512 = tamanho fixo na tela, em volta da
 *               âncora, +1024 = só de longe) | f32 cor[4] | u32 n | UTF-8 alinhado a 4
 *   partes:     u32 n | UTF-8 alinhado a 4 (identificador do modelo técnico)
 *   áreas:      u32 parte | f32 x y largura altura
 *   movimentos: u32 nível de fidelidade | 128 quadros x 8 f32 (src/mecanismos)
 *   imagens:    u32 n | nome do atlas em assets/cenas, UTF-8 alinhado a 4 (vazio = cena sem imagens)
 *   compressor: u32 há? | f32 x do eixo, y da base, unidades por mm | f32 cor[3] da sucção, da compressão e da descarga
 *               u32 formas atrás dele | u32 parte | 11 recortes x f32[4] (mecanismo.hpp)
 */
import { AMOSTRAS, CANAIS, type Movimento } from '../../../mecanismos';
import type { NivelFidelidade } from '../../../modelo-tecnico';
import {
  GEOMETRIA, circuitPathSampler,
  type AcessoriosComerciais, type CircuitDiagramState, type ComponenteCircuito, type FaseFluido, type PipeSegment,
} from '../../../core/simulador';
import { LARGURA, type Ponto, type Retangulo } from '../canvas/desenho';
import {
  TRECHOS_GEADA, planoGeada, planoSerpentina,
} from '../canvas/SerpentineRenderer';
import { CAIXAS, planoLinha, type IdPeca, type PlanoLinha } from '../canvas/LineComponentsRenderer';
import { planoCompressor, type PlanoCompressor } from '../canvas/CompressorRenderer';
import {
  VELOCIDADE_BASE, caixasDoComponente, fatorVelocidade, montarAlertas, montarAlvos, type IdAlvo,
} from '../canvas/RefrigerationCanvas';
import { elementoDoAlvo } from '../canvas/alvosDoModelo';
import {
  codigoFase, indiceCorFluido, paletaFluido, tokensDoTema,
  type PaletaFluido, type SimulatorColorTokens, type TemaCanvas,
} from '../canvas/SimulatorColorTokens';
import { expandir, ret } from '../canvas/desenho';
import {
  FORMA, MARCA, MATERIAL, Pintor, ampliar, corRgba,
  type Alinhamento, type AreaCena, type Cor, type FormaCena, type Grupo, type RotuloCena,
} from './pintorCena';
import {
  arranjoDe, deslocamentoDaPeca, grupoDaPeca, grupoDasLinhas, type Arranjo, type Orientacao,
} from './arranjoCena';
import {
  CAIXA_CORTE, ORIGEM_COMPRESSOR, desenharCompressorEmCorte, desenharEvaporador, desenharFrenteCondensador,
  desenharGabineteCondensador, temCorte,
} from './equipamentosCena';

export const VERSAO_CENA = 4;
/** Os mesmos limites do decodificador nativo. */
export const CENA_MAX_FORMAS = 8000;
export const CENA_MAX_ROTULOS = 200;
export const CENA_MAX_PARTES = 200;
export const CENA_MAX_AREAS = 200;
export const CENA_MAX_MOVIMENTOS = 64;

export { FORMA, MARCA, MATERIAL, corRgba };
export type { Alinhamento, AreaCena, Cor, FormaCena, RotuloCena, Orientacao };

export interface CenaVulkan {
  readonly largura: number;
  readonly altura: number;
  readonly fundo: Cor;
  readonly halo: Cor;
  readonly periodoPulso: number;
  readonly tempoVolta: number;
  readonly hunting: { readonly fim: number; readonly amplitude: number; readonly periodoS: number } | null;
  readonly formas: readonly FormaCena[];
  readonly rotulos: readonly RotuloCena[];
  /** Identificadores do modelo técnico; formas e áreas apontam para eles (índice a partir de 1). */
  readonly partes: readonly string[];
  readonly areas: readonly AreaCena[];
  readonly movimentos: readonly Movimento[];
  /** Cena em escala: tocar numa peça leva a câmera até ela, e o fluido segue o ritmo do compressor. */
  readonly aproxima?: boolean;
  /** Imagens do APK (assets/cenas/<nome>.webp) que as formas IMAGEM e o compressor usam. */
  readonly atlas?: string;
  readonly compressorAnimado?: CompressorAnimado;
}

/** Compressor hermético em movimento, que o motor nativo desenha quadro a quadro (mecanismo.hpp). */
export interface CompressorAnimado {
  readonly eixo: number;
  readonly base: number;
  /** Unidades do mundo por milímetro. */
  readonly escala: number;
  readonly cores: { readonly succao: Cor; readonly compressao: Cor; readonly descarga: Cor };
  /** Quantas formas da cena ficam atrás dele. */
  readonly formasAtras: number;
  readonly parte: number;
  /** Na ordem de MechanismPicture: fundo, giro, barra, p1a, p1b, p2a, p2b, b1cabeca, b1haste, b2cabeca, b2haste. */
  readonly recortes: readonly (readonly [number, number, number, number])[];
}

const SEM_COR: Cor = [0, 0, 0, 0];
const PI = Math.PI;

// ── Tubos e fluido ──────────────────────────────────────────────────────────

/** Cortes do trajeto: bordas dos trechos e subdivisão onde o tubo vira (cantos e curvas em U). */
function cortesDoTrajeto(): number[] {
  const base = new Set<number>([0, 1]);
  for (const t of circuitPathSampler.trechos) { base.add(t.sInicio); base.add(t.sFim); }
  for (let i = 1; i < 200; i++) base.add(i / 200);
  const ordenados = [...base].sort((a, b) => a - b);
  const saida: number[] = [ordenados[0]];
  const virou = (a: number, b: number) => {
    const p = circuitPathSampler.posicao(a + (b - a) * 1e-3).tangente;
    const q = circuitPathSampler.posicao(b - (b - a) * 1e-3).tangente;
    return p.x * q.x + p.y * q.y < Math.cos((12 * PI) / 180);
  };
  const dividir = (a: number, b: number) => {
    if (b - a > 4e-4 && virou(a, b)) { const m = (a + b) / 2; dividir(a, m); dividir(m, b); }
    else saida.push(b);
  };
  for (let i = 1; i < ordenados.length; i++) if (ordenados[i] - saida[saida.length - 1] > 1e-9) dividir(saida[saida.length - 1], ordenados[i]);
  return saida;
}

interface Trecho {
  readonly a: Ponto;
  readonly b: Ponto;
  readonly meio: number;
  readonly fase: FaseFluido;
  readonly titulo: number;
  readonly tau: readonly [number, number];
  readonly compressor: boolean;
  /** Linha ou trocador do modelo técnico a que o pedaço pertence. */
  readonly parte: string;
}

function parteDoSegmento(s: PipeSegment): string {
  if (s === 'compressor') return 'compressor';
  if (s === 'descarga') return 'linha_descarga';
  if (s === 'succao') return 'linha_succao';
  if (s === 'linha_bifasica') return 'linha_bifasica';
  if (s.startsWith('condensador')) return 'condensador';
  return s.startsWith('evaporador') ? 'evaporador' : 'linha_liquido';
}

/** Trechos curtos do circuito com o estado do fluido e o tempo de trânsito (mesma velocidade do Canvas). */
function trechosDoCircuito(estado: CircuitDiagramState): readonly Trecho[] {
  const cortes = cortesDoTrajeto();
  const saida: Trecho[] = [];
  let tau = 0;
  for (let i = 1; i < cortes.length; i++) {
    const s0 = cortes[i - 1], s1 = cortes[i], meio = (s0 + s1) / 2;
    const am = circuitPathSampler.amostrar(meio, estado.cenario);
    const a = circuitPathSampler.posicao(s0), b = circuitPathSampler.posicao(s1 >= 1 ? 1 - 1e-9 : s1);
    const dt = (s1 - s0) / (VELOCIDADE_BASE * fatorVelocidade(codigoFase(am.estado.fase), am.estado.titulo));
    saida.push({
      a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, meio,
      fase: am.estado.fase, titulo: am.estado.titulo,
      tau: [tau, tau + dt], compressor: am.segmento === 'compressor', parte: parteDoSegmento(am.segmento),
    });
    tau += dt;
  }
  return saida;
}

function desenharTubos(p: Pintor, estado: CircuitDiagramState, trechos: readonly Trecho[], t: SimulatorColorTokens, paleta: PaletaFluido) {
  const tubos = trechos.filter((x) => !x.compressor);
  for (const x of tubos) p.identificar(x.parte, () => p.linha(x.a.x, x.a.y, x.b.x, x.b.y, LARGURA.parede, t.tuboParede));

  const perfil = estado.cenario.perfil;
  const hunting = perfil.oscilacao !== null && perfil.oscilacao !== undefined;
  for (const x of tubos) {
    const corDe = (fase: FaseFluido, titulo: number) => paleta.nucleo[indiceCorFluido(codigoFase(fase), titulo)];
    const evap = circuitPathSampler.fracaoNoTrocador(x.meio);
    let cor = corDe(x.fase, x.titulo), cor2: Cor = SEM_COR, marcas = MARCA.FLUXO, f: [number, number] = [0, 0];
    if (hunting && evap?.trocador === 'evaporador') {
      const x0 = perfil.tituloEntradaEvaporador;
      cor = corDe('bifasico_evaporando', x0 + (1 - x0) * Math.min(1, evap.fracao / perfil.fimEvaporacao));
      cor2 = corRgba(corDe('vapor_superaquecido_baixa', 1));
      marcas |= MARCA.HUNTING;
      f = [evap.fracao, evap.fracao];
    }
    p.identificar(x.parte, () => p.linha(x.a.x, x.a.y, x.b.x, x.b.y, LARGURA.nucleo, cor, { marcas, cor2, tau: x.tau, f }));
  }
}

// ── Peças da linha ──────────────────────────────────────────────────────────

function desenharLinha(p: Pintor, linha: PlanoLinha, t: SimulatorColorTokens, paleta: PaletaFluido, a: Arranjo) {
  const tem = (id: IdPeca) => linha.pecas.some((x) => x.id === id);
  const em = (id: IdPeca, desenhar: () => void) =>
    p.identificar(elementoDoAlvo(id).id, () => p.grupo(grupoDaPeca(a, id), desenhar));
  const linhas = (desenhar: () => void) => p.grupo(grupoDasLinhas(a), desenhar);
  const x = GEOMETRIA.xEsquerda;

  if (tem('tanque_liquido')) em('tanque_liquido', () => {
    const c = CAIXAS.tanque;
    p.peca(c, t.pecaCorpo, t.pecaBorda, 0.024);
    const alto = (c.h - 0.012) * (linha.nivelTanque ?? 0);
    p.caixa({ x: c.x + 0.006, y: c.y + c.h - 0.006 - alto, w: c.w - 0.012, h: alto }, t.fluido.liquidoAlta, 0.012);
  });
  if (tem('filtro_secador')) em('filtro_secador', () => {
    const c = CAIXAS.filtro;
    p.peca(c, t.pecaCorpo, t.pecaBorda, 0.016);
    for (const v of [0.22, 0.78]) p.linha(c.x + 0.007, c.y + c.h * v, c.x + c.w - 0.007, c.y + c.h * v, 0.004, t.pecaBorda);
    for (const [u, v] of [[0.35, 0.4], [0.65, 0.48], [0.4, 0.6], [0.6, 0.34]]) p.circulo({ x: c.x + c.w * u, y: c.y + c.h * v }, 0.004, t.textoSuave);
    if (linha.geadaFiltro) p.caixa({ x: c.x - 0.006, y: c.y - 0.006, w: c.w + 0.012, h: c.h + 0.012 }, t.geada.base, 0.02, 0.01);
  });
  const v = linha.visor;
  if (v) em('visor_liquido', () => {
    p.circulo(v.centro, v.raio, t.pecaCorpo);
    p.circulo(v.centro, v.raio, t.pecaBorda, LARGURA.contorno);
    p.circulo(v.centro, v.raioJanela, paleta.nucleo[linha.corVisor]);
    if (v.bolhas) {
      for (const [dx, dy, r] of [[-0.006, 0.004, 0.004], [0.005, -0.005, 0.0035], [0.004, 0.007, 0.003]]) {
        p.circulo({ x: v.centro.x + dx, y: v.centro.y + dy }, r, t.bolha);
      }
    }
    p.circulo({ x: v.centro.x, y: v.centro.y }, 0.0035, v.umido ? t.visorUmido : t.visorSeco);
  });
  if (tem('solenoide')) em('solenoide', () => {
    p.linha(x, GEOMETRIA.ySolenoide, CAIXAS.solenoideBobina.x + CAIXAS.solenoideBobina.w / 2, GEOMETRIA.ySolenoide, 0.008, t.pecaBorda);
    p.peca(CAIXAS.solenoideCorpo, t.pecaCorpo, t.pecaBorda);
    p.peca(CAIXAS.solenoideBobina, t.sinalEletrico, t.pecaBorda);
  });

  const e = linha.expansao;
  if (e.espiral) em('expansao', () => p.polilinha(e.espiral!, 0.008, t.tuboParede));
  p.identificar('expansao', () => linhas(() => {
    if (e.equalizador) p.polilinha(e.equalizador, LARGURA.tuboFino, t.tuboFino);
    if (e.tuboBulbo) p.polilinha(e.tuboBulbo, LARGURA.tuboFino, t.tuboFino);
    if (e.fioS2) p.polilinha(e.fioS2, LARGURA.fio, t.sinalEletrico);
  }));
  em('expansao', () => {
    if (e.corpo) p.peca(e.corpo, t.pecaCorpo, t.pecaBorda);
    if (e.cabeca) p.peca(e.cabeca, t.pecaCorpo, t.pecaBorda, 0.017);
    if (e.motorPasso) p.identificar('expansao.motor_passo', () => p.peca(e.motorPasso!, t.sinalEletrico, t.pecaBorda));
  });
  linhas(() => {
    if (e.bulbo) p.identificar('expansao.bulbo', () => p.peca(e.bulbo!, t.pecaCorpo, t.pecaBorda, 0.0075));
    if (e.sensorS2) p.identificar('expansao.sensor_s2', () => p.peca(e.sensorS2!, t.sinalEletrico, t.pecaBorda, 0.006));
  });

  if (tem('separador_oleo')) em('separador_oleo', () => p.peca(CAIXAS.separador, t.pecaCorpo, t.pecaBorda, 0.026));
  if (tem('acumulador')) em('acumulador', () => p.peca(CAIXAS.acumulador, t.pecaCorpo, t.pecaBorda, 0.026));
  for (const [id, c] of [['pressostato_alta', CAIXAS.pressostatoAlta], ['pressostato_baixa', CAIXAS.pressostatoBaixa]] as const) {
    if (!tem(id)) continue;
    // A tomada acompanha o pressostato na altura e termina na linha da direita.
    p.identificar(elementoDoAlvo(id).id, () => p.grupo(grupoDasLinhas(a, deslocamentoDaPeca(a, id)), () => {
      p.linha(c.x + c.w / 2, c.y + c.h / 2, GEOMETRIA.xDireita, c.y + c.h / 2, LARGURA.tuboFino, t.tuboFino);
    }));
    em(id, () => p.peca(c, t.pecaCorpo, t.pecaBorda));
  }
}

// ── Compressor ──────────────────────────────────────────────────────────────

function desenharCompressor(p: Pintor, c: PlanoCompressor, t: SimulatorColorTokens) {
  const k = t.compressor;
  const borda = c.descargaQuente ? t.alerta.quente : k.borda;
  p.caixa(c.caixa, t.fundo, c.construcao === 'hermetico' ? 0.05 : 0.014);
  p.peca(c.caixa, k.carcaca, borda, c.construcao === 'hermetico' ? 0.05 : 0.014);
  const oleo = c.carter.h * Math.min(1, c.nivelOleo);
  p.caixa({ x: c.carter.x, y: c.carter.y + c.carter.h - oleo, w: c.carter.w, h: oleo }, t.oleo, 0.006);
  p.peca(c.mecanismo, k.corpo, k.borda);
  if (c.motorInterno) {
    const m = c.motorInterno;
    p.peca(m, k.cobre, k.borda);
    for (let i = 1; i < 6; i++) p.linha(m.x + (m.w * i) / 6, m.y + 0.004, m.x + (m.w * i) / 6, m.y + m.h - 0.004, 0.0025, k.borda);
  }
  const a = c.centroAcionamento, r = Math.min(c.mecanismo.w, c.mecanismo.h) * 0.3;
  p.circulo(a, r, k.eixo, LARGURA.contorno);
  p.linha(a.x, a.y, a.x + r, a.y, 0.007, k.eixo, { marcas: MARCA.GIRA, f: [a.x, a.y], tau: [2 * PI * Math.min(2, c.frequencia), 0] });
  p.circulo(a, 0.005, k.borda);
  for (const q of c.parafusos) p.circulo(q, 0.004, k.borda);
  if (c.caixaEletrica) p.peca(c.caixaEletrica, k.corpo, k.borda, 0.004);
  if (c.terminal) p.peca(c.terminal, k.corpo, k.borda, 0.004);
  if (c.visorOleo) { p.circulo(c.visorOleo, 0.007, t.oleo); p.circulo(c.visorOleo, 0.007, k.borda, 0.002); }
  const d = c.acionamento;
  if (d) {
    p.linha(d.eixo[0], d.eixo[2], d.eixo[1], d.eixo[2], 0.008, k.eixo);
    p.peca(d.selo, k.corpo, k.borda, 0.003);
    p.peca(d.motor, k.corpo, k.borda);
    p.linha(d.correia.cimaMotor.x, d.correia.cimaMotor.y, d.correia.cimaCompressor.x, d.correia.cimaCompressor.y, 0.005, k.correia);
    p.linha(d.correia.baixoMotor.x, d.correia.baixoMotor.y, d.correia.baixoCompressor.x, d.correia.baixoCompressor.y, 0.005, k.correia);
    for (const roda of [d.volante, d.poliaMotor]) {
      p.circulo(roda.c, roda.r, k.eixo, 0.004);
      p.linha(roda.c.x, roda.c.y, roda.c.x + roda.r, roda.c.y, 0.004, k.eixo, { marcas: MARCA.GIRA, f: [roda.c.x, roda.c.y], tau: [7, 0] });
    }
  }
}

// ── Cena completa ───────────────────────────────────────────────────────────

/** Para onde vai o compressor no arranjo: o corte animado, ou o desenho antigo só ampliado. */
function grupoDoCompressor(a: Arranjo, compressor: PlanoCompressor): Grupo {
  const x = a.x(GEOMETRIA.xDireita);
  return temCorte(compressor)
    ? ampliar(ORIGEM_COMPRESSOR, { x, y: a.compressor.y }, a.compressor.escala)
    : ampliar({ x: GEOMETRIA.xDireita, y: 0.5 }, { x, y: 0.5 }, a.escalaPeca);
}

/** Caixa de um ponto a outro depois de um grupo. */
function levar(g: Grupo, r: Retangulo): Retangulo {
  const [x0, y0] = g.ponto(r.x, r.y), [x1, y1] = g.ponto(r.x + r.w, r.y + r.h);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Encurta, na vertical, o contorno de uma linha que entraria no desenho do compressor. */
function foraDe(r: Retangulo, corpo: Retangulo): Retangulo {
  const cruza = r.x < corpo.x + corpo.w && r.x + r.w > corpo.x && r.y < corpo.y + corpo.h && r.y + r.h > corpo.y;
  if (!cruza) return r;
  if (r.y + r.h / 2 > corpo.y + corpo.h / 2) {
    const topo = Math.max(r.y, corpo.y + corpo.h + 0.008);
    return { ...r, y: topo, h: r.y + r.h - topo };
  }
  return { ...r, h: Math.min(r.y + r.h, corpo.y - 0.008) - r.y };
}

/** Os contornos de alerta acompanham o lugar novo de cada componente. */
function caixasNoArranjo(c: ComponenteCircuito, linha: PlanoLinha, a: Arranjo, compressor: PlanoCompressor): readonly Retangulo[] {
  if (c === 'condensador' || c === 'evaporador') return [expandir(a.cascos[c], 0.01)];
  const originais = caixasDoComponente(c, linha);
  if (c === 'compressor') {
    const g = grupoDoCompressor(a, compressor);
    return temCorte(compressor) ? [expandir(levar(g, CAIXA_CORTE), 0.008)] : originais.map((r) => levar(g, r));
  }
  if (c === 'linha_descarga' || c === 'linha_succao') {
    const caixas = originais.map((r) => levar(grupoDasLinhas(a), r));
    if (!temCorte(compressor)) return caixas;
    const corpo = levar(grupoDoCompressor(a, compressor), CAIXA_CORTE);
    return caixas.map((r) => foraDe(r, corpo)).filter((r) => r.h > 0);
  }
  return originais.map((r) => levar(grupoDaPeca(a, c as IdPeca), r));
}

/**
 * As mesmas caixas que se tocam no Canvas (montarAlvos), levadas ao lugar de cada coisa nesta cena.
 * As etiquetas das sondas já entram com o desenho delas. A escolha da área é da interface (2B.3).
 */
function areasDeInteracao(p: Pintor, linha: PlanoLinha, compressor: PlanoCompressor, a: Arranjo) {
  for (const alvo of montarAlvos(linha, compressor)) {
    const c = alvo.id as IdAlvo;
    if (c.startsWith('sonda_')) continue;
    const id = elementoDoAlvo(c).id;
    const em = (g: Grupo) => p.grupo(g, () => p.area(id, alvo.caixa));
    if (c === 'condensador' || c === 'evaporador') p.area(id, a.cascos[c]);
    else if (c === 'compressor') {
      const g = grupoDoCompressor(a, compressor);
      p.area(id, levar(g, temCorte(compressor) ? CAIXA_CORTE : alvo.caixa));
    } else if (c === 'linha_descarga' || c === 'linha_succao' || c === 'linha_liquido') em(grupoDasLinhas(a));
    else if (c === 'bulbo' || c === 'sensor_s2') em(grupoDasLinhas(a));
    else em(grupoDaPeca(a, c as IdPeca));
  }
}

export function montarCenaVulkan(estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null,
  tema: TemaCanvas, orientacao: Orientacao = 'retrato'): CenaVulkan {
  const a = arranjoDe(orientacao);
  const t = tokensDoTema(tema);
  const paleta = paletaFluido(t);
  const p = new Pintor(a.letra);
  const condensador = planoSerpentina('condensador', estado.cenario);
  const evaporador = planoSerpentina('evaporador', estado.cenario);
  const linha = planoLinha(estado, acessorios);
  const compressor = planoCompressor(estado.compressor, estado.efeitos);
  const trechos = trechosDoCircuito(estado);
  const xDireita = a.x(GEOMETRIA.xDireita);
  const linhas = grupoDasLinhas(a);

  p.identificar('condensador', () => desenharGabineteCondensador(p, a.cascos.condensador, condensador, t));
  p.identificar('evaporador', () => desenharEvaporador(p, a.cascos.evaporador, evaporador, t, xDireita - 0.02));
  p.grupo(linhas, () => desenharTubos(p, estado, trechos, t, paleta));
  p.identificar('condensador', () => desenharFrenteCondensador(p, a.cascos.condensador, condensador, t, xDireita - 0.02));

  const geada = planoGeada(estado.efeitos);
  p.grupo(linhas, () => {
    if (geada.evaporadorPrimeiroPasse) {
      p.identificar('evaporador', () => p.polilinha(TRECHOS_GEADA.evaporadorPrimeiroPasse, LARGURA.parede * 1.3, t.geada.base));
    }
    if (geada.succao) p.identificar('linha_succao', () => p.polilinha(TRECHOS_GEADA.succao, LARGURA.parede * 1.3, t.geada.base));
  });

  desenharLinha(p, linha, t, paleta, a);
  const corte = temCorte(compressor);
  p.identificar('compressor', () => p.grupo(grupoDoCompressor(a, compressor), () => {
    if (corte) desenharCompressorEmCorte(p, compressor, t, paleta);
    else desenharCompressor(p, compressor, t);
  }));

  for (const alerta of montarAlertas(estado, linha, t)) {
    for (const c of caixasNoArranjo(alerta.componente, linha, a, compressor)) p.caixa(c, alerta.cor, 0.018, alerta.largura);
  }

  // Sondas: contato no tubo, haste e etiqueta.
  for (const s of linha.sondas) {
    const e = s.etiqueta;
    const noFiltro = s.contatos.length === 2;
    const g = noFiltro ? grupoDaPeca(a, 'filtro_secador') : grupoDasLinhas(a, (a.ySonda[s.texto] ?? e.y) - e.y);
    p.identificar(elementoDoAlvo(`sonda_${s.id}` as IdAlvo).id, () => p.grupo(g, () => {
      if (noFiltro) {
        const xb = e.x + 0.03, [c0, c1] = s.contatos;
        p.polilinha([c0.x, c0.y, xb, c0.y, xb, c1.y, c1.x, c1.y], LARGURA.fio, t.sonda.pino);
        p.linha(xb, e.y, e.x, e.y, LARGURA.fio, t.sonda.pino);
      } else {
        p.linha(s.contatos[0].x, s.contatos[0].y, e.x, e.y, LARGURA.fio, t.sonda.pino);
      }
      for (const c of s.contatos) p.circulo(c, 0.006, t.sonda.pino);
    }));
    const [ex, ey] = g.ponto(e.x, e.y);
    const w = (0.014 + 0.014 * s.texto.length) * a.letra, h = 0.032 * a.letra;
    const id = elementoDoAlvo(`sonda_${s.id}` as IdAlvo).id;
    p.identificar(id, () => p.caixa({ x: ex - w / 2, y: ey - h / 2, w, h }, t.sonda.etiqueta, h / 2));
    p.area(id, { x: ex - w / 2, y: ey - h / 2, w, h });
    p.rotulo(s.texto, { x: ex, y: ey }, 'center', 0.72, t.sonda.texto, false);
  }

  for (const s of [condensador, evaporador]) {
    const casco = a.cascos[s.trocador];
    const y = s.trocador === 'condensador' ? casco.y + casco.h + 0.03 : casco.y - 0.035;
    // "Condensador · ventilador parado" empilhado, palavra por linha: numa só, cobriria os rótulos vizinhos.
    const x = a.xRotuloTrocador[s.trocador];
    const [nome, situacao] = s.rotulo.split(' · ');
    p.rotulo(nome, { x, y }, 'center', 1.05, t.texto);
    situacao?.split(' ').forEach((palavra, i) => {
      // Um pouco à direita: fica no meio do vão entre os rótulos do tanque e do separador de óleo.
      p.rotulo(palavra, { x: x + 0.015, y: y + (0.031 + 0.027 * i) * a.letra }, 'center', 0.8, t.texto);
    });
  }
  for (const peca of linha.pecas) {
    const fora = a.rotuloPeca[peca.id];
    if (fora) {
      p.rotulo(peca.rotulo, fora, fora.alinhamento, 0.88, t.texto);
      continue;
    }
    const g = grupoDaPeca(a, peca.id);
    const dy = peca.id === 'expansao' ? a.dyRotuloExpansao : 0;
    const [rx, ry] = g.ponto(peca.rotuloPos.x, peca.rotuloPos.y);
    p.rotulo(peca.rotulo, { x: rx, y: ry + dy }, peca.alinhamento, 0.88, t.texto);
    if (peca.id === 'expansao' && linha.expansao.rotulo2) {
      const [sx, sy] = g.ponto(peca.rotuloPos.x, peca.rotuloPos.y + 0.03);
      p.rotulo(linha.expansao.rotulo2, { x: sx, y: sy + dy }, peca.alinhamento, 0.76, t.textoSuave);
    }
  }
  const succao = linha.expansao.rotuloSuccao;
  if (succao) p.grupo(linhas, () => p.rotulo(succao.texto, succao.pos, 'center', 0.7, t.textoSuave));
  if (corte) {
    const esquerda = xDireita + (CAIXA_CORTE.x - ORIGEM_COMPRESSOR.x) * a.compressor.escala - 0.017;
    compressor.rotulos.forEach((r, i) => {
      p.rotulo(r.texto, { x: esquerda, y: a.compressor.y + (i ? 0.018 : -0.018) * a.letra }, 'right', r.escala,
        r.suave ? t.textoSuave : t.texto);
    });
  } else {
    p.grupo(grupoDoCompressor(a, compressor), () => {
      for (const r of compressor.rotulos) p.rotulo(r.texto, r.pos, r.alinhamento, r.escala, r.suave ? t.textoSuave : t.texto);
    });
  }

  areasDeInteracao(p, linha, compressor, a);

  const volta = trechos[trechos.length - 1].tau[1];
  const perfil = estado.cenario.perfil;
  return Object.freeze({
    largura: a.largura,
    altura: a.altura,
    fundo: corRgba(t.fundo),
    halo: corRgba(t.fundo),
    periodoPulso: volta / Math.max(1, Math.round(volta / 0.8)),
    tempoVolta: volta,
    hunting: perfil.oscilacao
      ? Object.freeze({ fim: perfil.fimEvaporacao, amplitude: perfil.oscilacao.amplitude, periodoS: perfil.oscilacao.periodoS })
      : null,
    formas: p.formas,
    rotulos: p.rotulos,
    partes: p.partes,
    areas: p.areas,
    movimentos: p.movimentos,
  });
}

// ── Formato binário ─────────────────────────────────────────────────────────

const ALINHAMENTOS: Readonly<Record<Alinhamento, number>> = { left: 0, center: 1, right: 2 };
const NIVEIS: Readonly<Record<NivelFidelidade, number>> = {
  ilustrativo: 0, cinematico: 1, fisico_simplificado: 2, quantitativo_validado: 3,
};
const FLOATS_POR_FORMA = 32;
const CABECALHO = 92;

export function codificarCena(c: CenaVulkan): Uint8Array {
  if (c.formas.length > CENA_MAX_FORMAS || c.rotulos.length > CENA_MAX_ROTULOS || c.partes.length > CENA_MAX_PARTES
    || c.areas.length > CENA_MAX_AREAS || c.movimentos.length > CENA_MAX_MOVIMENTOS) throw new Error('Cena grande demais');
  const utf8 = new TextEncoder();
  const textos = c.rotulos.map((r) => utf8.encode(r.texto));
  const partes = c.partes.map((id) => utf8.encode(id));
  const alinhar = (n: number) => (n + 3) & ~3;
  const quadros = AMOSTRAS * CANAIS.length;
  const atlas = utf8.encode(c.atlas ?? ''), m = c.compressorAnimado;
  const total = CABECALHO + c.formas.length * FLOATS_POR_FORMA * 4
    + textos.reduce((s, x) => s + 44 + alinhar(x.length), 0) + partes.reduce((s, x) => s + 4 + alinhar(x.length), 0)
    + c.areas.length * 20 + c.movimentos.length * (4 + quadros * 4)
    + 4 + alinhar(atlas.length) + 4 + (m ? 12 + 36 + 8 + m.recortes.length * 16 : 0);
  const bytes = new Uint8Array(total);
  const v = new DataView(bytes.buffer);
  let o = 0;
  const f = (...ns: readonly number[]) => { for (const n of ns) { v.setFloat32(o, n, true); o += 4; } };
  const u = (n: number) => { v.setUint32(o, n, true); o += 4; };
  const texto = (b: Uint8Array) => { u(b.length); bytes.set(b, o); o += alinhar(b.length); };

  bytes.set([0x52, 0x53, 0x43, 0x31]); o = 4; // "RSC1"
  u(VERSAO_CENA);
  f(c.largura, c.altura, ...c.fundo, ...c.halo, c.periodoPulso);
  f(c.hunting?.fim ?? 0, c.hunting?.amplitude ?? 0, c.hunting?.periodoS ?? 0, c.tempoVolta, c.aproxima ? 1 : 0);
  for (const n of [c.formas.length, c.rotulos.length, c.partes.length, c.areas.length, c.movimentos.length]) u(n);
  for (const x of c.formas) {
    f(...x.g, x.tipo, x.raio, x.borda, x.marcas, ...x.cor, ...x.cor2, ...x.tau, ...x.f);
    f(...x.p, x.movimento, x.escalaMovimento, ...x.pivo, x.material, x.hachura, x.parte, x.reserva);
  }
  c.rotulos.forEach((r, i) => {
    f(r.x, r.y, r.tamanho, r.ancora?.x ?? r.x, r.ancora?.y ?? r.y);
    u(ALINHAMENTOS[r.alinhamento] + (r.halo ? 256 : 0) + (r.ancora ? 512 : 0) + (r.longe ? 1024 : 0));
    f(...r.cor);
    texto(textos[i]);
  });
  for (const b of partes) texto(b);
  for (const a of c.areas) { u(a.parte); f(a.x, a.y, a.w, a.h); }
  for (const mov of c.movimentos) {
    if (mov.amostras.length !== quadros) throw new Error(`Movimento de ${mov.peca} com tabela de outro tamanho`);
    u(NIVEIS[mov.fidelidade.nivel]);
    f(...mov.amostras);
  }
  texto(atlas);
  u(m ? 1 : 0);
  if (m) {
    f(m.eixo, m.base, m.escala, ...[m.cores.succao, m.cores.compressao, m.cores.descarga].flatMap((x) => x.slice(0, 3)));
    u(m.formasAtras);
    u(m.parte);
    for (const x of m.recortes) f(...x);
  }
  return bytes;
}

/** A ponte do Capacitor leva a cena como texto. */
export function paraBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** O que o app entrega ao aparelho: a mesma montagem nos dois arranjos; o motor escolhe pela posição da tela. */
export function pedidoDoSimulador(estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null,
  tema: TemaCanvas, titulo: string) {
  const cena = (o: Orientacao) => paraBase64(codificarCena(montarCenaVulkan(estado, acessorios, tema, o)));
  return { scene: cena('retrato'), sceneLandscape: cena('paisagem'), title: titulo };
}
