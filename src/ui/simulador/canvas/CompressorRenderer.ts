/**
 * Compressor em corte transparente: os 7 princípios de compressão (alternativo, rotativo de pistão
 * rolante, palhetas, scroll, parafuso, centrífugo e linear) dentro das 3 construções (hermético soldado,
 * semi-hermético parafusado com caixa elétrica, aberto com selo mecânico, polias, correia e motor externo).
 *
 * Também mostra os dois cenários que tocam o compressor:
 * - Retorno de líquido: óleo do cárter espumando e mais alto (diluído), gotas de líquido na câmara,
 *   mecanismo "batendo" e o selo crítico "LÍQUIDO!" piscando.
 * - Condensador sujo: alerta térmico na descarga (ondas de calor subindo e selo "QUENTE").
 *
 * Três partes, como os outros renderizadores:
 * - planoCompressor() e as funções de geometria são puras (testáveis, sem Canvas);
 * - desenharCompressorFixo() pinta o que não se mexe (vai para a camada em cache);
 * - desenharCompressorMovel() pinta o que se mexe, a cada quadro, sem alocar memória (todas as cores,
 *   fontes e tracejados ficam prontos em prepararCompressor()).
 */
import {
  GEOMETRIA, NOME_CONSTRUCAO,
  type CompressorConfig, type ConstrucaoCompressor, type EfeitoVisual, type PrincipioCompressor,
} from '../../../core/simulador';
import {
  LARGURA, caminhoRet, caminhoRetArredondado, fonte, pt, ret, retCentro, textoComHalo, unir,
  type Ctx2D, type Ponto, type Retangulo,
} from './desenho';
import { desenharGeadaCarcaca } from './SerpentineRenderer';
import { COR, misturar, type PaletaFluido, type SimulatorColorTokens } from './SimulatorColorTokens';

const PI = Math.PI, PI2 = Math.PI * 2;

/** Corpo do compressor no desenho (o mesmo lugar do espaço reservado da Etapa 3). */
export const CAIXA_COMPRESSOR = retCentro(GEOMETRIA.xDireita, (GEOMETRIA.yCompressor[0] + GEOMETRIA.yCompressor[1]) / 2, 0.11, 0.14);

/** Nome curto do princípio para o rótulo do desenho. */
export const NOME_CURTO_PRINCIPIO: Readonly<Record<PrincipioCompressor, string>> = Object.freeze({
  alternativo: 'Alternativo', rotativo: 'Rotativo', palhetas: 'Palhetas', scroll: 'Scroll',
  parafuso: 'Parafuso', centrifugo: 'Centrífugo', linear: 'Linear',
});
export const NOME_CURTO_CONSTRUCAO: Readonly<Record<ConstrucaoCompressor, string>> = Object.freeze({
  hermetico: 'hermético', semi_hermetico: 'semi-hermético', aberto: 'aberto',
});

/** Voltas (ou ciclos) por segundo de cada mecanismo no desenho (escala visual, não a rotação real). */
export const FREQUENCIA_VISUAL: Readonly<Record<PrincipioCompressor, number>> = Object.freeze({
  alternativo: 1.1, rotativo: 0.9, palhetas: 0.8, scroll: 0.7, parafuso: 0.6, centrifugo: 2.4, linear: 1.5,
});

export interface Circulo { readonly c: Ponto; readonly r: number }

export interface Correia {
  /** Ângulo φ dos pontos de tangência (o mesmo nas duas polias), medido a partir do eixo +x. */
  readonly phi: number;
  readonly cimaMotor: Ponto;
  readonly cimaCompressor: Ponto;
  readonly baixoMotor: Ponto;
  readonly baixoCompressor: Ponto;
  /** Comprimento total da correia (normalizado), para o tracejado andar na velocidade certa. */
  readonly comprimento: number;
}

/** Acionamento externo do compressor aberto: selo no eixo, volante com polia, correia e motor elétrico. */
export interface AcionamentoAberto {
  readonly selo: Retangulo;
  readonly eixo: readonly [number, number, number]; // x0, x1, y do eixo entre o selo e o volante
  readonly volante: Circulo;
  readonly poliaMotor: Circulo;
  readonly motor: Retangulo;
  readonly correia: Correia;
}

export interface RotuloCompressor {
  readonly texto: string;
  readonly pos: Ponto;
  readonly alinhamento: 'left' | 'right' | 'center';
  readonly escala: number;
  readonly peso: number;
  readonly suave: boolean;
}

export interface PlanoCompressor {
  readonly principio: PrincipioCompressor;
  readonly construcao: ConstrucaoCompressor;
  readonly caixa: Retangulo;
  /** Câmara de compressão (onde o mecanismo trabalha). */
  readonly mecanismo: Retangulo;
  /** Motor elétrico dentro da carcaça (hermético e semi); null no aberto e no linear (a bobina é o motor). */
  readonly motorInterno: Retangulo | null;
  /** Cárter de óleo. */
  readonly carter: Retangulo;
  /** Nível do óleo no cárter (0 a 1). Sobe no retorno de líquido (óleo diluído). */
  readonly nivelOleo: number;
  /** Centro do eixo que move o mecanismo. */
  readonly centroAcionamento: Ponto;
  /** Costura soldada no meio da carcaça (hermético). */
  readonly solda: number | null;
  /** Cabeçotes e tampas parafusados (semi-hermético e aberto). */
  readonly parafusos: readonly Ponto[];
  readonly caixaEletrica: Retangulo | null;
  /** Bornes C, S e R do hermético. */
  readonly terminal: Retangulo | null;
  readonly visorOleo: Ponto | null;
  readonly acionamento: AcionamentoAberto | null;
  /** Tudo o que pertence ao compressor (corpo + acionamento externo), para o toque e o zoom. */
  readonly caixaTotal: Retangulo;
  readonly rotulos: readonly RotuloCompressor[];
  readonly retornoLiquido: boolean;
  readonly descargaQuente: boolean;
  readonly frequencia: number;
}

// ── Geometria pura ──────────────────────────────────────────────────────────

/**
 * Pistão do alternativo: altura do pino do pistão acima do centro do virabrequim (biela e manivela).
 * θ = 0 no ponto morto superior; θ = π no inferior.
 */
export function alturaPinoPistao(theta: number, manivela: number, biela: number): number {
  const s = Math.sin(theta);
  return manivela * Math.cos(theta) + Math.sqrt(biela * biela - manivela * manivela * s * s);
}

/**
 * Palheta do compressor de palhetas: distância do centro do rotor até a parede do estator na direção
 * (dx, dy) unitária. O rotor fica deslocado de (ox, oy) em relação ao centro do estator de raio R.
 */
export function alcancePalheta(dx: number, dy: number, ox: number, oy: number, R: number): number {
  const b = dx * ox + dy * oy;
  return -b + Math.sqrt(b * b - (ox * ox + oy * oy - R * R));
}

/** Correia aberta entre duas polias no mesmo eixo horizontal (motor à esquerda, volante à direita). */
export function correiaEntre(motor: Circulo, volante: Circulo): Correia {
  const d = volante.c.x - motor.c.x;
  const phi = Math.acos(Math.max(-1, Math.min(1, (motor.r - volante.r) / d)));
  const em = (k: Circulo, sinal: number) => pt(k.c.x + k.r * Math.cos(phi), k.c.y + sinal * k.r * Math.sin(phi));
  const reta = Math.sqrt(Math.max(0, d * d - (volante.r - motor.r) ** 2));
  const comprimento = 2 * reta + volante.r * 2 * phi + motor.r * (PI2 - 2 * phi);
  return Object.freeze({
    phi,
    cimaMotor: em(motor, -1), cimaCompressor: em(volante, -1),
    baixoMotor: em(motor, 1), baixoCompressor: em(volante, 1),
    comprimento,
  });
}

/** Voltas da espiral do scroll (em ângulo da involuta). */
export const PHI_MAX_SCROLL = 3.25 * PI;
const PHI_MIN_SCROLL = 0.35;

/** Involuta do círculo normalizada (raio externo 1), em pares [x0, y0, x1, y1, ...]. */
export function involutaScroll(n = 72): Float32Array {
  const a = 1 / Math.sqrt(1 + PHI_MAX_SCROLL * PHI_MAX_SCROLL);
  const p = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    const f = PHI_MIN_SCROLL + ((PHI_MAX_SCROLL - PHI_MIN_SCROLL) * i) / (n - 1);
    p[2 * i] = a * (Math.cos(f) + f * Math.sin(f));
    p[2 * i + 1] = a * (Math.sin(f) - f * Math.cos(f));
  }
  return p;
}
/** Raio de base da involuta normalizada (raio externo 1). */
export const BASE_INVOLUTA = 1 / Math.sqrt(1 + PHI_MAX_SCROLL * PHI_MAX_SCROLL);

// ── Plano ───────────────────────────────────────────────────────────────────

/** Retângulo em frações da caixa do compressor. */
function sub(b: Retangulo, u0: number, v0: number, u1: number, v1: number): Retangulo {
  return ret(b.x + u0 * b.w, b.y + v0 * b.h, (u1 - u0) * b.w, (v1 - v0) * b.h);
}

/** Desenho do compressor para a configuração e os efeitos do cenário. Função pura. */
export function planoCompressor(config: CompressorConfig, efeitos: readonly EfeitoVisual[] = []): PlanoCompressor {
  const B = CAIXA_COMPRESSOR;
  const { principio, construcao } = config;
  const linear = principio === 'linear';
  const retorno = efeitos.includes('liquido_na_succao');
  const quente = efeitos.includes('descarga_quente');

  let mecanismo: Retangulo, motorInterno: Retangulo | null, carter: Retangulo;
  if (construcao === 'hermetico') {
    mecanismo = sub(B, 0.12, 0.08, 0.88, linear ? 0.78 : 0.52);
    motorInterno = linear ? null : sub(B, 0.14, 0.56, 0.86, 0.8);
    carter = sub(B, 0.1, 0.83, 0.9, 0.96);
  } else if (construcao === 'semi_hermetico') {
    mecanismo = sub(B, 0.1, 0.17, 0.9, linear ? 0.8 : 0.53);
    motorInterno = linear ? null : sub(B, 0.12, 0.57, 0.88, 0.8);
    carter = sub(B, 0.08, 0.85, 0.92, 0.96);
  } else {
    mecanismo = sub(B, 0.1, 0.16, 0.9, 0.7);
    motorInterno = null;
    carter = sub(B, 0.08, 0.8, 0.92, 0.96);
  }
  const centroAcionamento = principio === 'alternativo'
    ? pt(mecanismo.x + mecanismo.w / 2, mecanismo.y + mecanismo.h * 0.84)
    : pt(mecanismo.x + mecanismo.w / 2, mecanismo.y + mecanismo.h / 2);

  const parafusos: Ponto[] = [];
  if (construcao !== 'hermetico') {
    const yCab = B.y + B.h * (construcao === 'aberto' ? 0.07 : 0.075);
    for (const u of [0.1, 0.36, 0.64, 0.9]) parafusos.push(pt(B.x + B.w * u, yCab));
    if (construcao === 'semi_hermetico') for (const u of [0.1, 0.5, 0.9]) parafusos.push(pt(B.x + B.w * u, B.y + B.h * 0.82));
  }

  let acionamento: AcionamentoAberto | null = null;
  if (construcao === 'aberto') {
    const y = centroAcionamento.y;
    const volante = Object.freeze({ c: pt(B.x - 0.021, y), r: 0.021 });
    const poliaMotor = Object.freeze({ c: pt(0.708, y), r: 0.012 });
    acionamento = Object.freeze({
      selo: ret(B.x - 0.006, y - 0.011, 0.012, 0.022),
      eixo: Object.freeze([volante.c.x, B.x - 0.006, y] as const),
      volante, poliaMotor,
      motor: ret(0.618, y - 0.03, 0.078, 0.06),
      correia: correiaEntre(poliaMotor, volante),
    });
  }

  const caixaTotal = acionamento
    ? unir(B, unir(acionamento.motor, retCentro(acionamento.volante.c.x, acionamento.volante.c.y, 2 * acionamento.volante.r, 2 * acionamento.volante.r)))
    : construcao === 'semi_hermetico' ? ret(B.x, B.y, B.w + 0.018, B.h) : ret(B.x, B.y, B.w + 0.012, B.h);

  const subtitulo = `${NOME_CURTO_PRINCIPIO[principio]} · ${NOME_CURTO_CONSTRUCAO[construcao]}`;
  const rotulos: RotuloCompressor[] = acionamento
    ? [
      { texto: 'Compressor', pos: pt(0.8, acionamento.motor.y - 0.05), alinhamento: 'right', escala: 0.88, peso: 700, suave: false },
      { texto: subtitulo, pos: pt(0.8, acionamento.motor.y - 0.022), alinhamento: 'right', escala: 0.7, peso: 600, suave: true },
      { texto: 'motor elétrico', pos: pt(acionamento.motor.x + acionamento.motor.w / 2, acionamento.motor.y + acionamento.motor.h + 0.018), alinhamento: 'center', escala: 0.62, peso: 600, suave: true },
    ]
    : [
      { texto: 'Compressor', pos: pt(B.x - 0.025, B.y + B.h / 2 - 0.016), alinhamento: 'right', escala: 0.88, peso: 700, suave: false },
      { texto: subtitulo, pos: pt(B.x - 0.025, B.y + B.h / 2 + 0.014), alinhamento: 'right', escala: 0.7, peso: 600, suave: true },
    ];

  return Object.freeze({
    principio, construcao, caixa: B,
    mecanismo, motorInterno, carter,
    nivelOleo: retorno ? 0.86 : 0.55,
    centroAcionamento,
    solda: construcao === 'hermetico' ? B.y + B.h * 0.31 : null,
    parafusos: Object.freeze(parafusos),
    caixaEletrica: construcao === 'semi_hermetico' ? ret(B.x + B.w - 0.002, B.y + B.h * 0.55, 0.02, B.h * 0.24) : null,
    terminal: construcao === 'hermetico' ? ret(B.x + B.w - 0.003, B.y + B.h * 0.6, 0.014, B.h * 0.13) : null,
    visorOleo: construcao === 'hermetico' ? null : pt(B.x + B.w * 0.24, carter.y + carter.h * 0.5),
    acionamento,
    caixaTotal,
    rotulos: Object.freeze(rotulos.map((r) => Object.freeze(r))),
    retornoLiquido: retorno,
    descargaQuente: quente,
    frequencia: FREQUENCIA_VISUAL[principio],
  });
}

/** Nome completo para leitores de tela e para o cartão de inspeção. */
export function nomeDoCompressor(p: PlanoCompressor): string {
  return `Compressor ${NOME_CURTO_PRINCIPIO[p.principio].toLowerCase()}, ${NOME_CONSTRUCAO[p.construcao].toLowerCase()}`;
}

// ── Recursos de desenho (prontos antes do quadro) ───────────────────────────

export interface RecursosCompressor {
  readonly plano: PlanoCompressor;
  readonly L: number;
  readonly t: SimulatorColorTokens;
  readonly corBaixa: string;
  readonly corCompressao: string;
  readonly corAlta: string;
  readonly corLiquido: string;
  readonly corOleo: string;
  readonly corSeloLiquido: string;
  readonly corTextoSeloLiquido: string;
  readonly corSeloQuente: string;
  readonly corTextoSeloQuente: string;
  readonly fonteSelo: string;
  readonly tracoCorreia: number[];
  readonly involuta: Float32Array;
}

/** Cores, fontes e tracejados do compressor para o tamanho e o tema (feito fora do quadro). */
export function prepararCompressor(plano: PlanoCompressor, L: number, t: SimulatorColorTokens, paleta: PaletaFluido): RecursosCompressor {
  const liquido = paleta.nucleo[COR.LIQUIDO_SUCCAO];
  return Object.freeze({
    plano, L, t,
    corBaixa: paleta.nucleo[COR.VAPOR_BAIXA],
    corCompressao: paleta.nucleo[COR.COMPRESSAO],
    corAlta: paleta.nucleo[COR.VAPOR_ALTA],
    corLiquido: liquido,
    // Retorno de líquido: o refrigerante dilui o óleo (cor mais clara e nível mais alto).
    corOleo: plano.retornoLiquido ? misturar(t.oleo, liquido, 0.42) : t.oleo,
    corSeloLiquido: t.alerta.fria,
    corTextoSeloLiquido: t.alerta.textoSeloFria,
    corSeloQuente: t.alerta.quente,
    corTextoSeloQuente: t.alerta.textoSeloQuente,
    fonteSelo: fonte(L, 0.56, 800),
    tracoCorreia: [0.007 * L, 0.006 * L],
    involuta: involutaScroll(),
  });
}

// ── Desenho fixo (camada em cache) ──────────────────────────────────────────

function contorno(ctx: Ctx2D, L: number, cor: string, largura: number = LARGURA.contorno): void {
  ctx.lineWidth = Math.max(1, largura * L);
  ctx.strokeStyle = cor;
  ctx.stroke();
}

function circulo(ctx: Ctx2D, L: number, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x * L, y * L, r * L, 0, PI2);
}

function desenharCarcaca(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L, t } = r;
  const B = p.caixa;
  // Base com pés de borracha
  ctx.fillStyle = t.compressor.borda;
  ctx.fillRect((B.x - 0.006) * L, (B.y + B.h - 0.005) * L, (B.w + 0.012) * L, 0.008 * L);
  for (const u of [0.12, 0.88]) {
    caminhoRetArredondado(ctx, (B.x + B.w * u - 0.008) * L, (B.y + B.h + 0.002) * L, 0.016 * L, 0.007 * L, 0.003 * L);
    ctx.fillStyle = t.pecaBorda;
    ctx.fill();
  }
  if (p.construcao === 'hermetico') {
    // Carcaça soldada em domo, transparente
    caminhoRet(ctx, L, ret(B.x, B.y, B.w, B.h - 0.004), B.w * 0.42);
    ctx.fillStyle = t.compressor.carcaca;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda);
    // Costura de solda (cordão com pontos)
    const ys = p.solda!;
    ctx.beginPath();
    ctx.moveTo((B.x + 0.002) * L, ys * L);
    ctx.lineTo((B.x + B.w - 0.002) * L, ys * L);
    contorno(ctx, L, t.compressor.borda, 0.004);
    ctx.fillStyle = t.compressor.eixo;
    for (let x = B.x + 0.008; x < B.x + B.w - 0.006; x += 0.009) {
      circulo(ctx, L, x, ys, 0.0016);
      ctx.fill();
    }
    // Bornes C, S, R
    const k = p.terminal!;
    caminhoRet(ctx, L, k, 0.003);
    ctx.fillStyle = t.compressor.corpo;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda, 0.003);
    ctx.fillStyle = t.compressor.cobre;
    for (let i = 0; i < 3; i++) {
      circulo(ctx, L, k.x + k.w * 0.6, k.y + k.h * (0.22 + 0.28 * i), 0.0018);
      ctx.fill();
    }
  } else {
    // Bloco fundido (semi-hermético e aberto), transparente, com cabeçote parafusado
    caminhoRet(ctx, L, ret(B.x, B.y + B.h * 0.12, B.w, B.h * 0.88 - 0.004), 0.01);
    ctx.fillStyle = t.compressor.carcaca;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda);
    caminhoRet(ctx, L, ret(B.x - 0.004, B.y, B.w + 0.008, B.h * 0.14), 0.006);
    const tinta = ctx.createLinearGradient(B.x * L, 0, (B.x + B.w) * L, 0);
    tinta.addColorStop(0, '#203f37');
    tinta.addColorStop(0.22, '#87a894');
    tinta.addColorStop(0.42, '#49775e');
    tinta.addColorStop(1, '#234837');
    ctx.fillStyle = tinta;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda);
    if (p.construcao === 'semi_hermetico') {
      // Flange da tampa do motor
      ctx.beginPath();
      ctx.moveTo((B.x - 0.003) * L, (B.y + B.h * 0.82) * L);
      ctx.lineTo((B.x + B.w + 0.003) * L, (B.y + B.h * 0.82) * L);
      contorno(ctx, L, t.compressor.borda, 0.005);
    }
    for (const q of p.parafusos) {
      circulo(ctx, L, q.x, q.y, 0.0044);
      ctx.fillStyle = '#394743';
      ctx.fill();
      ctx.beginPath();
      for (let face = 0; face < 6; face++) {
        const angulo = face * Math.PI / 3;
        const x = (q.x + 0.0034 * Math.cos(angulo)) * L;
        const y = (q.y + 0.0034 * Math.sin(angulo)) * L;
        if (face === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = t.compressor.eixo;
      ctx.fill();
      contorno(ctx, L, '#b7c4be', 0.0009);
    }
  }
  if (p.caixaEletrica) {
    // Caixa elétrica parafusada na lateral, com o raio de "tensão"
    const k = p.caixaEletrica;
    caminhoRet(ctx, L, k, 0.003);
    ctx.fillStyle = t.compressor.corpo;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda, 0.0035);
    const cx = k.x + k.w / 2, cy = k.y + k.h / 2, s = k.w * 0.32;
    ctx.beginPath();
    ctx.moveTo((cx + s * 0.3) * L, (cy - s * 1.3) * L);
    ctx.lineTo((cx - s * 0.5) * L, (cy + s * 0.1) * L);
    ctx.lineTo((cx + s * 0.1) * L, (cy + s * 0.1) * L);
    ctx.lineTo((cx - s * 0.3) * L, (cy + s * 1.3) * L);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    contorno(ctx, L, t.compressor.cobre, 0.0032);
    ctx.fillStyle = t.compressor.eixo;
    for (const v of [0.08, 0.92]) {
      circulo(ctx, L, k.x + k.w * 0.5, k.y + k.h * v, 0.0013);
      ctx.fill();
    }
  }
  // Brilho do vidro da carcaça
  ctx.beginPath();
  ctx.moveTo((B.x + B.w * 0.08) * L, (B.y + B.h * 0.2) * L);
  ctx.lineTo((B.x + B.w * 0.08) * L, (B.y + B.h * 0.78) * L);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, B.w * 0.06 * L);
  ctx.strokeStyle = t.pecaBrilho;
  ctx.stroke();
}

function desenharCarter(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L, t } = r;
  const c = p.carter;
  const yNivel = c.y + c.h * (1 - p.nivelOleo);
  ctx.save();
  caminhoRet(ctx, L, c, 0.006);
  ctx.clip();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = r.corOleo;
  ctx.fillRect(c.x * L, yNivel * L, c.w * L, (c.y + c.h - yNivel) * L);
  ctx.globalAlpha = 1;
  ctx.restore();
  if (p.visorOleo) {
    // Visor de óleo do cárter
    const v = p.visorOleo;
    circulo(ctx, L, v.x, v.y, 0.0062);
    ctx.fillStyle = t.compressor.corpo;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda, 0.0025);
    circulo(ctx, L, v.x, v.y, 0.0038);
    ctx.fillStyle = r.corOleo;
    ctx.fill();
    ctx.fillStyle = t.vidro;
    ctx.fill();
  }
}

function desenharMotorInternoFixo(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L, t } = r;
  const m = p.motorInterno;
  if (!m) return;
  // Eixo do motor até o mecanismo
  ctx.beginPath();
  ctx.moveTo((m.x + m.w / 2) * L, (m.y + m.h * 0.5) * L);
  ctx.lineTo(p.centroAcionamento.x * L, p.centroAcionamento.y * L);
  ctx.lineCap = 'round';
  contorno(ctx, L, t.compressor.eixo, 0.0045);
  // Estator: dois pacotes de chapas com o enrolamento de cobre
  for (const [u0, u1] of [[0.02, 0.27], [0.73, 0.98]] as const) {
    const e = ret(m.x + m.w * u0, m.y, m.w * (u1 - u0), m.h);
    caminhoRet(ctx, L, e, 0.003);
    ctx.fillStyle = t.compressor.cobre;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda, 0.0025);
    ctx.beginPath();
    for (let k = 1; k < 6; k++) {
      const y = (e.y + (e.h * k) / 6) * L;
      ctx.moveTo((e.x + 0.002) * L, y);
      ctx.lineTo((e.x + e.w - 0.002) * L, y);
    }
    contorno(ctx, L, t.compressor.borda, 0.0012);
  }
  // Rotor (as barras que giram são desenhadas a cada quadro)
  caminhoRet(ctx, L, ret(m.x + m.w * 0.31, m.y + m.h * 0.06, m.w * 0.38, m.h * 0.88), 0.004);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.0025);
}

/** Tubo de descarga do mecanismo até a saída no alto da carcaça. */
function desenharTuboDescargaInterno(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L } = r;
  const B = p.caixa, M = p.mecanismo;
  ctx.beginPath();
  ctx.moveTo((B.x + B.w / 2) * L, B.y * L);
  ctx.lineTo((B.x + B.w / 2) * L, (M.y + M.h * 0.04) * L);
  ctx.lineCap = 'butt';
  contorno(ctx, L, r.t.tuboParede, 0.012);
  ctx.beginPath();
  ctx.moveTo((B.x + B.w / 2) * L, B.y * L);
  ctx.lineTo((B.x + B.w / 2) * L, (M.y + M.h * 0.04) * L);
  contorno(ctx, L, r.corAlta, 0.006);
}

function raioMec(M: Retangulo, f: number): number {
  return f * Math.min(M.w, M.h);
}

function desenharMecanismoFixo(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cx = M.x + M.w / 2, cy = M.y + M.h / 2;
  switch (p.principio) {
    case 'alternativo': {
      // Câmaras de sucção (esquerda) e descarga (direita) sobre a placa de válvulas
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = r.corBaixa;
      ctx.fillRect((cx - M.w * 0.2) * L, M.y * L, M.w * 0.19 * L, M.h * 0.08 * L);
      ctx.fillStyle = r.corCompressao;
      ctx.fillRect((cx + M.w * 0.01) * L, M.y * L, M.w * 0.19 * L, M.h * 0.08 * L);
      ctx.globalAlpha = 1;
      ctx.fillStyle = t.compressor.borda;
      ctx.fillRect((cx - M.w * 0.22) * L, (M.y + M.h * 0.08) * L, M.w * 0.44 * L, M.h * 0.06 * L);
      // Paredes do cilindro
      ctx.fillStyle = t.compressor.corpo;
      for (const lado of [-1, 1]) {
        const x = lado < 0 ? cx - M.w * 0.22 : cx + M.w * 0.18;
        ctx.fillRect(x * L, (M.y + M.h * 0.14) * L, M.w * 0.04 * L, M.h * 0.52 * L);
      }
      return;
    }
    case 'rotativo': {
      const R = raioMec(M, 0.4);
      circulo(ctx, L, cx, cy, R);
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = r.corBaixa;
      ctx.fill();
      ctx.globalAlpha = 1;
      contorno(ctx, L, t.compressor.borda, 0.005);
      // Ranhura da palheta (à esquerda) e janelas de sucção e descarga ao lado dela
      ctx.fillStyle = t.compressor.corpo;
      ctx.fillRect((cx - R * 1.75) * L, (cy - R * 0.1) * L, R * 0.78 * L, R * 0.2 * L);
      const janela = (a: number, cor: string) => {
        circulo(ctx, L, cx + Math.cos(a) * R * 1.12, cy + Math.sin(a) * R * 1.12, R * 0.14);
        ctx.fillStyle = cor;
        ctx.fill();
      };
      janela(PI + 0.42, r.corBaixa); // sucção: logo depois da palheta no sentido do giro
      janela(PI - 0.42, r.corAlta); // descarga: logo antes da palheta
      return;
    }
    case 'palhetas': {
      const R = raioMec(M, 0.44);
      // Lado que aspira (esquerda) e lado que comprime (direita)
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(cx * L, cy * L);
      ctx.arc(cx * L, cy * L, R * L, PI / 2, (3 * PI) / 2);
      ctx.fillStyle = r.corBaixa;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx * L, cy * L);
      ctx.arc(cx * L, cy * L, R * L, -PI / 2, PI / 2);
      ctx.fillStyle = r.corCompressao;
      ctx.fill();
      ctx.globalAlpha = 1;
      circulo(ctx, L, cx, cy, R);
      contorno(ctx, L, t.compressor.borda, 0.005);
      return;
    }
    case 'scroll': {
      const R = raioMec(M, 0.46);
      circulo(ctx, L, cx, cy, R * 1.05);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = r.corBaixa;
      ctx.fill();
      ctx.globalAlpha = 1;
      contorno(ctx, L, t.compressor.borda, 0.004);
      // Janela de descarga no centro
      circulo(ctx, L, cx, cy, R * BASE_INVOLUTA * 1.6);
      ctx.fillStyle = r.corAlta;
      ctx.fill();
      // Espiral fixa
      tracarInvoluta(ctx, r.involuta, cx * L, cy * L, R * L, 1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      contorno(ctx, L, t.compressor.borda, R * BASE_INVOLUTA * 1.25);
      return;
    }
    case 'parafuso': {
      // Carcaça dos rotores: entra vapor de baixa à esquerda e sai comprimido à direita
      const faixas = [r.corBaixa, misturar(r.corBaixa, r.corCompressao, 0.5), r.corCompressao];
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = faixas[i];
        ctx.fillRect((M.x + (M.w * i) / 3) * L, (M.y + M.h * 0.12) * L, (M.w / 3) * L, M.h * 0.76 * L);
      }
      ctx.globalAlpha = 1;
      caminhoRet(ctx, L, ret(M.x, M.y + M.h * 0.12, M.w, M.h * 0.76), 0.006);
      contorno(ctx, L, t.compressor.borda, 0.004);
      return;
    }
    case 'centrifugo': {
      const R = raioMec(M, 0.47);
      // Voluta: espiral que cresce em volta do impelidor e sai pela descarga, no alto à direita
      ctx.beginPath();
      for (let k = 0; k <= 40; k++) {
        const a = -PI / 2 + (PI2 * k) / 40;
        const rr = R * (0.72 + 0.28 * (k / 40));
        const x = (cx + Math.cos(a) * rr) * L, y = (cy + Math.sin(a) * rr) * L;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo((cx + R * 0.95) * L, (cy - R) * L);
      ctx.lineTo((cx + R * 0.95) * L, (cy - R * 0.72) * L);
      ctx.closePath();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = r.corCompressao;
      ctx.fill();
      ctx.globalAlpha = 1;
      contorno(ctx, L, t.compressor.borda, 0.004);
      // Olho de sucção no centro
      circulo(ctx, L, cx, cy, R * 0.62);
      ctx.fillStyle = t.fundo;
      ctx.fill();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = r.corBaixa;
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    case 'linear': {
      // Bobina (o motor do linear) em volta do caminho do ímã e cilindro à direita
      const yA = cy, hb = M.h * 0.14;
      ctx.fillStyle = t.compressor.cobre;
      for (const s of [-1, 1]) {
        const y = s < 0 ? yA - M.h * 0.13 - hb : yA + M.h * 0.13;
        ctx.fillRect((M.x + M.w * 0.18) * L, y * L, M.w * 0.3 * L, hb * L);
      }
      ctx.beginPath();
      for (let k = 1; k < 8; k++) {
        const x = (M.x + M.w * (0.18 + 0.3 * (k / 8))) * L;
        ctx.moveTo(x, (yA - M.h * 0.13 - hb) * L); ctx.lineTo(x, (yA - M.h * 0.13) * L);
        ctx.moveTo(x, (yA + M.h * 0.13) * L); ctx.lineTo(x, (yA + M.h * 0.13 + hb) * L);
      }
      contorno(ctx, L, t.compressor.borda, 0.0012);
      // Cilindro e cabeçote com as válvulas
      ctx.fillStyle = t.compressor.corpo;
      ctx.fillRect((M.x + M.w * 0.56) * L, (yA - M.h * 0.15) * L, M.w * 0.4 * L, M.h * 0.03 * L);
      ctx.fillRect((M.x + M.w * 0.56) * L, (yA + M.h * 0.12) * L, M.w * 0.4 * L, M.h * 0.03 * L);
      ctx.fillStyle = t.compressor.borda;
      ctx.fillRect((M.x + M.w * 0.94) * L, (yA - M.h * 0.15) * L, M.w * 0.05 * L, M.h * 0.3 * L);
      // Parede onde a mola apoia
      ctx.fillRect((M.x + M.w * 0.01) * L, (yA - M.h * 0.1) * L, M.w * 0.025 * L, M.h * 0.2 * L);
      return;
    }
  }
}

function tracarInvoluta(ctx: Ctx2D, p: Float32Array, ox: number, oy: number, escala: number, sinal: number): void {
  ctx.beginPath();
  ctx.moveTo(ox + sinal * p[0] * escala, oy + sinal * p[1] * escala);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(ox + sinal * p[i] * escala, oy + sinal * p[i + 1] * escala);
}

function desenharAcionamentoFixo(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L, t } = r;
  const a = p.acionamento;
  if (!a) return;
  // Trilho comum de motor e compressor
  ctx.fillStyle = t.compressor.borda;
  ctx.fillRect((a.motor.x - 0.004) * L, (p.caixa.y + p.caixa.h + 0.003) * L, (p.caixa.x - a.motor.x + 0.004) * L, 0.004 * L);
  // Motor elétrico com aletas de refrigeração e caixa de ligação
  const m = a.motor;
  caminhoRet(ctx, L, m, 0.012);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda);
  ctx.beginPath();
  for (let k = 1; k < 6; k++) {
    const y = (m.y + (m.h * k) / 6) * L;
    ctx.moveTo((m.x + 0.008) * L, y);
    ctx.lineTo((m.x + m.w - 0.008) * L, y);
  }
  contorno(ctx, L, t.compressor.borda, 0.0014);
  caminhoRet(ctx, L, ret(m.x + m.w * 0.36, m.y - 0.011, m.w * 0.28, 0.012), 0.002);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.0025);
  ctx.font = fonte(L, 0.72, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = t.compressor.texto;
  ctx.fillText('M', (m.x + m.w / 2) * L, (m.y + m.h / 2 + 0.001) * L);
  // Ponta de eixo do motor até a polia
  ctx.beginPath();
  ctx.moveTo((m.x + m.w) * L, a.poliaMotor.c.y * L);
  ctx.lineTo(a.poliaMotor.c.x * L, a.poliaMotor.c.y * L);
  contorno(ctx, L, t.compressor.eixo, 0.004);
  // Eixo do compressor do selo ao volante e o selo mecânico (hachurado)
  ctx.beginPath();
  ctx.moveTo(a.eixo[0] * L, a.eixo[2] * L);
  ctx.lineTo(a.eixo[1] * L, a.eixo[2] * L);
  contorno(ctx, L, t.compressor.eixo, 0.005);
  const s = a.selo;
  caminhoRet(ctx, L, s, 0.002);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.0025);
  ctx.save();
  caminhoRet(ctx, L, s, 0.002);
  ctx.clip();
  ctx.beginPath();
  for (let k = -2; k < 6; k++) {
    const x = s.x + k * 0.004;
    ctx.moveTo(x * L, (s.y + s.h) * L);
    ctx.lineTo((x + 0.012) * L, s.y * L);
  }
  contorno(ctx, L, t.compressor.borda, 0.0012);
  ctx.restore();
}

function desenharRotulosCompressor(ctx: Ctx2D, r: RecursosCompressor): void {
  const { plano: p, L, t } = r;
  ctx.textBaseline = 'middle';
  for (const rot of p.rotulos) {
    ctx.font = fonte(L, rot.escala, rot.peso);
    ctx.textAlign = rot.alinhamento;
    textoComHalo(ctx, rot.texto, rot.pos.x * L, rot.pos.y * L, rot.suave ? t.textoSuave : t.texto, t.fundo, L);
  }
}

/** Tudo o que não se mexe: carcaça, cárter, motor (estator), partes fixas do mecanismo, acionamento e rótulos. */
export function desenharCompressorFixo(ctx: Ctx2D, r: RecursosCompressor): void {
  const p = r.plano;
  desenharAcionamentoFixo(ctx, r);
  desenharCarcaca(ctx, r);
  desenharCarter(ctx, r);
  if (p.construcao !== 'aberto' || p.principio !== 'linear') desenharTuboDescargaInterno(ctx, r);
  desenharMotorInternoFixo(ctx, r);
  desenharMecanismoFixo(ctx, r);
  if (p.retornoLiquido) {
    // Sucção gelada chegando na base da carcaça
    const B = p.caixa;
    desenharGeadaCarcaca(ctx, r.L, ret(B.x + B.w * 0.3, B.y + B.h * 0.9, B.w * 0.4, B.h * 0.12), r.t, 7127);
  }
  desenharRotulosCompressor(ctx, r);
}

// ── Desenho a cada quadro (sem alocar) ──────────────────────────────────────

/** Cilindro do alternativo no desenho: razão de pressões, espaço morto (fração do volume deslocado) e expoente. */
export const RAZAO_PRESSOES_VISUAL = 3.5;
export const ESPACO_MORTO = 0.07;
export const EXPOENTE_POLITROPICO = 1.12;
/** Manivela e biela em fração da altura do mecanismo (as mesmas do desenho). */
const MANIVELA = 0.12, BIELA = 0.4;

export interface EstadoCilindro {
  /** Posição do pistão: 1 no ponto morto superior, 0 no inferior. */
  readonly curso: number;
  /** Volume do gás (espaço morto + deslocado), em frações do volume deslocado. */
  readonly volume: number;
  /** Pressão no cilindro em escala log: 0 = sucção, 1 = descarga. */
  readonly pressao: number;
  /** Abertura das palhetas de sucção e de descarga (0 fechada, 1 toda aberta). */
  readonly succao: number;
  readonly descarga: number;
}

const restringir = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function cursoPistao(th: number): number {
  const h = alturaPinoPistao(th, MANIVELA, BIELA);
  return (h - (BIELA - MANIVELA)) / (2 * MANIVELA);
}

/**
 * Ciclo do compressor alternativo no ângulo θ do virabrequim (θ = 0 no ponto morto superior). Função pura.
 *
 * Descida (0 a π): o gás do espaço morto reexpande (pressão cai) e só quando chega à de sucção a palheta de
 * sucção abre; ela fecha no ponto morto inferior. Subida (π a 2π): compressão com as duas fechadas até a
 * pressão chegar à de descarga, aí abre a palheta de descarga, que fecha no ponto morto superior.
 * A abertura de cada palheta acompanha a vazão (velocidade do pistão), então nada salta.
 */
export function cicloAlternativo(theta: number): EstadoCilindro {
  const th = ((Number.isFinite(theta) ? theta : 0) % PI2 + PI2) % PI2;
  const curso = cursoPistao(th);
  const volume = ESPACO_MORTO + 1 - curso;
  const r = RAZAO_PRESSOES_VISUAL, n = EXPOENTE_POLITROPICO;
  const velocidade = Math.abs(cursoPistao(th + 1e-3) - cursoPistao(th - 1e-3)) / 2e-3;
  const vazao = restringir(velocidade / 0.42);
  let p: number, succao = 0, descarga = 0;
  if (th < PI) {
    const reexpansao = r * Math.pow(ESPACO_MORTO / volume, n);
    p = Math.max(1, reexpansao);
    succao = restringir((1 - reexpansao) / 0.3) * vazao;
  } else {
    const compressao = Math.pow((1 + ESPACO_MORTO) / volume, n);
    p = Math.min(r, compressao);
    descarga = restringir((compressao / r - 1) / 0.2) * vazao;
  }
  return { curso, volume, pressao: Math.log(p) / Math.log(r), succao, descarga };
}

/** Posições fixas (frações da altura) das marcas de gás no cilindro: chegam mais perto quando comprime. */
const MARCAS_GAS = [0.06, 0.15, 0.24, 0.33, 0.42, 0.51, 0.6, 0.69, 0.78, 0.87, 0.95, 0.28];

function desenharAlternativo(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cx = M.x + M.w / 2;
  const cy = p.centroAcionamento.y;
  const manivela = M.h * MANIVELA, biela = M.h * BIELA;
  const pino = cy - alturaPinoPistao(th, manivela, biela);
  const topo = pino - M.h * 0.1;
  const ciclo = cicloAlternativo(th);
  // Gás no cilindro: cor da sucção que esquenta com a pressão (contínua, sem troca brusca no ponto morto)
  const yPlaca = M.y + M.h * 0.14;
  const xc = cx - M.w * 0.18, wc = M.w * 0.36, alturaGas = topo - yPlaca;
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = r.corBaixa;
  ctx.fillRect(xc * L, yPlaca * L, wc * L, alturaGas * L);
  ctx.globalAlpha = 0.85 * ciclo.pressao;
  ctx.fillStyle = r.corCompressao;
  ctx.fillRect(xc * L, yPlaca * L, wc * L, alturaGas * L);
  ctx.globalAlpha = 1;
  // Marcas do gás presas ao volume: juntam na compressão e se espalham na sucção
  if (alturaGas > M.h * 0.02) {
    ctx.beginPath();
    for (let i = 0; i < MARCAS_GAS.length; i++) {
      const x = (cx + ((i % 4) - 1.5) * 0.076 * M.w + 0.012 * M.w * Math.sin(th + i)) * L;
      const y = (yPlaca + alturaGas * MARCAS_GAS[i]) * L, raio = M.w * 0.013 * L;
      ctx.moveTo(x + raio, y);
      ctx.arc(x, y, raio, 0, PI2);
    }
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = t.bolha;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Gás passando pelas câmaras da placa: desce na sucção, sobe na descarga, só com a palheta aberta
  const yCam = M.y, hCam = M.h * 0.08;
  for (let lado = 0; lado < 2; lado++) {
    const abre = lado === 0 ? ciclo.succao : ciclo.descarga;
    if (abre < 0.02) continue;
    const x0 = lado === 0 ? cx - M.w * 0.19 : cx + M.w * 0.02;
    ctx.beginPath();
    for (let j = 0; j < 3; j++) {
      const f = ((th / PI2) * 5 + j / 3) % 1;
      const y = lado === 0 ? yCam + hCam * f : yCam + hCam * (1 - f);
      const x = (x0 + M.w * (0.03 + 0.055 * j)) * L, raio = M.w * 0.011 * L;
      ctx.moveTo(x + raio, y * L);
      ctx.arc(x, y * L, raio, 0, PI2);
    }
    ctx.globalAlpha = abre;
    ctx.fillStyle = lado === 0 ? t.bolha : r.corAlta;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Palhetas da placa de válvulas: abrem na medida da vazão (sucção para dentro, descarga para fora)
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo((cx - M.w * 0.16) * L, yPlaca * L);
  ctx.lineTo((cx - M.w * 0.04) * L, (yPlaca + M.h * 0.075 * ciclo.succao) * L);
  ctx.moveTo((cx + M.w * 0.16) * L, (yPlaca - M.h * 0.06) * L);
  ctx.lineTo((cx + M.w * 0.04) * L, (yPlaca - M.h * 0.06 - M.h * 0.07 * ciclo.descarga) * L);
  contorno(ctx, L, t.compressor.eixo, 0.003);
  // Pistão com anéis
  caminhoRetArredondado(ctx, xc * L, topo * L, wc * L, (pino - topo + M.h * 0.06) * L, 0.002 * L);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.003);
  ctx.beginPath();
  for (const f of [0.03, 0.06]) {
    ctx.moveTo(xc * L, (topo + M.h * f) * L);
    ctx.lineTo((xc + wc) * L, (topo + M.h * f) * L);
  }
  contorno(ctx, L, t.compressor.borda, 0.0015);
  // Manivela com contrapeso
  const mx = cx + manivela * Math.sin(th), my = cy - manivela * Math.cos(th);
  ctx.beginPath();
  ctx.moveTo(cx * L, cy * L);
  ctx.arc(cx * L, cy * L, manivela * 1.45 * L, th + PI / 2 + 0.6, th + PI / 2 + PI - 0.6);
  ctx.closePath();
  ctx.fillStyle = t.compressor.borda;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx * L, cy * L);
  ctx.lineTo(mx * L, my * L);
  contorno(ctx, L, t.compressor.eixo, 0.006);
  // Biela: haste afinando do olhal grande (moente) ao olhal pequeno (pino do pistão)
  const dx = cx - mx, dy = pino - my, d = Math.hypot(dx, dy) || 1, ux = -dy / d, uy = dx / d;
  const larguraGrande = M.w * 0.05, larguraPequena = M.w * 0.03;
  ctx.beginPath();
  ctx.moveTo((mx + ux * larguraGrande) * L, (my + uy * larguraGrande) * L);
  ctx.lineTo((cx + ux * larguraPequena) * L, (pino + uy * larguraPequena) * L);
  ctx.lineTo((cx - ux * larguraPequena) * L, (pino - uy * larguraPequena) * L);
  ctx.lineTo((mx - ux * larguraGrande) * L, (my - uy * larguraGrande) * L);
  ctx.closePath();
  ctx.fillStyle = t.compressor.eixo;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo((mx + M.w * 0.065) * L, my * L);
  ctx.arc(mx * L, my * L, M.w * 0.065 * L, 0, PI2);
  ctx.moveTo((cx + M.w * 0.04) * L, pino * L);
  ctx.arc(cx * L, pino * L, M.w * 0.04 * L, 0, PI2);
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.0015);
  ctx.beginPath();
  ctx.moveTo((mx + M.w * 0.025) * L, my * L);
  ctx.arc(mx * L, my * L, M.w * 0.025 * L, 0, PI2);
  ctx.moveTo((cx + M.w * 0.016) * L, pino * L);
  ctx.arc(cx * L, pino * L, M.w * 0.016 * L, 0, PI2);
  ctx.fillStyle = t.compressor.borda;
  ctx.fill();
  circulo(ctx, L, cx, cy, M.h * 0.04);
  ctx.fillStyle = t.compressor.eixo;
  ctx.fill();
}

function desenharRotativo(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cx = M.x + M.w / 2, cy = M.y + M.h / 2;
  const R = raioMec(M, 0.4), e = R * 0.2, rr = R - e;
  // Bolsa em compressão: do ponto de contato do rolo (girando) até a palheta, à esquerda
  const aContato = PI + th;
  ctx.beginPath();
  ctx.moveTo(cx * L, cy * L);
  ctx.arc(cx * L, cy * L, R * L, aContato, 3 * PI);
  ctx.closePath();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = r.corCompressao;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Rolo excêntrico
  const rx = cx + e * Math.cos(aContato), ry = cy + e * Math.sin(aContato);
  circulo(ctx, L, rx, ry, rr);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.003);
  ctx.beginPath();
  ctx.moveTo(cx * L, cy * L);
  ctx.lineTo(rx * L, ry * L);
  contorno(ctx, L, t.compressor.borda, 0.004);
  circulo(ctx, L, cx, cy, R * 0.16);
  ctx.fillStyle = t.compressor.eixo;
  ctx.fill();
  // Palheta fixa: encosta no rolo e desliza na ranhura, empurrada pela mola
  const dy = cy - ry;
  const ponta = rx - Math.sqrt(Math.max(0, rr * rr - dy * dy));
  const fim = ponta - R * 0.6;
  ctx.fillStyle = t.compressor.eixo;
  ctx.fillRect(fim * L, (cy - R * 0.07) * L, (ponta - fim) * L, R * 0.14 * L);
  ctx.beginPath();
  const xMola = cx - R * 1.75;
  ctx.moveTo(xMola * L, cy * L);
  for (let k = 1; k <= 6; k++) {
    const x = xMola + ((fim - xMola) * k) / 6;
    ctx.lineTo(x * L, (cy + (k % 2 === 0 ? -1 : 1) * R * 0.07 * (k < 6 ? 1 : 0)) * L);
  }
  contorno(ctx, L, t.compressor.borda, 0.0018);
}

function desenharPalhetas(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cx = M.x + M.w / 2, cy = M.y + M.h / 2;
  const R = raioMec(M, 0.44), e = R * 0.18, rr = R - e;
  const rcy = cy + e; // rotor encostado no estator embaixo
  circulo(ctx, L, cx, rcy, rr);
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  contorno(ctx, L, t.compressor.borda, 0.003);
  ctx.lineCap = 'butt';
  for (let k = 0; k < 4; k++) {
    const a = th + (k * PI) / 2;
    const dx = Math.cos(a), dy = Math.sin(a);
    const s = alcancePalheta(dx, dy, 0, e, R);
    ctx.beginPath();
    ctx.moveTo((cx + dx * rr * 0.3) * L, (rcy + dy * rr * 0.3) * L);
    ctx.lineTo((cx + dx * s) * L, (rcy + dy * s) * L);
    contorno(ctx, L, t.compressor.eixo, Math.max(0.0025, R * 0.11));
  }
  circulo(ctx, L, cx, rcy, R * 0.16);
  ctx.fillStyle = t.compressor.borda;
  ctx.fill();
}

function desenharScroll(ctx: Ctx2D, r: RecursosCompressor, th: number, tempo: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cx = M.x + M.w / 2, cy = M.y + M.h / 2;
  const R = raioMec(M, 0.46), a = R * BASE_INVOLUTA;
  const orbita = 0.55 * PI * a;
  // Espiral orbitante: a fixa girada de meia volta, deslocada pela órbita (sem girar em torno de si)
  const ox = (cx + orbita * Math.cos(th)) * L, oy = (cy + orbita * Math.sin(th)) * L;
  tracarInvoluta(ctx, r.involuta, ox, oy, R * L, -1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  contorno(ctx, L, t.compressor.eixo, a * 1.25);
  // Bolsas de gás andando da borda para o centro, cada vez menores e mais quentes
  const n = r.involuta.length / 2;
  for (let k = 0; k < 3; k++) {
    const f = (tempo * 0.18 + k / 3) % 1;
    const i = Math.min(n - 1, Math.max(0, Math.round((1 - f) * (n - 1)))) * 2;
    const px = cx + r.involuta[i] * R * 0.93, py = cy + r.involuta[i + 1] * R * 0.93;
    circulo(ctx, L, px, py, a * (0.55 + 0.45 * (1 - f)));
    ctx.fillStyle = f > 0.6 ? r.corCompressao : r.corBaixa;
    ctx.fill();
  }
}

function desenharParafuso(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo;
  const passo = M.w * 0.17;
  const desloc = ((th / PI2) % 1) * passo;
  for (let rot = 0; rot < 2; rot++) {
    const y0 = M.y + M.h * (rot === 0 ? 0.17 : 0.52), h = M.h * 0.31;
    const x0 = M.x + M.w * 0.04, w = M.w * 0.92;
    caminhoRetArredondado(ctx, x0 * L, y0 * L, w * L, h * L, h * 0.5 * L);
    ctx.fillStyle = t.compressor.corpo;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda, 0.0025);
    // Lóbulos helicoidais (macho e fêmea com hélices opostas) andando para a descarga
    ctx.save();
    caminhoRetArredondado(ctx, x0 * L, y0 * L, w * L, h * L, h * 0.5 * L);
    ctx.clip();
    ctx.beginPath();
    const inclinacao = (rot === 0 ? 1 : -1) * h * 0.7;
    for (let k = -2; k < 8; k++) {
      const x = x0 + k * passo + desloc;
      ctx.moveTo(x * L, y0 * L);
      ctx.lineTo((x - inclinacao) * L, (y0 + h) * L);
    }
    contorno(ctx, L, t.compressor.eixo, 0.003);
    ctx.restore();
  }
}

function desenharCentrifugo(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cx = M.x + M.w / 2, cy = M.y + M.h / 2;
  const R = raioMec(M, 0.47), ri = R * 0.6;
  circulo(ctx, L, cx, cy, ri);
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = t.compressor.corpo;
  ctx.fill();
  ctx.globalAlpha = 1;
  contorno(ctx, L, t.compressor.borda, 0.0025);
  // Pás curvadas para trás girando rápido
  ctx.beginPath();
  for (let k = 0; k < 7; k++) {
    const a = th + (k * PI2) / 7;
    ctx.moveTo((cx + Math.cos(a) * ri * 0.32) * L, (cy + Math.sin(a) * ri * 0.32) * L);
    ctx.quadraticCurveTo(
      (cx + Math.cos(a + 0.25) * ri * 0.72) * L, (cy + Math.sin(a + 0.25) * ri * 0.72) * L,
      (cx + Math.cos(a + 0.7) * ri * 0.96) * L, (cy + Math.sin(a + 0.7) * ri * 0.96) * L,
    );
  }
  ctx.lineCap = 'round';
  contorno(ctx, L, t.compressor.eixo, 0.003);
  circulo(ctx, L, cx, cy, ri * 0.22);
  ctx.fillStyle = t.compressor.eixo;
  ctx.fill();
}

function desenharLinear(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const M = p.mecanismo, cy = M.y + M.h / 2;
  const curso = M.w * 0.1;
  const d = curso * Math.sin(th);
  const xPistao = M.x + M.w * 0.72 + d; // face do pistão
  const fracao = (1 + Math.sin(th)) / 2; // 1 = pistão mais perto do cabeçote
  // Gás entre o pistão e o cabeçote
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = fracao > 0.7 ? r.corCompressao : r.corBaixa;
  ctx.fillRect(xPistao * L, (cy - M.h * 0.12) * L, (M.x + M.w * 0.94 - xPistao) * L, M.h * 0.24 * L);
  ctx.globalAlpha = 1;
  // Pistão, haste e ímã (andam juntos, sem biela)
  ctx.fillStyle = t.compressor.corpo;
  ctx.fillRect((xPistao - M.w * 0.08) * L, (cy - M.h * 0.12) * L, M.w * 0.08 * L, M.h * 0.24 * L);
  ctx.beginPath();
  ctx.moveTo((xPistao - M.w * 0.08) * L, cy * L);
  ctx.lineTo((M.x + M.w * 0.42 + d) * L, cy * L);
  contorno(ctx, L, t.compressor.eixo, 0.004);
  const xIma = M.x + M.w * 0.22 + d;
  ctx.fillStyle = t.sinalEletrico;
  ctx.fillRect(xIma * L, (cy - M.h * 0.1) * L, M.w * 0.1 * L, M.h * 0.2 * L);
  ctx.fillStyle = t.compressor.borda;
  ctx.fillRect((xIma + M.w * 0.1) * L, (cy - M.h * 0.1) * L, M.w * 0.1 * L, M.h * 0.2 * L);
  // Mola ressonante entre a parede e o ímã
  ctx.beginPath();
  const x0 = M.x + M.w * 0.035;
  ctx.moveTo(x0 * L, cy * L);
  for (let k = 1; k <= 8; k++) {
    const x = x0 + ((xIma - x0) * k) / 8;
    ctx.lineTo(x * L, (cy + (k < 8 ? (k % 2 === 0 ? -1 : 1) * M.h * 0.07 : 0)) * L);
  }
  contorno(ctx, L, t.compressor.borda, 0.0018);
}

function desenharRotorMotor(ctx: Ctx2D, r: RecursosCompressor, th: number): void {
  const { plano: p, L, t } = r;
  const m = p.motorInterno;
  if (!m) return;
  // Barras do rotor em gaiola passando pela frente (dá a ideia do giro)
  const cx = m.x + m.w / 2, raio = m.w * 0.17, y0 = m.y + m.h * 0.1, h = m.h * 0.8;
  for (let k = 0; k < 6; k++) {
    const a = th + (k * PI) / 3; // mesmo eixo do virabrequim
    const c = Math.cos(a);
    if (c <= 0.05) continue;
    ctx.fillStyle = t.compressor.cobre;
    ctx.fillRect((cx + raio * Math.sin(a) - 0.0012 * c) * L, y0 * L, Math.max(1, 0.0024 * c * L), h * L);
  }
}

function desenharPoliasECorreia(ctx: Ctx2D, r: RecursosCompressor, th: number, tempo: number): void {
  const { plano: p, L, t } = r;
  const a = p.acionamento;
  if (!a) return;
  const c = a.correia, vm = a.volante, pm = a.poliaMotor;
  // Correia: corpo e marcas que andam na velocidade da periferia das polias
  ctx.beginPath();
  ctx.moveTo(c.cimaMotor.x * L, c.cimaMotor.y * L);
  ctx.lineTo(c.cimaCompressor.x * L, c.cimaCompressor.y * L);
  ctx.arc(vm.c.x * L, vm.c.y * L, vm.r * L, -c.phi, c.phi);
  ctx.lineTo(c.baixoMotor.x * L, c.baixoMotor.y * L);
  ctx.arc(pm.c.x * L, pm.c.y * L, pm.r * L, c.phi, PI2 - c.phi);
  ctx.closePath();
  ctx.lineJoin = 'round';
  contorno(ctx, L, t.compressor.correia, 0.0055);
  ctx.setLineDash(r.tracoCorreia);
  ctx.lineDashOffset = -tempo * p.frequencia * PI2 * vm.r * L;
  contorno(ctx, L, t.compressor.correiaMarca, 0.0018);
  ctx.setLineDash(SEM_TRACO);
  ctx.lineDashOffset = 0;
  // Polias girando (a do motor, menor, gira mais rápido)
  for (let k = 0; k < 2; k++) {
    const q = k === 0 ? vm : pm;
    const ang = k === 0 ? th : th * (vm.r / pm.r);
    circulo(ctx, L, q.c.x, q.c.y, q.r * 0.84);
    ctx.fillStyle = t.compressor.corpo;
    ctx.fill();
    contorno(ctx, L, t.compressor.borda, 0.0025);
    ctx.beginPath();
    for (let j = 0; j < 4; j++) {
      const b = ang + (j * PI) / 2;
      ctx.moveTo(q.c.x * L, q.c.y * L);
      ctx.lineTo((q.c.x + Math.cos(b) * q.r * 0.78) * L, (q.c.y + Math.sin(b) * q.r * 0.78) * L);
    }
    contorno(ctx, L, t.compressor.eixo, 0.0022);
    circulo(ctx, L, q.c.x, q.c.y, q.r * 0.2);
    ctx.fillStyle = t.compressor.eixo;
    ctx.fill();
  }
}

const SEM_TRACO: number[] = [];

function desenharEspuma(ctx: Ctx2D, r: RecursosCompressor, tempo: number): void {
  const { plano: p, L, t } = r;
  const c = p.carter;
  const yNivel = c.y + c.h * (1 - p.nivelOleo);
  ctx.strokeStyle = t.bolha;
  ctx.lineWidth = Math.max(1, 0.0012 * L);
  // Bolhas subindo no óleo diluído
  for (let k = 0; k < 9; k++) {
    const f = (tempo * (0.7 + 0.08 * k) + k * 0.37) % 1;
    const x = c.x + c.w * (0.08 + 0.84 * ((k * 0.618) % 1));
    const y = c.y + c.h - f * (c.y + c.h - yNivel);
    circulo(ctx, L, x, y, 0.0011 + 0.0007 * (k % 3));
    ctx.stroke();
  }
  // Camada de espuma na superfície
  ctx.fillStyle = t.bolha;
  ctx.globalAlpha = 0.85;
  for (let k = 0; k < 9; k++) {
    const x = c.x + c.w * (0.06 + (0.88 * k) / 8);
    circulo(ctx, L, x, yNivel, 0.0016 + 0.0008 * Math.abs(Math.sin(tempo * 5 + k)));
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function desenharGotas(ctx: Ctx2D, r: RecursosCompressor, tempo: number): void {
  const { plano: p, L } = r;
  const M = p.mecanismo;
  ctx.fillStyle = r.corLiquido;
  for (let k = 0; k < 7; k++) {
    const f = (tempo * (0.5 + 0.07 * k) + k * 0.29) % 1;
    const x = M.x + M.w * (0.14 + 0.72 * ((k * 0.618 + 0.11) % 1));
    const y = M.y + M.h * (0.1 + 0.8 * f);
    const rr = 0.0018 + 0.0008 * (k % 3);
    // Gota: círculo com ponta para cima
    ctx.beginPath();
    ctx.moveTo(x * L, (y - rr * 2.1) * L);
    ctx.quadraticCurveTo((x + rr * 1.1) * L, (y - rr * 0.4) * L, (x + rr) * L, y * L);
    ctx.arc(x * L, y * L, rr * L, 0, PI);
    ctx.quadraticCurveTo((x - rr * 1.1) * L, (y - rr * 0.4) * L, x * L, (y - rr * 2.1) * L);
    ctx.fill();
  }
}

function selo(ctx: Ctx2D, r: RecursosCompressor, texto: string, cy: number, cor: string, corTexto: string, alfa: number): void {
  const { plano: p, L, t } = r;
  const B = p.caixa;
  const w = B.w * 0.84, h = 0.022;
  ctx.globalAlpha = alfa;
  caminhoRetArredondado(ctx, (B.x + (B.w - w) / 2) * L, (cy - h / 2) * L, w * L, h * L, (h / 2) * L);
  ctx.fillStyle = cor;
  ctx.fill();
  if (t.alerta.borda) contorno(ctx, L, t.alerta.borda, 0.0025);
  ctx.font = r.fonteSelo;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = corTexto;
  ctx.fillText(texto, (B.x + B.w / 2) * L, (cy + 0.001) * L);
  ctx.globalAlpha = 1;
}

function desenharOndasCalor(ctx: Ctx2D, r: RecursosCompressor, tempo: number): void {
  const { plano: p, L } = r;
  const B = p.caixa;
  ctx.strokeStyle = r.corSeloQuente;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, 0.0028 * L);
  for (let k = 0; k < 3; k++) {
    const x0 = B.x + B.w * (0.18 + 0.12 * k);
    const f = (tempo * 0.9 + k * 0.33) % 1;
    ctx.globalAlpha = 0.9 * (1 - f);
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const y = B.y - 0.004 - (0.012 + 0.03 * f) * (i / 8) - 0.008 * f;
      const x = x0 + 0.0035 * Math.sin(i * 1.4 + tempo * 6 + k);
      if (i === 0) ctx.moveTo(x * L, y * L); else ctx.lineTo(x * L, y * L);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/**
 * O que se mexe no compressor, no instante tempoS: mecanismo, rotor do motor, polias e correia, espuma
 * e gotas (retorno de líquido) e o calor da descarga (condensador sujo). Não aloca memória.
 */
export function desenharCompressorMovel(ctx: Ctx2D, r: RecursosCompressor, tempoS: number): void {
  const p = r.plano, L = r.L;
  const th = (tempoS * p.frequencia * PI2) % PI2;
  ctx.save();
  desenharPoliasECorreia(ctx, r, th, tempoS);
  desenharRotorMotor(ctx, r, th);
  // No retorno de líquido o mecanismo "bate" (golpe de líquido)
  if (p.retornoLiquido) ctx.translate(Math.sin(tempoS * 57) * 0.0011 * L * (Math.sin(tempoS * 3) > 0 ? 1 : 0.25), 0);
  switch (p.principio) {
    case 'alternativo': desenharAlternativo(ctx, r, th); break;
    case 'rotativo': desenharRotativo(ctx, r, th); break;
    case 'palhetas': desenharPalhetas(ctx, r, th); break;
    case 'scroll': desenharScroll(ctx, r, th, tempoS); break;
    case 'parafuso': desenharParafuso(ctx, r, th); break;
    case 'centrifugo': desenharCentrifugo(ctx, r, th); break;
    case 'linear': desenharLinear(ctx, r, th); break;
  }
  ctx.restore();
  if (p.retornoLiquido) {
    desenharGotas(ctx, r, tempoS);
    desenharEspuma(ctx, r, tempoS);
    const pisca = 0.55 + 0.45 * Math.abs(Math.sin(tempoS * PI * 1.6));
    selo(ctx, r, 'LÍQUIDO!', p.caixa.y + p.caixa.h * 0.5, r.corSeloLiquido, r.corTextoSeloLiquido, pisca);
  }
  if (p.descargaQuente) {
    desenharOndasCalor(ctx, r, tempoS);
    const pisca = 0.6 + 0.4 * Math.abs(Math.sin(tempoS * PI * 1.1));
    selo(ctx, r, 'QUENTE', p.caixa.y + 0.016, r.corSeloQuente, r.corTextoSeloQuente, pisca);
  }
}

export const CompressorRenderer = Object.freeze({
  plano: planoCompressor,
  preparar: prepararCompressor,
  desenharFixo: desenharCompressorFixo,
  desenharMovel: desenharCompressorMovel,
});
