/**
 * Compressor hermético em corte, com cada peça como elemento próprio posicionado a cada quadro pelo ângulo do
 * virabrequim (docs/simulador-vulkan/26 §11). Desenha num canvas WebGL2 à parte e copia para a tela do circuito,
 * então continua o mesmo mecanismo na vista inteira e aproximada.
 */
import {
  ALTURA_CILINDRO as HC, BIELA, CABECA, DIAGONAL as K, FACE, RAIO as R, Relogio, VOLTA, degrau, faseDe, leitura, limitar, pino,
} from './cinematica';
import {
  DESCARGA_1, DESCARGA_2, SUCCAO_DIRETA, SUCCAO_MOTOR, TUBO, largura, pontoEm, type Percurso, type PontoPercurso,
} from './percursos';
import { F_COR, F_FACE, F_PONTO, F_QUADRO, F_TUBO, V_FACE, V_PONTO, V_QUADRO } from './sombreadores';
import { hexParaRgb } from '../../canvas/SimulatorColorTokens';

/** Espaço da imagem do corpo, em mm: x de −190 a 190, altura de −13 a 427. */
export const QUADRO = Object.freeze({ x: 190, baixo: -13, alto: 427 });
/** Mais que isto não ajuda a imagem e pesa no celular (pixels por lado). */
const LADO_MAXIMO = 1800;

type Cor = readonly [number, number, number];
const cor = (h: string): Cor => { const [r, g, b] = hexParaRgb(h); return [r / 255, g / 255, b / 255]; };
const misturar = (a: Cor, b: Cor, k: number): Cor => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const BRANCO: Cor = [1, 1, 1];

export type NomeImagem = 'fundo' | 'giro' | 'barra' | 'p1a' | 'p1b' | 'p2a' | 'p2b' | 'b1cabeca' | 'b1haste' | 'b2cabeca' | 'b2haste' | 'm1' | 'm2';
export type Imagens = Readonly<Record<NomeImagem, string>>;

export interface CoresGas { readonly succao: string; readonly compressao: string; readonly descarga: string }

interface Programa { readonly p: WebGLProgram; readonly u: Record<string, WebGLUniformLocation | null> }

/** Vértices ou partículas do quadro, num buffer que só cresce quando falta espaço. */
class Lote {
  dados = new Float32Array(8192);
  n = 0;
  por(...v: number[]): void {
    if (this.n + v.length > this.dados.length) {
      const maior = new Float32Array(this.dados.length * 2);
      maior.set(this.dados);
      this.dados = maior;
    }
    for (let i = 0; i < v.length; i++) this.dados[this.n++] = v[i];
  }
}

interface PontoFace { readonly x: number; readonly y: number; readonly nx: number; readonly ny: number }

function arco(cx: number, cy: number, r: number, a0: number, a1: number, n: number): PontoFace[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) };
  });
}
function plano(a: PontoFace, b: PontoFace): PontoFace[] {
  const l = Math.hypot(b.x - a.x, b.y - a.y), nx = (b.y - a.y) / l, ny = -(b.x - a.x) / l;
  return [{ ...a, nx, ny }, { ...b, nx, ny }];
}
const BRACO = [...arco(0, 0, 19, 90, 270, 18), ...arco(R, 0, 17, -90, 90, 18)];
const ARCO_CONTRAPESO = arco(0, 0, 45, 115, 245, 26);
const G85 = (85 * Math.PI) / 180;
const P85: PontoFace = { x: 16 * Math.cos(G85), y: 16 * Math.sin(G85), nx: 0, ny: 0 }, P275: PontoFace = { ...P85, y: -P85.y };
const CONTRAPESO = [ARCO_CONTRAPESO, plano(P85, ARCO_CONTRAPESO[0]), plano(ARCO_CONTRAPESO[26], P275), plano(P275, P85)];

const reta = (a: number, b: number, h: number): Percurso => {
  const n = 24;
  return {
    pontos: Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, h]),
    acumulado: Array.from({ length: n + 1 }, (_, i) => (Math.abs(b - a) * i) / n), total: Math.abs(b - a),
  };
};
const ENTRADA = reta(-173, -112, 265), SAIDA = reta(126, 173, 74);

type TipoGas = 'succao' | 'descarga' | 'tubo';
interface Particula {
  readonly c: Percurso; readonly largura: (s: number) => number; readonly tipo: TipoGas;
  s: number; desvio: number; ritmo: number; giro: number;
}
/** Moléculas acompanhadas em cada cilindro por ciclo. */
const MOLECULAS = 44;
/** Recortes das máscaras: conjunto girante, bielas (girante também) e cilindros. */
const M_GIRO = [1, 0, 0, 0], M_BIELA = [1, 1, 0, 0], M_CILINDRO = [0, 0, 1, 0], M_NADA = [0, 0, 0, 0];

async function abrirImagem(url: string): Promise<ImageBitmap> {
  const e = new Image();
  e.src = url;
  await e.decode();
  return createImageBitmap(e, { premultiplyAlpha: 'premultiply' });
}

export class MecanismoMtz80 {
  readonly relogio = new Relogio();
  gas = true;
  oleo = true;
  /** O aparelho perdeu o contexto gráfico: quem chama mostra a imagem parada. */
  perdido = false;

  private readonly cv: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly programas: Record<string, Programa> = {};
  private readonly texturas: Partial<Record<NomeImagem, WebGLTexture>> = {};
  private readonly vq: WebGLVertexArrayObject;
  private readonly vf: WebGLVertexArrayObject;
  private readonly vp: WebGLVertexArrayObject;
  private readonly bf: WebGLBuffer;
  private readonly bp: WebGLBuffer;
  private readonly faces = new Lote();
  private readonly pontos = new Lote();
  private readonly gases: Particula[] = [];
  private readonly gotas = Array.from({ length: 14 }, (_, i) => ({ k: i / 14, a: Math.random() * VOLTA, v: 0.8 + Math.random() * 0.5 }));
  private readonly bolhas = Array.from({ length: 12 }, () => ({ x: (Math.random() * 2 - 1) * 90, h: 20 + Math.random() * 40, r: 0.5 + Math.random() * 0.8 }));
  private readonly pp: PontoPercurso = { x: 0, y: 0, dx: 0, dy: 0 };
  private readonly uV = new Float32Array(4);
  private avanco = 0;
  private baixa: Cor = cor('#67E8F9');
  private alta: Cor = cor('#FB923C');
  private meio: Cor = cor('#C084FC');

  private constructor() {
    this.cv = document.createElement('canvas');
    this.cv.width = this.cv.height = 1;
    const gl = this.cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('sem WebGL2');
    this.gl = gl;
    this.cv.addEventListener('webglcontextlost', () => { this.perdido = true; });
    for (const k of Object.keys(F_QUADRO)) this.programas[k] = this.programa(V_QUADRO, F_QUADRO[k]);
    this.programas.face = this.programa(V_FACE, F_FACE);
    this.programas.cor = this.programa(V_FACE, F_COR);
    this.programas.tubo = this.programa(V_FACE, F_TUBO);
    this.programas.ponto = this.programa(V_PONTO, F_PONTO);
    const bq = gl.createBuffer()!;
    this.bf = gl.createBuffer()!;
    this.bp = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, bq);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.vq = gl.createVertexArray()!;
    gl.bindVertexArray(this.vq);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vf = gl.createVertexArray()!;
    gl.bindVertexArray(this.vf);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bf);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    }
    this.vp = gl.createVertexArray()!;
    gl.bindVertexArray(this.vp);
    gl.bindBuffer(gl.ARRAY_BUFFER, bq);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bp);
    for (const i of [1, 2, 3]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, (i - 1) * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    this.semearGas();
  }

  /** Abre as imagens e prepara a placa de vídeo. Rejeita sem WebGL2. */
  static async criar(imagens: Imagens): Promise<MecanismoMtz80> {
    const m = new MecanismoMtz80();
    try {
      await Promise.all((Object.keys(imagens) as NomeImagem[]).map(async (k) => m.textura(k, await abrirImagem(imagens[k]))));
    } catch (e) {
      m.liberar();
      throw e;
    }
    return m;
  }

  definirCores(c: CoresGas): void {
    this.baixa = cor(c.succao);
    this.meio = cor(c.compressao);
    this.alta = cor(c.descarga);
  }

  liberar(): void {
    this.perdido = true;
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.cv.width = this.cv.height = 1;
  }

  private programa(vs: string, fs: string): Programa {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const h = gl.createShader(t)!;
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'sombreador');
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    const u: Programa['u'] = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!.name; u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }

  private textura(nome: NomeImagem, b: ImageBitmap): void {
    const gl = this.gl, t = gl.createTexture()!;
    this.texturas[nome] = t;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    b.close();
  }

  private semearGas(): void {
    const por = (c: Percurso, n: number, l: (s: number) => number, tipo: TipoGas) => {
      for (let i = 0; i < n; i++) {
        this.gases.push({ c, largura: l, tipo, s: Math.random() * c.total, desvio: Math.random() * 2 - 1, ritmo: 0.75 + Math.random() * 0.5, giro: Math.random() * 100 });
      }
    };
    por(SUCCAO_DIRETA, 46, largura.direta, 'succao');
    por(SUCCAO_MOTOR, 104, largura.motor, 'succao');
    por(DESCARGA_1, 16, largura.descarga1, 'descarga');
    por(DESCARGA_2, 16, largura.descarga2, 'descarga');
    por(TUBO.cilindro1, 24, largura.tubo, 'tubo');
    por(TUBO.cilindro2, 13, largura.tubo, 'tubo');
    por(TUBO.desce, 40, largura.tubo, 'tubo');
    por(TUBO.sai, 26, largura.saida, 'tubo');
  }

  /** Avança dt segundos. */
  avancar(dt: number): void {
    if (dt <= 0) return;
    const r = this.relogio;
    r.avancar(dt);
    const v = Math.min(330, 78 * r.rps ** 0.8) * dt;
    this.avanco += v * 1.5;
    const pulsoAlta = 1 + 0.35 * Math.sin(2 * r.angulo), pulsoBaixa = 1 + 0.25 * Math.sin(2 * r.angulo + 2);
    for (const p of this.gases) {
      p.s += v * p.ritmo * (p.tipo === 'succao' ? pulsoBaixa : pulsoAlta) * (p.tipo === 'tubo' ? 1.7 : 1.1);
      if (p.s > p.c.total) {
        p.s -= p.c.total;
        p.desvio = Math.random() * 2 - 1;
        p.ritmo = 0.75 + Math.random() * 0.5;
        p.giro = Math.random() * 100;
      }
    }
    for (const g of this.gotas) {
      g.k += dt * 1.6 * r.vivo * g.v;
      if (g.k > 1) { g.k = 0; g.a = Math.random() * VOLTA; g.v = 0.7 + Math.random() * 0.6; }
    }
    for (const b of this.bolhas) {
      b.h += dt * 7 * r.vivo * (0.5 + b.r);
      if (b.h > 62) { b.h = 22 + Math.random() * 10; b.x = (Math.random() * 2 - 1) * 90; b.r = 0.5 + Math.random() * 0.8; }
    }
  }

  // ── Peças básicas do quadro ──

  private usar(n: string): Programa {
    const p = this.programas[n], gl = this.gl;
    gl.useProgram(p.p);
    gl.uniform4fv(p.u.uV, this.uV);
    if (p.u.uT) gl.uniform1f(p.u.uT, this.relogio.tempo);
    return p;
  }

  private ligar(p: Programa, u: string, t: NomeImagem, i: number): void {
    if (!p.u[u]) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.texturas[t]!);
    gl.uniform1i(p.u[u], i);
  }

  private quadro(p: Programa, x0: number, h0: number, x1: number, h1: number, mascara: readonly number[] = M_NADA): void {
    const gl = this.gl;
    gl.uniform4f(p.u.uR, x0, h0, x1, h1);
    if (p.u.uM) gl.uniform4fv(p.u.uM, mascara as number[]);
    this.ligar(p, 'm1', 'm1', 2);
    this.ligar(p, 'm2', 'm2', 3);
    gl.bindVertexArray(this.vq);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private imagem(a: NomeImagem, x0: number, h0: number, x1: number, h1: number, mascara = M_NADA, b = a, k = 0): void {
    const p = this.usar('img');
    this.ligar(p, 'a', a, 0);
    this.ligar(p, 'b', b, 1);
    this.gl.uniform1f(p.u.k, k);
    this.gl.uniform1f(p.u.luz, 1);
    this.quadro(p, x0, h0, x1, h1, mascara);
  }

  private lancarFaces(n: string, preparar?: (p: Programa) => void): void {
    const gl = this.gl, l = this.faces;
    if (l.n === 0) return;
    const p = this.usar(n);
    preparar?.(p);
    gl.bindVertexArray(this.vf);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bf);
    gl.bufferData(gl.ARRAY_BUFFER, l.dados, gl.DYNAMIC_DRAW, 0, l.n);
    gl.drawArrays(gl.TRIANGLES, 0, l.n / 8);
    l.n = 0;
  }

  private lancarPontos(): void {
    const gl = this.gl, l = this.pontos;
    if (l.n === 0) return;
    this.usar('ponto');
    gl.bindVertexArray(this.vp);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bp);
    gl.bufferData(gl.ARRAY_BUFFER, l.dados, gl.DYNAMIC_DRAW, 0, l.n);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n / 12);
    l.n = 0;
  }

  private ponto(x: number, y: number, angulo: number, comp: number, larg: number, c: Cor, alfa: number): void {
    if (alfa > 0.004) this.pontos.por(x, y, 0, 0, angulo, comp, larg, 0, c[0], c[1], c[2], alfa);
  }

  private retangulo(x0: number, h0: number, x1: number, h1: number, a: readonly number[], b = a): void {
    const v = (x: number, h: number, c: readonly number[]) => this.faces.por(x, h, 0, 0, c[0], c[1], c[2], c[3]);
    v(x0, h0, a); v(x1, h0, a); v(x1, h1, b); v(x0, h0, a); v(x1, h1, b); v(x0, h1, b);
  }

  /** Lateral de um prisma que gira: só as faces voltadas para quem olha, com a luz tirada da normal. */
  private lateral(l: readonly PontoFace[], a: number, h0: number, h1: number, raio: number): void {
    const c = Math.cos(a), s = Math.sin(a);
    const g = l.map((p) => {
      const x = p.x * c - p.y * s, y = p.x * s + p.y * c, nx = p.nx * c - p.ny * s, ny = p.nx * s + p.ny * c;
      return { x: K * (y - x), d: K * (x + y), n: K * (ny - nx), z: K * (nx + ny) };
    });
    const v = (e: (typeof g)[number], h: number) => this.faces.por(e.x, h, 0, 0,
      (Math.abs(e.n) < 0.5 ? e.n : Math.sign(e.n) * (0.5 + (Math.abs(e.n) - 0.5) * 0.16)) * raio, h,
      (0.62 + 0.38 * degrau(-40, 30, e.d)) * (0.42 + 0.58 * limitar(e.z * 1.35)), 1);
    for (let i = 0; i + 1 < g.length; i++) {
      const p = g[i], q = g[i + 1];
      if (p.z + q.z <= 0.001) continue;
      v(p, h0); v(q, h0); v(q, h1); v(p, h0); v(q, h1); v(p, h1);
    }
  }

  private tubo(c: Percurso, raio: (s: number) => number, alfa: (s: number) => number): void {
    const e = (j: number) => {
      const p = c.pontos[Math.max(0, j - 1)], q = c.pontos[Math.min(c.pontos.length - 1, j + 1)];
      const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = raio(c.acumulado[j]);
      const nx = (-(q[1] - p[1]) / n) * w, ny = ((q[0] - p[0]) / n) * w, o = c.pontos[j];
      return [o[0] + nx, o[1] + ny, o[0] - nx, o[1] - ny, c.acumulado[j], alfa(c.acumulado[j])];
    };
    const v = (E: number[], l: number) => this.faces.por(E[l > 0 ? 0 : 2], E[l > 0 ? 1 : 3], 0, 0, l, E[4], E[5], 1);
    let a = e(0);
    for (let i = 0; i + 1 < c.pontos.length; i++) {
      const b = e(i + 1);
      v(a, 1); v(a, -1); v(b, -1); v(a, 1); v(b, -1); v(b, 1);
      a = b;
    }
  }

  private corGas(f: number): Cor {
    if (f < 0.5) return misturar(this.alta, this.baixa, degrau(0, 0.06, f));
    if (f < 0.75) return misturar(this.baixa, this.meio, degrau(0.52, 0.75, f));
    return misturar(this.meio, this.alta, degrau(0.75, 0.86, f));
  }

  // ── Quadro ──

  /**
   * Desenha no contexto 2D, com o eixo em (ox, base) pixels da tela e `escala` pixels por milímetro.
   * `ctx` precisa estar sem transformação.
   */
  desenhar(ctx: CanvasRenderingContext2D, ox: number, base: number, escala: number, telaW: number, telaH: number): void {
    if (this.perdido) return;
    const x0 = Math.max(0, Math.floor(ox - QUADRO.x * escala)), x1 = Math.min(telaW, Math.ceil(ox + QUADRO.x * escala));
    const y0 = Math.max(0, Math.floor(base - QUADRO.alto * escala)), y1 = Math.min(telaH, Math.ceil(base - QUADRO.baixo * escala));
    if (x1 <= x0 || y1 <= y0) return;
    // Acima do limite, desenha menor e estica: a nitidez extra não aparece, o custo sim
    const f = Math.min(1, LADO_MAXIMO / Math.max(x1 - x0, y1 - y0));
    const w = Math.max(1, Math.round((x1 - x0) * f)), h = Math.max(1, Math.round((y1 - y0) * f)), esc = escala * f, gl = this.gl;
    // O canvas só cresce: trocar de tamanho a cada quadro do zoom custaria mais que o desenho
    if (this.cv.width < w || this.cv.height < h) {
      this.cv.width = Math.min(LADO_MAXIMO, Math.max(this.cv.width, Math.ceil(w * 1.25)));
      this.cv.height = Math.min(LADO_MAXIMO, Math.max(this.cv.height, Math.ceil(h * 1.25)));
    }
    const topo = this.cv.height - h;
    gl.viewport(0, topo, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, topo, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.uV[0] = (2 * esc) / w;
    this.uV[1] = (2 * esc) / h;
    this.uV[2] = ((ox - x0) * f * 2) / w - 1;
    this.uV[3] = 1 - ((base - y0) * f * 2) / h;
    const minimo = 1.15 / esc;
    this.imagem('fundo', -QUADRO.x, QUADRO.baixo, QUADRO.x, QUADRO.alto);
    if (this.gas) {
      const p = this.usar('nevoa');
      gl.uniform3fv(p.u.cg, this.baixa as unknown as number[]);
      this.quadro(p, -145, 0, 145, 420);
    }
    this.conjuntoGirante();
    if (this.oleo) this.desenharOleo(minimo);
    for (const i of [0, 1]) this.cilindro(i);
    if (this.gas) this.desenharGas(minimo);
    if (this.oleo) this.respingos(minimo);
    ctx.drawImage(this.cv, 0, 0, w, h, x0, y0, x1 - x0, y1 - y0);
  }

  private conjuntoGirante(): void {
    const ang = this.relogio.angulo, cc = Math.cos(ang), ss = Math.sin(ang), xm = K * (R * ss - R * cc);
    const borrado = degrau(0.15, 0.9, this.relogio.passo), gl = this.gl;
    const giro = (a: number, b: number, r: number) => {
      const p = this.usar('giro');
      this.ligar(p, 'a', 'giro', 0);
      this.ligar(p, 'b', 'barra', 1);
      gl.uniform1f(p.u.ang, ang % (VOLTA * 1000));
      gl.uniform1f(p.u.bor, borrado);
      gl.uniform1f(p.u.uO, this.oleo ? 1 : 0);
      this.quadro(p, -r, a, r, b, M_GIRO);
    };
    const faces = () => this.lancarFaces('face', (p) => {
      this.ligar(p, 'a', 'giro', 0);
      this.ligar(p, 'm1', 'm1', 2);
      gl.uniform4fv(p.u.uM, M_GIRO);
    });
    giro(17, 81, 17.2);
    giro(126, 144, 14.2);
    giro(157, 304, 36);
    const eixo = () => {
      const v = (x: number, h: number) => this.faces.por(x, h, 0, 0, x, 165, 0.9, 1);
      for (let i = 0; i < 16; i++) {
        const a = -12.5 + (25 * i) / 16, b = a + 25 / 16;
        v(a, 144); v(b, 144); v(b, 157); v(a, 144); v(b, 157); v(a, 157);
      }
    };
    const contrapesoNaFrente = cc + ss < 0;
    if (contrapesoNaFrente) eixo();
    for (const l of CONTRAPESO) this.lateral(l, ang, 144, 157, 44);
    if (!contrapesoNaFrente) eixo();
    faces();
    // Moente
    const luz = 0.8 + 0.2 * degrau(-17, 17, K * R * (cc + ss)), a = xm - 13.5, b = xm + 13.5;
    const v = (x: number, h: number, x2: number) => this.faces.por(x, h, 0, 0, x2, h, luz, 1);
    v(a, 88, -13.4); v(b, 88, 13.4); v(b, 120, 13.4); v(a, 88, -13.4); v(b, 120, 13.4); v(a, 120, -13.4);
    this.lateral(BRACO, ang, 81, 88.5, 34);
    this.lateral(BRACO, ang, 119.5, 126, 34);
    faces();
    // Bielas: a cabeça acompanha o moente; a haste liga o moente ao pino
    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1, k = (s * K * pino(i, ang) - xm) / (K * BIELA), hc = HC[i], r0 = i ? 11 : -42, r1 = i ? 42 : -11;
      this.imagem(i ? 'b2haste' : 'b1haste', xm + r0 * k * s, hc - 9, xm + r1 * k * s, hc + 9, M_BIELA);
      this.imagem(i ? 'b2cabeca' : 'b1cabeca', xm - 21, hc - 9, xm + 21, hc + 9, M_BIELA);
    }
  }

  private desenharOleo(minimo: number): void {
    const p = this.usar('oleo');
    this.gl.uniform1f(p.u.amp, 0.35 + 0.9 * limitar(this.relogio.rps / 3));
    this.quadro(p, -132, 12, 132, 67);
    for (const b of this.bolhas) {
      const x = Math.abs(b.x), r = Math.max(b.r, minimo * 0.7);
      if (x > 36) this.ponto(b.x, b.h, 0, r, r, [1, 0.93, 0.6], 0.55 * degrau(62, 58, b.h) * degrau(20 + x * 0.1, 34 + x * 0.1, b.h));
    }
    this.lancarPontos();
  }

  /** Pistão, gás na câmara e válvulas anelares (curso ampliado para ser visto: ilustrativo). */
  private cilindro(i: number): void {
    const gl = this.gl, ang = this.relogio.angulo, s = i ? 1 : -1, x = pino(i, ang), hc = HC[i], q = leitura(i, ang), coroa = x + CABECA;
    const cx = s * K * (x + 3.75);
    this.imagem(i ? 'p2a' : 'p1a', cx - 34, hc - 26.5, cx + 34, hc + 26.5, M_CILINDRO, i ? 'p2b' : 'p1b', limitar((79.29 - x) / 34.58));
    if (this.gas) {
      const p = this.usar('camara'), a = s * 20, b = s * 96;
      gl.uniform1f(p.u.s, s);
      gl.uniform1f(p.u.cro, coroa);
      gl.uniform1f(p.u.fac, FACE);
      gl.uniform1f(p.u.hc, hc);
      gl.uniform1f(p.u.dens, 0.012 + 0.05 * degrau(0.5, 0.85, q.fase) * (1 - degrau(0.95, 1, q.fase) * 0.6));
      gl.uniform3fv(p.u.cg, this.corGas(q.fase) as unknown as number[]);
      this.quadro(p, Math.min(a, b), hc - 25, Math.max(a, b), hc + 25, M_CILINDRO);
    }
    const u = (v: number) => s * K * v, esp = 1.5;
    const caixa = (u0: number, u1: number, a: number, b: number, c: readonly number[], d = c) =>
      this.retangulo(Math.min(u(u0), u(u1)), a, Math.max(u(u0), u(u1)), b, c, d);
    const claro = [0.97, 0.98, 1, 1], escuro = [0.62, 0.65, 0.7, 1], borda = [0.04, 0.05, 0.07, 0.9], mola = [0.8, 0.83, 0.88, 1];
    const us = FACE + 3.4 - Math.min(q.succao * 4.2, FACE + 1.8 - coroa), ud = FACE + 9.2 + q.descarga * 3.6;
    for (const g of [1, -1]) {
      const anel = (u0: number, r0: number, r1: number) => {
        const a = hc + Math.min(g * r0, g * r1), b = hc + Math.max(g * r0, g * r1);
        caixa(u0 - 0.5, u0 + esp + 0.5, a - 0.4, b + 0.4, borda);
        caixa(u0, u0 + esp, a, b, escuro, claro);
      };
      anel(us, 15.2, 23.8);
      anel(ud, 3.6, 10.6);
      const ini = ud + esp, passo = (FACE + 14.6 - ini) / 4;
      for (let j = 0; j < 4; j++) {
        caixa(ini + passo * j + 0.15, ini + passo * (j + 1) - 0.15, hc + g * 7 - (j % 2 ? 1.6 : 0.6), hc + g * 7 + (j % 2 ? 0.6 : 1.6), mola);
      }
    }
    this.lancarFaces('cor');
  }

  private bolsa(x0: number, a: number, x1: number, b: number, alfa: number, raio: number): void {
    const p = this.usar('bolsa'), gl = this.gl;
    gl.uniform3fv(p.u.cg, this.alta as unknown as number[]);
    gl.uniform1f(p.u.al, alfa);
    gl.uniform1f(p.u.rr, raio);
    gl.uniform2f(p.u.uR2, x1 - x0, b - a);
    this.quadro(p, x0, a, x1, b);
  }

  private desenharGas(minimo: number): void {
    const gl = this.gl, r = this.relogio, ang = r.angulo, t = r.tempo, q = this.pp;
    this.bolsa(-88.4, 161, -60, 297.5, 0.4, 11);
    this.bolsa(60, 161, 88.4, 297.5, 0.4, 11);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, a = s * K * (FACE + 9), b = s * K * (FACE + 18);
      this.bolsa(Math.min(a, b), HC[i] - 17.6, Math.max(a, b), HC[i] + 17.6, 0.5, 1);
    }
    const cheio = (c: Cor, recorta: number) => (p: Programa) => {
      gl.uniform3fv(p.u.cg, c as unknown as number[]);
      gl.uniform1f(p.u.av, this.avanco % 100000);
      gl.uniform1f(p.u.usa, recorta);
      this.ligar(p, 'm2', 'm2', 3);
    };
    const fino = () => 3.9, opaco = () => 0.92, fim = TUBO.sai.total;
    this.tubo(TUBO.cilindro1, fino, opaco);
    this.tubo(TUBO.cilindro2, fino, opaco);
    this.tubo(TUBO.desce, fino, opaco);
    this.tubo(TUBO.sai, fino, (s) => 0.92 * (1 - degrau(fim - 16, fim - 6, s)));
    this.lancarFaces('tubo', cheio(this.alta, 1));
    this.tubo(ENTRADA, (s) => (s < 30 ? 11 : 11 + (s - 30) * 0.25), (s) => 1 - degrau(28, 60, s));
    this.lancarFaces('tubo', cheio(this.baixa, 0));
    this.tubo(SAIDA, (s) => 4 + 7 * degrau(4, 20, s), (s) => degrau(0, 8, s));
    this.lancarFaces('tubo', cheio(this.alta, 0));
    const claro = misturar(this.baixa, BRANCO, 0.35), claroAlta = misturar(this.alta, BRANCO, 0.55), comp = 1 + 0.25 * r.rps ** 0.5;
    for (const p of this.gases) {
      pontoEm(p.c, p.s, q);
      const suc = p.tipo === 'succao', c = p.c, desvio = (p.desvio * 0.85 + 0.15 * Math.sin(t * 1.7 * p.ritmo + p.giro)) * p.largura(p.s);
      const x = q.x - q.dy * desvio, y = q.y + q.dx * desvio;
      let alfa = 0.95 * (1 - degrau(c.total - (suc ? 6 : 8), c.total, p.s));
      if (!suc) alfa *= degrau(0, 8, p.s);
      if (p.tipo === 'descarga' && p.s < 48) alfa *= 0.55;
      if (c === TUBO.desce) alfa *= 1 - degrau(c.total * 0.8, c.total * 0.9, p.s);
      if (c === TUBO.sai) alfa *= degrau(c.total - 34, c.total - 24, p.s);
      if (p.tipo === 'tubo') alfa *= degrau(60, 66, y);
      this.ponto(x, y, Math.atan2(q.dy, q.dx), Math.max((suc ? 3.3 : 2) * comp, minimo * 1.3), Math.max(suc ? 1.35 : 1.05, minimo), suc ? claro : claroAlta, alfa);
    }
    for (const i of [0, 1]) this.moleculas(i, ang, t, minimo);
    this.lancarPontos();
  }

  /** Em cada ciclo: entram pela válvula de sucção, ficam mais juntas na compressão e saem pela de descarga. */
  private moleculas(i: number, ang: number, t: number, minimo: number): void {
    const s = i ? 1 : -1, ciclo = Math.floor(ang / VOLTA - i / 4), f = faseDe(i, ang), coroa = pino(i, ang) + CABECA, hc = HC[i];
    const cg = misturar(this.corGas(f), BRANCO, 0.45);
    for (let j = 0; j < MOLECULAS; j++) {
      const r = (n: number) => hash(ciclo * 13.7 + j * 3.1 + n * 57.3 + i * 911);
      const entra = 0.05 + (0.4 * (j + r(1))) / MOLECULAS, sai = 0.81 + 0.16 * r(2);
      if (f < entra - 0.05 || f > sai + 0.07) continue;
      const b = (r(3) * 2 - 1) * 20.5 + Math.sin(t * 3 * (0.6 + r(4)) + r(5) * 9) * 1.3, corda = Math.sqrt(Math.max(0, 23 * 23 - b * b));
      const v = (r(6) * 2 - 1) * corda * 0.85 + Math.cos(t * 2.3 * (0.6 + r(7)) + r(8) * 9) * 1.2;
      let u = coroa + limitar(r(9) + 0.05 * Math.sin(t * 2.7 + r(4) * 9), 0.03, 0.97) * (FACE + 2.4 - coroa), bb = b, vv = v, alfa = 1;
      const g = b > 0 ? 1 : -1;
      if (f < entra) {
        const k = (f - entra + 0.05) / 0.05;
        if (k < 0.45) {
          const e = k / 0.45;
          u = FACE + 8 - 2.2 * e; bb = g * (31 - 11.5 * e); vv = 0;
        } else {
          const e = degrau(0.45, 1, k);
          u = FACE + 5.8 + (u - FACE - 5.8) * e; bb = g * 19.5 + (b - g * 19.5) * e; vv = v * e;
        }
        alfa = degrau(0, 0.2, k);
      } else if (f > sai) {
        const k = (f - sai) / 0.07;
        if (k < 0.55) {
          const e = degrau(0, 0.55, k);
          u += (FACE + 8 - u) * e; bb += (g * 6.5 - bb) * e; vv *= 1 - e;
        } else {
          const e = (k - 0.55) / 0.45;
          u = FACE + 8 + 7 * e; bb = g * (6.5 + 7 * e); vv = 0; alfa = 1 - degrau(0.6, 1, e);
        }
      }
      this.ponto(s * K * (u - vv), hc + bb, r(5) * 6.28 + t * (r(6) - 0.5) * 4, Math.max(1.7, minimo * 1.1), Math.max(1.35, minimo), cg, alfa * 0.96);
    }
  }

  private respingos(minimo: number): void {
    for (const g of this.gotas) {
      this.ponto(Math.sin(g.a) * (13 + 26 * g.k * g.v), 302 + 13 * g.k - 26 * g.k * g.k, Math.PI / 2, Math.max(1.5, minimo), Math.max(1, minimo * 0.8),
        [1, 0.78, 0.12], 0.95 * degrau(0, 0.1, g.k) * (1 - degrau(0.75, 1, g.k)) * limitar(this.relogio.rps * 2));
    }
    this.lancarPontos();
  }
}

/** Nomes das peças: texto, ponto que ele indica e centro da etiqueta [x, altura]. */
export const NOMES_PECAS: readonly (readonly [string, number, number, number, number])[] = Object.freeze([
  ['Sucção', -160, 265, -150, 312], ['Gás resfria o motor', -10, 349, -30, 398], ['Silencioso', 74, 235, 112, 262], ['Rotor', 0, 245, 4, 262],
  ['Válvula de sucção', -78, 131, -128, 172], ['Válvula de descarga', -81.5, 105, -138, 58], ['Pistão 2', 40, 96, 52, 38], ['Biela', -14, 112, 6, 172],
  ['Descarga', 158, 74, 162, 122], ['Óleo', -40, 44, -30, 14],
]);
