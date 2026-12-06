/**
 * Condensador e evaporador em corte translúcido: carcaça, aletas, cabeceiras, os 3 passes ligados por
 * 2 curvas em U (mesma geometria do CircuitPathSampler), ventilador girando ao fundo (parado com X no
 * condensador sujo) e as camadas de geada (1º passe do evaporador, sucção e carcaça do filtro).
 *
 * A cor do fluido dentro dos passes (vapor → condensando → líquido; mistura → vapor) é pintada pelo
 * RefrigerationCanvas a partir da tabela do trajeto; sequenciaDeEstados() diz o que ela mostra.
 *
 * Duas partes: plano*() são funções puras (testáveis, sem Canvas) e desenhar*() pintam no contexto 2D.
 */
import {
  GEOMETRIA, circuitPathSampler,
  type CircuitPathSampler, type DiagnosticScenario, type EfeitoVisual, type FaseFluido, type PipeSegment,
} from '../../../core/simulador';
import {
  LARGURA, aleatorio, caminhoPolilinha, caminhoRet, expandir, fonte, pt, ret, textoComHalo,
  type Ctx2D, type Ponto, type Retangulo,
} from './desenho';
import type { SimulatorColorTokens } from './SimulatorColorTokens';

export type Trocador = 'condensador' | 'evaporador';

const G = GEOMETRIA;
/** Raio das curvas em U (metade do espaço entre passes). */
export const RAIO_CURVA = (G.yCondensador[1] - G.yCondensador[0]) / 2;
/** Folga entre as curvas em U e a parede da carcaça. */
const FOLGA_CASCO = 0.035;

function cascoDe(ys: readonly number[]): Retangulo {
  const x0 = G.xTrocadorInicio - RAIO_CURVA - FOLGA_CASCO, x1 = G.xTrocadorFim + RAIO_CURVA + FOLGA_CASCO;
  const y0 = ys[0] - FOLGA_CASCO, y1 = ys[ys.length - 1] + FOLGA_CASCO;
  return ret(x0, y0, x1 - x0, y1 - y0);
}

export const CASCOS: Readonly<Record<Trocador, Retangulo>> = Object.freeze({
  condensador: cascoDe(G.yCondensador),
  evaporador: cascoDe(G.yEvaporador),
});

export interface PlanoVentilador {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly girando: boolean;
  /** X sobre o ventilador parado (condensador sujo ou ventilador parado). */
  readonly marcaX: boolean;
  /** Sentido de giro: 1 horário, −1 anti-horário. */
  readonly sentido: 1 | -1;
  readonly pas: number;
}

export interface PlanoSerpentina {
  readonly trocador: Trocador;
  readonly casco: Retangulo;
  /** Pacote de aletas (entre as cabeceiras); as curvas em U ficam fora dele. */
  readonly aletas: Retangulo;
  /** Altura (y) de cada um dos 3 passes, na ordem do fluxo. */
  readonly passes: readonly number[];
  /** x das cabeceiras (início e fim dos passes retos). */
  readonly xCabeceiras: readonly [number, number];
  /** Centros das 2 curvas em U, na ordem do fluxo, e o lado (esquerda/direita). */
  readonly curvas: readonly { readonly centro: Ponto; readonly lado: 'esquerda' | 'direita' }[];
  readonly ventilador: PlanoVentilador;
  /** Aletas sujas (condensador sujo). */
  readonly sujo: boolean;
  readonly rotulo: string;
  readonly rotuloPos: Ponto;
}

/** Plano do trocador para o cenário: só dados. */
export function planoSerpentina(trocador: Trocador, cenario: DiagnosticScenario): PlanoSerpentina {
  const casco = CASCOS[trocador];
  const ys = trocador === 'condensador' ? G.yCondensador : G.yEvaporador;
  const xa = G.xTrocadorInicio, xb = G.xTrocadorFim;
  const parado = trocador === 'condensador' && cenario.id === 'CONDENSADOR_SUJO';
  // Condensador: entra pela direita, U à esquerda e depois à direita. Evaporador: o contrário.
  const curvas = trocador === 'condensador'
    ? [{ centro: pt(xa, ys[0] + RAIO_CURVA), lado: 'esquerda' as const }, { centro: pt(xb, ys[1] + RAIO_CURVA), lado: 'direita' as const }]
    : [{ centro: pt(xb, ys[0] + RAIO_CURVA), lado: 'direita' as const }, { centro: pt(xa, ys[1] + RAIO_CURVA), lado: 'esquerda' as const }];
  const yRotulo = trocador === 'condensador' ? casco.y + casco.h + 0.032 : casco.y - 0.04;
  return Object.freeze({
    trocador,
    casco,
    aletas: ret(xa + 0.006, casco.y + 0.012, xb - xa - 0.012, casco.h - 0.024),
    passes: Object.freeze([...ys]),
    xCabeceiras: Object.freeze([xa, xb] as const),
    curvas: Object.freeze(curvas.map((c) => Object.freeze(c))),
    ventilador: Object.freeze({
      cx: (xa + xb) / 2,
      cy: ys[1],
      r: 0.078,
      girando: !parado,
      marcaX: parado,
      sentido: trocador === 'condensador' ? 1 as const : -1 as const,
      pas: 5,
    }),
    sujo: parado,
    rotulo: trocador === 'condensador'
      ? (parado ? 'Condensador · ventilador parado' : 'Condensador')
      : 'Evaporador',
    rotuloPos: pt((xa + xb) / 2, yRotulo),
  });
}

// ── Geada ───────────────────────────────────────────────────────────────────

export interface PlanoGeada {
  /** Geada na entrada do evaporador (1º passe): expansão restrita. */
  readonly evaporadorPrimeiroPasse: boolean;
  /** Linha de sucção gelada (retorno de líquido). */
  readonly succao: boolean;
  /** Carcaça do filtro secador obstruído. */
  readonly filtro: boolean;
}

export function planoGeada(efeitos: readonly EfeitoVisual[]): PlanoGeada {
  return Object.freeze({
    evaporadorPrimeiroPasse: efeitos.includes('geada_entrada_evaporador'),
    succao: efeitos.includes('geada_succao'),
    filtro: efeitos.includes('geada_filtro'),
  });
}

/** Trechos (polilinhas planas) cobertos de geada. */
export const TRECHOS_GEADA = Object.freeze({
  evaporadorPrimeiroPasse: Object.freeze([CASCOS.evaporador.x, G.yEvaporador[0], G.xTrocadorFim, G.yEvaporador[0]]),
  succao: Object.freeze([G.xTrocadorFim, G.yEvaporador[2], G.xDireita, G.yEvaporador[2], G.xDireita, G.yCompressor[0] + 0.012]),
});

// ── Estado físico ao longo dos passes ───────────────────────────────────────

export interface PontoDoTrocador {
  /** Fração do comprimento do trocador (0 = entrada, 1 = saída). */
  readonly fracao: number;
  /** Passe (1, 2 ou 3) ou curva em U (1.5, 2.5). */
  readonly passe: number;
  readonly fase: FaseFluido;
  readonly titulo: number;
}

const PASSE_DO_SEGMENTO: Partial<Record<PipeSegment, number>> = {
  condensador_passe_1: 1, condensador_curva_1: 1.5, condensador_passe_2: 2, condensador_curva_2: 2.5, condensador_passe_3: 3,
  evaporador_passe_1: 1, evaporador_curva_1: 1.5, evaporador_passe_2: 2, evaporador_curva_2: 2.5, evaporador_passe_3: 3,
};

/** Faixa de s [início, fim) do trocador no trajeto. */
export function faixaDoTrocador(trocador: Trocador, sampler: CircuitPathSampler = circuitPathSampler): readonly [number, number] {
  const ts = sampler.trechos.filter((t) => t.segmento.startsWith(trocador));
  return [ts[0].sInicio, ts[ts.length - 1].sFim];
}

/**
 * O que o desenho mostra ao longo dos 3 passes (e das curvas em U): estado físico e título em n pontos.
 * É a mesma conta que pinta o tubo, então serve para conferir a mudança gradual de cor.
 */
export function sequenciaDeEstados(trocador: Trocador, cenario: DiagnosticScenario, tempoS = 0, n = 60,
  sampler: CircuitPathSampler = circuitPathSampler): readonly PontoDoTrocador[] {
  const [a, b] = faixaDoTrocador(trocador, sampler);
  const saida: PontoDoTrocador[] = [];
  for (let k = 0; k < n; k++) {
    const f = (k + 0.5) / n;
    const am = sampler.amostrar(a + (b - a) * f, cenario, tempoS);
    saida.push(Object.freeze({ fracao: f, passe: PASSE_DO_SEGMENTO[am.segmento] ?? 0, fase: am.estado.fase, titulo: am.estado.titulo }));
  }
  return Object.freeze(saida);
}

// ── Desenho ─────────────────────────────────────────────────────────────────

/** Ventilador ao fundo (por trás da carcaça translúcida). Desenhado a cada quadro: não aloca nada. */
export function desenharVentilador(ctx: Ctx2D, L: number, v: PlanoVentilador, t: SimulatorColorTokens, angulo: number): void {
  const cx = v.cx * L, cy = v.cy * L, r = v.r * L;
  // Aro (bocal do ventilador)
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2);
  ctx.lineWidth = 0.007 * L;
  ctx.strokeStyle = t.ventiladorAro;
  ctx.stroke();
  // Pás: perfil curvo, todas num caminho só (os pontos são girados aqui, sem save/rotate por pá)
  const passo = (Math.PI * 2) / v.pas, s = v.sentido;
  let co = 1, si = 0;
  const px = (u: number, w: number) => cx + (u * co - w * si) * r;
  const py = (u: number, w: number) => cy + (u * si + w * co) * r;
  ctx.beginPath();
  for (let i = 0; i < v.pas; i++) {
    const a = angulo + i * passo;
    co = Math.cos(a); si = Math.sin(a);
    ctx.moveTo(px(0.12, -s * 0.07), py(0.12, -s * 0.07));
    ctx.bezierCurveTo(px(0.4, -s * 0.24), py(0.4, -s * 0.24), px(0.83, -s * 0.18), py(0.83, -s * 0.18), px(0.99, s * 0.02), py(0.99, s * 0.02));
    ctx.quadraticCurveTo(px(0.94, s * 0.34), py(0.94, s * 0.34), px(0.73, s * 0.43), py(0.73, s * 0.43));
    ctx.quadraticCurveTo(px(0.37, s * 0.17), py(0.37, s * 0.17), px(0.12, s * 0.08), py(0.12, s * 0.08));
    ctx.closePath();
  }
  ctx.fillStyle = t.ventiladorPa;
  ctx.fill();
  // A face curva de cada pá reflete uma luz fixa conforme muda a orientação (por isso uma por vez)
  ctx.fillStyle = '#f1f6f7';
  for (let i = 0; i < v.pas; i++) {
    const a = angulo + i * passo;
    co = Math.cos(a); si = Math.sin(a);
    ctx.globalAlpha = 0.16 + 0.12 * Math.cos(a + 0.7);
    ctx.beginPath();
    ctx.moveTo(px(0.2, 0), py(0.2, 0));
    ctx.quadraticCurveTo(px(0.64, -s * 0.2), py(0.64, -s * 0.2), px(0.96, s * 0.02), py(0.96, s * 0.02));
    ctx.quadraticCurveTo(px(0.64, -s * 0.06), py(0.64, -s * 0.06), px(0.2, 0), py(0.2, 0));
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Nervuras estampadas
  ctx.beginPath();
  for (let i = 0; i < v.pas; i++) {
    const a = angulo + i * passo, ex = cx + Math.cos(a) * r * 0.52, ey = cy + Math.sin(a) * r * 0.52, rot = a + 0.18 * s;
    ctx.moveTo(ex + Math.cos(rot) * r * 0.33, ey + Math.sin(rot) * r * 0.33);
    ctx.ellipse(ex, ey, r * 0.33, r * 0.025, rot, 0, Math.PI * 2);
  }
  ctx.fillStyle = t.ventiladorCubo;
  ctx.fill();
  // Cubo
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = t.ventiladorCubo;
  ctx.fill();
  ctx.fillStyle = t.cabeceira;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = angulo + i * Math.PI * 2 / 3;
    const x = cx + r * .105 * Math.cos(a), y = cy + r * .105 * Math.sin(a);
    ctx.moveTo(x + r * .022, y);
    ctx.arc(x, y, r * .022, 0, Math.PI * 2);
  }
  ctx.fill();
}

/** Carcaça translúcida, aletas, cabeceiras e sujeira (camada estática). */
export function desenharCasco(ctx: Ctx2D, L: number, p: PlanoSerpentina, t: SimulatorColorTokens): void {
  // Carcaça em corte: o ventilador aparece ao fundo, atenuado.
  caminhoRet(ctx, L, p.casco, 0.018);
  ctx.fillStyle = t.cascoFundo;
  ctx.fill();
  ctx.lineWidth = LARGURA.contorno * L;
  ctx.strokeStyle = t.cascoBorda;
  ctx.stroke();

  // Aletas: linhas verticais finas no pacote entre as cabeceiras.
  const a = p.aletas;
  ctx.beginPath();
  const passo = 0.0105;
  for (let x = a.x + passo / 2; x < a.x + a.w; x += passo) {
    ctx.moveTo(x * L, a.y * L);
    ctx.lineTo(x * L, (a.y + a.h) * L);
  }
  ctx.lineWidth = Math.max(1, 0.0022 * L);
  ctx.strokeStyle = t.aleta;
  ctx.stroke();
  // Dobra iluminada de cada aleta, na camada estática que é refeita ao ampliar.
  ctx.save();
  ctx.beginPath();
  for (let x = a.x + passo / 2; x < a.x + a.w - .002; x += passo) {
    ctx.moveTo((x + .002) * L, a.y * L);
    ctx.lineTo((x + .002) * L, (a.y + a.h) * L);
  }
  ctx.strokeStyle = t.cabeceira;
  ctx.globalAlpha = .28;
  ctx.lineWidth = .0013 * L;
  ctx.stroke();
  ctx.restore();

  // Cabeceiras (chapas onde os tubos atravessam).
  ctx.beginPath();
  for (const x of p.xCabeceiras) {
    ctx.moveTo(x * L, a.y * L);
    ctx.lineTo(x * L, (a.y + a.h) * L);
  }
  ctx.lineWidth = 0.006 * L;
  ctx.strokeStyle = t.cabeceira;
  ctx.stroke();

  // As molduras dobradas, rebites e grade ficam na camada estática, inclusive com zoom.
  const c = p.casco;
  const metal = ctx.createLinearGradient(0, c.y * L, 0, (c.y + c.h) * L);
  metal.addColorStop(0, '#d2dce0');
  metal.addColorStop(0.08, '#74858d');
  metal.addColorStop(0.5, '#485760');
  metal.addColorStop(0.93, '#93a4aa');
  metal.addColorStop(1, '#46565e');
  caminhoRet(ctx, L, c, 0.018);
  ctx.lineWidth = L * 0.008;
  ctx.strokeStyle = metal;
  ctx.stroke();
  for (const x of [c.x + 0.014, c.x + c.w - 0.014]) {
    for (const y of [c.y + 0.014, c.y + c.h - 0.014]) {
      ctx.beginPath();
      ctx.arc(x * L, y * L, 0.004 * L, 0, 2 * Math.PI);
      ctx.fillStyle = '#46545a';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo((x - 0.0025) * L, (y + 0.001) * L);
      ctx.lineTo((x + 0.0025) * L, (y - 0.001) * L);
      ctx.lineWidth = 0.0014 * L;
      ctx.strokeStyle = '#d4e0e1';
      ctx.stroke();
    }
  }
  const v = p.ventilador;
  ctx.lineWidth = L * 0.0016;
  ctx.strokeStyle = t.cabeceira;
  ctx.beginPath();
  for (let anel = 1; anel <= 4; anel++) {
    const raio = v.r * anel * L / 4;
    ctx.moveTo(v.cx * L + raio, v.cy * L);
    ctx.arc(v.cx * L, v.cy * L, raio, 0, 2 * Math.PI);
  }
  ctx.stroke();
  if (p.sujo) desenharSujeira(ctx, L, a, t);
}

function desenharSujeira(ctx: Ctx2D, L: number, a: Retangulo, t: SimulatorColorTokens): void {
  const rnd = aleatorio(7919);
  ctx.fillStyle = t.sujeira;
  for (let i = 0; i < 170; i++) {
    const x = a.x + rnd() * a.w, y = a.y + rnd() * a.h;
    ctx.beginPath();
    ctx.ellipse(x * L, y * L, (0.002 + rnd() * 0.006) * L, (0.0015 + rnd() * 0.003) * L, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fiapos presos nas aletas
  ctx.strokeStyle = t.sujeira;
  ctx.lineWidth = Math.max(1, 0.0025 * L);
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const x = a.x + rnd() * a.w, y = a.y + rnd() * a.h;
    ctx.moveTo(x * L, y * L);
    ctx.quadraticCurveTo((x + 0.01) * L, (y - 0.008) * L, (x + 0.02 * rnd() + 0.008) * L, (y + 0.004) * L);
  }
  ctx.stroke();
}

/**
 * Paredes de cobre dos 3 passes e das 2 curvas em U (camada estática). O fluido colorido é
 * pintado por cima pelo RefrigerationCanvas, seguindo o mesmo trajeto.
 */
export function desenharTubosDoTrocador(ctx: Ctx2D, L: number, p: PlanoSerpentina, t: SimulatorColorTokens): void {
  const [xa, xb] = p.xCabeceiras;
  ctx.lineCap = 'butt';
  ctx.lineWidth = LARGURA.parede * L;
  ctx.strokeStyle = t.tuboParede;
  ctx.beginPath();
  for (const y of p.passes) {
    ctx.moveTo(xa * L, y * L);
    ctx.lineTo(xb * L, y * L);
  }
  ctx.stroke();
  for (const c of p.curvas) {
    ctx.beginPath();
    const ini = -Math.PI / 2, fim = Math.PI / 2;
    // U pela esquerda: arco de cima para baixo passando pela esquerda (anti-horário).
    ctx.arc(c.centro.x * L, c.centro.y * L, RAIO_CURVA * L, ini, fim, c.lado === 'esquerda');
    ctx.stroke();
    // Anéis de solda nas pontas da curva (curva de retorno brasada).
    ctx.save();
    ctx.lineWidth = 0.004 * L;
    ctx.strokeStyle = t.cabeceira;
    for (const s of [-1, 1]) {
      const y = (c.centro.y + s * RAIO_CURVA) * L, x = c.centro.x * L;
      ctx.beginPath();
      ctx.moveTo(x, y - LARGURA.parede * 0.62 * L);
      ctx.lineTo(x, y + LARGURA.parede * 0.62 * L);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** X sobre o ventilador parado (camada da frente, por cima da carcaça). */
export function desenharMarcaParado(ctx: Ctx2D, L: number, p: PlanoSerpentina, t: SimulatorColorTokens): void {
  if (!p.ventilador.marcaX) return;
  const v = p.ventilador, d = v.r * 0.62 * L, cx = v.cx * L, cy = v.cy * L;
  const traco = () => {
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.022 * L;
  ctx.strokeStyle = t.alerta.borda ?? t.fundo;
  traco();
  ctx.lineWidth = 0.013 * L;
  ctx.strokeStyle = t.alerta.quente;
  traco();
  ctx.restore();
}

export function desenharRotuloTrocador(ctx: Ctx2D, L: number, p: PlanoSerpentina, t: SimulatorColorTokens): void {
  ctx.font = fonte(L, 1.05, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  textoComHalo(ctx, p.rotulo, p.rotuloPos.x * L, p.rotuloPos.y * L, t.texto, t.fundo, L);
}

/**
 * Geada sobre um tubo (polilinha plana normalizada): faixa irregular de gelo, cristais saindo da
 * borda e pontos de brilho. Sempre igual para a mesma semente.
 */
export function desenharGeadaTubo(ctx: Ctx2D, L: number, pontos: readonly number[], t: SimulatorColorTokens,
  semente: number, meiaLargura = LARGURA.parede / 2, espessura = 0.0105): void {
  const rnd = aleatorio(semente);
  const bolotas: number[] = []; // x, y, r
  const cristais: number[] = []; // x0, y0, x1, y1
  for (let i = 2; i < pontos.length; i += 2) {
    const x0 = pontos[i - 2], y0 = pontos[i - 1], x1 = pontos[i], y1 = pontos[i + 1];
    const comp = Math.hypot(x1 - x0, y1 - y0);
    if (comp === 0) continue;
    const nx = -(y1 - y0) / comp, ny = (x1 - x0) / comp;
    const passos = Math.ceil(comp / 0.0055);
    for (let k = 0; k <= passos; k++) {
      const f = k / passos, px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f;
      for (const lado of [-1, 1]) {
        const off = meiaLargura + espessura * (0.45 + 0.5 * rnd());
        bolotas.push(px + nx * off * lado, py + ny * off * lado, espessura * (0.35 + 0.45 * rnd()));
        if (rnd() < 0.45) {
          const ang = Math.atan2(ny * lado, nx * lado) + (rnd() - 0.5) * 1.3;
          const base = meiaLargura + espessura * 0.8, tam = espessura * (0.5 + 0.9 * rnd());
          const bx = px + nx * base * lado, by = py + ny * base * lado;
          cristais.push(bx, by, bx + Math.cos(ang) * tam, by + Math.sin(ang) * tam);
        }
      }
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // 1) contorno (dá leitura no fundo claro)
  ctx.fillStyle = t.geada.borda;
  for (let i = 0; i < bolotas.length; i += 3) {
    ctx.beginPath();
    ctx.arc(bolotas[i] * L, bolotas[i + 1] * L, (bolotas[i + 2] + 0.0016) * L, 0, Math.PI * 2);
    ctx.fill();
  }
  caminhoPolilinha(ctx, L, pontos);
  ctx.lineWidth = (2 * meiaLargura + 2 * espessura + 0.003) * L;
  ctx.strokeStyle = t.geada.borda;
  ctx.stroke();
  // 2) corpo da geada
  ctx.lineWidth = (2 * meiaLargura + 2 * espessura) * L;
  ctx.strokeStyle = t.geada.base;
  ctx.stroke();
  ctx.fillStyle = t.geada.base;
  for (let i = 0; i < bolotas.length; i += 3) {
    ctx.beginPath();
    ctx.arc(bolotas[i] * L, bolotas[i + 1] * L, bolotas[i + 2] * L, 0, Math.PI * 2);
    ctx.fill();
  }
  // 3) cristais
  ctx.strokeStyle = t.geada.cristal;
  ctx.lineWidth = Math.max(1, 0.0024 * L);
  ctx.beginPath();
  for (let i = 0; i < cristais.length; i += 4) {
    ctx.moveTo(cristais[i] * L, cristais[i + 1] * L);
    ctx.lineTo(cristais[i + 2] * L, cristais[i + 3] * L);
  }
  ctx.stroke();
  // 4) brilho
  ctx.fillStyle = t.geada.brilho;
  for (let i = 0; i < bolotas.length; i += 3 * 7) {
    ctx.beginPath();
    ctx.arc(bolotas[i] * L, bolotas[i + 1] * L, 0.0016 * L, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Geada cobrindo a carcaça de uma peça (filtro secador obstruído), mais grossa na saída (embaixo). */
export function desenharGeadaCarcaca(ctx: Ctx2D, L: number, r: Retangulo, t: SimulatorColorTokens, semente: number): void {
  const contorno = [r.x, r.y, r.x + r.w, r.y, r.x + r.w, r.y + r.h, r.x, r.y + r.h, r.x, r.y];
  desenharGeadaTubo(ctx, L, contorno, t, semente, 0, 0.0075);
  // Placas de gelo sobre o corpo, concentradas na metade de saída.
  const rnd = aleatorio(semente + 1);
  ctx.save();
  caminhoRet(ctx, L, expandir(r, 0.002), 0.008);
  ctx.clip();
  ctx.fillStyle = t.geada.base;
  for (let i = 0; i < 42; i++) {
    const y = r.y + r.h * (0.2 + 0.8 * Math.sqrt(rnd()));
    ctx.beginPath();
    ctx.arc((r.x + rnd() * r.w) * L, y * L, (0.004 + rnd() * 0.007) * L, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = t.geada.cristal;
  ctx.lineWidth = Math.max(1, 0.002 * L);
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const x = (r.x + rnd() * r.w) * L, y = (r.y + r.h * (0.3 + 0.7 * rnd())) * L, a = rnd() * Math.PI;
    const d = (0.004 + rnd() * 0.005) * L;
    ctx.moveTo(x - Math.cos(a) * d, y - Math.sin(a) * d);
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.stroke();
  ctx.restore();
}

/** Geada do evaporador (1º passe) e da sucção, conforme o plano. */
export function desenharGeadaDoCircuito(ctx: Ctx2D, L: number, g: PlanoGeada, t: SimulatorColorTokens): void {
  if (g.evaporadorPrimeiroPasse) desenharGeadaTubo(ctx, L, TRECHOS_GEADA.evaporadorPrimeiroPasse, t, 1301);
  if (g.succao) desenharGeadaTubo(ctx, L, TRECHOS_GEADA.succao, t, 2203);
}

export const SerpentineRenderer = Object.freeze({
  plano: planoSerpentina,
  planoGeada,
  sequenciaDeEstados,
  faixaDoTrocador,
  desenharVentilador,
  desenharCasco,
  desenharTubosDoTrocador,
  desenharMarcaParado,
  desenharRotuloTrocador,
  desenharGeadaTubo,
  desenharGeadaCarcaca,
  desenharGeadaDoCircuito,
});
