/**
 * Motor visual do simulador frigorífico: Canvas 2D quadrado (1:1) com o circuito inteiro.
 *
 * Camadas, de trás para frente:
 *   1. fundo + ventiladores girando (a cada quadro)
 *   2. carcaças translúcidas, aletas, paredes dos tubos e, sem hunting, o fluido colorido   (cache)
 *   3. fluido colorido, só quando a frente de evaporação oscila (hunting)            (a cada quadro)
 *   4. partículas andando pelo trajeto do CircuitPathSampler                        (a cada quadro)
 *   5. geada, peças da linha, compressor em corte (partes fixas), rótulos e sondas    (cache)
 *   6. mecanismo do compressor, correia, espuma e calor (CompressorRenderer)         (a cada quadro)
 *   7. bolhas no visor, trecho destacado pelo sumário, alertas e moldura de foco      (a cada quadro)
 *
 * As camadas em cache só são refeitas quando muda o tamanho, o tema ou o circuito (o mesmo papel do
 * drawWithCache). O quadro não aloca memória: o trajeto foi amostrado uma vez em Float32Array e as
 * partículas são um Float32Array de posições s ∈ [0, 1).
 *
 * Zoom suave (ZoomSuave): tocar numa peça, ou escolhê-la no sumário ou nos menus, aproxima com moldura de
 * foco. Arrasto só com zoom (sem zoom o dedo rola a tela), pinça para aproximar e botão fixo 100%.
 * Enquanto o zoom anda, as camadas em cache são esticadas; quando a vista para, elas são repintadas
 * ampliadas, para o desenho ficar nítido.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  DIAGNOSTIC_SCENARIOS, EQUIPMENT_PRESETS, GEOMETRIA, PIPE_SEGMENTS, circuitPathSampler, estadoDoCenario,
  type AcessoriosComerciais, type CircuitDiagramState, type CircuitPathSampler, type ComponenteCircuito,
  type DiagnosticScenario, type DiagnosticScenarioId, type EstadoFisicoId, type PresetId,
} from '../../../core/simulador';
import {
  LARGURA, caminhoRetArredondado, expandir, fonte, ret, retCentro, sobrepoe,
  type Ctx2D, type Ponto, type Retangulo,
} from './desenho';
import {
  CASCOS, desenharCasco, desenharGeadaDoCircuito, desenharMarcaParado, desenharRotuloTrocador,
  desenharTubosDoTrocador, desenharVentilador, planoGeada, planoSerpentina,
  type PlanoGeada, type PlanoSerpentina,
} from './SerpentineRenderer';
import {
  desenharBolhasVisor, desenharPecas, desenharRotulos, desenharSondas, desenharVETMovel, pecaDoPlano, planoLinha,
  type IdPeca, type PlanoLinha,
} from './LineComponentsRenderer';
import {
  CAIXA_COMPRESSOR, desenharCompressorFixo, desenharCompressorMovel, nomeDoCompressor, planoCompressor, prepararCompressor,
  type PlanoCompressor, type RecursosCompressor,
} from './CompressorRenderer';
import {
  ESCALA_MAX, alvoNoPonto, aproximarVista, arrastarVista, caixaDoAlvo, comZoom, copiarVista, distanciaVista,
  limitarVista, origemX, origemY, rotuloEscala, telaParaNormal, vistaInicial, vistaParaCaixa, zoomNoPonto,
  type AlvoToque, type Vista,
} from './ZoomSuave';
import {
  COR, FASE, codigoFase, corDoAlerta, indiceCorFluido, mascaraDoEstadoFisico, paletaFluido, temaCanvasDoDocumento,
  textoDoSelo, tokensDoTema, zonaTermica, type PaletaFluido, type SimulatorColorTokens, type TemaCanvas,
} from './SimulatorColorTokens';

export { CAIXA_COMPRESSOR };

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
  /**
   * Trajeto das partículas: o mesmo, com os cantos de 90° arredondados (média móvel das posições), e a
   * normal (−ty, tx) dele. Sem isso a partícula fora do centro do tubo pula de lado ao virar o canto.
   */
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly nx: Float32Array;
  readonly ny: Float32Array;
}

/** Raio (em fração do lado) da média que arredonda os cantos do trajeto das partículas. */
export const RAIO_CANTO_PARTICULAS = 0.01;

/** Amostra o trajeto em n pontos igualmente espaçados (s = (i + 0.5) / n). */
export function montarTabelaTrajeto(n = 2400, sampler: CircuitPathSampler = circuitPathSampler): TabelaTrajeto {
  const t: TabelaTrajeto = {
    n,
    x: new Float32Array(n), y: new Float32Array(n), tx: new Float32Array(n), ty: new Float32Array(n),
    segmento: new Uint8Array(n), trocador: new Uint8Array(n), fracaoTrocador: new Float32Array(n),
    px: new Float32Array(n), py: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n),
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
  // Cantos arredondados: média das posições numa janela simétrica (o circuito é fechado: dá a volta).
  const m = Math.max(1, Math.round(RAIO_CANTO_PARTICULAS / (sampler.comprimentoTotal / n)));
  for (let i = 0; i < n; i++) {
    let sx = 0, sy = 0;
    for (let j = -m; j <= m; j++) {
      const k = (i + j + n) % n;
      sx += t.x[k]; sy += t.y[k];
    }
    t.px[i] = sx / (2 * m + 1);
    t.py[i] = sy / (2 * m + 1);
  }
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n;
    let dx = t.px[b] - t.px[a], dy = t.py[b] - t.py[a];
    const d = Math.hypot(dx, dy);
    if (d > 1e-9) { dx /= d; dy /= d; } else { dx = t.tx[i]; dy = t.ty[i]; }
    t.nx[i] = -dy;
    t.ny[i] = dx;
  }
  return Object.freeze(t);
}

/**
 * Média móvel "para trás" (janela [i − m, i], dando a volta no circuito) de origem em destino. É um atraso
 * de transporte: o que muda num ponto aparece aos poucos rio abaixo, nunca antes dele (as bolhas da
 * expansão não aparecem antes da válvula). Não aloca: rascunho tem n + 1 posições.
 */
export function suavizarParaTras(origem: ArrayLike<number>, destino: Float32Array, m: number, rascunho: Float64Array): void {
  const n = destino.length;
  rascunho[0] = 0;
  for (let i = 0; i < n; i++) rascunho[i + 1] = rascunho[i] + origem[i];
  const total = rascunho[n], janela = m + 1;
  for (let i = 0; i < n; i++) {
    const a = i - m;
    const soma = a >= 0 ? rascunho[i + 1] - rascunho[a] : rascunho[i + 1] + total - rascunho[n + a];
    destino[i] = soma / janela;
  }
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

/**
 * Passo da física das partículas (s). Um quadro a 60 Hz anda 4 passos e um a 120 Hz anda 2, do mesmo
 * tamanho: o refrigerante anda igual nas duas taxas de tela (e em qualquer outra, a menos do arredondamento).
 */
export const PASSO_FISICO = 1 / 240;

/**
 * Avança as partículas dt segundos com a velocidade (já suavizada) de cada ponto da tabela, em passos fixos
 * de PASSO_FISICO. Só números: roda a cada quadro sem alocar.
 */
export function avancarParticulasSuave(p: Float32Array, dtS: number, velocidade: Float32Array): void {
  const n = velocidade.length;
  const passos = Math.max(1, Math.ceil(dtS / PASSO_FISICO - 1e-6));
  const h = (Math.max(0, dtS) * VELOCIDADE_BASE) / passos;
  if (h === 0) return;
  for (let i = 0; i < p.length; i++) {
    let s = p[i];
    for (let q = 0; q < passos; q++) {
      let k = (s * n) | 0;
      if (k >= n) k = n - 1;
      s += h * velocidade[k];
      s -= Math.floor(s);
    }
    p[i] = s;
  }
}

/**
 * Quanto do fluido, no desenho das partículas, é vapor (0 só líquido, 1 só vapor). É o título, com duas
 * exceções: o flash gas aparece com mais bolhas que o título real (para dar para ver) e a compressão é vapor.
 */
export function fracaoVaporVisual(fase: number, titulo: number): number {
  switch (fase) {
    case FASE.VAPOR_ALTA: case FASE.VAPOR_BAIXA: case FASE.COMPRIMINDO: return 1;
    case FASE.LIQUIDO: return 0;
    case FASE.FLASH: return 0.35;
    default: return Math.min(1, Math.max(0, titulo));
  }
}

const suave01 = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Qual fase é a contínua (0 líquido com bolhas, 1 vapor com gotas). Muda aos poucos no fim da evaporação e
 * no começo da condensação (escoamento anular): as bolhas se alongam em filetes de vapor, e vice-versa.
 */
export function continuidadeVapor(fase: number, titulo: number): number {
  switch (fase) {
    case FASE.VAPOR_ALTA: case FASE.VAPOR_BAIXA: case FASE.COMPRIMINDO: case FASE.LIQUIDO_SUCCAO: return 1;
    case FASE.LIQUIDO: case FASE.FLASH: return 0;
    default: return suave01(0.72, 0.98, titulo);
  }
}

/** Lado de alta (vapor de descarga, condensando, líquido, flash) ou de baixa. */
const ladoDeAlta = (fase: number) => fase <= FASE.FLASH;

/** Cor (índice da paleta) da parcela de vapor e da de líquido no ponto. */
export function corParcelaVapor(fase: number): number {
  return fase === FASE.FLASH ? COR.FLASH : ladoDeAlta(fase) ? COR.VAPOR_ALTA : COR.VAPOR_BAIXA;
}
export function corParcelaLiquido(fase: number): number {
  return ladoDeAlta(fase) ? COR.LIQUIDO_ALTA : fase === FASE.LIQUIDO_SUCCAO ? COR.LIQUIDO_SUCCAO : COR.EVAPORANDO_0;
}
/** As cores que as partículas usam (cada uma vira um único preenchimento por quadro). */
const CORES_PARTICULA = [COR.VAPOR_ALTA, COR.FLASH, COR.VAPOR_BAIXA, COR.LIQUIDO_ALTA, COR.LIQUIDO_SUCCAO, COR.EVAPORANDO_0] as const;

/** Paredes de cobre das linhas (fora dos trocadores e do compressor), seguindo a tabela do trajeto. */
export function desenharParedes(ctx: Ctx2D, L: number, tab: TabelaTrajeto, t: SimulatorColorTokens): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LARGURA.parede * L;
  ctx.strokeStyle = t.tuboParede;
  // Cada trecho recebe borda sombreada e reflexo do cobre antes da camada do fluido.
  const pintarTrecho = () => {
    ctx.lineWidth = LARGURA.parede * L * 1.1;
    ctx.strokeStyle = t.tema === 'escuro' ? '#472f27' : '#75584a';
    ctx.stroke();
    ctx.lineWidth = LARGURA.parede * L;
    ctx.strokeStyle = t.tuboParede;
    ctx.stroke();
    ctx.lineWidth = LARGURA.parede * L * 0.81;
    ctx.strokeStyle = t.tema === 'escuro' ? '#edb489' : '#d99e75';
    ctx.stroke();
    ctx.lineWidth = LARGURA.parede * L * .73;
    ctx.strokeStyle = '#a66547';
    ctx.stroke();
  };
  let aberto = false;
  for (let i = 0; i < tab.n; i++) {
    const fora = tab.segmento[i] === SEG_COMPRESSOR || tab.trocador[i] !== TROCADOR.NENHUM;
    if (fora) {
      if (aberto) { pintarTrecho(); aberto = false; }
      continue;
    }
    if (!aberto) { ctx.beginPath(); ctx.moveTo(tab.x[i] * L, tab.y[i] * L); aberto = true; } else ctx.lineTo(tab.x[i] * L, tab.y[i] * L);
  }
  if (aberto) pintarTrecho();
}

/**
 * Fluido dentro dos tubos, com a cor do estado físico em cada ponto (degradê ao longo dos passes).
 * Junta os pontos seguidos de mesma cor num traço só. Não aloca memória.
 * so: só os pontos desse trocador (TROCADOR.*); exceto: todos menos os desse trocador. −1 = sem filtro.
 */
export function desenharNucleoFluido(ctx: Ctx2D, L: number, tab: TabelaTrajeto, fase: Uint8Array, titulo: Float32Array,
  paleta: PaletaFluido, so = -1, exceto = -1): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LARGURA.nucleo * L;
  let cor = -1;
  for (let i = 0; i < tab.n; i++) {
    const tr = tab.trocador[i];
    if (tab.segmento[i] === SEG_COMPRESSOR || (so >= 0 && tr !== so) || tr === exceto) {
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


// ── Alvos de toque e zoom ───────────────────────────────────────────────────

/** Peças e trechos que podem ser tocados ou escolhidos nos menus (além das peças da linha). */
export type IdAlvo =
  | ComponenteCircuito | IdPeca | 'linha_liquido' | 'bulbo' | 'sensor_s2'
  | 'sonda_SC' | 'sonda_SH' | 'sonda_DT' | 'sonda_PA' | 'sonda_PB';

/** Peça (moldura de foco) ou trecho do circuito com um estado físico (destaque do trecho). */
export type FocoCanvas = { readonly tipo: 'peca'; readonly id: string } | { readonly tipo: 'estado'; readonly id: EstadoFisicoId };

/** Tudo o que o dedo pode tocar no desenho. A menor caixa sob o dedo vence (peça pequena dentro de linha). */
export function montarAlvos(linha: PlanoLinha, comp: PlanoCompressor): readonly AlvoToque[] {
  const a: AlvoToque[] = [];
  const add = (id: IdAlvo, caixa: Retangulo) => a.push(Object.freeze({ id, caixa }));
  add('compressor', comp.caixaTotal);
  add('condensador', CASCOS.condensador);
  add('evaporador', CASCOS.evaporador);
  for (const p of linha.pecas) add(p.id, p.caixa);
  if (linha.expansao.bulbo) add('bulbo', expandir(linha.expansao.bulbo, 0.006));
  if (linha.expansao.sensorS2) add('sensor_s2', expandir(linha.expansao.sensorS2, 0.006));
  for (const c of ['linha_descarga', 'linha_succao'] as const) for (const k of caixasDoComponente(c, linha)) add(c, k);
  const G = GEOMETRIA;
  add('linha_liquido', ret(G.xEsquerda - 0.022, G.yCondensador[2] - 0.012, 0.044, G.yExpansao - G.yCondensador[2]));
  for (const s of linha.sondas) {
    const larg = 0.024 + 0.015 * s.texto.length;
    add(`sonda_${s.id}` as IdAlvo, ret(s.etiqueta.x - larg / 2 - 0.004, s.etiqueta.y - 0.025, larg + 0.008, 0.05));
  }
  return Object.freeze(a);
}

/**
 * Caixas (x0, y0, x1, y1 seguidos) das peças montadas sobre o tubo: tanque, filtro, visor, válvulas, bulbo,
 * compressor... As partículas são desenhadas por cima das peças (numa camada só), então somem dentro delas.
 */
export function montarMascaras(linha: PlanoLinha, comp: PlanoCompressor): Float32Array {
  const caixas: Retangulo[] = [comp.caixaTotal];
  for (const p of linha.pecas) caixas.push(p.caixa);
  if (linha.expansao.bulbo) caixas.push(linha.expansao.bulbo);
  if (linha.expansao.sensorS2) caixas.push(linha.expansao.sensorS2);
  const m = new Float32Array(caixas.length * 4);
  caixas.forEach((c, i) => { m.set([c.x, c.y, c.x + c.w, c.y + c.h], i * 4); });
  return m;
}

/** Caixa (normalizada) dos pontos do trajeto cujo estado físico está na máscara; null se nenhum. */
export function caixaDasFases(tab: TabelaTrajeto, fase: Uint8Array, mascara: number): Retangulo | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tab.n; i++) {
    if (tab.segmento[i] === SEG_COMPRESSOR || ((mascara >> fase[i]) & 1) === 0) continue;
    x0 = Math.min(x0, tab.x[i]); y0 = Math.min(y0, tab.y[i]);
    x1 = Math.max(x1, tab.x[i]); y1 = Math.max(y1, tab.y[i]);
  }
  if (x0 === Infinity) return null;
  const m = LARGURA.parede / 2;
  return ret(x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m);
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
/** opaca: a camada cobre tudo (sem transparência); deixa copiar sem misturar, mais barato. */
export type CriarCamada = (lado: number, opaca?: boolean) => Camada;

/** Camada fora da tela (OffscreenCanvas quando existe, senão um <canvas> solto). */
export function criarCamadaNavegador(lado: number, opaca = false): Camada {
  const opcoes = opaca ? { alpha: false } : undefined;
  if (typeof OffscreenCanvas !== 'undefined') {
    const c = new OffscreenCanvas(lado, lado);
    return { ctx: c.getContext('2d', opcoes) as unknown as Ctx2D, imagem: c };
  }
  const c = document.createElement('canvas');
  c.width = lado; c.height = lado;
  return { ctx: c.getContext('2d', opcoes) as CanvasRenderingContext2D, imagem: c };
}

const SEM_TRACO: number[] = [];
export const N_PARTICULAS = 240;
const PAI = Math.PI * 2;
/** Tempo com a vista parada até repintar as camadas ampliadas (nítidas). */
export const ESPERA_NITIDO = 0.12;
/** Janelas das médias "para trás" (em fração do comprimento do circuito): velocidade e aparência das partículas. */
const JANELA_VELOCIDADE = 0.004, JANELA_APARENCIA = 0.007;

/**
 * Abertura da VET (0 fechada, 1 toda aberta) no cenário, no instante tempoS.
 *
 * Sem oscilação ela fica parada no ponto do cenário (SH alto abre mais; retorno de líquido = alimentando
 * demais). No hunting é a mesma onda da frente de evaporação adiantada de 1/4 de período: a frente
 * (fim = base + A·sen ωt) avança enquanto a válvula está mais aberta que o normal (abertura = base + a·cos ωt),
 * e o bulbo, que sente o SH com atraso, manda abrir quando a frente recuou. É o laço que sustenta a oscilação.
 */
export function aberturaVET(cenario: DiagnosticScenario, tempoS: number): number {
  const p = cenario.perfil;
  const base = p.tituloSuccao < 1 ? 0.95 : Math.min(1, Math.max(0.15, 0.55 + (0.82 - p.fimEvaporacao) * 0.85));
  if (!p.oscilacao) return base;
  const t = Number.isFinite(tempoS) ? tempoS : 0;
  return Math.min(1, Math.max(0.05, base + 0.32 * Math.cos((PAI * t) / p.oscilacao.periodoS)));
}

export class MotorCanvasFrigorifico {
  readonly tabela: TabelaTrajeto;
  /** Estado físico (código) e título em cada ponto da tabela, para o cenário atual. */
  readonly fase: Uint8Array;
  readonly titulo: Float32Array;
  /** Velocidade relativa suavizada em cada ponto (a das partículas). */
  readonly velocidadePonto: Float32Array;
  /** Fração de vapor e continuidade do vapor suavizadas (aparência das partículas). */
  readonly fracaoVapor: Float32Array;
  readonly continuidade: Float32Array;
  /** Posição s ∈ [0, 1) de cada partícula. */
  readonly particulas: Float32Array;
  /** Desvio lateral fixo de cada partícula dentro do tubo (−1 a 1). */
  readonly desvio: Float32Array;
  /** Quantas camadas em cache foram criadas (para conferir o cache nos testes). */
  camadasCriadas = 0;
  /** Quantas vezes as camadas ampliadas foram repintadas (zoom parado). */
  pinturasAmpliadas = 0;
  tempo = 0;
  /** Vista atual (anda suavemente até a vista alvo). */
  readonly vista: Vista = vistaInicial();
  readonly vistaAlvo: Vista = vistaInicial();
  /** Dedo na tela (arrasto ou pinça): não repinta ampliado no meio do gesto. */
  gestoAtivo = false;
  /** Sem animação (menos movimento ou quadro parado): o zoom vai direto e sai nítido na hora. */
  semAnimacao = false;

  private cfg: ConfigCanvas | null = null;
  private chave = '';
  private chaveCamadas = '';
  private cenarioAtual: DiagnosticScenario | null = null;
  private L = 0;
  /** Camadas em cache: tubos (transparente), peças (transparente) e base (fundo + tubos + peças, opaca). */
  private tubos: Camada | null = null;
  private pecas: Camada | null = null;
  private base: Camada | null = null;
  private tubosAmpliados: Camada | null = null;
  private pecasAmpliadas: Camada | null = null;
  private baseAmpliada: Camada | null = null;
  private ladoAmpliado = 0;
  private vistaAmpliada: Vista | null = null;
  /** Repintura nítida em 6 quadros (tubos, peças e base; cada uma pintada e depois rasterizada). */
  private etapaAmpliada = 0;
  private readonly vistaPendente: Vista = vistaInicial();
  /** Canvas de 1×1 para forçar a rasterização de uma camada (ver rasterizarJa). */
  private umPixel: Camada | null = null;
  private tokens: SimulatorColorTokens = tokensDoTema('escuro');
  private paleta: PaletaFluido = paletaFluido(this.tokens);
  private serpentinas: readonly PlanoSerpentina[] = [];
  private linha: PlanoLinha | null = null;
  private geada: PlanoGeada | null = null;
  private compressor: PlanoCompressor = planoCompressor({ principio: 'alternativo', construcao: 'hermetico' });
  private recursosCompressor: RecursosCompressor | null = null;
  private alvosToque: readonly AlvoToque[] = [];
  private alertasAtuais: readonly AlertaDesenho[] = [];
  private tracos: number[][] = [];
  private tracoDestaque: number[] = [0, 0];
  private tracoCapilar: number[] = [0, 0];
  private fluidoDinamico = false;
  /** Regiões redesenhadas a cada quadro por baixo das peças (ventiladores girando, evaporador no hunting). */
  private remendos: readonly Retangulo[] = [];
  /** Caixas (x0, y0, x1, y1) das peças por cima do tubo: as partículas somem dentro delas. */
  private mascaras: Float32Array = new Float32Array(0);
  private angulo = 0;
  private versao = 0;
  private inset = 0;
  private paradoS = Infinity;
  private foco: Retangulo | null = null;
  private mascaraDestaque = 0;
  private mudou = true;
  private tS = 1;
  private tX = 0;
  private tY = 0;
  private readonly bruto: Float32Array;
  private readonly rascunho: Float64Array;
  private readonly janelaVelocidade: number;
  private readonly janelaAparencia: number;
  // Rascunho das partículas (um quadro calcula tudo e desenha por cor, sem alocar).
  private readonly limiar: Float32Array;
  private readonly pX: Float32Array;
  private readonly pY: Float32Array;
  private readonly pA: Float32Array;
  private readonly pB: Float32Array;
  private readonly pAng: Float32Array;
  private readonly pCor: Uint8Array;
  /** 0 não desenha, 1 parcela (elipse), 2 seta do sentido do fluxo. */
  private readonly pTipo: Uint8Array;
  private readonly pAnel: Uint8Array;

  constructor(private readonly criarCamada: CriarCamada = criarCamadaNavegador,
    private readonly sampler: CircuitPathSampler = circuitPathSampler, nParticulas = N_PARTICULAS) {
    this.tabela = montarTabelaTrajeto(2400, sampler);
    const n = this.tabela.n;
    this.fase = new Uint8Array(n);
    this.titulo = new Float32Array(n);
    this.velocidadePonto = new Float32Array(n).fill(1);
    this.fracaoVapor = new Float32Array(n);
    this.continuidade = new Float32Array(n);
    this.bruto = new Float32Array(n);
    this.rascunho = new Float64Array(n + 1);
    const celula = sampler.comprimentoTotal / n;
    this.janelaVelocidade = Math.max(1, Math.round((JANELA_VELOCIDADE * sampler.comprimentoTotal) / celula));
    this.janelaAparencia = Math.max(1, Math.round((JANELA_APARENCIA * sampler.comprimentoTotal) / celula));
    this.particulas = new Float32Array(nParticulas);
    this.desvio = new Float32Array(nParticulas);
    this.limiar = new Float32Array(nParticulas);
    for (let i = 0; i < nParticulas; i++) {
      this.desvio[i] = (((i * 0.618034) % 1) * 2 - 1);
      // Em que fração de vapor a parcela i deixa de ser líquido e vira vapor (espalhado de 0,04 a 0,96).
      this.limiar[i] = 0.04 + 0.92 * ((i * 0.7548777 + 0.31) % 1);
    }
    this.pX = new Float32Array(nParticulas); this.pY = new Float32Array(nParticulas);
    this.pA = new Float32Array(nParticulas); this.pB = new Float32Array(nParticulas);
    this.pAng = new Float32Array(nParticulas);
    this.pCor = new Uint8Array(nParticulas); this.pTipo = new Uint8Array(nParticulas); this.pAnel = new Uint8Array(nParticulas);
  }

  get alertas(): readonly AlertaDesenho[] { return this.alertasAtuais; }
  get planoLinha(): PlanoLinha | null { return this.linha; }
  get planosSerpentina(): readonly PlanoSerpentina[] { return this.serpentinas; }
  get planoCompressor(): PlanoCompressor { return this.compressor; }
  get alvos(): readonly AlvoToque[] { return this.alvosToque; }
  get lado(): number { return this.L; }
  get focoAtual(): Retangulo | null { return this.foco; }
  get destaqueAtual(): number { return this.mascaraDestaque; }
  /** Regiões redesenhadas a cada quadro por baixo das peças. */
  get regioesDinamicas(): readonly Retangulo[] { return this.remendos; }
  /** Abertura atual da VET (0 a 1); 0 sem VET. */
  get aberturaVET(): number {
    return this.linha?.expansao.tipo === 'vet' && this.cenarioAtual ? aberturaVET(this.cenarioAtual, this.tempo) : 0;
  }

  /** Troca o circuito, o tema ou as opções. Só refaz o que mudou. */
  configurar(cfg: ConfigCanvas): void {
    const e = cfg.estado;
    const chave = [cfg.tema, e.cenario.id, JSON.stringify(e.expansao), JSON.stringify(e.compressor), e.componentes.join(','),
      e.destaques.map((d) => `${d.componente}:${d.nivel}:${d.secundario}`).join(','),
      JSON.stringify(cfg.acessorios ?? null), cfg.visorUmido ? 1 : 0].join('|');
    this.cfg = cfg;
    if (chave === this.chave) return;
    this.chave = chave;
    this.mudou = true;
    this.tokens = tokensDoTema(cfg.tema);
    this.paleta = paletaFluido(this.tokens);
    this.serpentinas = Object.freeze([planoSerpentina('condensador', e.cenario), planoSerpentina('evaporador', e.cenario)]);
    this.linha = planoLinha(e, cfg.acessorios ?? null, { visorUmido: cfg.visorUmido });
    this.geada = planoGeada(e.efeitos);
    this.compressor = planoCompressor(e.compressor, e.efeitos);
    this.alvosToque = montarAlvos(this.linha, this.compressor);
    this.alertasAtuais = montarAlertas(e, this.linha, this.tokens);
    this.fluidoDinamico = e.cenario.perfil.oscilacao !== null;
    this.remendos = Object.freeze(this.serpentinas.flatMap((s) => {
      if (this.fluidoDinamico && s.trocador === 'evaporador') return [expandir(s.casco, 0.006)];
      const v = s.ventilador;
      return v.girando ? [retCentro(v.cx, v.cy, 2.3 * v.r, 2.3 * v.r)] : [];
    }));
    this.mascaras = montarMascaras(this.linha, this.compressor);
    if (this.cenarioAtual?.id !== e.cenario.id) {
      this.cenarioAtual = e.cenario;
      preencherEstados(this.tabela, e.cenario, this.tempo, this.fase, this.titulo, this.sampler);
      this.atualizarTabelasVisuais();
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
    this.mudou = true;
    this.prepararTracos();
  }

  /** Força refazer as camadas em cache (ex.: a fonte terminou de carregar). */
  invalidar(): void {
    this.versao++;
    this.mudou = true;
  }

  // ── Zoom ──

  /** Fração da altura coberta embaixo (cartão compacto): o enquadramento deixa a peça acima dele. */
  definirInset(fracao: number): void {
    this.inset = Math.min(0.6, Math.max(0, Number.isFinite(fracao) ? fracao : 0));
  }

  /** Vai para a vista (suave, ou direto sem animação). */
  irParaVista(v: Vista, instantaneo = this.semAnimacao): void {
    copiarVista(v, this.vistaAlvo);
    limitarVista(this.vistaAlvo, ESCALA_MAX, this.inset);
    if (instantaneo) copiarVista(this.vistaAlvo, this.vista);
    this.paradoS = 0;
    this.mudou = true;
  }

  /** Aproxima sobre a caixa (normalizada), centrada acima do cartão compacto. */
  focarCaixa(c: Retangulo, instantaneo = this.semAnimacao): void {
    this.irParaVista(vistaParaCaixa(c, { insetInferior: this.inset }), instantaneo);
  }

  voltarAo100(instantaneo = this.semAnimacao): void {
    this.irParaVista(vistaInicial(), instantaneo);
  }

  /** Pinça: escala pelo fator mantendo parado o ponto (fx, fy) da tela (frações do lado). */
  pincar(fator: number, fx: number, fy: number): void {
    zoomNoPonto(this.vista, fator, fx, fy, ESCALA_MAX, this.inset);
    copiarVista(this.vista, this.vistaAlvo);
    this.paradoS = 0;
    this.mudou = true;
  }

  /** Arrasto em frações da tela (só com zoom). */
  arrastar(dfx: number, dfy: number): void {
    arrastarVista(this.vista, dfx, dfy, ESCALA_MAX, this.inset);
    copiarVista(this.vista, this.vistaAlvo);
    this.paradoS = 0;
    this.mudou = true;
  }

  /** Ponto do desenho sob (fx, fy) da tela. */
  pontoNaTela(fx: number, fy: number): Ponto {
    return telaParaNormal(this.vista, fx, fy);
  }

  /** Id da peça sob (fx, fy) da tela, ou null. */
  alvoEm(fx: number, fy: number): string | null {
    return alvoNoPonto(this.alvosToque, this.pontoNaTela(fx, fy));
  }

  caixaDoAlvo(id: string): Retangulo | null {
    return caixaDoAlvo(this.alvosToque, id);
  }

  /** Caixa do trecho onde o fluido está no estado físico (no instante atual). */
  caixaDoEstado(id: EstadoFisicoId): Retangulo | null {
    return caixaDasFases(this.tabela, this.fase, mascaraDoEstadoFisico(id));
  }

  /** Moldura de foco em volta da caixa (null tira). */
  definirFoco(c: Retangulo | null): void {
    this.foco = c;
    this.mudou = true;
  }

  /** Destaca no desenho os trechos com as fases da máscara (0 tira). */
  definirDestaque(mascara: number): void {
    this.mascaraDestaque = mascara | 0;
    this.mudou = true;
  }

  /**
   * Avança a animação dtS segundos do fluido (partículas, mecanismos, ventiladores, frente de evaporação) e
   * tempoCamera segundos do zoom. Em câmera lenta o fluido anda ¼ e o zoom continua no tempo real. Não aloca.
   */
  avancar(dtS: number, tempoCamera = dtS): void {
    const dt = Number.isFinite(dtS) ? Math.min(0.1, Math.max(0, dtS)) : 0;
    if (dt > 0) {
      this.tempo += dt;
      this.angulo = (this.angulo + dt * 7.5) % PAI;
      const cen = this.cenarioAtual;
      if (cen && this.fluidoDinamico) {
        atualizarFrenteEvaporacao(this.tabela, cen, this.tempo, this.fase, this.titulo, this.sampler);
        this.atualizarTabelasVisuais();
      }
      avancarParticulasSuave(this.particulas, dt, this.velocidadePonto);
    }
    const dtCamera = Number.isFinite(tempoCamera) ? Math.min(0.1, Math.max(0, tempoCamera)) : 0;
    const andando = aproximarVista(this.vista, this.vistaAlvo, dtCamera);
    if (andando || this.gestoAtivo) this.paradoS = 0; else this.paradoS += dtCamera;
  }

  /**
   * Algo mudaria na tela se desenhasse agora? Com a animação parada (pausa), só o zoom andando, um gesto, a
   * repintura nítida pendente ou uma troca de configuração pedem quadro novo.
   */
  precisaDesenhar(): boolean {
    if (this.mudou || this.gestoAtivo || this.paradoS < ESPERA_NITIDO + 0.05) return true;
    const v = this.vista;
    if (!comZoom(v)) return false;
    return this.vistaAmpliada === null || this.ladoAmpliado !== this.L || distanciaVista(this.vistaAmpliada, v) >= 1e-4;
  }

  /** Desenha o quadro atual. Não aloca (as camadas em cache só são refeitas quando algo mudou). */
  desenhar(ctx: Ctx2D): void {
    const L = this.L;
    if (!this.cfg || !this.linha || L <= 0) return;
    this.mudou = false;
    this.garantirCamadas();
    const v = this.vista, zoom = comZoom(v);
    let nitido = false;
    if (zoom) {
      nitido = this.ampliadaPronta();
      if (!nitido && !this.gestoAtivo && (this.semAnimacao || this.paradoS >= ESPERA_NITIDO)) {
        nitido = this.semAnimacao ? this.repintarAmpliadasJa() : this.passoAmpliado();
      }
      this.tS = v.escala;
      this.tX = -origemX(v) * v.escala * L;
      this.tY = -origemY(v) * v.escala * L;
      ctx.save();
      if (!nitido) this.aplicarVista(ctx);
    }
    // 1. Base opaca: fundo, ventiladores, carcaças, tubos, fluido e peças (uma imagem só)
    ctx.drawImage(nitido ? this.baseAmpliada!.imagem : this.base!.imagem, 0, 0);
    if (nitido) this.aplicarVista(ctx);
    // 2. Remendos por baixo das peças: ventiladores girando e, no hunting, o evaporador com a frente oscilando
    // (só os que aparecem: com zoom num canto da bancada os ventiladores costumam ficar fora da tela)
    const vx = origemX(v), vy = origemY(v), ve = 1 / v.escala;
    for (let i = 0; i < this.remendos.length; i++) {
      const r = this.remendos[i];
      if (r.x > vx + ve || r.x + r.w < vx || r.y > vy + ve || r.y + r.h < vy) continue;
      this.desenharRemendo(ctx, r, nitido);
    }
    // 3. Partículas (somem dentro das peças)
    this.desenharParticulas(ctx);
    // 4. VET, mecanismo do compressor, bolhas no visor, trecho destacado, alertas e moldura de foco
    this.desenharExpansaoEmMovimento(ctx);
    desenharCompressorMovel(ctx, this.recursosCompressor!, this.tempo);
    desenharBolhasVisor(ctx, L, this.linha, this.tokens, this.tempo);
    this.desenharDestaque(ctx);
    this.desenharAlertas(ctx);
    this.desenharFoco(ctx);
    if (zoom) ctx.restore();
  }

  /**
   * avancar + desenhar. velocidade: 1 normal, 0.25 câmera lenta, 0 pausa (o zoom segue no tempo real).
   * Devolve false quando não precisou desenhar (pausado e nada mudou).
   */
  quadro(ctx: Ctx2D, dtS: number, velocidade = 1): boolean {
    const v = Number.isFinite(velocidade) ? Math.max(0, velocidade) : 1;
    this.avancar(dtS * v, dtS);
    if (v === 0 && !this.precisaDesenhar()) return false;
    this.desenhar(ctx);
    return true;
  }

  private aplicarVista(ctx: Ctx2D): void {
    ctx.setTransform(this.tS, 0, 0, this.tS, this.tX, this.tY);
  }

  /**
   * Redesenha uma região (normalizada) por baixo das peças: fundo, ventilador, tubos, fluido dinâmico e
   * peças, recortados nela. As camadas são desenhadas inteiras, mas o recorte limita a pintura à região.
   */
  private desenharRemendo(ctx: Ctx2D, r: Retangulo, nitido: boolean): void {
    const L = this.L, t = this.tokens, zoom = comZoom(this.vista);
    // Recorte em pixels inteiros da tela: um recorte fracionário vira máscara suavizada (caminho lento)
    const e = zoom ? this.tS * L : L, dx = zoom ? this.tX : 0, dy = zoom ? this.tY : 0;
    const x0 = Math.max(0, Math.floor(r.x * e + dx)), y0 = Math.max(0, Math.floor(r.y * e + dy));
    const x1 = Math.min(L, Math.ceil((r.x + r.w) * e + dx)), y1 = Math.min(L, Math.ceil((r.y + r.h) * e + dy));
    ctx.save();
    if (zoom) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.fillStyle = t.fundo;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (zoom) this.aplicarVista(ctx);
    for (let i = 0; i < this.serpentinas.length; i++) {
      const s = this.serpentinas[i].ventilador;
      if (!sobrepoe(r, retCentro(s.cx, s.cy, 2.2 * s.r, 2.2 * s.r))) continue;
      desenharVentilador(ctx, L, s, t, s.girando ? this.angulo * s.sentido + i : 0.4);
    }
    this.camadaNoRemendo(ctx, nitido ? this.tubosAmpliados! : this.tubos!, r, nitido);
    if (this.fluidoDinamico && sobrepoe(r, CASCOS.evaporador)) {
      desenharNucleoFluido(ctx, L, this.tabela, this.fase, this.titulo, this.paleta, TROCADOR.EVAPORADOR);
    }
    this.camadaNoRemendo(ctx, nitido ? this.pecasAmpliadas! : this.pecas!, r, nitido);
    ctx.restore();
  }

  /** Camada em cache: a normal (esticada pela vista) ou a ampliada (já pintada na vista, sem esticar). */
  /**
   * Copia só o pedaço da camada que cai no remendo (drawImage com retângulo de origem): copiar a camada
   * inteira e deixar o recorte descartar o resto custa a tela toda no raster por software.
   */
  private camadaNoRemendo(ctx: Ctx2D, c: Camada, r: Retangulo, ampliada: boolean): void {
    const L = this.L;
    // Na camada ampliada o remendo está em pixels de tela (a vista já foi aplicada ao pintar a camada).
    const e = ampliada ? this.tS * L : L, dx = ampliada ? this.tX : 0, dy = ampliada ? this.tY : 0;
    const x0 = Math.max(0, Math.floor(r.x * e + dx) - 1), y0 = Math.max(0, Math.floor(r.y * e + dy) - 1);
    const x1 = Math.min(L, Math.ceil((r.x + r.w) * e + dx) + 1), y1 = Math.min(L, Math.ceil((r.y + r.h) * e + dy) + 1);
    if (x1 <= x0 || y1 <= y0) return;
    if (ampliada) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c.imagem, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    if (ampliada) this.aplicarVista(ctx);
  }

  /** Recalcula as tabelas suavizadas (velocidade e aparência) a partir da fase e do título. Não aloca. */
  private atualizarTabelasVisuais(): void {
    const n = this.tabela.n, f = this.fase, x = this.titulo, b = this.bruto, r = this.rascunho;
    for (let i = 0; i < n; i++) b[i] = fatorVelocidade(f[i], x[i]);
    suavizarParaTras(b, this.velocidadePonto, this.janelaVelocidade, r);
    for (let i = 0; i < n; i++) b[i] = fracaoVaporVisual(f[i], x[i]);
    suavizarParaTras(b, this.fracaoVapor, this.janelaAparencia, r);
    for (let i = 0; i < n; i++) b[i] = continuidadeVapor(f[i], x[i]);
    suavizarParaTras(b, this.continuidade, this.janelaAparencia, r);
  }

  /** Distribui as partículas e deixa a densidade assentar (mais juntas no líquido) antes do 1º quadro. */
  private aquecer(): void {
    const p = this.particulas;
    for (let i = 0; i < p.length; i++) p[i] = i / p.length;
    for (let k = 0; k < 600; k++) avancarParticulasSuave(p, 1 / 20, this.velocidadePonto);
  }

  private prepararTracos(): void {
    const L = this.L;
    this.alertasAtuais.forEach((a, i) => {
      if (!this.tracos[i]) this.tracos[i] = [0, 0];
      this.tracos[i][0] = a.traco[0] * L;
      this.tracos[i][1] = a.traco[1] * L;
    });
    this.tracoDestaque[0] = 0.012 * L;
    this.tracoDestaque[1] = 0.009 * L;
    this.tracoCapilar[0] = 0.004 * L;
    this.tracoCapilar[1] = 0.034 * L;
  }

  private garantirCamadas(): void {
    const L = this.L;
    const chave = `${L}|${this.chave}|${this.versao}`;
    if (chave === this.chaveCamadas && this.tubos && this.pecas && this.base) return;
    this.chaveCamadas = chave;
    this.recursosCompressor = prepararCompressor(this.compressor, L, this.tokens, this.paleta);
    this.tubos = this.criarCamada(L);
    this.pecas = this.criarCamada(L);
    this.base = this.criarCamada(L, true);
    this.camadasCriadas += 3;
    this.pintarTubos(this.tubos.ctx, null);
    this.pintarPecas(this.pecas.ctx, null);
    this.pintarBase(this.base.ctx, this.tubos, this.pecas, null);
    this.vistaAmpliada = null;
    this.etapaAmpliada = 0;
  }

  private ampliadaPronta(): boolean {
    return this.vistaAmpliada !== null && this.ladoAmpliado === this.L && distanciaVista(this.vistaAmpliada, this.vista) < 1e-4;
  }

  private garantirAmpliadas(): void {
    const L = this.L;
    if (this.tubosAmpliados && this.pecasAmpliadas && this.baseAmpliada && this.ladoAmpliado === L) return;
    this.tubosAmpliados = this.criarCamada(L);
    this.pecasAmpliadas = this.criarCamada(L);
    this.baseAmpliada = this.criarCamada(L, true);
    this.ladoAmpliado = L;
    this.camadasCriadas += 3;
  }

  /** Sem animação: repinta as três camadas ampliadas de uma vez. */
  private repintarAmpliadasJa(): boolean {
    this.etapaAmpliada = 0;
    while (!this.passoAmpliado(false)) { /* tubos, peças, base */ }
    return true;
  }

  /**
   * O navegador só rasteriza o que foi pintado numa camada quando ela é usada. Copiar 1 pixel dela para um
   * canvas de 1×1 obriga a rasterizar agora (sem ler pixels de volta), para o custo cair neste quadro.
   */
  private rasterizarJa(c: Camada): void {
    const um = (this.umPixel ??= this.criarCamada(1));
    um.ctx.clearRect(0, 0, 1, 1);
    um.ctx.drawImage(c.imagem, 0, 0, 1, 1, 0, 0, 1, 1);
  }

  /**
   * Um passo da repintura nítida, um por quadro, para o quadro do fim do zoom não estourar o tempo:
   * pinta os tubos, rasteriza; pinta as peças, rasteriza; monta a base, rasteriza. Sem espalhar
   * (espalhar = false) pula as rasterizações forçadas. Se a vista mexer no meio, recomeça.
   * true quando a base ficou pronta.
   */
  private passoAmpliado(espalhar = true): boolean {
    const v = this.vista;
    if (this.etapaAmpliada > 0 && distanciaVista(this.vistaPendente, v) >= 1e-4) this.etapaAmpliada = 0;
    this.garantirAmpliadas();
    const etapa = this.etapaAmpliada;
    this.etapaAmpliada = etapa + 1;
    switch (etapa) {
      case 0:
        copiarVista(v, this.vistaPendente);
        this.pintarTubos(this.tubosAmpliados!.ctx, v);
        if (!espalhar) this.etapaAmpliada = 2;
        return false;
      case 1: this.rasterizarJa(this.tubosAmpliados!); return false;
      case 2:
        this.pintarPecas(this.pecasAmpliadas!.ctx, v);
        if (!espalhar) this.etapaAmpliada = 4;
        return false;
      case 3: this.rasterizarJa(this.pecasAmpliadas!); return false;
      case 4:
        this.pintarBase(this.baseAmpliada!.ctx, this.tubosAmpliados!, this.pecasAmpliadas!, v);
        if (espalhar) return false;
        break;
      default: this.rasterizarJa(this.baseAmpliada!);
    }
    this.vistaAmpliada = copiarVista(v, this.vistaAmpliada ?? vistaInicial());
    this.etapaAmpliada = 0;
    this.pinturasAmpliadas++;
    return true;
  }

  private comecarCamada(ctx: Ctx2D, v: Vista | null): void {
    const L = this.L;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, L, L);
    if (v) ctx.setTransform(v.escala, 0, 0, v.escala, -origemX(v) * v.escala * L, -origemY(v) * v.escala * L);
  }

  private pintarTubos(ctx: Ctx2D, v: Vista | null): void {
    const L = this.L, t = this.tokens;
    this.comecarCamada(ctx, v);
    for (const s of this.serpentinas) desenharCasco(ctx, L, s, t);
    for (const s of this.serpentinas) desenharTubosDoTrocador(ctx, L, s, t);
    desenharParedes(ctx, L, this.tabela, t);
    // No hunting o evaporador é pintado a cada quadro (no remendo); o resto do fluido fica no cache.
    desenharNucleoFluido(ctx, L, this.tabela, this.fase, this.titulo, this.paleta, -1, this.fluidoDinamico ? TROCADOR.EVAPORADOR : -1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  private pintarPecas(ctx: Ctx2D, v: Vista | null): void {
    const L = this.L, t = this.tokens, linha = this.linha!;
    this.comecarCamada(ctx, v);
    desenharGeadaDoCircuito(ctx, L, this.geada!, t);
    desenharPecas(ctx, L, linha, t, this.paleta);
    desenharCompressorFixo(ctx, this.recursosCompressor!);
    for (const s of this.serpentinas) {
      desenharMarcaParado(ctx, L, s, t);
      desenharRotuloTrocador(ctx, L, s, t);
    }
    desenharRotulos(ctx, L, linha, t);
    desenharSondas(ctx, L, linha, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Base opaca: fundo, ventiladores (parados no ângulo atual), tubos e peças já prontos. */
  private pintarBase(ctx: Ctx2D, tubos: Camada, pecas: Camada, v: Vista | null): void {
    const L = this.L, t = this.tokens;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = t.fundo;
    ctx.fillRect(0, 0, L, L);
    if (v) ctx.setTransform(v.escala, 0, 0, v.escala, -origemX(v) * v.escala * L, -origemY(v) * v.escala * L);
    for (let i = 0; i < this.serpentinas.length; i++) {
      const s = this.serpentinas[i].ventilador;
      desenharVentilador(ctx, L, s, t, s.girando ? this.angulo * s.sentido + i : 0.4);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(tubos.imagem, 0, 0);
    ctx.drawImage(pecas.imagem, 0, 0);
  }

  /**
   * Partes da expansão que se mexem: o capilar com o fluxo andando e, na VET, o diafragma, a haste e a agulha
   * na sede, com a abertura do cenário (no hunting, a onda que comanda a frente de evaporação).
   */
  private desenharExpansaoEmMovimento(ctx: Ctx2D): void {
    const e = this.linha!.expansao, L = this.L;
    if (e.tipo === 'capilar' && e.espiral) {
      ctx.save();
      // O núcleo do tubo enrolado cobre o traçado reto da tabela do circuito.
      ctx.beginPath();
      ctx.moveTo(e.espiral[0] * L, e.espiral[1] * L);
      for (let i = 2; i < e.espiral.length; i += 2) ctx.lineTo(e.espiral[i] * L, e.espiral[i + 1] * L);
      ctx.setLineDash(this.tracoCapilar);
      ctx.lineDashOffset = -this.tempo * 0.05 * L;
      ctx.lineWidth = 0.0024 * L;
      ctx.strokeStyle = this.tokens.texto;
      ctx.stroke();
      ctx.restore();
      ctx.setLineDash(SEM_TRACO);
    } else if (e.tipo === 'vet' && this.cenarioAtual) {
      desenharVETMovel(ctx, L, e, this.tokens, this.paleta, aberturaVET(this.cenarioAtual, this.tempo));
    }
  }

  /**
   * Partículas: cada uma é uma parcela de líquido ou de vapor, conforme a fração de vapor do ponto (cada
   * partícula vira vapor num limiar seu, então a proporção de bolhas acompanha o título). A parcela muda de
   * forma aos poucos: encolhe até sumir no limiar e cresce do outro tipo; as bolhas crescem com o título e
   * se alongam em filetes quando o vapor vira a fase contínua (e o contrário na condensação).
   * Calcula tudo num passe e desenha um preenchimento por cor (poucas chamadas ao Canvas). Não aloca.
   */
  private desenharParticulas(ctx: Ctx2D): void {
    const L = this.L, tab = this.tabela, n = tab.n, p = this.particulas, N = p.length;
    const desvioMax = LARGURA.nucleo * 0.27 * L;
    const margem = 0.02;
    const esquerda = origemX(this.vista) - margem, cima = origemY(this.vista) - margem;
    const extensao = 1 / this.vista.escala + 2 * margem;
    const masc = this.mascaras, nm = masc.length;
    const pX = this.pX, pY = this.pY, pA = this.pA, pB = this.pB, pAng = this.pAng, pCor = this.pCor, pTipo = this.pTipo, pAnel = this.pAnel;
    const tempo = this.tempo;
    for (let i = 0; i < N; i++) {
      pTipo[i] = 0;
      const f = p[i] * n;
      let k = f | 0;
      if (k >= n) k = n - 1;
      if (tab.segmento[k] === SEG_COMPRESSOR) continue;
      const k1 = k + 1 < n ? k + 1 : 0, u = f - k;
      const xn = tab.px[k] + (tab.px[k1] - tab.px[k]) * u, yn = tab.py[k] + (tab.py[k1] - tab.py[k]) * u;
      if (xn < esquerda || xn > esquerda + extensao || yn < cima || yn > cima + extensao) continue;
      let dentro = false;
      for (let j = 0; j < nm; j += 4) {
        if (xn > masc[j] && xn < masc[j + 2] && yn > masc[j + 1] && yn < masc[j + 3]) { dentro = true; break; }
      }
      if (dentro) continue;
      const nx = tab.nx[k], ny = tab.ny[k];
      const fase = this.fase[k], share = this.fracaoVapor[k], c = this.continuidade[k];
      const vapor = suave01(this.limiar[i] - 0.06, this.limiar[i] + 0.06, share);
      // Bolhas no meio do líquido tremem um pouco (ebulição); filetes e gotas andam retos.
      const tremor = vapor > 0.5 && c < 0.9 ? Math.sin(tempo * 9 + i * 1.7) * 0.3 * (1 - c) : 0;
      const off = (this.desvio[i] + tremor) * desvioMax * 0.85;
      pX[i] = xn * L + nx * off;
      pY[i] = yn * L + ny * off;
      pAng[i] = Math.atan2(-nx, ny);
      if (i % 17 === 0) { pTipo[i] = 2; continue; }
      // Tamanho: some no limiar (0,5) e cresce do outro lado, sem trocar de forma de repente.
      const g = Math.sqrt(Math.abs(2 * vapor - 1));
      if (g < 0.08) continue;
      pTipo[i] = 1;
      if (vapor >= 0.5) {
        const rb = (0.0019 + 0.0032 * share) * L;
        pA[i] = g * (rb + (0.0068 * L - rb) * c);
        pB[i] = g * (rb + (0.0011 * L - rb) * c);
        pCor[i] = corParcelaVapor(fase);
        pAnel[i] = c < 0.6 ? 1 : 0;
      } else {
        pA[i] = g * (0.0027 + 0.0014 * c) * L;
        pB[i] = g * (0.0015 + 0.001 * c) * L;
        pCor[i] = corParcelaLiquido(fase);
        pAnel[i] = 0;
      }
    }
    const pal = this.paleta.particula, nucleo = this.paleta.nucleo;
    for (let ci = 0; ci < CORES_PARTICULA.length; ci++) {
      const cor = CORES_PARTICULA[ci];
      let algum = false;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        if (pTipo[i] !== 1 || pCor[i] !== cor) continue;
        const a = pA[i], ang = pAng[i];
        ctx.moveTo(pX[i] + a * Math.cos(ang), pY[i] + a * Math.sin(ang));
        ctx.ellipse(pX[i], pY[i], a, pB[i], ang, 0, PAI);
        algum = true;
      }
      // Líquido no lado de baixa na cor cheia (mais escuro que a mistura em volta); o resto clareado.
      if (algum) { ctx.fillStyle = cor === COR.EVAPORANDO_0 || cor === COR.LIQUIDO_SUCCAO ? nucleo[cor] : pal[cor]; ctx.fill(); }
    }
    // Contorno claro das bolhas (todas num traço só)
    let anel = false;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      if (pTipo[i] !== 1 || pAnel[i] === 0) continue;
      const a = pA[i], ang = pAng[i];
      ctx.moveTo(pX[i] + a * Math.cos(ang), pY[i] + a * Math.sin(ang));
      ctx.ellipse(pX[i], pY[i], a, pB[i], ang, 0, PAI);
      anel = true;
    }
    if (anel) {
      ctx.lineWidth = Math.max(1, 0.0011 * L);
      ctx.strokeStyle = this.tokens.bolha;
      ctx.stroke();
      // Brilho de cada bolha (em cima, à esquerda)
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        if (pTipo[i] !== 1 || pAnel[i] === 0) continue;
        const rr = pB[i] * 0.32, x = pX[i] - pB[i] * 0.38, y = pY[i] - pB[i] * 0.38;
        ctx.moveTo(x + rr, y);
        ctx.arc(x, y, rr, 0, PAI);
      }
      ctx.fillStyle = this.tokens.bolha;
      ctx.fill();
    }
    // Setas do sentido do fluxo
    let seta = false;
    const s = 0.007 * L;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      if (pTipo[i] !== 2) continue;
      const dx = Math.cos(pAng[i]), dy = Math.sin(pAng[i]), x = pX[i], y = pY[i];
      ctx.moveTo(x + dx * s, y + dy * s);
      ctx.lineTo(x - (dx + 0.64 * dy) * s, y - (dy - 0.64 * dx) * s);
      ctx.lineTo(x - (dx - 0.64 * dy) * s, y - (dy + 0.64 * dx) * s);
      ctx.closePath();
      seta = true;
    }
    if (seta) { ctx.fillStyle = this.tokens.texto; ctx.fill(); }
  }

  /** Trecho do circuito com o estado físico escolhido no sumário: brilho pulsando e tracejado andando. */
  private desenharDestaque(ctx: Ctx2D): void {
    const m = this.mascaraDestaque;
    if (m === 0) return;
    const L = this.L, tab = this.tabela, f = this.tokens.foco;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let passo = 0; passo < 2; passo++) {
      if (passo === 0) {
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(this.tempo * 4);
        ctx.lineWidth = LARGURA.parede * 2.1 * L;
        ctx.strokeStyle = f.halo;
        ctx.setLineDash(SEM_TRACO);
      } else {
        ctx.globalAlpha = 1;
        ctx.lineWidth = Math.max(1.5, (0.0035 * L) / this.vista.escala);
        ctx.strokeStyle = f.cor;
        ctx.setLineDash(this.tracoDestaque);
        ctx.lineDashOffset = -this.tempo * 0.05 * L;
      }
      let aberto = false;
      for (let i = 0; i < tab.n; i++) {
        const dentro = tab.segmento[i] !== SEG_COMPRESSOR && ((m >> this.fase[i]) & 1) === 1;
        if (dentro) {
          if (!aberto) { ctx.beginPath(); ctx.moveTo(tab.x[i] * L, tab.y[i] * L); aberto = true; } else ctx.lineTo(tab.x[i] * L, tab.y[i] * L);
        } else if (aberto) { ctx.stroke(); aberto = false; }
      }
      if (aberto) ctx.stroke();
    }
    ctx.restore();
    ctx.setLineDash(SEM_TRACO);
  }

  /** Moldura de foco: halo e cantos em colchete; a espessura fica igual na tela com qualquer zoom. */
  private desenharFoco(ctx: Ctx2D): void {
    const c = this.foco;
    if (!c) return;
    const L = this.L, s = this.vista.escala, f = this.tokens.foco, m = 0.01;
    const x = (c.x - m) * L, y = (c.y - m) * L, w = (c.w + 2 * m) * L, h = (c.h + 2 * m) * L;
    const k = Math.min(w, h) * 0.3;
    ctx.save();
    ctx.setLineDash(SEM_TRACO);
    ctx.globalAlpha = 0.82 + 0.18 * Math.sin(this.tempo * 3.5);
    caminhoRetArredondado(ctx, x, y, w, h, 0.01 * L);
    ctx.lineWidth = (0.012 * L) / s;
    ctx.strokeStyle = f.halo;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + k); ctx.lineTo(x, y); ctx.lineTo(x + k, y);
    ctx.moveTo(x + w - k, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + k);
    ctx.moveTo(x + w, y + h - k); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - k, y + h);
    ctx.moveTo(x + k, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - k);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (f.borda) {
      ctx.lineWidth = (0.0085 * L) / s;
      ctx.strokeStyle = f.borda;
      ctx.stroke();
    }
    ctx.lineWidth = (0.005 * L) / s;
    ctx.strokeStyle = f.cor;
    ctx.stroke();
    ctx.restore();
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

// ── Contador de quadros ─────────────────────────────────────────────────────

/**
 * Conta os quadros desenhados por segundo e o tempo médio (e o pior) de desenho de cada quadro, e devolve o
 * texto do contador uma vez por segundo (null nos outros quadros). Não mede a tela física: um quadro só conta
 * se o simulador desenhou. Uma pausa longa entre quadros (aba escondida) recomeça a janela.
 */
export class MedidorCadencia {
  private inicio = -1;
  private ultimo = -1;
  private quadros = 0;
  private soma = 0;
  private pior = 0;

  registrar(agora: number, custoMs: number | null, pausado = false): string | null {
    if (this.inicio < 0 || agora - this.ultimo > 1000) {
      // O primeiro quadro só marca o começo da janela (contar ele daria 61 quadros em 1 s a 60 Hz)
      this.zerar(agora);
      this.ultimo = agora;
      return null;
    }
    this.ultimo = agora;
    if (custoMs !== null) {
      this.quadros++;
      this.soma += custoMs;
      if (custoMs > this.pior) this.pior = custoMs;
    }
    const janela = agora - this.inicio;
    if (janela < 1000) return null;
    const texto = this.quadros === 0 || (pausado && this.quadros < 3)
      ? 'Pausado'
      : `${Math.round((1000 * this.quadros) / janela)} FPS · ${formatarMs(this.soma / this.quadros)} ms (pior ${formatarMs(this.pior)})`;
    this.zerar(agora);
    return texto;
  }

  private zerar(agora: number): void {
    this.inicio = agora;
    this.quadros = 0;
    this.soma = 0;
    this.pior = 0;
  }
}

const formatarMs = (ms: number) => ms.toFixed(1).replace('.', ',');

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
  /**
   * Ritmo do fluido e dos mecanismos: 1 normal, 0.25 câmera lenta, 0 pausa. O zoom e a pinça continuam no
   * tempo real em qualquer ritmo. Trocar não reinicia o laço de quadros.
   */
  velocidade?: number;
  /** Mostra o contador de quadros por segundo e o tempo de cada quadro (canto de cima). */
  mostrarCadencia?: boolean;
  class?: string;
  /** Peça (moldura de foco) ou estado físico (destaque do trecho) em foco: aproxima suavemente sobre ele. */
  foco?: FocoCanvas | null;
  /** Toque numa peça (id) ou fora de tudo (null). Sem isto, o próprio canvas foca a peça tocada. */
  aoTocarPeca?: (id: string | null) => void;
  /** Botão 100% tocado. */
  aoRestaurarZoom?: () => void;
  /** Fração da altura coberta embaixo (cartão compacto): o zoom centra a peça acima dele. */
  insetInferior?: number;
  /** false: sem toque, pinça nem botão de zoom. */
  interativo?: boolean;
  /** Outra tela cobre o desenho: nada é desenhado nem agendado. Zoom, foco e tempo da animação ficam como estão. */
  suspenso?: boolean;
  /** Por cima do desenho, na base (ex.: cartão compacto de inspeção). */
  children?: ComponentChildren;
}

/** Tema do desenho, acompanhando o app e o aparelho (também usado pelo simulador em Vulkan). */
export function useTemaCanvas(): TemaCanvas {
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

interface Gesto {
  tipo: 'nenhum' | 'toque' | 'arrasto' | 'pinca';
  x0: number;
  y0: number;
  t0: number;
  /** Última posição (arrasto) ou distância e meio entre os dedos (pinça), em frações do lado. */
  ux: number;
  uy: number;
  dist: number;
}

/** Circuito frigorífico animado, quadrado (1:1), ocupando a largura disponível, com zoom suave. */
export function RefrigerationCanvas({
  estado, acessorios = null, tema, visorUmido = false, animar = true, velocidade = 1, mostrarCadencia = true, class: classe,
  foco, aoTocarPeca, aoRestaurarZoom, insetInferior = 0, interativo = true, suspenso = false, children,
}: RefrigerationCanvasProps) {
  const caixa = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const motor = useMemo(() => new MotorCanvasFrigorifico(), []);
  const temaDoApp = useTemaCanvas();
  const menosMovimento = usePrefereMenosMovimento();
  const [visivel, setVisivel] = useState(true);
  const [zoomAtivo, setZoomAtivo] = useState(false);
  const [rotuloZoom, setRotuloZoom] = useState('100%');
  const cadencia = useRef<HTMLSpanElement>(null);
  const ritmo = useRef(velocidade);
  ritmo.current = Number.isFinite(velocidade) ? Math.max(0, velocidade) : 1;
  const [focoInterno, setFocoInterno] = useState<FocoCanvas | null>(null);
  const podeAnimar = animar && !menosMovimento;
  const animando = podeAnimar && visivel && !suspenso;
  const coberto = useRef(suspenso);
  coberto.current = suspenso;
  const temaFinal = tema ?? temaDoApp;
  const controlado = aoTocarPeca !== undefined;
  const focoFinal = controlado ? foco ?? null : focoInterno ?? foco ?? null;
  const ponteiros = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<Gesto>({ tipo: 'nenhum', x0: 0, y0: 0, t0: 0, ux: 0, uy: 0, dist: 0 });
  motor.semAnimacao = !podeAnimar;

  /** Mostra o estado do zoom no botão e libera (ou não) o arrasto da página. */
  const sincronizarZoom = () => {
    const z = comZoom(motor.vistaAlvo) || comZoom(motor.vista);
    setZoomAtivo(z);
    setRotuloZoom(rotuloEscala(motor.vistaAlvo));
  };

  const pintar = () => {
    if (coberto.current) return;  // ao voltar, o efeito da animação repinta com o estado mais novo
    const ctx = tela.current?.getContext('2d', { alpha: false });
    if (ctx) motor.desenhar(ctx);
  };

  useLayoutEffect(() => {
    motor.configurar({ estado, acessorios, tema: temaFinal, visorUmido });
    pintar();
  }, [estado, acessorios, temaFinal, visorUmido]);

  // Foco vindo de fora (sumário, menus) ou do toque: moldura na peça ou destaque do trecho, e zoom suave.
  useLayoutEffect(() => {
    motor.definirInset(insetInferior);
    if (!focoFinal) {
      motor.definirFoco(null);
      motor.definirDestaque(0);
    } else if (focoFinal.tipo === 'peca') {
      const c = motor.caixaDoAlvo(focoFinal.id);
      motor.definirDestaque(0);
      motor.definirFoco(c);
      if (c) motor.focarCaixa(c);
    } else {
      motor.definirFoco(null);
      motor.definirDestaque(mascaraDoEstadoFisico(focoFinal.id));
      const c = motor.caixaDoEstado(focoFinal.id);
      if (c) motor.focarCaixa(c);
    }
    sincronizarZoom();
    pintar();
  }, [focoFinal?.tipo, focoFinal?.id, estado, acessorios, insetInferior]);

  useEffect(() => {
    const div = caixa.current, c = tela.current;
    if (!div || !c) return;
    const medir = () => {
      const lado = div.clientWidth;
      const px = Math.min(1440, Math.round(lado * Math.min(2, window.devicePixelRatio || 1)));
      if (px <= 0) return;
      if (c.width !== px) { c.width = px; c.height = px; }
      motor.redimensionar(px);
      pintar();
    };
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    ro?.observe(div);
    // Fora da tela não anima (economiza bateria no Resultado, que rola).
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((es) => setVisivel(es[es.length - 1].isIntersecting), { rootMargin: '120px' })
      : null;
    io?.observe(div);
    // A fonte dos rótulos pode chegar depois do 1º desenho: refaz as camadas em cache.
    let vivo = true;
    document.fonts?.ready.then(() => { if (vivo) { motor.invalidar(); pintar(); } });
    return () => { vivo = false; ro?.disconnect(); io?.disconnect(); };
  }, []);

  useEffect(() => {
    const rotulo = cadencia.current;
    if (!animando) {
      if (rotulo) rotulo.textContent = 'Parado';
      pintar();
      return;
    }
    const ctx = tela.current?.getContext('2d', { alpha: false });
    if (!ctx) return;
    const medidor = new MedidorCadencia();
    let id = 0, ultimo = performance.now(), z = comZoom(motor.vista);
    const passo = (agora: number) => {
      id = requestAnimationFrame(passo);
      const r = ritmo.current;
      const t0 = performance.now();
      const desenhou = motor.quadro(ctx, (agora - ultimo) / 1000, r);
      const custo = performance.now() - t0;
      ultimo = agora;
      const texto = medidor.registrar(agora, desenhou ? custo : null, r === 0);
      if (texto !== null && rotulo) rotulo.textContent = texto;
      const zz = comZoom(motor.vista);
      if (zz !== z) { z = zz; sincronizarZoom(); }
    };
    if (rotulo) rotulo.textContent = 'Medindo…';
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [animando, suspenso]);

  // ── Gestos: toque, arrasto (só com zoom) e pinça ──
  const fracao = (e: PointerEvent): { x: number; y: number } => {
    const r = tela.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / (r.width || 1), y: (e.clientY - r.top) / (r.height || 1) };
  };
  const doisDedos = () => {
    const [a, b] = [...ponteiros.current.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  const depoisDoGesto = () => {
    if (!animando) pintar();
    sincronizarZoom();
  };
  const tocarPeca = (id: string | null) => {
    if (controlado) aoTocarPeca!(id);
    else setFocoInterno(id ? { tipo: 'peca', id } : null);
  };

  const aoApertar = (e: PointerEvent) => {
    if (!interativo) return;
    const p = fracao(e);
    ponteiros.current.set(e.pointerId, p);
    tela.current?.setPointerCapture?.(e.pointerId);
    const g = gesto.current;
    if (ponteiros.current.size === 1) {
      Object.assign(g, { tipo: 'toque', x0: p.x, y0: p.y, t0: performance.now(), ux: p.x, uy: p.y, dist: 0 });
    } else if (ponteiros.current.size === 2) {
      const d = doisDedos();
      Object.assign(g, { tipo: 'pinca', ux: d.mx, uy: d.my, dist: d.dist });
      motor.gestoAtivo = true;
    }
  };
  const aoMover = (e: PointerEvent) => {
    if (!interativo || !ponteiros.current.has(e.pointerId)) return;
    const p = fracao(e);
    ponteiros.current.set(e.pointerId, p);
    const g = gesto.current;
    if (g.tipo === 'pinca' && ponteiros.current.size >= 2) {
      e.preventDefault();
      const d = doisDedos();
      if (g.dist > 0.01) motor.pincar(d.dist / g.dist, d.mx, d.my);
      motor.arrastar(d.mx - g.ux, d.my - g.uy);
      Object.assign(g, { ux: d.mx, uy: d.my, dist: d.dist });
      depoisDoGesto();
      return;
    }
    if (g.tipo === 'toque' && Math.hypot(p.x - g.x0, p.y - g.y0) > 0.02) {
      // Sem zoom o dedo rola a página; com zoom, arrasta o desenho.
      g.tipo = comZoom(motor.vista) ? 'arrasto' : 'nenhum';
      motor.gestoAtivo = g.tipo === 'arrasto';
    }
    if (g.tipo === 'arrasto') {
      e.preventDefault();
      motor.arrastar(p.x - g.ux, p.y - g.uy);
      g.ux = p.x; g.uy = p.y;
      depoisDoGesto();
    }
  };
  const aoSoltar = (e: PointerEvent) => {
    if (!interativo || !ponteiros.current.has(e.pointerId)) return;
    const g = gesto.current;
    if (g.tipo === 'toque' && e.type === 'pointerup' && performance.now() - g.t0 < 500) {
      const p = fracao(e);
      tocarPeca(motor.alvoEm(p.x, p.y));
    }
    ponteiros.current.delete(e.pointerId);
    if (ponteiros.current.size === 1 && g.tipo === 'pinca') {
      const [q] = [...ponteiros.current.values()];
      Object.assign(g, { tipo: comZoom(motor.vista) ? 'arrasto' : 'nenhum', ux: q.x, uy: q.y });
    } else if (ponteiros.current.size === 0) {
      g.tipo = 'nenhum';
      motor.gestoAtivo = false;
    }
    depoisDoGesto();
  };
  const aoRolar = (e: WheelEvent) => {
    // No computador: Ctrl + roda aproxima (sem Ctrl a roda rola a página normalmente).
    if (!interativo || !e.ctrlKey) return;
    e.preventDefault();
    const p = fracao(e as unknown as PointerEvent);
    motor.pincar(Math.exp(-e.deltaY * 0.01), p.x, p.y);
    depoisDoGesto();
  };
  const restaurar = () => {
    motor.voltarAo100();
    if (!controlado) setFocoInterno(null);
    aoRestaurarZoom?.();
    depoisDoGesto();
  };

  const descricao = `Circuito frigorífico, ${estado.cenario.nome}. ${estado.cenario.descricao} ${nomeDoCompressor(motor.planoCompressor)}.`;
  return (
    <div ref={caixa} class={`rc-caixa${classe ? ` ${classe}` : ''}`} style={{ width: '100%', aspectRatio: 'var(--proporcao-circuito, 1 / 1)', position: 'relative', overflow: 'hidden' }}>
      <canvas ref={tela} role="img" aria-label={descricao}
        style={{ display: 'block', width: '100%', height: '100%', touchAction: zoomAtivo ? 'none' : 'pan-y' }}
        onPointerDown={aoApertar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar} onWheel={aoRolar} />
      {interativo && mostrarCadencia && (
        <span ref={cadencia} class="rc-cadencia" aria-hidden="true"
          title="Quadros desenhados pelo simulador por segundo e o tempo médio de desenho de cada quadro (a 120 Hz o limite é 8,3 ms)" />
      )}
      {interativo && (
        <button type="button" class="rc-zoom" onClick={restaurar} disabled={!zoomAtivo}
          aria-label={zoomAtivo ? `Zoom em ${rotuloZoom}. Voltar para 100%` : 'Zoom em 100%'}>
          {zoomAtivo ? <><span class="rc-zoom-atual">{rotuloZoom}</span> 100%</> : '100%'}
        </button>
      )}
      {children}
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

export function PreviewRefrigerationCanvas({ preview, animar = true, foco }: { preview: PreviewCanvas; animar?: boolean; foco?: FocoCanvas | null }) {
  return (
    <figure style={{ margin: 0, background: tokensDoTema(preview.tema).fundo, padding: '8px', borderRadius: '12px' }}>
      <RefrigerationCanvas estado={preview.estado} acessorios={preview.acessorios} tema={preview.tema} animar={animar} foco={foco} />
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
