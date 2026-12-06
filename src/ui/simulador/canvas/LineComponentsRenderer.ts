/**
 * Peças das linhas do circuito: tanque de líquido, filtro secador (com geada quando obstruído), visor de
 * líquido (indicador seco/úmido e bolhas de flash gas), solenoide, dispositivo de expansão (capilar,
 * orifício fixo, VET com cartucho 0X–06 + bulbo + tubo equalizador só na equalização externa, VEE com
 * motor de passo e sensor S2), acessórios comerciais opcionais (acumulador de sucção, separador de
 * óleo, pressostatos) e os pinos dos pontos de sonda (o SC fica ANTES do tanque de líquido).
 *
 * planoLinha() é puro (posições e o que aparece); desenhar*() pinta no contexto 2D.
 */
import {
  GEOMETRIA, EqualizationType, NOTA_SC_ANTES_DO_TANQUE,
  type AcessoriosComerciais, type CircuitDiagramState, type ExpansionConfig, type OrificioVET,
} from '../../../core/simulador';
import {
  LARGURA, caminhoPolilinha, caminhoRet, caminhoRetArredondado, fonte, pt, ret, retCentro, textoComHalo, unir,
  type Ctx2D, type Ponto, type Retangulo,
} from './desenho';
import { desenharGeadaCarcaca } from './SerpentineRenderer';
import type { PaletaFluido, SimulatorColorTokens } from './SimulatorColorTokens';
import { COR } from './SimulatorColorTokens';

const G = GEOMETRIA;
const XL = G.xEsquerda, XR = G.xDireita;
/** Onde começam os rótulos das peças da linha de líquido (à direita do tubo). */
const X_ROTULO_ESQ = 0.195;
/** Onde terminam os rótulos dos acessórios da linha da direita (à esquerda do tubo). */
const X_ROTULO_DIR = 0.815;
const MEIO_TUBO = LARGURA.parede / 2;

export type IdPeca =
  | 'tanque_liquido' | 'filtro_secador' | 'visor_liquido' | 'solenoide' | 'expansao'
  | 'acumulador' | 'separador_oleo' | 'pressostato_alta' | 'pressostato_baixa';

export interface PecaNoDesenho {
  readonly id: IdPeca;
  readonly caixa: Retangulo;
  readonly rotulo: string;
  readonly rotuloPos: Ponto;
  readonly alinhamento: 'left' | 'right';
}

export interface PlanoExpansao {
  readonly tipo: ExpansionConfig['tipo'];
  readonly caixa: Retangulo;
  /** Corpo da válvula (ou carcaça do pistão); null no capilar. */
  readonly corpo: Retangulo | null;
  readonly rotulo: string;
  readonly rotulo2: string | null;
  /** Orifício (cartucho) intercambiável da VET: 0X a 06. */
  readonly cartucho: OrificioVET | null;
  /** Cabeça (diafragma) da VET. */
  readonly cabeca: Retangulo | null;
  readonly bulbo: Retangulo | null;
  /** Tubo capilar do bulbo até a cabeça (polilinha plana). */
  readonly tuboBulbo: readonly number[] | null;
  readonly equalizacao: EqualizationType | null;
  /** Tubo equalizador externo até a sucção, depois do bulbo; null na equalização interna. */
  readonly equalizador: readonly number[] | null;
  readonly motorPasso: Retangulo | null;
  readonly sensorS2: Retangulo | null;
  /** Fio do S2 até o motor da VEE (tracejado). */
  readonly fioS2: readonly number[] | null;
  /** Espiral do tubo capilar (polilinha plana). */
  readonly espiral: readonly number[] | null;
  /** Rótulo pequeno junto da sucção (bulbo ou S2). */
  readonly rotuloSuccao: { readonly texto: string; readonly pos: Ponto } | null;
}

export type IdSonda = 'SC' | 'SH' | 'DT' | 'PA' | 'PB';

export interface PontoSonda {
  readonly id: IdSonda;
  readonly texto: string;
  /** Onde a sonda encosta no tubo (o ΔT do filtro tem dois: entrada e saída). */
  readonly contatos: readonly Ponto[];
  /** Centro da etiqueta. */
  readonly etiqueta: Ponto;
  readonly descricao: string;
}

export interface PlanoVisor {
  readonly centro: Ponto;
  readonly raio: number;
  readonly raioJanela: number;
  readonly umido: boolean;
  readonly bolhas: boolean;
}

export interface PlanoLinha {
  readonly pecas: readonly PecaNoDesenho[];
  readonly expansao: PlanoExpansao;
  readonly sondas: readonly PontoSonda[];
  readonly visor: PlanoVisor | null;
  /** Nível do líquido no tanque (0 a 1); null sem tanque. */
  readonly nivelTanque: number | null;
  readonly geadaFiltro: boolean;
  /** Fluido no visor: líquido limpo ou com flash gas. */
  readonly corVisor: number;
}

export interface OpcoesLinha {
  /** Indicador de umidade do visor em "úmido" (amarelo). Padrão: seco (verde). */
  readonly visorUmido?: boolean;
}

// ── Posições fixas ──────────────────────────────────────────────────────────

export const CAIXAS = Object.freeze({
  tanque: retCentro(XL, G.yTanque, 0.074, 0.088),
  filtro: retCentro(XL, G.yFiltro, 0.044, 0.072),
  visor: retCentro(XL, G.yVisor, 0.048, 0.048),
  solenoideCorpo: retCentro(XL, G.ySolenoide, 0.036, 0.03),
  solenoideBobina: retCentro(0.1, G.ySolenoide, 0.04, 0.042),
  separador: retCentro(XR, 0.25, 0.058, 0.1),
  pressostatoAlta: retCentro(0.785, 0.36, 0.04, 0.036),
  pressostatoBaixa: retCentro(0.785, 0.64, 0.04, 0.036),
  acumulador: retCentro(XR, 0.775, 0.06, 0.1),
});

/** Ponto do bulbo/S2 na sucção (horizontal, logo na saída do evaporador) e da tomada do equalizador. */
const X_BULBO = 0.795, X_EQUALIZADOR = 0.84;
const Y_SUCCAO = G.yEvaporador[2];
const Y_CAPILAR_BULBO = 0.987, Y_EQUALIZADOR = 0.97;
const X_CAPILAR_BULBO = 0.05, X_EQUALIZADOR_ESQ = 0.075;

function rotuloEsq(id: IdPeca, caixa: Retangulo, rotulo: string, y: number): PecaNoDesenho {
  return Object.freeze({ id, caixa, rotulo, rotuloPos: pt(X_ROTULO_ESQ, y), alinhamento: 'left' as const });
}
function rotuloDir(id: IdPeca, caixa: Retangulo, rotulo: string, y: number, x = X_ROTULO_DIR): PecaNoDesenho {
  return Object.freeze({ id, caixa, rotulo, rotuloPos: pt(x, y), alinhamento: 'right' as const });
}

/** Polilinha horizontal com um "pulo" (meio círculo) onde cruza outra linha, como nos esquemas. */
function horizontalComPulo(x0: number, x1: number, y: number, xPulo: number, r = 0.009): number[] {
  const p = [x0, y, xPulo - r, y];
  for (let k = 1; k < 8; k++) {
    const a = Math.PI - (k * Math.PI) / 8;
    p.push(xPulo + r * Math.cos(a), y - r * Math.sin(a));
  }
  p.push(xPulo + r, y, x1, y);
  return p;
}

export function planoExpansao(e: ExpansionConfig): PlanoExpansao {
  const y = G.yExpansao;
  const base = {
    corpo: null, rotulo2: null, cartucho: null, cabeca: null, bulbo: null, tuboBulbo: null, equalizacao: null,
    equalizador: null, motorPasso: null, sensorS2: null, fioS2: null, espiral: null, rotuloSuccao: null,
  };
  switch (e.tipo) {
    case 'capilar': {
      const espiral: number[] = [];
      const y0 = y - 0.062, y1 = y + 0.062, voltas = 4.5, n = 72;
      for (let k = 0; k <= n; k++) {
        const f = k / n;
        espiral.push(XL + 0.026 * Math.sin(2 * Math.PI * voltas * f), y0 + (y1 - y0) * f);
      }
      return Object.freeze({ ...base, tipo: 'capilar', caixa: retCentro(XL, y, 0.07, 0.136), rotulo: 'Tubo capilar', espiral: Object.freeze(espiral) });
    }
    case 'orificio_fixo': {
      const corpo = retCentro(XL, y, 0.052, 0.06);
      return Object.freeze({ ...base, tipo: 'orificio_fixo', caixa: corpo, corpo, rotulo: 'Orifício fixo', rotulo2: 'pistão calibrado' });
    }
    case 'vet': {
      const corpo = retCentro(XL, y, 0.042, 0.042);
      const cabeca = retCentro(0.1, y, 0.034, 0.05);
      const externa = e.equalizacao === EqualizationType.EXTERNAL;
      const tuboBulbo = [cabeca.x, y, X_CAPILAR_BULBO, y, X_CAPILAR_BULBO, Y_CAPILAR_BULBO, X_BULBO, Y_CAPILAR_BULBO, X_BULBO, Y_SUCCAO + MEIO_TUBO + 0.016];
      const equalizador = externa
        ? [0.1, cabeca.y + cabeca.h, 0.1, y + 0.045, X_EQUALIZADOR_ESQ, y + 0.045, X_EQUALIZADOR_ESQ, Y_EQUALIZADOR,
          ...horizontalComPulo(X_EQUALIZADOR_ESQ, X_EQUALIZADOR, Y_EQUALIZADOR, X_BULBO).slice(2),
          X_EQUALIZADOR, Y_SUCCAO + MEIO_TUBO]
        : null;
      return Object.freeze({
        ...base,
        tipo: 'vet',
        caixa: unir(corpo, cabeca),
        corpo,
        rotulo: `VET · orifício ${e.orificio}`,
        rotulo2: externa ? 'equalização externa' : 'equalização interna',
        cartucho: e.orificio,
        cabeca,
        bulbo: retCentro(X_BULBO, Y_SUCCAO + MEIO_TUBO + 0.0085, 0.044, 0.015),
        tuboBulbo: Object.freeze(tuboBulbo),
        equalizacao: e.equalizacao,
        equalizador: equalizador ? Object.freeze(equalizador) : null,
        rotuloSuccao: { texto: 'Bulbo', pos: pt(0.877, 0.952) },
      });
    }
    case 'vee': {
      const corpo = retCentro(XL, y, 0.042, 0.042);
      const motor = retCentro(0.097, y, 0.036, 0.05);
      return Object.freeze({
        ...base,
        tipo: 'vee',
        caixa: unir(corpo, motor),
        corpo,
        rotulo: 'VEE (eletrônica)',
        rotulo2: 'motor de passo + sensor S2',
        motorPasso: motor,
        sensorS2: retCentro(X_BULBO, Y_SUCCAO + MEIO_TUBO + 0.0075, 0.03, 0.013),
        fioS2: Object.freeze([motor.x, y, X_CAPILAR_BULBO, y, X_CAPILAR_BULBO, Y_CAPILAR_BULBO, X_BULBO, Y_CAPILAR_BULBO, X_BULBO, Y_SUCCAO + MEIO_TUBO + 0.014]),
        rotuloSuccao: { texto: 'S2', pos: pt(0.877, 0.952) },
      });
    }
  }
}

/**
 * Pinos das sondas. O SC encosta na saída do condensador, ANTES do tanque de líquido (depois dele o
 * líquido está saturado e o SC engana). O ΔT do filtro tem uma sonda na entrada e outra na saída.
 */
export function planoSondas(comFiltro: boolean): readonly PontoSonda[] {
  const s: PontoSonda[] = [
    { id: 'SC', texto: 'SC', contatos: [pt(0.178, G.yCondensador[2])], etiqueta: pt(0.075, 0.118), descricao: NOTA_SC_ANTES_DO_TANQUE },
    { id: 'PA', texto: 'Alta', contatos: [pt(XR, 0.395)], etiqueta: pt(0.94, 0.395), descricao: 'Pressão de alta na válvula de serviço da descarga.' },
    { id: 'PB', texto: 'Baixa', contatos: [pt(XR, 0.598)], etiqueta: pt(0.94, 0.598), descricao: 'Pressão de baixa na válvula de serviço da sucção.' },
    { id: 'SH', texto: 'SH', contatos: [pt(XR, 0.668)], etiqueta: pt(0.94, 0.668), descricao: 'Temperatura da sucção a cerca de 15 cm do compressor, para o SH total.' },
  ];
  if (comFiltro) {
    const f = CAIXAS.filtro;
    s.push({
      id: 'DT', texto: 'ΔT', contatos: [pt(XL, f.y - 0.008), pt(XL, f.y + f.h + 0.008)], etiqueta: pt(0.05, G.yFiltro),
      descricao: 'ΔT do filtro secador: temperatura na entrada menos na saída; acima de 2 K indica obstrução.',
    });
  }
  return Object.freeze(s.map((x) => Object.freeze({ ...x, contatos: Object.freeze(x.contatos) })));
}

/** O que a linha mostra para o estado do circuito, os acessórios do equipamento e as opções. */
export function planoLinha(estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null = null,
  opcoes: OpcoesLinha = {}): PlanoLinha {
  const tem = (c: 'tanque_liquido' | 'filtro_secador' | 'visor_liquido' | 'solenoide', a: boolean | undefined) =>
    estado.componentes.includes(c) && (a ?? true);
  const pecas: PecaNoDesenho[] = [];
  const comTanque = tem('tanque_liquido', acessorios?.tanqueLiquido);
  const comFiltro = tem('filtro_secador', acessorios?.filtroSecador);
  const comVisor = tem('visor_liquido', acessorios?.visorLiquido);
  const comSolenoide = tem('solenoide', acessorios?.solenoide);
  const umido = opcoes.visorUmido ?? false;
  if (comTanque) pecas.push(rotuloEsq('tanque_liquido', CAIXAS.tanque, 'Tanque de líquido', G.yTanque));
  if (comFiltro) pecas.push(rotuloEsq('filtro_secador', CAIXAS.filtro, 'Filtro secador', G.yFiltro));
  if (comVisor) pecas.push(rotuloEsq('visor_liquido', CAIXAS.visor, umido ? 'Visor · úmido' : 'Visor · seco', G.yVisor));
  if (comSolenoide) pecas.push(rotuloEsq('solenoide', unir(CAIXAS.solenoideCorpo, CAIXAS.solenoideBobina), 'Solenoide', G.ySolenoide));
  const expansao = planoExpansao(estado.expansao);
  pecas.push(rotuloEsq('expansao', expansao.caixa, expansao.rotulo, G.yExpansao - (expansao.rotulo2 ? 0.018 : 0)));
  if (acessorios?.separadorOleo) pecas.push(rotuloDir('separador_oleo', CAIXAS.separador, 'Separador de óleo', 0.318));
  if (acessorios?.pressostatos) {
    pecas.push(rotuloDir('pressostato_alta', CAIXAS.pressostatoAlta, 'Pressostato de alta', 0.36, 0.755));
    pecas.push(rotuloDir('pressostato_baixa', CAIXAS.pressostatoBaixa, 'Pressostato de baixa', 0.64, 0.755));
  }
  if (acessorios?.acumuladorSuccao || estado.acumuladorSuccao) pecas.push(rotuloDir('acumulador', CAIXAS.acumulador, 'Acumulador', 0.718));

  const perfil = estado.cenario.perfil;
  const efeitos = estado.efeitos;
  const flashNoVisor = perfil.flashLinhaLiquido !== 'nenhum' || efeitos.includes('bolhas_visor');
  return Object.freeze({
    pecas: Object.freeze(pecas),
    expansao,
    sondas: planoSondas(comFiltro),
    visor: comVisor
      ? Object.freeze({ centro: pt(XL, G.yVisor), raio: 0.024, raioJanela: 0.0155, umido, bolhas: efeitos.includes('bolhas_visor') })
      : null,
    // Falta de gás: o condensador não forma coluna de líquido e o tanque fica quase vazio.
    nivelTanque: comTanque ? (perfil.flashLinhaLiquido === 'desde_condensador' ? 0.18 : 0.62) : null,
    geadaFiltro: comFiltro && efeitos.includes('geada_filtro'),
    corVisor: flashNoVisor ? COR.FLASH : COR.LIQUIDO_ALTA,
  });
}

export function pecaDoPlano(p: PlanoLinha, id: IdPeca): PecaNoDesenho | undefined {
  return p.pecas.find((x) => x.id === id);
}

// ── Desenho ─────────────────────────────────────────────────────────────────

function corpoMetal(ctx: Ctx2D, L: number, r: Retangulo, raio: number, t: SimulatorColorTokens, cor = t.pecaCorpo): void {
  caminhoRet(ctx, L, r, raio);
  const metal = ctx.createLinearGradient(r.x * L, 0, (r.x + r.w) * L, 0);
  metal.addColorStop(0, t.pecaBorda);
  metal.addColorStop(0.19, cor);
  metal.addColorStop(0.34, t.pecaBrilho);
  metal.addColorStop(0.55, cor);
  metal.addColorStop(1, t.pecaBorda);
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.lineWidth = LARGURA.contorno * L;
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
}

function brilho(ctx: Ctx2D, L: number, r: Retangulo, t: SimulatorColorTokens): void {
  ctx.beginPath();
  ctx.moveTo((r.x + r.w * 0.28) * L, (r.y + r.h * 0.18) * L);
  ctx.lineTo((r.x + r.w * 0.28) * L, (r.y + r.h * 0.82) * L);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, r.w * 0.14 * L);
  ctx.strokeStyle = t.pecaBrilho;
  ctx.stroke();
}

/** Cilindro vertical em corte com o nível do líquido (tanque, acumulador, separador). */
function cilindroComNivel(ctx: Ctx2D, L: number, r: Retangulo, nivel: number, corLiquido: string, corTopo: string | null,
  t: SimulatorColorTokens): void {
  corpoMetal(ctx, L, r, r.w * 0.45, t);
  ctx.save();
  caminhoRet(ctx, L, r, r.w * 0.45);
  ctx.clip();
  const yNivel = r.y + r.h * (1 - nivel);
  if (corTopo) {
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = corTopo;
    ctx.fillRect(r.x * L, r.y * L, r.w * L, (yNivel - r.y) * L);
  }
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = corLiquido;
  ctx.fillRect(r.x * L, yNivel * L, r.w * L, (r.y + r.h - yNivel) * L);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(r.x * L, yNivel * L);
  ctx.lineTo((r.x + r.w) * L, yNivel * L);
  ctx.lineWidth = Math.max(1, 0.003 * L);
  ctx.strokeStyle = t.bolha;
  ctx.stroke();
  ctx.restore();
  caminhoRet(ctx, L, r, r.w * 0.45);
  ctx.lineWidth = LARGURA.contorno * L;
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  brilho(ctx, L, r, t);
}

function desenharFiltro(ctx: Ctx2D, L: number, r: Retangulo, t: SimulatorColorTokens): void {
  corpoMetal(ctx, L, r, 0.014, t);
  // Luvas de cobre brasadas nas duas extremidades do filtro.
  const largura = r.w * 0.47 * L;
  const esquerda = (r.x + r.w / 2) * L - largura / 2;
  const cobre = ctx.createLinearGradient(esquerda, 0, esquerda + largura, 0);
  cobre.addColorStop(0, '#653c29');
  cobre.addColorStop(0.32, '#f5c89b');
  cobre.addColorStop(0.61, '#c18559');
  cobre.addColorStop(1, '#78432d');
  for (const ponta of [r.y - 0.007, r.y + r.h - 0.002]) {
    ctx.fillStyle = cobre;
    ctx.fillRect(esquerda, ponta * L, largura, 0.009 * L);
    ctx.fillStyle = '#956c50';
    ctx.fillRect(esquerda - L * 0.001, (ponta + 0.004) * L, largura + L * 0.002, L * 0.002);
  }
  // Pontas cônicas (repuxo) e seta do sentido do fluxo
  ctx.beginPath();
  ctx.moveTo((r.x + 0.006) * L, (r.y + 0.012) * L); ctx.lineTo((r.x + r.w - 0.006) * L, (r.y + 0.012) * L);
  ctx.moveTo((r.x + 0.006) * L, (r.y + r.h - 0.012) * L); ctx.lineTo((r.x + r.w - 0.006) * L, (r.y + r.h - 0.012) * L);
  ctx.lineWidth = Math.max(1, 0.003 * L);
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  const cx = (r.x + r.w / 2) * L, cy = (r.y + r.h / 2) * L, d = 0.009 * L;
  ctx.beginPath();
  ctx.moveTo(cx - d, cy - d * 0.6); ctx.lineTo(cx, cy + d * 0.6); ctx.lineTo(cx + d, cy - d * 0.6);
  ctx.lineWidth = Math.max(1, 0.004 * L);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  brilho(ctx, L, r, t);
}

function desenharVisor(ctx: Ctx2D, L: number, v: PlanoVisor, corFluido: string, t: SimulatorColorTokens): void {
  const cx = v.centro.x * L, cy = v.centro.y * L;
  // Corpo sextavado
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3;
    const x = cx + Math.cos(a) * v.raio * L, y = cy + Math.sin(a) * v.raio * L;
    if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = t.pecaCorpo;
  ctx.fill();
  ctx.lineWidth = LARGURA.contorno * L;
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  // Janela com o fluido
  ctx.beginPath();
  ctx.arc(cx, cy, v.raioJanela * L, 0, Math.PI * 2);
  ctx.fillStyle = corFluido;
  ctx.fill();
  ctx.fillStyle = t.vidro;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 0.003 * L);
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  // Indicador de umidade no centro: verde = seco, amarelo = úmido
  ctx.beginPath();
  ctx.arc(cx, cy, 0.0062 * L, 0, Math.PI * 2);
  ctx.fillStyle = v.umido ? t.visorUmido : t.visorSeco;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 0.0025 * L);
  ctx.strokeStyle = t.bolha;
  ctx.stroke();
}

function desenharSolenoide(ctx: Ctx2D, L: number, t: SimulatorColorTokens): void {
  const corpo = CAIXAS.solenoideCorpo, bob = CAIXAS.solenoideBobina;
  // Haste entre a bobina e o corpo
  ctx.beginPath();
  ctx.moveTo((bob.x + bob.w) * L, G.ySolenoide * L);
  ctx.lineTo(corpo.x * L, G.ySolenoide * L);
  ctx.lineWidth = 0.008 * L;
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  corpoMetal(ctx, L, corpo, 0.006, t);
  corpoMetal(ctx, L, bob, 0.006, t, t.compressor.corpo);
  // Espiras da bobina
  ctx.beginPath();
  for (let k = 1; k <= 4; k++) {
    const x = (bob.x + (bob.w * k) / 5) * L;
    ctx.moveTo(x, (bob.y + 0.007) * L);
    ctx.lineTo(x, (bob.y + bob.h - 0.007) * L);
  }
  ctx.lineWidth = Math.max(1, 0.0025 * L);
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
}

function tuboFino(ctx: Ctx2D, L: number, pontos: readonly number[], cor: string, tracejado: readonly number[] | null, t: SimulatorColorTokens): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  caminhoPolilinha(ctx, L, pontos);
  // Contorno da cor do fundo para separar dos outros tubos
  ctx.lineWidth = (LARGURA.tuboFino + 0.004) * L;
  ctx.strokeStyle = t.fundo;
  ctx.stroke();
  if (tracejado) ctx.setLineDash(tracejado.map((d) => d * L));
  ctx.lineWidth = LARGURA.tuboFino * L;
  ctx.strokeStyle = cor;
  ctx.stroke();
  ctx.restore();
}

function desenharExpansao(ctx: Ctx2D, L: number, e: PlanoExpansao, t: SimulatorColorTokens, paleta: PaletaFluido): void {
  if (e.tipo === 'capilar' && e.espiral) {
    // Esconde o tubo reto e desenha o capilar enrolado (líquido entrando, mistura saindo).
    ctx.fillStyle = t.fundo;
    ctx.fillRect((XL - 0.017) * L, e.caixa.y * L, 0.034 * L, e.caixa.h * L);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    caminhoPolilinha(ctx, L, e.espiral);
    ctx.lineWidth = 0.0085 * L;
    ctx.strokeStyle = t.tuboParede;
    ctx.stroke();
    const grad = ctx.createLinearGradient(0, e.caixa.y * L, 0, (e.caixa.y + e.caixa.h) * L);
    grad.addColorStop(0, paleta.nucleo[COR.LIQUIDO_ALTA]);
    grad.addColorStop(1, paleta.nucleo[COR.EVAPORANDO_0 + 3]);
    ctx.lineWidth = 0.0042 * L;
    ctx.strokeStyle = grad;
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (e.tipo === 'orificio_fixo' && e.corpo) {
    corpoMetal(ctx, L, e.corpo, 0.012, t);
    // Pistão com o furo calibrado no meio
    const p = retCentro(XL, G.yExpansao, 0.03, 0.026);
    corpoMetal(ctx, L, p, 0.004, t, t.compressor.corpo);
    ctx.beginPath();
    ctx.moveTo(XL * L, p.y * L); ctx.lineTo(XL * L, (p.y + p.h) * L);
    ctx.lineWidth = Math.max(1, 0.003 * L);
    ctx.strokeStyle = paleta.nucleo[COR.LIQUIDO_ALTA];
    ctx.stroke();
    brilho(ctx, L, e.corpo, t);
    return;
  }
  // Válvulas: tubos finos primeiro (ficam por baixo das peças)
  if (e.tuboBulbo) tuboFino(ctx, L, e.tuboBulbo, t.tuboFino, null, t);
  if (e.equalizador) tuboFino(ctx, L, e.equalizador, t.tuboFino, null, t);
  if (e.fioS2) tuboFino(ctx, L, e.fioS2, t.sinalEletrico, [0.012, 0.008], t);
  if (e.corpo) {
    corpoMetal(ctx, L, e.corpo, 0.006, t);
    brilho(ctx, L, e.corpo, t);
  }
  if (e.cabeca) {
    // Cabeça com diafragma (meia-lua voltada para fora)
    const c = e.cabeca;
    ctx.beginPath();
    ctx.moveTo((c.x + c.w) * L, c.y * L);
    ctx.lineTo((c.x + c.w * 0.5) * L, c.y * L);
    ctx.arc((c.x + c.w * 0.5) * L, (c.y + c.h / 2) * L, (c.h / 2) * L, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo((c.x + c.w) * L, (c.y + c.h) * L);
    ctx.closePath();
    ctx.fillStyle = t.compressor.corpo;
    ctx.fill();
    ctx.lineWidth = LARGURA.contorno * L;
    ctx.strokeStyle = t.pecaBorda;
    ctx.stroke();
    // O diafragma, a haste e a agulha se mexem: desenharVETMovel, a cada quadro.
    if (e.corpo) {
      // Passagem da haste pela parede entre a cabeça e o corpo e a sede do orifício
      const y = G.yExpansao, s = SEDE_VET_X;
      ctx.fillStyle = t.fundo;
      ctx.fillRect((c.x + c.w - 0.002) * L, (y - 0.0025) * L, (s - c.x - c.w + 0.002) * L, 0.005 * L);
      ctx.fillStyle = t.pecaBorda;
      ctx.fillRect((s - 0.0015) * L, (y - 0.009) * L, 0.003 * L, 0.0055 * L);
      ctx.fillRect((s - 0.0015) * L, (y + 0.0035) * L, 0.003 * L, 0.0055 * L);
    }
  }
  if (e.cartucho && e.corpo) {
    // Cartucho do orifício intercambiável com o número gravado (à direita da sede, onde a agulha não chega)
    const k = CARTUCHO_VET;
    caminhoRet(ctx, L, k, 0.004);
    ctx.fillStyle = t.fundo;
    ctx.fill();
    ctx.lineWidth = Math.max(1, 0.0025 * L);
    ctx.strokeStyle = t.pecaBorda;
    ctx.stroke();
    ctx.font = fonte(L, 0.58, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.texto;
    ctx.fillText(e.cartucho, (k.x + k.w / 2) * L, (G.yExpansao + 0.001) * L);
  }
  if (e.equalizacao === EqualizationType.INTERNAL && e.corpo) {
    // Equalização interna: passagem pelo próprio corpo, da saída até o diafragma
    ctx.save();
    ctx.setLineDash([0.004 * L, 0.003 * L]);
    ctx.beginPath();
    ctx.moveTo(XL * L, (e.corpo.y + e.corpo.h - 0.004) * L);
    ctx.lineTo((e.corpo.x + 0.006) * L, (e.corpo.y + e.corpo.h - 0.004) * L);
    ctx.lineTo((e.corpo.x - 0.004) * L, (G.yExpansao + 0.012) * L);
    ctx.lineWidth = Math.max(1, 0.0028 * L);
    ctx.strokeStyle = t.tuboFino;
    ctx.stroke();
    ctx.restore();
  }
  if (e.motorPasso) {
    corpoMetal(ctx, L, e.motorPasso, 0.006, t, t.compressor.corpo);
    ctx.font = fonte(L, 0.8, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.compressor.texto;
    ctx.fillText('M', (e.motorPasso.x + e.motorPasso.w / 2) * L, (e.motorPasso.y + e.motorPasso.h / 2) * L);
  }
  if (e.bulbo) {
    corpoMetal(ctx, L, e.bulbo, 0.007, t, t.compressor.corpo);
    // Abraçadeiras
    ctx.beginPath();
    for (const f of [0.25, 0.75]) {
      const x = (e.bulbo.x + e.bulbo.w * f) * L;
      ctx.moveTo(x, (Y_SUCCAO - MEIO_TUBO) * L);
      ctx.lineTo(x, (e.bulbo.y + e.bulbo.h) * L);
    }
    ctx.lineWidth = Math.max(1, 0.003 * L);
    ctx.strokeStyle = t.pecaBorda;
    ctx.stroke();
  }
  if (e.sensorS2) corpoMetal(ctx, L, e.sensorS2, 0.006, t, t.sinalEletrico);
  if (e.rotuloSuccao) {
    ctx.font = fonte(L, 0.78, 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    textoComHalo(ctx, e.rotuloSuccao.texto, e.rotuloSuccao.pos.x * L, e.rotuloSuccao.pos.y * L, t.textoSuave, t.fundo, L);
  }
}

function desenharPressostato(ctx: Ctx2D, L: number, r: Retangulo, yLinha: number, letra: string, t: SimulatorColorTokens): void {
  tuboFino(ctx, L, [r.x + r.w, yLinha, XR - MEIO_TUBO, yLinha], t.tuboFino, null, t);
  corpoMetal(ctx, L, r, 0.005, t);
  ctx.font = fonte(L, 0.7, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.texto;
  ctx.fillText(letra, (r.x + r.w / 2) * L, (r.y + r.h / 2 + 0.001) * L);
}

/** Peças estáticas da linha (camada da frente, em cache). */
export function desenharPecas(ctx: Ctx2D, L: number, p: PlanoLinha, t: SimulatorColorTokens, paleta: PaletaFluido): void {
  const tem = (id: IdPeca) => p.pecas.some((x) => x.id === id);
  desenharExpansao(ctx, L, p.expansao, t, paleta);
  if (p.nivelTanque !== null) cilindroComNivel(ctx, L, CAIXAS.tanque, p.nivelTanque, paleta.nucleo[COR.LIQUIDO_ALTA], paleta.nucleo[COR.VAPOR_ALTA], t);
  if (tem('filtro_secador')) {
    desenharFiltro(ctx, L, CAIXAS.filtro, t);
    if (p.geadaFiltro) desenharGeadaCarcaca(ctx, L, CAIXAS.filtro, t, 4409);
  }
  if (p.visor) desenharVisor(ctx, L, p.visor, paleta.nucleo[p.corVisor], t);
  if (tem('solenoide')) desenharSolenoide(ctx, L, t);
  if (tem('separador_oleo')) cilindroComNivel(ctx, L, CAIXAS.separador, 0.22, t.oleo, null, t);
  if (tem('acumulador')) cilindroComNivel(ctx, L, CAIXAS.acumulador, 0.12, paleta.nucleo[COR.LIQUIDO_SUCCAO], null, t);
  if (tem('pressostato_alta')) desenharPressostato(ctx, L, CAIXAS.pressostatoAlta, 0.36, 'A', t);
  if (tem('pressostato_baixa')) desenharPressostato(ctx, L, CAIXAS.pressostatoBaixa, 0.64, 'B', t);
}

export function desenharRotulos(ctx: Ctx2D, L: number, p: PlanoLinha, t: SimulatorColorTokens): void {
  ctx.textBaseline = 'middle';
  for (const peca of p.pecas) {
    ctx.font = fonte(L, 0.88, 600);
    ctx.textAlign = peca.alinhamento;
    textoComHalo(ctx, peca.rotulo, peca.rotuloPos.x * L, peca.rotuloPos.y * L, t.texto, t.fundo, L);
    if (peca.id === 'expansao' && p.expansao.rotulo2) {
      ctx.font = fonte(L, 0.76, 500);
      textoComHalo(ctx, p.expansao.rotulo2, peca.rotuloPos.x * L, (peca.rotuloPos.y + 0.03) * L, t.textoSuave, t.fundo, L);
    }
  }
}

/** Pinos das sondas: contato no tubo, haste e etiqueta. */
export function desenharSondas(ctx: Ctx2D, L: number, p: PlanoLinha, t: SimulatorColorTokens): void {
  ctx.font = fonte(L, 0.78, 800);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  for (const s of p.sondas) {
    const ex = s.etiqueta.x * L, ey = s.etiqueta.y * L;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = t.sonda.pino;
    ctx.lineWidth = LARGURA.fio * L;
    ctx.beginPath();
    if (s.contatos.length === 2) {
      // ΔT: colchete ligando entrada e saída do filtro
      const xb = (s.etiqueta.x + 0.03) * L;
      ctx.moveTo(s.contatos[0].x * L, s.contatos[0].y * L);
      ctx.lineTo(xb, s.contatos[0].y * L);
      ctx.lineTo(xb, s.contatos[1].y * L);
      ctx.lineTo(s.contatos[1].x * L, s.contatos[1].y * L);
      ctx.moveTo(xb, ey);
      ctx.lineTo(ex, ey);
    } else {
      ctx.moveTo(s.contatos[0].x * L, s.contatos[0].y * L);
      ctx.lineTo(ex, ey);
    }
    ctx.stroke();
    for (const c of s.contatos) {
      ctx.beginPath();
      ctx.arc(c.x * L, c.y * L, 0.0068 * L, 0, Math.PI * 2);
      ctx.fillStyle = t.sonda.pino;
      ctx.fill();
      ctx.lineWidth = Math.max(1, 0.003 * L);
      ctx.strokeStyle = t.fundo;
      ctx.stroke();
    }
    const larg = ctx.measureText(s.texto).width + 0.022 * L, alt = 0.042 * L;
    caminhoRetArredondado(ctx, ex - larg / 2, ey - alt / 2, larg, alt, alt / 2);
    ctx.fillStyle = t.sonda.etiqueta;
    ctx.fill();
    ctx.lineWidth = Math.max(1, 0.003 * L);
    ctx.strokeStyle = t.fundo;
    ctx.stroke();
    ctx.fillStyle = t.sonda.texto;
    ctx.fillText(s.texto, ex, ey + 0.001 * L);
    ctx.restore();
  }
}

// ── VET em movimento ────────────────────────────────────────────────────────

/** Sede do orifício da VET (x), logo depois da parede do corpo, e o cartucho à direita dela. */
export const SEDE_VET_X = XL - 0.0165;
export const CARTUCHO_VET = retCentro(XL + 0.0065, G.yExpansao, 0.024, 0.02);
/** Folga máxima entre a agulha e a sede (VET toda aberta) e curso do centro do diafragma. */
export const FOLGA_MAX_VET = 0.0055;

export interface PosicaoVET {
  /** x do centro do diafragma (arqueado para o lado do corpo quando abre). */
  readonly diafragma: number;
  /** x da ponta da agulha (do lado de baixo da sede: afastar = abrir). */
  readonly agulha: number;
  /** Folga entre a agulha e a sede (fração do lado). */
  readonly folga: number;
}

/**
 * Onde ficam o diafragma e a agulha para a abertura (0 a 1). A pressão do bulbo empurra o diafragma, a haste
 * empurra a agulha para longe da sede (abre) contra a mola; tudo anda junto, na mesma distância.
 */
export function posicaoVET(cabeca: Retangulo, abertura: number): PosicaoVET {
  const a = Math.min(1, Math.max(0, Number.isFinite(abertura) ? abertura : 0));
  const folga = 0.0004 + (FOLGA_MAX_VET - 0.0004) * a;
  const repouso = cabeca.x + cabeca.w * 0.6;
  return Object.freeze({ diafragma: repouso + folga, agulha: SEDE_VET_X + folga, folga });
}

/**
 * Partes móveis da VET, a cada quadro: câmara do bulbo (cor da temperatura que o bulbo sente), diafragma
 * arqueando, haste, agulha afastando da sede, mola, jato pela folga, bulbo e a barrinha da abertura.
 * Não aloca nada.
 */
export function desenharVETMovel(ctx: Ctx2D, L: number, e: PlanoExpansao, t: SimulatorColorTokens, paleta: PaletaFluido,
  abertura: number): void {
  const c = e.cabeca, corpo = e.corpo;
  if (!c || !corpo) return;
  const y = G.yExpansao, pos = posicaoVET(c, abertura), a = Math.min(1, Math.max(0, abertura));
  const meia = c.h / 2 - 0.0045, xd = pos.diafragma, repouso = c.x + c.w * 0.6;
  const frio = paleta.nucleo[COR.VAPOR_BAIXA], quente = paleta.nucleo[COR.VAPOR_ALTA];
  ctx.save();
  // Câmara do bulbo (entre a cúpula e o diafragma): fria com a sucção fria, quente com SH alto
  ctx.beginPath();
  ctx.moveTo(xd * L, (y - meia) * L);
  ctx.arc((c.x + c.w * 0.5) * L, y * L, meia * L, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(xd * L, (y + meia) * L);
  ctx.quadraticCurveTo((2 * xd - repouso) * L, y * L, xd * L, (y - meia) * L);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = frio;
  ctx.fill();
  ctx.globalAlpha = 0.65 * a;
  ctx.fillStyle = quente;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Diafragma (membrana presa nas bordas, arqueada no meio)
  ctx.beginPath();
  ctx.moveTo(repouso * L, (y - meia) * L);
  ctx.quadraticCurveTo((2 * xd - repouso) * L, y * L, repouso * L, (y + meia) * L);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, 0.0034 * L);
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  ctx.lineWidth = Math.max(1, 0.0014 * L);
  ctx.strokeStyle = t.pecaBrilho;
  ctx.stroke();
  // Prato e haste até a agulha
  ctx.fillStyle = t.compressor.eixo;
  ctx.fillRect((xd - 0.0005) * L, (y - 0.006) * L, 0.0025 * L, 0.012 * L);
  ctx.beginPath();
  ctx.moveTo((xd + 0.002) * L, y * L);
  ctx.lineTo((pos.agulha + 0.0005) * L, y * L);
  ctx.lineWidth = Math.max(1, 0.0022 * L);
  ctx.strokeStyle = t.compressor.eixo;
  ctx.stroke();
  // Jato pela folga entre a agulha e a sede: mais forte quanto mais aberta
  const xs = SEDE_VET_X;
  ctx.globalAlpha = 0.35 + 0.65 * a;
  ctx.fillStyle = paleta.nucleo[COR.EVAPORANDO_0 + 3];
  ctx.fillRect(xs * L, (y - 0.0035) * L, pos.folga * L, 0.007 * L);
  ctx.globalAlpha = 1;
  // Agulha (cone apontando para a sede)
  const base = pos.agulha + 0.0055;
  ctx.beginPath();
  ctx.moveTo(pos.agulha * L, y * L);
  ctx.lineTo(base * L, (y - 0.0045) * L);
  ctx.lineTo(base * L, (y + 0.0045) * L);
  ctx.closePath();
  ctx.fillStyle = t.compressor.eixo;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 0.0012 * L);
  ctx.strokeStyle = t.pecaBorda;
  ctx.stroke();
  // Mola da agulha até o cartucho: comprime quando a válvula abre
  const x1 = CARTUCHO_VET.x, passos = 6;
  ctx.beginPath();
  ctx.moveTo(base * L, y * L);
  for (let k = 1; k <= passos; k++) {
    const x = base + ((x1 - base) * k) / passos;
    ctx.lineTo(x * L, (y + (k < passos ? (k % 2 === 0 ? -1 : 1) * 0.0035 : 0)) * L);
  }
  ctx.lineWidth = Math.max(1, 0.0012 * L);
  ctx.strokeStyle = t.compressor.cobre;
  ctx.stroke();
  // Bulbo: a mesma temperatura que chega à câmara (o capilar liga os dois)
  if (e.bulbo) {
    const b = e.bulbo, m = 0.0022;
    caminhoRet(ctx, L, ret(b.x + m, b.y + m, b.w - 2 * m, b.h - 2 * m), 0.005);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = frio;
    ctx.fill();
    ctx.globalAlpha = 0.6 * a;
    ctx.fillStyle = quente;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Barrinha da abertura em cima da cabeça
  const bx = c.x, by = c.y - 0.0105, bw = c.w, bh = 0.0045;
  ctx.fillStyle = t.pecaBorda;
  ctx.fillRect(bx * L, by * L, bw * L, bh * L);
  ctx.fillStyle = t.sinalEletrico;
  ctx.fillRect(bx * L, by * L, bw * a * L, bh * L);
  ctx.restore();
}

/**
 * Bolhas de flash gas passando pela janela do visor (camada dinâmica). Só números: não aloca nada.
 */
export function desenharBolhasVisor(ctx: Ctx2D, L: number, p: PlanoLinha, t: SimulatorColorTokens, tempoS: number): void {
  const v = p.visor;
  if (!v || !v.bolhas) return;
  const cx = v.centro.x * L, cy = v.centro.y * L, rj = v.raioJanela * L;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rj, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = t.bolha;
  ctx.fillStyle = t.vidro;
  ctx.lineWidth = Math.max(1, 0.0022 * L);
  for (let k = 0; k < 6; k++) {
    // Descem com o fluxo, cada uma numa faixa e numa fase diferentes.
    const f = (tempoS * (0.55 + 0.11 * k) + k * 0.37) % 1;
    const x = cx + (((k * 0.618) % 1) - 0.5) * rj * 1.3;
    const y = cy - rj * 1.2 + f * rj * 2.4;
    const r = (0.0022 + 0.0011 * (k % 3)) * L;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export const LineComponentsRenderer = Object.freeze({
  plano: planoLinha,
  planoExpansao,
  planoSondas,
  desenharPecas,
  desenharRotulos,
  desenharSondas,
  desenharBolhasVisor,
});
