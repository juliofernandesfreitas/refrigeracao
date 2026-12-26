/**
 * Desenho da tela cheia horizontal em escala, no Canvas 2D: equipamentos e tubos em milímetros, fluido com o
 * estado que a BCCT dá para cada ponto e o compressor funcionando no próprio circuito.
 *
 * O que não se mexe fica em duas camadas em cache (atrás e na frente dos ventiladores); a cada quadro entram só
 * hélices, fluido, compressor, válvula, alertas e textos.
 */
import {
  circuitPathSampler, compressor, type AcessoriosComerciais, type CircuitDiagramState, type ComponenteCircuito,
} from '../../../core/simulador';
import { aleatorio, caminhoRetArredondado, expandir, ret, type Ctx2D, type Ponto, type Retangulo } from '../canvas/desenho';
import {
  aberturaVET, corParcelaLiquido, fatorVelocidade, fracaoVaporVisual, continuidadeVapor, type Camada,
} from '../canvas/RefrigerationCanvas';
import {
  COR, TOKENS_ESCURO, codigoFase, corDoAlerta, indiceCorFluido, paletaFluido, textoDoSelo, zonaTermica,
} from '../canvas/SimulatorColorTokens';
import { desenharBolhasVisor, desenharPecas, desenharVETMovel, planoLinha, type IdPeca, type PlanoLinha } from '../canvas/LineComponentsRenderer';
import { desenharCompressorFixo, desenharCompressorMovel, planoCompressor, prepararCompressor, type RecursosCompressor } from '../canvas/CompressorRenderer';
import { alvoNoPonto, type AlvoToque } from '../canvas/ZoomSuave';
import { GEOMETRIA } from '../../../core/simulador';
import {
  ALTURAS, CENTROS_VENTILADOR, CHAO, CONEXAO, CORPO, EIXO_COMPRESSOR, MUNDO, PECAS, TRACADO_HERMETICO, TRACADO_SEMI, Y_EQUALIZADOR,
  sNoTrecho, sondasDe, tomadaDoPressostato, trechoEm, type SondaEscala, type Tracado, type Trecho,
} from './arranjoEscala';
import { pintarGeadaNoTubo } from './geadaEscala';
import type { ImagensCena } from './imagens';
import { MEDIDAS } from './medidas';
import { MecanismoMtz80, NOMES_PECAS } from './mtz80/MecanismoMtz80';
import { Relogio, VOLTA, limitar } from './mtz80/cinematica';
import {
  aproximarVistaMm, copiarVistaMm, escalaBase, limitarVistaMm, pincarVistaMm, telaParaMundo, vistaDaCaixa, vistaInteira, type VistaMm,
} from './vistaEscala';

const T = TOKENS_ESCURO, PALETA = paletaFluido(T);
/** Passo da tabela do caminho (mm). */
const PASSO = 8;
/** Vapor da descarga, em mm/s na velocidade natural: comprimido para o olho acompanhar (ilustrativo). */
const VELOCIDADE_VAPOR = 900;
export const N_PARTICULAS_ESCALA = 480;
/** Tempo com a câmera parada até repintar as camadas nítidas. */
const ESPERA_NITIDO = 0.1;
/** Lado de desenho das peças que vêm do simulador quadrado; a escala final é da transformação. */
const LP = 1000;
const LARGURA_TUBO: Readonly<Record<Trecho, number>> = Object.freeze({
  descarga: 36, condensador: 36, linha_liquido: 30, linha_liquido_apos_filtro: 30, linha_bifasica: 30, evaporador: 36, succao: 40,
});
const TRECHOS = Object.keys(LARGURA_TUBO) as Trecho[];
const NUCLEO = 0.58;

export type EscolhaCompressor = 'hermetico' | 'semi_hermetico';

export interface ConfigEscala {
  readonly estado: CircuitDiagramState;
  readonly acessorios: AcessoriosComerciais;
  readonly compressor: EscolhaCompressor;
}

/** Caminho em passos iguais, com o estado do fluido em cada ponto. */
interface Tabela {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly dx: Float32Array;
  readonly dy: Float32Array;
  readonly trecho: Uint8Array;
  readonly s: Float32Array;
  readonly fase: Uint8Array;
  readonly titulo: Float32Array;
  readonly velocidade: Float32Array;
}

function montarTabela(t: Tracado): Tabela {
  const n = Math.floor(t.total / PASSO), f = () => new Float32Array(n);
  const tab: Tabela = { n, x: f(), y: f(), dx: f(), dy: f(), trecho: new Uint8Array(n), s: f(), fase: new Uint8Array(n), titulo: f(), velocidade: f() };
  let k = 0;
  for (let i = 0; i < n; i++) {
    const l = (i + 0.5) * PASSO;
    while (k + 2 < t.pontos.length && t.pontos[k + 1].l <= l) k++;
    const a = t.pontos[k], b = t.pontos[k + 1], d = Math.max(1e-6, b.l - a.l), u = limitar((l - a.l) / d);
    tab.x[i] = a.x + (b.x - a.x) * u;
    tab.y[i] = a.y + (b.y - a.y) * u;
    tab.dx[i] = (b.x - a.x) / d;
    tab.dy[i] = (b.y - a.y) / d;
    const nome = trechoEm(t, l);
    tab.trecho[i] = TRECHOS.indexOf(nome);
    tab.s[i] = sNoTrecho(t, nome, l);
  }
  return tab;
}

/** Trechos retos do caminho de uma linha, como caixas em volta do tubo. */
export function caixasDaLinha(t: Tracado, trechos: readonly Trecho[], folga: number): readonly Retangulo[] {
  const saida: Retangulo[] = [], pts = t.pontos.filter((p) => trechos.includes(p.trecho));
  let ini = 0;
  for (let i = 1; i <= pts.length; i++) {
    const p = pts[i], a = pts[ini], b = pts[i - 1];
    const segue = p && ((Math.abs(p.x - a.x) < 0.5 && Math.abs(b.x - a.x) < 0.5) || (Math.abs(p.y - a.y) < 0.5 && Math.abs(b.y - a.y) < 0.5));
    if (segue) continue;
    if (Math.hypot(b.x - a.x, b.y - a.y) > 1) {
      saida.push(ret(Math.min(a.x, b.x) - folga, Math.min(a.y, b.y) - folga, Math.abs(b.x - a.x) + 2 * folga, Math.abs(b.y - a.y) + 2 * folga));
    }
    ini = i - 1;
  }
  return Object.freeze(saida);
}

interface Rotulo { readonly texto: string; readonly medida?: string; readonly x: number; readonly y: number; readonly lado: CanvasTextAlign; readonly k: number }

interface Alerta {
  readonly caixas: readonly Retangulo[];
  readonly cor: string;
  readonly corSelo: string;
  readonly largura: number;
  readonly traco: number[];
  readonly velocidade: number;
}

/** Onde as setas do sentido ficam (o sentido vem do próprio caminho). */
const SETAS_HERMETICO: readonly Ponto[] = [{ x: 200, y: 1190 }, { x: 560, y: CONEXAO.succao.y }, { x: 1200, y: 1060 }, { x: 3390, y: 440 }, { x: 3390, y: 1320 }];
const SETAS_SEMI: readonly Ponto[] = [{ x: 200, y: 1250 }, { x: 640, y: CHAO - 38 }, { x: 1040, y: ALTURAS.condensador[0] }, { x: 3390, y: 440 }, { x: 3390, y: 1320 }];

const n2 = (mm: number) => (mm / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export class TelaEscala {
  readonly vista: VistaMm = vistaInteira();
  readonly vistaAlvo: VistaMm = vistaInteira();
  /** Relógio do compressor; o hermético usa o do próprio mecanismo. */
  relogio = new Relogio();
  mecanismo: MecanismoMtz80 | null = null;
  gas = true;
  oleo = true;
  nomes = false;
  gestoAtivo = false;
  semAnimacao = false;
  tempo = 0;
  /** Posição de cada partícula ao longo do caminho (mm). */
  readonly particulas = new Float32Array(N_PARTICULAS_ESCALA);
  /** Quantas vezes as camadas foram pintadas (conferência do cache). */
  pinturas = 0;

  private w = 0;
  private h = 0;
  private dpr = 1;
  private coberto = 0;
  private cfg: ConfigEscala | null = null;
  private chave = '';
  private tracado = TRACADO_HERMETICO;
  private tab: Tabela = montarTabela(TRACADO_HERMETICO);
  private linha: PlanoLinha | null = null;
  private semi: RecursosCompressor | null = null;
  private sondas: readonly SondaEscala[] = [];
  private rotulos: readonly Rotulo[] = [];
  private alertas: readonly Alerta[] = [];
  private listaAlvos: readonly AlvoToque[] = [];
  private mascaras: readonly Retangulo[] = [];
  private foco: Retangulo | null = null;
  private inteira: Camada[] = [];
  private perto: Camada[] = [];
  private vistaPerto: VistaMm | null = null;
  private etapaPerto = 0;
  private paradoS = Infinity;
  private sujo = true;
  private anguloHelice = 0;
  private quadroFrente = 0;
  private readonly limiar = new Float32Array(N_PARTICULAS_ESCALA);
  private readonly desvio = new Float32Array(N_PARTICULAS_ESCALA);

  constructor(private readonly imagens: ImagensCena, private readonly criarCamada: (w: number, h: number, opaca: boolean) => Camada) {
    for (let i = 0; i < N_PARTICULAS_ESCALA; i++) {
      this.limiar[i] = 0.04 + 0.92 * ((i * 0.7548777 + 0.31) % 1);
      this.desvio[i] = ((i * 0.618034) % 1) * 2 - 1;
    }
  }

  get hermetico(): boolean { return this.cfg?.compressor === 'hermetico'; }
  get alvos(): readonly AlvoToque[] { return this.listaAlvos; }
  get alertasAtuais(): readonly Alerta[] { return this.alertas; }
  /** Pixels por milímetro agora. */
  get escala(): number { return escalaBase(this.w, this.h) * this.vista.zoom; }

  definirMecanismo(m: MecanismoMtz80 | null): void {
    this.mecanismo = m;
    if (!m) return;
    // O compressor continua do ponto em que a cena já está
    m.relogio.angulo = this.relogio.angulo;
    m.relogio.rps = this.relogio.rps;
    m.relogio.alvo = this.relogio.alvo;
    this.relogio = m.relogio;
    m.definirCores({ succao: this.corSuccao(), compressao: PALETA.nucleo[COR.COMPRESSAO], descarga: PALETA.nucleo[COR.VAPOR_ALTA] });
  }

  /** Troca cenário, montagem ou compressor sem recomeçar a animação. */
  configurar(cfg: ConfigEscala): void {
    const e = cfg.estado;
    const chave = JSON.stringify([e.cenario.id, e.expansao, e.efeitos, cfg.acessorios, cfg.compressor]);
    this.cfg = cfg;
    if (chave === this.chave) return;
    this.chave = chave;
    const hermetico = cfg.compressor === 'hermetico', tracado = hermetico ? TRACADO_HERMETICO : TRACADO_SEMI;
    const primeira = this.linha === null;
    if (tracado !== this.tracado) {
      const razao = tracado.total / this.tracado.total;
      for (let i = 0; i < this.particulas.length; i++) this.particulas[i] *= razao;
      this.tracado = tracado;
      this.tab = montarTabela(tracado);
    }
    this.linha = planoLinha(e, cfg.acessorios);
    this.semi = hermetico ? null : prepararCompressor(planoCompressor(compressor('alternativo', 'semi_hermetico'), e.efeitos), LP, T, PALETA);
    this.sondas = sondasDe(hermetico);
    this.preencherEstados();
    if (primeira) this.semear();
    this.listaAlvos = this.montarAlvos();
    this.alertas = this.montarAlertas();
    this.rotulos = this.montarRotulos();
    this.mascaras = this.linha.pecas.filter((p) => p.id !== 'expansao' && p.id in PECAS && !p.id.startsWith('pressostato'))
      .map((p) => PECAS[p.id as 'filtro_secador']).concat([PECAS.expansao, this.tem('tanque_liquido') ? CORPO.tanque : ret(0, 0, 0, 0)]);
    this.mecanismo?.definirCores({ succao: this.corSuccao(), compressao: PALETA.nucleo[COR.COMPRESSAO], descarga: PALETA.nucleo[COR.VAPOR_ALTA] });
    this.sujo = true;
  }

  redimensionar(w: number, h: number, dpr: number): void {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    limitarVistaMm(this.vista, w, h, this.coberto);
    limitarVistaMm(this.vistaAlvo, w, h, this.coberto);
    this.inteira = [];
    this.perto = [];
    this.sujo = true;
  }

  invalidar(): void { this.sujo = true; }

  private tem(id: IdPeca): boolean { return this.linha!.pecas.some((p) => p.id === id); }
  private corSuccao(): string {
    const liquido = this.cfg?.estado.efeitos.includes('liquido_na_succao');
    return PALETA.nucleo[liquido ? COR.LIQUIDO_SUCCAO : COR.VAPOR_BAIXA];
  }

  // ── Dados do cenário ──

  private preencherEstados(soEvaporador = false): void {
    const cen = this.cfg!.estado.cenario, t = this.tab, ev = TRECHOS.indexOf('evaporador');
    for (let i = 0; i < t.n; i++) {
      if (soEvaporador && t.trecho[i] !== ev) continue;
      const e = circuitPathSampler.amostrar(t.s[i], cen, this.tempo).estado;
      t.fase[i] = codigoFase(e.fase);
      t.titulo[i] = e.titulo;
      t.velocidade[i] = VELOCIDADE_VAPOR * fatorVelocidade(t.fase[i], e.titulo);
    }
  }

  /** Espalha as partículas como ficam em regime: mais juntas onde o fluido anda devagar. */
  private semear(): void {
    const t = this.tab, N = this.particulas.length;
    let total = 0;
    for (let i = 0; i < t.n; i++) total += 1 / t.velocidade[i];
    let k = 0, soma = 0;
    for (let i = 0; i < N; i++) {
      const alvo = ((i + 0.5) / N) * total;
      while (k < t.n - 1 && soma + 1 / t.velocidade[k] < alvo) soma += 1 / t.velocidade[k++];
      this.particulas[i] = (k + 0.5) * PASSO;
    }
  }

  private montarAlvos(): readonly AlvoToque[] {
    const a: AlvoToque[] = [], por = (id: string, caixa: Retangulo) => a.push({ id, caixa }), t = this.tracado;
    por('compressor', this.hermetico ? CORPO.hermetico : CORPO.semi);
    por('condensador', CORPO.condensador);
    por('evaporador', CORPO.evaporador);
    for (const p of this.linha!.pecas) {
      if (p.id === 'tanque_liquido') por(p.id, CORPO.tanque);
      else if (p.id in PECAS) por(p.id, PECAS[p.id as keyof typeof PECAS]);
    }
    por('bulbo', PECAS.bulbo);
    for (const c of caixasDaLinha(t, ['descarga'], 26)) por('linha_descarga', c);
    for (const c of caixasDaLinha(t, ['succao'], 26)) por('linha_succao', c);
    for (const c of caixasDaLinha(t, ['linha_liquido', 'linha_liquido_apos_filtro'], 24)) por('linha_liquido', c);
    for (const s of this.sondas) por(`sonda_${s.id}`, ret(s.etiqueta.x - 70, s.etiqueta.y - 40, 140, 80));
    return Object.freeze(a);
  }

  private caixasDoComponente(c: ComponenteCircuito): readonly Retangulo[] {
    if (c === 'linha_descarga') return caixasDaLinha(this.tracado, ['descarga'], 34);
    if (c === 'linha_succao') return caixasDaLinha(this.tracado, ['succao'], 36);
    return this.listaAlvos.filter((a) => a.id === c).map((a) => expandir(a.caixa, 18));
  }

  private montarAlertas(): readonly Alerta[] {
    const e = this.cfg!.estado;
    return e.destaques.map((d) => {
      const zona = zonaTermica(d.componente, e.efeitos), critico = d.nivel === 'critico' && !d.secundario;
      return {
        caixas: this.caixasDoComponente(d.componente), cor: corDoAlerta(T, zona), corSelo: textoDoSelo(T, zona),
        largura: d.secundario ? 6 : critico ? 11 : 8, traco: critico ? [36, 20] : [24, 18], velocidade: critico ? 130 : 70,
      };
    }).filter((a) => a.caixas.length > 0);
  }

  private montarRotulos(): readonly Rotulo[] {
    const r: Rotulo[] = [], por = (texto: string, x: number, y: number, lado: CanvasTextAlign = 'left', medida?: string, k = 1.04) => r.push({ texto, x, y, lado, medida, k });
    const { evaporador: ev, condensador: co, hermetico: he, semi } = CORPO;
    const parado = this.cfg!.estado.cenario.id === 'CONDENSADOR_SUJO';
    por('Evaporadora', 380, 895, 'left', `${n2(ev.w)} m`);
    por('Condensador', co.x + co.w + 30, 905, 'left', `${n2(co.w)} m`);
    if (parado) por('Ventilador parado', co.x + co.w + 30, 980, 'left', undefined, 0.86);
    if (this.hermetico) por('Compressor', EIXO_COMPRESSOR, he.y - 58, 'center', `${Math.round(he.h / 10)} cm`);
    else {
      por('Compressor', semi.x - 20, semi.y + 130, 'right');
      por('medida a confirmar', semi.x - 20, semi.y + 200, 'right', undefined, 0.8);
    }
    if (this.tem('tanque_liquido')) por('Tanque', 2950, 1282, 'center');
    if (this.tem('filtro_secador')) por('Filtro secador', 3275, 1130, 'right');
    if (this.tem('visor_liquido')) por('Visor', 3310, 900, 'right');
    if (this.tem('solenoide')) por('Solenoide', 3280, 680, 'right');
    por('VET', 2985, 345, 'center');
    por('Bulbo', 140, 765, 'right', undefined, 0.8);
    if (this.tem('pressostato_alta')) por('Pressostatos', 420, 1446, 'center', undefined, 0.9);
    return r;
  }

  // ── Câmera e toque ──

  definirCoberto(f: number): void { this.coberto = f; }

  irPara(v: VistaMm, direto = this.semAnimacao): void {
    copiarVistaMm(v, this.vistaAlvo);
    limitarVistaMm(this.vistaAlvo, this.w, this.h, this.coberto);
    if (direto) copiarVistaMm(this.vistaAlvo, this.vista);
    this.paradoS = 0;
  }

  /** Aproxima e centraliza uma peça; null volta ao circuito inteiro. A animação não para. */
  focar(id: string | null): void {
    const caixa = id ? this.caixaDoAlvo(id) : null;
    this.foco = id && id !== 'compressor' ? caixa : null;
    this.irPara(caixa ? vistaDaCaixa(expandir(caixa, 12), this.w, this.h, this.coberto) : vistaInteira());
  }

  caixaDoAlvo(id: string): Retangulo | null {
    const cs = this.listaAlvos.filter((a) => a.id === id).map((a) => a.caixa);
    if (cs.length === 0) return null;
    const x0 = Math.min(...cs.map((c) => c.x)), y0 = Math.min(...cs.map((c) => c.y));
    return ret(x0, y0, Math.max(...cs.map((c) => c.x + c.w)) - x0, Math.max(...cs.map((c) => c.y + c.h)) - y0);
  }

  /** Peça sob o dedo (pixels do canvas). A folga cresce quando o desenho está pequeno: 16 px de tela em volta. */
  alvoEm(x: number, y: number): string | null {
    const p = telaParaMundo(this.vista, this.w, this.h, x, y);
    // As linhas passam por dentro das peças: a peça ganha
    const pecas = this.listaAlvos.filter((a) => !a.id.startsWith('linha_'));
    return alvoNoPonto(pecas, p, 2) ?? alvoNoPonto(this.listaAlvos, p, 2) ?? alvoNoPonto(this.listaAlvos, p, (16 * this.dpr) / this.escala);
  }

  pincar(fator: number, x: number, y: number): void {
    pincarVistaMm(this.vista, fator, x, y, this.w, this.h, this.coberto);
    copiarVistaMm(this.vista, this.vistaAlvo);
    this.paradoS = 0;
  }

  arrastar(dx: number, dy: number): void {
    const e = this.escala;
    this.vista.cx -= dx / e;
    this.vista.cy -= dy / e;
    limitarVistaMm(this.vista, this.w, this.h, this.coberto);
    copiarVistaMm(this.vista, this.vistaAlvo);
    this.paradoS = 0;
  }

  // ── Quadro ──

  /** O fluido e os ventiladores seguem a velocidade do compressor, em faixa menor para dar para acompanhar. */
  private ritmo(): number {
    const v = this.relogio.rps;
    return v <= 0 ? 0 : limitar(Math.sqrt(v / 1.5), 0.12, 2.2) * limitar(v / 0.04);
  }

  avancar(dt: number): void {
    const d = limitar(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    if (this.mecanismo && !this.mecanismo.perdido && this.hermetico) this.mecanismo.avancar(d);
    else this.relogio.avancar(d);
    const f = d * this.ritmo(), t = this.tab, p = this.particulas, comp = t.n * PASSO;
    this.tempo += f;
    this.anguloHelice = (this.anguloHelice + f * 9) % VOLTA;
    for (let i = 0; i < p.length; i++) {
      let l = p[i] + f * t.velocidade[Math.min(t.n - 1, (p[i] / PASSO) | 0)];
      if (l >= comp) l -= comp;
      p[i] = l;
    }
    // A frente de evaporação do hunting anda devagar: 20 vezes por segundo bastam
    this.quadroFrente += d;
    if (f > 0 && this.oscila() && this.quadroFrente > 0.05) { this.quadroFrente = 0; this.preencherEstados(true); }
    if (aproximarVistaMm(this.vista, this.vistaAlvo, d) || this.gestoAtivo) this.paradoS = 0; else this.paradoS += d;
  }

  private oscila(): boolean { return this.cfg !== null && this.cfg.estado.cenario.perfil.oscilacao !== null; }

  private emMm(ctx: Ctx2D, v: VistaMm): void {
    const e = escalaBase(this.w, this.h) * v.zoom;
    ctx.setTransform(e, 0, 0, e, this.w / 2 - v.cx * e, this.h / 2 - v.cy * e);
  }

  private pintarCamada(c: Camada, i: number, v: VistaMm): void {
    const ctx = c.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (i === 0) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.w, this.h); } else ctx.clearRect(0, 0, this.w, this.h);
    this.emMm(ctx, v);
    ctx.imageSmoothingQuality = 'high';
    if (i === 0) this.pintarAtras(ctx); else this.pintarFrente(ctx);
    this.pinturas++;
  }

  private camadas(): readonly Camada[] {
    const novas = () => [this.criarCamada(this.w, this.h, true), this.criarCamada(this.w, this.h, false)];
    if (this.sujo || this.inteira.length === 0) {
      if (this.inteira.length === 0) this.inteira = novas();
      const v = vistaInteira();
      this.inteira.forEach((c, i) => this.pintarCamada(c, i, v));
      this.sujo = false;
      this.vistaPerto = null;
      this.etapaPerto = 0;
    }
    const v = this.vista;
    if (v.zoom < 1.002) return this.inteira;
    const igual = (o: VistaMm | null) => o !== null && Math.abs(o.zoom / v.zoom - 1) < 1e-4 && Math.hypot(o.cx - v.cx, o.cy - v.cy) < 0.05;
    if (!igual(this.vistaPerto)) { this.etapaPerto = 0; this.vistaPerto = { ...v }; }
    if (this.etapaPerto < 2 && (this.semAnimacao || (!this.gestoAtivo && this.paradoS >= ESPERA_NITIDO))) {
      if (this.perto.length === 0) this.perto = novas();
      // Uma camada por quadro, para a animação não engasgar
      do { this.pintarCamada(this.perto[this.etapaPerto], this.etapaPerto, v); this.etapaPerto++; } while (this.semAnimacao && this.etapaPerto < 2);
    }
    return this.etapaPerto === 2 ? this.perto : this.inteira;
  }

  desenhar(ctx: Ctx2D): void {
    if (!this.cfg || this.w <= 0 || this.h <= 0) return;
    const c = this.camadas(), esticar = c === this.inteira && this.vista.zoom >= 1.002, z = this.vista.zoom, b = escalaBase(this.w, this.h);
    const colar = (i: number) => {
      if (esticar) {
        ctx.setTransform(z, 0, 0, z, this.w / 2 - (this.vista.cx - MUNDO.largura / 2) * b * z - (this.w / 2) * z,
          this.h / 2 - (this.vista.cy - MUNDO.altura / 2) * b * z - (this.h / 2) * z);
      } else ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(c[i].imagem, 0, 0);
    };
    if (esticar) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.w, this.h); }
    colar(0);
    this.emMm(ctx, this.vista);
    this.pintarHelices(ctx);
    colar(1);
    this.emMm(ctx, this.vista);
    if (this.oscila()) this.pintarNucleo(ctx, 'evaporador');
    this.pintarParticulas(ctx);
    this.pintarCompressor(ctx);
    this.emMm(ctx, this.vista);
    this.pintarPecasVivas(ctx);
    this.pintarAlertas(ctx);
    this.pintarFoco(ctx);
    this.pintarTextos(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ── Camadas em cache ──

  private pintarAtras(ctx: Ctx2D): void {
    const piso = ctx.createLinearGradient(0, CHAO, 0, MUNDO.altura);
    piso.addColorStop(0, '#1e293b');
    piso.addColorStop(1, '#000000');
    ctx.fillStyle = piso;
    ctx.fillRect(-2000, CHAO, MUNDO.largura + 4000, MUNDO.altura - CHAO);
    const { evaporador: ev, condensador: co } = CORPO;
    ctx.drawImage(this.imagens.evapCorpo, ev.x, ev.y, ev.w, ev.h);
    ctx.drawImage(this.imagens.condCorpo, co.x, co.y, co.w, co.h);
  }

  private caminho(ctx: Ctx2D, trecho: Trecho): void {
    const pts = this.tracado.pontos.filter((p) => p.trecho === trecho);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  }

  private pintarTubo(ctx: Ctx2D, trecho: Trecho): void {
    const w = LARGURA_TUBO[trecho];
    this.caminho(ctx, trecho);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    if (trecho === 'evaporador' || trecho === 'condensador') {
      ctx.save();
      ctx.translate(5, 9);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = w + 8;
      ctx.stroke();
      ctx.restore();
    }
    for (const [cor, k] of [['#3f2517', 1], ['#a4643a', 0.94], ['#dca172', 0.82], ['#7a4529', 0.72]] as const) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = w * k;
      ctx.stroke();
    }
    this.pintarNucleo(ctx, trecho);
  }

  private pintarNucleo(ctx: Ctx2D, trecho: Trecho): void {
    const t = this.tab, id = TRECHOS.indexOf(trecho);
    ctx.lineWidth = LARGURA_TUBO[trecho] * NUCLEO;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    let cor = -1, i = t.trecho.indexOf(id);
    for (; i < t.n && t.trecho[i] === id; i++) {
      const c = indiceCorFluido(t.fase[i], t.titulo[i]);
      if (c !== cor) {
        if (cor >= 0) { ctx.lineTo(t.x[i], t.y[i]); ctx.stroke(); }
        ctx.beginPath();
        ctx.moveTo(t.x[i], t.y[i]);
        ctx.strokeStyle = PALETA.nucleo[c];
        cor = c;
      } else ctx.lineTo(t.x[i], t.y[i]);
    }
    if (cor >= 0) ctx.stroke();
  }

  private seta(ctx: Ctx2D, x: number, y: number, k: number): void {
    const t = this.tab;
    let m = 0, d = Infinity;
    for (let i = 0; i < t.n; i++) { const q = Math.hypot(t.x[i] - x, t.y[i] - y); if (q < d) { d = q; m = i; } }
    const dx = t.dx[m], dy = t.dy[m], px = t.x[m], py = t.y[m];
    ctx.beginPath();
    ctx.moveTo(px + dx * 18 * k, py + dy * 18 * k);
    ctx.lineTo(px - (dx * 15 - dy * 15) * k, py - (dy * 15 + dx * 15) * k);
    ctx.lineTo(px - (dx * 15 + dy * 15) * k, py - (dy * 15 - dx * 15) * k);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
  }

  private pintarFrente(ctx: Ctx2D): void {
    const { evaporador: ev, condensador: co } = CORPO, linha = this.linha!, e = this.cfg!.estado;
    ctx.drawImage(this.imagens.evapGrade, ev.x, ev.y, ev.w, ev.h);
    ctx.drawImage(this.imagens.condGrade, co.x, co.y, co.w, co.h);
    if (e.cenario.id === 'CONDENSADOR_SUJO') this.pintarSujeira(ctx);
    this.pintarTubosFinos(ctx);
    for (const t of ['succao', 'descarga', 'linha_liquido', 'linha_liquido_apos_filtro', 'linha_bifasica'] as const) this.pintarTubo(ctx, t);
    this.pintarTubo(ctx, 'evaporador');
    this.pintarTubo(ctx, 'condensador');
    if (e.efeitos.includes('geada_entrada_evaporador')) {
      const y = ALTURAS.evaporador[0];
      pintarGeadaNoTubo(ctx, [{ x: ev.x + ev.w, y }, { x: ev.x + 135, y }], 36, 1301);
    }
    if (e.efeitos.includes('geada_succao')) {
      pintarGeadaNoTubo(ctx, this.tracado.pontos.filter((q) => q.trecho === 'succao'), 40, 2203);
    }
    for (const ys of [ALTURAS.evaporador, ALTURAS.condensador]) {
      const c = ys === ALTURAS.evaporador ? ev : co;
      ys.forEach((y, i) => this.seta(ctx, c.x + c.w * (0.35 + 0.3 * (i % 2)), y, 0.6));
    }
    for (const p of this.hermetico ? SETAS_HERMETICO : SETAS_SEMI) this.seta(ctx, p.x, p.y, 0.8);
    if (this.tem('tanque_liquido')) this.pintarTanque(ctx, linha.nivelTanque ?? 0.6);
    if (this.tem('filtro_secador')) this.pecaFixa(ctx, 'filtro_secador');
    if (linha.geadaFiltro) {
      const f = PECAS.filtro_secador, x = f.x + f.w / 2;
      pintarGeadaNoTubo(ctx, [{ x, y: f.y + 24 }, { x, y: f.y + f.h - 24 }], f.w * 0.52, 4409);
    }
    if (this.tem('visor_liquido')) this.pecaFixa(ctx, 'visor_liquido');
    if (this.tem('solenoide')) this.pecaFixa(ctx, 'solenoide');
    this.pecaFixa(ctx, 'expansao');
    if (linha.expansao.cartucho) this.etiquetaOrificio(ctx, String(linha.expansao.cartucho));
    const b = PECAS.bulbo;
    caminhoRetArredondado(ctx, b.x + 1, b.y, 21, b.h, 10);
    ctx.fillStyle = '#c9a26b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#6b4a24';
    ctx.stroke();
    for (const id of ['pressostato_alta', 'pressostato_baixa'] as const) if (this.tem(id)) this.pintarPressostato(ctx, id);
    if (this.semi) {
      // O recorte deixa de fora o nome escrito ao lado: aqui ele é um rótulo de tamanho constante
      const c = expandir(CORPO.semi, 12);
      ctx.save();
      ctx.beginPath();
      ctx.rect(c.x, c.y, c.w, c.h);
      ctx.clip();
      this.noSemi(ctx);
      desenharCompressorFixo(ctx, this.semi);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-2000, CHAO);
    ctx.lineTo(MUNDO.largura + 2000, CHAO);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#475569';
    ctx.stroke();
  }

  private pintarSujeira(ctx: Ctx2D): void {
    const c = CORPO.condensador, r = aleatorio(4711);
    ctx.fillStyle = T.sujeira;
    for (let i = 0; i < 520; i++) {
      ctx.globalAlpha = 0.25 + 0.5 * r();
      ctx.beginPath();
      ctx.arc(c.x + 90 + r() * (c.w - 180), c.y + 40 + r() * (c.h - 80), 2 + r() * 7, 0, VOLTA);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Capilar do bulbo e, com equalização externa, o tubo até a sucção depois do bulbo. */
  private pintarTubosFinos(ctx: Ctx2D): void {
    const y = ALTURAS.evaporador[0];
    ctx.lineJoin = 'round';
    ctx.strokeStyle = T.tuboFino;
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (const [i, p] of [[2960, y - 55], [2960, 130], [2790, 130], [2790, 815], [172, 815], [172, 800]].entries()) (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1]);
    if (this.linha!.expansao.equalizacao === 'EXTERNAL') {
      for (const [i, p] of [[2925, y - 37], [2830, y - 37], [2830, Y_EQUALIZADOR], [200, Y_EQUALIZADOR]].entries()) (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0], p[1]);
    }
    ctx.stroke();
  }

  private pintarTanque(ctx: Ctx2D, nivel: number): void {
    const c = CORPO.tanque, vertical = (cores: readonly [number, string][], y0 = c.y, y1 = c.y + c.h) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      for (const [p, k] of cores) g.addColorStop(p, k);
      return g;
    };
    ctx.fillStyle = '#334155';
    for (const x of [c.x + 110, c.x + 390]) ctx.fillRect(x, c.y + c.h - 12, 40, CHAO - c.y - c.h + 12);
    caminhoRetArredondado(ctx, c.x, c.y, c.w, c.h, 78);
    ctx.fillStyle = vertical([[0, '#4b5563'], [0.25, '#cbd5e1'], [0.6, '#64748b'], [1, '#1f2937']]);
    ctx.fill();
    const j = ret(c.x + 32, c.y + 28, c.w - 64, c.h - 56);
    ctx.save();
    caminhoRetArredondado(ctx, j.x, j.y, j.w, j.h, 58);
    ctx.fillStyle = vertical([[0, '#3b2a22'], [1, '#8f6f5a']]);
    ctx.fill();
    ctx.clip();
    const y = j.y + j.h * (1 - nivel);
    ctx.fillStyle = PALETA.nucleo[COR.LIQUIDO_ALTA];
    ctx.fillRect(j.x, y, j.w, j.y + j.h - y);
    ctx.fillStyle = vertical([[0, 'rgba(255, 255, 255, 0.16)'], [1, 'rgba(0, 0, 0, 0.35)']], y, j.y + j.h);
    ctx.fillRect(j.x, y, j.w, j.y + j.h - y);
    ctx.fillStyle = '#fff';
    ctx.fillRect(j.x, y - 2.5, j.w, 5);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(c.x + 62, c.y + 16);
    ctx.lineTo(c.x + c.w - 62, c.y + 16);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  /** Leva o desenho de uma peça do simulador quadrado para o lugar e o tamanho dela aqui. */
  private naPeca(ctx: Ctx2D, id: 'filtro_secador' | 'visor_liquido' | 'solenoide' | 'expansao'): readonly [number, number, number, number] {
    const G = GEOMETRIA, xl = G.xEsquerda, k = (S: number) => S / LP;
    switch (id) {
      case 'filtro_secador': ctx.translate(3390, 1130); ctx.scale(k(1900), k(1900)); ctx.translate(-xl * LP, -G.yFiltro * LP); return [xl - 0.035, G.yFiltro - 0.043, 0.07, 0.086];
      case 'visor_liquido': ctx.translate(3390, 900); ctx.scale(k(1150), k(1150)); ctx.translate(-xl * LP, -G.yVisor * LP); return [xl - 0.035, G.yVisor - 0.026, 0.07, 0.052];
      case 'solenoide': ctx.translate(3390, 680); ctx.scale(k(1050), k(1050)); ctx.translate(-xl * LP, -G.ySolenoide * LP); return [xl - 0.07, G.ySolenoide - 0.03, 0.105, 0.06];
      case 'expansao': ctx.translate(2960, ALTURAS.evaporador[0]); ctx.rotate(Math.PI / 2); ctx.scale(k(1150), k(1150)); ctx.translate(-xl * LP, -G.yExpansao * LP); return [xl - 0.075, G.yExpansao - 0.04, 0.11, 0.08];
    }
  }

  private pecaFixa(ctx: Ctx2D, id: 'filtro_secador' | 'visor_liquido' | 'solenoide' | 'expansao'): void {
    ctx.save();
    const [x, y, w, h] = this.naPeca(ctx, id);
    ctx.beginPath();
    ctx.rect(x * LP, y * LP, w * LP, h * LP);
    ctx.clip();
    desenharPecas(ctx, LP, { ...this.linha!, geadaFiltro: false }, T, PALETA);
    ctx.restore();
  }

  private etiquetaOrificio(ctx: Ctx2D, texto: string): void {
    const y = ALTURAS.evaporador[0];
    caminhoRetArredondado(ctx, 2938, y - 17, 46, 34, 7);
    ctx.fillStyle = '#0b0f16';
    ctx.fill();
    ctx.font = `700 ${texto.length > 2 ? 22 : 30}px 'Atkinson Hyperlegible Next Variable', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(texto, 2961, y + 1);
  }

  private pintarPressostato(ctx: Ctx2D, id: 'pressostato_alta' | 'pressostato_baixa'): void {
    const c = PECAS[id], tomada = tomadaDoPressostato(id, this.hermetico);
    ctx.beginPath();
    tomada.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = T.tuboFino;
    ctx.lineWidth = 7;
    ctx.stroke();
    const g = ctx.createLinearGradient(c.x, 0, c.x + c.w, 0);
    g.addColorStop(0, '#475569'); g.addColorStop(0.35, '#cbd5e1'); g.addColorStop(1, '#334155');
    caminhoRetArredondado(ctx, c.x, c.y, c.w, c.h, 9);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
    ctx.font = '800 38px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(id === 'pressostato_alta' ? 'A' : 'B', c.x + c.w / 2, c.y + c.h / 2 + 2);
  }

  private noSemi(ctx: Ctx2D): void {
    const c = CORPO.semi, k = c.h / 0.14 / LP;
    ctx.translate(EIXO_COMPRESSOR, c.y + c.h / 2);
    ctx.scale(k, k);
    ctx.translate(-GEOMETRIA.xDireita * LP, -0.5 * LP);
  }

  // ── A cada quadro ──

  private visivel(c: Retangulo): boolean {
    const e = this.escala, mw = this.w / e / 2, mh = this.h / e / 2, v = this.vista;
    return c.x < v.cx + mw && c.x + c.w > v.cx - mw && c.y < v.cy + mh && c.y + c.h > v.cy - mh;
  }

  private pintarHelices(ctx: Ctx2D): void {
    const parado = this.cfg!.estado.cenario.id === 'CONDENSADOR_SUJO';
    const girar = (img: CanvasImageSource, cs: readonly Ponto[], d: number, sentido: number, ang: number) => {
      const lado = d * 1.02;
      cs.forEach((p, i) => {
        if (!this.visivel(ret(p.x - lado / 2, p.y - lado / 2, lado, lado))) return;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang * sentido + i * 0.5);
        ctx.drawImage(img, -lado / 2, -lado / 2, lado, lado);
        ctx.restore();
      });
    };
    girar(this.imagens.evapHelice, CENTROS_VENTILADOR.evaporador, 457, -1, this.anguloHelice);
    girar(this.imagens.condHelice, CENTROS_VENTILADOR.condensador, 450, 1, parado ? 0.3 : this.anguloHelice);
  }

  /** Bolhas onde o líquido é contínuo, gotas onde é o vapor, e traços no sentido do fluxo. Ilustrativas. */
  private pintarParticulas(ctx: Ctx2D): void {
    const t = this.tab, p = this.particulas, e = this.escala, v = this.vista, mw = this.w / e / 2 + 20, mh = this.h / e / 2 + 20;
    const traco = new Path2D(), bolha = new Path2D(), gota = new Path2D();
    let corGota = COR.LIQUIDO_ALTA;
    proxima: for (let i = 0; i < p.length; i++) {
      const k = Math.min(t.n - 1, (p[i] / PASSO) | 0), x = t.x[k] + t.dx[k] * (p[i] - (k + 0.5) * PASSO), y = t.y[k] + t.dy[k] * (p[i] - (k + 0.5) * PASSO);
      if (x < v.cx - mw || x > v.cx + mw || y < v.cy - mh || y > v.cy + mh) continue;
      for (const m of this.mascaras) if (x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h) continue proxima;
      const fase = t.fase[k], fv = fracaoVaporVisual(fase, t.titulo[k]), vapor = continuidadeVapor(fase, t.titulo[k]) > 0.5, ehVapor = this.limiar[i] < fv;
      const d = this.desvio[i] * LARGURA_TUBO[TRECHOS[t.trecho[k]]] * 0.17, px = x - t.dy[k] * d, py = y + t.dx[k] * d;
      if (!vapor && ehVapor) {
        const r = 3 + 4 * ((i * 0.37) % 1);
        bolha.moveTo(px + r, py);
        bolha.arc(px, py, r, 0, VOLTA);
      } else if (vapor && !ehVapor) {
        const r = 2.5 + 2.5 * ((i * 0.53) % 1);
        gota.moveTo(px + r, py);
        gota.arc(px, py, r, 0, VOLTA);
        corGota = corParcelaLiquido(fase);
      } else {
        const c = vapor ? 13 : 7;
        traco.moveTo(px - t.dx[k] * c, py - t.dy[k] * c);
        traco.lineTo(px + t.dx[k] * c, py + t.dy[k] * c);
      }
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 4;
    ctx.stroke(traco);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.fill(bolha);
    ctx.fillStyle = PALETA.particula[corGota];
    ctx.fill(gota);
  }

  private pintarCompressor(ctx: Ctx2D): void {
    if (this.semi) {
      ctx.save();
      this.noSemi(ctx);
      desenharCompressorMovel(ctx, this.semi, this.relogio.angulo / VOLTA / this.semi.plano.frequencia);
      ctx.restore();
      return;
    }
    const c = CORPO.hermetico;
    if (!this.visivel(expandir(c, 60))) return;
    const m = this.mecanismo;
    if (m && !m.perdido) {
      const e = this.escala;
      m.gas = this.gas;
      m.oleo = this.oleo;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      m.desenhar(ctx, this.w / 2 + (EIXO_COMPRESSOR - this.vista.cx) * e, this.h / 2 + (CHAO - this.vista.cy) * e, e, this.w, this.h);
      this.emMm(ctx, this.vista);
    } else ctx.drawImage(this.imagens.parado, EIXO_COMPRESSOR - 171.5, CHAO - 416, 343, 416);
    this.pintarConexoes(ctx);
  }

  /** Luvas de latão entre o tubo de cobre e as conexões da carcaça. */
  private pintarConexoes(ctx: Ctx2D): void {
    const luva = (x0: number, x1: number, y: number, a: number, b: number) => {
      const g = ctx.createLinearGradient(0, y - a, 0, y + a);
      g.addColorStop(0, '#8a7440'); g.addColorStop(0.35, '#e8d49a'); g.addColorStop(1, '#6b5828');
      ctx.beginPath();
      ctx.moveTo(x0, y - a); ctx.lineTo(x1, y - b); ctx.lineTo(x1, y + b); ctx.lineTo(x0, y + a);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    };
    const { succao: s, descarga: d } = CONEXAO;
    luva(s.x + 4, s.x - 18, s.y, 20, 20);
    luva(d.x - 4, d.x + 16, d.y, 20, 18);
  }

  private pintarPecasVivas(ctx: Ctx2D): void {
    const linha = this.linha!;
    if (this.visivel(PECAS.expansao)) {
      ctx.save();
      this.naPeca(ctx, 'expansao');
      desenharVETMovel(ctx, LP, { ...linha.expansao, bulbo: null }, T, PALETA, aberturaVET(this.cfg!.estado.cenario, this.tempo));
      ctx.restore();
      if (linha.expansao.cartucho) this.etiquetaOrificio(ctx, String(linha.expansao.cartucho));
    }
    if (linha.visor?.bolhas && this.visivel(PECAS.visor_liquido)) {
      ctx.save();
      this.naPeca(ctx, 'visor_liquido');
      desenharBolhasVisor(ctx, LP, linha, T, this.tempo);
      ctx.restore();
    }
  }

  private pintarAlertas(ctx: Ctx2D): void {
    const z = Math.max(1, this.vista.zoom ** 0.6);
    for (const a of this.alertas) {
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.setLineDash(a.traco.map((v) => v / z));
      ctx.lineDashOffset = -this.tempo * a.velocidade;
      ctx.strokeStyle = a.cor;
      ctx.lineWidth = a.largura / z;
      for (const c of a.caixas) { caminhoRetArredondado(ctx, c.x, c.y, c.w, c.h, 22); ctx.stroke(); }
      ctx.setLineDash([]);
      const c = a.caixas[0], x = c.x + c.w, y = c.y, r = 30 / z;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, VOLTA);
      ctx.fillStyle = a.cor;
      ctx.fill();
      ctx.lineWidth = 5 / z;
      ctx.strokeStyle = '#000';
      ctx.stroke();
      ctx.font = `800 ${46 / z}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = a.corSelo;
      ctx.fillText('!', x, y + 2 / z);
      ctx.restore();
    }
  }

  private pintarFoco(ctx: Ctx2D): void {
    if (!this.foco) return;
    const c = expandir(this.foco, 14), e = this.escala;
    caminhoRetArredondado(ctx, c.x, c.y, c.w, c.h, 18);
    ctx.lineWidth = (2.5 * this.dpr) / e;
    ctx.strokeStyle = T.foco.cor;
    ctx.stroke();
  }

  /** Textos e sondas ficam do mesmo tamanho na tela em qualquer zoom. */
  private pintarTextos(ctx: Ctx2D): void {
    const z = this.vista.zoom, tam = 50 / z;
    const letra = (k: number, peso: number) => `${peso} ${tam * k}px 'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible Next', system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const s of this.sondas) {
      if (!this.visivel(ret(s.etiqueta.x - 90, s.etiqueta.y - 90, 180, 180)) && !s.contatos.some((c) => this.visivel(ret(c.x, c.y, 1, 1)))) continue;
      ctx.beginPath();
      const [a, b] = s.contatos;
      if (b) {
        // ΔT: colchete entre a entrada e a saída do filtro
        const x = a.x - 92;
        ctx.moveTo(a.x, a.y); ctx.lineTo(x, a.y); ctx.lineTo(x, b.y); ctx.lineTo(b.x, b.y);
        ctx.moveTo(x, b.y); ctx.lineTo(s.etiqueta.x, s.etiqueta.y);
      } else { ctx.moveTo(a.x, a.y); ctx.lineTo(s.etiqueta.x, s.etiqueta.y); }
      ctx.lineWidth = 6 / z;
      ctx.strokeStyle = T.sonda.pino;
      ctx.stroke();
      for (const c of s.contatos) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 14 / z, 0, VOLTA);
        ctx.fillStyle = T.sonda.pino;
        ctx.fill();
        ctx.lineWidth = 6 / z;
        ctx.strokeStyle = '#000';
        ctx.stroke();
      }
      ctx.font = letra(0.96, 700);
      ctx.textAlign = 'center';
      const lw = ctx.measureText(s.texto).width + 44 / z, lh = 70 / z;
      caminhoRetArredondado(ctx, s.etiqueta.x - lw / 2, s.etiqueta.y - lh / 2, lw, lh, lh / 2);
      ctx.fillStyle = T.sonda.etiqueta;
      ctx.fill();
      ctx.fillStyle = T.sonda.texto;
      ctx.fillText(s.texto, s.etiqueta.x, s.etiqueta.y + 2 / z);
    }
    ctx.strokeStyle = '#000';
    for (const r of this.rotulos) {
      if (!this.visivel(ret(r.x - 700, r.y - 40, 1400, 80)) || (z > 1.6 && r.texto === 'Compressor')) continue;
      ctx.lineWidth = 10 / z;
      ctx.font = letra(r.k, 600);
      const espaco = tam * 0.3, w1 = ctx.measureText(r.texto).width;
      ctx.font = letra(r.k, 500);
      const w2 = r.medida ? ctx.measureText(r.medida).width + espaco : 0;
      const x = r.lado === 'left' ? r.x : r.lado === 'right' ? r.x - w1 - w2 : r.x - (w1 + w2) / 2;
      ctx.textAlign = 'left';
      ctx.font = letra(r.k, 600);
      ctx.strokeText(r.texto, x, r.y);
      ctx.fillStyle = T.texto;
      ctx.fillText(r.texto, x, r.y);
      if (!r.medida) continue;
      ctx.font = letra(r.k, 500);
      ctx.strokeText(r.medida, x + w1 + espaco, r.y);
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(r.medida, x + w1 + espaco, r.y);
    }
    if (z < 1.05) this.pintarRegua(ctx, letra(0.9, 600));
    if (this.nomes && this.hermetico && this.mecanismo && z > 1.6) this.pintarNomes(ctx, letra(0.86, 700), tam);
  }

  private pintarRegua(ctx: Ctx2D, f: string): void {
    const y = 1586;
    ctx.beginPath();
    ctx.moveTo(110, y - 16); ctx.lineTo(110, y + 16);
    ctx.moveTo(110, y); ctx.lineTo(1110, y);
    ctx.moveTo(1110, y - 16); ctx.lineTo(1110, y + 16);
    ctx.lineWidth = 6;
    ctx.strokeStyle = T.texto;
    ctx.stroke();
    ctx.font = f;
    ctx.textAlign = 'left';
    ctx.fillStyle = T.texto;
    ctx.fillText('1 metro', 1135, y);
  }

  private pintarNomes(ctx: Ctx2D, f: string, tam: number): void {
    const z = this.vista.zoom;
    ctx.save();
    ctx.font = f;
    ctx.textAlign = 'center';
    for (const [nome, px, ph, x, h] of NOMES_PECAS) {
      const ax = EIXO_COMPRESSOR + px, ay = CHAO - ph, bx = EIXO_COMPRESSOR + x, by = CHAO - h, w = ctx.measureText(nome).width + tam;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5 / z;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ax, ay, 11 / z, 0, VOLTA);
      ctx.fillStyle = '#fff';
      ctx.fill();
      caminhoRetArredondado(ctx, bx - w / 2, by - tam * 0.75, w, tam * 1.5, tam * 0.4);
      ctx.fillStyle = 'rgba(11, 17, 27, 0.93)';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillText(nome, bx, by);
    }
    ctx.restore();
  }
}

/** Medidas mostradas na ficha "Tamanhos" da tela cheia. */
export const TABELA_MEDIDAS = Object.freeze(Object.values(MEDIDAS));
