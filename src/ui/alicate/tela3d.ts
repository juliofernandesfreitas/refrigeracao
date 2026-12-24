/**
 * Gráfico "Tela 3D": a linha do osciloscópio em relevo, desenhada direto na placa de vídeo (WebGL2), sem biblioteca.
 * Medidas da cena: 9,6 de comprimento (tempo), 4,8 de altura (valor) e 1,8 de profundidade.
 */
import { realce, type Amostra } from '../../core/historicoAlicate';
import type { Desenho, PontoTela, QuadroGrafico, Rotulos } from './quadro';

export interface Camera { az: number; el: number; dist: number }
export const CAMERA_PADRAO: Readonly<Camera> = { az: 31, el: 17, dist: 19 };
export const CAMERA_DE_FRENTE: Readonly<Camera> = { az: 0, el: 1.5, dist: 19 };
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Limites do giro e da aproximação: a frente do relevo fica sempre visível. */
export const limitarCamera = (c: Camera): Camera => ({ az: entre(c.az, -62, 62), el: entre(c.el, 1.5, 72), dist: entre(c.dist, 8, 30) });

type V3 = [number, number, number];
const X = 4.8, ALTURA = 4.8, FRENTE = 0.9, FUNDO = -0.9, PAREDE = -1.6, CHAO = 6.4;
const ALVO: V3 = [-0.45, 1.35, 0];
const CORES: [number, V3][] = [[0, [1, 0.86, 0.02]], [0.45, [1, 0.5, 0]], [1, [1, 0.13, 0.3]]];

/** Amarelo no valor comum, laranja e vermelho no pico. */
export function corDoRealce(k: number): V3 {
  let i = 1;
  while (i < CORES.length - 1 && k > CORES[i][0]) i++;
  const [ka, a] = CORES[i - 1], [kb, b] = CORES[i], f = entre((k - ka) / (kb - ka), 0, 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

const distancia = (cam: Camera, aspecto: number) => cam.dist * (aspecto > 1.25 ? 0.8 : Math.max(1, 0.98 / aspecto));

/** Matriz câmera × perspectiva (por colunas, como o WebGL espera). */
export function matrizDaCamera(cam: Camera, aspecto: number): Float32Array {
  const a = (cam.az * Math.PI) / 180, e = (cam.el * Math.PI) / 180;
  // Tela estreita afasta, para o gráfico caber na largura; tela deitada aproxima.
  const d = distancia(cam, aspecto);
  const f: V3 = [-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const olho: V3 = [ALVO[0] + f[0] * d, ALVO[1] + f[1] * d, ALVO[2] + f[2] * d];
  const r: V3 = [Math.cos(a), 0, Math.sin(a)];
  const u: V3 = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const p = (v: V3) => -(v[0] * olho[0] + v[1] * olho[1] + v[2] * olho[2]);
  const k = 1 / Math.tan((19 * Math.PI) / 180), n = 0.5, l = 100, z1 = (l + n) / (n - l), z2 = (2 * l * n) / (n - l);
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) { m[i * 4] = (r[i] * k) / aspecto; m[i * 4 + 1] = u[i] * k; m[i * 4 + 2] = f[i] * z1; m[i * 4 + 3] = -f[i]; }
  m[12] = (p(r) * k) / aspecto; m[13] = p(u) * k; m[14] = p(f) * z1 + z2; m[15] = -p(f);
  return m;
}

export function projetar(m: Float32Array, [x, y, z]: V3, W: number, H: number): PontoTela {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return { x: (((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2) * W, y: ((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2) * H };
}

const VS_FACE = `#version 300 es
in vec3 p; in vec4 c; uniform mat4 m; uniform float esp; out vec4 cor; out float y;
void main(){ gl_Position=m*vec4(p.x,p.y*esp,p.z,1.); cor=c; y=p.y; }`;
const FS_FACE = `#version 300 es
precision mediump float; in vec4 cor; in float y; uniform float opac; out vec4 o;
void main(){ if(y<-.01||y>${(ALTURA + 0.03).toFixed(2)}) discard; o=vec4(cor.rgb,cor.a*opac); }`;
// Cada pedaço de linha é um retângulo virado para a tela; a distância até o traço dá o miolo e o brilho.
const VS_LINHA = `#version 300 es
in vec3 a; in vec3 b; in vec2 l; in vec3 c; uniform mat4 m; uniform vec2 tela; uniform float raio; uniform float nevoa;
out vec2 q; flat out vec2 pa; flat out vec2 pb; out vec3 cor; out float y;
void main(){ vec4 A=m*vec4(a,1.),B=m*vec4(b,1.); vec2 sa=A.xy/A.w*tela,sb=B.xy/B.w*tela,d=sb-sa; float n=length(d); d=n>.001?d/n:vec2(1.,0.);
 vec4 P=l.x<.5?A:B; q=(l.x<.5?sa-d*raio:sb+d*raio)+vec2(-d.y,d.x)*l.y*raio; pa=sa; pb=sb; y=l.x<.5?a.y:b.y;
 cor=c*clamp((nevoa-P.w)/17.,0.,1.); gl_Position=vec4(q/tela,0.,1.); }`;
const FS_LINHA = `#version 300 es
precision highp float; in vec2 q; flat in vec2 pa; flat in vec2 pb; in vec3 cor; in float y; uniform float miolo; uniform float raio; uniform float brilho; out vec4 o;
void main(){ if(y<-.01||y>${(ALTURA + 0.03).toFixed(2)}) discard; vec2 e=pb-pa; float t=clamp(dot(q-pa,e)/max(dot(e,e),.0001),0.,1.),d=length(q-pa-e*t);
 float k=1.-clamp(d-miolo+.5,0.,1.),h=max(0.,1.-d/raio); o=vec4(cor*max(k,brilho*h*h*h),1.); }`;

/** Lista de números que cresce sozinha e é reaproveitada a cada quadro. */
class Dados {
  v = new Float32Array(8192); n = 0;
  por(...a: number[]) {
    if (this.n + a.length > this.v.length) { const m = new Float32Array(this.v.length * 2); m.set(this.v); this.v = m; }
    for (const x of a) this.v[this.n++] = x;
  }
}

export interface Tela3D extends Desenho { camera: Camera }

export function criarTela3D(canvas: HTMLCanvasElement): Tela3D | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const programa = (vs: string, fs: string, atributos: [string, number][]) => {
    const p = gl.createProgram()!;
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(tipo)!; gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const vao = gl.createVertexArray(), buf = gl.createBuffer(), total = atributos.reduce((s, [, n]) => s + n, 0);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    let o = 0;
    for (const [nome, n] of atributos) {
      const i = gl.getAttribLocation(p, nome);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, total * 4, o * 4); o += n;
    }
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ['m', 'esp', 'opac', 'tela', 'raio', 'miolo', 'brilho', 'nevoa']) u[n] = gl.getUniformLocation(p, n);
    return { p, vao, buf, u, total };
  };
  const face = programa(VS_FACE, FS_FACE, [['p', 3], ['c', 4]]);
  const linha = programa(VS_LINHA, FS_LINHA, [['a', 3], ['b', 3], ['l', 2], ['c', 3]]);
  if (!face || !linha) return null;
  gl.enable(gl.BLEND);

  let W = 1, H = 1, dpr = 1, m = matrizDaCamera(CAMERA_PADRAO, 1);
  let onde = (_p: Amostra): PontoTela => ({ x: 0, y: 0 });
  const dFace = new Dados(), dGrade = new Dados(), dBorda = new Dados(), dMiolo = new Dados(), dHalo = new Dados();
  const CANTOS = [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]];
  const seg = (d: Dados, a: V3, b: V3, ca: V3, cb: V3 = ca) => { for (const [l, s] of CANTOS) d.por(...a, ...b, l, s, ...(l ? cb : ca)); };

  // O chão não muda: monta uma vez só.
  {
    const chao: V3 = [0.03, 0.16, 0.32];
    for (let i = 0; i <= 12; i++) {
      const x = -X + i * 0.8;
      for (let k = 0; k < 4; k++) seg(dGrade, [x, 0, PAREDE + k * 2], [x, 0, PAREDE + (k + 1) * 2], chao);
    }
    for (let z = PAREDE; z <= CHAO + 0.01; z += 0.8) seg(dGrade, [-X, 0, z], [X, 0, z], chao);
  }
  const nGrade = dGrade.n;

  const tracar = (d: Dados, miolo: number, raio: number, brilho: number, nevoa = 1e6) => {
    if (!d.n) return;
    gl.useProgram(linha.p); gl.bindVertexArray(linha.vao); gl.bindBuffer(gl.ARRAY_BUFFER, linha.buf);
    gl.bufferData(gl.ARRAY_BUFFER, d.v.subarray(0, d.n), gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(linha.u.m, false, m); gl.uniform2f(linha.u.tela, (W * dpr) / 2, (H * dpr) / 2);
    gl.uniform1f(linha.u.miolo, miolo * dpr); gl.uniform1f(linha.u.raio, raio * dpr); gl.uniform1f(linha.u.brilho, brilho); gl.uniform1f(linha.u.nevoa, nevoa);
    // O mais claro vence: as emendas da linha não viram bolinhas.
    gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, d.n / linha.total);
  };

  const tela: Tela3D = {
    camera: { ...CAMERA_PADRAO },
    tamanho(l, a) {
      W = l; H = a; dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(l * dpr); canvas.height = Math.round(a * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    desenhar(q: QuadroGrafico): Rotulos {
      m = matrizDaCamera(tela.camera, W / H);
      const { lo, hi, marcas } = q.eixo;
      const px = (t: number) => -X + ((t - q.de) / (q.ate - q.de)) * 2 * X;
      const py = (v: number) => ((v - lo) / (hi - lo)) * ALTURA;
      const base = entre(py(0), 0, ALTURA);
      onde = (p) => projetar(m, [px(p.t), py(p.v), FRENTE], W, H);
      dFace.n = dBorda.n = dMiolo.n = dHalo.n = 0;
      dGrade.n = nGrade;
      // De frente, a parede com a escala vem para junto da linha: o valor lido no eixo bate certo.
      const deFrente = entre(1 - (Math.hypot(tela.camera.az, tela.camera.el) - 2) / 14, 0, 1), parede = PAREDE + (FRENTE - PAREDE) * deFrente;
      for (let i = 0; i <= 12; i++) seg(dGrade, [-X + i * 0.8, 0, parede], [-X + i * 0.8, ALTURA, parede], [0.05, 0.27, 0.52]);
      for (const v of marcas) seg(dGrade, [-X, py(v), parede], [X, py(v), parede], [0.07, 0.36, 0.68]);

      const branco = (c: V3, k: number): V3 => [c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k];
      const doFundo = tela.camera.az >= 0; // Câmera à esquerda: o lado direito é o mais longe e vai primeiro.
      for (const a of doFundo ? [...q.trechos].reverse() : q.trechos) {
        const pts = a.map((p) => ({ x: px(p.t), y: py(p.v), c: corDoRealce(realce(p.v, q.ref)) }));
        const frente: number[] = [];
        for (let k = 1; k < pts.length; k++) {
          const i = doFundo ? pts.length - k : k, p = pts[i - 1], r = pts[i];
          const v = (x: number, y: number, z: number, c: V3, o: number, luz: number) => dFace.por(x, y, z, c[0] * luz, c[1] * luz, c[2] * luz, o);
          // Tampa: mais escura no fundo e nas subidas e descidas.
          const luz = 0.82 + 0.18 * Math.min(1, Math.abs(r.x - p.x) / (Math.abs(r.y - p.y) + 1e-6));
          v(p.x, p.y, FRENTE, p.c, 0.86, luz); v(p.x, p.y, FUNDO, p.c, 0.72, luz * 0.62); v(r.x, r.y, FRENTE, r.c, 0.86, luz);
          v(r.x, r.y, FRENTE, r.c, 0.86, luz); v(p.x, p.y, FUNDO, p.c, 0.72, luz * 0.62); v(r.x, r.y, FUNDO, r.c, 0.72, luz * 0.62);
          frente.push(i);
          seg(dBorda, [p.x, p.y, FUNDO], [r.x, r.y, FUNDO], [p.c[0] * 0.8, p.c[1] * 0.8, p.c[2] * 0.8]);
          seg(dMiolo, [p.x, p.y, FRENTE], [r.x, r.y, FRENTE], branco(p.c, 0.5), branco(r.c, 0.5));
        }
        // Parede da frente, por cima da tampa.
        for (const i of frente) {
          const p = pts[i - 1], r = pts[i], am: V3 = [0.85, 0.5, 0];
          const cor = (c: V3, o: number) => [c[0], c[1], c[2], o] as const;
          const topo = (k: typeof p) => 0.2 + 0.6 * Math.min(1, Math.abs(k.y - base) / 1.1);
          const A = [p.x, p.y, FRENTE, ...cor(p.c, topo(p))], B = [p.x, base, FRENTE, ...am, 0.1], C = [r.x, r.y, FRENTE, ...cor(r.c, topo(r))], D = [r.x, base, FRENTE, ...am, 0.1];
          dFace.por(...A, ...B, ...C, ...C, ...B, ...D);
        }
        // O brilho não precisa de cada leitura: um ponto a cada ~5 pixels basta e poupa a placa de vídeo.
        let u = pts[0], us = projetar(m, [u.x, u.y, FRENTE], W, H);
        pts.forEach((p, i) => {
          const s = projetar(m, [p.x, p.y, FRENTE], W, H);
          if (i < pts.length - 1 && Math.hypot(s.x - us.x, s.y - us.y) < 5) return;
          seg(dHalo, [u.x, u.y, FRENTE], [p.x, p.y, FRENTE], u.c, p.c); u = p; us = s;
        });
      }

      gl.clearColor(0.006, 0.02, 0.055, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      tracar(dGrade, 0.55, 1.6, 0, distancia(tela.camera, W / H) + 15);
      if (dFace.n) {
        gl.useProgram(face.p); gl.bindVertexArray(face.vao); gl.bindBuffer(gl.ARRAY_BUFFER, face.buf);
        gl.bufferData(gl.ARRAY_BUFFER, dFace.v.subarray(0, dFace.n), gl.DYNAMIC_DRAW);
        gl.uniformMatrix4fv(face.u.m, false, m);
        const pintar = (esp: number, opac: number) => {
          gl.useProgram(face.p); gl.bindVertexArray(face.vao);
          gl.uniform1f(face.u.esp, esp); gl.uniform1f(face.u.opac, opac);
          gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.TRIANGLES, 0, dFace.n / face.total);
        };
        pintar(-1, 0.16);
        tracar(dBorda, 0.6, 1.8, 0);
        pintar(1, 1);
      }
      tracar(dHalo, 0, 22, 0.62);
      tracar(dMiolo, 1.5, 3, 0);
      const pontos = new Dados(), fim = q.trechos.at(-1)?.at(-1);
      const bola = (p: Amostra, c: V3) => seg(pontos, [px(p.t), py(p.v), FRENTE], [px(p.t), py(p.v), FRENTE], c);
      if (fim) bola(fim, [1, 0.95, 0.55]);
      if (q.marca) {
        const alca = new Dados(), x = px(q.marca.t);
        for (const [a, b] of [[[x, 0, FRENTE], [x, ALTURA, FRENTE]], [[x, ALTURA, FRENTE], [x, ALTURA, parede]], [[x, ALTURA, parede], [x, 0, parede]]] as [V3, V3][]) seg(alca, a, b, [0.75, 0.85, 1]);
        tracar(alca, 0.7, 2, 0);
        bola(q.marca, [1, 1, 1]);
      }
      tracar(pontos, 4.5, 16, 0.6);
      const lado = tela.camera.az >= 0 ? -X - 0.35 : X + 0.35;
      return {
        valores: marcas.map((v) => ({ v, ...projetar(m, [lado, py(v), parede], W, H) })),
        tempos: [0, 0.5, 1].map((f) => ({ f, ...projetar(m, [-X + f * 2 * X, -0.55 * deFrente, 2.1 - 1.2 * deFrente], W, H) })),
      };
    },
    onde: (p) => onde(p),
    soltar() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  return tela;
}
