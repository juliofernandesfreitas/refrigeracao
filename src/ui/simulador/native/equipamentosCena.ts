/**
 * Equipamentos da cena em Vulkan com desenho próprio: condensador (unidade condensadora), evaporador
 * (forçador de teto) e compressor alternativo semi-hermético em corte, com o mecanismo animado.
 * O estado (ventilador parado, aletas sujas, óleo, descarga quente) vem dos planos do Canvas 2D.
 */
import { ret, retCentro, type Ponto, type Retangulo } from '../canvas/desenho';
import { mecanismoAlternativo, type Movimento } from '../../../mecanismos';
import type { PlanoSerpentina } from '../canvas/SerpentineRenderer';
import type { PlanoCompressor } from '../canvas/CompressorRenderer';
import { COR, misturar, type PaletaFluido, type SimulatorColorTokens } from '../canvas/SimulatorColorTokens';
import { MARCA, corRgba, type Cor, type Pintor } from './pintorCena';

const PI = Math.PI, PI2 = Math.PI * 2;

interface Metais {
  readonly gabinete: string; readonly interior: string; readonly aletaCondensador: string; readonly aletaEvaporador: string;
  readonly veneziana: string; readonly pe: string; readonly moldura: string; readonly parafuso: string;
  readonly grade: string; readonly pa: string; readonly cubo: string; readonly miolo: string; readonly sombraHelice: string;
  readonly carcacaEvaporador: string; readonly molduraEvaporador: string; readonly arFrio: string;
  readonly carcaca: string; readonly oco: string; readonly aco: string; readonly acoEscuro: string;
  readonly pistao: string; readonly biela: string; readonly brilho: string; readonly furo: string;
  readonly cabecote: string; readonly valvula: string;
}

const METAIS: Readonly<Record<'escuro' | 'clean', Metais>> = Object.freeze({
  escuro: Object.freeze({
    gabinete: '#2a3547', interior: '#0b111b', aletaCondensador: 'rgba(184, 120, 69, 0.55)',
    aletaEvaporador: 'rgba(143, 166, 196, 0.45)', veneziana: '#6f8099', pe: '#56657c', moldura: '#9fb0c8',
    parafuso: '#dbe5f2', grade: '#aebdd2', pa: '#8fa3bd', cubo: '#c9d5e5', miolo: '#3d4b60',
    sombraHelice: 'rgba(5, 8, 13, 0.30)', carcacaEvaporador: 'rgba(207, 220, 236, 0.16)', molduraEvaporador: '#dbe7f5',
    arFrio: '#8fe3ff', carcaca: '#3a475d', oco: '#0a1019', aco: '#aab8cc', acoEscuro: '#6d7c95', pistao: '#c3cfdf',
    biela: '#d5dfed', brilho: '#eef4fc', furo: '#3d4b60', cabecote: '#4a5970', valvula: '#ffe27a',
  }),
  clean: Object.freeze({
    gabinete: '#cbd5e1', interior: '#f1f5f9', aletaCondensador: 'rgba(154, 92, 44, 0.45)',
    aletaEvaporador: 'rgba(71, 85, 105, 0.34)', veneziana: '#64748b', pe: '#475569', moldura: '#475569',
    parafuso: '#1e293b', grade: '#475569', pa: '#64748b', cubo: '#334155', miolo: '#cbd5e1',
    sombraHelice: 'rgba(148, 163, 184, 0.22)', carcacaEvaporador: 'rgba(203, 213, 225, 0.45)', molduraEvaporador: '#475569',
    arFrio: '#0284c7', carcaca: '#cbd5e1', oco: '#f8fafc', aco: '#64748b', acoEscuro: '#94a3b8', pistao: '#64748b',
    biela: '#475569', brilho: '#f8fafc', furo: '#1e293b', cabecote: '#94a3b8', valvula: '#a16207',
  }),
});

const comAlfa = (cor: string, alfa: number): string => {
  const [r, g, b, a] = corRgba(cor);
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${Math.round(a * alfa * 1000) / 1000})`;
};

/** Hélice de pás curvas com cubo; parada quando `velocidade` é 0. */
function helice(p: Pintor, m: Metais, cx: number, cy: number, r: number, pas: number, sentido: number,
  velocidade: number, alfa: number) {
  p.circulo({ x: cx, y: cy }, r * 1.04, m.sombraHelice);
  const gira = velocidade ? { marcas: MARCA.GIRA, f: [cx, cy] as const, tau: [velocidade * sentido, 0] as const } : {};
  for (let b = 0; b < pas; b++) {
    const a0 = (PI2 * b) / pas;
    let ax = cx + r * 0.16 * Math.cos(a0), ay = cy + r * 0.16 * Math.sin(a0);
    for (let i = 1; i <= 7; i++) {
      const u = i / 7, raio = r * (0.16 + 0.76 * u), a = a0 + sentido * 0.95 * u * u;
      const x = cx + raio * Math.cos(a), y = cy + raio * Math.sin(a);
      p.linha(ax, ay, x, y, r * (0.12 + 0.26 * Math.sin(PI * Math.min(0.92, u))), comAlfa(m.pa, alfa), gira);
      ax = x;
      ay = y;
    }
  }
  p.circulo({ x: cx, y: cy }, r * 0.2, comAlfa(m.cubo, alfa));
  p.circulo({ x: cx, y: cy }, r * 0.07, comAlfa(m.miolo, alfa));
}

/** Grade de proteção do ventilador: anéis e raios finos. */
function grade(p: Pintor, m: Metais, cx: number, cy: number, r: number) {
  for (const k of [0.45, 0.75]) p.circulo({ x: cx, y: cy }, r * k, comAlfa(m.grade, 0.45), 0.0022);
  p.circulo({ x: cx, y: cy }, r * 1.06, comAlfa(m.grade, 0.9), 0.005);
  for (let i = 0; i < 12; i++) {
    const a = (PI2 * i) / 12;
    p.linha(cx + r * 0.2 * Math.cos(a), cy + r * 0.2 * Math.sin(a), cx + r * 1.05 * Math.cos(a), cy + r * 1.05 * Math.sin(a),
      0.0018, comAlfa(m.grade, 0.35));
  }
}

/** Traços de ar que saem do trocador, sem passar de `limite`. */
function sopro(p: Pintor, x0: number, y: number, limite: number, cor: string) {
  const comprimento = 0.028, fim = Math.min(x0 + 0.095, limite) - comprimento;
  if (fim <= x0) return;
  for (let i = 0; i < 3; i++) {
    p.linha(x0, y, x0 + comprimento, y, 0.006, comAlfa(cor, 0.85),
      { marcas: MARCA.PERCURSO, cor2: [0, 1, 0, 0], tau: [PI2, i / 3], f: [fim, y - 0.012] });
  }
}

const VELOCIDADE_VENTILADOR = PI2 * 0.8;

function ventiladorParado(p: Pintor, t: SimulatorColorTokens, cx: number, cy: number, r: number) {
  const d = r * 0.6;
  p.linha(cx - d, cy - d, cx + d, cy + d, 0.012, t.alerta.quente);
  p.linha(cx - d, cy + d, cx + d, cy - d, 0.012, t.alerta.quente);
}

/** Gabinete da unidade condensadora, atrás da serpentina. */
export function desenharGabineteCondensador(p: Pintor, c: Retangulo, s: PlanoSerpentina, t: SimulatorColorTokens) {
  const m = METAIS[t.tema], x1 = c.x + c.w, y1 = c.y + c.h;
  for (const x of [c.x + 0.05, x1 - 0.09]) p.caixa(ret(x, y1 - 0.004, 0.04, 0.016), m.pe, 0.004);
  p.caixa(c, m.gabinete, 0.014);
  p.caixa(ret(c.x + 0.045, c.y + 0.01, c.w - 0.09, c.h - 0.02), m.interior, 0.006);
  for (let x = c.x + 0.055; x <= x1 - 0.053; x += 0.0095) {
    p.linha(x, c.y + 0.016, x, y1 - 0.016, 0.0022, s.sujo ? t.sujeira : m.aletaCondensador);
  }
  for (const x of [c.x + 0.012, x1 - 0.037]) {
    for (let y = c.y + 0.028; y < y1 - 0.02; y += 0.02) p.linha(x, y + 0.006, x + 0.025, y, 0.0045, m.veneziana);
  }
  p.caixa(c, m.moldura, 0.014, 0.004);
  for (const x of [c.x + 0.014, x1 - 0.014]) {
    for (const y of [c.y + 0.012, y1 - 0.012]) p.circulo({ x, y }, 0.0045, m.parafuso);
  }
}

/** Ventilador grande com grade, na frente da serpentina, e o ar quente saindo. */
export function desenharFrenteCondensador(p: Pintor, c: Retangulo, s: PlanoSerpentina, t: SimulatorColorTokens, limiteAr: number) {
  const m = METAIS[t.tema], v = s.ventilador;
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2, r = c.h * 0.43;
  helice(p, m, cx, cy, r, 4, v.sentido, v.girando ? VELOCIDADE_VENTILADOR : 0, 0.55);
  grade(p, m, cx, cy, r);
  if (v.marcaX) ventiladorParado(p, t, cx, cy, r);
  if (!v.girando) return;
  sopro(p, c.x + c.w + 0.005, c.y + c.h * 0.39, limiteAr, t.fluido.vaporAlta);
  sopro(p, c.x + c.w + 0.005, c.y + c.h * 0.67, limiteAr, t.fluido.vaporAlta);
}

/** Forçador de teto: suportes, gabinete, dois ventiladores, bandeja com dreno e ar frio. */
export function desenharEvaporador(p: Pintor, c: Retangulo, s: PlanoSerpentina, t: SimulatorColorTokens, limiteAr: number) {
  const m = METAIS[t.tema], v = s.ventilador;
  const x1 = c.x + c.w, y1 = c.y + c.h, meio = c.x + c.w / 2;
  for (const x of [meio - c.w * 0.38, meio + c.w * 0.38]) {
    p.linha(x, c.y - 0.029, x, c.y, 0.008, m.pe);
    p.linha(x - 0.018, c.y - 0.029, x + 0.018, c.y - 0.029, 0.006, m.pe);
  }
  p.caixa(c, m.carcacaEvaporador, 0.045);
  for (let x = c.x + 0.055; x <= x1 - 0.053; x += 0.0125) {
    p.linha(x, c.y + 0.016, x, y1 - 0.016, 0.0024, s.sujo ? t.sujeira : m.aletaEvaporador);
  }
  for (const cx of [meio - c.w * 0.2, meio + c.w * 0.2]) {
    const cy = c.y + c.h * 0.548, r = c.h * 0.37;
    p.circulo({ x: cx, y: cy }, c.h * 0.436, comAlfa(m.moldura, 0.8), 0.006);
    helice(p, m, cx, cy, r, 5, v.sentido, v.girando ? VELOCIDADE_VENTILADOR : 0, 0.75);
    grade(p, m, cx, cy, r);
    if (v.marcaX) ventiladorParado(p, t, cx, cy, r);
  }
  p.caixa(c, m.molduraEvaporador, 0.045, 0.004);
  p.linha(c.x - 0.004, y1 + 0.004, x1 + 0.004, y1 + 0.012, 0.01, m.moldura);
  p.linha(c.x + 0.01, y1 + 0.006, c.x + 0.01, y1 + 0.022, 0.008, m.moldura);
  p.circulo({ x: c.x + 0.01, y: y1 + 0.028 }, 0.0055, m.arFrio, 0,
    { marcas: MARCA.PERCURSO, cor2: [0.2, 0.9, 0, 0], tau: [PI, 0], f: [c.x + 0.01, y1 + 0.07] });
  if (!v.girando) return;
  sopro(p, x1 + 0.005, c.y + c.h * 0.39, limiteAr, m.arFrio);
  sopro(p, x1 + 0.005, c.y + c.h * 0.73, limiteAr, m.arFrio);
}

// ── Compressor alternativo semi-hermético em corte ──────────────────────────

/** O desenho usa coordenadas próprias: o tubo passa em x = ORIGEM.x e o centro vertical é ORIGEM.y. */
export const ORIGEM_COMPRESSOR = Object.freeze({ x: 1.28, y: 0.505 });
export const CAIXA_CORTE: Retangulo = Object.freeze(ret(1.112, 0.32, 0.322, 0.366));

export const temCorte = (c: PlanoCompressor): boolean => c.principio === 'alternativo' && c.construcao === 'semi_hermetico';

/** Motor, eixo excêntrico, bielas, pistões, válvulas, gás e óleo. */
export function desenharCompressorEmCorte(p: Pintor, plano: PlanoCompressor, t: SimulatorColorTokens, paleta: PaletaFluido) {
  const m = METAIS[t.tema];
  const eixoY = 0.551, manivela = 0.03, biela = 0.1, meia = 0.031, topo = 0.402;
  const w = PI2 * Math.min(2, plano.frequencia);
  const mecanismo = mecanismoAlternativo({ manivela, biela });
  Object.values(mecanismo).forEach((m: Movimento) => p.movimento(m)); // ordem das tabelas na cena: a do mecanismo
  const anima = (m: Movimento, fase: number, pivo?: Ponto) => ({ ...p.movimento(m, pivo), tau: [w, fase] as const });
  const parte = (id: string, desenhar: () => void) => p.identificar(`compressor.${id}`, desenhar);
  const borda = plano.descargaQuente ? t.alerta.quente : t.compressor.borda;
  const liquido = paleta.nucleo[COR.LIQUIDO_SUCCAO];
  const descarga = paleta.nucleo[COR.VAPOR_ALTA];
  // Retorno de líquido: o que entra na sucção é líquido e o óleo do cárter fica diluído.
  const succao = plano.retornoLiquido ? liquido : paleta.nucleo[COR.VAPOR_BAIXA];
  const oleo = plano.retornoLiquido ? misturar(t.oleo, liquido, 0.42) : t.oleo;

  // Pés e carcaça (motor à esquerda, cárter à direita).
  const motor = ret(1.128, 0.415, 0.122, 0.253), carter = ret(1.232, 0.385, 0.2, 0.283);
  parte('carcaca', () => {
    for (const x of [1.15, 1.37]) p.caixa(ret(x, 0.665, 0.045, 0.02), m.pe, 0.004);
    p.caixa(motor, m.carcaca, 0.03);
    p.caixa(carter, m.carcaca, 0.02);
    p.caixa(ret(1.138, 0.425, 0.102, 0.233), m.oco, 0.022);
    p.caixa(ret(1.24, 0.5, 0.182, 0.158), m.oco, 0.02);
    p.caixa(motor, borda, 0.03, 0.004);
    p.caixa(carter, borda, 0.02, 0.004);
  });
  parte('carter', () => {
    const alturaOleo = 0.066 * Math.min(1, plano.nivelOleo);
    p.caixa(ret(1.244, 0.654 - alturaOleo, 0.174, alturaOleo), comAlfa(oleo, 0.85), 0.012);
  });

  // Motor elétrico: estator de cobre e rotor girando.
  parte('motor.estator', () => {
    for (const [a, b] of [[0.437, 0.492], [0.61, 0.648]]) {
      p.caixa(ret(1.15, a, 0.078, b - a), misturar(t.compressor.cobre, '#000000', 0.3), 0.006);
      for (let x = 1.157; x < 1.226; x += 0.0095) p.linha(x, a + 0.006, x, b - 0.006, 0.0055, t.compressor.cobre);
      for (const x of [1.15, 1.228]) p.linha(x, a + 0.012, x, b - 0.012, 0.018, t.compressor.cobre);
    }
  });
  parte('motor.rotor', () => {
    p.caixa(ret(1.152, 0.499, 0.074, 0.104), m.acoEscuro, 0.008);
    for (let i = 0; i < 7; i++) {
      p.linha(1.156, 0.503, 1.222, 0.503, 0.007, m.brilho,
        { marcas: MARCA.PERCURSO, cor2: [0, 1, 0, 0], tau: [w, i / 7], f: [1.156, 0.599] });
    }
  });
  parte('virabrequim', () => {
    p.linha(1.14, eixoY, 1.415, eixoY, 0.018, m.acoEscuro);
    p.linha(1.14, eixoY - 0.003, 1.415, eixoY - 0.003, 0.004, comAlfa(m.brilho, 0.7));
    for (const x of [1.238, 1.406]) p.caixa(ret(x, eixoY - 0.018, 0.016, 0.036), m.aco, 0.003);
  });

  // Dois cilindros em oposição de fase.
  const cilindros = [[1.29, 0], [1.375, 0.5]] as const;
  const pino = eixoY - manivela;
  for (const [x, fase] of cilindros) {
    parte('cilindro', () => {
      p.caixa(ret(x - meia - 0.007, 0.396, 2 * meia + 0.014, 0.112), m.acoEscuro, 0.003);
      p.caixa(ret(x - meia, 0.396, 2 * meia, 0.112), m.oco, 0.001);
      // Gás acima do pistão: a cor vai da sucção à descarga na compressão.
      p.caixa(ret(x - meia + 0.001, 0.397, 2 * meia - 0.002, topo - 0.396), comAlfa(succao, 0.8), 0.001, 0,
        { ...anima(mecanismo.gas, fase), cor2: corRgba(comAlfa(descarga, 0.95)) });
    });
    parte('virabrequim', () => p.circulo({ x, y: pino }, 0.027, m.acoEscuro, 0, anima(mecanismo.manivela, fase)));
    parte('biela', () => p.linha(x, pino, x, pino - biela, 0.015, m.biela, anima(mecanismo.biela, fase)));
    parte('virabrequim', () => {
      p.circulo({ x, y: pino }, 0.0125, m.brilho, 0, anima(mecanismo.manivela, fase));
      p.circulo({ x, y: pino }, 0.006, m.furo, 0, anima(mecanismo.manivela, fase));
    });
    parte('pistao', () => {
      p.caixa(ret(x - meia + 0.002, topo, 2 * meia - 0.004, 0.036), m.pistao, 0.004, 0, anima(mecanismo.pistao, fase));
      for (const d of [0.007, 0.014]) {
        p.linha(x - meia + 0.004, topo + d, x + meia - 0.004, topo + d, 0.0028, m.furo, anima(mecanismo.pistao, fase));
      }
      p.circulo({ x, y: topo + 0.019 }, 0.0085, m.pe, 0, anima(mecanismo.pistao, fase));
      p.circulo({ x, y: topo + 0.019 }, 0.004, m.brilho, 0, anima(mecanismo.pistao, fase));
    });
  }
  parte('carter', () => {
    for (let i = 0; i < 6; i++) {
      p.circulo({ x: 1.255 + i * 0.03, y: 0.62 }, 0.0035, oleo, 0,
        { marcas: MARCA.PERCURSO, cor2: [0, 0.55, 0, 0], tau: [w, (i * 0.37) % 1], f: [1.262 + i * 0.03, 0.57] });
    }
  });

  // Cabeçote: câmaras de sucção e descarga, placa de válvulas, aletas e parafusos.
  const cabecote = ret(1.244, 0.338, 0.178, 0.054);
  parte('placa_valvulas', () => {
    p.caixa(cabecote, m.cabecote, 0.01);
    for (const [x] of cilindros) {
      p.caixa(ret(x - 0.036, 0.347, 0.033, 0.043), misturar(succao, m.oco, 0.45), 0.005);
      p.caixa(ret(x + 0.003, 0.347, 0.033, 0.043), misturar(descarga, m.oco, 0.35), 0.005);
    }
    p.caixa(cabecote, borda, 0.01, 0.004);
    for (let x = 1.256; x < 1.415; x += 0.017) p.linha(x, 0.322, x, 0.338, 0.006, m.acoEscuro);
    p.linha(1.24, 0.395, 1.426, 0.395, 0.006, m.aco);
    for (const x of [1.249, 1.333, 1.417]) p.circulo({ x, y: 0.3405 }, 0.005, m.brilho);
  });
  for (const [x, fase] of cilindros) {
    parte('valvula_succao', () => p.linha(x - meia + 0.003, 0.3995, x - 0.004, 0.3995, 0.005, m.valvula,
      anima(mecanismo.valvulaSuccao, fase, { x: x - meia + 0.003, y: 0.3995 })));
    parte('valvula_descarga', () => p.linha(x + 0.004, 0.3905, x + meia - 0.003, 0.3905, 0.005, m.valvula,
      anima(mecanismo.valvulaDescarga, fase, { x: x + 0.004, y: 0.3905 })));
    // Partículas de gás atravessando as válvulas.
    parte('cilindro', () => {
      for (let i = 0; i < 4; i++) {
        p.circulo({ x: x - 0.024 + (i % 2) * 0.012, y: 0.37 }, 0.0048, succao, 0,
          { marcas: MARCA.PERCURSO, cor2: [0.04 + i * 0.09, 0.32 + i * 0.09, 0, 0], tau: [w, fase], f: [x - 0.018 + (i % 3) * 0.014, 0.45] });
        p.circulo({ x: x + 0.008 + (i % 2) * 0.014, y: 0.4 }, 0.0042, descarga, 0,
          { marcas: MARCA.PERCURSO, cor2: [0.8 + i * 0.03, 0.93 + i * 0.02, 0, 0], tau: [w, fase], f: [x + 0.012 + (i % 3) * 0.008, 0.355] });
      }
    });
  }

  // Dutos: a sucção passa pelo motor (arrefece) e sobe ao cabeçote; a descarga sai por cima.
  const duto = (pontos: readonly number[], cor: string) => {
    let s = 0;
    for (let i = 0; i + 3 < pontos.length; i += 2) {
      const ds = Math.hypot(pontos[i + 2] - pontos[i], pontos[i + 3] - pontos[i + 1]) / 0.09;
      p.linha(pontos[i], pontos[i + 1], pontos[i + 2], pontos[i + 3], 0.015, cor, { marcas: MARCA.FLUXO, tau: [s, s + ds] });
      s += ds;
    }
  };
  duto([1.28, 0.69, 1.28, 0.664, 1.19, 0.664, 1.19, 0.65], succao);
  duto([1.19, 0.425, 1.19, 0.365, 1.246, 0.365], succao);
  duto([1.333, 0.34, 1.333, 0.315, 1.28, 0.315, 1.28, 0.3], descarga);
  // Caixa de bornes e visor de óleo.
  parte('carcaca', () => {
    p.peca(retCentro(1.123, 0.49, 0.022, 0.08), m.pe, borda, 0.004);
    p.circulo({ x: 1.405, y: 0.636 }, 0.014, oleo);
    p.circulo({ x: 1.405, y: 0.636 }, 0.014, borda, 0.004);
  });
}
