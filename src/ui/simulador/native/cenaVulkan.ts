/**
 * Cena do simulador em Vulkan (V0.2): a lista de formas e rótulos que o motor nativo desenha.
 *
 * Toda a informação de refrigeração vem pronta da BCCT (CircuitDiagramState e CircuitPathSampler) e das
 * funções plano*() do Canvas 2D: mesmas posições, cores, velocidades e alertas. O nativo não calcula nada.
 *
 * Formato binário RSC1 (little-endian), lido por native/vk_engine/render2d/cena.hpp:
 *   "RSC1" u32 versão | f32 largura altura | f32 fundo[4] halo[4] | f32 períodoPulso
 *   f32 huntingFim huntingAmplitude huntingPeríodo | f32 tempoVolta reservado | u32 nFormas nRótulos
 *   formas:  20 f32 cada (g[4] tipo raio borda marcas cor[4] cor2[4] tau[2] f[2])
 *   rótulos: f32 x y tamanho | u32 alinhamento (+256 = com halo) | f32 cor[4] | u32 n | UTF-8 alinhado a 4
 */
import {
  GEOMETRIA, circuitPathSampler,
  type AcessoriosComerciais, type CircuitDiagramState, type FaseFluido,
} from '../../../core/simulador';
import { LARGURA, type Ponto, type Retangulo } from '../canvas/desenho';
import {
  CASCOS, TRECHOS_GEADA, planoGeada, planoSerpentina, type PlanoSerpentina,
} from '../canvas/SerpentineRenderer';
import { CAIXAS, planoLinha, type PlanoLinha } from '../canvas/LineComponentsRenderer';
import { planoCompressor, type PlanoCompressor } from '../canvas/CompressorRenderer';
import { VELOCIDADE_BASE, fatorVelocidade, montarAlertas } from '../canvas/RefrigerationCanvas';
import {
  codigoFase, indiceCorFluido, paletaFluido, tokensDoTema,
  type PaletaFluido, type SimulatorColorTokens, type TemaCanvas,
} from '../canvas/SimulatorColorTokens';

export const VERSAO_CENA = 1;
/** Os mesmos limites do decodificador nativo. */
export const CENA_MAX_FORMAS = 8000;
export const CENA_MAX_ROTULOS = 200;

export const FORMA = Object.freeze({ CAPSULA: 0, CAIXA: 1 });
/** FLUXO: pulsos no tempo de trânsito. HUNTING: frente de evaporação oscila. GIRA: roda em torno de f. */
export const MARCA = Object.freeze({ FLUXO: 1, HUNTING: 2, GIRA: 4 });

export type Cor = readonly [number, number, number, number];
type Quatro = readonly [number, number, number, number];

export interface FormaCena {
  readonly tipo: number;
  /** Cápsula: x0, y0, x1, y1. Caixa: centro x, y, meia largura, meia altura. */
  readonly g: Quatro;
  /** Cápsula: meia largura. Caixa: raio do canto. */
  readonly raio: number;
  /** Só caixa: espessura da borda; 0 = preenchida. */
  readonly borda: number;
  readonly marcas: number;
  readonly cor: Cor;
  readonly cor2: Cor;
  readonly tau: readonly [number, number];
  readonly f: readonly [number, number];
}

export type Alinhamento = 'left' | 'center' | 'right';

export interface RotuloCena {
  readonly texto: string;
  readonly x: number;
  readonly y: number;
  /** Altura do corpo da letra, em unidades do mundo. */
  readonly tamanho: number;
  readonly alinhamento: Alinhamento;
  readonly cor: Cor;
  readonly halo: boolean;
}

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
}

/** '#RRGGBB' ou 'rgba(r, g, b, a)' dos tokens do desenho, em 0..1. */
export function corRgba(texto: string): Cor {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(texto);
  if (hex) return [parseInt(hex[1], 16) / 255, parseInt(hex[2], 16) / 255, parseInt(hex[3], 16) / 255, 1];
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i.exec(texto);
  if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255, rgb[4] === undefined ? 1 : Number(rgb[4])];
  throw new Error(`Cor fora do formato esperado: ${texto}`);
}

const SEM_COR: Cor = [0, 0, 0, 0];
const PI = Math.PI;

/** Acumula formas e rótulos na ordem de desenho (de trás para a frente). */
class Pintor {
  readonly formas: FormaCena[] = [];
  readonly rotulos: RotuloCena[] = [];

  forma(p: Partial<FormaCena> & Pick<FormaCena, 'tipo' | 'g' | 'cor'>) {
    this.formas.push({ raio: 0, borda: 0, marcas: 0, cor2: SEM_COR, tau: [0, 0], f: [0, 0], ...p });
  }

  linha(x0: number, y0: number, x1: number, y1: number, largura: number, cor: string, extra: Partial<FormaCena> = {}) {
    this.forma({ tipo: FORMA.CAPSULA, g: [x0, y0, x1, y1], raio: largura / 2, cor: corRgba(cor), ...extra });
  }

  /** Polilinha plana [x0, y0, x1, y1, ...], como as dos planos do Canvas. */
  polilinha(p: readonly number[], largura: number, cor: string) {
    for (let i = 0; i + 3 < p.length; i += 2) this.linha(p[i], p[i + 1], p[i + 2], p[i + 3], largura, cor);
  }

  caixa(r: Retangulo, cor: string, raio = 0.008, borda = 0) {
    this.forma({ tipo: FORMA.CAIXA, g: [r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2], raio: Math.min(raio, r.w / 2, r.h / 2), borda, cor: corRgba(cor) });
  }

  /** Peça preenchida com contorno. */
  peca(r: Retangulo, fundo: string, borda: string, raio = 0.008) {
    this.caixa(r, fundo, raio);
    this.caixa(r, borda, raio, LARGURA.contorno);
  }

  circulo(c: Ponto, r: number, cor: string, borda = 0) {
    this.forma({ tipo: FORMA.CAIXA, g: [c.x, c.y, r, r], raio: r, borda, cor: corRgba(cor) });
  }

  rotulo(texto: string, pos: Ponto, alinhamento: Alinhamento, escala: number, cor: string, halo = true) {
    this.rotulos.push({ texto, x: pos.x, y: pos.y, tamanho: 0.032 * escala, alinhamento, cor: corRgba(cor), halo });
  }
}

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
      tau: [tau, tau + dt], compressor: am.segmento === 'compressor',
    });
    tau += dt;
  }
  return saida;
}

function desenharTubos(p: Pintor, estado: CircuitDiagramState, trechos: readonly Trecho[], t: SimulatorColorTokens, paleta: PaletaFluido) {
  const tubos = trechos.filter((x) => !x.compressor);
  for (const x of tubos) p.linha(x.a.x, x.a.y, x.b.x, x.b.y, LARGURA.parede, t.tuboParede);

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
    p.linha(x.a.x, x.a.y, x.b.x, x.b.y, LARGURA.nucleo, cor, { marcas, cor2, tau: x.tau, f });
  }
}

// ── Trocadores ──────────────────────────────────────────────────────────────

function desenharTrocador(p: Pintor, s: PlanoSerpentina, t: SimulatorColorTokens) {
  p.peca(s.casco, t.cascoFundo, t.cascoBorda, 0.02);
  for (let x = s.aletas.x; x <= s.aletas.x + s.aletas.w + 1e-9; x += 0.012) {
    p.linha(x, s.aletas.y, x, s.aletas.y + s.aletas.h, 0.0025, s.sujo ? t.sujeira : t.aleta);
  }
  const v = s.ventilador, centro = { x: v.cx, y: v.cy };
  p.circulo(centro, v.r, t.ventiladorAro, 0.004);
  for (let i = 0; i < v.pas; i++) {
    const a = (2 * PI * i) / v.pas;
    p.linha(v.cx, v.cy, v.cx + 0.85 * v.r * Math.cos(a), v.cy + 0.85 * v.r * Math.sin(a), 0.022, t.ventiladorPa,
      v.girando ? { marcas: MARCA.GIRA, f: [v.cx, v.cy], tau: [6 * v.sentido, 0] } : {});
  }
  p.circulo(centro, 0.012, t.ventiladorCubo);
}

// ── Peças da linha ──────────────────────────────────────────────────────────

function desenharLinha(p: Pintor, linha: PlanoLinha, t: SimulatorColorTokens, paleta: PaletaFluido) {
  const tem = (id: string) => linha.pecas.find((x) => x.id === id);
  const x = GEOMETRIA.xEsquerda;

  if (tem('tanque_liquido')) {
    const c = CAIXAS.tanque;
    p.peca(c, t.pecaCorpo, t.pecaBorda, 0.024);
    const alto = (c.h - 0.012) * (linha.nivelTanque ?? 0);
    p.caixa({ x: c.x + 0.006, y: c.y + c.h - 0.006 - alto, w: c.w - 0.012, h: alto }, t.fluido.liquidoAlta, 0.012);
  }
  if (tem('filtro_secador')) {
    const c = CAIXAS.filtro;
    p.peca(c, t.pecaCorpo, t.pecaBorda, 0.016);
    for (const v of [0.22, 0.78]) p.linha(c.x + 0.007, c.y + c.h * v, c.x + c.w - 0.007, c.y + c.h * v, 0.004, t.pecaBorda);
    for (const [u, v] of [[0.35, 0.4], [0.65, 0.48], [0.4, 0.6], [0.6, 0.34]]) p.circulo({ x: c.x + c.w * u, y: c.y + c.h * v }, 0.004, t.textoSuave);
    if (linha.geadaFiltro) p.caixa({ x: c.x - 0.006, y: c.y - 0.006, w: c.w + 0.012, h: c.h + 0.012 }, t.geada.base, 0.02, 0.01);
  }
  if (linha.visor) {
    const v = linha.visor;
    p.circulo(v.centro, v.raio, t.pecaCorpo);
    p.circulo(v.centro, v.raio, t.pecaBorda, LARGURA.contorno);
    p.circulo(v.centro, v.raioJanela, paleta.nucleo[linha.corVisor]);
    if (v.bolhas) {
      for (const [dx, dy, r] of [[-0.006, 0.004, 0.004], [0.005, -0.005, 0.0035], [0.004, 0.007, 0.003]]) {
        p.circulo({ x: v.centro.x + dx, y: v.centro.y + dy }, r, t.bolha);
      }
    }
    p.circulo({ x: v.centro.x, y: v.centro.y }, 0.0035, v.umido ? t.visorUmido : t.visorSeco);
  }
  if (tem('solenoide')) {
    p.linha(x, GEOMETRIA.ySolenoide, CAIXAS.solenoideBobina.x + CAIXAS.solenoideBobina.w / 2, GEOMETRIA.ySolenoide, 0.008, t.pecaBorda);
    p.peca(CAIXAS.solenoideCorpo, t.pecaCorpo, t.pecaBorda);
    p.peca(CAIXAS.solenoideBobina, t.sinalEletrico, t.pecaBorda);
  }

  const e = linha.expansao;
  if (e.espiral) p.polilinha(e.espiral, 0.008, t.tuboParede);
  if (e.equalizador) p.polilinha(e.equalizador, LARGURA.tuboFino, t.tuboFino);
  if (e.tuboBulbo) p.polilinha(e.tuboBulbo, LARGURA.tuboFino, t.tuboFino);
  if (e.fioS2) p.polilinha(e.fioS2, LARGURA.fio, t.sinalEletrico);
  if (e.corpo) p.peca(e.corpo, t.pecaCorpo, t.pecaBorda);
  if (e.cabeca) p.peca(e.cabeca, t.pecaCorpo, t.pecaBorda, 0.017);
  if (e.motorPasso) p.peca(e.motorPasso, t.sinalEletrico, t.pecaBorda);
  if (e.bulbo) p.peca(e.bulbo, t.pecaCorpo, t.pecaBorda, 0.0075);
  if (e.sensorS2) p.peca(e.sensorS2, t.sinalEletrico, t.pecaBorda, 0.006);

  if (tem('separador_oleo')) p.peca(CAIXAS.separador, t.pecaCorpo, t.pecaBorda, 0.026);
  if (tem('acumulador')) p.peca(CAIXAS.acumulador, t.pecaCorpo, t.pecaBorda, 0.026);
  for (const [id, c] of [['pressostato_alta', CAIXAS.pressostatoAlta], ['pressostato_baixa', CAIXAS.pressostatoBaixa]] as const) {
    if (!tem(id)) continue;
    p.linha(c.x + c.w / 2, c.y + c.h / 2, GEOMETRIA.xDireita, c.y + c.h / 2, LARGURA.tuboFino, t.tuboFino);
    p.peca(c, t.pecaCorpo, t.pecaBorda);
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

export function montarCenaVulkan(estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null,
  tema: TemaCanvas): CenaVulkan {
  const t = tokensDoTema(tema);
  const paleta = paletaFluido(t);
  const p = new Pintor();
  const serpentinas = [planoSerpentina('condensador', estado.cenario), planoSerpentina('evaporador', estado.cenario)];
  const linha = planoLinha(estado, acessorios);
  const compressor = planoCompressor(estado.compressor, estado.efeitos);
  const trechos = trechosDoCircuito(estado);

  for (const s of serpentinas) desenharTrocador(p, s, t);
  desenharTubos(p, estado, trechos, t, paleta);

  const geada = planoGeada(estado.efeitos);
  if (geada.evaporadorPrimeiroPasse) p.polilinha(TRECHOS_GEADA.evaporadorPrimeiroPasse, LARGURA.parede * 1.3, t.geada.base);
  if (geada.succao) p.polilinha(TRECHOS_GEADA.succao, LARGURA.parede * 1.3, t.geada.base);

  desenharLinha(p, linha, t, paleta);
  desenharCompressor(p, compressor, t);

  for (const a of montarAlertas(estado, linha, t)) {
    for (const c of a.caixas) p.caixa(c, a.cor, 0.018, a.largura);
  }

  // Sondas: contato no tubo, haste e etiqueta.
  for (const s of linha.sondas) {
    const e = s.etiqueta;
    if (s.contatos.length === 2) {
      const xb = e.x + 0.03, [c0, c1] = s.contatos;
      p.polilinha([c0.x, c0.y, xb, c0.y, xb, c1.y, c1.x, c1.y], LARGURA.fio, t.sonda.pino);
      p.linha(xb, e.y, e.x, e.y, LARGURA.fio, t.sonda.pino);
    } else {
      p.linha(s.contatos[0].x, s.contatos[0].y, e.x, e.y, LARGURA.fio, t.sonda.pino);
    }
    for (const c of s.contatos) p.circulo(c, 0.006, t.sonda.pino);
    const w = 0.014 + 0.014 * s.texto.length;
    p.caixa({ x: e.x - w / 2, y: e.y - 0.016, w, h: 0.032 }, t.sonda.etiqueta, 0.016);
    p.rotulo(s.texto, e, 'center', 0.72, t.sonda.texto, false);
  }

  for (const s of serpentinas) p.rotulo(s.rotulo, s.rotuloPos, 'center', 1.05, t.texto);
  for (const s of serpentinas) {
    if (!s.ventilador.marcaX) continue;
    const { cx, cy, r } = s.ventilador, d = r * 0.6;
    p.linha(cx - d, cy - d, cx + d, cy + d, 0.012, t.alerta.quente);
    p.linha(cx - d, cy + d, cx + d, cy - d, 0.012, t.alerta.quente);
  }
  for (const peca of linha.pecas) {
    p.rotulo(peca.rotulo, peca.rotuloPos, peca.alinhamento, 0.88, t.texto);
    if (peca.id === 'expansao' && linha.expansao.rotulo2) {
      p.rotulo(linha.expansao.rotulo2, { x: peca.rotuloPos.x, y: peca.rotuloPos.y + 0.03 }, peca.alinhamento, 0.76, t.textoSuave);
    }
  }
  if (linha.expansao.rotuloSuccao) p.rotulo(linha.expansao.rotuloSuccao.texto, linha.expansao.rotuloSuccao.pos, 'center', 0.7, t.textoSuave);
  for (const r of compressor.rotulos) p.rotulo(r.texto, r.pos, r.alinhamento, r.escala, r.suave ? t.textoSuave : t.texto);

  const volta = trechos[trechos.length - 1].tau[1];
  const perfil = estado.cenario.perfil;
  return Object.freeze({
    largura: 1,
    // Folga embaixo para o rótulo do bulbo, que passa do quadrado do circuito.
    altura: Math.max(1, CASCOS.evaporador.y + CASCOS.evaporador.h + 0.03),
    fundo: corRgba(t.fundo),
    halo: corRgba(t.fundo),
    periodoPulso: volta / Math.max(1, Math.round(volta / 0.8)),
    tempoVolta: volta,
    hunting: perfil.oscilacao
      ? Object.freeze({ fim: perfil.fimEvaporacao, amplitude: perfil.oscilacao.amplitude, periodoS: perfil.oscilacao.periodoS })
      : null,
    formas: p.formas,
    rotulos: p.rotulos,
  });
}

// ── Formato binário ─────────────────────────────────────────────────────────

const ALINHAMENTOS: Readonly<Record<Alinhamento, number>> = { left: 0, center: 1, right: 2 };
const FLOATS_POR_FORMA = 20;
const CABECALHO = 80;

export function codificarCena(c: CenaVulkan): Uint8Array {
  if (c.formas.length > CENA_MAX_FORMAS || c.rotulos.length > CENA_MAX_ROTULOS) throw new Error('Cena grande demais');
  const textos = c.rotulos.map((r) => new TextEncoder().encode(r.texto));
  const alinhar = (n: number) => (n + 3) & ~3;
  const total = CABECALHO + c.formas.length * FLOATS_POR_FORMA * 4 + textos.reduce((s, x) => s + 36 + alinhar(x.length), 0);
  const bytes = new Uint8Array(total);
  const v = new DataView(bytes.buffer);
  let o = 0;
  const f = (...ns: readonly number[]) => { for (const n of ns) { v.setFloat32(o, n, true); o += 4; } };
  const u = (n: number) => { v.setUint32(o, n, true); o += 4; };

  bytes.set([0x52, 0x53, 0x43, 0x31]); o = 4; // "RSC1"
  u(VERSAO_CENA);
  f(c.largura, c.altura, ...c.fundo, ...c.halo, c.periodoPulso);
  f(c.hunting?.fim ?? 0, c.hunting?.amplitude ?? 0, c.hunting?.periodoS ?? 0, c.tempoVolta, 0);
  u(c.formas.length);
  u(c.rotulos.length);
  for (const x of c.formas) f(...x.g, x.tipo, x.raio, x.borda, x.marcas, ...x.cor, ...x.cor2, ...x.tau, ...x.f);
  c.rotulos.forEach((r, i) => {
    f(r.x, r.y, r.tamanho);
    u(ALINHAMENTOS[r.alinhamento] + (r.halo ? 256 : 0));
    f(...r.cor);
    u(textos[i].length);
    bytes.set(textos[i], o);
    o += alinhar(textos[i].length);
  });
  return bytes;
}

/** A ponte do Capacitor leva a cena como texto. */
export function paraBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
