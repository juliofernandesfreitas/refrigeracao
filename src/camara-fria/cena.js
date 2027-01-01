// Câmara fria 3D (camara-fria.html, aberta por src/ui/CamaraFria.tsx). Desenho ilustrativo, em metros.
// A carga térmica vem de carga.ts e o equipamento, de equipamentos.ts.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import { calcular, estoqueMaximo } from './carga';
import { desenharValvula } from './valvula.js';
import { comprimentoEvap, escolherEvaporadora, escolherValvula, SERIE_HP, temDistribuidor } from './equipamentos';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = (i) => document.getElementById(i);
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// foco: para onde a câmera olha; de: direção de onde ela olha; d: distância
const PECAS = {
  paineis: { nome: 'Painéis isolantes', texto: 'Chapa de aço pintada dos dois lados e espuma isolante no meio (a parte amarela no corte). Seguram o calor de fora.', foco: [0.2, 1.3, 1.5], de: [-0.25, 0.25, 1], d: 3.4 },
  porta: { nome: 'Porta frigorífica', texto: 'Porta isolada, com borracha em volta para vedar. Borracha rasgada ou porta mal fechada deixa entrar ar quente e úmido, que vira gelo no evaporador.', foco: [1.3, 1.1, 1.6], de: [-0.3, 0.2, 1], d: 4.1 },
  cortina: { nome: 'Cortina de tiras', texto: 'Tiras de PVC transparentes atrás da porta. Diminuem a troca de ar enquanto alguém entra e sai.', foco: [1.3, 1.1, 1.4], de: [-0.9, 0.3, -0.75], d: 2.5 },
  evaporador: { nome: 'Evaporadora', texto: 'O refrigerante ferve dentro dos tubos e tira calor do ar. Os ventiladores puxam o ar da câmara pela serpentina e devolvem o ar frio.', de: [-0.25, 0.05, 1], d: 2.5 },
  expansao: { nome: 'Válvula de expansão', texto: 'Derruba a pressão do líquido e controla quanto refrigerante entra na evaporadora. Antes dela, no mesmo tubo, está a válvula solenoide, que abre e fecha a passagem do líquido.', foco: [0.52, 2.08, -1.2], de: [0.5, 0.36, 1], d: 0.78 },
  prateleiras: { nome: 'Produto', texto: '', foco: [-1.1, 0.9, -0.7], de: [0.45, 0.4, 1], d: 3.2 },
  condensadora: { nome: 'Unidade condensadora', texto: 'Fica fora da câmara. Joga no ambiente o calor retirado lá de dentro, mais o calor do compressor. Precisa de ar livre em volta e serpentina limpa.', foco: [2.85, 0.5, 0], de: [0.75, 0.5, 1], d: 2.9 },
  compressor: { nome: 'Compressor', texto: 'Puxa o vapor frio que volta do evaporador e comprime, para ele poder soltar o calor no condensador.', foco: [2.72, 0.5, 0.25], de: [0.6, 0.35, 1], d: 1.5 },
  tanque: { nome: 'Tanque de líquido', texto: 'Guarda o líquido que sai do condensador. Na saída ficam o filtro secador, que retém umidade e sujeira, e o visor de líquido.', foco: [3.1, 0.5, 0.3], de: [0.8, 0.35, 1], d: 1.5 },
  tubulacao: { nome: 'Tubulação', texto: 'O tubo de cobre fino leva líquido à evaporadora. O grosso, com isolamento preto, traz o vapor frio de volta ao compressor.', foco: [2.2, 1.7, -0.9], de: [0.9, 0.5, 1], d: 2.8 },
  dreno: { nome: 'Dreno', texto: 'Leva para fora a água do degelo que cai na bandeja da evaporadora. O sifão impede que o ar quente entre pelo cano.', foco: [2.15, 0.9, -1.25], de: [1, 0.22, -0.4], d: 2.6, fora: true },
  quadro: { nome: 'Quadro de comando', texto: 'Abriga o controlador, que liga e desliga a refrigeração, comanda o degelo e mostra a temperatura da câmara.', foco: [0.62, 1.45, 1.65], de: [-0.2, 0.1, 1], d: 1.3 },
};
const GERAL = { foco: [0.5, 1, 0], de: [0.52, 0.48, 1], d: 8.2 };
const INICIO = ['Toque em uma peça', 'Arraste para girar e use dois dedos para aproximar. As peças também estão na lista abaixo.'];

const tela = $('tela');
const r = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
const cena = new T.Scene();
const pm = new T.PMREMGenerator(r);
cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; cena.environmentIntensity = 0.5;
const cam = new T.PerspectiveCamera(38, 1, 0.05, 150);
const ctl = new OrbitControls(cam, tela);
Object.assign(ctl, { enableDamping: !semMovimento, dampingFactor: 0.08, minDistance: 0.25, maxDistance: 45, maxPolarAngle: 1.54, enablePan: true });

const sol = new T.DirectionalLight(0xfff1dd, 2.7); sol.position.set(3.5, 7, 5); sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 18 }); cena.add(sol);
const luzDentro = new T.PointLight(0xdcefff, 4, 6, 1.6); luzDentro.position.set(-0.6, 2.2, 0.6); cena.add(luzDentro);

const hpTexto = (v) => ((v >= 1 ? Math.floor(v) : '') + ({ 0.2: '⅕', 0.25: '¼', 0.33: '⅓', 0.5: '½', 0.75: '¾' }[+(v % 1).toFixed(2)] || '')) + ' HP';
// ── Texturas desenhadas em canvas ──
function textura(w, h, pintar, rx = 1, ry = 1, cor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (cor) t.colorSpace = T.SRGBColorSpace; return t;
}
let semente = 7; const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const aletas = (rx, ry) => textura(64, 64, (g) => { g.fillStyle = '#767d83'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { g.fillStyle = '#e3e8eb'; g.fillRect(i, 0, 4, 64); g.fillStyle = '#31363a'; g.fillRect(i + 5, 0, 3, 64); } }, rx, ry);
const ruido = (a, b, n) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) { g.globalAlpha = sorte() * 0.25; const s = 1 + sorte() * 3; g.fillRect(sorte() * w, sorte() * h, s, s); } };
const nervura = textura(128, 8, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 8); for (let i = 0; i < 128; i += 16) { g.fillStyle = '#c4c4c4'; g.fillRect(i, 0, 2, 8); } }, 2, 1, false);

const M = (cor, metal = 0, rug = 0.5, mais = {}) => new T.MeshStandardMaterial({ color: cor, metalness: metal, roughness: rug, ...mais });
const m = {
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
const sala = new T.Group(); cena.add(sala);
const grupos = {};
let movel = null;
const parte = (id, pai) => { const g = new T.Group(); g.userData.peca = id; pai.add(g); (grupos[id] ||= []).push(g); return g; };
function por(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = !mat.transparent; o.receiveShadow = true; g.add(o); return o;
}
const cx = (a, b, c) => new T.BoxGeometry(a, b, c);
const red = (a, b, c, raio = 0.008, s = 2) => new RoundedBoxGeometry(a, b, c, s, raio);
const cil = (a, h, b = a, n = 28) => new T.CylinderGeometry(a, b, h, n);
/** Tubo com curvas arredondadas passando pelos pontos. */
function tubo(g, pts, raio, mat, curva = 0.07) {
  const p = pts.map((q) => new T.Vector3(...q)), c = new T.CurvePath(); let ini = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const la = p[i].distanceTo(p[i - 1]), lb = p[i].distanceTo(p[i + 1]), k = Math.min(curva, la / 2, lb / 2);
    const a = p[i].clone().lerp(p[i - 1], k / la), b = p[i].clone().lerp(p[i + 1], k / lb);
    if (ini.distanceTo(a) > 1e-4) c.add(new T.LineCurve3(ini, a)); c.add(new T.QuadraticBezierCurve3(a, p[i], b)); ini = b;
  }
  c.add(new T.LineCurve3(ini, p[p.length - 1]));
  return por(g, new T.TubeGeometry(c, pts.length * 22, raio, 12), mat);
}
const instancias = (g, geo, mat, lista) => {
  const o = new T.InstancedMesh(geo, mat, lista.length), q = new T.Object3D(), cor = new T.Color();
  lista.forEach((l, i) => { q.position.set(l.x, l.y, l.z); q.rotation.set(l.rx || 0, l.ry || 0, 0, 'YXZ'); q.scale.setScalar(l.s || 1); q.updateMatrix(); o.setMatrixAt(i, q.matrix); o.setColorAt(i, cor.set(l.cor || '#fff')); });
  o.castShadow = o.receiveShadow = true; g.add(o); return o;
};

// Chão de fora
const chao = new T.Mesh(new T.CircleGeometry(7.5, 64), M(0xffffff, 0, 0.85, { map: textura(512, 512, ruido('#b5c0c6', '#5d6a72', 5000), 5, 5), transparent: true,
  alphaMap: textura(512, 512, (g) => { const d = g.createRadialGradient(256, 256, 90, 256, 256, 256); d.addColorStop(0, '#fff'); d.addColorStop(0.5, '#aaa'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, 0, 512, 512); }, 1, 1, false) }));
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao, sol.target);

// ── Medidas internas, em metros. O canto direito do fundo (x = 2, z = −1,5) é fixo; a câmara cresce para a esquerda, para a frente e para cima. ──
const LIMITES = { c: [2.5, 8], l: [2, 6], a: [2.4, 4] };
const med = { c: 4, l: 3, a: 2.5 };
const ajustarMedida = (k, v) => Math.round(Math.min(LIMITES[k][1], Math.max(LIMITES[k][0], v)) * 20) / 20;
try { const g = JSON.parse(localStorage.getItem('camara3d-medidas') || '{}'); for (const k in med) if (Number.isFinite(g[k])) med[k] = ajustarMedida(k, g[k]); } catch { /* sem memória no navegador */ }
let xe, zf, H, xm, zm, tam, lado = 0; // parede esquerda, parede da frente, teto, meio em x e em z, tamanho em relação à câmara padrão
function medir() { xe = 2 - med.c; zf = med.l - 1.5; H = med.a; xm = (xe + 2) / 2; zm = (zf - 1.5) / 2; tam = Math.hypot(med.c + 1.5, med.l, med.a) / 6.75; }
medir();

// Painéis de 10 cm
const E = 0.1, PX = [0.85, 1.75], PH = 2.0; // vão da porta
let aberta = 0, corte = true, paredes = {}, bordas = [];
function parede(id, ini, fim, eixo, fixo, y0 = 0, alt = H) {
  const g = paredes[id] || (paredes[id] = parte('paineis', movel)), n = Math.max(1, Math.round((fim - ini) / 1)), l = (fim - ini) / n;
  for (let i = 0; i < n; i++) {
    const c = ini + l * (i + 0.5), o = por(g, red(l - 0.003, alt, E, 0.006), m.chapa, eixo === 'x' ? c : fixo, y0 + alt / 2, eixo === 'x' ? fixo : c, 0, eixo === 'x' ? 0 : Math.PI / 2);
    if (y0 + alt > H - 0.01) por(o, cx(l, 0.006, E - 0.018), m.espuma, 0, alt / 2, 0);
  }
}
function fazerPaineis() {
  paredes = {}; const f = zf + 0.05, C = med.c, L = med.l;
  parede('fundo', xe, 2, 'x', -1.55); parede('esquerda', -1.6, zf + E, 'z', xe - 0.05); parede('direita', -1.6, zf + E, 'z', 2.05);
  parede('frente', 0.35, PX[0], 'x', f); parede('frente', PX[1], 2, 'x', f); parede('frente', PX[0], PX[1], 'x', f, PH, H - PH);
  bordas = [por(paredes.frente, cx(0.006, H, E - 0.018), m.espuma, 0.348, H / 2, f), por(paredes.esquerda, cx(E - 0.018, H, 0.006), m.espuma, xe - 0.05, H / 2, zf + 0.102)];
  parede('fecho', xe, 0.35, 'x', f);
  const n = Math.round((C + 0.2) / 1.05), l = (C + 0.2) / n; for (let i = 0; i < n; i++) por(paredes.fecho, red(l - 0.003, E, L + 0.2, 0.006), m.chapa, xe - 0.1 + l * (i + 0.5), H + E / 2, zm);
  // piso, rodapé curvo e cantoneiras
  const g = parte('paineis', movel); por(g, cx(C, 0.04, L), m.piso, xm, 0.02, zm); por(g, cx(0.35 - xe, 0.05, 0.02), m.alu, (xe + 0.35) / 2, 0.025, zf + 0.01);
  por(paredes.fundo, cil(0.03, C, 0.03, 12), m.pvc, xm, 0.045, -1.49, 0, 0, Math.PI / 2);
  por(paredes.esquerda, cil(0.03, L, 0.03, 12), m.pvc, xe + 0.01, 0.045, zm, Math.PI / 2); por(paredes.direita, cil(0.03, L, 0.03, 12), m.pvc, 1.99, 0.045, zm, Math.PI / 2);
  for (const [x, z, p] of [[xe - 0.078, -1.578, 'fundo'], [2.078, -1.578, 'fundo'], [2.078, zf + 0.078, 'frente']]) por(paredes[p], red(0.06, H, 0.06, 0.01), m.alu, x, H / 2, z);
  for (const z of L > 4 ? [zm - L / 4, zm + L / 4] : [zm + 0.2]) { por(paredes.esquerda, red(0.07, 0.09, 1.2, 0.03, 4), m.pvc, xe + 0.035, H - 0.25, z); por(paredes.esquerda, red(0.05, 0.065, 1.12, 0.025, 4), m.led, xe + 0.06, H - 0.25, z); }
  mostrarParede();
}
function mostrarParede() { paredes.fecho.visible = !corte; bordas.forEach((b) => { b.visible = corte; }); r.shadowMap.needsUpdate = true; }

// ── Produto ──
m.mad = M(0xffffff, 0, 0.85, { map: textura(128, 128, (q, w, h) => { q.fillStyle = '#c99a5e'; q.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { q.globalAlpha = sorte() * 0.3; q.fillStyle = '#6f4a22'; q.fillRect(0, sorte() * h, w, 1 + sorte() * 2); } }) });
Object.assign(m, { cx: M(0xffffff, 0, 0.45), fruta: M(0xffffff, 0, 0.3), cabo: M(0x5b3a1c, 0, 0.9), ave: M(0xffffff, 0, 0.42), peixe: M(0xffffff, 0.35, 0.28, { vertexColors: true }), carne: M(0xffffff, 0, 0.33, { vertexColors: true }), pet: new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1 }), gelo: M(0xeaf7ff, 0, 0.25), garrafa: new T.MeshPhysicalMaterial({ color: 0x6b2f0a, roughness: 0.08, clearcoat: 1 }), tampa: M(0xffffff, 0.5, 0.35) });
// ti: temperatura da câmara; te: temperatura de entrada; dt: câmara menos evaporação; ur: umidade. São pontos de partida da prévia, que a pessoa pode mudar.
const PRODUTOS = {
  carne: { nome: 'Carne bovina', id: 'carne_bovina_magra', ti: 2, te: 10, dt: 6, ur: 85, caixa: '#f4f7f8', rotulo: '#c4161c', texto: 'Peças de carne bovina em caixas vazadas, para o ar frio passar.' },
  suina: { nome: 'Carne suína', id: 'carne_suina', ti: 2, te: 10, dt: 6, ur: 85, caixa: '#1f8a3b', rotulo: '#e0457b', texto: 'Cortes suínos em caixas vazadas, para o ar frio passar.' },
  frango: { nome: 'Frango', id: 'frango', ti: 2, te: 10, dt: 6, ur: 85, caixa: '#f2b600', rotulo: '#e6a100', texto: 'Aves em caixas vazadas, afastadas da parede.' },
  peixe: { nome: 'Peixe', id: 'pescado_magro', ti: 1, te: 5, dt: 5, ur: 90, caixa: '#1266d4', rotulo: '#0b6fc2', texto: 'Peixe fresco deitado em gelo. A água do gelo precisa escorrer para o ralo. O gelo não entrou na conta da carga.' },
  leite: { nome: 'Leite', id: 'leite_integral', ti: 4, te: 10, dt: 6, ur: 85, caixa: '#1266d4', rotulo: '#1266d4', texto: 'Embalagens em caixas vazadas. Deixe espaço entre as pilhas para o ar frio chegar ao meio.' },
  maca: { nome: 'Maçã', id: 'maca', ti: 1, te: 20, dt: 6, ur: 85, caixa: '#1f8a3b', rotulo: '#d2201c', texto: 'Fruta colhida continua respirando e solta calor dentro da câmara. Essa parte entra na conta.' },
  cerveja: { nome: 'Cerveja', id: 'cerveja', ti: 3, te: 25, dt: 7, ur: 80, caixa: '#e53125', rotulo: '#d39a00', bebida: true, texto: 'Costuma entrar quente, na temperatura do depósito. Por isso a maior parte da carga é esfriar a bebida.' },
  refri: { nome: 'Refrigerante', id: 'agua', ti: 3, te: 25, dt: 7, ur: 80, rotulo: '#d2201c', bebida: true, texto: 'Costuma entrar quente, na temperatura do depósito. Por isso a maior parte da carga é esfriar a bebida.' },
  suco: { nome: 'Suco', id: 'agua', ti: 3, te: 25, dt: 7, ur: 80, rotulo: '#f57c00', bebida: true, texto: 'Costuma entrar quente, na temperatura do depósito. Por isso a maior parte da carga é esfriar a bebida.' },
  agua: { nome: 'Água', id: 'agua', ti: 4, te: 25, dt: 7, ur: 80, rotulo: '#0b8fd6', bebida: true, texto: 'Costuma entrar quente, na temperatura do depósito. Por isso a maior parte da carga é esfriar a bebida.' },
  carneC: { nome: 'Carne bovina', id: 'carne_bovina_magra', ti: -18, te: -10, dt: 7, ur: 85, rotulo: '#c4161c', congelado: true },
  suinaC: { nome: 'Carne suína', id: 'carne_suina', ti: -18, te: -10, dt: 7, ur: 85, rotulo: '#e0457b', congelado: true },
  frangoC: { nome: 'Frango', id: 'frango', ti: -18, te: -10, dt: 7, ur: 85, rotulo: '#e6a100', congelado: true },
  peixeC: { nome: 'Peixe', id: 'pescado_magro', ti: -18, te: -10, dt: 7, ur: 85, rotulo: '#0b6fc2', congelado: true },
  sorvete: { nome: 'Sorvete', id: 'sorvete', ti: -20, te: -15, dt: 7, ur: 85, rotulo: '#7a2fbf', congelado: true, texto: 'Potes empilhados nas prateleiras. Porta aberta por muito tempo derrete a superfície e estraga a textura.' },
};
const TXT_CONG = 'Caixas de produto que já chega congelado. Esta câmara guarda. Para congelar produto fresco a carga é bem maior.';
const nomes = (l) => l.map((k, i) => (i ? PRODUTOS[k].nome.toLowerCase() : PRODUTOS[k].nome)).join(', ').replace(/, ([^,]*)$/, ' e $1');
/** Produtos guardados: uma lista para a câmara resfriada e outra para a congelada. */
const guarda = { frio: false, r: ['carne', 'frango'], c: ['carneC'] };
try { const s = JSON.parse(localStorage.getItem('camara3d-produtos') || '{}'); guarda.frio = s.frio === true; for (const q of ['r', 'c']) { const l = (Array.isArray(s[q]) ? s[q] : []).filter((k) => Object.hasOwn(PRODUTOS, k) && !!PRODUTOS[k].congelado === (q === 'c')); if (l.length) guarda[q] = [...new Set(l)]; } } catch { /* sem memória no navegador */ }
const lista = () => guarda[guarda.frio ? 'c' : 'r'];

const guardados = {};
/** Papelão com faixa e nome do produto. */
const papelao = (k) => (guardados[k] ||= M(0xffffff, 0, 0.88, { map: textura(460, 270, (q, w, h) => {
  const p = PRODUTOS[k]; ruido(p.congelado ? '#e4f0f8' : '#cb9860', p.congelado ? '#a9c6da' : '#7b4f26', 1100)(q, w, h); q.globalAlpha = 1;
  q.fillStyle = p.rotulo; q.fillRect(0, 84, w, 96); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 54px "Barlow Semi Condensed", Arial Narrow, sans-serif'; q.fillText(p.nome.toUpperCase(), w / 2, 133, w - 36);
  q.fillStyle = p.congelado ? '#14507c' : '#5b3917'; q.font = '700 30px "Barlow Semi Condensed", Arial Narrow, sans-serif'; q.fillText(p.congelado ? 'CONGELADO' : p.bebida ? 'BEBIDA' : 'RESFRIADO', w / 2, 224);
}) }));
const pote = () => (guardados.pote ||= M(0xffffff, 0, 0.38, { map: textura(256, 160, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.fillStyle = '#f7f3ec'; q.strokeStyle = '#3b2a52'; q.lineWidth = 7; q.beginPath(); q.ellipse(w / 2, h / 2, 108, 50, 0, 0, 7); q.globalAlpha = 0.75; q.stroke(); q.globalAlpha = 1; q.fillStyle = '#2b1740'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 44px "Barlow Semi Condensed", Arial Narrow, sans-serif'; q.fillText('SORVETE', w / 2, h / 2 + 2); }) }));
const sucoM = () => (guardados.suco ||= M(0xffffff, 0, 0.4, { map: textura(128, 256, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.fillStyle = '#00000022'; q.beginPath(); q.arc(64, 176, 46, 0, 7); q.fill(); q.fillStyle = '#2a1204'; q.font = '700 48px "Barlow Semi Condensed", Arial Narrow, sans-serif'; q.textAlign = 'center'; q.fillText('SUCO', w / 2, 84); }) }));
const cartao = () => (guardados.cartao ||= M(0xffffff, 0, 0.4, { map: textura(128, 256, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.fillStyle = '#1266d4'; q.beginPath(); q.moveTo(0, 150); q.quadraticCurveTo(40, 100, 75, 145); q.quadraticCurveTo(100, 175, w, 130); q.lineTo(w, h); q.lineTo(0, h); q.fill(); q.font = '700 46px "Barlow Semi Condensed", Arial Narrow, sans-serif'; q.textAlign = 'center'; q.fillText('LEITE', w / 2, 84); }) }));
/** Pedaço de carne: bloco arredondado, com gordura de um lado. */
function pedaco(w, h, d, magra, gordura, costela) {
  const g = new T.SphereGeometry(1, 34, 16), p = g.attributes.position, c = [], a = new T.Color(magra), b = new T.Color(gordura), k = new T.Color(), q = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    const x = q(p.getX(i), 0.6), y = q(p.getY(i), 0.7), z = q(p.getZ(i), 0.6), o = 1 + 0.07 * Math.sin(x * 5 + z * 3);
    p.setXYZ(i, (x * w * o) / 2, (y * h * (1 + 0.1 * Math.sin(x * 4 + 1))) / 2, (z * d * o) / 2);
    const veio = Math.sin(x * 13 + z * 9 + Math.sin(x * 7) * 2), f = costela ? T.MathUtils.smoothstep(Math.sin(x * 22), 0.35, 0.75) * (y > 0.2 ? 0.95 : 0.3) : Math.max(T.MathUtils.smoothstep(z, 0.55, 0.8), veio > 0.86 ? 0.6 : 0);
    k.copy(a).lerp(b, f); c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const juntar = (...l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
const torneado = (pts, n = 14) => new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), n);
const esfera = (a, b, c, x, y, z, rx = 0, rz = 0, n = 12) => new T.SphereGeometry(1, n, Math.round(n * 0.7)).scale(a, b, c).rotateX(rx).rotateZ(rz).translate(x, y, z);
/** O que vai em cada caixa: lugares dentro dela e as formas de cada unidade. */
const CONTEUDO = {
  carne: {
    lugares: () => grade(2, 2, 0.235, 0.145, 0.168, 0.012, 0.01, ['#ffffff', '#ffdcd6', '#f2c9c4'], 0.25),
    formas: () => [[pedaco(0.215, 0.085, 0.125, '#a5161a', '#f6e3c4'), m.carne]], recheio: '#8e1216',
  },
  suina: {
    lugares: () => [0, 1, 2].map((i) => ({ x: (sorte() - 0.5) * 0.02, y: 0.168 + sorte() * 0.01, z: (i - 1) * 0.096, ry: (sorte() - 0.5) * 0.08, s: 1, cor: ['#ffffff', '#ffe8e4'][i % 2] })),
    formas: () => [[pedaco(0.43, 0.075, 0.09, '#e0646a', '#fff0e6', true), m.carne]], recheio: '#d0656c',
  },
  maca: {
    lugares: () => grade(6, 4, 0.077, 0.073, 0.165, 0.025, 0.012, ['#c4161c', '#d92a25', '#a80f1c', '#e04a2a']),
    formas: () => [[torneado([[0.001, -0.03], [0.014, -0.036], [0.028, -0.03], [0.039, -0.008], [0.041, 0.012], [0.033, 0.032], [0.016, 0.036], [0.001, 0.026]], 12), m.fruta], [cil(0.0025, 0.022, 0.002, 5).rotateZ(0.25).translate(0.002, 0.04, 0), m.cabo, 1]],
  },
  frango: {
    lugares: () => grade(3, 2, 0.157, 0.148, 0.155, 0.012, 0.008, ['#f6cf9a', '#f3c489', '#f8d8ab'], 0.25),
    formas: () => [[juntar(esfera(0.062, 0.05, 0.072, 0, 0, -0.005, 0.1), ...[-1, 1].flatMap((s) => [esfera(0.027, 0.028, 0.048, s * 0.036, 0.022, 0.04, -0.3), esfera(0.011, 0.011, 0.03, s * 0.022, 0.034, 0.085, -0.1, 0, 8), esfera(0.014, 0.017, 0.036, s * 0.064, 0.008, -0.022, 0.2, 0, 8)])), m.ave]],
  },
  peixe: {
    lugares: () => [0, 1, 2, 3, 4].map((i) => ({ x: (sorte() - 0.5) * 0.05, y: 0.172 + (i % 2) * 0.008, z: (i - 2) * 0.055, ry: (i % 2 ? Math.PI : 0) + (sorte() - 0.5) * 0.12, s: 0.95 + sorte() * 0.12, cor: ['#ffffff', '#e8eef2', '#ffe9df'][i % 3] })),
    formas: () => {
      const g = torneado([[0.001, -0.17], [0.014, -0.155], [0.03, -0.12], [0.04, -0.06], [0.041, 0], [0.032, 0.07], [0.017, 0.125], [0.01, 0.145], [0.02, 0.165], [0.045, 0.195], [0.001, 0.178]], 14).rotateZ(Math.PI / 2).scale(1, 0.5, 1), p = g.attributes.position, c = [], k = new T.Color();
      for (let i = 0; i < p.count; i++) { k.set('#e9eef0').lerp(new T.Color('#2f5f7d'), T.MathUtils.smoothstep(p.getZ(i), -0.012, 0.03)); if (Math.abs(p.getX(i)) > 0.125 && p.getX(i) < 0) k.set('#54707f'); c.push(k.r, k.g, k.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
      return [[g, m.peixe], [esfera(0.006, 0.004, 0.006, 0.142, 0.011, 0.004, 0, 0, 8), m.preto, 1]];
    },
    gelo: true,
  },
  leite: {
    lugares: () => grade(6, 4, 0.077, 0.074, 0.014, 0, 0, ['#1266d4', '#1266d4', '#e53125'], 0),
    formas: () => [[cx(0.068, 0.155, 0.066).translate(0, 0.078, 0), cartao(), 1], [juntar(cil(0.001, 0.036, 0.048, 4).rotateY(Math.PI / 4).scale(1, 1, 1).translate(0, 0.174, 0), cx(0.066, 0.018, 0.006).translate(0, 0.195, 0)), m.cx]],
  },
  cerveja: {
    lugares: () => grade(6, 4, 0.076, 0.073, 0.014, 0, 0, ['#f2c21a', '#f2c21a', '#e53125'], 0),
    formas: () => [[torneado([[0.001, 0], [0.03, 0.002], [0.031, 0.14], [0.026, 0.168], [0.014, 0.2], [0.012, 0.246], [0.001, 0.247]], 12), m.garrafa, 1], [cil(0.015, 0.012, 0.016, 12).translate(0, 0.25, 0), m.tampa]],
  },
};
function grade(a, b, da, db, y, dy, solto, cores, giro = 6) {
  const l = []; for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) l.push({ x: (i - (a - 1) / 2) * da + (sorte() - 0.5) * solto, y: y + sorte() * dy, z: (k - (b - 1) / 2) * db + (sorte() - 0.5) * solto, ry: giro === 0 ? 0 : (sorte() - 0.5) * giro, s: solto ? 0.94 + sorte() * 0.12 : 1, cor: cores[(i * 2 + k) % cores.length] }); return l;
}
const SABORES = [['#2b0d07', '#e11b22'], ['#c46a12', '#128a3a'], ['#ff8a00', '#f25c05'], ['#bfe8a6', '#1aa34a']];
/** Enche a câmara conforme o tamanho e os produtos, um ao lado do outro. ev: medidas da evaporadora; dupla: ela fica no meio, longe do fundo. */
function fazerProduto(ev, dupla) {
  semente = 7; const g = parte('prateleiras', movel), prods = lista();
  const apertada = med.c < 3.3; Object.assign(PECAS.prateleiras, { foco: [xe + (apertada ? 0.6 : 0.9), 0.9, -0.7], de: apertada ? [-0.1, 0.35, 1] : [0.45, 0.4, 1] }); PECAS.prateleiras.texto = prods.length > 1 ? 'Cada produto no seu lugar, afastado da parede, para o ar frio passar em volta. Não empilhe na frente dos ventiladores.' : PRODUTOS[prods[0]].texto || TXT_CONG;
  function estante(x, z, larg, prof, niveis, giro) {
    const fios = [], b = (w, h, d, X, Y, Z) => fios.push(cx(w, h, d).translate(X, Y, Z)), alt = niveis[niveis.length - 1] + 0.12;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b(0.028, alt, 0.028, (sx * larg) / 2, alt / 2 + 0.04, (sz * prof) / 2);
    for (const y of niveis) { for (const s of [-1, 1]) { b(larg, 0.03, 0.012, 0, y, (s * prof) / 2); b(0.012, 0.03, prof, (s * larg) / 2, y, 0); } for (let i = -larg / 2 + 0.05; i < larg / 2; i += 0.05) b(0.006, 0.006, prof, i, y + 0.014, 0); }
    por(g, mergeGeometries(fios), m.aco, x, 0, z, 0, giro);
  }
  const niveis = (ate, passo) => { const l = []; for (let y = 0.25; y <= ate + 0.001 && l.length < 4; y += passo) l.push(y); return l; };
  const nE = niveis(H >= 2.9 ? 1.9 : 1.35, 0.55), nF = niveis(Math.min(1.9, (dupla ? H - 0.3 : ev.pia) - 0.38), 0.525);
  const fila = (ini, fim, por1) => { const n = Math.max(1, Math.ceil((fim - ini) / 2.45)), l = (fim - ini) / n; for (let i = 0; i < n; i++) por1(ini + l * (i + 0.5), l); };
  const vagas = (meio, l) => { const n = Math.max(1, Math.floor(l / 0.53)); return Array.from({ length: n }, (_, i) => meio + (i - (n - 1) / 2) * Math.min(0.56, l / n)); };
  const xE = xe + 0.32, lugares = [];
  const naVaga = (y, x, z, ry, topo) => lugares.push({ x, y: y + 0.02, z, ry, topo });
  const zs = [], xs = [];
  fila(-1.05, zf - 0.25, (z, l) => { estante(xE, z, l, 0.46, nE, Math.PI / 2); zs.push(...vagas(z, l)); });
  fila(xe + 0.75, 1.05, (x, l) => { estante(x, -1.18, l, 0.46, nF, 0); xs.push(...vagas(x, l)); });
  // colunas de prateleira em sequência, da frente da câmara até a porta, divididas entre os produtos
  const colunas = [...[...zs].reverse().map((z) => () => nE.forEach((y) => naVaga(y, xE, z, Math.PI / 2))), ...xs.map((x) => () => nF.forEach((y, i) => naVaga(y, x, -1.18, 0, i === nF.length - 1)))];
  const deQuem = {}; prods.forEach((k) => { deQuem[k] = []; });
  colunas.forEach((f, i) => { const n = lugares.length; f(); deQuem[prods[Math.floor((i * prods.length) / colunas.length)]].push(...lugares.slice(n)); });
  /** Passa um lugar de dentro da vaga para a câmara. */
  const mundo = (v, i) => ({ ...i, x: v.x + i.x * Math.cos(v.ry) + i.z * Math.sin(v.ry), y: v.y + i.y, z: v.z - i.x * Math.sin(v.ry) + i.z * Math.cos(v.ry), ry: v.ry + (i.ry || 0) });
  const caixas = [], recheios = [], liso = (l) => l.map((d) => ({ ...d, cor: '#fff' }));
  const formar = (formas, dentro) => { for (const [geo, mat, branco] of formas) instancias(g, geo, mat, branco ? liso(dentro) : dentro); };
  for (const k of prods) {
    const p = PRODUTOS[k], vs = deQuem[k], l = []; if (!vs.length) continue;
    if (CONTEUDO[k]) {
      const q = CONTEUDO[k], gelo = []; caixas.push(...vs.map((v) => ({ ...v, cor: p.caixa })));
      for (const v of vs) {
        l.push(...q.lugares().map((i) => mundo(v, i)));
        if (q.recheio) recheios.push({ ...v, cor: q.recheio });
        if (q.gelo) for (let i = 0; i < 46; i++) gelo.push(mundo(v, { x: (sorte() - 0.5) * 0.44, y: 0.14 + sorte() * 0.03, z: (sorte() - 0.5) * 0.26, rx: sorte() * 3, ry: sorte() * 3, s: 0.6 + sorte() * 0.7 }));
      }
      if (q.gelo) { instancias(g, cx(0.475, 0.13, 0.295).translate(0, 0.078, 0), m.gelo, vs); instancias(g, new T.IcosahedronGeometry(0.019, 0), m.gelo, gelo); }
      formar(q.formas(), l);
    } else if (k === 'refri' || k === 'agua') {
      const rot = []; vs.forEach((v, n) => grade(4, 3, 0.115, 0.113, 0, 0, 0, ['#fff'], 0).forEach((i) => { const [a, b] = k === 'agua' ? ['#c9ecff', '#0b6fd6'] : SABORES[n % 4]; l.push(mundo(v, { ...i, cor: a })); rot.push(mundo(v, { ...i, cor: b })); }));
      instancias(g, torneado([[0.001, 0], [0.04, 0.002], [0.05, 0.015], [0.051, 0.19], [0.046, 0.225], [0.028, 0.262], [0.014, 0.285], [0.014, 0.3], [0.001, 0.301]], 14), m.pet, l);
      instancias(g, juntar(new T.CylinderGeometry(0.0522, 0.0522, 0.075, 14, 1, true).translate(0, 0.125, 0), cil(0.0165, 0.02, 0.0165, 12).translate(0, 0.302, 0)), m.cx, rot);
    } else if (k === 'suco') {
      vs.forEach((v, n) => { for (let q = 0; q < (v.topo ? 1 : 2); q++) l.push(...grade(6, 4, 0.077, 0.077, q * 0.205, 0, 0, [['#ffa01f'], ['#a24bd0'], ['#ffd21f'], ['#ff6a5c']][n % 4], 0).map((i) => mundo(v, i))); });
      instancias(g, cx(0.071, 0.195, 0.071).translate(0, 0.0975, 0), sucoM(), l); instancias(g, cil(0.011, 0.01, 0.011, 10).translate(0, 0.198, 0.014), m.cx, liso(l));
    } else if (k === 'sorvete') {
      const cor = ['#ff8fb4', '#8a5233', '#a9d86e', '#ffe08a', '#7cc7f2', '#c79bea'];
      vs.forEach((v, n) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) for (let q = 0; q < (v.topo ? 2 : 3); q++) l.push(mundo(v, { x: (a - 1) * 0.168, y: 0.055 + q * 0.117, z: (b - 0.5) * 0.15, ry: (sorte() - 0.5) * 0.06, cor: cor[(n + a) % 6] })); });
      instancias(g, red(0.155, 0.1, 0.13, 0.014, 2), pote(), l); instancias(g, red(0.163, 0.016, 0.138, 0.006, 1).translate(0, 0.053, 0), m.cx, l);
    } else {
      vs.forEach((v, i) => { for (let q = 0; q < (v.topo && i % 3 === 0 ? 1 : 2); q++) l.push(mundo(v, { x: 0, y: 0.09 + q * 0.178, z: 0, ry: (sorte() - 0.5) * 0.07 })); });
      instancias(g, red(0.46, 0.175, 0.34, 0.006), papelao(k), l);
    }
  }
  if (caixas.length) { // caixa plástica vazada, 50 × 32 × 22 cm
    const c = [], b = (w, h, d, X, Y, Z) => c.push(cx(w, h, d).translate(X, Y, Z)); b(0.5, 0.012, 0.32, 0, 0.006, 0);
    for (const s of [-1, 1]) { for (const y of [0.03, 0.085, 0.14, 0.2]) { const e = y > 0.19 ? 0.03 : 0.022; b(0.5, e, 0.012, 0, y, s * 0.155); b(0.012, e, 0.32, s * 0.245, y, 0); } for (let i = -2; i <= 2; i++) b(0.02, 0.2, 0.012, i * 0.12, 0.1, s * 0.155); for (const z of [-0.15, 0, 0.15]) b(0.012, 0.2, 0.02, s * 0.245, 0.1, z); }
    instancias(g, mergeGeometries(c), m.cx, caixas); if (recheios.length) instancias(g, cx(0.475, 0.12, 0.295).translate(0, 0.074, 0), m.cx, recheios);
  }
  // paletes no meio, deixando livre o corredor da porta
  const pal = [], barris = [], pilhas = {}, z0 = Math.max(-0.45, Math.min(0.25, zf - 0.6));
  for (let x = 0, k = 0; x >= xe + 1.18; x -= 1.5) for (let z = z0; z <= zf - 0.54; z += 1.35, k++) {
    pal.push({ x, y: 0, z }); const quem = prods[k % prods.length], carga = quem === 'cerveja' ? barris : (pilhas[quem] ||= []);
    if (quem === 'cerveja') for (let q = 0; q < (k % 2 ? 1 : 2); q++) for (const i of [0, 1]) for (const j of [0, 1]) { if (q === 0 || i === j) carga.push({ x: x - 0.22 + i * 0.44, y: 0.182 + q * 0.5, z: z - 0.2 + j * 0.4, ry: sorte() * 6 }); }
    else { const alt = [3, 2, 4, 3][k % 4]; for (let q = 0; q < alt; q++) for (const i of [0, 1]) for (const j of [0, 1]) if (q < alt - 1 || i === j) carga.push({ x: x - 0.24 + i * 0.48, y: 0.32 + q * 0.272, z: z - 0.19 + j * 0.38, ry: (sorte() - 0.5) * 0.06 }); }
  }
  if (pal.length) {
    const t = []; for (let i = 0; i < 6; i++) t.push(cx(1.0, 0.022, 0.1).translate(0, 0.171, -0.35 + i * 0.14)); for (const z of [-0.35, 0, 0.35]) t.push(cx(1.0, 0.09, 0.09).translate(0, 0.11, z));
    instancias(g, mergeGeometries(t), m.mad, pal);
    for (const k in pilhas) instancias(g, red(0.46, 0.27, 0.36, 0.006), papelao(k), pilhas[k]);
    if (barris.length) {
      instancias(g, torneado([[0.001, 0.04], [0.15, 0.03], [0.165, 0], [0.185, 0.005], [0.188, 0.06], [0.18, 0.09], [0.192, 0.15], [0.184, 0.24], [0.192, 0.33], [0.18, 0.4], [0.188, 0.43], [0.185, 0.49], [0.17, 0.495], [0.165, 0.44], [0.001, 0.455]], 32), m.aco, barris);
      instancias(g, juntar(cil(0.03, 0.03, 0.035, 16).translate(0, 0.465, 0), new T.TorusGeometry(0.187, 0.007, 6, 32).rotateX(Math.PI / 2).translate(0, 0.43, 0)), m.cx, barris.map((c, i) => ({ ...c, cor: i % 2 ? '#e53125' : '#f2b600' })));
    }
  }
}
// ── Peças que podem ser trocadas: tudo aqui é refeito quando o tipo muda ──
const TIPOS = {
  porta: {
    giratoria: { nome: 'Giratória', texto: 'Abre como porta comum. Porta isolada, com borracha em volta para vedar. Borracha rasgada ou porta mal fechada deixa entrar ar quente e úmido, que vira gelo na evaporadora.' },
    correr: { nome: 'De correr', texto: 'Corre no trilho, encostada na parede. Não ocupa espaço na frente e serve bem para passar carrinho e palete. Trilho e roldana pedem ajuste para a borracha encostar.' },
    vaivem: { nome: 'Vaivém', texto: 'Duas folhas flexíveis que abrem empurrando e voltam sozinhas. É para passagem constante. Veda menos que a porta isolada e não a substitui quando a câmara fica fechada.' },
    vidro: { nome: 'De vidro', texto: 'Mostra o produto sem abrir. O vidro isola menos que o painel e pode suar, por isso o marco ou o vidro costuma ter resistência.' },
  },
  evaporador: {
    dupla: { nome: 'Dupla saída', curto: 'Dupla', texto: 'Fica no meio do teto. Puxa o ar por baixo e sopra para os dois lados, com vento mais espalhado. Usada onde tem gente trabalhando ou o teto é baixo.', de: [-0.25, -0.42, 1], d: 2.7 },
    slim: { nome: 'Perfil baixo', curto: 'Baixa', texto: 'Corpo fino e inclinado, encostado no teto. Sobra mais altura para o produto em câmara pequena.', de: [-0.25, -0.18, 1], d: 2.4 },
  },
  condensadora: {
    hermetica: { nome: 'Aberta, hermético', curto: 'Hermético', texto: 'Compressor hermético, soldado e sem conserto por dentro. Tudo à vista e fácil de alcançar, mas pede lugar coberto. Precisa de ar livre em volta e serpentina limpa.' },
    semi: { nome: 'Aberta, semi-hermético', curto: 'Semi', texto: 'Compressor semi-hermético, com tampas parafusadas: dá para abrir e consertar.' },
    carenada: { nome: 'Carenada, scroll', curto: 'Carenada', texto: 'Gabinete fechado, que protege da chuva e abafa o barulho. Dentro tem um compressor scroll. Toque em Compressor ou Tanque de líquido para ver através da chapa.' },
  },
};
{ // de teto, com 1 a 8 ventiladores
  const t = {}, txt = 'Fica no teto, perto da parede. O refrigerante ferve dentro dos tubos e tira calor do ar. Os ventiladores puxam o ar pela serpentina e sopram o ar frio para a frente.';
  for (let n = 1; n <= 8; n++) t['v' + n] = { nome: n + (n > 1 ? ' ventiladores' : ' ventilador'), curto: n + ' vent.', texto: txt, de: [-0.25, 0.05, 1], d: 1.9 + n * 0.35 };
  for (let n = 1; n <= 3; n++) t['g' + n] = { nome: n + (n > 1 ? ' ventiladores grandes' : ' ventilador grande'), curto: n + ' grande' + (n > 1 ? 's' : ''), texto: txt + ' Esta tem ventilador de 450 mm, para carga maior em menos parede.', de: [-0.25, 0.05, 1], d: 2.3 + n * 0.6 };
  TIPOS.evaporador = { ...t, ...TIPOS.evaporador };
}
const TXT_COMP = {
  hermetica: 'Hermético: motor e pistões fechados numa carcaça soldada. Puxa o vapor frio que volta da evaporadora e comprime, para ele poder soltar o calor no condensador.',
  semi: 'Semi-hermético: o cabeçote e as tampas são parafusados, então dá para trocar válvulas e peças. Puxa o vapor frio da evaporadora e comprime com pistões.',
  carenada: 'Scroll: duas espirais, uma parada e outra em órbita, espremem o vapor do lado de fora para o centro. Tem menos peças móveis e vibra menos que o de pistão.',
};
const monta = { porta: 'giratoria', evaporador: 'v2', condensadora: 'hermetica', hp: '2', distribuidor: 'auto' };
TIPOS.distribuidor = { auto: { nome: 'Automático', curto: 'Automático' }, sem: { nome: 'Sem distribuidor', curto: 'Não tem' }, com: { nome: 'Com distribuidor', curto: 'Tem' } };
TIPOS.hp = Object.fromEntries(SERIE_HP.map((v) => [String(v), { nome: hpTexto(v) }]));
try { const s = JSON.parse(localStorage.getItem('camara3d-montagem') || '{}'); for (const k in monta) if (Object.hasOwn(TIPOS[k], s[k])) monta[k] = s[k]; monta.evaporador = { dois: 'v2', tres: 'v3' }[s.evaporador] || monta.evaporador; } catch { /* sem memória no navegador */ }

const helices = [];
/** Hélice: pás torcidas, cubo, aro e grade, virada para +z. */
function ventilador(pai, x, y, z, raio, rx = 0, pas = 5) {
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
const curvas = (g, x, ys, zs) => { for (const y of ys) for (const z of zs) por(g, new T.TorusGeometry(0.028, 0.008, 8, 16, Math.PI), m.cobre, x, y, z, 0, 0, -Math.PI / 2); };
const torno = (g, pts, mat, x, y, z) => por(g, new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 48), mat, x, y, z);

/** Cada função de porta devolve como ela anda, de 0 (fechada) a 1 (aberta). */
function fazerPorta(g, tipo) {
  const w = PX[1] - PX[0], xc = (PX[0] + PX[1]) / 2, A = PH, L = w + 0.08;
  por(g, red(0.07, PH + 0.07, 0.03), m.alu, PX[0] - 0.02, (PH + 0.07) / 2, 1.612); por(g, red(0.07, PH + 0.07, 0.03), m.alu, PX[1] + 0.02, (PH + 0.07) / 2, 1.612); por(g, red(w + 0.1, 0.07, 0.03), m.alu, xc, PH + 0.03, 1.612);
  por(g, cx(w, 0.02, 0.12), m.galv, xc, 0.03, 1.55);
  const f = new T.Group(); g.add(f);
  const borracha = (l, x0) => { for (const x of [x0 - 0.05, x0 - l + 0.05]) por(f, cx(0.025, A - 0.06, 0.016), m.borracha, x, A / 2 + 0.03, -0.006); for (const y of [A - 0.02, 0.06]) por(f, cx(l - 0.1, 0.025, 0.016), m.borracha, x0 - l / 2, y, -0.006); };
  const dobradicas = () => { for (const y of [0.4, 1.7]) { por(f, red(0.24, 0.07, 0.022), m.aco, -0.11, y, 0.1); por(f, cil(0.022, 0.13), m.aco, 0.015, y, 0.085); } };
  if (tipo === 'vaivem') {
    const folhas = [-1, 1].map((s) => {
      const h = new T.Group(), l = w / 2 - 0.012; h.position.set(s < 0 ? PX[0] + 0.005 : PX[1] - 0.005, 0, 1.6); g.add(h); const c = (-s * l) / 2;
      const forma = new T.Shape(); forma.moveTo(-l / 2, 0); forma.lineTo(l / 2, 0); forma.lineTo(l / 2, 1.9); forma.lineTo(-l / 2, 1.9); forma.closePath();
      const furo = new T.Path(); furo.absellipse(0, 1.42, 0.115, 0.19, 0, Math.PI * 2, true); forma.holes.push(furo);
      por(h, new T.ExtrudeGeometry(forma, { depth: 0.014, bevelEnabled: false, curveSegments: 24 }), m.flex, c, 0.06, -0.007);
      const janela = por(h, new T.CircleGeometry(1, 40), m.vidroPorta, c, 1.48, 0); janela.scale.set(0.115, 0.19, 1);
      const aro = por(h, new T.TorusGeometry(1, 0.07, 8, 48), m.borracha, c, 1.48, 0); aro.scale.set(0.12, 0.196, 0.14);
      por(h, red(l, 0.3, 0.02, 0.003), m.aco, c, 0.24, 0); por(h, cil(0.018, 1.94), m.aco, 0, 1.03, 0);
      for (const y of [0.1, 1.95]) por(h, red(0.06, 0.07, 0.05), m.aco, 0, y, 0);
      return h;
    });
    return (s) => { folhas[0].rotation.y = -s * 1.5; folhas[1].rotation.y = s * 1.5; };
  }
  if (tipo === 'correr') {
    const l = L + 0.06, x0 = l / 2; f.position.set(xc, 0, 1.655);
    por(f, red(l, A + 0.04, 0.09, 0.018, 3), m.chapa, 0, A / 2 + 0.05, 0.045); borracha(l, x0);
    por(f, red(l - 0.06, 0.32, 0.006, 0.002), m.aco, 0, 0.26, 0.092);
    por(f, red(0.05, 0.42, 0.04, 0.016, 3), m.preto, x0 - 0.13, 1.1, 0.135); for (const y of [0.95, 1.25]) por(f, red(0.04, 0.03, 0.06), m.aco, x0 - 0.13, y, 0.11);
    for (const x of [-0.34, 0.34]) { por(f, red(0.07, 0.24, 0.014), m.aco, x, A + 0.1, 0.1); por(f, cil(0.045, 0.022), m.preto, x, A + 0.235, 0.075, Math.PI / 2); por(f, cil(0.014, 0.04), m.aco, x, A + 0.235, 0.09, Math.PI / 2); }
    por(g, red(2.16, 0.055, 0.045), m.alu, 0.78, PH + 0.17, 1.73); por(g, red(2.16, 0.02, 0.09), m.galv, 0.78, PH + 0.3, 1.66);
    for (const x of [0.45, 1.1, 1.78]) por(g, red(0.05, 0.17, 0.12), m.galv, x, PH + 0.235, 1.645);
    for (const x of [-0.29, 1.85]) por(g, red(0.03, 0.09, 0.06), m.borracha, x, PH + 0.2, 1.73);
    por(g, red(0.06, 0.06, 0.05), m.aco, 0.72, 0.03, 1.775);
    return (s) => { f.position.x = xc - s * 1.0; };
  }
  f.position.set(PX[1] + 0.03, 0, 1.64); dobradicas(); borracha(L, 0);
  if (tipo === 'vidro') {
    const q = 0.085, y0 = 0.03;
    for (const x of [-q / 2, -L + q / 2]) por(f, red(q, A, 0.07, 0.012), m.preto, x, A / 2 + y0, 0.04); for (const y of [q / 2, A - q / 2]) por(f, red(L - q, q, 0.07, 0.012), m.preto, -L / 2, y + y0, 0.04);
    for (const z of [0.02, 0.06]) por(f, cx(L - 2 * q + 0.01, A - 2 * q + 0.01, 0.006), m.vidroPorta, -L / 2, A / 2 + y0, z);
    por(f, cil(0.016, 0.9), m.aco, -L + 0.045, 1.1, 0.13); for (const y of [0.72, 1.48]) por(f, cil(0.01, 0.07), m.aco, -L + 0.045, y, 0.1, Math.PI / 2);
  } else {
    por(f, red(L, A, 0.09, 0.018, 3), m.chapa, -L / 2, A / 2 + 0.03, 0.045);
    por(f, red(L - 0.08, 0.32, 0.006, 0.002), m.aco, -L / 2, 0.24, 0.092);
    por(f, red(0.09, 0.22, 0.03, 0.012), m.aco, -L + 0.1, 1.1, 0.105); por(f, cil(0.018, 0.07), m.aco, -L + 0.1, 1.13, 0.14, Math.PI / 2); por(f, red(0.045, 0.3, 0.028, 0.013, 3), m.preto, -L + 0.1, 1.01, 0.18);
    por(f, cil(0.035, 0.03), m.verde, -L + 0.1, 1.1, -0.01, Math.PI / 2); // destrava por dentro
  }
  return (s) => { f.rotation.y = s * 1.85; };
}

/** Evaporadora centrada no comprimento, sem passar de x = 1,1 para caber válvula e solenoide. Devolve onde a tubulação chega. */
/** Onde o líquido entra em cada circuito, na lateral: [y, z]. A quantidade de circuitos é ilustrativa; os catálogos não informam. */
function circuitosEvap(tipo, ev) {
  if (tipo === 'dupla') return { coletor: false, entradas: [-1, 1].flatMap((s) => [-0.1, -0.02, 0.06].map((d) => [ev.yL + d, ev.z + s * 0.31])) };
  const k = +tipo[1], [n, meio, alt] = tipo === 'slim' ? [4, -0.02, 0.095] : tipo[0] === 'g' ? [5 + k, -0.035, 0.17] : [k < 2 ? 3 : k < 4 ? 4 : k < 6 ? 5 : 6, -0.01, 0.145];
  return { coletor: true, entradas: Array.from({ length: n }, (_, i) => [ev.yL + meio - alt + (2 * alt * i) / (n - 1), ev.z + 0.1]) };
}
const larguraEvap = (tipo) => Math.min(med.c - 1, comprimentoEvap(tipo));
function fazerEvaporador(g, tipo) {
  const dist = temDistribuidor(usa.evaporador, usa.distribuidor), teto = H - 2.5, n = +tipo[1] || 2, larguraDe = tipo === 'dupla' || tipo === 'slim' ? 1.5 : larguraEvap(tipo), D = Math.max(Math.min(1.1, xm + larguraDe / 2), xe + 0.15 + larguraDe);
  if (tipo === 'dupla') {
    const W = 1.5, X = D - W / 2, Y = 2.13 + teto, Z = zm, A = 0.32, P = 0.9;
    por(g, red(W, 0.03, P, 0.012), m.alu, X, Y + A / 2, Z); for (const s of [-1, 1]) por(g, red(0.02, A, P), m.alu, X + (s * W) / 2, Y, Z);
    for (const s of [-1, 1]) { por(g, cx(W - 0.05, A - 0.09, 0.13), m.serp, X, Y + 0.02, Z + s * (P / 2 - 0.085)); for (let i = 0; i < 4; i++) por(g, cx(W - 0.04, 0.008, 0.05), m.alu, X, Y - 0.07 + i * 0.065, Z + s * (P / 2 + 0.005), s * 0.5); por(g, red(W, 0.03, 0.2, 0.01), m.alu, X, Y - A / 2, Z + s * (P / 2 - 0.1)); }
    por(g, cx(W - 0.04, 0.012, P - 0.38), m.alu, X, Y - A / 2, Z); for (const x of [-0.36, 0.36]) ventilador(g, X + x, Y - A / 2 - 0.03, Z, 0.2, Math.PI / 2);
    curvas(g, D + 0.01, [0, 1, 2].map((i) => Y - 0.07 + i * 0.09), dist ? [Z + 0.4, Z - 0.4] : [Z + 0.3, Z + 0.39]);
    for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) por(g, cil(0.008, 0.2, 0.008, 10), m.galv, X + s * 0.68, Y + A / 2 + 0.11, Z + z);
    return { D, W, z: Z, yL: 2.17 + teto, yS: 2.03 + teto, pia: Y - A / 2 - 0.015, piaZ: Z - P / 2 + 0.1 };
  }
  if (tipo === 'slim') {
    const W = 1.5, X = D - W / 2, Y = 2.2 + teto, Z = -1.08, pts = [[-0.3, 0.14], [0.3, 0.14], [0.3, 0.07], [0.01, -0.14], [-0.3, -0.14]];
    const corpo = (k, l, mat, x) => { const f = new T.Shape(pts.map(([a, b]) => new T.Vector2(a * k, b * k))); por(g, new T.ExtrudeGeometry(f, { depth: l, bevelEnabled: false }).rotateY(-Math.PI / 2), mat, x, Y, Z); };
    corpo(1, W, m.alu, D); corpo(1.05, 0.02, m.cinza, D + 0.02); corpo(1.05, 0.02, m.cinza, D - W);
    for (const x of [-0.5, 0, 0.5]) ventilador(g, X + x, Y - 0.06, Z + 0.185, 0.125, 0.944);
    por(g, cx(W - 0.06, 0.2, 0.012), m.serp, X, Y, Z - 0.302); por(g, red(0.3, 0.035, 0.006, 0.002), m.azul, X, Y + 0.105, Z + 0.302);
    curvas(g, D + 0.03, [0, 1, 2].map((i) => Y - 0.08 + i * 0.08), dist ? [-1.165] : [Z - 0.22, Z - 0.13]);
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) por(g, cil(0.008, 0.16, 0.008, 10), m.galv, X + s * 0.68, Y + 0.22, Z + z);
    return { D, W, z: -1.2, yL: 2.22 + teto, yS: 2.1 + teto, pia: Y - 0.14, piaZ: -1.25 };
  }
  const W = larguraDe, X = D - W / 2, grande = tipo[0] === 'g', A = grande ? 0.56 : 0.38, Y = 2.26 - A / 2 + teto, P = grande ? 0.595 : 0.35, Z = P / 2 - 1.255, cheio = grande ? 0.225 : 0.138, passo = n > 1 ? Math.min(grande ? 0.8 : 0.363, (W - 0.3) / (n - 1)) : 0, raio = n > 1 ? Math.min(cheio, passo * 0.42) : cheio;
  por(g, red(W, 0.02, P), m.alu, X, Y + A / 2, Z); por(g, red(W, A, 0.02), m.alu, X, Y, Z + P / 2);
  for (const s of [-1, 1]) por(g, red(0.02, A, P), m.alu, X + (s * W) / 2, Y, Z);
  por(g, cx(W - 0.05, A - 0.05, 0.2), m.serp, X, Y, Z - 0.1);
  for (let i = 0; i < n; i++) ventilador(g, X + (i - (n - 1) / 2) * passo, Y + 0.01, Z + P / 2 + 0.035, raio);
  por(g, red(W + 0.02, 0.05, P + 0.08, 0.015), m.alu, X, Y - A / 2 - 0.03, Z + 0.02);
  por(g, red(0.24, 0.05, 0.006, 0.002), m.azul, D - 0.17, Y - A / 2 + 0.025, Z + P / 2 + 0.012);
  curvas(g, D + 0.01, [0, 1, 2, 3].map((i) => Y - 0.14 + i * 0.09), dist ? [-1.165] : [Z - 0.13, Z - 0.03]);
  for (const s of [-1, 1]) { const x = X + s * (W / 2 - 0.13); por(g, red(0.04, 0.04, P + 0.24), m.galv, x, Y + A / 2 + 0.03, Z - 0.1); por(g, cil(0.008, 0.2, 0.008, 10), m.galv, x, Y + A / 2 + 0.13, Z + 0.1); }
  return { D, W, z: -1.2, yL: 2.08 + teto, yS: 1.94 + teto, pia: 2.24 - A + teto, piaZ: -1.0 };
}

const UX = 2.88, TX = UX + 0.24, TZ = 0.28, CX = UX - 0.18, CZ = 0.22;
let chapas = []; // gabinete da carenada, que fica transparente para mostrar o que tem dentro
function fazerCondensadora(g, tipo) {
  por(g, red(1.1, 0.1, 1.3, 0.015), m.concreto, UX, 0.05, 0);
  for (const x of [-0.36, 0.36]) { por(g, red(0.06, 0.06, 1.1), m.cinza, UX + x, 0.17, 0); for (const z of [-0.42, 0.42]) por(g, cil(0.035, 0.045), m.borracha, UX + x, 0.122, z); }
  por(g, red(0.8, 0.02, 1.08), m.cinza, UX, 0.21, 0);
  por(g, red(0.8, 0.66, 0.13, 0.008), m.serp2, UX, 0.56, -0.44);
  for (const s of [-1, 1]) por(g, red(0.02, 0.69, 0.17), m.galv, UX + s * 0.405, 0.56, -0.44);
  curvas(g, UX + 0.415, [0, 1, 2, 3, 4, 5].map((i) => 0.3 + i * 0.1), [-0.44]);
  if (tipo !== 'carenada') {
    por(g, red(0.84, 0.7, 0.03, 0.01), m.azul, UX, 0.565, -0.35);
    const hp = +usa.hp; if (hp < 4) ventilador(g, UX, 0.57, -0.3, 0.27); else if (hp < 10) for (const s of [-1, 1]) ventilador(g, UX + s * 0.205, 0.57, -0.3, 0.178); else for (const s of [-1, 1]) for (const a of [-1, 1]) ventilador(g, UX + s * 0.205, 0.57 + a * 0.17, -0.3, 0.145);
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
function fazerCompressor(g, tipo) {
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

let moverFolha = () => {};
/** Equipamento em uso: o da carga ou o escolhido no modo livre. K: tamanho da condensadora em relação à de 2 HP. */
let usa = monta, K = 1;
const lugarK = ([x, y, z]) => (x > 2.3 ? [2.33 + (x - 2.33) * K, y * K, z * K] : [x, y, z]);
const noK = (g) => { g.scale.setScalar(K); g.position.x = 2.33 * (1 - K); return g; };
const TODAS = Object.keys(PECAS);
function montar() {
  if (movel) { movel.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); sala.remove(movel); }
  medir(); helices.length = 0; chapas = []; movel = new T.Group(); sala.add(movel); TODAS.forEach((k) => { grupos[k] = []; });
  usa = modo === 'carga' && auto ? { ...auto, porta: monta.porta, distribuidor: monta.distribuidor } : { ...monta };
  for (const k of ['porta', 'evaporador', 'condensadora']) Object.assign(PECAS[k], TIPOS[k][usa[k]], { nome: PECAS[k].nome });
  K = T.MathUtils.clamp((+usa.hp / 2) ** (1 / 3), 0.72, 1.7); lado = ((usa.qtdMotor || 1) - 1) * 1.35 * K; tam = Math.hypot(med.c + 1.5 + (K - 1) * 1.1 + lado, med.l, med.a) / 6.75;
  for (const [k, f, d] of [['condensadora', [UX, 0.5, 0], 2.9], ['compressor', [CX, 0.5, CZ], 1.5], ['tanque', [UX + 0.22, 0.5, 0.3], 1.5]]) Object.assign(PECAS[k], { foco: lugarK(f), d: d * K });
  PECAS.compressor.texto = TXT_COMP[usa.condensadora];
  const g = (id) => parte(id, movel), daFrente = (id) => { const p = g(id); p.position.z = zf - 1.5; return p; };
  fazerPaineis();

  moverFolha = fazerPorta(daFrente('porta'), monta.porta);
  PECAS.porta.foco = [monta.porta === 'correr' ? 0.9 : 1.3, 1.1, zf + 0.1];
  if (monta.porta !== 'vaivem') { // a folha vaivém também abre para dentro e bateria na cortina
    const c = daFrente('cortina'); por(c, red(0.96, 0.05, 0.03), m.aco, 1.3, 2.02, 1.47);
    for (let i = 0; i < 6; i++) { const geo = new T.PlaneGeometry(0.19, 1.93, 6, 1), p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.cos(p.getX(k) * 16) * 0.012); geo.computeVertexNormals(); por(c, geo, m.tira, 0.925 + i * 0.15, 1.035, 1.47 - (i % 2) * 0.014); }
  }
  { // a porta de correr passa onde ficava o quadro, então ele vai para o outro lado
    const q = daFrente('quadro'), x = monta.porta === 'correr' ? 1.965 : 0.6; PECAS.quadro.foco = [x, 1.45, zf + 0.15];
    por(q, red(0.24, 0.32, 0.11, 0.014, 3), m.caixaQ, x, 1.48, 1.655); por(q, red(0.2, 0.28, 0.008, 0.004), m.caixaQ, x, 1.48, 1.712);
    por(q, red(0.13, 0.065, 0.014, 0.005), m.preto, x, 1.54, 1.717); por(q, red(0.07, 0.034, 0.004, 0.001), m.visor, x - 0.015, 1.54, 1.726);
    [m.luzVerde, m.luzAmbar, m.luzVermelha].forEach((k, i) => por(q, cil(0.011, 0.012), k, x + (i - 1) * 0.05, 1.43, 1.72, Math.PI / 2));
    por(q, cil(0.018, 0.02), m.preto, x, 1.385, 1.724, Math.PI / 2); por(q, cil(0.012, H - 1.6, 0.012, 12), m.pvc, x, H / 2 + 0.82, 1.62);
  }
  const ge = g('evaporador'), ev = fazerEvaporador(ge, usa.evaporador);
  for (let i = 1; i < (usa.qtd || 1); i++) { // mais de uma evaporadora lado a lado, ligadas por trás
    const q = new T.Group(), { D, W, yL, yS } = ev; q.position.x = -i * (W + 0.35); ge.add(q); fazerEvaporador(q, usa.evaporador);
    tubo(q, [[D + 0.24, yL - 0.06, -1.2], [D + 0.24, yL - 0.2, -1.2], [D + 0.24, yL - 0.2, -1.42], [D + W * 0.8, yL - 0.2, -1.42]], 0.0095, m.cobre, 0.04);
    tubo(q, [[D - 0.05, yS, -1.25], [D + 0.26, yS, -1.25]], 0.018, m.cobre); tubo(q, [[D + 0.245, yS, -1.25], [D + 0.3, yS, -1.25], [D + 0.3, yS, -1.42], [D + W * 0.8, yS, -1.42]], 0.026, m.borracha, 0.05);
  }
  Object.assign(PECAS.evaporador, { foco: [ev.D - ev.W / 2, ev.yL - 0.03, ev.z + 0.1] });
  PECAS.paineis.foco = [0.2, 1.3, zf]; PECAS.cortina.foco = [1.3, 1.1, zf - 0.1]; PECAS.tubulacao.foco = [2.2, H - 0.8, -0.9];
  fazerProduto(ev, usa.evaporador === 'dupla');
  fazerCondensadora(noK(g('condensadora')), usa.condensadora);
  const co = fazerCompressor(noK(g('compressor')), usa.condensadora);
  for (let i = 1; i < (usa.qtdMotor || 1); i++) { // a carga passou do maior motor: mais unidades iguais ao lado
    const a = noK(g('condensadora')), b = noK(g('compressor')); a.position.x += i * 1.35 * K; b.position.x += i * 1.35 * K; fazerCondensadora(a, usa.condensadora); fazerCompressor(b, usa.condensadora);
  }
  {
    const t = noK(g('tanque'));
    torno(t, [[0, 0], [0.05, 0.004], [0.085, 0.03], [0.09, 0.05], [0.09, 0.33], [0.085, 0.352], [0.05, 0.378], [0, 0.383]], m.preto, TX, 0.235, TZ); por(t, cil(0.07, 0.02), m.preto, TX, 0.23, TZ);
    por(t, cil(0.016, 0.06), m.latao, TX, 0.64, TZ); por(t, red(0.05, 0.035, 0.035), m.latao, TX, 0.67, TZ); por(t, cil(0.011, 0.05), m.latao, TX + 0.04, 0.67, TZ, 0, 0, Math.PI / 2);
    const y = 0.74; por(t, new T.CapsuleGeometry(0.035, 0.1, 8, 24), m.filtro, TX - 0.1, y, TZ, 0, 0, Math.PI / 2);
    por(t, cil(0.024, 0.035), m.latao, TX - 0.25, y, TZ, Math.PI / 2); por(t, cil(0.017, 0.006), m.vidro, TX - 0.25, y, TZ + 0.02, Math.PI / 2); por(t, cil(0.012, 0.08), m.latao, TX - 0.25, y, TZ, 0, 0, Math.PI / 2);
  }
  {
    const t = g('tubulacao'), cob = 0.0095, { yL, yS, z: zE } = ev, yD = usa.condensadora === 'carenada' ? 0.94 : 0.98, desvio = zE !== -1.2;
    tubo(t, [[CX, co.topo, co.zt], [CX, yD, co.zt], [CX, yD, -0.44], [UX + 0.34, yD, -0.44], [UX + 0.34, 0.88, -0.44]].map(lugarK), cob, m.cobre, 0.05); // descarga
    tubo(t, [[UX + 0.34, 0.24, -0.38], [UX + 0.34, 0.24, TZ], [TX + 0.08, 0.3, TZ]].map(lugarK), cob, m.cobre, 0.05); // condensador ao tanque
    tubo(t, [...[[TX, 0.69, TZ], [TX, 0.74, TZ], [UX - 0.44, 0.74, TZ]].map(lugarK), [2.19, 0.74 * K, TZ * K], [2.19, 0.74 * K, -1.2], [2.19, yL, -1.2], ...(desvio ? [[ev.D + 0.78, yL, -1.2], [ev.D + 0.78, yL, zE]] : []), [ev.D + 0.63, yL, zE]], cob, m.cobre, 0.05); tubo(t, [[ev.D + 0.63, yL, zE], [ev.D + 0.43, yL, zE], [ev.D + 0.43, yL - 0.15, zE], [ev.D + 0.27, yL - 0.15, zE], [ev.D + 0.27, yL - 0.06, zE]], cob, m.cobre, 0.045); // líquido
    tubo(t, [[ev.D - 0.05, yS, zE - 0.05], [ev.D + 0.62, yS, zE - 0.05]], 0.018, m.cobre); por(t, cil(0.027, 0.01), m.borracha, ev.D + 0.57, yS, zE - 0.05, 0, 0, Math.PI / 2); // sucção sem isolamento, onde vai o bulbo
    tubo(t, [[ev.D + 0.57, yS, zE - 0.05], ...(desvio ? [[ev.D + 0.85, yS, zE - 0.05], [ev.D + 0.85, yS, -1.25]] : []), [2.27, yS, -1.25], [2.27, co.ys * K, -1.25], [2.27, co.ys * K, CZ * K], lugarK([co.xs - 0.03, co.ys, CZ])], 0.026, m.borracha, 0.1); // sucção isolada
    por(t, cil(0.013, 0.07), m.cobre, ...lugarK([co.xs - 0.015, co.ys, CZ]), 0, 0, Math.PI / 2);
    for (const Y of [0.95, 1.5]) por(t, red(0.02, 0.03, 0.16), m.galv, 2.115, Y, -1.22);
    for (const [Y, Z, R] of [[yL, -1.2, 0.022], [yS, -1.25, 0.04]]) for (const X of [1.997, 2.103]) por(t, cil(R, 0.008), m.pvc, X, Y, Z, 0, 0, Math.PI / 2);
    const e = g('expansao'), y = yL, z = zE; PECAS.expansao.foco = [ev.D + 0.2, yL - 0.05, zE]; e.position.x = ev.D - 0.09;
    const dist = temDistribuidor(usa.evaporador, usa.distribuidor), calc = modo === 'carga' && auto, grande = calc ? conta.valvula.grande : usa.evaporador[0] === 'g', ext = dist || grande;
    PECAS.expansao.texto = (modo === 'carga' && auto ? `Orifício ${conta.valvula.orificio}, ` : 'Com ') + (ext ? 'equalização externa: o tubo fino leva a pressão da sucção, depois do bulbo, até a válvula.' : 'equalização interna: sem distribuidor, não precisa do tubo de equalização.') + (dist ? ' O distribuidor divide o líquido por igual entre os circuitos.' : '') + ' A válvula derruba a pressão do líquido e controla quanto entra na evaporadora. Antes dela, no mesmo tubo, está a solenoide, que abre e fecha a passagem.';
    const val = { y, z, yS, zS: z - 0.05, rS: 0.018, ext, dist, circuitos: circuitosEvap(usa.evaporador, ev), grande, linhas: [['R-404A', 392, 56], [calc ? 'ORIFÍCIO ' + conta.valvula.orificio : '−40 / +10 °C', 446, 38]] };
    desenharValvula(e, { ...val, xP: 0.09 }, { por, tubo, m });
    for (let i = 1; i < (usa.qtd || 1); i++) { const o = g('expansao'); o.position.x = ev.D - 0.12 - i * (ev.W + 0.35); desenharValvula(o, { ...val, xP: 0.12, solenoide: false }, { por, tubo, m }); } // cada evaporadora com a sua
  }
  tubo(g('dreno'), [[ev.D - 0.1, ev.pia, ev.piaZ], [ev.D - 0.1, ev.pia - 0.06, ev.piaZ], [ev.D - 0.1, ev.pia - 0.08, -1.42], [2.17, ev.pia - 0.16, -1.42], [2.17, 0.42, -1.42], [2.17, 0.24, -1.42], [2.17, 0.24, -1.3], [2.17, 0.4, -1.3], [2.17, 0.4, -1.12], [2.17, 0.02, -1.12]], 0.02, m.pvc, 0.06);

  TODAS.forEach(proprios); moverFolha(suave(aberta));
  Object.assign(GERAL, { foco: [(xe + 3 + (K - 1) * 1.1 + lado) / 2, H * 0.4, zm], d: 8.2 * tam });
  chao.scale.setScalar(tam); chao.position.set(GERAL.foco[0], 0, zm); luzDentro.position.set(xm, H - 0.3, zm + 0.4); luzDentro.distance = 6 * tam; luzDentro.intensity = 4 * tam * tam;
  sol.target.position.set(GERAL.foco[0], 0, zm); sol.position.set(3.5, 7, 5).multiplyScalar(tam).add(sol.target.position);
  const k = sol.shadow.camera; k.left = k.bottom = -5 * tam; k.right = k.top = 5 * tam; k.far = 18 * tam; k.updateProjectionMatrix();
  fazerCotas(); fazerEtiquetas(ev); r.shadowMap.needsUpdate = true;
}
// Etiquetas do modo carga térmica: mostram o que a conta escolheu
/** Tamanho fixo na tela, perto ou longe: a etiqueta não cresce no close. */
function acertarEtiquetas() { const alt = $('tela').clientHeight || 1, px = Math.min(150, $('tela').clientWidth * 0.27), e = (px / alt) * 2 * Math.tan((cam.fov * Math.PI) / 360); for (const s of etiquetas.children) s.scale.set(e, e * 96 / 420, 1); }
const etiquetas = new T.Group(); cena.add(etiquetas);
function fazerEtiquetas(ev) {
  while (etiquetas.children.length) { const o = etiquetas.children[0]; o.material.map.dispose(); o.material.dispose(); etiquetas.remove(o); }
  if (modo !== 'carga' || !auto) return;
  const por1 = (txt, x, y, z) => { const t = textura(420, 96, (q) => { q.fillStyle = '#0b57b8'; q.beginPath(); q.roundRect(4, 4, 412, 88, 26); q.fill(); q.lineWidth = 5; q.strokeStyle = '#fff'; q.stroke(); q.fillStyle = '#fff'; q.font = '600 50px Barlow Semi Condensed, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 210, 51, 390); }), s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.material.sizeAttenuation = false; s.center.set(0.5, 0); s.position.set(x, y, z); s.renderOrder = 8; etiquetas.add(s); };
  por1((usa.qtd > 1 ? usa.qtd + ' × ' : '') + TIPOS.evaporador[usa.evaporador].nome, ev.D - ev.W / 2, H + 0.12, -1.1); por1((usa.qtdMotor > 1 ? usa.qtdMotor + ' × ' : '') + hpTexto(+usa.hp), 2.33 + 0.55 * K, 1.05 * K + 0.12, 0);
}
// Cotas: aparecem na aba Medidas
const cotas = new T.Group(); cotas.visible = false; cena.add(cotas);
/* número no formato brasileiro */
const br = (v, n = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: n });
const matCota = new T.MeshBasicMaterial({ color: 0xff5a00 });
function fazerCotas() {
  while (cotas.children.length) { const o = cotas.children[0]; if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else o.geometry.dispose(); cotas.remove(o); }
  const e = 0.018 * tam, y = 0.03, zc = zf + 0.5, xc = xe - 0.05;
  const cota = (a, b, v, ix, iy, iz, r0) => {
    const d = new T.Vector3().subVectors(b, a), c = a.clone().lerp(b, 0.5), g = (q, w, h, p) => { const o = new T.Mesh(cx(q, w, h), matCota); o.position.copy(p); cotas.add(o); };
    g(Math.abs(d.x) + e, Math.abs(d.y) + e, Math.abs(d.z) + e, c); for (const p of [a, b]) g(...r0, p);
    const t = textura(256, 96, (q) => { q.fillStyle = '#ff6a00'; q.beginPath(); q.roundRect(4, 4, 248, 88, 26); q.fill(); q.fillStyle = '#1c0b00'; q.font = '600 54px Barlow Semi Condensed, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(br(v) + ' m', 128, 51); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.set(1.15 * tam, 0.43 * tam, 1); s.position.copy(c).add(new T.Vector3(ix, iy, iz)); s.renderOrder = 9; cotas.add(s);
  };
  const V = (...p) => new T.Vector3(...p), q = 0.22;
  cota(V(xe, y, zc), V(2, y, zc), med.c, 0, 0, 0, [e, e, q]); cota(V(xc, H + 0.14, -1.5), V(xc, H + 0.14, zf), med.l, 0, 0.1 * tam, 0, [e, q, e]); cota(V(xe - 0.1, 0, zc - 0.25), V(xe - 0.1, H, zc - 0.25), med.a, 0.3 * tam, 0, 0, [q, e, e]);
}
/** Cada peça ganha cópia própria dos materiais, para acender só ela. */
function proprios(id) {
  const feitos = new Map();
  grupos[id].forEach((g) => g.traverse((o) => { if (!o.isMesh) return; if (!feitos.has(o.material)) { const c = o.material.clone(); c.userData.e = c.emissive.clone(); c.userData.i = c.emissiveIntensity; feitos.set(o.material, c); } o.material = feitos.get(o.material); }));
  PECAS[id].mats = [...feitos.values()];
}
/** Gabinete transparente quando a peça escolhida está dentro dele. */
function verDentro(sim) { const so = new Set(grupos.condensadora.flatMap((g) => { const l = []; g.traverse((o) => { if (o.isMesh && !chapas.includes(o)) l.push(o.material); }); return l; })); chapas.forEach((o) => { if (so.has(o.material)) o.material = o.material.clone(); o.material.transparent = sim; o.material.opacity = sim ? 0.13 : 1; o.material.depthWrite = !sim; o.material.needsUpdate = true; o.castShadow = !sim; }); r.shadowMap.needsUpdate = true; }
const suave = (a) => a * a * (3 - 2 * a);

// ── Interação ──
let atual = null, alvoPorta = 0, voo = null, vista = GERAL, brilho = 0, transparente = false;
const escala = () => { const a = tela.clientWidth / tela.clientHeight; return Math.max(1, 1.28 / a); };
function voar(v) {
  vista = v; const f = new T.Vector3(...v.foco), p = new T.Vector3(...v.de).normalize().multiplyScalar(v.d * (v === GERAL ? escala() : Math.sqrt(escala()))).add(f);
  p.y = Math.max(p.y, 0.15);
  if (semMovimento) { ctl.target.copy(f); cam.position.copy(p); voo = null; return; }
  voo = { f0: ctl.target.clone(), p0: cam.position.clone(), f, p, t: 0 };
}
function escolher(id, mover = true) {
  if (atual) PECAS[atual].mats.forEach((k) => { k.emissive.copy(k.userData.e); k.emissiveIntensity = k.userData.i; });
  const dentro = id === 'compressor' || id === 'tanque' || id === 'tubulacao'; if (chapas.length && dentro !== transparente) { transparente = dentro; verDentro(dentro); }
  atual = id; brilho = 1; const p = PECAS[id]; document.body.toggleAttribute('data-peca', !!p);
  $('nome').textContent = p ? p.nome + (TIPOS[id] ? ': ' + TIPOS[id][usa[id]].nome.toLowerCase() + (id === 'condensadora' ? ', ' + hpTexto(+usa.hp) : '') : id === 'prateleiras' ? ': ' + nomes(lista()).toLowerCase() : '') : INICIO[0]; $('texto').textContent = p ? p.texto : INICIO[1]; $('ficha').scrollTop = 0;
  document.querySelectorAll('#pecas button').forEach((b) => { const s = b.dataset.id === id; b.setAttribute('aria-pressed', s); if (s) { const c = $('pecas'); c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: semMovimento ? 'auto' : 'smooth' }); } });
  if (p && mover) voar(p);
}
$('pecas').innerHTML = Object.entries(PECAS).map(([id, p]) => `<button data-id="${id}" aria-pressed="false">${p.nome}</button>`).join('');
function trocar(slot, tipo) {
  const era = atual; escolher(null); transparente = false; monta[slot] = tipo; montar(); mostrarCortina();
  try { localStorage.setItem('camara3d-montagem', JSON.stringify(monta)); } catch { /* sem memória no navegador */ }
  const p = CAMPO[slot]; if (era === p && vista !== GERAL) escolher(p, slot !== 'porta' && slot !== 'condensadora'); else escolher(p);
}
const mostrarCortina = () => { document.querySelector('[data-id=cortina]').hidden = monta.porta === 'vaivem'; };
const CAMPO = { porta: 'porta', evaporador: 'evaporador', condensadora: 'condensadora', hp: 'condensadora', distribuidor: 'expansao' };
for (const k in monta) {
  const s = $('tipo-' + k); s.innerHTML = Object.entries(TIPOS[k]).map(([v, t]) => `<option value="${v}">${t.curto || t.nome}</option>`).join('');
  s.value = monta[k]; s.onchange = () => trocar(k, s.value);
}
// ── Carga térmica: a conta é do carga.js, que traz as fórmulas do aplicativo ──
/** Clima de verão 0,4% (ASHRAE 2009), a mesma lista do aplicativo. */
const CIDADES = [['Belo Horizonte', 33, 20.7, 785], ['Brasília', 32.1, 17.9, 1061], ['Cuiabá', 38, 22.9, 187], ['Curitiba', 30.9, 20.3, 908], ['Manaus', 34.7, 25.9, 84], ['Recife', 34, 27.1, 19], ['Rio de Janeiro', 34.1, 25.1, 3], ['São Paulo', 32.1, 20.4, 803]];
// Ajustes que a pessoa mudou, separados para resfriados (r) e congelados (c); o que falta usa o ponto de partida do produto
const ajustes = { r: { itens: {} }, c: { itens: {} } }; let cidade = 7;
const aj = () => ajustes[guarda.frio ? 'c' : 'r'];
try { const g = JSON.parse(localStorage.getItem('camara3d-carga') || '{}'); if (CIDADES[g.cidade]) cidade = g.cidade; for (const q of ['r', 'c']) { const o = g[q]; if (!o) continue; for (const k of ['ti', 'painel', 'horas']) if (Number.isFinite(o[k])) ajustes[q][k] = o[k]; for (const k in o.itens) if (Object.hasOwn(PRODUTOS, k)) { const i = ajustes[q].itens[k] = {}; for (const c of ['kg', 'te']) if (Number.isFinite(o.itens[k][c])) i[c] = o.itens[k][c]; } } } catch { /* sem memória no navegador */ }
function valores() {
  const l = lista(), a = aj(), P = l.map((k) => PRODUTOS[k]), ti = a.ti ?? Math.min(...P.map((p) => p.ti)), V = med.c * med.l * med.a;
  const itens = l.map((k, i) => { const p = P[i], est = estoqueMaximo(p.id, V / l.length), u = a.itens[k] || {}; return { k, id: p.id, nome: p.nome, parte: 1 / l.length, est, kg: u.kg ?? Math.round(est * 0.01) * 10, te: u.te ?? p.te }; });
  return { ti, itens, painel: a.painel ?? (guarda.frio ? 150 : 100), horas: a.horas ?? (guarda.frio ? 18 : 16), dt: Math.min(...P.map((p) => p.dt)), ur: Math.max(...P.map((p) => p.ur)) };
}
let modo = 'carga', auto = null, conta = null;
try { if (localStorage.getItem('camara3d-modo') === 'livre') modo = 'livre'; } catch { /* sem memória no navegador */ }
/** Faz a conta e escolhe o equipamento. Devolve true quando o equipamento mudou. */
function fazerConta() {
  const v = valores(), [, tbs, tbu, alt] = CIDADES[cidade], r = calcular({ dim: med, itens: v.itens, dt: v.dt, ti: v.ti, urDentro: v.ur, fora: { tbs, tbu, alt }, painelMm: v.painel, horas: v.horas });
  conta = { v, r }; if (!r.ok) return false;
  const e = conta.evap = escolherEvaporadora(r.evaporadora, r.evap, v.dt, med.c - 1), antes = JSON.stringify(auto);
  conta.valvula = escolherValvula(e.cap, r.evap, r.cond);
  auto = { evaporador: e.tipo, qtd: e.qtd, condensadora: r.motor.semi ? 'semi' : 'hermetica', hp: String(r.motor.hp), qtdMotor: r.motor.qtd }; return JSON.stringify(auto) !== antes;
}
fazerConta();

montar(); mostrarCortina();

// Abas
let aba = 'pecas';
function abrirAba(id) {
  aba = id; document.querySelectorAll('#abas button').forEach((b) => b.setAttribute('aria-selected', b.dataset.aba === id));
  document.body.dataset.aba = id; $('ficha').hidden = id === 'medidas' || id === 'carga'; $('corpo').scrollTop = 0; for (const k of ['pecas', 'tipos', 'medidas', 'carga']) $(k).hidden = k !== id; cotas.visible = id === 'medidas';
}
$('abas').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset.aba === aba) return; abrirAba(b.dataset.aba); if (aba === 'medidas' || aba === 'carga') { escolher(null); voar(GERAL); } };

// Medidas: o controle e o campo mudam a câmara na hora
const NOMES = { c: 'Comprimento', l: 'Largura', a: 'Altura' };
$('linhas').innerHTML = Object.keys(med).map((k) => `<div><label for="reg-${k}">${NOMES[k]}</label><input type="range" id="reg-${k}" min="${LIMITES[k][0]}" max="${LIMITES[k][1]}" step="0.05"><input id="num-${k}" inputmode="decimal" autocomplete="off" aria-label="${NOMES[k]} em metros"><span>m</span></div>`).join('');
function mostrarMedidas(recado = '') {
  for (const k in med) { $('reg-' + k).value = med[k]; if (document.activeElement !== $('num-' + k)) $('num-' + k).value = br(med[k]); }
  $('resumo').textContent = recado || `Por dentro: ${br(med.c * med.l, 1)} m² de piso e ${br(med.c * med.l * med.a, 1)} m³.`;
}
let pedido = 0;
function mudarMedida(k, v, recado) {
  med[k] = ajustarMedida(k, v); mostrarMedidas(recado); calcularCarga();
  try { localStorage.setItem('camara3d-medidas', JSON.stringify(med)); } catch { /* sem memória no navegador */ }
  if (!pedido) pedido = requestAnimationFrame(() => {
    pedido = 0; montar(); voo = null; vista = GERAL; // mantém o ângulo de quem está olhando e só reenquadra
    const d = cam.position.clone().sub(ctl.target).normalize().multiplyScalar(GERAL.d * escala()); ctl.target.set(...GERAL.foco); cam.position.copy(ctl.target).add(d);
  });
}
for (const k in med) {
  $('reg-' + k).oninput = (e) => mudarMedida(k, +e.target.value);
  const n = $('num-' + k); n.onfocus = () => n.select(); n.onkeydown = (e) => { if (e.key === 'Enter') n.blur(); };
  n.onchange = () => {
    const v = parseFloat(n.value.replace(',', '.')), [a, b] = LIMITES[k]; n.blur();
    if (!Number.isFinite(v)) return mostrarMedidas();
    mudarMedida(k, v, v < a || v > b ? `${NOMES[k]}: use de ${br(a)} a ${br(b)} m.` : '');
  };
}
$('padrao').onclick = () => { Object.assign(med, { c: 4, l: 3, a: 2.5 }); mudarMedida('c', 4); };
mostrarMedidas();

// ── Telas de produto e de carga ──
const inteiro = (v) => Math.round(v).toLocaleString('pt-BR'), dez = (v) => inteiro(Math.round(v / 10) * 10), kw = (w) => br(w / 1000, 1), curto = (v) => br(v, 1).replace(/,0$/, '').replace('-', '−'), grau = (v) => curto(v) + ' °C', kcal = (w) => dez(w * 3.6 / 4.1868);
$('cidade').innerHTML = CIDADES.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
const AJUSTES = { ti: ['Temperatura da câmara', '°C', -25, 15], painel: ['Espessura do painel', 'mm', 40, 250], horas: ['Motor ligado por dia', 'h', 12, 22], kg: ['Entra por dia', 'kg', 0, 200000], te: ['Chega a', '°C', -25, 45] };
const campo = (k, p = '') => { const [n, , ] = AJUSTES[k], id = `aj-${k}${p && '-' + p}`; return `<div><label for="${id}">${n}</label><input id="${id}" data-k="${k}" data-p="${p}" inputmode="${k === 'ti' || k === 'te' ? 'text' : 'decimal'}" autocomplete="off"><span>${AJUSTES[k][1]}</span></div>`; };
function mostrarProdutos() {
  const l = lista(); $('resfriada').setAttribute('aria-pressed', !guarda.frio); $('congelada').setAttribute('aria-pressed', guarda.frio);
  $('chips').innerHTML = Object.keys(PRODUTOS).filter((k) => !!PRODUTOS[k].congelado === guarda.frio).map((k) => `<button data-prod="${k}" aria-pressed="${l.includes(k)}">${PRODUTOS[k].nome}</button>`).join('');
  $('ajustes').innerHTML = campo('ti') + l.map((k) => `<h4>${PRODUTOS[k].nome}</h4>` + campo('kg', k) + campo('te', k)).join('') + '<h4>Câmara</h4>' + campo('painel') + campo('horas');
}
const PARTES = { transmissao: 'Paredes, teto e piso', infiltracao: 'Ar que entra pela porta', pessoas: 'Pessoas', iluminacao: 'Luz', ventiladores: 'Ventiladores da evaporadora' };
/** Refaz a conta e escreve o resultado. Devolve true quando o equipamento mudou. */
function calcularCarga() {
  const mudou = fazerConta(), { v, r, evap } = conta, [nome, tbs] = CIDADES[cidade], l = lista();
  $('cidade').value = cidade;
  document.querySelectorAll('#ajustes input').forEach((n) => { if (document.activeElement === n) return; const { k, p } = n.dataset, x = p ? v.itens.find((i) => i.k === p)[k] : v[k]; n.value = k === 'kg' ? inteiro(x) : curto(x); });
  try { localStorage.setItem('camara3d-carga', JSON.stringify({ cidade, ...ajustes })); localStorage.setItem('camara3d-produtos', JSON.stringify(guarda)); } catch { /* sem memória no navegador */ }
  $('livretxt').textContent = `${nomes(l)}. Toque para pôr ou tirar; dá para misturar.`;
  $('erro').hidden = r.ok || modo === 'livre'; $('erro').textContent = r.ok ? '' : r.erros[0]; $('saida').hidden = !r.ok; if (!r.ok) return false;
  const tot = v.itens.reduce((a, i) => a + i.kg, 0), faixa = { HBP: 'alta', MBP: 'média', LBP: 'baixa' }[r.aplicacao], ev = (auto.qtd > 1 ? auto.qtd + ' × ' : '') + TIPOS.evaporador[auto.evaporador].nome, hp = (auto.qtdMotor > 1 ? auto.qtdMotor + ' × ' : '') + hpTexto(+auto.hp);
  $('total').textContent = `${dez(r.qW)} W`; $('total2').textContent = `${kcal(r.qW)} kcal/h · ${dez(r.qW * 3.6 / 1.055056)} BTU/h`;
  $('base').textContent = `${nomes(l)} a ${grau(v.ti)}, ${br(r.V, 1)} m³, ${inteiro(tot)} kg por dia.`;
  $('motor').innerHTML = `<b>${hp}</b><span>${kw(r.motorMin)} a ${kw(r.motorMax)} kW · ${kcal(r.motorMin)} a ${kcal(r.motorMax)} kcal/h</span><span>Evaporando a ${grau(r.evap)} e condensando a ${grau(r.cond)}. Motor de ${faixa} temperatura (${r.aplicacao}). Na tabela, ${r.motor.qtd > 1 ? 'cada um dá' : 'este HP dá'} ${kw(r.motor.cap)} kW.</span>`;
  $('unidade').innerHTML = `<b>${hp}, ${auto.condensadora === 'semi' ? 'semi-hermética' : 'hermética'}</b><span>${kw(r.motorMin)} a ${kw(r.motorMax)} kW</span><span>Com ar de ${grau(tbs)} e evaporação a ${grau(r.evap)}. O condensador precisa jogar fora uns ${kw(r.rejeicao)} kW.</span>`;
  $('evap').innerHTML = `<b>${ev}</b><span>A partir de ${kw(r.evaporadora)} kW · ${kcal(r.evaporadora)} kcal/h</span><span>${evap.falta ? 'O desenho mostra a maior que cabe' : 'No tamanho de catálogo, ' + (auto.qtd > 1 ? 'cada uma dá ' : 'dá ') + kw(evap.cap) + ' kW'}, com DT de ${v.dt} K (câmara menos evaporação).</span>`;
  const val = conta.valvula, dist = temDistribuidor(auto.evaporador, monta.distribuidor), ext = dist || val.grande, uso = Math.round((100 * evap.cap) / val.cap);
  $('valvula').innerHTML = `<b>${auto.qtd > 1 ? auto.qtd + ' × ' : ''}Orifício ${val.orificio}, equalização ${ext ? 'externa' : 'interna'}</b><span>${val.grande ? 'Válvula de corpo maior, de' : 'De'} ${kw(val.cap)} kW nesta condição, para ${auto.qtd > 1 ? 'cada evaporadora' : 'a evaporadora'} de ${kw(evap.cap)} kW (trabalha a ${uso}%).</span><span>${dist ? 'Com distribuidor de líquido, a equalização tem que ser externa.' : val.grande ? 'Neste tamanho, a válvula só existe com equalização externa.' : 'Sem distribuidor e com pouca perda de pressão na serpentina, a interna atende.'} ${monta.distribuidor === 'auto' ? 'O catálogo da evaporadora não diz se ela tem distribuidor: confira na peça e mude em Tipos.' : ''}</span>`;
  $('pelacarga').textContent = `A carga térmica escolheu: evaporadora de ${ev} e condensadora de ${hp}. Para trocar, use o modo livre.`;
  const barras = r.parcelas.map((x) => [x.id === 'produto' ? x.nome.replace('Produto: ', 'Esfriar: ').replace(/: (.)/, (_, c) => ': ' + c.toLowerCase()) : x.id === 'respiracao' ? 'Respiração da fruta' : PARTES[x.id] || x.nome, (100 * x.kJ) / r.totalKJ]).sort((a, b) => b[1] - a[1]);
  $('partes').innerHTML = barras.map(([n, q]) => `<li><span>${n}</span><span>${q < 1 ? 'menos de 1' : Math.round(q)}%</span><i style="width:${Math.max(1, (100 * q) / barras[0][1])}%"></i></li>`).join('');
  const notas = [], tem = (k) => l.includes(k);
  if (evap.falta) notas.push(`A evaporadora para esta carga não cabe na parede do fundo. Confira a quantidade por dia ou aumente o comprimento da câmara.`);
  if (val.falta) notas.push('A evaporadora passa da maior válvula da tabela. Divida a carga em mais evaporadoras.');
  if (!val.falta && uso < 50) notas.push('A válvula trabalha abaixo da metade da capacidade e pode oscilar. Confira o orifício com o fabricante.');
  if (r.motor.falta) notas.push(`A carga passa de 4 motores de ${hpTexto(r.motor.hp)}, o maior da tabela. O desenho mostra 4; confira a quantidade por dia.`);
  else if (r.motor.qtd > 1) notas.push(`A carga passa do maior motor da tabela, então a conta dividiu em ${r.motor.qtd} condensadoras iguais. No desenho, a tubulação aparece só na primeira.`);
  for (const i of v.itens) { if (i.kg > i.est) notas.push(`${i.nome}: entram ${inteiro(i.kg)} kg por dia, mais que os ${dez(i.est)} kg que cabem no espaço dele.`); if (i.te < v.ti) notas.push(`${i.nome} chega mais frio que a câmara. A conta usou carga zero para ele.`); }
  if (v.horas < r.tOp[0] || v.horas > r.tOp[1]) notas.push(`Para esta câmara, o recomendado é o motor ligado de ${r.tOp[0]} a ${r.tOp[1]} h por dia.`);
  if (v.ti > 0 && v.ti < 1) notas.push('Perto de 0 °C o degelo natural pode não dar conta.');
  if (tem('maca') && v.ti > 2) notas.push('Maçã: só há valor de respiração a 0 °C. Nesta temperatura a fruta solta mais calor que o calculado.');
  if (tem('sorvete') && v.itens.find((i) => i.k === 'sorvete').te > -3) notas.push('O calor para congelar sorvete ainda está a confirmar no aplicativo. Aqui ele pode estar baixo.');
  if (v.ti <= 0 && v.ti > -18) notas.push('Entre 0 e −18 °C o aplicativo não tem faixa própria. A conta usou as regras de congelados.');
  if (v.ti < 0 && v.itens.some((i) => i.te > -1)) notas.push('Tem produto entrando sem estar congelado, então a conta inclui congelar tudo em 24 h.');
  $('notas').innerHTML = notas.map((n) => `<p>${n}</p>`).join(''); $('notas').hidden = !notas.length;
  $('premissas').innerHTML = [
    `Ar de fora em ${nome}: ${grau(tbs)}, dia quente de verão. Câmara na sombra.`, 'Painel de poliuretano, também no piso.',
    l.length > 1 ? 'Espaço dividido por igual entre os produtos, todos na mesma temperatura: a do que pede mais frio.' : '', 'Se você não mudar, entram por dia 10% do que cabe.',
    v.itens.some((i) => i.k === 'refri' || i.k === 'suco') ? 'Refrigerante e suco entram na conta como água, que dá um pouco mais de carga.' : '',
    'Uso normal da porta, 1 pessoa por 2 h e luz LED por 8 h ao dia.', 'Folga de 10% na carga. No motor e na condensadora, mais 5% a 30%.', 'A embalagem não entrou na conta.',
    'HP: o menor motor de catálogo, com R-404A, que atende nesta evaporação e condensação. O HP muda de fabricante para fabricante: na compra vale a capacidade em kW.',
    auto.evaporador[0] === 'g' ? 'Evaporadora: tabela de catálogo com ventilador de 450 mm. A correção para este DT é aproximada.' : 'Evaporadora: tabela de catálogo de baixo perfil (DT 6 K, corrigida para R-404A).', 'A evaporadora já tem o desconto do degelo e da altitude.',
    'Válvula: o menor orifício, com R-404A, que atende a capacidade da evaporadora nesta evaporação e condensação, com 4 K de sub-resfriamento.', conta.valvula.grande ? 'Na válvula de corpo maior, a correção por temperatura é aproximada.' : '',
    'As temperaturas de partida, os 10% por dia, a pessoa e a luz são valores para começar. Confira com o uso real.',
  ].filter(Boolean).map((t) => `<li>${t}</li>`).join('');
  return mudou;
}
/** Refaz a câmara sem mexer no ângulo de quem está olhando. */
function remontar() { escolher(null); transparente = false; montar(); mostrarCortina(); }
function produtosMudaram() { mostrarProdutos(); calcularCarga(); remontar(); }
$('chips').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.prod, l = lista(), i = l.indexOf(k), x = $('chips').scrollLeft;
  if (i < 0) l.push(k); else if (l.length > 1) l.splice(i, 1); else { $('livretxt').textContent = 'Deixe pelo menos um produto na câmara.'; return; }
  l.sort((a, c) => Object.keys(PRODUTOS).indexOf(a) - Object.keys(PRODUTOS).indexOf(c)); produtosMudaram(); $('chips').scrollLeft = x; document.querySelector(`[data-prod=${k}]`).focus({ preventScroll: true }); voar(PECAS.prateleiras);
};
for (const [id, f] of [['resfriada', false], ['congelada', true]]) $(id).onclick = () => { if (guarda.frio === f) return; guarda.frio = f; produtosMudaram(); $('chips').scrollLeft = 0; voar(PECAS.prateleiras); };
$('cidade').onchange = (e) => { cidade = +e.target.value; if (calcularCarga()) remontar(); };
$('ajustes').addEventListener('focusin', (e) => { if (e.target.select) e.target.select(); });
$('ajustes').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('ajustes').addEventListener('change', (e) => {
  const n = e.target, { k, p } = n.dataset, [nome, u, a, b] = AJUSTES[k], t = n.value.replace(/−/g, '-').replace(/\s/g, ''), v = parseFloat(k === 'kg' ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')); n.blur();
  if (Number.isFinite(v)) { const x = Math.min(b, Math.max(a, v)); if (p) (aj().itens[p] ||= {})[k] = x; else aj()[k] = x; }
  if (calcularCarga()) remontar();
  if (v < a || v > b) { $('notas').hidden = false; $('notas').insertAdjacentHTML('afterbegin', `<p>${nome}: use de ${curto(a)} a ${inteiro(b)} ${u}.</p>`); }
});
$('zerar').onclick = () => { ajustes[guarda.frio ? 'c' : 'r'] = { itens: {} }; if (calcularCarga()) remontar(); };
function mostrarModo() {
  const l = modo === 'livre'; document.body.dataset.modo = modo; $('modo-carga').setAttribute('aria-pressed', !l); $('modo-livre').setAttribute('aria-pressed', l); document.querySelector('#abas [data-aba=carga]').textContent = l ? 'Produto' : 'Carga';
}
for (const q of ['carga', 'livre']) $('modo-' + q).onclick = () => { if (modo === q) return; modo = q; try { localStorage.setItem('camara3d-modo', q); } catch { /* sem memória no navegador */ } mostrarModo(); calcularCarga(); remontar(); voar(GERAL); abrirAba(q === 'carga' ? 'carga' : 'tipos'); };
mostrarProdutos(); mostrarModo(); calcularCarga(); abrirAba('carga');

$('pecas').onclick = (e) => { const b = e.target.closest('button'); if (b) escolher(b.dataset.id); };
function moverPorta() { alvoPorta = alvoPorta ? 0 : 1; $('porta').textContent = alvoPorta ? 'Fechar porta' : 'Abrir porta'; if (semMovimento) { aberta = alvoPorta; moverFolha(aberta); r.shadowMap.needsUpdate = true; } }
$('porta').onclick = moverPorta;
$('parede').onclick = () => { corte = !corte; $('parede').textContent = corte ? 'Fechar parede' : 'Abrir parede'; mostrarParede(); };
// Tela cheia: o 3D ocupa a tela toda. O app (CamaraFria.tsx) estica a página e avisa quando o Voltar do Android fecha.
function telaCheia(v) {
  if (v === document.body.hasAttribute('data-cheia')) return;
  document.body.toggleAttribute('data-cheia', v); $('cheia').textContent = v ? 'Sair da tela cheia' : 'Tela cheia'; cotas.visible = !v && aba === 'medidas';
  reenquadrar = true;
}
let reenquadrar = false;
$('cheia').onclick = () => { const v = !document.body.hasAttribute('data-cheia'); telaCheia(v); if (parent !== window) parent.postMessage({ camaraFriaCheia: v }, location.origin); };
addEventListener('message', (e) => { if (e.source === parent && e.origin === location.origin && typeof e.data?.camaraFriaCheia === 'boolean') telaCheia(e.data.camaraFriaCheia); });
$('geral').onclick = () => { escolher(null); voar(GERAL); };

const raio = new T.Raycaster(), ponto = new T.Vector2(); let ini = null, dedos = 0;
tela.addEventListener('pointerdown', (e) => { dedos++; ini = dedos === 1 ? [e.clientX, e.clientY, performance.now()] : null; voo = null; });
const solta = () => { dedos = Math.max(0, dedos - 1); };
tela.addEventListener('pointercancel', () => { solta(); ini = null; });
tela.addEventListener('pointerup', (e) => {
  solta(); if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 9 || performance.now() - ini[2] > 600) return; ini = null;
  const b = tela.getBoundingClientRect(); ponto.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); raio.setFromCamera(ponto, cam);
  const visivel = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const a = raio.intersectObject(sala, true).find((h) => visivel(h.object) && !(transparente && chapas.includes(h.object))); if (!a) return escolher(null);
  let o = a.object; while (o && !o.userData.peca) o = o.parent; if (o) { if (aba === 'medidas' || aba === 'carga') abrirAba('pecas'); escolher(o.userData.peca); }
});
tela.addEventListener('wheel', () => { voo = null; }, { passive: true });
tela.addEventListener('keydown', (e) => {
  const d = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(d);
  const k = { ArrowLeft: () => (s.theta -= 0.12), ArrowRight: () => (s.theta += 0.12), ArrowUp: () => (s.phi -= 0.08), ArrowDown: () => (s.phi += 0.08), '+': () => (s.radius *= 0.9), '=': () => (s.radius *= 0.9), '-': () => (s.radius *= 1.1) }[e.key];
  if (!k) return; e.preventDefault(); k(); voo = null; s.phi = Math.min(1.54, Math.max(0.1, s.phi)); s.radius = Math.min(45, Math.max(0.7, s.radius)); cam.position.setFromSpherical(s).add(ctl.target);
});

// Com a câmara em corte, a parede que ficaria na frente da vista some sozinha
function esconder() {
  const p = cam.position, v = { fundo: !corte || p.z > -1.6, esquerda: !corte || p.x > xe - 0.1, direita: !corte || vista.fora || p.x < 2.1 || p.z - zf + 1.5 > 0.85 * (p.x - 2.1) };
  let mudou = false; for (const k in v) if (paredes[k].visible !== v[k]) { paredes[k].visible = v[k]; mudou = true; } if (mudou) r.shadowMap.needsUpdate = true;
}
let larg = 0, alt = 0, mexeu = false;
ctl.addEventListener('start', () => { mexeu = true; });
function ajustar() {
  const w = $('cena').clientWidth, h = $('cena').clientHeight; if (!w || !h || (w === larg && h === alt)) return;
  const antes = larg; larg = w; alt = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (reenquadrar && antes) { reenquadrar = false; voar(atual ? PECAS[atual] : GERAL); } else if (!antes || (!mexeu && vista === GERAL)) { voar(GERAL); if (voo) { ctl.target.copy(voo.f); cam.position.copy(voo.p); voo = null; } }
}
const obs = new ResizeObserver(ajustar); obs.observe($('cena')); ajustar();
escolher(null); r.shadowMap.needsUpdate = true;
const rel = new T.Clock();
r.setAnimationLoop(() => {
  const dt = Math.min(rel.getDelta(), 0.05);
  if (!semMovimento) helices.forEach((h, i) => { h.rotation.z -= dt * (14 + (i % 3)); });
  if (aberta !== alvoPorta) { aberta = alvoPorta > aberta ? Math.min(1, aberta + dt / 1.1) : Math.max(alvoPorta, aberta - dt / 1.1); moverFolha(suave(aberta)); r.shadowMap.needsUpdate = true; }
  if (voo) { voo.t = Math.min(1, voo.t + dt / 0.9); const s = 1 - (1 - voo.t) ** 3; ctl.target.lerpVectors(voo.f0, voo.f, s); cam.position.lerpVectors(voo.p0, voo.p, s); if (voo.t === 1) voo = null; }
  ctl.update(); esconder();
  if (atual) { brilho = Math.max(0, brilho - dt / 1.6); const q = (atual === 'expansao' ? 0.12 : 0.4) * brilho; PECAS[atual].mats.forEach((k) => { if (k.userData.e.getHex()) return; k.emissive.set(0x1f8dff); k.emissiveIntensity = q; }); }
  acertarEtiquetas(); r.render(cena, cam);
  if (!window.pronta) { window.pronta = true; $('aviso').remove(); }
});
if (import.meta.env.DEV) window.teste = { montar, escolher, cam, ctl, info: () => r.info.render };
