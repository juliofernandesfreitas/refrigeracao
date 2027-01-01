/** Simulador 3D da adega: dez modelos, medidas, carga térmica e equipamento. Mesma tela e mesmas peças da câmara fria. Ver docs/adega-3d.md. */
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import { CIDADES } from '../core/adega/clima';
import { MICROCLIMA_ADEGA } from '../core/adega/microclima';
import { VIDROS } from '../core/cargaTermica/transmissao';
import { SERIE_HP } from '../camara-fria/equipamentos';
import { ajustarMoldura, criarNavegacao } from '../camara-fria/navegar.js';
import { desenharValvula } from '../camara-fria/valvula.js';
import { CX, CZ, M, TX, TZ, UX, chapas, cil, cx, fazerCompressor, fazerCondensadora, fazerTanque, helices, hpTexto, m, por, red, ruido, textura, tubo } from '../camara-fria/pecas.js';
import { calcular, lerAjuste } from './carga';
import { DESENHOS } from './desenhos.js';
import { CAVES, CAVE_ALTURA, cabeCave } from './evaporadora';
import { LISTA_MODELOS, MODELOS_3D } from './modelos';
import { fazerCave, mat, reiniciar } from './moveis.js';

const $ = (i) => document.getElementById(i);
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const guardado = (k) => { try { return JSON.parse(localStorage.getItem('adega3d-' + k)); } catch { return null; } }, guardar = (k, v) => { try { localStorage.setItem('adega3d-' + k, JSON.stringify(v)); } catch { /* sem memória no navegador */ } };
const br = (v, n = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: n });

// foco: para onde a câmera olha; de: direção de onde ela olha; d: distância
const PECAS = {
  paredes: { nome: 'Paredes e isolamento', texto: '', de: [0.3, 0.25, 1], d: 4.6 },
  vidro: { nome: 'Vidro', texto: '', de: [-0.35, 0.15, 1], d: 3.6 },
  porta: { nome: 'Porta', texto: 'Tem que vedar em volta. Frestas deixam entrar ar quente e úmido, que vira água no vidro e gelo na serpentina.', de: [-0.3, 0.15, 1], d: 3.2 },
  garrafas: { nome: 'Garrafas', texto: '', de: [0.25, 0.15, 1], d: 3.2 },
  evaporador: { nome: 'Evaporadora', texto: '', de: [0.35, -0.5, 1], d: 1.7 },
  expansao: { nome: 'Válvula de expansão', texto: '', de: [0.5, 0.3, 1], d: 0.78 },
  condensadora: { nome: 'Unidade condensadora', texto: 'Fica fora da adega, na sacada técnica ou na área de serviço. Joga no ambiente o calor retirado lá de dentro, mais o calor do motor. Precisa de ar livre em volta e serpentina limpa.', de: [0.75, 0.5, 1], d: 2.9 },
  compressor: { nome: 'Compressor', texto: '', de: [0.6, 0.35, 1], d: 1.5 },
  tanque: { nome: 'Tanque de líquido', texto: 'Guarda o líquido que sai do condensador. Na saída ficam o filtro secador, que retém umidade e sujeira, e o visor de líquido.', de: [0.8, 0.35, 1], d: 1.5 },
  tubulacao: { nome: 'Tubulação', texto: 'O tubo de cobre fino leva líquido à evaporadora. O grosso, com isolamento preto, traz o vapor frio de volta ao motor. Em casa pronta, costuma passar por cima do forro.', de: [0.9, 0.4, 1], d: 2.8, fora: true },
  dreno: { nome: 'Dreno', texto: 'Leva para fora a água que pinga da serpentina no degelo natural. O sifão impede que o ar quente entre pelo cano.', de: [1, 0.22, -0.4], d: 2.6, fora: true },
  quadro: { nome: 'Controlador', texto: 'Liga e desliga a refrigeração e mostra a temperatura da adega.', de: [-0.2, 0.1, 1], d: 1.2 },
};
const GERAL = { foco: [0.5, 1, 0], de: [0.52, 0.48, 1], d: 8.4 };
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
const luzes = [0, 1].map(() => { const l = new T.PointLight(0xffe3ba, 3, 6, 1.5); cena.add(l); return l; });

const sala = new T.Group(); cena.add(sala);
const grupos = {}; let movel = null;
const parte = (id, pai) => { const g = new T.Group(); g.userData.peca = id; pai.add(g); (grupos[id] ||= []).push(g); return g; };
// Chão de fora
const chao = new T.Mesh(new T.CircleGeometry(7.5, 64), M(0xffffff, 0, 0.85, { map: textura(512, 512, ruido('#b5c0c6', '#5d6a72', 5000), 5, 5), transparent: true,
  alphaMap: textura(512, 512, (g) => { const d = g.createRadialGradient(256, 256, 90, 256, 256, 256); d.addColorStop(0, '#fff'); d.addColorStop(0.5, '#aaa'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, 0, 512, 512); }, 1, 1, false) }));
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao, sol.target);

// ── O que dá para trocar ──
const TXT_TETO = 'Evaporadora preta de teto Serraff Force Dual, linha Cave, com dupla saída de ar. Os ventiladores ficam embaixo e o ar passa pela serpentina azul dos dois lados, sem vento direto nas garrafas.';
const TIPOS = {
  modelo: Object.fromEntries(LISTA_MODELOS.map((k, i) => [k, { nome: `${i + 1}. ${MODELOS_3D[k].nome}`, texto: MODELOS_3D[k].texto }])),
  vidro: Object.fromEntries(VIDROS.map((v) => [v.id, { nome: v.nome, u: v.u }])),
  evaporador: Object.fromEntries(CAVES.map((e) => [e.ventiladores, { nome: `${e.modelo}, ${e.ventiladores} ventilador${e.ventiladores > 1 ? 'es' : ''}`, texto: `${TXT_TETO} Esta mede ${br(e.comp * 100, 1).replace(/,0$/, '')} × 45 cm, com 22,5 cm de altura, e move ${e.vazao.toLocaleString('pt-BR')} m³/h de ar.` }])),
  condensadora: { hermetica: { nome: 'Aberta, hermético' }, semi: { nome: 'Aberta, semi-hermético' }, carenada: { nome: 'Carenada, scroll' } },
  hp: Object.fromEntries(SERIE_HP.map((v) => [String(v), { nome: hpTexto(v) }])),
  distribuidor: { sem: { nome: 'Sem distribuidor' }, com: { nome: 'Com distribuidor' } },
};
const TXT_COMP = {
  hermetica: 'Hermético: motor e pistões fechados numa carcaça soldada. Puxa o vapor frio que volta da evaporadora e comprime, para ele poder soltar o calor no condensador.',
  semi: 'Semi-hermético: o cabeçote e as tampas são parafusados, então dá para trocar válvulas e peças. Puxa o vapor frio da evaporadora e comprime com pistões.',
  carenada: 'Scroll: duas espirais, uma parada e outra em órbita, espremem o vapor do lado de fora para o centro. Tem menos peças móveis e vibra menos que o de pistão.',
};
const TXT_COND = { hermetica: 'O conjunto é aberto: tudo à vista e fácil de alcançar, mas pede lugar coberto.', semi: 'O conjunto é aberto, com motor de tampas parafusadas.', carenada: 'Gabinete fechado, que protege da chuva e abafa o barulho. Toque em Compressor ou Tanque de líquido para ver através da chapa.' };
const monta = { modelo: 'classica', vidro: 'lowe_argonio', evaporador: '1', condensadora: 'hermetica', hp: '0.5', distribuidor: 'sem' };
{ const s = guardado('montagem') || {}; for (const k in monta) if (Object.hasOwn(TIPOS[k], s[k])) monta[k] = s[k]; }
const tipo = () => MODELOS_3D[monta.modelo];

// ── Medidas ──
const med = { ...tipo().med };
const ajustarMedida = (k, v) => { const [a, b] = tipo().limites[k]; return Math.round(Math.min(b, Math.max(a, v)) * 20) / 20; };
{ const s = guardado('medidas') || {}; for (const k in med) if (Number.isFinite(s[k])) med[k] = ajustarMedida(k, s[k]); }

// ── Montagem ──
const TODAS = Object.keys(PECAS); let atual = null, usa = monta, K = 1, lado = 0, tam = 1, casa = null, deco = null, par = {}, aberta = 0, corte = true, moverFolha = () => {}, desenho = null, origem = [0, 0], total = 0;
const lugarK = ([x, y, z]) => (x > 2.3 ? [2.33 + (x - 2.33) * K, y * K, z * K] : [x, y, z]);
const noK = (g) => { g.scale.setScalar(K); g.position.x = 2.33 * (1 - K); return g; };
/** Mostra ou esconde a frente e o teto. Com uma peça de dentro escolhida, some o que fica na frente dela. */
function mostrarParede() {
  const alto = atual === 'evaporador' || atual === 'expansao', dentro = alto || atual === 'garrafas', some = alto && !!desenho.grade;
  par.frente.visible = par.teto.visible = !corte && !dentro; par.cima.visible = !alto; deco.visible = !some; grupos.porta[0].visible = grupos.vidro[0].visible = !alto; r.shadowMap.needsUpdate = true;
}
function montar() {
  if (movel) { movel.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); if (o.isInstancedMesh) o.dispose(); } }); sala.remove(movel); }
  helices.length = 0; chapas.length = 0; reiniciar(); movel = new T.Group(); sala.add(movel); TODAS.forEach((k) => { grupos[k] = []; });
  usa = modo === 'carga' && auto ? { ...monta, ...auto } : { ...monta };
  const mo = tipo(), X = med.c / 2, Z = med.l / 2, H = med.a, cave = CAVES[usa.evaporador - 1], w = cave.comp;
  K = T.MathUtils.clamp((+usa.hp / 2) ** (1 / 3), 0.72, 1.7); lado = ((usa.qtdMotor || 1) - 1) * 1.35 * K;
  // A face de dentro da última parede fica em x = 2 e o fundo em z = -1,5, para a máquina cair no mesmo lugar da câmara fria.
  const ox = 2 - X - mo.extra, oz = Z - 1.5; origem = [ox, oz]; tam = Math.hypot(med.c + mo.extra + 1.9 + (K - 1) * 1.1 + lado, med.l + 1.2, H) / 6.75;
  const g = (id) => parte(id, movel); casa = new T.Group(); casa.position.set(ox, 0, oz); movel.add(casa);
  par = {}; for (const k of ['fundo', 'esquerda', 'direita', 'piso', 'cima', 'frente', 'teto']) par[k] = parte('paredes', casa);

  // Evaporadora: no meio, ou mais para a esquerda quando a válvula precisa do espaço
  const folga = X - w / 2 >= 0.85 ? 0.85 : 0.5, solenoide = X - w / 2 >= 0.85, baixo = monta.modelo === 'escada', ev = { w, x: Math.max(w / 2 - X + 0.03, Math.min(baixo ? 9 : 0, X - folga - w / 2)), z: baixo ? Math.max(-Z + 0.3, -0.25) : 0 };
  const inclina = (x) => 0.3 + ((x + X) / (2 * X)) * (H - 0.3); ev.y = baixo ? inclina(ev.x - w / 2) - 0.04 : H - 0.003;
  const c = { med, X, Z, H, ev, par, deco: new T.Group(), vinho: parte('garrafas', casa), vid: parte('vidro', casa), porta: parte('porta', casa) }; casa.add(c.deco); deco = c.deco;
  if (monta.modelo === 'porao') { const y0 = Math.min(1.2, Math.max(0.7, H - X)), arco = (x) => y0 + (H - y0) * Math.sqrt(Math.max(0, 1 - (x / X) ** 2)); ev.y = Math.min(arco(Math.abs(ev.x) + w / 2), arco(Math.min(X, ev.x + w / 2 + 0.45)) + 0.02) - 0.03; ev.z = Math.max(-Z + 0.55, -0.35); }
  desenho = DESENHOS[monta.modelo](c); moverFolha = desenho.folha; total = 0; casa.traverse((o) => { total += o.userData.garrafas || 0; });
  const noMundo = ([x, y, z]) => [x + ox, y, z + oz], ge = parte('evaporador', casa); fazerCave(ge, ev.x, ev.y, ev.z, cave.ventiladores, helices);
  const xr = ev.x + w / 2 + ox, zE = ev.z + oz, yL = ev.y - 0.145, yS = ev.y - 0.275, zS = zE - 0.05;

  // Máquina, do lado de fora: as mesmas peças da câmara fria
  fazerCondensadora(noK(g('condensadora')), usa.condensadora, +usa.hp); const co = fazerCompressor(noK(g('compressor')), usa.condensadora); fazerTanque(noK(g('tanque')));
  for (let i = 1; i < (usa.qtdMotor || 1); i++) { const a = noK(g('condensadora')), b = noK(g('compressor')); a.position.x += i * 1.35 * K; b.position.x += i * 1.35 * K; fazerCondensadora(a, usa.condensadora, +usa.hp); fazerCompressor(b, usa.condensadora); }
  { // sacada técnica com guarda-corpo
    const s = new T.Group(), a = 2.14, b = 2.33 + 1.35 * K + lado, z0 = -0.85 * K, z1 = 0.85 * K, v = []; movel.add(s); por(s, cx(b - a, 0.06, z1 - z0), mat.cor(0xe9dfd0, 0.8), (a + b) / 2, -0.03, (z0 + z1) / 2); por(s, red(b - a, 0.04, 0.04), m.aco, (a + b) / 2, 1.0, z0); por(s, red(0.04, 0.04, z1 - z0), m.aco, b, 1.0, 0);
    for (let x = a + 0.06; x < b; x += 0.13) v.push([x, z0]); for (let z = z0; z <= z1; z += 0.13) v.push([b, z]); const o = new T.InstancedMesh(cil(0.008, 1.0, 0.008, 8), m.aco, v.length), q = new T.Object3D(); v.forEach(([x, z], i) => { q.position.set(x, 0.5, z); q.updateMatrix(); o.setMatrixAt(i, q.matrix); }); o.castShadow = true; s.add(o);
  }
  const t = g('tubulacao'), cob = 0.0095, yD = usa.condensadora === 'carenada' ? 0.94 : 0.98, xs = solenoide ? xr + 0.62 : xr + 0.28;
  tubo(t, [[CX, co.topo, co.zt], [CX, yD, co.zt], [CX, yD, -0.44], [UX + 0.34, yD, -0.44], [UX + 0.34, 0.88, -0.44]].map(lugarK), cob, m.cobre, 0.05); tubo(t, [[UX + 0.34, 0.24, -0.38], [UX + 0.34, 0.24, TZ], [TX + 0.08, 0.3, TZ]].map(lugarK), cob, m.cobre, 0.05);
  tubo(t, [...[[TX, 0.69, TZ], [TX, 0.74, TZ], [UX - 0.44, 0.74, TZ]].map(lugarK), [2.19, 0.74 * K, TZ * K], [2.19, 0.74 * K, zE], [2.19, yL, zE], [xs, yL, zE]], cob, m.cobre, 0.05);
  tubo(t, solenoide ? [[xs, yL, zE], [xr + 0.34, yL, zE], [xr + 0.34, yL - 0.15, zE], [xr + 0.27, yL - 0.15, zE], [xr + 0.27, yL - 0.06, zE]] : [[xs, yL, zE], [xr + 0.33, yL, zE], [xr + 0.33, yL - 0.13, zE], [xr + 0.27, yL - 0.13, zE], [xr + 0.27, yL - 0.06, zE]], cob, m.cobre, 0.03);
  const iso = solenoide ? xr + 0.57 : xr + 0.36; tubo(t, [[xr - 0.02, ev.y - 0.18, zS], [xr + 0.05, ev.y - 0.18, zS], [xr + 0.05, yS, zS], [iso + 0.05, yS, zS]], 0.018, m.cobre, 0.04); por(t, cil(0.027, 0.01), m.borracha, iso, yS, zS, 0, 0, Math.PI / 2);
  tubo(t, [[iso, yS, zS], [2.27, yS, zS], [2.27, co.ys * K, zS], [2.27, co.ys * K, CZ * K], lugarK([co.xs - 0.03, co.ys, CZ])], 0.026, m.borracha, 0.08); por(t, cil(0.013, 0.07), m.cobre, ...lugarK([co.xs - 0.015, co.ys, CZ]), 0, 0, Math.PI / 2);
  for (const Y of [1.15, 1.6]) if (Y < yS - 0.1) por(t, red(0.02, 0.03, 0.16), m.galv, 2.13, Y, zS + 0.02);
  const e = g('expansao'); e.position.x = xr - 0.09; const calc = modo === 'carga' && auto, grande = calc ? conta.r.valvula.grande : false, dist = usa.distribuidor === 'com', ext = dist || grande;
  desenharValvula(e, { y: yL, z: zE, yS, zS, rS: 0.018, ext, dist, circuitos: { coletor: false, entradas: [-0.03, 0.04].flatMap((d) => [-0.12, 0.02, 0.1].map((s) => [yL + d + 0.02, zE + s])) }, grande, linhas: [['R-404A', 392, 56], [calc ? 'ORIFÍCIO ' + conta.r.valvula.orificio : '−40 / +10 °C', 446, 38]], xP: 0.09, solenoide }, { por, tubo, m });
  tubo(g('dreno'), [[xr - 0.07, ev.y - CAVE_ALTURA - 0.05, zE - 0.08], [xr - 0.07, ev.y - CAVE_ALTURA - 0.1, zE - 0.08], [xr - 0.07, ev.y - CAVE_ALTURA - 0.12, zE - 0.17], [2.18, ev.y - CAVE_ALTURA - 0.18, zE - 0.17], [2.18, 0.42, zE - 0.17], [2.18, 0.24, zE - 0.17], [2.18, 0.24, zE - 0.29], [2.18, 0.4, zE - 0.29], [2.18, 0.4, zE - 0.41], [2.18, 0.03, zE - 0.41]], 0.014, m.pvc, 0.05);
  { const q = parte('quadro', casa), [x, y, z] = desenho.quadro, fundo = desenho.quadroNaFrente ? 0.02 : 0; por(q, red(0.085, 0.15, 0.03 + fundo, 0.006), m.preto, x, y, z + 0.016); por(q, red(0.06, 0.034, 0.004, 0.001), m.visor, x, y + 0.035, z + 0.034 + fundo / 2); for (const [i, k] of [m.luzVerde, m.luzAmbar].entries()) por(q, cil(0.005, 0.004, 0.005, 12), k, x + (i ? 0.018 : -0.018), y, z + 0.034 + fundo / 2, Math.PI / 2); por(q, red(0.05, 0.014, 0.004, 0.001), m.cinza, x, y - 0.035, z + 0.034 + fundo / 2); }

  TODAS.forEach(proprios); moverFolha(suave(aberta)); mostrarParede(); $('parede').hidden = !!desenho.semTampa;
  const areaV = MODELOS_3D[monta.modelo].superficies(med), todoVidro = Object.values(areaV).some((s) => s.vidroTodo); document.querySelector('[data-id=vidro]').hidden = !grupos.vidro[0].children.length;
  const foco = (id, f, d) => Object.assign(PECAS[id], { foco: f }, d ? { d } : {});
  foco('paredes', noMundo([0, H * 0.5, 0]), Math.max(3.2, 1.35 * Math.max(med.c, H))); foco('vidro', noMundo([0, H * 0.5, Z]), Math.max(3, 1.1 * Math.max(med.c, H))); foco('porta', noMundo(desenho.porta)); foco('garrafas', noMundo([0, H * 0.45, -Z]), Math.max(2.4, 1.0 * Math.max(med.c, H)));
  foco('evaporador', noMundo([ev.x, ev.y - 0.13, ev.z]), 1.1 + 0.65 * w); foco('expansao', [xr + 0.2, yL - 0.05, zE]); foco('condensadora', lugarK([UX, 0.5, 0]), 2.9 * K); foco('compressor', lugarK([CX, 0.5, CZ]), 1.5 * K); foco('tanque', lugarK([UX + 0.22, 0.5, 0.3]), 1.5 * K); foco('tubulacao', [2.2, H - 0.9, zE]); foco('dreno', [2.18, 0.9, zE]); foco('quadro', noMundo(desenho.quadro));
  PECAS.paredes.texto = mo.texto + ' Atrás do acabamento vai o isolamento' + (monta.modelo === 'moderna' || monta.modelo === 'canto' ? ', menos onde é vidro' : '') + '. Sem barreira de vapor bem feita, a parede mofa por dentro.';
  PECAS.vidro.texto = `${TIPOS.vidro[monta.vidro].nome}. Passa ${curto(TIPOS.vidro[monta.vidro].u)} W por m² a cada grau de diferença: quanto menor, melhor. ${todoVidro ? 'É por ele que entra boa parte do calor.' : ''} Troque em Tipos.`;
  PECAS.garrafas.texto = `São ${total.toLocaleString('pt-BR')} garrafas no desenho. Muda com as medidas. Deitadas, a rolha fica molhada e não resseca.`;
  PECAS.evaporador.texto = TIPOS.evaporador[usa.evaporador].texto + (desenho.grade ? ' Aqui ela fica atrás da grade, que precisa deixar o ar passar.' : '');
  PECAS.compressor.texto = TXT_COMP[usa.condensadora]; PECAS.condensadora.extra = TXT_COND[usa.condensadora];
  PECAS.expansao.texto = (calc ? `Orifício ${conta.r.valvula.orificio}, ` : 'Com ') + (ext ? 'equalização externa: o tubo fino leva a pressão da sucção, depois do bulbo, até a válvula.' : 'equalização interna.') + (dist ? ' O distribuidor divide o líquido por igual entre os circuitos.' : '') + ' A válvula derruba a pressão do líquido e controla quanto entra na evaporadora.' + (solenoide ? ' Antes dela, no mesmo tubo, está a solenoide, que abre e fecha a passagem.' : '');
  const fundoX = -X + ox, zm = oz + 0.25; Object.assign(GERAL, { foco: [(fundoX + 3.1 + (K - 1) * 1.1 + lado) / 2, H * 0.42, zm], d: 8.2 * tam }); chao.scale.setScalar(tam); chao.position.set(GERAL.foco[0], -0.065, zm);
  luzes.forEach((l, i) => { l.position.set(ox + (i ? 0.5 : -0.5) * X, baixo ? H * 0.45 : H * 0.72, oz + Z * 0.5); l.distance = 3 + med.c; l.intensity = 1.6 + 0.35 * med.c; });
  sol.target.position.set(GERAL.foco[0], 0, zm); sol.position.set(3.5, 7, 5.5).multiplyScalar(tam).add(sol.target.position); const k = sol.shadow.camera; k.left = k.bottom = -5 * tam; k.right = k.top = 5 * tam; k.far = 18 * tam; k.updateProjectionMatrix();
  fazerCotas(ox - X, ox + X, oz, Z, H); fazerEtiquetas(ev, ox, oz); r.shadowMap.needsUpdate = true;
}
const etiquetas = new T.Group(); cena.add(etiquetas);
function acertarEtiquetas() { const alt = $('tela').clientHeight || 1, px = Math.min(150, $('tela').clientWidth * 0.27), e = (px / alt) * 2 * Math.tan((cam.fov * Math.PI) / 360); for (const s of etiquetas.children) s.scale.set(e, e * 96 / 420, 1); }
const cotas = new T.Group(); cotas.visible = false; cena.add(cotas);
const matCota = new T.MeshBasicMaterial({ color: 0xff5a00 });
function fazerEtiquetas(ev, ox, oz) {
  while (etiquetas.children.length) { const o = etiquetas.children[0]; o.material.map.dispose(); o.material.dispose(); etiquetas.remove(o); }
  if (modo !== 'carga' || !auto) return;
  const por1 = (txt, x, y, z, cx = 0.5) => { const t = textura(420, 96, (q) => { q.fillStyle = '#0b57b8'; q.beginPath(); q.roundRect(4, 4, 412, 88, 26); q.fill(); q.lineWidth = 5; q.strokeStyle = '#fff'; q.stroke(); q.fillStyle = '#fff'; q.font = '600 50px Barlow Semi Condensed, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 210, 51, 390); }), s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.material.sizeAttenuation = false; s.center.set(cx, 0); s.position.set(x, y, z); s.renderOrder = 8; etiquetas.add(s); };
  por1(CAVES[usa.evaporador - 1].modelo, ev.x + ox, med.a + 0.12, oz); por1((usa.qtdMotor > 1 ? usa.qtdMotor + ' × ' : '') + hpTexto(+usa.hp), 2.33 + 0.55 * K, 1.05 * K + 0.06, 0, 0.2);
}
function fazerCotas(x0, x1, oz, Z, H) {
  while (cotas.children.length) { const o = cotas.children[0]; if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else o.geometry.dispose(); cotas.remove(o); }
  const e = 0.018 * tam, y = 0.03, zc = oz + Z + 0.35, xc = x0 - 0.05;
  const cota = (a, b, v, ix, iy, iz, r0) => {
    const d = new T.Vector3().subVectors(b, a), c = a.clone().lerp(b, 0.5), g = (q, w, h, p) => { const o = new T.Mesh(cx(q, w, h), matCota); o.position.copy(p); cotas.add(o); };
    g(Math.abs(d.x) + e, Math.abs(d.y) + e, Math.abs(d.z) + e, c); for (const p of [a, b]) g(...r0, p);
    const t = textura(256, 96, (q) => { q.fillStyle = '#ff6a00'; q.beginPath(); q.roundRect(4, 4, 248, 88, 26); q.fill(); q.fillStyle = '#1c0b00'; q.font = '600 54px Barlow Semi Condensed, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(br(v) + ' m', 128, 51); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.set(1.15 * tam, 0.43 * tam, 1); s.position.copy(c).add(new T.Vector3(ix, iy, iz)); s.renderOrder = 9; cotas.add(s);
  };
  const V = (...p) => new T.Vector3(...p), q = 0.22;
  cota(V(x0, y, zc), V(x1, y, zc), med.c, 0, 0, 0, [e, e, q]); cota(V(xc, H + 0.14, oz - Z), V(xc, H + 0.14, oz + Z), med.l, 0, 0.1 * tam, 0, [e, q, e]); cota(V(x0 - 0.15, 0, zc), V(x0 - 0.15, H, zc), med.a, 0.3 * tam, 0, 0, [q, e, e]);
}
function proprios(id) {
  const feitos = new Map();
  grupos[id].forEach((g) => g.traverse((o) => { if (!o.isMesh) return; if (!feitos.has(o.material)) { const c = o.material.clone(); c.userData.e = c.emissive.clone(); c.userData.i = c.emissiveIntensity; feitos.set(o.material, c); } o.material = feitos.get(o.material); }));
  PECAS[id].mats = [...feitos.values()];
}
/** Gabinete transparente quando a peça escolhida está dentro dele. */
function verDentro(sim) { const so = new Set(grupos.condensadora.flatMap((g) => { const l = []; g.traverse((o) => { if (o.isMesh && !chapas.includes(o)) l.push(o.material); }); return l; })); chapas.forEach((o) => { if (so.has(o.material)) o.material = o.material.clone(); o.material.transparent = sim; o.material.opacity = sim ? 0.13 : 1; o.material.depthWrite = !sim; o.material.needsUpdate = true; o.castShadow = !sim; }); r.shadowMap.needsUpdate = true; }
const suave = (a) => a * a * (3 - 2 * a);

// ── Interação ──
let alvoPorta = 0, voo = null, nav = null, vista = GERAL, brilho = 0, transparente = false;
const escala = () => { const a = tela.clientWidth / tela.clientHeight; return Math.max(1, 1.28 / a); };
function voar(v) {
  nav?.sair(); vista = v; const f = new T.Vector3(...v.foco), p = new T.Vector3(...v.de).normalize().multiplyScalar(v.d * (v === GERAL ? escala() : Math.sqrt(escala()))).add(f);
  p.y = Math.max(p.y, 0.15);
  if (semMovimento) { ctl.target.copy(f); cam.position.copy(p); voo = null; return; }
  voo = { f0: ctl.target.clone(), p0: cam.position.clone(), f, p, t: 0 };
}
function escolher(id, mover = true) {
  if (atual) PECAS[atual].mats.forEach((k) => { k.emissive.copy(k.userData.e); k.emissiveIntensity = k.userData.i; });
  const dentro = id === 'compressor' || id === 'tanque' || id === 'tubulacao'; if (chapas.length && dentro !== transparente) { transparente = dentro; verDentro(dentro); }
  atual = id; brilho = 1; const p = PECAS[id]; document.body.toggleAttribute('data-peca', !!p);
  $('nome').textContent = p ? p.nome + (id === 'evaporador' ? ': ' + CAVES[usa.evaporador - 1].modelo : id === 'condensadora' ? ': ' + TIPOS.condensadora[usa.condensadora].nome.toLowerCase() + ', ' + hpTexto(+usa.hp) : '') : INICIO[0]; $('texto').textContent = p ? [p.texto, p.extra].filter(Boolean).join(' ') : INICIO[1]; $('ficha').scrollTop = 0;
  document.querySelectorAll('#pecas button').forEach((b) => { const s = b.dataset.id === id; b.setAttribute('aria-pressed', s); if (s) { const c = $('pecas'); c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: semMovimento ? 'auto' : 'smooth' }); } });
  mostrarParede(); if (p && mover) voar(p);
}
$('pecas').innerHTML = Object.entries(PECAS).map(([id, p]) => `<button data-id="${id}" aria-pressed="false">${p.nome}</button>`).join('');
const inteiro = (v) => Math.round(v).toLocaleString('pt-BR'), dez = (v) => inteiro(Math.round(v / 10) * 10), kw = (w) => br(w / 1000, w < 1000 ? 2 : 1), curto = (v) => br(v, 1).replace(/,0$/, '').replace('-', '−'), grau = (v) => curto(v) + ' °C', kcal = (w) => dez(w * 3.6 / 4.1868);
const remontar = () => { escolher(null); transparente = false; montar(); };
const CAMPO = { modelo: null, vidro: 'vidro', evaporador: 'evaporador', condensadora: 'condensadora', hp: 'condensadora', distribuidor: 'expansao' };
/** No modo livre, só as evaporadoras que cabem no comprimento (com a válvula do lado). */
function caber() { const maior = CAVES.filter((e) => cabeCave(e, med.c)).pop() || CAVES[0]; for (const o of $('tipo-evaporador').options) o.disabled = +o.value > maior.ventiladores; if (+monta.evaporador > maior.ventiladores) { monta.evaporador = String(maior.ventiladores); $('tipo-evaporador').value = monta.evaporador; } }
function trocar(slot, valor) {
  monta[slot] = valor; $('tipo-' + slot).value = valor; guardar('montagem', monta); if (slot === 'modelo') { Object.assign(med, tipo().med); limites(); mostrarMedidas(); guardar('medidas', med); aberta = alvoPorta; }
  caber(); calcularCarga(); remontar(); const p = CAMPO[slot];
  if (!p || (p === 'vidro' && document.querySelector('[data-id=vidro]').hidden)) { voar(GERAL); $('nome').textContent = tipo().nome; $('texto').textContent = tipo().texto; } else escolher(p);
}
for (const k in monta) { const s = $('tipo-' + k); s.innerHTML = Object.entries(TIPOS[k]).map(([v, t]) => `<option value="${v}">${t.nome}</option>`).join(''); s.value = monta[k]; s.onchange = () => trocar(k, s.value); }

// ── Carga térmica: a conta é a de adega do aplicativo (carga.ts) ──
const AJUSTES = { ti: ['Temperatura da adega', '°C', 4, 20], sala: ['Temperatura da sala ao lado', '°C', 18, 40], garrafas: ['Garrafas que entram por dia', 'un', 0, 500], horas: ['Motor ligado por dia', 'h', 16, 24] };
let uso = 'guarda', cidade = Math.max(0, CIDADES.findIndex((c) => c.nome === 'São Paulo')), ajustes = {}, modo = 'carga', auto = null, conta = null;
{ const g = guardado('carga') || {}; if (Object.hasOwn(MICROCLIMA_ADEGA, g.uso)) uso = g.uso; const i = CIDADES.findIndex((c) => c.nome === g.cidade); if (i >= 0) cidade = i; for (const k in AJUSTES) if (Number.isFinite(g.ajustes?.[k])) ajustes[k] = g.ajustes[k]; if (guardado('modo') === 'livre') modo = 'livre'; }
const valores = () => ({ ti: ajustes.ti ?? MICROCLIMA_ADEGA[uso].tPadrao, sala: ajustes.sala ?? 25, garrafas: ajustes.garrafas ?? 0, horas: ajustes.horas ?? 20 });
/** Faz a conta e escolhe o equipamento. Devolve true quando o equipamento mudou. */
function fazerConta() {
  const v = valores(), r = calcular({ modelo: monta.modelo, med, uso, vidro: monta.vidro, cidade, ...v }), antes = JSON.stringify([auto, conta?.r.valvula?.orificio]); conta = { v, r }; if (!r.ok) return false;
  auto = { evaporador: String(r.cave.e.ventiladores), condensadora: r.motor.semi ? 'semi' : 'hermetica', hp: String(r.motor.hp), qtdMotor: r.motor.qtd }; return JSON.stringify([auto, r.valvula.orificio]) !== antes;
}
fazerConta(); montar();

// Abas
let aba = 'pecas';
function abrirAba(id) {
  aba = id; document.querySelectorAll('#abas button').forEach((b) => b.setAttribute('aria-selected', b.dataset.aba === id));
  document.body.dataset.aba = id; $('ficha').hidden = id === 'medidas' || id === 'carga'; $('corpo').scrollTop = 0; for (const k of ['pecas', 'tipos', 'medidas', 'carga']) $(k).hidden = k !== id; cotas.visible = id === 'medidas';
}
$('abas').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset.aba === aba) return; abrirAba(b.dataset.aba); if (aba === 'medidas' || aba === 'carga') { escolher(null); voar(GERAL); } };

// Medidas: o controle e o campo mudam a adega na hora
const NOMES = { c: 'Comprimento', l: 'Largura', a: 'Altura' };
$('linhas').innerHTML = Object.keys(med).map((k) => `<div><label for="reg-${k}">${NOMES[k]}</label><input type="range" id="reg-${k}" step="0.05"><input id="num-${k}" inputmode="decimal" autocomplete="off" aria-label="${NOMES[k]} em metros"><span>m</span></div>`).join('');
function mostrarMedidas(recado = '') {
  for (const k in med) { $('reg-' + k).value = med[k]; if (document.activeElement !== $('num-' + k)) $('num-' + k).value = br(med[k]); }
  $('resumo').textContent = recado || `${tipo().nome}: ${br(med.c * med.l, 1)} m² de piso e ${br(med.c * med.l * (tipo().alturaMedia?.(med) ?? med.a), 1)} m³.`;
}
const limites = () => { for (const k in med) { const [a, b] = tipo().limites[k]; $('reg-' + k).min = a; $('reg-' + k).max = b; } }; limites();
let pedido = 0;
function mudarMedida(k, v, recado) {
  med[k] = ajustarMedida(k, v); mostrarMedidas(recado); caber(); calcularCarga(); guardar('medidas', med);
  if (!pedido) pedido = requestAnimationFrame(() => {
    pedido = 0; montar(); if (nav?.aPe) return; voo = null; vista = GERAL; // mantém o ângulo de quem está olhando e só reenquadra
    const d = cam.position.clone().sub(ctl.target).normalize().multiplyScalar(GERAL.d * escala()); ctl.target.set(...GERAL.foco); cam.position.copy(ctl.target).add(d);
  });
}
for (const k in med) {
  $('reg-' + k).oninput = (e) => mudarMedida(k, +e.target.value);
  const n = $('num-' + k); n.onfocus = () => n.select(); n.onkeydown = (e) => { if (e.key === 'Enter') n.blur(); };
  n.onchange = () => {
    const v = parseFloat(n.value.replace(',', '.')), [a, b] = tipo().limites[k]; n.blur();
    if (!Number.isFinite(v)) return mostrarMedidas();
    mudarMedida(k, v, v < a || v > b ? `${NOMES[k]}: use de ${br(a)} a ${br(b)} m.` : '');
  };
}
$('padrao').onclick = () => { Object.assign(med, tipo().med); mudarMedida('c', med.c); };
mostrarMedidas();

// ── Tela de carga ──
$('uso').innerHTML = Object.entries(MICROCLIMA_ADEGA).map(([k, u]) => `<option value="${k}">${u.nome}</option>`).join(''); $('cidade').innerHTML = CIDADES.map((c, i) => `<option value="${i}">${c.nome}</option>`).join('');
$('ajustes').innerHTML = Object.entries(AJUSTES).map(([k, [n, u]]) => `<div><label for="aj-${k}">${n}</label><input id="aj-${k}" data-k="${k}" inputmode="decimal" autocomplete="off"><span>${u}</span></div>`).join('');
const PARTES = { transmissao: 'Paredes, vidro, teto e piso', infiltracao: 'Ar que entra pela porta', garrafas: 'Garrafas que entram', pessoas: 'Pessoas', iluminacao: 'Luz', ventiladores: 'Ventiladores da evaporadora' };
/** Refaz a conta e escreve o resultado. Devolve true quando o equipamento mudou. */
function calcularCarga() {
  const mudou = fazerConta(), { v, r } = conta, cid = CIDADES[cidade], mi = MICROCLIMA_ADEGA[uso]; $('uso').value = uso; $('cidade').value = cidade;
  document.querySelectorAll('#ajustes input').forEach((n) => { if (document.activeElement !== n) n.value = curto(v[n.dataset.k]); }); guardar('carga', { uso, cidade: cid.nome, ajustes });
  $('livretxt').textContent = `${mi.nome}: de ${mi.t[0]} a ${mi.t[1]} °C, com umidade de ${mi.ur[0]} a ${mi.ur[1]}%.`;
  $('erro').hidden = r.ok || modo === 'livre'; $('erro').textContent = r.ok ? '' : r.erros[0]; $('saida').hidden = !r.ok; if (!r.ok) return false;
  const { cave, motor, valvula: val } = r, hp = (motor.qtd > 1 ? motor.qtd + ' × ' : '') + hpTexto(motor.hp), dist = monta.distribuidor === 'com', ext = dist || val.grande, uso1 = Math.round((100 * r.passa) / val.cap);
  $('total').textContent = `${dez(r.qW)} W`; $('total2').textContent = `${kcal(r.qW)} kcal/h · ${dez(r.qW * 3.6 / 1.055056)} BTU/h`; $('base').textContent = `${tipo().nome}, ${br(r.V, 1)} m³ a ${grau(v.ti)}.`;
  $('evap').innerHTML = `<b>Serraff ${cave.e.modelo}</b><span>${cave.e.ventiladores} ventilador${cave.e.ventiladores > 1 ? 'es' : ''}, preta, linha Cave</span><span>Dá ${kw(cave.cap)} kW com DT de 8 K (adega menos evaporação). A carga pede ${kw(r.paraEvap)} kW.</span>`;
  $('motor').innerHTML = `<b>${hp}</b><span>${kw(r.motorMin)} a ${kw(r.motorMax)} kW · ${kcal(r.motorMin)} a ${kcal(r.motorMax)} kcal/h</span><span>Evaporando a ${grau(r.evap)} e condensando a ${grau(r.cond)}. Na tabela, ${motor.qtd > 1 ? 'cada um dá' : 'este HP dá'} ${kw(motor.cap)} kW.</span>`;
  $('unidade').innerHTML = `<b>${hp}, ${motor.semi ? 'semi-hermética' : 'hermética'}</b><span>${kw(r.motorMin)} a ${kw(r.motorMax)} kW</span><span>Com ar de ${grau(cid.tbs)}. O condensador precisa jogar fora uns ${kw(r.rejeicao)} kW.</span>`;
  $('valvula').innerHTML = `<b>Orifício ${val.orificio}, equalização ${ext ? 'externa' : 'interna'}</b><span>De ${kw(val.cap)} kW nesta condição, para os ${kw(r.passa)} kW do conjunto (trabalha a ${uso1}%).</span><span>${dist ? 'Com distribuidor de líquido, a equalização tem que ser externa.' : 'O catálogo da evaporadora não diz se ela tem distribuidor: confira na peça e mude em Tipos.'}</span>`;
  $('pelacarga').textContent = `A carga térmica escolheu: ${cave.e.modelo} e condensadora de ${hp}. Para trocar, use o modo livre.`;
  const soma = r.r.fechamento.parcelas.reduce((a, p) => a + p.kJ_dia, 0), barras = r.r.fechamento.parcelas.filter((p) => p.kJ_dia > 0).map((p) => [PARTES[p.id] || p.nome, (100 * p.kJ_dia) / soma]).sort((a, b) => b[1] - a[1]);
  $('partes').innerHTML = barras.map(([n, q]) => `<li><span>${n}</span><span>${q < 1 ? 'menos de 1' : Math.round(q)}%</span><i style="width:${Math.max(1, (100 * q) / barras[0][1])}%"></i></li>`).join('');
  const notas = r.r.avisos.filter((a) => !/^SOLO/.test(a.codigo)).map((a) => a.texto);
  if (cave.falta) notas.unshift('Nenhuma evaporadora desta linha que caiba neste comprimento atende a carga. O desenho mostra a maior que cabe: aumente o comprimento ou use mais de uma.');
  if (cave.cap > 1.6 * r.paraEvap) notas.push(`A ${cave.e.modelo} ${cave.e === CAVES[0] ? 'é a menor da linha e ' : ''}sobra para esta carga. Ela trabalha com DT menor, que tira menos umidade do ar.`);
  if (motor.cap * motor.qtd > 1.3 * r.motorMin) notas.push('O motor da tabela passa da faixa pedida. Motor grande demais liga e desliga muito e perde o controle da umidade: na compra, procure a capacidade em kW dentro da faixa.');
  if (val.falta) notas.push('A carga passa da maior válvula da tabela.'); else if (uso1 < 50) notas.push('A válvula trabalha abaixo da metade da capacidade e pode oscilar. Confira o orifício com o fabricante.');
  $('notas').innerHTML = notas.map((n) => `<p>${n}</p>`).join(''); $('notas').hidden = !notas.length;
  const s = MODELOS_3D[monta.modelo].superficies(med), alv = Object.values(s).some((x) => x.construcao === 'alvenaria');
  $('premissas').innerHTML = [
    'É a mesma conta de Carga térmica › Adega do aplicativo.', `Sala ao lado a ${grau(v.sala)} com 60% de umidade. Rua em ${cid.nome}: ${grau(cid.tbs)}, para a condensadora.`, 'Todas as paredes dão para dentro de casa, sem sol no vidro. Com sol a carga sobe muito: use a Carga térmica de adega.',
    (alv ? 'Parede de alvenaria com 75 mm de poliuretano por dentro.' : 'Paredes e teto com 75 mm de poliuretano.') + ' Piso com 50 mm de XPS' + (monta.modelo === 'porao' ? ', no solo.' : '.'), monta.modelo === 'industrial' ? 'O concreto entrou na conta como alvenaria.' : '', monta.modelo === 'porao' ? 'A grade de ferro tem vidro atrás: grade aberta não segura o frio. As paredes entraram como se dessem para a sala.' : '',
    `Vidro: ${TIPOS.vidro[monta.vidro].nome.toLowerCase()}.`, 'Uso normal da porta, 1 pessoa por meia hora e luz LED por 2 h ao dia. Folga de 10% na carga.', 'O ventilador da evaporadora escolhida entrou ligado 24 h.', `Motor ligado ${curto(v.horas)} h por dia.`,
    'Evaporadora: tabela Serraff FD 250 para R-404A, dividida por 1,55 para DT de 8 K, como manda o catálogo. Já tem o desconto da altitude.', 'HP: o menor motor de catálogo, com R-404A, que atende nesta evaporação e condensação. Nos motores de até 1¼ HP a tabela vai só até 0 °C de evaporação e 43 °C de condensação: aqui vale a ponta da tabela, a confirmar com o fabricante.', 'Válvula: o menor orifício, com R-404A, que atende o que o motor puxa, sem passar da evaporadora.',
  ].filter(Boolean).map((t) => `<li>${t}</li>`).join('');
  return mudou;
}
$('uso').onchange = (e) => { uso = e.target.value; delete ajustes.ti; if (calcularCarga()) remontar(); };
$('cidade').onchange = (e) => { cidade = +e.target.value; if (calcularCarga()) remontar(); };
$('ajustes').addEventListener('focusin', (e) => { if (e.target.select) e.target.select(); });
$('ajustes').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('ajustes').addEventListener('change', (e) => {
  const n = e.target, k = n.dataset.k, [nome, u, a, b] = AJUSTES[k], escrito = n.value.trim(), v = lerAjuste(k, escrito); n.blur();
  if (Number.isFinite(v)) ajustes[k] = Math.min(b, Math.max(a, v)); if (calcularCarga()) remontar(); else if (!Number.isFinite(v)) n.value = curto(valores()[k]);
  if (v < a || v > b) { $('notas').hidden = false; $('notas').insertAdjacentHTML('afterbegin', `<p>${nome}: use de ${a} a ${b} ${u}.</p>`); }
  if (k === 'garrafas' && escrito && !Number.isFinite(v)) { $('notas').hidden = false; $('notas').insertAdjacentHTML('afterbegin', `<p>${nome}: digite um número inteiro.</p>`); }
});
$('zerar').onclick = () => { ajustes = {}; if (calcularCarga()) remontar(); };
function mostrarModo() {
  const l = modo === 'livre'; document.body.dataset.modo = modo; $('modo-carga').setAttribute('aria-pressed', !l); $('modo-livre').setAttribute('aria-pressed', l); document.querySelector('#abas [data-aba=carga]').textContent = l ? 'Vinho' : 'Carga';
}
for (const q of ['carga', 'livre']) $('modo-' + q).onclick = () => { if (modo === q) return; modo = q; guardar('modo', q); caber(); mostrarModo(); calcularCarga(); remontar(); voar(GERAL); abrirAba(q === 'carga' ? 'carga' : 'tipos'); };
caber(); mostrarModo(); calcularCarga(); abrirAba('carga');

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
const visivel = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function mirarEm(x, y) { const b = tela.getBoundingClientRect(); ponto.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2); raio.setFromCamera(ponto, cam); }
function pecaEm(x, y) {
  mirarEm(x, y); let o = raio.intersectObject(sala, true).find((h) => visivel(h.object) && !(transparente && chapas.includes(h.object)))?.object; while (o && !o.userData.peca) o = o.parent; return o?.userData.peca;
}
/** Ponto do desenho naquele lugar da tela, atravessando vidro e cortina. `chao`: dá para pisar ali. */
function lugarEm(x, y) {
  mirarEm(x, y); const h = raio.intersectObjects([sala, chao], true).find((q) => visivel(q.object) && (q.object === chao || !(q.object.material.transparent || q.object.material.transmission > 0))); if (!h) return null;
  return { ponto: h.point, chao: h.point.y < 0.3 && !!h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.7 };
}
tela.addEventListener('pointerdown', (e) => { dedos++; ini = dedos === 1 ? [e.clientX, e.clientY, performance.now()] : null; voo = null; });
const solta = () => { dedos = Math.max(0, dedos - 1); };
tela.addEventListener('pointercancel', () => { solta(); ini = null; });
tela.addEventListener('pointerup', (e) => {
  solta(); if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 9 || performance.now() - ini[2] > 600) return; ini = null;
  nav.clique(e, () => {
    const o = pecaEm(e.clientX, e.clientY); if (!o) return escolher(null);
    if (aba === 'medidas' || aba === 'carga') abrirAba('pecas'); escolher(o);
  });
});
tela.addEventListener('wheel', () => { voo = null; }, { passive: true });
tela.addEventListener('keydown', (e) => {
  const d = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(d);
  const k = { ArrowLeft: () => (s.theta -= 0.12), ArrowRight: () => (s.theta += 0.12), ArrowUp: () => (s.phi -= 0.08), ArrowDown: () => (s.phi += 0.08), '+': () => (s.radius *= 0.9), '=': () => (s.radius *= 0.9), '-': () => (s.radius *= 1.1) }[e.key];
  if (!k) return; e.preventDefault(); k(); voo = null; s.phi = Math.min(1.54, Math.max(0.1, s.phi)); s.radius = Math.min(45, Math.max(0.7, s.radius)); cam.position.setFromSpherical(s).add(ctl.target);
});

// Com a adega aberta, a parede que ficaria na frente da vista some sozinha
function esconder() {
  const p = cam.position, z0 = origem[1] - med.l / 2, v = { fundo: !corte || p.z > z0 - 0.1, esquerda: !corte || p.x > origem[0] - med.c / 2 - 0.1, direita: (!corte && !atual) || vista.fora || p.x < 2.1 || p.z - z0 > 0.6 * (p.x - 2.1) };
  let mudou = false; for (const k in v) if (par[k].visible !== v[k]) { par[k].visible = v[k]; mudou = true; } if (mudou) r.shadowMap.needsUpdate = true;
}
let larg = 0, alt = 0, mexeu = false; const ANDANDO = {}; // vista de quem anda pelo desenho: não reenquadra sozinha
ctl.addEventListener('start', () => { mexeu = true; });
function ajustar() {
  const w = $('cena').clientWidth, h = $('cena').clientHeight; if (!w || !h || (w === larg && h === alt)) return;
  const antes = larg; larg = w; alt = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (nav?.aPe) reenquadrar = false; else if (reenquadrar && antes) { reenquadrar = false; voar(atual ? PECAS[atual] : GERAL); } else if (!antes || (!mexeu && vista === GERAL)) { voar(GERAL); if (voo) { ctl.target.copy(voo.f); cam.position.copy(voo.p); voo = null; } }
}
nav = criarNavegacao({
  cam, ctl, tela, cena: $('cena'), geral: () => GERAL, voltar: () => { escolher(null); voar(GERAL); }, pecaEm: (x, y) => PECAS[pecaEm(x, y)]?.nome, lugarEm, espaco: cena, semMovimento,
  aoMover() { voo = null; mexeu = true; }, aoAndar() { ini = null; vista = ANDANDO; },
});
ajustarMoldura();
const obs = new ResizeObserver(ajustar); obs.observe($('cena')); ajustar();
escolher(null); r.shadowMap.needsUpdate = true;
const rel = new T.Clock();
r.setAnimationLoop(() => {
  const dt = Math.min(rel.getDelta(), 0.05);
  if (!semMovimento) helices.forEach((h, i) => { h.rotation.z -= dt * (14 + (i % 3)); });
  if (aberta !== alvoPorta) { aberta = alvoPorta > aberta ? Math.min(1, aberta + dt / 1.1) : Math.max(alvoPorta, aberta - dt / 1.1); moverFolha(suave(aberta)); r.shadowMap.needsUpdate = true; }
  if (voo) { voo.t = Math.min(1, voo.t + dt / 0.9); const s = 1 - (1 - voo.t) ** 3; ctl.target.lerpVectors(voo.f0, voo.f, s); cam.position.lerpVectors(voo.p0, voo.p, s); if (voo.t === 1) voo = null; }
  nav.passo(dt); ctl.update(); esconder();
  if (atual) { brilho = Math.max(0, brilho - dt / 1.6); const q = (atual === 'expansao' ? 0.12 : 0.4) * brilho; PECAS[atual].mats.forEach((k) => { if (k.userData.e.getHex()) return; k.emissive.set(0x1f8dff); k.emissiveIntensity = q; }); }
  acertarEtiquetas(); r.render(cena, cam);
  if (!window.pronta) { window.pronta = true; $('aviso').remove(); }
});
if (import.meta.env.DEV) window.teste = { montar, escolher, trocar, mudarMedida, cam, ctl, nav, r, sol, quadro() { ctl.update(); esconder(); acertarEtiquetas(); r.shadowMap.needsUpdate = true; r.render(cena, cam); return tela.toDataURL('image/png'); }, info: () => r.info.render };
