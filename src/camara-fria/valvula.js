// Desenho da válvula de expansão termostática, do distribuidor e da solenoide. Formas copiadas das fotos do catálogo, sem marca.
// Medidas em metros na escala da cena; a válvula fica um pouco maior que a real para dar para ver no celular.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), n);
/** Sextavado com a quina quebrada, em pé, centrado na origem. */
function sextavado(r, h) { const c = Math.min(h * 0.18, r * 0.16), g = lathe([[0, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, h / 2 - c], [r - c, h / 2], [0, h / 2]], 6).toNonIndexed(); g.computeVertexNormals(); return g; }
/** Rosca macho: a base em 0 e a ponta em h, com a face de vedação no fim. */
function rosca(r, h, fios, furo = 0.6) {
  const p = [[0, 0], [r * 0.9, 0]], t = h * 0.86; for (let i = 0; i < fios; i++) p.push([r, (t * (i + 0.5)) / fios], [r * 0.9, (t * (i + 1)) / fios]);
  return lathe([...p, [r * 0.86, t], [r * (furo + 0.08), h], [r * furo, h], [r * furo, h * 0.5], [0, h * 0.5]]);
}
/** Porca de flange: sextavado e o pescoço que abraça o tubo. */
function porca(r, h) { const g = [sextavado(r, h), lathe([[0, 0], [r * 0.84, 0], [r * 0.84, h * 0.14], [r * 0.62, h * 0.5], [r * 0.5, h * 0.55], [0, h * 0.55]])]; g[1].translate(0, h / 2, 0); return g; }

function rotulo(linhas) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d');
  q.fillStyle = '#c3c9cd'; q.fillRect(0, 0, 512, 512); q.strokeStyle = '#ffffff'; q.globalAlpha = 0.16; for (let i = 20; i < 256; i += 5) { q.beginPath(); q.arc(256, 256, i, 0, 7); q.stroke(); }
  q.globalAlpha = 1; q.fillStyle = '#20262b'; q.textAlign = 'center'; q.textBaseline = 'middle';
  linhas.forEach(([txt, y, px]) => { q.font = `700 ${px}px Barlow Semi Condensed, sans-serif`; q.fillText(txt, 256, y); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

const inox = new T.MeshStandardMaterial({ color: 0xd3d8dc, metalness: 1, roughness: 0.2 });
const latao = new T.MeshStandardMaterial({ color: 0xe0a92e, metalness: 0.92, roughness: 0.27 });
const fosco = new T.MeshStandardMaterial({ color: 0xc08a2a, metalness: 0.85, roughness: 0.5 }); // latão forjado

/**
 * `y` e `z`: linha de líquido, no meio da saída da válvula. `yS`: meio da sucção, que passa em `zS`. A evaporadora termina em x = 0,15.
 * A válvula é angular: o líquido entra por baixo e sai de lado, para a evaporadora.
 */
export function desenharValvula(e, { y, z, yS, zS, rS, ext, dist, grande, linhas }, { por, tubo, m }) {
  const X = 0.36, k = grande ? 1.22 : 1, v = new T.Group(); v.position.set(X, y, z); v.scale.setScalar(k); e.add(v);
  const na = (dir, pos, geos, mat) => { const g = new T.Group(); g.position.set(...pos); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...dir).normalize()); v.add(g); for (const a of [geos].flat()) por(g, a, mat); return g; };
  // corpo forjado: miolo, ombro e pescoço que sobe até a cabeça
  por(v, lathe([[0, -0.03], [0.0165, -0.03], [0.0185, -0.026], [0.019, -0.014], [0.0215, -0.008], [0.0225, 0], [0.0215, 0.01], [0.0185, 0.017], [0.0175, 0.022], [0.0175, 0.036], [0.02, 0.04], [0.02, 0.046], [0, 0.046]]), fosco);
  if (grande) { // corpo maior: duas partes presas por parafusos
    por(v, new RoundedBoxGeometry(0.058, 0.013, 0.058, 3, 0.004), fosco, 0, 0.0235, 0); por(v, new RoundedBoxGeometry(0.056, 0.016, 0.056, 3, 0.004), fosco, 0, 0.008, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { por(v, sextavado(0.0062, 0.006), inox, a * 0.0215, 0.033, b * 0.0215); por(v, sextavado(0.0062, 0.006), inox, a * 0.0215, -0.003, b * 0.0215); }
  }
  // entrada, por baixo
  por(v, rosca(0.0135, 0.026, 7), latao, 0, -0.028, 0, Math.PI); na([0, -1, 0], [0, -0.055, 0], porca(0.0195, 0.02), latao);
  // saída, para a evaporadora
  na([-1, 0, 0], [-0.016, 0, 0], [lathe([[0, 0], [0.018, 0], [0.018, 0.008], [0.016, 0.011], [0, 0.011]]), rosca(0.0145, 0.03, 7)], latao); na([-1, 0, 0], [-0.048, 0, 0], porca(0.021, 0.019), latao);
  // ajuste do superaquecimento, inclinado, com tampa sextavada
  const d = [1, -0.75, 0.25]; na(d, [0.006, -0.002, 0.002], lathe([[0, 0], [0.0135, 0], [0.0135, 0.026], [0.015, 0.027], [0.015, 0.03], [0, 0.03]]), fosco);
  const t = na(d, [0.006, -0.002, 0.002], [], latao); por(t, sextavado(0.0165, 0.02), latao, 0, 0.04, 0); por(t, lathe([[0, 0], [0.0135, 0], [0.012, 0.004], [0, 0.005]]), latao, 0, 0.05, 0);
  // cabeça de inox: dois pratos soldados na beirada e o domo do capilar
  por(v, lathe([[0.016, 0.044], [0.0215, 0.046], [0.031, 0.0515], [0.0355, 0.0525], [0.0365, 0.0535], [0.0355, 0.0545], [0.0365, 0.0555], [0.0355, 0.0565], [0.033, 0.058], [0.0295, 0.0588], [0.0125, 0.0595], [0.008, 0.0625], [0.005, 0.067], [0.0032, 0.0685], [0, 0.0685]], 64), inox);
  const rot = new T.MeshStandardMaterial({ map: rotulo(linhas), metalness: 0.55, roughness: 0.38 }); por(v, new T.RingGeometry(0.0115, 0.0295, 64), rot, 0, 0.0601, 0, -Math.PI / 2);

  // capilar: sai do domo, dá as voltas do rolo e desce até o bulbo
  const pts = [], voltas = 6, R = 0.049, y0 = 0.084, passo = 0.0036, P = (a, r, h) => pts.push(new T.Vector3(X + Math.cos(a) * r * k, y + h * k, z + Math.sin(a) * r * k));
  pts.push(new T.Vector3(X, y + 0.066 * k, z), new T.Vector3(X, y + 0.074 * k, z)); P(0.2, 0.012, 0.08); P(0.7, 0.032, 0.0825);
  const fim = 2 * Math.PI * voltas + Math.PI * 1.22; for (let a = 1.3; a <= fim; a += Math.PI / 12) P(a, R + Math.sin(a * 1.7) * 0.0006, y0 + (a / (2 * Math.PI)) * passo + Math.sin(a) * 0.002);
  const rb = 0.0115, cB = [0.235, yS + (rS + rb) * 0.72, zS + (rS + rb) * 0.69], L = 0.088, xc = Math.min(0.3, X - 0.052 * k);
  pts.push(new T.Vector3(xc - 0.012, y + 0.07 * k, z - 0.05), new T.Vector3(xc - 0.008, y + 0.02, z - 0.046), new T.Vector3(xc + 0.006, cB[1] + 0.03, z - 0.04), new T.Vector3(cB[0] + L / 2 + 0.024, cB[1] + 0.006, cB[2]), new T.Vector3(cB[0] + L / 2 - 0.002, cB[1], cB[2]));
  por(e, new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), 900, 0.00165, 8), inox);
  // bulbo de inox deitado na sucção, preso com duas abraçadeiras
  por(e, lathe([[0, -L / 2], [rb * 0.7, -L / 2], [rb, -L / 2 + 0.005], [rb, L / 2 - 0.012], [rb * 0.8, L / 2 - 0.005], [rb * 0.35, L / 2 - 0.001], [0.003, L / 2 + 0.005], [0, L / 2 + 0.005]], 32), inox, ...cB, 0, 0, -Math.PI / 2);
  for (const x of [cB[0] - 0.024, cB[0] + 0.02]) {
    // a fita contorna o tubo e o bulbo
    const A = Math.atan2(cB[1] - yS, cB[2] - zS), f = [], q = Math.asin((rS - rb) / (rS + rb)), ponto = (cy, cz, r, a) => f.push(new T.Vector3(x, cy + Math.sin(a) * r, cz + Math.cos(a) * r));
    for (let i = 0; i <= 20; i++) ponto(yS, zS, rS + 0.0008, A + Math.PI / 2 - q + (i / 20) * (Math.PI + 2 * q)); for (let i = 0; i <= 12; i++) ponto(cB[1], cB[2], rb + 0.0008, A - Math.PI / 2 + q + (i / 12) * (Math.PI - 2 * q));
    const c = new T.CatmullRomCurve3(f, true);
    const g = new T.TubeGeometry(c, 90, 0.0013, 6, true); for (const dx of [-0.0028, 0, 0.0028]) por(e, g, m.aco, dx, 0, 0);
    por(e, sextavado(0.005, 0.005), m.aco, x, cB[1] + Math.sin(A) * (rb + 0.003), cB[2] + Math.cos(A) * (rb + 0.003), Math.PI / 2 - A);
  }

  if (ext) { // equalização externa: porca de 1/4" na frente do corpo, tubo fino até a sucção, depois do bulbo
    na([0, 0, 1], [-0.004, 0.006, 0.014], [lathe([[0, 0], [0.0105, 0], [0.0095, 0.008], [0, 0.008]]), rosca(0.0078, 0.024, 6)], latao); na([0, 0, 1], [-0.004, 0.006, 0.041], porca(0.0118, 0.013), latao);
    const x0 = X - 0.004 * k, yp = y + 0.006 * k, zp = z + 0.05 * k, xs = 0.6;
    tubo(e, [[x0, yp, zp - 0.004], [x0, yp, zp + 0.034], [xs, yp, zp + 0.034], [xs, y - 0.045, zp + 0.034], [xs, y - 0.045, zS], [xs, yS + rS - 0.002, zS]], 0.0036, m.cobre, 0.026);
    por(e, lathe([[0, 0], [0.0062, 0], [0.0062, 0.003], [0.0045, 0.009], [0, 0.009]], 20), m.latao, xs, yS + rS - 0.001, zS);
  }
  const xSaida = X - 0.056 * k;
  if (dist) { // distribuidor: um cone de latão e um tubo fino, de mesmo comprimento, para cada circuito
    por(e, lathe([[0, 0], [0.0095, 0], [0.0095, 0.012], [0.012, 0.014], [0.0205, 0.036], [0.0205, 0.047], [0.018, 0.0495], [0, 0.0495]], 40), latao, xSaida + 0.004, y, z, 0, 0, Math.PI / 2);
    const x1 = xSaida - 0.043, n = 5; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + 0.3, c = Math.cos(a), s = Math.sin(a); por(e, new T.TorusGeometry(0.0038, 0.0012, 8, 16), m.latao, x1 - 0.0025, y + s * 0.0125, z + c * 0.0125, 0, Math.PI / 2); tubo(e, [[x1 + 0.006, y + s * 0.0125, z + c * 0.0125], [x1 - 0.014, y + s * 0.0125, z + c * 0.0125], [x1 - 0.04, y + s * 0.058, z + c * 0.046], [0.11, y + s * 0.058, z + c * 0.046]], 0.0032, m.cobre, 0.02); }
  } else tubo(e, [[xSaida + 0.004, y, z], [0.1, y, z]], 0.0095, m.cobre, 0.02);

  // solenoide: corpo de latão com as porcas, bobina com armadura de aço, conector e cabo
  const s = new T.Group(); s.position.set(0.72, y, z); e.add(s);
  por(s, new RoundedBoxGeometry(0.04, 0.03, 0.034, 3, 0.006), fosco); for (const a of [-1, 1]) { por(s, lathe([[0, 0], [0.012, 0], [0.012, 0.014], [0, 0.014]]), latao, a * 0.018, 0, 0, 0, 0, -a * Math.PI / 2); por(s, sextavado(0.018, 0.018), latao, a * 0.04, 0, 0, 0, 0, Math.PI / 2); }
  por(s, sextavado(0.0165, 0.01), latao, 0, 0.02, 0); por(s, lathe([[0, 0], [0.0085, 0], [0.0085, 0.066], [0.006, 0.07], [0, 0.07]]), inox, 0, 0.022, 0);
  por(s, new RoundedBoxGeometry(0.046, 0.04, 0.042, 4, 0.007), m.azul, 0, 0.052, 0); por(s, new RoundedBoxGeometry(0.05, 0.003, 0.03, 2, 0.001), m.galv, 0, 0.031, 0); por(s, new RoundedBoxGeometry(0.05, 0.003, 0.03, 2, 0.001), m.galv, 0, 0.0735, 0); por(s, new RoundedBoxGeometry(0.003, 0.044, 0.03, 2, 0.001), m.galv, 0.0245, 0.052, 0);
  por(s, sextavado(0.0085, 0.006), m.aco, 0, 0.0785, 0); por(s, new RoundedBoxGeometry(0.026, 0.026, 0.022, 3, 0.004), m.preto, 0, 0.052, 0.031); por(s, lathe([[0, 0], [0.007, 0], [0.007, 0.01], [0.005, 0.012], [0, 0.012]], 20), m.preto, 0, 0.041, 0.031, Math.PI);
  tubo(s, [[0, 0.032, 0.031], [0, 0.008, 0.031], [0.05, 0.008, 0.06], [0.06, 0.16, -0.06], [0.06, 0.24, -0.06]], 0.0035, m.borracha, 0.02);
}
