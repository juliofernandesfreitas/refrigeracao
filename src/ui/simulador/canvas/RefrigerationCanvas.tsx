/**
 * Motor visual do simulador frigorífico: Canvas 2D quadrado (1:1) com o circuito inteiro.
 *
 * Camadas, de trás para frente:
 *   1. fundo + ventiladores girando (a cada quadro)
 *   2. carcaças translúcidas, aletas, paredes dos tubos e, sem hunting, o fluido colorido   (cache)
 *   3. fluido colorido, só quando a frente de evaporação oscila (hunting)            (a cada quadro)
 *   4. partículas andando pelo trajeto do CircuitPathSampler                        (a cada quadro)
 *   5. geada, peças da linha, compressor (espaço reservado), rótulos e sondas         (cache)
 *   6. bolhas no visor e alertas tracejados animados                                (a cada quadro)
 *
 * As camadas em cache só são refeitas quando muda o tamanho, o tema ou o circuito (o mesmo papel do
 * drawWithCache). O quadro não aloca memória: o trajeto foi amostrado uma vez em Float32Array e as
 * partículas são um Float32Array de posições s ∈ [0, 1).
 *
 * O compressor é só um espaço reservado limpo: o desenho detalhado vem na Etapa 4.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  DIAGNOSTIC_SCENARIOS, EQUIPMENT_PRESETS, GEOMETRIA, PIPE_SEGMENTS, circuitPathSampler, estadoDoCenario,
  type AcessoriosComerciais, type CircuitDiagramState, type CircuitPathSampler, type ComponenteCircuito,
  type DiagnosticScenario, type DiagnosticScenarioId, type PresetId,
} from '../../../core/simulador';
import {
  LARGURA, caminhoRet, caminhoRetArredondado, expandir, fonte, ret, retCentro, textoComHalo,
  type Ctx2D, type Retangulo,
} from './desenho';
import {
  CASCOS, desenharCasco, desenharGeadaDoCircuito, desenharMarcaParado, desenharRotuloTrocador,
  desenharTubosDoTrocador, desenharVentilador, planoGeada, planoSerpentina,
  type PlanoGeada, type PlanoSerpentina,
} from './SerpentineRenderer';
import {
  desenharBolhasVisor, desenharPecas, desenharRotulos, desenharSondas, pecaDoPlano, planoLinha,
  type IdPeca, type PlanoLinha,
} from './LineComponentsRenderer';
import {
  FASE, codigoFase, corDoAlerta, indiceCorFluido, paletaFluido, temaCanvasDoDocumento, textoDoSelo, tokensDoTema,
  zonaTermica, type PaletaFluido, type SimulatorColorTokens, type TemaCanvas,
} from './SimulatorColorTokens';

// ── Tabela do trajeto (amostrada uma vez) ───────────────────────────────────

export const SEG_COMPRESSOR = PIPE_SEGMENTS.indexOf('compressor');
/** 0 = fora dos trocadores, 1 = condensador, 2 = evaporador. */
export const TROCADOR = Object.freeze({ NENHUM: 0, CONDENSADOR: 1, EVAPORADOR: 2 });

export interface TabelaTrajeto {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly tx: Float32Array;
  readonly ty: Float32Array;
  /** Índice em PIPE_SEGMENTS. */
  readonly segmento: Uint8Array;
  readonly trocador: Uint8Array;
  /** Fração percorrida dentro do trocador (0 a 1); 0 fora deles. */
  readonly fracaoTrocador: Float32Array;
}

/** Amostra o trajeto em n pontos igualmente espaçados (s = (i + 0.5) / n). */
export function montarTabelaTrajeto(n = 2400, sampler: CircuitPathSampler = circuitPathSampler): TabelaTrajeto {
  const t: TabelaTrajeto = {
    n,
    x: new Float32Array(n), y: new Float32Array(n), tx: new Float32Array(n), ty: new Float32Array(n),
    segmento: new Uint8Array(n), trocador: new Uint8Array(n), fracaoTrocador: new Float32Array(n),
  };
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n;
    const p = sampler.posicao(s);
    t.x[i] = p.x; t.y[i] = p.y; t.tx[i] = p.tangente.x; t.ty[i] = p.tangente.y;
    t.segmento[i] = PIPE_SEGMENTS.indexOf(p.segmento);
    const tr = sampler.fracaoNoTrocador(s);
    t.trocador[i] = tr ? (tr.trocador === 'condensador' ? TROCADOR.CONDENSADOR : TROCADOR.EVAPORADOR) : TROCADOR.NENHUM;
    t.fracaoTrocador[i] = tr ? tr.fracao : 0;
  }
  return Object.freeze(t);
}

/** Estado físico de cada ponto da tabela no cenário (feito ao configurar; pode alocar). */
export function preencherEstados(tab: TabelaTrajeto, cenario: DiagnosticScenario, tempoS: number,
  fase: Uint8Array, titulo: Float32Array, sampler: CircuitPathSampler = circuitPathSampler): void {
  for (let i = 0; i < tab.n; i++) {
    const e = sampler.amostrar((i + 0.5) / tab.n, cenario, tempoS).estado;
    fase[i] = codigoFase(e.fase);
    titulo[i] = e.titulo;
  }
}

/**
 * Hunting: refaz só os pontos do evaporador com a frente de evaporação do instante (mesma conta do
 * CircuitPathSampler). Só números: roda a cada quadro sem alocar.
 */
export function atualizarFrenteEvaporacao(tab: TabelaTrajeto, cenario: DiagnosticScenario, tempoS: number,
  fase: Uint8Array, titulo: Float32Array, sampler: CircuitPathSampler = circuitPathSampler): void {
  const fim = sampler.fimEvaporacao(cenario, tempoS);
  const x0 = cenario.perfil.tituloEntradaEvaporador;
  for (let i = 0; i < tab.n; i++) {
    if (tab.trocador[i] !== TROCADOR.EVAPORADOR) continue;
    const f = tab.fracaoTrocador[i];
    if (f < fim) {
      fase[i] = FASE.EVAPORANDO;
      titulo[i] = Math.min(1, Math.max(0, x0 + (1 - x0) * (f / fim)));
    } else {
      fase[i] = FASE.VAPOR_BAIXA;
      titulo[i] = 1;
    }
  }
}

/**
 * Velocidade relativa da partícula: o vapor corre, o líquido anda devagar (é mais denso). Assim as
 * partículas se juntam onde há líquido, como na vazão real (escala comprimida para caber na tela).
 */
export function fatorVelocidade(fase: number, titulo: number): number {
  switch (fase) {
    case FASE.CONDENSANDO: return 0.34 + 0.66 * titulo;
    case FASE.LIQUIDO: return 0.34;
    case FASE.FLASH: return 0.42;
    case FASE.EVAPORANDO: return 0.4 + 0.6 * titulo;
    case FASE.LIQUIDO_SUCCAO: return 0.55;
    case FASE.COMPRIMINDO: return 1.1;
    default: return 1;
  }
}

/** Voltas por segundo do vapor (uma volta completa só de vapor levaria ~13 s). */
export const VELOCIDADE_BASE = 0.075;

/** Avança as partículas dt segundos. Só números: roda a cada quadro sem alocar. */
export function avancarParticulas(p: Float32Array, dtS: number, tab: TabelaTrajeto, fase: Uint8Array, titulo: Float32Array): void {
  const n = tab.n;
  for (let i = 0; i < p.length; i++) {
    let s = p[i];
    let k = (s * n) | 0;
    if (k >= n) k = n - 1;
    s += dtS * VELOCIDADE_BASE * fatorVelocidade(fase[k], titulo[k]);
    s -= Math.floor(s);
    p[i] = s;
  }
}

// ── Peças fixas do motor ────────────────────────────────────────────────────

/** Espaço reservado do compressor (Etapa 4 troca pelo desenho de cada princípio e construção). */
export const CAIXA_COMPRESSOR = retCentro(GEOMETRIA.xDireita, (GEOMETRIA.yCompressor[0] + GEOMETRIA.yCompressor[1]) / 2, 0.11, 0.14);

export function desenharCompressorPlaceholder(ctx: Ctx2D, L: number, t: SimulatorColorTokens): void {
  const c = CAIXA_COMPRESSOR;
  // Base com pés
  ctx.fillStyle = t.compressor.borda;
  ctx.fillRect((c.x - 0.008) * L, (c.y + c.h - 0.006) * L, (c.w + 0.016) * L, 0.01 * L);
  // Carcaça em domo
  caminhoRetArredondado(ctx, c.x * L, c.y * L, c.w * L, (c.h - 0.004) * L, c.w * 0.42 * L);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  ctx.lineWidth = LARGURA.contorno * L;
  ctx.strokeStyle = t.compressor.borda;
  ctx.stroke();
  // Costura da tampa e brilho
  ctx.beginPath();
  ctx.moveTo(c.x * L, (c.y + c.h * 0.34) * L);
  ctx.lineTo((c.x + c.w) * L, (c.y + c.h * 0.34) * L);
  ctx.lineWidth = Math.max(1, 0.003 * L);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo((c.x + c.w * 0.24) * L, (c.y + c.h * 0.16) * L);
  ctx.lineTo((c.x + c.w * 0.24) * L, (c.y + c.h * 0.8) * L);
  ctx.lineCap = 'round';
  ctx.lineWidth = c.w * 0.12 * L;
  ctx.strokeStyle = t.pecaBrilho;
  ctx.stroke();
  ctx.font = fonte(L, 0.88, 700);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  textoComHalo(ctx, 'Compressor', (c.x - 0.03) * L, (c.y + c.h / 2) * L, t.texto, t.fundo, L);
}

/** Paredes de cobre das linhas (fora dos trocadores e do compressor), seguindo a tabela do trajeto. */
export function desenharParedes(ctx: Ctx2D, L: number, tab: TabelaTrajeto, t: SimulatorColorTokens): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LARGURA.parede * L;
  ctx.strokeStyle = t.tuboParede;
  let aberto = false;
  for (let i = 0; i < tab.n; i++) {
    const fora = tab.segmento[i] === SEG_COMPRESSOR || tab.trocador[i] !== TROCADOR.NENHUM;
    if (fora) {
      if (aberto) { ctx.stroke(); aberto = false; }
      continue;
    }
    if (!aberto) { ctx.beginPath(); ctx.moveTo(tab.x[i] * L, tab.y[i] * L); aberto = true; } else ctx.lineTo(tab.x[i] * L, tab.y[i] * L);
  }
  if (aberto) ctx.stroke();
}

/**
 * Fluido dentro dos tubos, com a cor do estado físico em cada ponto (degradê ao longo dos passes).
 * Junta os pontos seguidos de mesma cor num traço só. Não aloca memória.
 */
export function desenharNucleoFluido(ctx: Ctx2D, L: number, tab: TabelaTrajeto, fase: Uint8Array, titulo: Float32Array,
  paleta: PaletaFluido): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LARGURA.nucleo * L;
  let cor = -1;
  for (let i = 0; i < tab.n; i++) {
    if (tab.segmento[i] === SEG_COMPRESSOR) {
      if (cor >= 0) { ctx.stroke(); cor = -1; }
      continue;
    }
    const x = tab.x[i] * L, y = tab.y[i] * L;
    const c = indiceCorFluido(fase[i], titulo[i]);
    if (c !== cor) {
      if (cor >= 0) { ctx.lineTo(x, y); ctx.stroke(); }
      ctx.beginPath();
      ctx.strokeStyle = paleta.nucleo[c];
      ctx.moveTo(x, y);
      cor = c;
    } else ctx.lineTo(x, y);
  }
  if (cor >= 0) ctx.stroke();
}

// ── Alertas ─────────────────────────────────────────────────────────────────

export interface AlertaDesenho {
  readonly componente: ComponenteCircuito;
  readonly nivel: 'critico' | 'atencao';
  readonly secundario: boolean;
  readonly zona: 'quente' | 'fria';
  readonly cor: string;
  readonly borda: string | null;
  readonly corTextoSelo: string;
  /** Contornos (normalizados) que o tracejado envolve. */
  readonly caixas: readonly Retangulo[];
  /** Largura do traço, tracejado e velocidade do tracejado, em fração do lado. */
  readonly largura: number;
  readonly traco: readonly [number, number];
  readonly velocidade: number;
}

const M = 0.012; // folga do contorno de alerta em volta da peça
const XR = GEOMETRIA.xDireita;

/** Contornos de destaque de cada componente do circuito no desenho (vazio se a peça não aparece). */
export function caixasDoComponente(c: ComponenteCircuito, linha: PlanoLinha): readonly Retangulo[] {
  const peca = (id: IdPeca) => {
    const p = pecaDoPlano(linha, id);
    return p ? [expandir(p.caixa, M)] : [];
  };
  const yC = GEOMETRIA.yCondensador[0], yS = GEOMETRIA.yEvaporador[2];
  const [yCompBaixo, yCompAlto] = GEOMETRIA.yCompressor;
  const largura = LARGURA.parede + 2 * 0.009;
  const xParede = CASCOS.condensador.x + CASCOS.condensador.w;
  switch (c) {
    case 'compressor': return [expandir(CAIXA_COMPRESSOR, M)];
    case 'linha_descarga': return [
      ret(xParede, yC - largura / 2, XR + largura / 2 - xParede, largura),
      ret(XR - largura / 2, yC - largura / 2, largura, yCompAlto - yC + largura / 2 - 0.01),
    ];
    case 'condensador': return [expandir(CASCOS.condensador, 0.01)];
    case 'evaporador': return [expandir(CASCOS.evaporador, 0.01)];
    case 'linha_succao': return [
      ret(xParede, yS - largura / 2, XR + largura / 2 - xParede, largura),
      ret(XR - largura / 2, yCompBaixo + 0.01, largura, yS - yCompBaixo + largura / 2 - 0.01),
    ];
    case 'tanque_liquido': return peca('tanque_liquido');
    case 'filtro_secador': return peca('filtro_secador');
    case 'visor_liquido': return peca('visor_liquido');
    case 'solenoide': return peca('solenoide');
    case 'expansao': return peca('expansao');
  }
}

/** Alertas a desenhar: um por destaque do cenário, com a cor da zona térmica e do tema. */
export function montarAlertas(estado: CircuitDiagramState, linha: PlanoLinha, t: SimulatorColorTokens): readonly AlertaDesenho[] {
  const saida: AlertaDesenho[] = [];
  for (const d of estado.destaques) {
    const caixas = caixasDoComponente(d.componente, linha);
    if (caixas.length === 0) continue;
    const zona = zonaTermica(d.componente, estado.efeitos);
    const estilo = d.secundario
      ? { largura: 0.0042, traco: [0.01, 0.009] as const, velocidade: 0.035 }
      : d.nivel === 'critico'
        ? { largura: 0.0075, traco: [0.024, 0.013] as const, velocidade: 0.09 }
        : { largura: 0.0058, traco: [0.017, 0.012] as const, velocidade: 0.055 };
    saida.push(Object.freeze({
      componente: d.componente, nivel: d.nivel, secundario: d.secundario, zona,
      cor: corDoAlerta(t, zona), borda: t.alerta.borda, corTextoSelo: textoDoSelo(t, zona),
      caixas: Object.freeze(caixas), ...estilo,
    }));
  }
  return Object.freeze(saida);
}

// ── Motor ───────────────────────────────────────────────────────────────────

export interface ConfigCanvas {
  readonly estado: CircuitDiagramState;
  /** Acessórios do equipamento (preset). Sem eles: só as peças do estado, sem acessórios opcionais. */
  readonly acessorios?: AcessoriosComerciais | null;
  readonly tema: TemaCanvas;
  readonly visorUmido?: boolean;
}

export interface Camada {
  readonly ctx: Ctx2D;
  readonly imagem: CanvasImageSource;
}
export type CriarCamada = (lado: number) => Camada;

/** Camada fora da tela (OffscreenCanvas quando existe, senão um <canvas> solto). */
export function criarCamadaNavegador(lado: number): Camada {
  if (typeof OffscreenCanvas !== 'undefined') {
    const c = new OffscreenCanvas(lado, lado);
    return { ctx: c.getContext('2d') as unknown as Ctx2D, imagem: c };
  }
  const c = document.createElement('canvas');
  c.width = lado; c.height = lado;
  return { ctx: c.getContext('2d')!, imagem: c };
}

const SEM_TRACO: number[] = [];
export const N_PARTICULAS = 170;
const PAI = Math.PI * 2;

export class MotorCanvasFrigorifico {
  readonly tabela: TabelaTrajeto;
  /** Estado físico (código) e título em cada ponto da tabela, para o cenário atual. */
  readonly fase: Uint8Array;
  readonly titulo: Float32Array;
  /** Posição s ∈ [0, 1) de cada partícula. */
  readonly particulas: Float32Array;
  /** Desvio lateral fixo de cada partícula dentro do tubo (−1 a 1). */
  readonly desvio: Float32Array;
  /** Quantas camadas em cache foram criadas (para conferir o cache nos testes). */
  camadasCriadas = 0;
  tempo = 0;

  private cfg: ConfigCanvas | null = null;
  private chave = '';
  private chaveCamadas = '';
  private cenarioAtual: DiagnosticScenario | null = null;
  private L = 0;
  private tubos: Camada | null = null;
  private pecas: Camada | null = null;
  private tokens: SimulatorColorTokens = tokensDoTema('escuro');
  private paleta: PaletaFluido = paletaFluido(this.tokens);
  private serpentinas: readonly PlanoSerpentina[] = [];
  private linha: PlanoLinha | null = null;
  private geada: PlanoGeada | null = null;
  private alertasAtuais: readonly AlertaDesenho[] = [];
  private tracos: number[][] = [];
  private fluidoDinamico = false;
  private angulo = 0;
  private versao = 0;

  constructor(private readonly criarCamada: CriarCamada = criarCamadaNavegador,
    private readonly sampler: CircuitPathSampler = circuitPathSampler, nParticulas = N_PARTICULAS) {
    this.tabela = montarTabelaTrajeto(2400, sampler);
    this.fase = new Uint8Array(this.tabela.n);
    this.titulo = new Float32Array(this.tabela.n);
    this.particulas = new Float32Array(nParticulas);
    this.desvio = new Float32Array(nParticulas);
    for (let i = 0; i < nParticulas; i++) this.desvio[i] = (((i * 0.618034) % 1) * 2 - 1);
  }

  get alertas(): readonly AlertaDesenho[] { return this.alertasAtuais; }
  get planoLinha(): PlanoLinha | null { return this.linha; }
  get planosSerpentina(): readonly PlanoSerpentina[] { return this.serpentinas; }
  get lado(): number { return this.L; }

  /** Troca o circuito, o tema ou as opções. Só refaz o que mudou. */
  configurar(cfg: ConfigCanvas): void {
    const e = cfg.estado;
    const chave = [cfg.tema, e.cenario.id, JSON.stringify(e.expansao), e.componentes.join(','),
      e.destaques.map((d) => `${d.componente}:${d.nivel}:${d.secundario}`).join(','),
      JSON.stringify(cfg.acessorios ?? null), cfg.visorUmido ? 1 : 0].join('|');
    this.cfg = cfg;
    if (chave === this.chave) return;
    this.chave = chave;
    this.tokens = tokensDoTema(cfg.tema);
    this.paleta = paletaFluido(this.tokens);
    this.serpentinas = Object.freeze([planoSerpentina('condensador', e.cenario), planoSerpentina('evaporador', e.cenario)]);
    this.linha = planoLinha(e, cfg.acessorios ?? null, { visorUmido: cfg.visorUmido });
    this.geada = planoGeada(e.efeitos);
    this.alertasAtuais = montarAlertas(e, this.linha, this.tokens);
    this.fluidoDinamico = e.cenario.perfil.oscilacao !== null;
    if (this.cenarioAtual?.id !== e.cenario.id) {
      this.cenarioAtual = e.cenario;
      preencherEstados(this.tabela, e.cenario, this.tempo, this.fase, this.titulo, this.sampler);
      this.aquecer();
    }
    this.tracos = this.alertasAtuais.map(() => [0, 0]);
    this.prepararTracos();
  }

  /** Lado do quadrado em pixels do aparelho. */
  redimensionar(lado: number): void {
    const L = Math.max(0, Math.round(lado));
    if (L === this.L) return;
    this.L = L;
    this.prepararTracos();
  }

  /** Força refazer as camadas em cache (ex.: a fonte terminou de carregar). */
  invalidar(): void {
    this.versao++;
  }

  /** Avança a animação dt segundos (partículas, ventiladores, frente de evaporação). Não aloca. */
  avancar(dtS: number): void {
    const dt = Number.isFinite(dtS) ? Math.min(0.1, Math.max(0, dtS)) : 0;
    this.tempo += dt;
    this.angulo = (this.angulo + dt * 7.5) % PAI;
    const cen = this.cenarioAtual;
    if (cen && this.fluidoDinamico) atualizarFrenteEvaporacao(this.tabela, cen, this.tempo, this.fase, this.titulo, this.sampler);
    avancarParticulas(this.particulas, dt, this.tabela, this.fase, this.titulo);
  }

  /** Desenha o quadro atual. Não aloca (as camadas em cache só são refeitas quando algo mudou). */
  desenhar(ctx: Ctx2D): void {
    const L = this.L;
    if (!this.cfg || !this.linha || L <= 0) return;
    this.garantirCamadas();
    const t = this.tokens;
    ctx.fillStyle = t.fundo;
    ctx.fillRect(0, 0, L, L);
    // 1. Ventiladores ao fundo
    for (let i = 0; i < this.serpentinas.length; i++) {
      const v = this.serpentinas[i].ventilador;
      desenharVentilador(ctx, L, v, t, v.girando ? this.angulo * v.sentido + i : 0.4);
    }
    // 2. Carcaças, tubos (e fluido, se não oscila)
    ctx.drawImage(this.tubos!.imagem, 0, 0);
    // 3. Fluido com a frente de evaporação oscilando
    if (this.fluidoDinamico) desenharNucleoFluido(ctx, L, this.tabela, this.fase, this.titulo, this.paleta);
    // 4. Partículas
    this.desenharParticulas(ctx);
    // 5. Peças, geada, rótulos e sondas
    ctx.drawImage(this.pecas!.imagem, 0, 0);
    // 6. Bolhas no visor e alertas
    desenharBolhasVisor(ctx, L, this.linha, t, this.tempo);
    this.desenharAlertas(ctx);
  }

  /** avancar + desenhar. */
  quadro(ctx: Ctx2D, dtS: number): void {
    this.avancar(dtS);
    this.desenhar(ctx);
  }

  /** Distribui as partículas e deixa a densidade assentar (mais juntas no líquido) antes do 1º quadro. */
  private aquecer(): void {
    const p = this.particulas;
    for (let i = 0; i < p.length; i++) p[i] = i / p.length;
    for (let k = 0; k < 600; k++) avancarParticulas(p, 1 / 20, this.tabela, this.fase, this.titulo);
  }

  private prepararTracos(): void {
    const L = this.L;
    this.alertasAtuais.forEach((a, i) => {
      if (!this.tracos[i]) this.tracos[i] = [0, 0];
      this.tracos[i][0] = a.traco[0] * L;
      this.tracos[i][1] = a.traco[1] * L;
    });
  }

  private garantirCamadas(): void {
    const L = this.L;
    const chave = `${L}|${this.chave}|${this.versao}`;
    if (chave === this.chaveCamadas && this.tubos && this.pecas) return;
    this.chaveCamadas = chave;
    this.tubos = this.criarCamada(L);
    this.pecas = this.criarCamada(L);
    this.camadasCriadas += 2;
    this.pintarTubos(this.tubos.ctx);
    this.pintarPecas(this.pecas.ctx);
  }

  private pintarTubos(ctx: Ctx2D): void {
    const L = this.L, t = this.tokens;
    ctx.clearRect(0, 0, L, L);
    for (const s of this.serpentinas) desenharCasco(ctx, L, s, t);
    for (const s of this.serpentinas) desenharTubosDoTrocador(ctx, L, s, t);
    desenharParedes(ctx, L, this.tabela, t);
    if (!this.fluidoDinamico) desenharNucleoFluido(ctx, L, this.tabela, this.fase, this.titulo, this.paleta);
  }

  private pintarPecas(ctx: Ctx2D): void {
    const L = this.L, t = this.tokens, linha = this.linha!;
    ctx.clearRect(0, 0, L, L);
    desenharGeadaDoCircuito(ctx, L, this.geada!, t);
    desenharPecas(ctx, L, linha, t, this.paleta);
    desenharCompressorPlaceholder(ctx, L, t);
    for (const s of this.serpentinas) {
      desenharMarcaParado(ctx, L, s, t);
      desenharRotuloTrocador(ctx, L, s, t);
    }
    desenharRotulos(ctx, L, linha, t);
    desenharSondas(ctx, L, linha, t);
  }

  private desenharParticulas(ctx: Ctx2D): void {
    const L = this.L, tab = this.tabela, n = tab.n, p = this.particulas, pal = this.paleta.particula;
    const desvioMax = LARGURA.nucleo * 0.26 * L;
    ctx.lineWidth = Math.max(1, 0.0018 * L);
    ctx.strokeStyle = this.tokens.bolha;
    for (let i = 0; i < p.length; i++) {
      const f = p[i] * n;
      let k = f | 0;
      if (k >= n) k = n - 1;
      if (tab.segmento[k] === SEG_COMPRESSOR) continue;
      const k1 = k + 1 < n ? k + 1 : 0, u = f - k;
      const off = this.desvio[i] * desvioMax;
      const x = (tab.x[k] + (tab.x[k1] - tab.x[k]) * u) * L - tab.ty[k] * off;
      const y = (tab.y[k] + (tab.y[k1] - tab.y[k]) * u) * L + tab.tx[k] * off;
      const fase = this.fase[k], tit = this.titulo[k];
      const liquido = fase === FASE.LIQUIDO || fase === FASE.FLASH || fase === FASE.LIQUIDO_SUCCAO;
      const raio = (liquido ? 0.0043 : fase === FASE.CONDENSANDO || fase === FASE.EVAPORANDO ? 0.0043 - 0.0017 * tit : 0.0026) * L;
      ctx.fillStyle = pal[indiceCorFluido(fase, tit)];
      ctx.beginPath();
      ctx.arc(x, y, raio, 0, PAI);
      ctx.fill();
      // Bolhas de vapor: flash gas na linha de líquido e mistura no meio dos trocadores.
      const bolha = (fase === FASE.FLASH && i % 2 === 0) ||
        ((fase === FASE.CONDENSANDO || fase === FASE.EVAPORANDO) && i % 3 === 0 && tit > 0.15 && tit < 0.92);
      if (bolha) {
        ctx.beginPath();
        ctx.arc(x + tab.ty[k] * off * 1.6, y - tab.tx[k] * off * 1.6, raio * 0.85, 0, PAI);
        ctx.stroke();
      }
    }
  }

  private desenharAlertas(ctx: Ctx2D): void {
    const L = this.L, al = this.alertasAtuais;
    if (al.length === 0) return;
    ctx.save();
    ctx.lineJoin = 'round';
    for (let i = 0; i < al.length; i++) {
      const a = al[i], raio = 0.012 * L;
      for (let j = 0; j < a.caixas.length; j++) {
        const c = a.caixas[j];
        if (a.borda) {
          ctx.setLineDash(SEM_TRACO);
          caminhoRetArredondado(ctx, c.x * L, c.y * L, c.w * L, c.h * L, raio);
          ctx.lineWidth = (a.largura + 0.005) * L;
          ctx.strokeStyle = a.borda;
          ctx.stroke();
        }
        ctx.setLineDash(this.tracos[i]);
        ctx.lineDashOffset = -this.tempo * a.velocidade * L;
        caminhoRetArredondado(ctx, c.x * L, c.y * L, c.w * L, c.h * L, raio);
        ctx.lineWidth = a.largura * L;
        ctx.strokeStyle = a.cor;
        ctx.stroke();
      }
      // Selo "!" no canto de cima da primeira caixa (à esquerda quando a caixa encosta nos pinos da direita)
      const c0 = a.caixas[0];
      const sx = (c0.x + c0.w > 0.9 ? c0.x : c0.x + c0.w) * L, sy = c0.y * L, sr = (a.secundario ? 0.012 : 0.016) * L;
      ctx.setLineDash(SEM_TRACO);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, PAI);
      ctx.fillStyle = a.cor;
      ctx.fill();
      ctx.lineWidth = Math.max(1, 0.003 * L);
      ctx.strokeStyle = a.borda ?? this.tokens.fundo;
      ctx.stroke();
      ctx.font = fonte(L, a.secundario ? 0.7 : 0.9, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = a.corTextoSelo;
      ctx.fillText('!', sx, sy + 0.001 * L);
    }
    ctx.restore();
    ctx.setLineDash(SEM_TRACO);
  }
}

// ── Componente Preact ───────────────────────────────────────────────────────

export interface RefrigerationCanvasProps {
  estado: CircuitDiagramState;
  /** Acessórios comerciais do equipamento (preset); omita para só as peças do estado. */
  acessorios?: AcessoriosComerciais | null;
  /** Tema do desenho; omitido segue o tema do app (escuro → Escuro, claro/clean → Clean). */
  tema?: TemaCanvas;
  visorUmido?: boolean;
  /** false: desenha um quadro parado. Também para quando o celular pede menos movimento. */
  animar?: boolean;
  class?: string;
}

function useTemaCanvas(): TemaCanvas {
  const [t, setT] = useState<TemaCanvas>(temaCanvasDoDocumento);
  useEffect(() => {
    const atualizar = () => setT(temaCanvasDoDocumento());
    const mo = new MutationObserver(atualizar);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
    mq?.addEventListener?.('change', atualizar);
    return () => { mo.disconnect(); mq?.removeEventListener?.('change', atualizar); };
  }, []);
  return t;
}

function usePrefereMenosMovimento(): boolean {
  const consulta = '(prefers-reduced-motion: reduce)';
  const [r, setR] = useState(() => typeof matchMedia === 'function' && matchMedia(consulta).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(consulta);
    const f = () => setR(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, []);
  return r;
}

/** Circuito frigorífico animado, quadrado (1:1), ocupando a largura disponível. */
export function RefrigerationCanvas({ estado, acessorios = null, tema, visorUmido = false, animar = true, class: classe }: RefrigerationCanvasProps) {
  const caixa = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const motor = useMemo(() => new MotorCanvasFrigorifico(), []);
  const temaDoApp = useTemaCanvas();
  const menosMovimento = usePrefereMenosMovimento();
  const animando = animar && !menosMovimento;
  const temaFinal = tema ?? temaDoApp;

  const pintar = () => {
    const ctx = tela.current?.getContext('2d');
    if (ctx) motor.desenhar(ctx);
  };

  useLayoutEffect(() => {
    motor.configurar({ estado, acessorios, tema: temaFinal, visorUmido });
    pintar();
  }, [estado, acessorios, temaFinal, visorUmido]);

  useEffect(() => {
    const div = caixa.current, c = tela.current;
    if (!div || !c) return;
    const medir = () => {
      const lado = div.clientWidth;
      const px = Math.round(lado * (window.devicePixelRatio || 1));
      if (px <= 0) return;
      if (c.width !== px) { c.width = px; c.height = px; }
      motor.redimensionar(px);
      pintar();
    };
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    ro?.observe(div);
    // A fonte dos rótulos pode chegar depois do 1º desenho: refaz as camadas em cache.
    let vivo = true;
    document.fonts?.ready.then(() => { if (vivo) { motor.invalidar(); pintar(); } });
    return () => { vivo = false; ro?.disconnect(); };
  }, []);

  useEffect(() => {
    if (!animando) { pintar(); return; }
    let id = 0, ultimo = performance.now();
    const passo = (agora: number) => {
      const ctx = tela.current?.getContext('2d');
      if (ctx) motor.quadro(ctx, (agora - ultimo) / 1000);
      ultimo = agora;
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [animando]);

  const descricao = `Circuito frigorífico, ${estado.cenario.nome}. ${estado.cenario.descricao}`;
  return (
    <div ref={caixa} class={classe} style={{ width: '100%', aspectRatio: '1 / 1', position: 'relative' }}>
      <canvas ref={tela} role="img" aria-label={descricao} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
}

// ── Prévias (equivalente aos @Preview) ──────────────────────────────────────

export interface PreviewCanvas {
  readonly id: string;
  readonly titulo: string;
  readonly tema: TemaCanvas;
  readonly estado: CircuitDiagramState;
  readonly acessorios: AcessoriosComerciais;
}

/** Equipamento usado nas prévias: câmara fria de resfriados (VET 03 externa, tanque, filtro, visor, solenoide). */
export const PRESET_DAS_PREVIEWS: PresetId = 'camara_fria_resfriados';

export function previewDe(tema: TemaCanvas, cenario: DiagnosticScenarioId, presetId: PresetId = PRESET_DAS_PREVIEWS,
  titulo?: string): PreviewCanvas {
  const p = EQUIPMENT_PRESETS[presetId];
  const nomeTema = tema === 'escuro' ? 'Tema Escuro' : 'Tema Clean (claro)';
  return Object.freeze({
    id: `${tema}-${cenario}-${presetId}`,
    titulo: titulo ?? `${nomeTema} · ${DIAGNOSTIC_SCENARIOS[cenario].nome}`,
    tema,
    estado: estadoDoCenario(cenario, { fluido: p.fluidoId, expansao: p.expansao, compressor: p.compressor }),
    acessorios: p.acessorios,
  });
}

/** As 6 prévias pedidas: Escuro e Clean × Normal, Falta de gás e Filtro obstruído. */
export const PREVIEWS_REFRIGERATION_CANVAS: readonly PreviewCanvas[] = Object.freeze(
  (['escuro', 'clean'] as const).flatMap((tema) =>
    (['NORMAL', 'FALTA_DE_GAS', 'FILTRO_SECADOR_OBSTRUIDO'] as const).map((c) => previewDe(tema, c))),
);

export function PreviewRefrigerationCanvas({ preview, animar = true }: { preview: PreviewCanvas; animar?: boolean }) {
  return (
    <figure style={{ margin: 0, background: tokensDoTema(preview.tema).fundo, padding: '8px', borderRadius: '12px' }}>
      <RefrigerationCanvas estado={preview.estado} acessorios={preview.acessorios} tema={preview.tema} animar={animar} />
      <figcaption style={{ color: tokensDoTema(preview.tema).texto, font: '600 14px system-ui', padding: '6px 2px 0' }}>{preview.titulo}</figcaption>
    </figure>
  );
}

export function RefrigerationCanvasPreviews({ previews = PREVIEWS_REFRIGERATION_CANVAS, animar = true }: { previews?: readonly PreviewCanvas[]; animar?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
      {previews.map((p) => <PreviewRefrigerationCanvas key={p.id} preview={p} animar={animar} />)}
    </div>
  );
}
