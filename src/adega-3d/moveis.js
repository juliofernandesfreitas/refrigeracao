/** Materiais e móveis da adega 3D: madeira, tijolo, pedra, garrafas, nichos, barril, portas e o que fica na sala em volta. */
import * as T from 'three';
import { M, cil, m, por, red, sorte, textura, tubo } from '../camara-fria/pecas.js';
import { CAVES, CAVE_ALTURA, CAVE_LARGURA } from './evaporadora';

const feitos = {}; /** Cria o material uma vez só: as texturas são pesadas. */
const so = (k, f) => (feitos[k] ||= f());
let sd = 7; export const reiniciar = () => { sd = 7; }; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
const torneado = (p, n = 20) => new T.LatheGeometry(p.map((q) => new T.Vector2(...q)), n);

// ── Texturas ──
const madeira = (a, b) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.08 + sorte() * 0.25; g.lineWidth = 0.6 + sorte() * 2; const y = sorte() * h, k = sorte() * 9; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 60 + k) * 5); g.stroke(); } g.globalAlpha = 1; };
const pedra = (a, b, n) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = b; g.globalAlpha = sorte() * 0.16; g.beginPath(); g.ellipse(sorte() * w, sorte() * h, 3 + sorte() * 26, 2 + sorte() * 10, sorte() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
const placas = (a, b, l) => (g, w, h) => { pedra(a, b, 260)(g, w, h); g.strokeStyle = l; g.lineWidth = 4; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo((i * w) / 2, 0); g.lineTo((i * w) / 2, h); g.moveTo(0, (i * h) / 2); g.lineTo(w, (i * h) / 2); g.stroke(); } };
const tijolo = (g, w, h) => { g.fillStyle = '#cbb9a2'; g.fillRect(0, 0, w, h); const a = h / 8, l = w / 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const q = sorte(); g.fillStyle = `hsl(${10 + q * 12},${42 + q * 16}%,${36 + sorte() * 17}%)`; g.beginPath(); g.roundRect(i * l + (j % 2 ? l / 2 : 0) + 3, j * a + 3, l - 6, a - 6, 4); g.fill(); g.fillStyle = '#0002'; for (let k = 0; k < 14; k++) g.fillRect(i * l + (j % 2 ? l / 2 : 0) + sorte() * l, j * a + sorte() * a, 3, 2); } };
const rocha = (g, w, h) => { g.fillStyle = '#6f6558'; g.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) { const a = h / 9; for (let x = -30 - sorte() * 40; x < w;) { const l = 45 + sorte() * 75; g.fillStyle = `hsl(${32 + sorte() * 12},${14 + sorte() * 14}%,${52 + sorte() * 20}%)`; g.beginPath(); g.roundRect(x + 2, j * a + 2, l - 4, a - 4, 12); g.fill(); g.fillStyle = '#0001'; g.fillRect(x + 6, j * a + a * 0.6, l - 12, a * 0.3); x += l; } } };
const concreto = (g, w, h) => { pedra('#a3a8aa', '#5f666a', 420)(g, w, h); g.strokeStyle = '#7f8588'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.fillStyle = '#565c60'; for (const x of [0.2, 0.8]) for (const y of [0.22, 0.78]) { g.beginPath(); g.arc(w * x, h * y, 9, 0, 7); g.fill(); } };
const tabuas = (g, w, h) => { for (let i = 0; i < 8; i++) { g.save(); g.beginPath(); g.rect(0, (i * h) / 8, w, h / 8); g.clip(); madeira(['#b67d45', '#a86f3a', '#bf8850'][i % 3], '#5f3512')(g, w, h); g.restore(); g.fillStyle = '#4a2a10'; g.fillRect(0, (i * h) / 8, w, 2); } };
const ripas = (q, w, h) => { q.fillStyle = '#1d120a'; q.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { q.save(); q.beginPath(); q.rect((i * w) / 16 + 4, 0, w / 16 - 10, h); q.clip(); madeira(['#9a6336', '#8d5629'][i % 2], '#4a2810')(q, w, h); q.restore(); } };
const fosco = (nome, rug, pintar, metal = 0, lado = 512) => () => so(nome, () => M(0xffffff, metal, rug, { map: textura(lado, lado, pintar) }));

/** Materiais. Os de parede e piso têm textura em metros: o desenho não estica quando a medida muda. */
export const mat = {
  nogueira: fosco('nogueira', 0.5, madeira('#7a4522', '#2f1606')), porta: fosco('porta', 0.5, madeira('#6e3c1c', '#2a1204')), pinho: fosco('pinho', 0.6, madeira('#dca564', '#8a5523')), carvalho: fosco('carvalho', 0.6, madeira('#c98d4e', '#6d3c14')),
  tijolo: fosco('tijolo', 0.9, tijolo), rocha: fosco('rocha', 0.95, rocha, 0, 1024), concreto: fosco('concreto', 0.85, concreto), ripado: fosco('ripado', 0.5, ripas), reboco: fosco('reboco', 0.92, pedra('#efe6d6', '#c9b698', 200)),
  grafite: fosco('grafite', 0.45, pedra('#2b3036', '#aeb9c4', 300), 0.1), clara: fosco('clara', 0.9, pedra('#dfe5e6', '#bcc8cb', 90)), assoalho: fosco('assoalho', 0.42, tabuas), placasT: fosco('placasT', 0.55, placas('#a98d6d', '#5b4028', '#6e573f')), placasC: fosco('placasC', 0.25, placas('#d9d6d0', '#9a948a', '#b9b4aa'), 0.05),
  cimento: fosco('cimento', 0.35, pedra('#7d8488', '#c9d0d4', 400), 0.1), marmore: fosco('marmore', 0.18, pedra('#f3f1ec', '#8b8f96', 90)),
  branco: () => so('branco', () => M(0xf4f6f7, 0.05, 0.45)), preto: () => so('preto', () => M(0x17191c, 0.5, 0.4)), aco: () => so('acoE', () => M(0x23262a, 0.7, 0.45)),
  vidro: () => so('vidro', () => new T.MeshPhysicalMaterial({ color: 0xd9f3ff, transparent: true, opacity: 0.14, roughness: 0.02, side: T.DoubleSide, depthWrite: false })),
  taca: () => so('taca', () => new T.MeshPhysicalMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.35, roughness: 0.02 })),
  cor: (c, rug = 0.9) => so('c' + c + rug, () => M(c, 0, rug)), luz: (c, i = 2.4) => so('l' + c + i, () => M(c, 0, 0.4, { emissive: c, emissiveIntensity: i })),
};
/** Chapa reta com a textura em metros: `passo` é quantos metros a imagem cobre. */
export function bloco(g, a, b, c, mt, x, y, z, passo = 1.1) {
  const q = new T.BoxGeometry(a, b, c), uv = q.attributes.uv, n = q.attributes.normal, p = q.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z; if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, X / passo, Z / passo); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, Z / passo, Y / passo); else uv.setXY(i, X / passo, Y / passo); }
  return por(g, q, mt, x, y, z);
}
export const pecas = (g, geo, mt, lista) => { if (!lista.length) return null; const o = new T.InstancedMesh(geo, mt, lista.length), q = new T.Object3D(); lista.forEach((l, i) => { q.position.set(l[0], l[1], l[2]); q.rotation.set(l[3] || 0, l[4] || 0, l[5] || 0); q.updateMatrix(); o.setMatrixAt(i, q.matrix); }); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export const led = (g, a, b, c, x, y, z, cor = 0xffdb9e) => por(g, new T.BoxGeometry(a, b, c), mat.luz(cor), x, y, z);

// ── Garrafas ──
const perfil = [[0, 0.004], [0.03, 0], [0.037, 0.006], [0.0375, 0.19], [0.034, 0.212], [0.018, 0.236], [0.0145, 0.25], [0.014, 0.3], [0, 0.3]], capsula = [[0.0152, 0.243], [0.0152, 0.287], [0.0165, 0.29], [0.0165, 0.3], [0.013, 0.3025], [0, 0.3025]];
const rotulo = (g) => { g.fillStyle = '#f6eedb'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#a07b2c'; g.lineWidth = 4; g.strokeRect(10, 10, 236, 108); g.fillStyle = '#6d1023'; g.beginPath(); g.arc(128, 42, 17, 0, 7); g.fill(); g.fillStyle = '#332'; g.fillRect(58, 72, 140, 9); g.fillRect(84, 90, 88, 5); g.fillRect(96, 101, 64, 4); };
const VIDROS = ['#16301c', '#20130f', '#0f2415', '#2c1a10', '#3d4a1c'], CAPS = ['#7d0f22', '#b48a2e', '#181818', '#5a0c1a', '#c9ccd1', '#234a7c'];
/** Desenha as garrafas da lista [x, y, z, rx, ry, rz]. Com muitas, usa menos faces para não pesar no celular. */
export function garrafas(g, L) {
  if (!L.length) return; const n = L.length > 500 ? 10 : 16, q = new T.Object3D(), c = new T.Color();
  const mv = so('gv', () => M(0xffffff, 0.1, 0.12)), mc = so('gc', () => M(0xffffff, 0.45, 0.35)), mr = so('gr', () => M(0xffffff, 0, 0.7, { map: textura(256, 128, rotulo), side: T.DoubleSide }));
  [[torneado(perfil, n), mv], [torneado(capsula, n), mc], [new T.CylinderGeometry(0.0384, 0.0384, 0.085, n, 1, true, -1.3, 2.6).translate(0, 0.1, 0), mr]].forEach(([geo, mt], k) => {
    const o = new T.InstancedMesh(geo, mt, L.length);
    L.forEach((l, i) => { q.position.set(l[0], l[1], l[2]); q.rotation.set(l[3] || 0, l[4] || 0, l[5] || 0); q.updateMatrix(); o.setMatrixAt(i, q.matrix); o.setColorAt(i, c.set(k === 0 ? VIDROS[(i * 7 + (i >> 3)) % 5] : k === 1 ? CAPS[((i * 5) ^ (i >> 2)) % 6] : '#fff')); });
    o.castShadow = k === 0; o.receiveShadow = true; g.add(o);
  });
  g.userData.garrafas = (g.userData.garrafas || 0) + L.length;
}
const deitada = Math.PI / 2;
/** Um casulo por garrafa, gargalo para fora: n colunas por k fileiras a partir de x0, y0. */
export function casulos(g, L, x0, n, y0, k, mt, z) {
  if (n < 1 || k < 1) return; const p = 0.098, v = [], h = [];
  for (let i = 0; i <= n; i++) v.push([x0 + i * p, y0 + (k * p) / 2, z + 0.15]); for (let j = 0; j <= k; j++) h.push([x0 + (n * p) / 2, y0 + j * p, z + 0.15]);
  pecas(g, new T.BoxGeometry(0.016, k * p + 0.016, 0.28), mt, v); pecas(g, new T.BoxGeometry(n * p + 0.016, 0.014, 0.276), mt, h);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) if (rnd() > 0.1) L.push([x0 + (i + 0.5) * p, y0 + j * p + 0.045, z + 0.03, deitada]);
}
/** Nicho em X, com garrafas empilhadas nos quatro vãos. */
export function colmeia(g, L, x0, y0, t, mt, z) {
  for (const d of [0, t]) { por(g, red(t, 0.022, 0.3, 0.003), mt, x0 + t / 2, y0 + d, z + 0.16); por(g, red(0.022, t, 0.3, 0.003), mt, x0 + d, y0 + t / 2, z + 0.16); }
  for (const s of [-1, 1]) por(g, red(t * 1.4, 0.018, 0.29, 0.003), mt, x0 + t / 2, y0 + t / 2, z + 0.155, 0, 0, (s * Math.PI) / 4);
  const cx = x0 + t / 2, cy = y0 + t / 2, f = (u, v) => L.push([cx + u, cy + v, z + 0.035 + rnd() * 0.01, deitada]);
  for (let a = 0; a < 3; a++) { for (let i = 0; i < 4 - a; i++) f((i - (3 - a) / 2) * 0.083, -t / 2 + 0.052 + a * 0.0715); for (let i = 0; i <= a; i++) f((i - a / 2) * 0.083, 0.07 + a * 0.0715); if (0.075 + a * 0.0715 < t / 2 - 0.05) for (let i = 0; i <= a; i++) for (const s of [-1, 1]) f(s * (0.075 + a * 0.0715), (i - a / 2) * 0.083); }
}
/** Garrafas deitadas de lado, com o rótulo à mostra, em pinos de aço. topo(x) dá a altura livre. */
export function pinos(g, L, xs, y0, topo, z) {
  const P = [], R = {};
  for (const x of xs) { const n = Math.floor((topo(x + 0.15) - 0.08 - y0) / 0.105) + 1; if (n < 1) continue; for (const s of [0.09, 0.21]) (R[n] ||= []).push([x + s, y0 + ((n - 1) * 0.105) / 2 - 0.045, z + 0.01]); for (let j = 0; j < n; j++) { for (const s of [0.09, 0.21]) P.push([x + s, y0 + j * 0.105 - 0.043, z + 0.08, deitada]); if (rnd() > 0.06) L.push([x + 0.3, y0 + j * 0.105, z + 0.07, 0, 0, deitada]); } }
  for (const n in R) pecas(g, new T.BoxGeometry(0.016, n * 0.105, 0.014), mat.preto(), R[n]); pecas(g, cil(0.0045, 0.14, 0.0045, 6), m.aco, P);
}
/** Pilha de garrafas deitadas numa prateleira de largura w. */
export const pilha = (L, x, y, z, w, f) => { for (let a = 0; a < f; a++) { const n = Math.floor((w - 0.02) / 0.083) - (a % 2); for (let i = 0; i < n; i++) L.push([x - ((Math.floor((w - 0.02) / 0.083) - 1) * 0.083) / 2 + i * 0.083 + (a % 2) * 0.041, y + 0.04 + a * 0.0715, z, deitada]); } };
/** Fila de garrafas em pé. */
export const emPe = (L, x, y, z, w, passo = 0.12) => { const n = Math.floor(w / passo); for (let i = 0; i < n; i++) L.push([x + (i - (n - 1) / 2) * passo, y, z, 0, rnd() * 0.3 - 0.15]); };
export const tacas = (g, l) => { const q = torneado([[0, 0], [0.034, 0.002], [0.004, 0.01], [0.004, 0.09], [0.03, 0.12], [0.038, 0.15], [0.03, 0.2]], 24); l.forEach((p) => por(g, q, mat.taca(), ...p)); };

// ── Móveis e casa ──
export function barril(g, x, y, z, k = 1) {
  const b = new T.Group(); b.position.set(x, y, z); b.scale.setScalar(k); g.add(b);
  por(b, torneado([[0, 0.03], [0.22, 0.03], [0.22, 0], [0.24, 0], [0.27, 0.12], [0.3, 0.3], [0.305, 0.42], [0.3, 0.54], [0.27, 0.72], [0.24, 0.84], [0.22, 0.84], [0.22, 0.81], [0, 0.81]], 40), mat.carvalho());
  for (const [h, r] of [[0.06, 0.258], [0.2, 0.288], [0.64, 0.288], [0.78, 0.258]]) por(b, cil(r, 0.04, r, 40), m.galv, 0, h, 0); return b;
}
export const pendente = (g, x, y, z, H) => { por(g, cil(0.004, H - y, 0.004, 8), m.preto, x, (H + y) / 2, z); por(g, cil(0.02, 0.05), m.preto, x, y, z); por(g, new T.SphereGeometry(0.045, 20, 16), mat.luz(0xffc46a, 2.2), x, y - 0.06, z); };
export const banco = (g, x, z, mt) => { por(g, cil(0.17, 0.04, 0.16, 30), mt, x, 0.66, z); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; por(g, cil(0.011, 0.66), m.preto, x + Math.cos(a) * 0.14, 0.32, z + Math.sin(a) * 0.14, Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08); } por(g, new T.TorusGeometry(0.145, 0.007, 8, 30), m.preto, x, 0.24, z, Math.PI / 2); };
export function sofa(g, x, z, ry, w, cor) {
  const s = new T.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); const q = mat.cor(cor), n = Math.max(1, Math.round((w - 0.3) / 0.65)), l = (w - 0.3) / n;
  por(s, red(w, 0.24, 0.8, 0.05), q, 0, 0.27, 0); por(s, red(w, 0.5, 0.2, 0.07), q, 0, 0.58, -0.32); for (const k of [-1, 1]) por(s, red(0.18, 0.34, 0.8, 0.06), q, k * (w / 2 - 0.05), 0.42, 0);
  for (let i = 0; i < n; i++) por(s, red(l - 0.01, 0.14, 0.6, 0.05), q, -w / 2 + 0.15 + l * (i + 0.5), 0.44, 0.08); for (const k of [-1, 1]) for (const d of [-0.3, 0.3]) por(s, cil(0.018, 0.15), mat.nogueira(), k * (w / 2 - 0.1), 0.075, d); por(s, red(0.36, 0.34, 0.12, 0.05), mat.cor(0xf2b632), -w / 2 + 0.34, 0.64, -0.13, -0.3);
}
export function planta(g, x, z, k = 1) {
  const p = new T.Group(); p.position.set(x, 0, z); p.scale.setScalar(k); g.add(p); por(p, torneado([[0, 0], [0.13, 0], [0.18, 0.34], [0.16, 0.34], [0.155, 0.3], [0, 0.3]], 30), mat.branco()); const f = new T.SphereGeometry(0.5, 14, 8).scale(0.2, 1, 0.035);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.25 + (i % 4) * 0.17, h = 0.7 + (i % 5) * 0.1; por(p, f, mat.cor(i % 2 ? 0x36a84e : 0x1f8a3b, 0.6), Math.sin(a) * r * 0.5, h - r * 0.28, Math.cos(a) * r * 0.5, r, a, 0).rotation.order = 'YXZ'; }
}
export const tapete = (g, x, z, w, d, c) => por(g, red(w, 0.012, d, 0.005), mat.cor(c, 1), x, 0.008, z);
export const cadeira = (g, x, z, ry) => { const c = new T.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); const q = mat.cor(0x1d6f8c, 0.85); por(c, red(0.42, 0.06, 0.42, 0.02), q, 0, 0.46, 0); por(c, red(0.42, 0.36, 0.04, 0.02), q, 0, 0.72, -0.2); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) por(c, cil(0.014, 0.45), mat.nogueira(), a, 0.22, b); };
export const quadro = (g, x, y, z, a, b) => { por(g, red(0.5, 0.66, 0.03), m.preto, x, y, z); por(g, new T.PlaneGeometry(0.44, 0.6), mat.cor(a, 0.8), x, y, z + 0.017); por(g, new T.CircleGeometry(0.13, 30), mat.cor(b, 0.8), x + 0.04, y + 0.08, z + 0.019); };
export const grade = (g, x, y, z, w) => { por(g, red(w + 0.06, 0.27, 0.02), mat.preto(), x, y, z); const l = []; for (let i = 0; i < 7; i++) l.push([x, y - 0.1 + i * 0.033, z + 0.016, 0.5]); pecas(g, new T.BoxGeometry(w, 0.01, 0.03), m.aco, l); };

/** Porta com quadro e vidro, de abrir. lado 1 = dobradiça à direita. Devolve o grupo que gira. */
export function portaVidro(g, x, z, mt, w, h, lado = 1, miolo) {
  const P = new T.Group(); P.position.set(x + (lado * w) / 2, 0, z); g.add(P); const c = (-lado * w) / 2;
  for (const s of [-1, 1]) por(P, red(0.06, h, 0.06, 0.006), mt, c + s * (w / 2 - 0.03), h / 2 + 0.01, 0); for (const y of [0.045, h - 0.025]) por(P, red(w, 0.07, 0.06, 0.006), mt, c, y, 0);
  por(P, new T.PlaneGeometry(w - 0.1, h - 0.1), mat.vidro(), c, h / 2, 0); por(P, cil(0.013, Math.min(0.7, h * 0.35)), m.aco, c - lado * (w / 2 - 0.11), h * 0.5, 0.07); for (const s of [-1, 1]) por(P, cil(0.008, 0.05), m.aco, c - lado * (w / 2 - 0.11), h * 0.5 + s * h * 0.13, 0.045, Math.PI / 2);
  miolo?.(P, c); return P;
}

// ── Evaporadora preta de teto, 1 a 4 ventiladores, em tamanho real ──
const pretoF = () => so('pretoF', () => M(0x1d1f22, 0.35, 0.42));
const aleta = (n) => so('aleta' + n, () => M(0xffffff, 0.35, 0.4, { map: textura(64, 64, (g) => { g.fillStyle = '#0a3f8f'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { g.fillStyle = '#2f86ea'; g.fillRect(i, 0, 4, 64); } g.fillStyle = '#0006'; for (let j = 0; j < 64; j += 16) g.fillRect(0, j, 64, 3); }, 9 * n, 2) }));
/** Encostada no teto (topo em y). Conexões na ponta direita. helices recebe o que gira (no eixo z do grupo). */
export function fazerCave(g, x, y, z, n, helices) {
  const w = CAVES[n - 1].comp, A = CAVE_ALTURA, B = CAVE_LARGURA, e = new T.Group(), p = pretoF(); e.position.set(x, y - A / 2, z); g.add(e);
  por(e, new T.BoxGeometry(w - 0.1, A - 0.05, B - 0.03), aleta(n), -0.02, 0.01, 0); por(e, red(w, 0.012, B, 0.003), p, 0, A / 2 - 0.006, 0); por(e, red(w, 0.035, B, 0.008), p, 0, -A / 2 + 0.0175, 0);
  por(e, red(0.1, A, B, 0.004), p, w / 2 - 0.05, 0, 0); por(e, red(0.03, A, B, 0.004), p, -w / 2 + 0.015, 0, 0);
  for (let i = 1; i < n; i++) for (const s of [-1, 1]) por(e, red(0.012, A - 0.04, 0.006, 0.001), m.aco, w / 2 - 0.1 - ((w - 0.13) * i) / n, 0, s * (B / 2 - 0.01));
  por(e, red(0.12, 0.05, 0.2, 0.004), p, w / 2 - 0.07, -A / 2 - 0.025, -0.08);
  const aros = []; for (let k = 0; k < 9; k++) aros.push(new T.TorusGeometry(0.035 + k * 0.0115, 0.0018, 6, 48));
  for (let i = 0; i < n; i++) {
    const u = w / 2 - 0.13 - ((w - 0.16) * (i + 0.5)) / n, v = new T.Group(); v.position.set(u, -A / 2, 0); v.rotation.x = Math.PI / 2; e.add(v); // z local aponta para baixo
    por(v, new T.CylinderGeometry(0.142, 0.136, 0.05, 48, 1, true).rotateX(-Math.PI / 2), p, 0, 0, 0.024).material = so('aroF', () => M(0x1d1f22, 0.35, 0.42, { side: T.DoubleSide })); por(v, new T.CircleGeometry(0.136, 40), m.fundo, 0, 0, 0.004);
    const h = new T.Group(); h.position.z = 0.028; v.add(h); helices.push(h); for (let k = 0; k < 5; k++) { const b = new T.Group(); b.rotation.z = (k / 5) * 6.283; h.add(b); por(b, red(0.095, 0.055, 0.003, 0.001), m.cinza, 0.07, 0, 0, 0.45); } por(h, cil(0.03, 0.02), p, 0, 0, 0, Math.PI / 2);
    for (const a of aros) por(v, a, m.cinza, 0, 0, 0.052); for (let k = 0; k < 4; k++) por(v, new T.BoxGeometry(0.264, 0.003, 0.003), m.cinza, 0, 0, 0.054, 0, 0, k * 0.785); por(v, cil(0.034, 0.008), p, 0, 0, 0.056, Math.PI / 2);
    pecas(v, cil(0.006, 0.02, 0.006, 8), m.aco, [0, 1, 2, 3].map((k) => [Math.cos(k * 1.571 + 0.785) * 0.15, Math.sin(k * 1.571 + 0.785) * 0.15, 0.01, Math.PI / 2]));
  }
  return { xr: x + w / 2, xe: x - w / 2, yt: y };
}
export { tubo };
