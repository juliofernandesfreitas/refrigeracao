/**
 * Motor das cenas 3D do alicate: desenha direto na placa de vídeo (WebGL2), sem biblioteca.
 * Três pincéis: face (relevo e vidro), linha (traço com brilho) e malha (peças sólidas com luz).
 */
import type { PontoTela } from './quadro';

export type V3 = [number, number, number];
export interface Camera { az: number; el: number; dist: number }
export const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Limites do giro e da aproximação: a frente do relevo fica sempre visível. */
export const limitarCamera = (c: Camera): Camera => ({ az: entre(c.az, -62, 62), el: entre(c.el, 1.5, 72), dist: entre(c.dist, 8, 30) });
export const CAMERA_DE_FRENTE: Readonly<Camera> = { az: 0, el: 1.5, dist: 19 };

type Rampa = readonly (readonly [number, V3])[];
export function corDaRampa(r: Rampa, k: number): V3 {
  let i = 1;
  while (i < r.length - 1 && k > r[i][0]) i++;
  const [ka, a] = r[i - 1], [kb, b] = r[i], f = entre((k - ka) / (kb - ka), 0, 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

// Tela estreita afasta, para o gráfico caber na largura; tela deitada aproxima.
const distancia = (cam: Camera, aspecto: number, deitada: number) => cam.dist * (aspecto > 1.25 ? deitada : Math.max(1, 0.98 / aspecto));

/** Matriz câmera × perspectiva (por colunas, como o WebGL espera). */
export function matrizDaCamera(cam: Camera, aspecto: number, alvo: V3, deitada = 0.8): Float32Array {
  const a = (cam.az * Math.PI) / 180, e = (cam.el * Math.PI) / 180, d = distancia(cam, aspecto, deitada);
  const f: V3 = [-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const olho: V3 = [alvo[0] + f[0] * d, alvo[1] + f[1] * d, alvo[2] + f[2] * d];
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

const CORTE = 'if(y<corte.x||y>corte.y) discard;';
// O degradê da parede é calculado em cada ponto da tela, do topo (c) ao pé (c2): g traz a altura do pé e a do topo.
const VS_FACE = `#version 300 es
in vec3 p; in vec4 c; in vec4 c2; in vec2 g; uniform mat4 m; uniform float esp; out vec4 cor; out vec4 pe; out vec2 v; out float y;
void main(){ gl_Position=m*vec4(p.x,p.y*esp,p.z,1.); cor=c; pe=c2; v=g; y=p.y; }`;
const FS_FACE = `#version 300 es
precision highp float; in vec4 cor; in vec4 pe; in vec2 v; in float y; uniform float opac; uniform vec2 corte; out vec4 o;
void main(){ ${CORTE} vec4 c=mix(pe,cor,abs(v.x-v.y)<.0001?1.:clamp((y-v.x)/(v.y-v.x),0.,1.)); o=vec4(c.rgb,c.a*opac); }`;
// Cada pedaço de linha é um retângulo virado para a tela; a distância até o traço dá o miolo e o brilho.
const VS_LINHA = `#version 300 es
in vec3 a; in vec3 b; in vec2 l; in vec3 c; uniform mat4 m; uniform vec2 tela; uniform float raio; uniform float nevoa;
out vec2 q; flat out vec2 pa; flat out vec2 pb; out vec3 cor; out float y;
void main(){ vec4 A=m*vec4(a,1.),B=m*vec4(b,1.); vec2 sa=A.xy/A.w*tela,sb=B.xy/B.w*tela,d=sb-sa; float n=length(d); d=n>.001?d/n:vec2(1.,0.);
 vec4 P=l.x<.5?A:B; q=(l.x<.5?sa-d*raio:sb+d*raio)+vec2(-d.y,d.x)*l.y*raio; pa=sa; pb=sb; y=l.x<.5?a.y:b.y;
 cor=c*clamp((nevoa-P.w)/17.,0.,1.); gl_Position=vec4(q/tela,P.z/P.w-.0004,1.); }`;
const FS_LINHA = `#version 300 es
precision highp float; in vec2 q; flat in vec2 pa; flat in vec2 pb; in vec3 cor; in float y; uniform float miolo; uniform float raio; uniform float brilho; uniform vec2 corte; out vec4 o;
void main(){ ${CORTE} vec2 e=pb-pa; float t=clamp(dot(q-pa,e)/max(dot(e,e),.0001),0.,1.),d=length(q-pa-e*t);
 float k=1.-clamp(d-miolo+.5,0.,1.),h=max(0.,1.-d/raio); o=vec4(cor*max(k,brilho*h*h*h),1.); }`;
const VS_MALHA = `#version 300 es
in vec3 p; in vec3 n; in vec3 c; in vec2 uv; uniform mat4 m; out vec3 N; out vec3 P; out vec3 cor; out vec2 t;
void main(){ gl_Position=m*vec4(p,1.); N=n; P=p; cor=c; t=uv; }`;
// Luz fria da esquerda, luz quente do gráfico e um contorno claro. uv negativo = sem figura.
const FS_MALHA = `#version 300 es
precision highp float; in vec3 N; in vec3 P; in vec3 cor; in vec2 t; uniform vec3 olho; uniform vec3 luz; uniform sampler2D figura; out vec4 o;
void main(){ vec3 n=normalize(N),v=normalize(olho-P),l=normalize(vec3(-.55,.75,.6)),q=vec3(1.6,1.2,1.2)-P; float dq=length(q); q/=dq;
 float d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+v)),0.),46.),g=max(dot(n,q),0.)*4./(4.+dq*dq),r=pow(1.-max(dot(n,v),0.),3.);
 o=vec4(cor*(.20+.85*d)+cor*luz*g*1.3+vec3(.75,.85,1.)*s*.55+vec3(.35,.45,.6)*r*.35,1.);
 if(t.x>=0.) o=vec4(texture(figura,t,-.8).rgb*(.9+.25*d)+vec3(.5,.6,.75)*(s*.35+r*.25),1.); }`;

/** Lista de números que cresce sozinha e é reaproveitada a cada quadro. */
export class Dados {
  v: Float32Array<ArrayBuffer> = new Float32Array(4096); n = 0;
  por(...a: number[]) {
    if (this.n + a.length > this.v.length) { const m = new Float32Array(this.v.length * 2); m.set(this.v); this.v = m; }
    for (const x of a) this.v[this.n++] = x;
  }
}
const CANTOS = [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]];
export function seg(d: Dados, a: V3, b: V3, ca: V3, cb: V3 = ca) { for (const [l, s] of CANTOS) d.por(...a, ...b, l, s, ...(l ? cb : ca)); }
export const branco = (c: V3, k: number): V3 => [c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k];
export const vezes = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** Quadriculado do chão, com a borda da frente aberta. */
export function chao(d: Dados, x0: number, x1: number, z0: number, z1: number, passo: number, cor: V3, y = 0) {
  for (let x = x0; x <= x1 + 0.01; x += passo) for (let k = 0; k < 4; k++) seg(d, [x, y, z0 + ((z1 - z0) * k) / 4], [x, y, z0 + ((z1 - z0) * (k + 1)) / 4], cor);
  for (let z = z0; z <= z1 + 0.01; z += passo) seg(d, [x0, y, z], [x1, y, z], cor);
}

export interface PontoRelevo { x: number; y: number; c: V3 }
interface FormaRelevo {
  frente: number; fundo: number; base: number;
  /** Opacidade da parede da frente em cima e embaixo, e a cor embaixo. */
  parede: [number, number]; corBase: V3;
  /** Opacidade da tampa na frente e no fundo; luz do fundo. */
  tampa: [number, number]; luzFundo: number;
  /** A parede fica mais fraca onde o relevo é baixo. */
  desmaia?: boolean;
}
/** Pincéis de um relevo: tampa, parede da frente, borda do fundo, miolo e brilho da linha da frente. */
export interface Pincel { tampa: Dados; face: Dados; borda: Dados; miolo: Dados; halo: Dados }
export const novoPincel = (): Pincel => ({ tampa: new Dados(), face: new Dados(), borda: new Dados(), miolo: new Dados(), halo: new Dados() });
export const limpar = (p: Pincel) => { p.tampa.n = p.face.n = p.borda.n = p.miolo.n = p.halo.n = 0; };

/** Nitidez do desenho: começa na da tela (até 3 pontos por pixel) e cai para 2 se o celular não acompanhar. */
export interface Ritmo { teto: number; ultimo: number; n: number; lentos: number }
export const novoRitmo = (): Ritmo => ({ teto: 3, ultimo: 0, n: 0, lentos: 0 });
/** Chamado a cada quadro; devolve true quando a nitidez acabou de cair. */
export function medirRitmo(r: Ritmo, agora: number): boolean {
  const passou = agora - r.ultimo;
  r.ultimo = agora;
  // Intervalo longo é pausa ou app escondido, não lentidão.
  if (r.teto <= 2 || passou > 400) return false;
  r.n++;
  if (passou > 60) r.lentos++;
  if (r.n < 60) return false;
  const cai = r.lentos > 36;
  r.n = r.lentos = 0;
  if (cai) r.teto = 2;
  return cai;
}

type Malha = { vao: WebGLVertexArrayObject; n: number };
export type Motor = NonNullable<ReturnType<typeof criarMotor>>;

export function criarMotor(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const programa = (vs: string, fs: string, atributos: [string, number][]) => {
    const p = gl.createProgram()!;
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(tipo)!; gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const total = atributos.reduce((s, [, n]) => s + n, 0);
    const ligar = () => {
      const vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      let o = 0;
      for (const [nome, n] of atributos) {
        const i = gl.getAttribLocation(p, nome);
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, total * 4, o * 4); o += n;
      }
      return { vao, buf };
    };
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ['m', 'esp', 'opac', 'tela', 'raio', 'miolo', 'brilho', 'nevoa', 'corte', 'olho', 'luz', 'figura']) u[n] = gl.getUniformLocation(p, n);
    return { p, u, total, ligar, ...ligar() };
  };
  const pFace = programa(VS_FACE, FS_FACE, [['p', 3], ['c', 4], ['c2', 4], ['g', 2]]);
  const pLinha = programa(VS_LINHA, FS_LINHA, [['a', 3], ['b', 3], ['l', 2], ['c', 3]]);
  const pMalha = programa(VS_MALHA, FS_MALHA, [['p', 3], ['n', 3], ['c', 3], ['uv', 2]]);
  if (!pFace || !pLinha || !pMalha) return null;
  gl.enable(gl.BLEND);
  const figura = gl.createTexture();
  // Painel visto de lado continua nítido.
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const ritmo = novoRitmo();

  const e = {
    W: 1, H: 1, dpr: 1, m: new Float32Array(16) as Float32Array, camera: { ...CAMERA_DE_FRENTE } as Camera, alvo: [0, 0, 0] as V3, deitada: 0.8,
    /** Fora destas alturas nada aparece: a linha some na borda quando o zoom corta. */
    corte: [-1e6, 1e6] as [number, number],
    tamanho(l: number, a: number) {
      e.W = l; e.H = a; e.dpr = Math.min(ritmo.teto, devicePixelRatio || 1);
      canvas.width = Math.round(l * e.dpr); canvas.height = Math.round(a * e.dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    comecar(alvo: V3, deitada: number) {
      if (medirRitmo(ritmo, performance.now()) && e.dpr > ritmo.teto) e.tamanho(e.W, e.H);
      e.alvo = alvo; e.deitada = deitada; e.m = matrizDaCamera(e.camera, e.W / e.H, alvo, deitada); e.corte = [-1e6, 1e6];
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
      gl.clearColor(0.006, 0.02, 0.055, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    },
    em: (p: V3) => projetar(e.m, p, e.W, e.H),
    linhas(d: Dados, miolo: number, raio: number, brilho: number, some = false) {
      if (!d.n) return;
      const { u } = pLinha;
      gl.useProgram(pLinha.p); gl.bindVertexArray(pLinha.vao); gl.bindBuffer(gl.ARRAY_BUFFER, pLinha.buf);
      gl.bufferData(gl.ARRAY_BUFFER, d.v.subarray(0, d.n), gl.DYNAMIC_DRAW);
      gl.uniformMatrix4fv(u.m, false, e.m); gl.uniform2f(u.tela, (e.W * e.dpr) / 2, (e.H * e.dpr) / 2); gl.uniform2f(u.corte, ...e.corte);
      gl.uniform1f(u.miolo, miolo * e.dpr); gl.uniform1f(u.raio, raio * e.dpr); gl.uniform1f(u.brilho, brilho);
      gl.uniform1f(u.nevoa, some ? distancia(e.camera, e.W / e.H, e.deitada) + 15 : 1e6);
      // O mais claro vence: as emendas da linha não viram bolinhas.
      gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArrays(gl.TRIANGLES, 0, d.n / pLinha.total);
    },
    faces(d: Dados, esp = 1, opac = 1) {
      if (!d.n) return;
      const { u } = pFace;
      gl.useProgram(pFace.p); gl.bindVertexArray(pFace.vao); gl.bindBuffer(gl.ARRAY_BUFFER, pFace.buf);
      gl.bufferData(gl.ARRAY_BUFFER, d.v.subarray(0, d.n), gl.DYNAMIC_DRAW);
      gl.uniformMatrix4fv(u.m, false, e.m); gl.uniform1f(u.esp, esp); gl.uniform1f(u.opac, opac); gl.uniform2f(u.corte, ...e.corte);
      gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, d.n / pFace.total);
    },
    /** Guarda uma peça sólida na placa de vídeo (11 números por vértice: lugar, direção, cor, figura). */
    malha(d: Dados): Malha {
      const { vao } = pMalha.ligar();
      gl.bufferData(gl.ARRAY_BUFFER, d.v.subarray(0, d.n), gl.STATIC_DRAW);
      return { vao, n: d.n / pMalha.total };
    },
    figura(c: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, figura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    /** Desenha a peça sólida; depois dela, o que estiver atrás fica escondido. */
    solido(x: Malha, luz: V3 = [1, 0.72, 0.25]) {
      const c = e.camera, d = distancia(c, e.W / e.H, e.deitada), a = (c.az * Math.PI) / 180, b = (c.el * Math.PI) / 180;
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.useProgram(pMalha.p); gl.bindVertexArray(x.vao); gl.bindTexture(gl.TEXTURE_2D, figura);
      gl.uniformMatrix4fv(pMalha.u.m, false, e.m); gl.uniform1i(pMalha.u.figura, 0); gl.uniform3f(pMalha.u.luz, ...luz);
      gl.uniform3f(pMalha.u.olho, e.alvo[0] - Math.sin(a) * Math.cos(b) * d, e.alvo[1] + Math.sin(b) * d, e.alvo[2] + Math.cos(a) * Math.cos(b) * d);
      gl.drawArrays(gl.TRIANGLES, 0, x.n);
      gl.enable(gl.BLEND); gl.depthMask(false);
    },
    /** Relevo de uma linha: tampa, parede da frente, borda de trás e a linha acesa. */
    relevo(k: Pincel, pts: PontoRelevo[], f: FormaRelevo) {
      // Câmera à esquerda: o lado direito é o mais longe e vai primeiro.
      const inverte = e.camera.az >= 0, n = pts.length;
      const v = (p: PontoRelevo, z: number, o: number, luz: number) => k.tampa.por(p.x, p.y, z, p.c[0] * luz, p.c[1] * luz, p.c[2] * luz, o, 0, 0, 0, 0, 0, 0);
      // Luz pela inclinação em cada leitura, e não em cada pedaço: a tampa sai lisa, sem listras.
      const luzes = pts.map((_, i) => { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)]; return 0.82 + 0.18 * Math.min(1, Math.abs(b.x - a.x) / (Math.abs(b.y - a.y) + 1e-6)); });
      for (let j = 1; j < n; j++) {
        const i = inverte ? n - j : j, p = pts[i - 1], r = pts[i], [oa, ob] = f.tampa;
        const lp = luzes[i - 1], lr = luzes[i], q = f.luzFundo;
        if (oa > 0) { v(p, f.frente, oa, lp); v(p, f.fundo, ob, lp * q); v(r, f.frente, oa, lr); v(r, f.frente, oa, lr); v(p, f.fundo, ob, lp * q); v(r, f.fundo, ob, lr * q); }
        seg(k.borda, [p.x, p.y, f.fundo], [r.x, r.y, f.fundo], vezes(p.c, 0.8));
        seg(k.miolo, [p.x, p.y, f.frente], [r.x, r.y, f.frente], branco(p.c, 0.5), branco(r.c, 0.5));
      }
      const topo = (p: PontoRelevo) => (f.desmaia ? f.parede[0] * (0.25 + 0.75 * Math.min(1, Math.abs(p.y - f.base) / 1.1)) : f.parede[0]);
      for (let i = 1; i < n; i++) {
        const p = pts[i - 1], r = pts[i], z = f.frente;
        const pe = [...f.corBase, f.parede[1], f.base], cp = [...p.c, topo(p), ...pe, p.y], cr = [...r.c, topo(r), ...pe, r.y];
        const A = [p.x, p.y, z, ...cp], B = [p.x, f.base, z, ...cp], C = [r.x, r.y, z, ...cr], D = [r.x, f.base, z, ...cr];
        k.face.por(...A, ...B, ...C, ...C, ...B, ...D);
      }
      if (!n) return;
      // O brilho não precisa de cada leitura: um ponto a cada ~5 pixels basta e poupa a placa de vídeo.
      let u = pts[0], us = e.em([u.x, u.y, f.frente]);
      pts.forEach((p, i) => {
        const s = e.em([p.x, p.y, f.frente]);
        if (i < n - 1 && Math.hypot(s.x - us.x, s.y - us.y) < 5) return;
        seg(k.halo, [u.x, u.y, f.frente], [p.x, p.y, f.frente], u.c, p.c); u = p; us = s;
      });
    },
    soltar() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  return e;
}
