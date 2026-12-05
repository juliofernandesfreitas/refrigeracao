/**
 * Trajeto das partículas no circuito quadrado 1:1 (coordenadas normalizadas 0..1, y para baixo,
 * como em SVG e Canvas). O parâmetro s vai de 0 a 1 ao longo de uma volta completa do fluido:
 *
 *   s = 0  saída do compressor → descarga sobe pela direita → condensador no alto
 *          (3 passes ligados por 2 curvas em U) → linha de líquido desce pela esquerda
 *          (tanque, filtro, visor, solenoide) → expansão → evaporador embaixo
 *          (3 passes, 2 curvas em U) → sucção sobe pela direita → compressor → s = 1 (= s = 0).
 *
 * Para cada s devolve posição, tangente (sentido do fluxo), trecho e o estado do fluido
 * conforme o cenário. Funções puras: mesma entrada, mesma saída.
 */
import { DIAGNOSTIC_SCENARIOS, type ComponenteCircuito, type DiagnosticScenario } from '../model/cenario';

export const PIPE_SEGMENTS = [
  'descarga',
  'condensador_passe_1', 'condensador_curva_1', 'condensador_passe_2', 'condensador_curva_2', 'condensador_passe_3',
  'linha_liquido', // saída do condensador até o filtro (passa pelo tanque)
  'linha_liquido_apos_filtro', // filtro até a expansão (visor e solenoide)
  'linha_bifasica', // expansão até a entrada do evaporador
  'evaporador_passe_1', 'evaporador_curva_1', 'evaporador_passe_2', 'evaporador_curva_2', 'evaporador_passe_3',
  'succao',
  'compressor',
] as const;
export type PipeSegment = (typeof PIPE_SEGMENTS)[number];

export type FaseFluido =
  | 'vapor_superaquecido_alta' // descarga e começo do condensador
  | 'condensando'
  | 'liquido_subresfriado'
  | 'liquido_com_flash' // bolhas na linha de líquido
  | 'bifasico_evaporando'
  | 'vapor_superaquecido_baixa'
  | 'liquido_na_succao' // retorno de líquido
  | 'comprimindo';

export interface EstadoParticula {
  readonly fase: FaseFluido;
  /** Título: fração de vapor (0 = só líquido, 1 = só vapor). */
  readonly titulo: number;
  readonly pressao: 'alta' | 'baixa' | 'compressao';
}

export interface Vetor { readonly x: number; readonly y: number }

export interface AmostraTrajeto {
  /** s normalizado em [0, 1). */
  readonly s: number;
  readonly x: number;
  readonly y: number;
  /** Vetor unitário no sentido do fluxo. */
  readonly tangente: Vetor;
  readonly segmento: PipeSegment;
  /** Posição dentro do trecho, de 0 (início) a 1 (fim). */
  readonly fracaoSegmento: number;
  readonly estado: EstadoParticula;
}

export interface TrechoInfo {
  readonly segmento: PipeSegment;
  readonly sInicio: number;
  readonly sFim: number;
  readonly comprimento: number;
}

/** Medidas do desenho (frações do quadrado). */
export const GEOMETRIA = Object.freeze({
  xEsquerda: 0.14, // linha de líquido
  xDireita: 0.86, // descarga e sucção
  xTrocadorInicio: 0.28,
  xTrocadorFim: 0.70,
  yCondensador: [0.08, 0.14, 0.20] as const,
  yEvaporador: [0.80, 0.86, 0.92] as const,
  /** Compressor ocupa este trecho da linha da direita (de baixo para cima). */
  yCompressor: [0.56, 0.44] as const,
  yTanque: 0.30,
  yFiltro: 0.42,
  yVisor: 0.50,
  ySolenoide: 0.58,
  yExpansao: 0.68,
});

type Primitiva =
  | { tipo: 'reta'; seg: PipeSegment; a: Vetor; b: Vetor; comp: number }
  | { tipo: 'arco'; seg: PipeSegment; c: Vetor; r: number; t0: number; t1: number; comp: number };

const reta = (seg: PipeSegment, a: Vetor, b: Vetor): Primitiva => ({ tipo: 'reta', seg, a, b, comp: Math.hypot(b.x - a.x, b.y - a.y) });
const arco = (seg: PipeSegment, c: Vetor, r: number, t0: number, t1: number): Primitiva => ({ tipo: 'arco', seg, c, r, t0, t1, comp: r * Math.abs(t1 - t0) });
const v = (x: number, y: number): Vetor => ({ x, y });

function montarPrimitivas(): Primitiva[] {
  const G = GEOMETRIA;
  const [c1, c2, c3] = G.yCondensador, [e1, e2, e3] = G.yEvaporador;
  const xa = G.xTrocadorInicio, xb = G.xTrocadorFim, xl = G.xEsquerda, xr = G.xDireita;
  const rc = (c2 - c1) / 2, re = (e2 - e1) / 2;
  const [yCompBaixo, yCompAlto] = G.yCompressor;
  const PI = Math.PI;
  return [
    reta('descarga', v(xr, yCompAlto), v(xr, c1)),
    reta('descarga', v(xr, c1), v(xb, c1)),
    reta('condensador_passe_1', v(xb, c1), v(xa, c1)),
    arco('condensador_curva_1', v(xa, c1 + rc), rc, -PI / 2, -3 * PI / 2), // U pela esquerda
    reta('condensador_passe_2', v(xa, c2), v(xb, c2)),
    arco('condensador_curva_2', v(xb, c2 + rc), rc, -PI / 2, PI / 2), // U pela direita
    reta('condensador_passe_3', v(xb, c3), v(xa, c3)),
    reta('linha_liquido', v(xa, c3), v(xl, c3)),
    reta('linha_liquido', v(xl, c3), v(xl, G.yFiltro)),
    reta('linha_liquido_apos_filtro', v(xl, G.yFiltro), v(xl, G.yExpansao)),
    reta('linha_bifasica', v(xl, G.yExpansao), v(xl, e1)),
    reta('linha_bifasica', v(xl, e1), v(xa, e1)),
    reta('evaporador_passe_1', v(xa, e1), v(xb, e1)),
    arco('evaporador_curva_1', v(xb, e1 + re), re, -PI / 2, PI / 2),
    reta('evaporador_passe_2', v(xb, e2), v(xa, e2)),
    arco('evaporador_curva_2', v(xa, e2 + re), re, -PI / 2, -3 * PI / 2),
    reta('evaporador_passe_3', v(xa, e3), v(xb, e3)),
    reta('succao', v(xb, e3), v(xr, e3)),
    reta('succao', v(xr, e3), v(xr, yCompBaixo)),
    reta('compressor', v(xr, yCompBaixo), v(xr, yCompAlto)),
  ];
}

const CONDENSADOR: readonly PipeSegment[] = PIPE_SEGMENTS.filter((s) => s.startsWith('condensador'));
const EVAPORADOR: readonly PipeSegment[] = PIPE_SEGMENTS.filter((s) => s.startsWith('evaporador'));

/** Leva qualquer número para [0, 1): volta inteira se repete; NaN e infinito viram 0. */
export function normalizarS(s: number): number {
  if (!Number.isFinite(s)) return 0;
  const r = s - Math.floor(s);
  return r >= 1 || r === 0 ? 0 : r;
}

const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class CircuitPathSampler {
  readonly comprimentoTotal: number;
  readonly trechos: readonly TrechoInfo[];
  private readonly prims: readonly Primitiva[];
  private readonly acum: readonly number[]; // comprimento acumulado no início de cada primitiva
  private readonly faixaCond: readonly [number, number];
  private readonly faixaEvap: readonly [number, number];

  constructor() {
    this.prims = Object.freeze(montarPrimitivas());
    const acum: number[] = [];
    let total = 0;
    for (const p of this.prims) { acum.push(total); total += p.comp; }
    this.acum = Object.freeze(acum);
    this.comprimentoTotal = total;
    const trechos: TrechoInfo[] = [];
    this.prims.forEach((p, i) => {
      const s0 = acum[i] / total, s1 = (acum[i] + p.comp) / total;
      const ult = trechos[trechos.length - 1];
      if (ult && ult.segmento === p.seg) trechos[trechos.length - 1] = { ...ult, sFim: s1, comprimento: ult.comprimento + p.comp };
      else trechos.push({ segmento: p.seg, sInicio: s0, sFim: s1, comprimento: p.comp });
    });
    this.trechos = Object.freeze(trechos.map((t) => Object.freeze(t)));
    const faixa = (lista: readonly PipeSegment[]): readonly [number, number] => {
      const ts = this.trechos.filter((t) => lista.includes(t.segmento));
      return Object.freeze([ts[0].sInicio, ts[ts.length - 1].sFim] as const);
    };
    this.faixaCond = faixa(CONDENSADOR);
    this.faixaEvap = faixa(EVAPORADOR);
    Object.freeze(this);
  }

  trecho(seg: PipeSegment): TrechoInfo {
    return this.trechos.find((t) => t.segmento === seg)!;
  }

  /** s do ponto onde a peça fica no trajeto (centro do trocador, ou a altura da peça na linha). */
  sDoComponente(c: ComponenteCircuito): number {
    const G = GEOMETRIA;
    const naLinhaEsquerda = (y: number) => {
      // A linha da esquerda desce de yCondensador[2] até yEvaporador[0]: acha a primitiva vertical.
      for (let i = 0; i < this.prims.length; i++) {
        const p = this.prims[i];
        if (p.tipo === 'reta' && p.a.x === G.xEsquerda && p.b.x === G.xEsquerda && y >= p.a.y && y <= p.b.y) {
          return (this.acum[i] + (y - p.a.y)) / this.comprimentoTotal;
        }
      }
      throw new Error(`Altura fora da linha de líquido: ${y}`);
    };
    const meio = (t: TrechoInfo) => (t.sInicio + t.sFim) / 2;
    switch (c) {
      case 'compressor': return meio(this.trecho('compressor'));
      case 'linha_descarga': return meio(this.trecho('descarga'));
      case 'condensador': return (this.faixaCond[0] + this.faixaCond[1]) / 2;
      case 'tanque_liquido': return naLinhaEsquerda(G.yTanque);
      case 'filtro_secador': return naLinhaEsquerda(G.yFiltro);
      case 'visor_liquido': return naLinhaEsquerda(G.yVisor);
      case 'solenoide': return naLinhaEsquerda(G.ySolenoide);
      case 'expansao': return naLinhaEsquerda(G.yExpansao);
      case 'evaporador': return (this.faixaEvap[0] + this.faixaEvap[1]) / 2;
      case 'linha_succao': return meio(this.trecho('succao'));
    }
  }

  /** Fração percorrida dentro do condensador ou do evaporador (0 a 1); null fora deles. */
  fracaoNoTrocador(sBruto: number): { trocador: 'condensador' | 'evaporador'; fracao: number } | null {
    const s = normalizarS(sBruto);
    for (const [trocador, [a, b]] of [['condensador', this.faixaCond], ['evaporador', this.faixaEvap]] as const) {
      if (s >= a && s < b) return { trocador, fracao: (s - a) / (b - a) };
    }
    return null;
  }

  /** Só a geometria: posição, tangente e trecho. */
  posicao(sBruto: number): Omit<AmostraTrajeto, 'estado'> {
    const s = normalizarS(sBruto);
    const alvo = s * this.comprimentoTotal;
    // Busca binária da primitiva que contém o comprimento alvo (folga para o arredondamento,
    // assim o s de início de um trecho cai sempre nele).
    const folga = this.comprimentoTotal * 1e-12;
    let lo = 0, hi = this.prims.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.acum[mid] <= alvo + folga) lo = mid; else hi = mid - 1;
    }
    const p = this.prims[lo];
    const u = p.comp > 0 ? limitar((alvo - this.acum[lo]) / p.comp, 0, 1) : 0;
    let x: number, y: number, tx: number, ty: number;
    if (p.tipo === 'reta') {
      x = p.a.x + (p.b.x - p.a.x) * u; y = p.a.y + (p.b.y - p.a.y) * u;
      tx = (p.b.x - p.a.x) / p.comp; ty = (p.b.y - p.a.y) / p.comp;
    } else {
      const t = p.t0 + (p.t1 - p.t0) * u, sentido = Math.sign(p.t1 - p.t0);
      x = p.c.x + p.r * Math.cos(t); y = p.c.y + p.r * Math.sin(t);
      tx = -Math.sin(t) * sentido; ty = Math.cos(t) * sentido;
    }
    const tr = this.trecho(p.seg);
    return Object.freeze({
      s, x, y,
      tangente: Object.freeze({ x: tx, y: ty }),
      segmento: p.seg,
      fracaoSegmento: limitar((s - tr.sInicio) / (tr.sFim - tr.sInicio), 0, 1),
    });
  }

  /** Posição + estado do fluido no cenário. tempoS só importa no hunting (frente oscilando). */
  amostrar(sBruto: number, cenario: DiagnosticScenario = DIAGNOSTIC_SCENARIOS.NORMAL, tempoS = 0): AmostraTrajeto {
    const pos = this.posicao(sBruto);
    return Object.freeze({ ...pos, estado: this.estado(pos.s, pos.segmento, cenario, tempoS) });
  }

  /** Onde termina a evaporação (fração do evaporador) no instante tempoS. */
  fimEvaporacao(cenario: DiagnosticScenario, tempoS = 0): number {
    const p = cenario.perfil;
    const t = Number.isFinite(tempoS) ? tempoS : 0;
    const osc = p.oscilacao ? p.oscilacao.amplitude * Math.sin((2 * Math.PI * t) / p.oscilacao.periodoS) : 0;
    return limitar(p.fimEvaporacao + osc, 0.05, 1.5);
  }

  private estado(s: number, seg: PipeSegment, cen: DiagnosticScenario, tempoS: number): EstadoParticula {
    const p = cen.perfil;
    const e = (fase: FaseFluido, titulo: number, pressao: EstadoParticula['pressao']): EstadoParticula =>
      Object.freeze({ fase, titulo: limitar(titulo, 0, 1), pressao });
    const troc = this.fracaoNoTrocador(s);
    if (seg === 'descarga') return e('vapor_superaquecido_alta', 1, 'alta');
    if (troc?.trocador === 'condensador') {
      const f = troc.fracao;
      if (f < p.inicioCondensacao) return e('vapor_superaquecido_alta', 1, 'alta');
      if (f < p.fimCondensacao) return e('condensando', 1 - (f - p.inicioCondensacao) / (p.fimCondensacao - p.inicioCondensacao), 'alta');
      return e(p.flashLinhaLiquido === 'desde_condensador' ? 'liquido_com_flash' : 'liquido_subresfriado', 0, 'alta');
    }
    if (seg === 'linha_liquido') {
      return p.flashLinhaLiquido === 'desde_condensador' ? e('liquido_com_flash', 0.05, 'alta') : e('liquido_subresfriado', 0, 'alta');
    }
    if (seg === 'linha_liquido_apos_filtro') {
      return p.flashLinhaLiquido === 'nenhum' ? e('liquido_subresfriado', 0, 'alta') : e('liquido_com_flash', 0.08, 'alta');
    }
    if (seg === 'linha_bifasica') return e('bifasico_evaporando', p.tituloEntradaEvaporador, 'baixa');
    if (troc?.trocador === 'evaporador') {
      const fim = this.fimEvaporacao(cen, tempoS), x0 = p.tituloEntradaEvaporador;
      if (troc.fracao < fim) return e('bifasico_evaporando', x0 + (1 - x0) * (troc.fracao / fim), 'baixa');
      return e('vapor_superaquecido_baixa', 1, 'baixa');
    }
    if (seg === 'succao') {
      return p.tituloSuccao < 1 ? e('liquido_na_succao', p.tituloSuccao, 'baixa') : e('vapor_superaquecido_baixa', 1, 'baixa');
    }
    // compressor
    return p.tituloSuccao < 1 ? e('liquido_na_succao', p.tituloSuccao, 'compressao') : e('comprimindo', 1, 'compressao');
  }
}

/** Instância única (o trajeto não muda). */
export const circuitPathSampler = new CircuitPathSampler();
