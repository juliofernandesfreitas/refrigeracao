/** Peças comuns dos simuladores 3D (câmara fria e adega): materiais, formas básicas, ventilador, condensadora, compressor e tanque. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const hpTexto = (v) => ((v >= 1 ? Math.floor(v) : '') + ({ 0.2: '⅕', 0.25: '¼', 0.33: '⅓', 0.5: '½', 0.75: '¾' }[+(v % 1).toFixed(2)] || '')) + ' HP';
// ── Texturas desenhadas em canvas ──
export function textura(w, h, pintar, rx = 1, ry = 1, cor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (cor) t.colorSpace = T.SRGBColorSpace; return t;
}
let semente = 7; export const reiniciarSorte = () => { semente = 7; };
export const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
export const aletas = (rx, ry) => textura(64, 64, (g) => { g.fillStyle = '#767d83'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { g.fillStyle = '#e3e8eb'; g.fillRect(i, 0, 4, 64); g.fillStyle = '#31363a'; g.fillRect(i + 5, 0, 3, 64); } }, rx, ry);
export const ruido = (a, b, n) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) { g.globalAlpha = sorte() * 0.25; const s = 1 + sorte() * 3; g.fillRect(sorte() * w, sorte() * h, s, s); } };
export const nervura = textura(128, 8, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 8); for (let i = 0; i < 128; i += 16) { g.fillStyle = '#c4c4c4'; g.fillRect(i, 0, 2, 8); } }, 2, 1, false);

export const M = (cor, metal = 0, rug = 0.5, mais = {}) => new T.MeshStandardMaterial({ color: cor, metalness: metal, roughness: rug, ...mais });
export const m = {
  chapa: M(0xf3f6f7, 0.05, 0.42, { bumpMap: nervura, bumpScale: 0.6 }), espuma: M(0xffffff, 0, 1, { map: textura(128, 128, ruido('#f0b93c', '#9a6410', 900)) }),
  aco: M(0xc9d0d5, 0.9, 0.3), galv: M(0xaab3ba, 0.85, 0.42), alu: M(0xdde2e5, 0.65, 0.36), cobre: M(0xd9733a, 0.95, 0.25), latao: M(0xd7a83a, 0.9, 0.3),
  preto: M(0x15181b, 0.25, 0.38), borracha: M(0x1b1d1f, 0, 0.9), cinza: M(0x3c464f, 0.5, 0.5), azul: M(0x0d5cc4, 0.25, 0.4), pvc: M(0xf7f7f5, 0, 0.35),
  piso: M(0xffffff, 0.05, 0.55, { map: textura(256, 256, ruido('#8fa3ad', '#dfe9ee', 1500), 3, 3) }),
  tira: new T.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.34, roughness: 0.12, side: T.DoubleSide, depthWrite: false }),
  vidro: new T.MeshPhysicalMaterial({ color: 0x46d07a, roughness: 0.05, clearcoat: 1, emissive: 0x0a5a2a, emissiveIntensity: 0.5 }),
  serp: M(0xffffff, 0.6, 0.45, { map: aletas(60, 1) }), serp2: M(0xffffff, 0.6, 0.45, { map: aletas(34, 1) }), fundo: M(0x0d1113, 0, 0.95), flex: M(0xe9eef0, 0, 0.55), verde: M(0x18b357, 0, 0.4),
  vidroPorta: new T.MeshPhysicalMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.16, roughness: 0.03, side: T.DoubleSide, depthWrite: false }),
  concreto: M(0x9aa5ab, 0, 0.9), gabinete: M(0xe8edef, 0.1, 0.45), motor: M(0x2d7f86, 0.35, 0.42), placa: M(0xe9eef1, 0.3, 0.4), filtro: M(0x1e7d3c, 0.3, 0.35), caixaQ: M(0xdfe5e8, 0.1, 0.45),
  visor: M(0x08131f, 0, 0.2, { emissive: 0x0a66ff, emissiveIntensity: 0.9 }), luzVerde: M(0x17c964, 0, 0.3, { emissive: 0x17c964, emissiveIntensity: 1.2 }), luzAmbar: M(0xffb000, 0, 0.3, { emissive: 0xffb000, emissiveIntensity: 0.15 }), luzVermelha: M(0xff3b30, 0, 0.3, { emissive: 0xff3b30, emissiveIntensity: 0.15 }),
  led: M(0xffffff, 0, 0.4, { emissive: 0xe8f6ff, emissiveIntensity: 1.6 }),
};

// ── Construção ──
export function por(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = !mat.transparent; o.receiveShadow = true; g.add(o); return o;
}
export const cx = (a, b, c) => new T.BoxGeometry(a, b, c);
export const red = (a, b, c, raio = 0.008, s = 2) => new RoundedBoxGeometry(a, b, c, s, raio);
export const cil = (a, h, b = a, n = 28) => new T.CylinderGeometry(a, b, h, n);
/** Tubo com curvas arredondadas passando pelos pontos. */
export function tubo(g, pts, raio, mat, curva = 0.07) {
  const p = pts.map((q) => new T.Vector3(...q)), c = new T.CurvePath(); let ini = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const la = p[i].distanceTo(p[i - 1]), lb = p[i].distanceTo(p[i + 1]), k = Math.min(curva, la / 2, lb / 2);
    const a = p[i].clone().lerp(p[i - 1], k / la), b = p[i].clone().lerp(p[i + 1], k / lb);
    if (ini.distanceTo(a) > 1e-4) c.add(new T.LineCurve3(ini, a)); c.add(new T.QuadraticBezierCurve3(a, p[i], b)); ini = b;
  }
  c.add(new T.LineCurve3(ini, p[p.length - 1]));
  return por(g, new T.TubeGeometry(c, pts.length * 22, raio, 12), mat);
}
export const instancias = (g, geo, mat, lista) => {
  const o = new T.InstancedMesh(geo, mat, lista.length), q = new T.Object3D(), cor = new T.Color();
  lista.forEach((l, i) => { q.position.set(l.x, l.y, l.z); q.rotation.set(l.rx || 0, l.ry || 0, 0, 'YXZ'); q.scale.setScalar(l.s || 1); q.updateMatrix(); o.setMatrixAt(i, q.matrix); o.setColorAt(i, cor.set(l.cor || '#fff')); });
  o.castShadow = o.receiveShadow = true; g.add(o); return o;
};

export const helices = [];
/** Hélice: pás torcidas, cubo, aro e grade, virada para +z. */
export function ventilador(pai, x, y, z, raio, rx = 0, pas = 5) {
  const v = new T.Group(); v.position.set(x, y, z); v.rotation.x = rx; pai.add(v);
  por(v, cil(raio * 1.04, 0.012), m.fundo, 0, 0, -0.05, Math.PI / 2);
  por(v, new T.TorusGeometry(raio * 1.06, raio * 0.075, 12, 48), m.preto);
  const h = new T.Group(); v.add(h); helices.push(h);
  const forma = new T.Shape(); forma.moveTo(0, -raio * 0.1); forma.quadraticCurveTo(raio * 0.6, -raio * 0.42, raio * 0.93, -raio * 0.22); forma.quadraticCurveTo(raio, raio * 0.1, raio * 0.86, raio * 0.3); forma.quadraticCurveTo(raio * 0.4, raio * 0.22, 0, raio * 0.1);
  const geo = new T.ExtrudeGeometry(forma, { depth: 0.004, bevelEnabled: false, curveSegments: 8 });
  for (let i = 0; i < pas; i++) { const b = new T.Group(); b.rotation.z = (i / pas) * Math.PI * 2; h.add(b); por(b, geo, m.cinza, 0, 0, -0.015, -0.42); }
  por(h, cil(raio * 0.2, 0.05), m.preto, 0, 0, 0, Math.PI / 2);
  const fios = []; for (let i = 1; i <= 6; i++) fios.push(new T.TorusGeometry((raio * i) / 6, 0.0022, 5, 44));
  for (let i = 0; i < 4; i++) fios.push(new T.BoxGeometry(raio * 2.1, 0.005, 0.005).rotateZ((i * Math.PI) / 4));
  por(v, mergeGeometries(fios.map((f) => f.toNonIndexed())), m.aco, 0, 0, 0.035);
}
export const curvas = (g, x, ys, zs) => { for (const y of ys) for (const z of zs) por(g, new T.TorusGeometry(0.028, 0.008, 8, 16, Math.PI), m.cobre, x, y, z, 0, 0, -Math.PI / 2); };
export const torno = (g, pts, mat, x, y, z) => por(g, new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 48), mat, x, y, z);
// ── Máquina: unidade condensadora, compressor e tanque ──
export const UX = 2.88, TX = UX + 0.24, TZ = 0.28, CX = UX - 0.18, CZ = 0.22;
export const chapas = []; // gabinete da carenada, que fica transparente para mostrar o que tem dentro
export function fazerCondensadora(g, tipo, hp) {
  por(g, red(1.1, 0.1, 1.3, 0.015), m.concreto, UX, 0.05, 0);
  for (const x of [-0.36, 0.36]) { por(g, red(0.06, 0.06, 1.1), m.cinza, UX + x, 0.17, 0); for (const z of [-0.42, 0.42]) por(g, cil(0.035, 0.045), m.borracha, UX + x, 0.122, z); }
  por(g, red(0.8, 0.02, 1.08), m.cinza, UX, 0.21, 0);
  por(g, red(0.8, 0.66, 0.13, 0.008), m.serp2, UX, 0.56, -0.44);
  for (const s of [-1, 1]) por(g, red(0.02, 0.69, 0.17), m.galv, UX + s * 0.405, 0.56, -0.44);
  curvas(g, UX + 0.415, [0, 1, 2, 3, 4, 5].map((i) => 0.3 + i * 0.1), [-0.44]);
  if (tipo !== 'carenada') {
    por(g, red(0.84, 0.7, 0.03, 0.01), m.azul, UX, 0.565, -0.35);
    if (hp < 4) ventilador(g, UX, 0.57, -0.3, 0.27); else if (hp < 10) for (const s of [-1, 1]) ventilador(g, UX + s * 0.205, 0.57, -0.3, 0.178); else for (const s of [-1, 1]) for (const a of [-1, 1]) ventilador(g, UX + s * 0.205, 0.57 + a * 0.17, -0.3, 0.145);
    return;
  }
  const c = new T.Group(); g.add(c); const y = 0.61, zf = 0.6;
  por(c, red(0.88, 0.78, 1.0, 0.02, 3), m.gabinete, UX, y, 0.1); por(c, red(0.92, 0.03, 1.06, 0.012), m.azul, UX, 1.01, 0.1);
  por(c, cil(0.29, 0.01), m.fundo, UX, y, zf + 0.002, Math.PI / 2); ventilador(c, UX, y, zf + 0.045, 0.27);
  for (let i = 0; i < 9; i++) por(c, cx(0.012, 0.03, 0.5), m.fundo, UX + 0.441, 0.4 + i * 0.05, 0.2);
  for (const z of [-0.18, 0.52]) por(c, cil(0.012, 0.01), m.aco, UX + 0.443, 0.9, z, 0, 0, Math.PI / 2); por(c, red(0.01, 0.1, 0.16, 0.003), m.azul, UX + 0.442, 0.9, -0.28);
  c.traverse((o) => { if (o.isMesh) chapas.push(o); });
}
/** Devolve onde a descarga sai e onde a sucção entra. */
export function fazerCompressor(g, tipo) {
  const x = CX, z = CZ;
  if (tipo === 'semi') {
    const y = 0.4; por(g, cil(0.125, 0.3, 0.125, 40), m.motor, x, y, z - 0.03, Math.PI / 2); por(g, cil(0.14, 0.022, 0.14, 40), m.motor, x, y, z - 0.18, Math.PI / 2); por(g, cil(0.14, 0.022, 0.14, 40), m.motor, x, y, z + 0.12, Math.PI / 2); por(g, cil(0.105, 0.05, 0.12, 40), m.motor, x, y, z + 0.155, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; por(g, cil(0.01, 0.014, 0.01, 6), m.aco, x + Math.cos(a) * 0.126, y + Math.sin(a) * 0.126, z + 0.136, Math.PI / 2); }
    por(g, red(0.2, 0.1, 0.2, 0.012), m.motor, x, y + 0.14, z - 0.02); por(g, red(0.22, 0.045, 0.22, 0.01), m.motor, x, y + 0.205, z - 0.02); for (let i = 0; i < 5; i++) por(g, red(0.2, 0.02, 0.01, 0.003), m.motor, x, y + 0.234, z - 0.1 + i * 0.04);
    for (const a of [-0.09, 0.09]) for (const b of [-0.1, 0.1]) por(g, cil(0.008, 0.014, 0.008, 6), m.aco, x + a, y + 0.235, z - 0.02 + b);
    por(g, red(0.13, 0.11, 0.07, 0.01), m.preto, x + 0.145, y + 0.04, z - 0.08, 0, Math.PI / 2); for (const b of [-0.14, 0.1]) por(g, red(0.24, 0.07, 0.05), m.motor, x, 0.255, z + b);
    por(g, red(0.05, 0.05, 0.05), m.latao, x - 0.14, 0.44, z); por(g, cil(0.016, 0.05), m.latao, x, 0.65, z - 0.02);
    return { topo: 0.66, zt: z - 0.02, ys: 0.44, xs: x - 0.15 };
  }
  if (tipo === 'carenada') {
    torno(g, [[0, 0], [0.085, 0], [0.095, 0.03], [0.095, 0.3], [0.1, 0.305], [0.1, 0.325], [0.095, 0.33], [0.09, 0.39], [0.06, 0.42], [0, 0.428]], m.preto, x, 0.245, z);
    por(g, red(0.24, 0.014, 0.24), m.preto, x, 0.245, z); por(g, red(0.1, 0.13, 0.06, 0.012), m.cinza, x, 0.45, z + 0.11); por(g, red(0.1, 0.05, 0.004, 0.001), m.placa, x, 0.34, z + 0.096);
    return { topo: 0.66, zt: z, ys: 0.5, xs: x - 0.1 };
  }
  torno(g, [[0, 0], [0.13, 0], [0.145, 0.02], [0.148, 0.17], [0.155, 0.175], [0.155, 0.19], [0.147, 0.195], [0.145, 0.27], [0.128, 0.33], [0.085, 0.365], [0, 0.378]], m.preto, x, 0.245, z);
  por(g, red(0.34, 0.014, 0.28), m.preto, x, 0.245, z); for (const a of [-1, 1]) for (const b of [-1, 1]) por(g, cil(0.018, 0.03), m.borracha, x + a * 0.145, 0.232, z + b * 0.115);
  por(g, red(0.11, 0.12, 0.07, 0.012), m.cinza, x - 0.02, 0.47, z + 0.16); por(g, red(0.12, 0.05, 0.004, 0.001), m.placa, x + 0.03, 0.34, z + 0.15);
  return { topo: 0.6, zt: z, ys: 0.52, xs: x - 0.13 };
}

export function fazerTanque(t) {
  torno(t, [[0, 0], [0.05, 0.004], [0.085, 0.03], [0.09, 0.05], [0.09, 0.33], [0.085, 0.352], [0.05, 0.378], [0, 0.383]], m.preto, TX, 0.235, TZ); por(t, cil(0.07, 0.02), m.preto, TX, 0.23, TZ);
  por(t, cil(0.016, 0.06), m.latao, TX, 0.64, TZ); por(t, red(0.05, 0.035, 0.035), m.latao, TX, 0.67, TZ); por(t, cil(0.011, 0.05), m.latao, TX + 0.04, 0.67, TZ, 0, 0, Math.PI / 2);
  const y = 0.74; por(t, new T.CapsuleGeometry(0.035, 0.1, 8, 24), m.filtro, TX - 0.1, y, TZ, 0, 0, Math.PI / 2);
  por(t, cil(0.024, 0.035), m.latao, TX - 0.25, y, TZ, Math.PI / 2); por(t, cil(0.017, 0.006), m.vidro, TX - 0.25, y, TZ + 0.02, Math.PI / 2); por(t, cil(0.012, 0.08), m.latao, TX - 0.25, y, TZ, 0, 0, Math.PI / 2);
}
