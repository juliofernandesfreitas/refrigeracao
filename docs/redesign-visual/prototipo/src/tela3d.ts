/**
 * Desenho 3D da proposta H em WebGL puro, sem dependência. É só imagem: não simula nada e não lê as medidas.
 * Só pinta quando a câmera muda; parado, não gasta quadro.
 */
export type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uni = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cor = (h: string): V3 => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2) as V3;

/** Uma malha: posição, normal, cor e brilho por vértice. */
class Malha {
  v: number[] = [];
  tri(a: V3, b: V3, c: V3, n: [V3, V3, V3], k: V3, s: number) { [a, b, c].forEach((p, i) => this.v.push(...p, ...n[i], ...k, s)); }
  quad(a: V3, b: V3, c: V3, d: V3, k: V3, s: number, n?: V3) { const m = n ?? uni(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, [m, m, m], k, s); this.tri(a, c, d, [m, m, m], k, s); }
  caixa(c: V3, t: V3, h: string, s = 0.3) { const [x, y, z] = c, [a, b, d] = mul(t, 0.5), k = cor(h), P = (i: number, j: number, l: number): V3 => [x + a * i, y + b * j, z + d * l];
    this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), k, s); this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), k, s); this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), k, s); this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), k, s); this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), k, s); this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), k, s); }
  /** Sólido de revolução em torno de um eixo: perfil em [altura, raio]. */
  torno(o: V3, eixo: V3, perfil: [number, number][], h: string, s = 0.6, n = 28) {
    const w = uni(eixo), u = uni(cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(w, u), k = cor(h);
    const P = (i: number, a: number): V3 => add(add(o, mul(w, perfil[i][0])), add(mul(u, Math.cos(a) * perfil[i][1]), mul(v, Math.sin(a) * perfil[i][1])));
    const N = (i: number, j: number, a: number): V3 => { const dy = perfil[j][0] - perfil[i][0], dr = perfil[j][1] - perfil[i][1], l = Math.hypot(dy, dr) || 1; return add(mul(add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), dy / l), mul(w, -dr / l)); };
    const suave = (i: number, seg: number, a: number): V3 => { const viz = seg === i ? i - 1 : i, base = N(seg, seg + 1, a); if (viz < 0 || viz >= perfil.length - 1) return base; const o2 = N(viz, viz + 1, a); return dot(base, o2) > 0.55 ? uni(add(base, o2)) : base; };
    for (let i = 0; i < perfil.length - 1; i++) for (let q = 0; q < n; q++) { const a = (q / n) * 6.28319, b = ((q + 1) / n) * 6.28319, A = P(i, a), B = P(i, b), C = P(i + 1, b), D = P(i + 1, a), na = suave(i, i, a), nb = suave(i, i, b), nc = suave(i + 1, i, b), nd = suave(i + 1, i, a); this.tri(A, B, C, [na, nb, nc], k, s); this.tri(A, C, D, [na, nc, nd], k, s); }
  }
  cil(a: V3, b: V3, r: number, h: string, s = 0.6, n = 20) { const d = sub(b, a), l = Math.hypot(...d); this.torno(a, d, [[0, 0], [0, r], [l, r], [l, 0]], h, s, n); }
  /** Tubo com curvas arredondadas, por pontos. */
  tubo(p: V3[], r: number, h: string, s = 0.9, raio = 0.09) {
    const c: V3[] = [p[0]];
    for (let i = 1; i < p.length - 1; i++) { const a = uni(sub(p[i - 1], p[i])), b = uni(sub(p[i + 1], p[i])), q = Math.min(raio, Math.hypot(...sub(p[i], p[i - 1])) / 2, Math.hypot(...sub(p[i], p[i + 1])) / 2), A = add(p[i], mul(a, q)), B = add(p[i], mul(b, q)); for (let t = 0; t <= 5; t++) { const f = t / 5; c.push(add(add(mul(A, (1 - f) ** 2), mul(p[i], 2 * f * (1 - f))), mul(B, f * f))); } }
    c.push(p[p.length - 1]); const k = cor(h), n = 10; let u: V3 = [0, 0, 0]; const an: { p: V3; n: V3 }[][] = [];
    c.forEach((o, i) => { const t = uni(sub(c[Math.min(c.length - 1, i + 1)], c[Math.max(0, i - 1)])); u = i === 0 ? uni(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])) : uni(sub(u, mul(t, dot(u, t)))); const v = cross(t, u); an.push(Array.from({ length: n + 1 }, (_, q) => { const a = (q / n) * 6.28319, m = add(mul(u, Math.cos(a)), mul(v, Math.sin(a))); return { p: add(o, mul(m, r)), n: m }; })); });
    for (let i = 0; i < an.length - 1; i++) for (let q = 0; q < n; q++) { const A = an[i][q], B = an[i][q + 1], C = an[i + 1][q + 1], D = an[i + 1][q]; this.tri(A.p, B.p, C.p, [A.n, B.n, C.n], k, s); this.tri(A.p, C.p, D.p, [A.n, C.n, D.n], k, s); }
  }
  /** Ventilador com pás inclinadas e aro, virado para +z. */
  vent(o: V3, r: number, h = '#8FA3AE') { const k = cor(h); this.torno(add(o, [0, 0, -0.03]), [0, 0, 1], [[0, r * 0.97], [0.075, r * 1.08], [0.085, r * 1.02], [0.03, r * 0.96]], '#C9D4DA', 0.6, 32); this.torno(add(o, [0, 0, -0.02]), [0, 0, 1], [[0, 0], [0, r * 0.2], [0.05, r * 0.17], [0.06, 0]], '#2B353B', 0.5, 18);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28319, P = (rr: number, d: number, z: number): V3 => [o[0] + Math.cos(a + d) * rr, o[1] + Math.sin(a + d) * rr, o[2] + z]; this.quad(P(r * 0.18, -0.35, 0), P(r * 0.93, -0.18, -0.01), P(r * 0.93, 0.42, 0.045), P(r * 0.18, 0.5, 0.035), k, 0.4); }
    for (const f of [0.42, 0.66, 0.88]) this.torno(add(o, [0, 0, 0.055]), [0, 0, 1], [[0, r * f], [0.008, r * f + 0.007], [0, r * f + 0.012]], '#E6EDF0', 0.4, 28); for (let i = 0; i < 4; i++) { const a = (i / 4) * 3.14159; this.cil([o[0] - Math.cos(a) * r, o[1] - Math.sin(a) * r, o[2] + 0.06], [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r, o[2] + 0.06], 0.006, '#E6EDF0', 0.4, 6); } }
}

const COBRE = '#D07A45', ISOL = '#2A343A', ACO = '#C4D0D6', LATAO = '#D9A93F';
export interface Peca3 { id: string; nome: string; c: V3; foco: V3; d: number; yaw: number; pitch: number }
/** Na ordem em que o refrigerante passa. */
export const PECAS3: Peca3[] = [
  { id: 'Compressor', nome: 'Compressor', c: [1.25, 0.5, 0.4], foco: [1.3, 0.62, 0.4], d: 2.5, yaw: 0.38, pitch: 0.24 },
  { id: 'Condensador', nome: 'Condensador', c: [1.68, 0.95, -0.55], foco: [1.68, 0.85, -0.5], d: 3.3, yaw: -0.3, pitch: 0.22 },
  { id: 'Linha de líquido', nome: 'Linha de líquido', c: [0.85, 1.08, 0.78], foco: [1.15, 0.92, 0.6], d: 3.2, yaw: 0.1, pitch: 0.2 },
  { id: 'Válvula de expansão', nome: 'Válvula de expansão', c: [-0.5, 1.72, -0.75], foco: [-0.68, 1.58, -0.72], d: 2.5, yaw: -0.5, pitch: 0.1 },
  { id: 'Câmara', nome: 'Evaporador e câmara', c: [-1.55, 1.6, -0.75], foco: [-1.45, 1.4, -0.7], d: 3.4, yaw: 0.3, pitch: 0.12 },
  { id: 'Linha de sucção', nome: 'Linha de sucção', c: [0.42, 0.95, 0.52], foco: [0.45, 1.0, 0.3], d: 3.3, yaw: 0.5, pitch: 0.2 },
];
/** Pontos onde cada medida é tomada, no espaço do modelo. */
export const PONTOS: Record<string, V3> = { pAlta: [1.25, 1.02, 0.4], tDescarga: [1.25, 1.22, 0.4], tLiquido: [2.62, 0.3, -0.55], tExterno: [2.35, 1.35, -0.2], tBolha: [1.68, 0.8, -0.38], pBaixa: [0.86, 0.42, 0.46], tSuccao: [0.42, 0.72, 0.52], tSaidaEvap: [-0.62, 1.42, -0.62], tCamara: [-1.9, 0.95, 0.1], tEvap: [-1.55, 1.62, -0.5], sr: [2.62, 0.3, 0.1], saEvap: [-0.95, 1.4, -0.55], saTotal: [0.42, 1.42, 0.2], dtd: [-1.55, 1.18, -0.4], ctoa: [1.68, 1.35, -0.4] };

function modelo(): { solido: Malha; casca: Malha; vidro: Malha } {
  const m = new Malha(), k = new Malha(), g = new Malha();
  // Câmara: piso, fundo e lateral cheios; frente e divisória translúcidas, para ver por dentro.
  m.caixa([-1.3, 0.03, -0.1], [2.8, 0.06, 2.1], '#B7C5CC', 0.2); m.caixa([-1.3, 1.1, -1.12], [2.8, 2.14, 0.09], '#EDF3F6', 0.25); m.caixa([-2.68, 1.1, -0.1], [0.09, 2.14, 2.1], '#E3EBEF', 0.25);
  for (const x of [-2.0, -1.3, -0.6]) m.caixa([x, 1.1, -1.07], [0.012, 2.1, 0.012], '#AEBEC6', 0.1);
  g.caixa([0.08, 1.1, -0.1], [0.07, 2.14, 2.1], '#CFE4EE', 0.4);
  // Prateleiras com caixas, para dar escala.
  for (const y of [0.42, 0.86]) { m.caixa([-2.05, y, -0.2], [0.85, 0.03, 1.2], '#9FB0B9', 0.6); [['#F2A51E', -0.55], ['#2E9E6B', -0.12], ['#E4572E', 0.24]].forEach(([c, z], i) => m.caixa([-2.05 + (i % 2) * 0.06, y + 0.135, z as number], [0.5, 0.22, 0.3], (y > 0.5 ? ['#2E9E6B', '#F2A51E', '#3C86D9'][i] : c) as string, 0.25)); } for (const [x, z] of [[-2.45, -0.78], [-1.65, -0.78], [-2.45, 0.38], [-1.65, 0.38]]) m.caixa([x, 0.5, z], [0.035, 0.95, 0.035], '#8697A0', 0.6);
  // Evaporador preso ao fundo.
  k.caixa([-1.55, 1.64, -0.8], [1.3, 0.42, 0.46], '#F4F8FA', 0.5); m.caixa([-1.55, 1.64, -0.82], [1.2, 0.34, 0.36], '#AEBCC4', 0.7); for (let i = 0; i < 26; i++) m.caixa([-2.12 + i * 0.0456, 1.64, -0.82], [0.012, 0.35, 0.37], '#E4ECF0', 0.8);
  for (let i = 0; i < 4; i++) m.tubo([[-2.14, 1.52 + i * 0.075, -0.7], [-0.92, 1.52 + i * 0.075, -0.7]], 0.014, COBRE); m.vent([-1.86, 1.64, -0.56], 0.165); m.vent([-1.26, 1.64, -0.56], 0.165); m.caixa([-1.55, 1.405, -0.78], [1.36, 0.035, 0.54], '#C6D2D8', 0.6); m.cil([-1.55, 1.4, -0.8], [-1.55, 1.25, -0.8], 0.025, '#8697A0');
  // Unidade externa.
  m.caixa([1.75, 0.07, 0.0], [2.15, 0.09, 1.55], '#33424B', 0.4); for (const x of [0.85, 2.65]) for (const z of [-0.65, 0.65]) m.caixa([x, 0.015, z], [0.16, 0.03, 0.12], '#161D21', 0.1);
  k.caixa([1.68, 0.72, -0.55], [1.55, 1.15, 0.05], '#3E5866', 0.5); k.caixa([1.68, 1.31, -0.6], [1.6, 0.05, 0.42], '#3E5866', 0.5); k.caixa([0.9, 0.72, -0.62], [0.04, 1.15, 0.36], '#3E5866', 0.5); k.caixa([2.46, 0.72, -0.62], [0.04, 1.15, 0.36], '#3E5866', 0.5);
  m.caixa([1.68, 0.72, -0.7], [1.42, 1.05, 0.1], '#A9BAC3', 0.7); for (let i = 0; i < 38; i++) m.caixa([1.0 + i * 0.0368, 0.72, -0.7], [0.01, 1.07, 0.12], '#DDE7EC', 0.8); for (let i = 0; i < 7; i++) m.tubo([[0.98, 0.28 + i * 0.15, -0.67], [0.8, 0.28 + i * 0.15, -0.67], [0.8, 0.355 + i * 0.15, -0.67], [0.98, 0.355 + i * 0.15, -0.67]], 0.017, COBRE, 0.9, 0.035); m.vent([1.68, 0.74, -0.5], 0.42);
  // Compressor hermético: carcaça; por dentro, motor, eixo e cabeçote, em desenho genérico.
  k.torno([1.25, 0.2, 0.4], [0, 1, 0], [[0, 0], [0.01, 0.17], [0.06, 0.235], [0.14, 0.255], [0.27, 0.255], [0.275, 0.275], [0.305, 0.275], [0.31, 0.255], [0.42, 0.25], [0.52, 0.215], [0.585, 0.14], [0.61, 0]], '#1D272D', 0.95, 40); m.caixa([1.25, 0.18, 0.4], [0.58, 0.03, 0.2], '#56666F', 0.5); m.caixa([1.25, 0.18, 0.4], [0.2, 0.03, 0.58], '#56666F', 0.5);
  k.caixa([1.25, 0.46, 0.68], [0.2, 0.17, 0.09], '#56666F', 0.5); m.torno([1.25, 0.25, 0.4], [0, 1, 0], [[0, 0.07], [0, 0.19], [0.17, 0.19], [0.17, 0.07]], '#8FA0A9', 0.7); m.torno([1.25, 0.22, 0.4], [0, 1, 0], [[0, 0.09], [0.0, 0.17], [0.23, 0.17], [0.23, 0.09]], '#D9793B', 0.8); m.cil([1.25, 0.22, 0.4], [1.25, 0.66, 0.4], 0.035, '#DCE6EA', 0.9); m.caixa([1.25, 0.58, 0.4], [0.3, 0.1, 0.17], '#9DB0BA', 0.6); m.cil([1.08, 0.58, 0.4], [1.42, 0.58, 0.4], 0.062, '#6E828D', 0.7); m.cil([1.37, 0.58, 0.4], [1.44, 0.58, 0.4], 0.085, '#B6C6CE', 0.7);
  // Tanque de líquido vertical, perto do compressor: válvula em cima, entrada na lateral, embaixo.
  k.torno([1.95, 0.13, 0.42], [0, 1, 0], [[0, 0], [0.01, 0.09], [0.05, 0.15], [0.1, 0.165], [0.56, 0.165], [0.62, 0.145], [0.67, 0.08], [0.68, 0]], '#1B2328', 0.95, 34); m.torno([1.95, 0.1, 0.42], [0, 1, 0], [[0, 0.18], [0.05, 0.15]], '#56666F', 0.4); m.cil([1.95, 0.8, 0.42], [1.95, 0.9, 0.42], 0.04, LATAO, 0.9); m.caixa([1.95, 0.9, 0.42], [0.09, 0.06, 0.07], LATAO, 0.9); m.cil([1.95, 0.9, 0.46], [1.95, 0.9, 0.55], 0.018, LATAO, 0.9);
  // Tubulação, no sentido do fluxo.
  m.tubo([[1.25, 0.78, 0.4], [1.25, 1.5, 0.4], [0.68, 1.5, 0.4], [0.68, 1.5, -0.67], [0.68, 1.18, -0.67], [0.98, 1.18, -0.67]], 0.026, COBRE); m.caixa([1.25, 0.92, 0.4], [0.075, 0.09, 0.075], LATAO, 0.9);
  m.tubo([[2.4, 0.3, -0.67], [2.62, 0.3, -0.67], [2.62, 0.3, 0.42], [2.1, 0.3, 0.42]], 0.021, COBRE);
  m.tubo([[1.95, 0.92, 0.42], [1.95, 1.08, 0.42], [1.95, 1.08, 0.78], [0.3, 1.08, 0.78], [0.3, 1.9, 0.78], [-0.3, 1.9, 0.78], [-0.3, 1.9, -0.75], [-0.5, 1.9, -0.75], [-0.5, 1.62, -0.75], [-0.9, 1.62, -0.75]], 0.019, COBRE);
  m.torno([0.98, 1.08, 0.78], [-1, 0, 0], [[0, 0.02], [0.04, 0.062], [0.24, 0.062], [0.28, 0.02]], ACO, 0.9); m.torno([0.925, 1.08, 0.78], [-1, 0, 0], [[0, 0.064], [0.17, 0.064]], '#1F6FA8', 0.5); m.caixa([0.5, 1.08, 0.78], [0.12, 0.085, 0.085], LATAO, 0.9); m.cil([0.5, 1.08, 0.82], [0.5, 1.08, 0.845], 0.036, '#D7EAF0', 1);
  m.caixa([-0.5, 1.72, -0.75], [0.085, 0.13, 0.085], LATAO, 0.9); m.cil([-0.5, 1.72, -0.71], [-0.5, 1.72, -0.64], 0.025, LATAO, 0.9); m.torno([-0.5, 1.72, -0.64], [0, 0, 1], [[0, 0], [0, 0.07], [0.03, 0.075], [0.045, 0.05], [0.05, 0]], ACO, 0.95);
  m.tubo([[-0.5, 1.72, -0.59], [-0.5, 1.72, -0.52], [-0.66, 1.72, -0.52], [-0.66, 1.46, -0.52], [-0.66, 1.46, -0.58]], 0.007, '#E9A273'); m.cil([-0.72, 1.465, -0.585], [-0.54, 1.465, -0.585], 0.019, COBRE, 0.95);
  m.tubo([[-0.92, 1.42, -0.62], [-0.45, 1.42, -0.62]], 0.03, COBRE); m.tubo([[-0.45, 1.42, -0.62], [-0.16, 1.42, -0.62], [-0.16, 1.42, 0.52], [0.42, 1.42, 0.52], [0.42, 0.42, 0.52], [0.8, 0.42, 0.46]], 0.052, ISOL, 0.35, 0.13); m.tubo([[0.78, 0.42, 0.463], [1.02, 0.42, 0.42]], 0.03, COBRE); m.caixa([0.88, 0.42, 0.446], [0.09, 0.085, 0.085], LATAO, 0.9);
  return { solido: m, casca: k, vidro: g };
}

/** Desce a cena para deixar a faixa de cima livre para as etiquetas. */
const DESCE = 0.2;
export interface Cam { foco: V3; d: number; yaw: number; pitch: number }
const VS = `attribute vec3 p,n,c;attribute float s;uniform mat4 m;varying vec3 vp,vn,vc;varying float vs;void main(){vp=p;vn=n;vc=c;vs=s;gl_Position=m*vec4(p,1.);}`;
const FS = `precision mediump float;varying vec3 vp,vn,vc;varying float vs;uniform vec3 eye,ceu,chao;uniform float al,exp0;void main(){vec3 n=normalize(vn),v=normalize(eye-vp);if(dot(n,v)<0.)n=-n;vec3 l=normalize(vec3(.45,.95,.6)),l2=normalize(vec3(-.8,.35,.5));float d=max(dot(n,l),0.),d2=max(dot(n,l2),0.);vec3 a=mix(chao,ceu,n.y*.5+.5);vec3 r=reflect(-v,n);float env=smoothstep(-.1,.75,r.y)*.55+smoothstep(.82,.95,r.x*.35+r.y*.9)*.9;float f=pow(1.-max(dot(n,v),0.),4.);vec3 h=normalize(l+v);float sp=pow(max(dot(n,h),0.),mix(18.,90.,vs))*vs;vec3 k=vc*(a*.72+d*.92+d2*.28)+ceu*(sp*.75+vs*(env*.2+f*.5));k*=exp0;k=k/(1.+k*.22);gl_FragColor=vec4(pow(k,vec3(.4545)),mix(al,min(1.,al+f*.6),step(al,.99)));}`;
const FSC = `precision mediump float;varying vec3 vp;uniform vec3 fundo,grade;void main(){float r=length(vp.xz-vec2(.1,0.));vec2 g=abs(fract(vp.xz*2.)-.5);float w=.012+r*.004;float ln=max(smoothstep(.5-w,.5,g.x),smoothstep(.5-w,.5,g.y));vec2 a=abs(vp.xz-vec2(-1.3,-.1))-vec2(1.35,1.);vec2 b=abs(vp.xz-vec2(1.75,0.))-vec2(1.02,.72);float s=max(1.-smoothstep(-.12,.5,max(a.x,a.y)),1.-smoothstep(-.12,.42,max(b.x,b.y)));vec3 k=mix(fundo,grade,ln*.5);k=mix(k,fundo*.42,s*.62);gl_FragColor=vec4(k,1.-smoothstep(3.,6.2,r));}`;

export function criarTela(cv: HTMLCanvasElement) {
  const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const prog = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'shader'); gl.attachShader(p, h); } ['p', 'n', 'c', 's'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); return p; };
  const P = prog(VS, FS), Q = prog(VS, FSC), M = modelo(), chao = new Malha(); chao.quad([-7, 0, 7], [7, 0, 7], [7, 0, -7], [-7, 0, -7], [1, 1, 1], 0);
  const buf = (m: Malha) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW); return { b, n: m.v.length / 10 }; };
  const G = { s: buf(M.solido), k: buf(M.casca), g: buf(M.vidro), c: buf(chao) }, U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  let mvp = new Float32Array(16);
  const desenha = (b: { b: WebGLBuffer | null; n: number }) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.b); [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }); gl.drawArrays(gl.TRIANGLES, 0, b.n); };
  return {
    pinta(c: Cam, w: number, h: number, escuro: boolean, dentro: number) {
      const k = Math.min(2.5, devicePixelRatio || 1); if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } gl.viewport(0, 0, cv.width, cv.height);
      const eye = add(c.foco, [Math.sin(c.yaw) * Math.cos(c.pitch) * c.d, Math.sin(c.pitch) * c.d, Math.cos(c.yaw) * Math.cos(c.pitch) * c.d]), z = uni(sub(eye, c.foco)), x = uni(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(0.36), a = w / h, fy = a < 1 ? f * a * 1.12 : f, fx = fy / a, n = 0.1, r = 40;
      const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1], Pj = [fx, 0, 0, 0, 0, fy, 0, 0, 0, DESCE, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0];
      mvp = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let q = 0; q < 4; q++) mvp[j * 4 + i] += Pj[q * 4 + i] * V[j * 4 + q];
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(Q); gl.uniformMatrix4fv(U(Q, 'm'), false, mvp); gl.uniform3fv(U(Q, 'fundo'), escuro ? [0.06, 0.105, 0.14] : [0.8, 0.86, 0.89]); gl.uniform3fv(U(Q, 'grade'), escuro ? [0.2, 0.36, 0.44] : [0.56, 0.66, 0.71]); gl.depthMask(false); desenha(G.c); gl.depthMask(true);
      gl.useProgram(P); gl.uniformMatrix4fv(U(P, 'm'), false, mvp); gl.uniform3fv(U(P, 'eye'), eye); gl.uniform3fv(U(P, 'ceu'), escuro ? [0.62, 0.78, 0.92] : [0.95, 0.98, 1]); gl.uniform3fv(U(P, 'chao'), escuro ? [0.1, 0.13, 0.17] : [0.42, 0.44, 0.45]); gl.uniform1f(U(P, 'exp0'), escuro ? 0.86 : 1.1); gl.uniform1f(U(P, 'al'), 1); desenha(G.s);
      if (dentro < 0.02) desenha(G.k); else { gl.depthMask(false); gl.uniform1f(U(P, 'al'), 1 - dentro * 0.84); desenha(G.k); gl.depthMask(true); }
      gl.depthMask(false); gl.uniform1f(U(P, 'al'), 0.13); desenha(G.g); gl.depthMask(true);
    },
    /** Posição na tela de um ponto do modelo, com a profundidade. */
    onde(p: V3, w: number, h: number): [number, number, number] { const q = [0, 1, 2, 3].map((i) => mvp[i] * p[0] + mvp[4 + i] * p[1] + mvp[8 + i] * p[2] + mvp[12 + i]); return [(q[0] / q[3] / 2 + 0.5) * w, (0.5 - q[1] / q[3] / 2) * h, q[3]]; },
    fim() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
