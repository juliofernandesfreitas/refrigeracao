/**
 * Cores do desenho do simulador (Canvas 2D), nos dois temas:
 *
 * - Escuro (AMOLED, fundo preto): o alerta usa uma cor que contrasta com a cor do fluido da zona.
 *   Zonas quentes (lado de alta, tubos laranja e vermelho) → verde-limão neon #D9FF00 com tracejado
 *   animado; zonas frias (lado de baixa, tubos azuis) → vermelho #EF4444.
 * - Clean (fundo claro, para uso no sol): zonas quentes → magenta saturado #A21CAF; zonas frias →
 *   âmbar. Os dois sempre com borda escura #1E293B por baixo do tracejado, para não sumir no branco.
 *
 * Também traz a paleta do fluido por estado físico (vapor, condensando, líquido, flash gas, mistura
 * evaporando...) com degradê, para a cor mudar aos poucos ao longo dos passes das serpentinas.
 * Só dados e contas: nenhum desenho aqui.
 */
import type { ComponenteCircuito, EfeitoVisual, EstadoFisicoId } from '../../../core/simulador';
import type { FaseFluido } from '../../../core/simulador';

export type TemaCanvas = 'escuro' | 'clean';
export type ZonaTermica = 'quente' | 'fria';

/** Cores do fluido em cada estado físico (sempre #RRGGBB: entram no degradê). */
export interface CoresFluido {
  readonly vaporAlta: string; // vapor superaquecido de descarga
  readonly liquidoAlta: string; // líquido sub-resfriado (fim do condensador e linha de líquido)
  readonly flash: string; // líquido com bolhas (flash gas)
  readonly misturaBaixa: string; // mistura rica em líquido logo depois da expansão
  readonly vaporBaixa: string; // vapor superaquecido de sucção
  readonly liquidoSuccao: string; // retorno de líquido
  readonly compressao: string;
}

export interface CoresGeada {
  readonly base: string;
  readonly borda: string;
  readonly cristal: string;
  readonly brilho: string;
}

export interface CoresAlerta {
  /** Alerta em zona quente (lado de alta). */
  readonly quente: string;
  /** Alerta em zona fria (lado de baixa). */
  readonly fria: string;
  /** Borda escura por baixo do tracejado (Clean); null no escuro. */
  readonly borda: string | null;
  /** Texto do selo "!" sobre a cor do alerta. */
  readonly textoSeloQuente: string;
  readonly textoSeloFria: string;
}

export interface SimulatorColorTokens {
  readonly tema: TemaCanvas;
  readonly fundo: string;
  readonly texto: string;
  readonly textoSuave: string;
  /** Parede dos tubos de cobre. */
  readonly tuboParede: string;
  /** Carcaça translúcida dos trocadores (deixa ver o ventilador ao fundo). */
  readonly cascoFundo: string;
  readonly cascoBorda: string;
  readonly aleta: string;
  readonly cabeceira: string;
  readonly ventiladorAro: string;
  readonly ventiladorPa: string;
  readonly ventiladorCubo: string;
  /** Sujeira nas aletas do condensador sujo. */
  readonly sujeira: string;
  readonly pecaCorpo: string;
  readonly pecaBorda: string;
  readonly pecaBrilho: string;
  readonly vidro: string;
  readonly visorSeco: string;
  readonly visorUmido: string;
  readonly bolha: string;
  readonly oleo: string;
  /** Tubo capilar do bulbo e tubo equalizador. */
  readonly tuboFino: string;
  /** Fio elétrico do sensor S2 da VEE. */
  readonly sinalEletrico: string;
  readonly fluido: CoresFluido;
  /** Quanto as partículas clareiam sobre a cor do fluido (0 a 1), para aparecerem dentro do tubo. */
  readonly realceParticula: number;
  readonly geada: CoresGeada;
  readonly alerta: CoresAlerta;
  readonly sonda: { readonly pino: string; readonly etiqueta: string; readonly texto: string };
  readonly compressor: {
    readonly corpo: string;
    readonly borda: string;
    readonly texto: string;
    /** Carcaça em corte transparente (deixa ver o mecanismo por dentro). */
    readonly carcaca: string;
    /** Enrolamento de cobre do motor elétrico. */
    readonly cobre: string;
    /** Eixo, virabrequim e partes polidas. */
    readonly eixo: string;
    /** Correia do compressor aberto (corpo e marcas que andam). */
    readonly correia: string;
    readonly correiaMarca: string;
  };
  /** Moldura de foco do zoom e destaque do trecho escolhido no sumário. */
  readonly foco: { readonly cor: string; readonly halo: string; readonly borda: string | null };
}

const congelar = <T extends object>(o: T): T => Object.freeze(o);

export const TOKENS_ESCURO: SimulatorColorTokens = congelar({
  tema: 'escuro',
  fundo: '#000000',
  texto: '#E7ECF1',
  textoSuave: '#A7B1BE',
  tuboParede: '#5B6675',
  cascoFundo: 'rgba(30, 41, 59, 0.55)',
  cascoBorda: '#64748B',
  aleta: 'rgba(148, 163, 184, 0.30)',
  cabeceira: '#94A3B8',
  ventiladorAro: '#334155',
  ventiladorPa: '#7B8798',
  ventiladorCubo: '#CBD5E1',
  sujeira: 'rgba(161, 116, 60, 0.85)',
  pecaCorpo: '#1E293B',
  pecaBorda: '#94A3B8',
  pecaBrilho: 'rgba(255, 255, 255, 0.16)',
  vidro: 'rgba(56, 189, 248, 0.22)',
  visorSeco: '#22C55E',
  visorUmido: '#EAB308',
  bolha: '#F8FAFC',
  oleo: '#D97706',
  tuboFino: '#CBD5E1',
  sinalEletrico: '#A78BFA',
  fluido: congelar({
    vaporAlta: '#FB923C',
    liquidoAlta: '#DC2626',
    flash: '#F87171',
    misturaBaixa: '#3B82F6',
    vaporBaixa: '#67E8F9',
    liquidoSuccao: '#1D4ED8',
    compressao: '#C084FC',
  }),
  realceParticula: 0.55,
  geada: congelar({
    base: 'rgba(224, 242, 254, 0.80)',
    borda: 'rgba(186, 230, 253, 0.95)',
    cristal: '#F0F9FF',
    brilho: '#FFFFFF',
  }),
  alerta: congelar({
    quente: '#D9FF00',
    fria: '#EF4444',
    borda: null,
    textoSeloQuente: '#000000',
    textoSeloFria: '#000000',
  }),
  sonda: congelar({ pino: '#E2E8F0', etiqueta: '#E2E8F0', texto: '#0F172A' }),
  compressor: congelar({
    corpo: '#334155', borda: '#94A3B8', texto: '#E7ECF1',
    carcaca: 'rgba(71, 85, 105, 0.34)', cobre: '#C47A3D', eixo: '#CBD5E1', correia: '#475569', correiaMarca: '#E2E8F0',
  }),
  foco: congelar({ cor: '#38BDF8', halo: 'rgba(56, 189, 248, 0.28)', borda: null }),
});

export const TOKENS_CLEAN: SimulatorColorTokens = congelar({
  tema: 'clean',
  fundo: '#FFFFFF',
  texto: '#1B2633',
  textoSuave: '#4A5565',
  tuboParede: '#64748B',
  cascoFundo: 'rgba(226, 232, 240, 0.74)',
  cascoBorda: '#475569',
  aleta: 'rgba(71, 85, 105, 0.32)',
  cabeceira: '#475569',
  ventiladorAro: '#94A3B8',
  ventiladorPa: '#CBD5E1',
  ventiladorCubo: '#475569',
  sujeira: 'rgba(120, 72, 24, 0.75)',
  pecaCorpo: '#E2E8F0',
  pecaBorda: '#334155',
  pecaBrilho: 'rgba(255, 255, 255, 0.75)',
  vidro: 'rgba(14, 116, 144, 0.16)',
  visorSeco: '#15803D',
  visorUmido: '#CA8A04',
  bolha: '#FFFFFF',
  oleo: '#B45309',
  tuboFino: '#334155',
  sinalEletrico: '#6D28D9',
  fluido: congelar({
    vaporAlta: '#EA580C',
    liquidoAlta: '#B91C1C',
    flash: '#EF4444',
    misturaBaixa: '#1D4ED8',
    vaporBaixa: '#06B6D4',
    liquidoSuccao: '#1E40AF',
    compressao: '#7C3AED',
  }),
  realceParticula: 0.6,
  geada: congelar({
    base: 'rgba(203, 226, 245, 0.94)',
    borda: '#64748B',
    cristal: '#94A3B8',
    brilho: '#FFFFFF',
  }),
  alerta: congelar({
    quente: '#A21CAF',
    fria: '#F59E0B',
    borda: '#1E293B',
    textoSeloQuente: '#FFFFFF',
    textoSeloFria: '#1E293B',
  }),
  sonda: congelar({ pino: '#1E293B', etiqueta: '#1E293B', texto: '#FFFFFF' }),
  compressor: congelar({
    corpo: '#CBD5E1', borda: '#334155', texto: '#1B2633',
    carcaca: 'rgba(148, 163, 184, 0.28)', cobre: '#B45F2A', eixo: '#475569', correia: '#1E293B', correiaMarca: '#CBD5E1',
  }),
  foco: congelar({ cor: '#0369A1', halo: 'rgba(3, 105, 161, 0.20)', borda: '#FFFFFF' }),
});

export function tokensDoTema(t: TemaCanvas): SimulatorColorTokens {
  return t === 'escuro' ? TOKENS_ESCURO : TOKENS_CLEAN;
}

/**
 * Tema do desenho a partir do tema do app: escuro e "clean escuro" usam o escuro; claro e clean usam
 * o Clean (fundo claro). No "automático" segue o celular.
 */
export function temaCanvasDoDocumento(): TemaCanvas {
  if (typeof document === 'undefined') return 'clean';
  const t = document.documentElement.dataset.theme;
  if (t === 'dark') return 'escuro';
  if (t === 'light') return 'clean';
  const escuro = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  return escuro ? 'escuro' : 'clean';
}

// ── Zonas térmicas e cor do alerta ──────────────────────────────────────────

const ZONA: Readonly<Record<ComponenteCircuito, ZonaTermica>> = Object.freeze({
  compressor: 'quente',
  linha_descarga: 'quente',
  condensador: 'quente',
  tanque_liquido: 'quente',
  filtro_secador: 'quente',
  visor_liquido: 'quente',
  solenoide: 'quente',
  expansao: 'fria',
  evaporador: 'fria',
  linha_succao: 'fria',
});

/**
 * Zona da peça: lado de alta = quente, lado de baixa (da expansão até a sucção) = fria.
 * O compressor é quente (descarga), mas no retorno de líquido conta como frio (carcaça gelada).
 */
export function zonaTermica(c: ComponenteCircuito, efeitos: readonly EfeitoVisual[] = []): ZonaTermica {
  if (c === 'compressor' && efeitos.includes('liquido_na_succao')) return 'fria';
  return ZONA[c];
}

export function corDoAlerta(t: SimulatorColorTokens, z: ZonaTermica): string {
  return z === 'quente' ? t.alerta.quente : t.alerta.fria;
}

export function textoDoSelo(t: SimulatorColorTokens, z: ZonaTermica): string {
  return z === 'quente' ? t.alerta.textoSeloQuente : t.alerta.textoSeloFria;
}

// ── Contraste (WCAG) ────────────────────────────────────────────────────────

export function hexParaRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`Cor fora do formato #RRGGBB: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbParaHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function luminancia(hex: string): number {
  const [r, g, b] = hexParaRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG entre duas cores #RRGGBB (1 a 21). */
export function contraste(a: string, b: string): number {
  const la = luminancia(a), lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Mistura duas cores #RRGGBB (f = 0 → a, f = 1 → b). */
export function misturar(a: string, b: string, f: number): string {
  const [r1, g1, b1] = hexParaRgb(a), [r2, g2, b2] = hexParaRgb(b);
  return rgbParaHex(r1 + (r2 - r1) * f, g1 + (g2 - g1) * f, b1 + (b2 - b1) * f);
}

// ── Paleta do fluido (índices numéricos, sem alocar nada por quadro) ────────

/** Estados físicos na ordem dos códigos numéricos usados nas tabelas (Uint8Array). */
export const FASES_FLUIDO: readonly FaseFluido[] = Object.freeze([
  'vapor_superaquecido_alta',
  'condensando',
  'liquido_subresfriado',
  'liquido_com_flash',
  'bifasico_evaporando',
  'vapor_superaquecido_baixa',
  'liquido_na_succao',
  'comprimindo',
]);

export const FASE = Object.freeze({
  VAPOR_ALTA: 0, CONDENSANDO: 1, LIQUIDO: 2, FLASH: 3, EVAPORANDO: 4, VAPOR_BAIXA: 5, LIQUIDO_SUCCAO: 6, COMPRIMINDO: 7,
});

export function codigoFase(f: FaseFluido): number {
  const i = FASES_FLUIDO.indexOf(f);
  if (i < 0) throw new Error(`Fase desconhecida: ${f}`);
  return i;
}

/** Passos de cada degradê (condensação e evaporação). */
export const PASSOS_DEGRADE = 16;

export const COR = Object.freeze({
  CONDENSANDO_0: 0,
  EVAPORANDO_0: PASSOS_DEGRADE,
  VAPOR_ALTA: 2 * PASSOS_DEGRADE,
  LIQUIDO_ALTA: 2 * PASSOS_DEGRADE + 1,
  FLASH: 2 * PASSOS_DEGRADE + 2,
  VAPOR_BAIXA: 2 * PASSOS_DEGRADE + 3,
  LIQUIDO_SUCCAO: 2 * PASSOS_DEGRADE + 4,
  COMPRESSAO: 2 * PASSOS_DEGRADE + 5,
});
export const TOTAL_CORES = 2 * PASSOS_DEGRADE + 6;

const passo = (f: number) => Math.min(PASSOS_DEGRADE - 1, Math.max(0, Math.floor(f * PASSOS_DEGRADE)));

/**
 * Índice da cor do fluido para a fase e o título (fração de vapor). Na condensação o degradê vai do
 * vapor (título 1) ao líquido (título 0); na evaporação, da mistura rica em líquido (título 0) ao vapor.
 * Só números: pode ser chamado a cada quadro sem alocar memória.
 */
export function indiceCorFluido(fase: number, titulo: number): number {
  switch (fase) {
    case FASE.VAPOR_ALTA: return COR.VAPOR_ALTA;
    case FASE.CONDENSANDO: return COR.CONDENSANDO_0 + passo(1 - titulo);
    case FASE.LIQUIDO: return COR.LIQUIDO_ALTA;
    case FASE.FLASH: return COR.FLASH;
    case FASE.EVAPORANDO: return COR.EVAPORANDO_0 + passo(titulo);
    case FASE.VAPOR_BAIXA: return COR.VAPOR_BAIXA;
    case FASE.LIQUIDO_SUCCAO: return COR.LIQUIDO_SUCCAO;
    default: return COR.COMPRESSAO;
  }
}

export interface PaletaFluido {
  /** Cor do fluido dentro do tubo, por índice (ver COR). */
  readonly nucleo: readonly string[];
  /** Cor das partículas (o núcleo clareado), mesmos índices. */
  readonly particula: readonly string[];
}

/** Monta a paleta uma vez por tema (strings prontas; o quadro só lê). */
export function paletaFluido(t: SimulatorColorTokens): PaletaFluido {
  const f = t.fluido;
  const nucleo: string[] = new Array(TOTAL_CORES);
  for (let i = 0; i < PASSOS_DEGRADE; i++) {
    const k = i / (PASSOS_DEGRADE - 1);
    nucleo[COR.CONDENSANDO_0 + i] = misturar(f.vaporAlta, f.liquidoAlta, k);
    nucleo[COR.EVAPORANDO_0 + i] = misturar(f.misturaBaixa, f.vaporBaixa, k);
  }
  nucleo[COR.VAPOR_ALTA] = f.vaporAlta;
  nucleo[COR.LIQUIDO_ALTA] = f.liquidoAlta;
  nucleo[COR.FLASH] = f.flash;
  nucleo[COR.VAPOR_BAIXA] = f.vaporBaixa;
  nucleo[COR.LIQUIDO_SUCCAO] = f.liquidoSuccao;
  nucleo[COR.COMPRESSAO] = f.compressao;
  const particula = nucleo.map((c) => misturar(c, '#FFFFFF', t.realceParticula));
  return Object.freeze({ nucleo: Object.freeze(nucleo), particula: Object.freeze(particula) });
}

// ── Sumário de estados físicos ↔ fases do desenho ───────────────────────────

/** Fase do desenho (código numérico) de cada item do Sumário Visual de Estados Físicos. */
export const FASE_DO_ESTADO_FISICO: Readonly<Record<EstadoFisicoId, number>> = Object.freeze({
  vapor_superaquecido_descarga: FASE.VAPOR_ALTA,
  mistura_condensando: FASE.CONDENSANDO,
  liquido_subresfriado: FASE.LIQUIDO,
  mistura_apos_expansao: FASE.EVAPORANDO,
  vapor_superaquecido_succao: FASE.VAPOR_BAIXA,
  flash_gas: FASE.FLASH,
  liquido_na_succao: FASE.LIQUIDO_SUCCAO,
});

/** Máscara de bits das fases de um estado físico (para destacar o trecho no desenho). */
export function mascaraDoEstadoFisico(id: EstadoFisicoId): number {
  return 1 << FASE_DO_ESTADO_FISICO[id];
}

/** Cor do fluido que o desenho usa para o estado físico (meio do degradê nas misturas). */
export function corDoEstadoFisico(id: EstadoFisicoId, paleta: PaletaFluido): string {
  return paleta.nucleo[indiceCorFluido(FASE_DO_ESTADO_FISICO[id], 0.5)];
}
