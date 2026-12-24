/** Peças do alicate em 3D: garra, corpo com o visor e o fio de cobre. Fio no eixo x, garra em volta dele. */
import { Dados, type V3 } from './motor3d';

export const X_GARRA = 3.2;
const PRETO: V3 = [0.10, 0.115, 0.14], LARANJA: V3 = [0.95, 0.27, 0.04], COBRE: V3 = [0.86, 0.42, 0.17], ISOLACAO: V3 = [0.8, 0.1, 0.15];
type Vert = { p: V3; n: V3; uv?: [number, number] };
const tri = (d: Dados, c: V3, ...v: Vert[]) => v.forEach((x) => d.por(...x.p, ...x.n, ...c, ...(x.uv ?? [-1, -1])));
const quad = (d: Dados, c: V3, a: Vert, b: Vert, e: Vert, f: Vert) => { tri(d, c, a, b, e); tri(d, c, e, b, f); };

function cilindro(d: Dados, x0: number, x1: number, r: number, c: V3) {
  const N = 40, v = (x: number, i: number): Vert => { const a = (i / N) * 2 * Math.PI, s = Math.sin(a), k = Math.cos(a); return { p: [x, k * r, s * r], n: [0, k, s] }; };
  for (let i = 0; i < N; i++) {
    quad(d, c, v(x0, i), v(x1, i), v(x0, i + 1), v(x1, i + 1));
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) tri(d, c, { p: [x, 0, 0], n: [n, 0, 0] }, { ...v(x, i), n: [n, 0, 0] }, { ...v(x, i + 1), n: [n, 0, 0] });
  }
}

/** Arco de perfil retangular com cantos arredondados; ângulo contado a partir do alto. */
function arco(d: Dados, r0: number, r1: number, largura: number, canto: number, a0: number, a1: number, c: V3) {
  const perfil: { r: number; x: number; nr: number; nx: number }[] = [];
  const cr = (r0 + r1) / 2, hr = (r1 - r0) / 2 - canto, hx = largura / 2 - canto;
  for (let q = 0; q < 4; q++) for (let i = 0; i <= 5; i++) {
    const a = ((q + i / 5) * Math.PI) / 2, nr = Math.cos(a), nx = Math.sin(a);
    perfil.push({ r: cr + (q === 0 || q === 3 ? hr : -hr) + nr * canto, x: (q < 2 ? hx : -hx) + nx * canto, nr, nx });
  }
  const N = 56, v = (k: number, i: number): Vert => {
    const a = a0 + ((a1 - a0) * i) / N, s = Math.sin(a), q = Math.cos(a), f = perfil[k % perfil.length];
    return { p: [X_GARRA + f.x, q * f.r, s * f.r], n: [f.nx, q * f.nr, s * f.nr] };
  };
  for (let i = 0; i < N; i++) for (let k = 0; k < perfil.length; k++) quad(d, c, v(k, i), v(k + 1, i), v(k, i + 1), v(k + 1, i + 1));
  for (const i of [0, N]) {
    const a = i ? a1 : a0, z = (i ? 1 : -1) * Math.sign(a1 - a0), n: V3 = [0, -Math.sin(a) * z, Math.cos(a) * z];
    const meio: Vert = { p: [X_GARRA, Math.cos(a) * cr, Math.sin(a) * cr], n };
    for (let k = 0; k < perfil.length; k++) tri(d, c, meio, { ...v(k, i), n }, { ...v(k + 1, i), n });
  }
}

/** Caixa com todos os cantos arredondados. */
function caixa(d: Dados, centro: V3, meio: V3, r: number, c: V3) {
  const passos = (h: number) => [...Array.from({ length: 6 }, (_, i) => -h + (r * i) / 5), ...Array.from({ length: 6 }, (_, i) => h - r + (r * i) / 5)];
  for (let eixo = 0; eixo < 3; eixo++) for (const s of [-1, 1]) {
    const a = (eixo + 1) % 3, b = (eixo + 2) % 3, U = passos(meio[a]), V = passos(meio[b]);
    const v = (i: number, j: number): Vert => {
      const p: V3 = [0, 0, 0]; p[eixo] = s * meio[eixo]; p[a] = U[i]; p[b] = V[j];
      const q = p.map((x, k) => Math.max(-(meio[k] - r), Math.min(meio[k] - r, x))) as V3, w = p.map((x, k) => x - q[k]) as V3, l = Math.hypot(...w);
      const n = w.map((x) => x / l) as V3;
      return { p: q.map((x, k) => centro[k] + x + n[k] * r) as V3, n };
    };
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < V.length - 1; j++) quad(d, c, v(i, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1));
  }
}

export function montarAlicate(): Dados {
  const d = new Dados();
  cilindro(d, -5.75, 4.9, 0.15, COBRE);
  cilindro(d, -9, -5.75, 0.27, ISOLACAO);
  cilindro(d, 4.9, 8, 0.27, ISOLACAO);
  for (const s of [1, -1]) {
    arco(d, 1.63, 2.44, 0.66, 0.1, s * 0.022, s * (Math.PI - 0.3), PRETO);
    arco(d, 2.0, 2.18, 0.74, 0.03, s * 0.14, s * (Math.PI - 0.55), LARANJA);
  }
  caixa(d, [X_GARRA, -3.75, 0], [0.475, 1.7, 1.05], 0.3, LARANJA);
  caixa(d, [X_GARRA, -3.75, 0], [0.56, 1.5, 0.875], 0.25, PRETO);
  const x = X_GARRA - 0.566, n: V3 = [-1, 0, 0], v = (y: number, z: number, u: number, w: number): Vert => ({ p: [x, y, z], n, uv: [u, w] });
  quad(d, PRETO, v(-2.42, -0.76, 0, 0), v(-5.08, -0.76, 0, 1), v(-2.42, 0.76, 1, 0), v(-5.08, 0.76, 1, 1));
  return d;
}

/** Frente do aparelho: visor com o valor de agora, F1 a F4 e teclas. */
export function pintarFrente(cv: HTMLCanvasElement, texto: string, unidade: string, nome: string) {
  cv.width = 512; cv.height = 896;
  const x = cv.getContext('2d')!, letra = getComputedStyle(document.body).fontFamily;
  const caixaR = (cor: string, a: number, b: number, l: number, h: number, r: number) => { x.fillStyle = cor; x.beginPath(); x.roundRect(a, b, l, h, r); x.fill(); };
  x.fillStyle = '#161A20'; x.fillRect(0, 0, 512, 896);
  caixaR('#05070A', 30, 50, 452, 316, 26);
  x.fillStyle = '#FFE84A'; x.textAlign = 'center';
  let t = 158;
  do { x.font = `700 ${t}px ${letra}`; t -= 6; } while (x.measureText(texto).width > 420 && t > 60);
  x.fillText(texto, 256, 262);
  x.font = `600 42px ${letra}`; x.textAlign = 'left'; x.fillText(nome, 56, 112, 400); x.textAlign = 'right'; x.fillText(unidade, 456, 338);
  x.textAlign = 'center'; x.font = `700 36px ${letra}`;
  for (let i = 0; i < 4; i++) { caixaR('#E8480A', 36 + i * 114, 410, 98, 66, 16); x.fillStyle = '#fff'; x.fillText(`F${i + 1}`, 85 + i * 114, 456); }
  for (let b = 0; b < 2; b++) for (let a = 0; a < 3; a++) caixaR('#39414D', 46 + a * 150, 530 + b * 128, 122, 88, 44);
}
