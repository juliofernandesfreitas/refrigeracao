/**
 * Controles para navegar nos simuladores 3D (câmara fria e adega): joystick, setas e caneta, além do dedo.
 * Dois jeitos de mover: girar em volta do desenho, ou andar na altura dos olhos. A pessoa escolhe no botão Controle.
 */
import * as T from 'three';

const CHAVE = 'simulador3d-controle', OLHOS = 1.6, CAMPO = 38, CAMPO_A_PE = 62, INCLINACAO = 1.54, DISTANCIA = 1.5;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const A = { c: '<path d="M12 5l7 9H5z"/>', b: '<path d="M12 19l7-9H5z"/>', e: '<path d="M5 12l9-7v14z"/>', d: '<path d="M19 12l-9-7v14z"/>', mais: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>', menos: '<path d="M4 10h16v4H4z"/>' };
const svg = (q) => `<svg viewBox="0 0 24 24" aria-hidden="true">${q}</svg>`;
// Desenhos do menu, em 48 × 28
const aro = (x) => `<circle cx="${x}" cy="14" r="11" class="aro"/><circle cx="${x + 2.5}" cy="11" r="5"/>`, cruz = (x) => `<path d="M${x} 2l4 5h-8zM${x} 26l4-5h-8zM${x - 12} 14l5-4v8zM${x + 12} 14l-5-4v8z"/>`;
const pessoa = (x) => `<circle cx="${x}" cy="6" r="3.2"/><path d="M${x - 4} 11h8v7h-2v8h-4v-8h-2z"/>`, volta = (x) => `<path d="M${x - 7} 14a7 7 0 1 1 3 6" class="aro"/><path d="M${x - 8} 23l7-5-1 8z"/>`;

/** Cada controle: nome, o que fica de cada lado e a dica mostrada ao escolher. */
export const CONTROLES = {
  dedo: { nome: 'Só o dedo', icone: '<path d="M21 3a3 3 0 0 1 6 0v9l7 2c2 .6 3 2 2.6 4l-1.6 8H21l-6-9c-1-2 1.5-3.5 3-2l3 3z"/>', dica: 'Arraste para girar. Dois dedos aproximam.' },
  girar: { nome: 'Joystick de girar', icone: aro(14) + volta(37), esq: 'alavGirar', dir: 'zoom', dica: 'O joystick gira em volta do desenho. Os botões aproximam e afastam.' },
  andar: { nome: 'Joystick de andar', icone: aro(14) + pessoa(37), pe: true, esq: 'alavAndar', dir: 'altura', dica: 'Empurre para andar e vire para os lados. Os botões sobem e descem.' },
  dois: { nome: 'Dois joysticks', icone: aro(12) + aro(36), pe: true, esq: 'alavPasso', dir: 'alavOlhar', dica: 'O da esquerda anda. O da direita olha em volta.' },
  setasGirar: { nome: 'Setas de girar', icone: cruz(14) + volta(37), esq: 'setasGirar', dir: 'zoom', dica: 'As setas giram em volta do desenho. Os botões aproximam e afastam.' },
  setasAndar: { nome: 'Setas de andar', icone: cruz(14) + pessoa(37), pe: true, esq: 'setasAndar', dir: 'altura', dica: 'Para cima e para baixo, anda. Para os lados, vira.' },
  misto: { nome: 'Joystick e setas', icone: aro(12) + cruz(35), pe: true, esq: 'alavPasso', dir: 'setasOlhar', dica: 'O joystick anda. As setas olham em volta.' },
  toque: { nome: 'Joystick no toque', icone: '<circle cx="24" cy="14" r="12" class="aro" stroke-dasharray="4 3"/><circle cx="24" cy="14" r="5"/>', pe: true, dica: 'Encoste o dedo no desenho e empurre: o joystick aparece ali.' },
  caneta: { nome: 'Caneta S Pen', icone: '<path d="M33 2l6 6-18 16-8 3 3-8z"/>', pe: true, dica: 'Dois cliques: vai até o ponto. Arraste para olhar. Segure parada para andar. Com o botão apertado, arraste: zoom.' },
};
export const SETAS = {
  setasGirar: ['Girar', { c: ['olhar', 1, 'Ver mais de cima'], e: ['giro', -1, 'Girar para a esquerda'], d: ['giro', 1, 'Girar para a direita'], b: ['olhar', -1, 'Ver mais de baixo'] }],
  setasAndar: ['Andar', { c: ['frente', 1, 'Andar para a frente'], e: ['giro', -1, 'Virar para a esquerda'], d: ['giro', 1, 'Virar para a direita'], b: ['frente', -1, 'Andar para trás'] }],
  setasOlhar: ['Olhar', { c: ['olhar', 1, 'Olhar para cima'], e: ['giro', -1, 'Olhar para a esquerda'], d: ['giro', 1, 'Olhar para a direita'], b: ['olhar', -1, 'Olhar para baixo'] }],
  zoom: ['Distância', { mais: ['zoom', 1, 'Aproximar'], menos: ['zoom', -1, 'Afastar'] }],
  altura: ['Altura', { c: ['altura', 1, 'Subir'], b: ['altura', -1, 'Descer'] }],
};
export const ALAVANCAS = { alavGirar: ['Girar', 'giro', 'olhar'], alavAndar: ['Andar', 'giro', 'frente'], alavPasso: ['Andar', 'lado', 'frente'], alavOlhar: ['Olhar', 'giro', 'olhar'] };

/**
 * cena: a área do 3D; geral(): a vista geral atual; aoMover/aoAndar: avisam a cena; voltar(): volta à vista geral;
 * pecaEm(x, y): nome da peça naquele ponto da tela; lugarEm(x, y): { ponto, chao } do desenho ali; espaco: a cena 3D.
 */
export function criarNavegacao({ cam, ctl, tela, cena, geral, aoMover, aoAndar, voltar, pecaEm, lugarEm, espaco, semMovimento }) {
  const pedido = { frente: 0, lado: 0, giro: 0, olhar: 0, zoom: 0, altura: 0 }, agora = { ...pedido }, zerar = () => { for (const k in pedido) pedido[k] = 0; };
  let modo = 'misto', aPe = false, t = 1, de = null, salto = null; const d = new T.Vector3(), s = new T.Spherical();
  try { const m = localStorage.getItem(CHAVE); if (Object.hasOwn(CONTROLES, m)) modo = m; } catch { /* sem memória no navegador */ }

  const el = (classe, html = '') => { const n = document.createElement('div'); n.className = classe; n.innerHTML = html; return n; };
  const caixa = el('nav3d'), etiqueta = el('nav3d-nome'), dica = el('nav3d-dica'); etiqueta.hidden = dica.hidden = true; dica.setAttribute('role', 'status');
  const botao = document.createElement('button'); botao.id = 'controle'; botao.textContent = 'Controle'; botao.setAttribute('aria-expanded', 'false');
  const menu = el('nav3d-menu', Object.entries(CONTROLES).map(([k, c]) => `<button data-k="${k}"><svg viewBox="0 0 48 28" aria-hidden="true">${c.icone}</svg>${c.nome}</button>`).join('')); menu.hidden = true; menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'Como navegar');
  cena.append(caixa, etiqueta, dica, botao, menu);

  // ── Peças dos controles ──
  const bola = (x, y, raio) => { const r = Math.hypot(x, y), q = Math.min(1, r / raio), f = q < 0.14 ? 0 : (q - 0.14) / 0.86; return r ? [(x / r) * f, (-y / r) * f, (x / r) * q * raio, (y / r) * q * raio] : [0, 0, 0, 0]; };
  function alavanca(tipo) {
    const [nome, ex, ey] = ALAVANCAS[tipo], n = el('alav', '<i></i>'), pino = n.firstChild; let id = null; n.setAttribute('role', 'img'); n.setAttribute('aria-label', 'Joystick: ' + nome.toLowerCase()); n.dataset.nome = nome;
    const mexer = (e) => { if (e.pointerId !== id) return; const b = n.getBoundingClientRect(), [x, y, px, py] = bola(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2, b.width * 0.36); pedido[ex] = x; pedido[ey] = y; pino.style.transform = `translate(${px}px,${py}px)`; };
    const soltar = (e) => { if (e.pointerId !== id) return; id = null; pedido[ex] = pedido[ey] = 0; pino.style.transform = ''; };
    n.onpointerdown = (e) => { if (id !== null) return; id = e.pointerId; n.setPointerCapture(id); mexer(e); }; n.onpointermove = mexer; n.onpointerup = n.onpointercancel = n.onlostpointercapture = soltar; return n;
  }
  function setas(tipo) {
    const [nome, lista] = SETAS[tipo], n = el(tipo === 'zoom' || tipo === 'altura' ? 'par' : 'cruz'); n.dataset.nome = nome; n.setAttribute('role', 'group'); n.setAttribute('aria-label', nome);
    for (const [k, [eixo, v, rotulo]] of Object.entries(lista)) {
      const b = document.createElement('button'); b.className = 'seta-' + k; b.innerHTML = svg(A[k]); b.setAttribute('aria-label', rotulo);
      const solta = () => { if (pedido[eixo] === v) pedido[eixo] = 0; }; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); pedido[eixo] = v; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = solta;
      b.onclick = (e) => { if (e.detail === 0) { pedido[eixo] = v; setTimeout(solta, 250); } }; n.append(b); // teclado e leitor de tela
    }
    return n;
  }
  const fazer = (tipo) => (ALAVANCAS[tipo] ? alavanca(tipo) : setas(tipo));
  function desenhar() {
    const c = CONTROLES[modo]; zerar(); caixa.replaceChildren(...[c.esq, c.dir].filter(Boolean).map(fazer)); cena.dataset.controle = modo; ctl.enableRotate = modo !== 'toque';
    menu.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === modo));
  }
  const abrir = (v) => { menu.hidden = !v; botao.setAttribute('aria-expanded', v); caixa.hidden = v; }; let relogio = 0;
  botao.onclick = () => abrir(menu.hidden);
  menu.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; modo = b.dataset.k; try { localStorage.setItem(CHAVE, modo); } catch { /* sem memória no navegador */ } desenhar(); abrir(false);
    dica.textContent = CONTROLES[modo].dica; dica.hidden = false; clearTimeout(relogio); relogio = setTimeout(() => { dica.hidden = true; }, 6000);
    if (CONTROLES[modo].pe) entrar(); else if (aPe) voltar();
  };
  cena.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { abrir(false); botao.focus(); } });
  const parar = () => { zerar(); largar(); caneta = null; ctl.enabled = true; }; addEventListener('blur', parar); document.addEventListener('visibilitychange', parar);

  // ── Joystick que nasce onde o dedo encosta ──
  const solto = el('alav solta', '<i></i>'); let toque = null, dedos = 0; solto.hidden = true; cena.append(solto);
  function largar() { if (!toque) return; toque = null; solto.hidden = true; solto.firstChild.style.transform = ''; pedido.giro = pedido.frente = 0; }
  // ── Caneta: arrastar olha, segurar parada anda, com o botão apertado arrastar dá zoom, perto da tela mostra o nome da peça ──
  let caneta = null, zoomY = null, busca = 0, nome; const comBotao = (e) => (e.buttons & (2 | 4)) !== 0; const local = (e) => { const b = cena.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b]; };
  const ehCaneta = (e) => e.pointerType === 'pen';
  cena.addEventListener('pointerdown', (e) => {
    if (e.target !== tela) return; dica.hidden = etiqueta.hidden = true; salto = null;
    if (modo === 'caneta' && ehCaneta(e)) { ctl.enabled = false; caneta = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: 0, anda: false, olha: false, forca: e.pressure, zoom: comBotao(e) }; tela.setPointerCapture(e.pointerId); return; }
    dedos++; if (modo !== 'toque') return; if (dedos > 1) return largar();
    const [x, y] = local(e); toque = { id: e.pointerId, x: e.clientX, y: e.clientY }; solto.style.left = x + 'px'; solto.style.top = y + 'px';
  }, true);
  cena.addEventListener('pointermove', (e) => {
    if (caneta && e.pointerId === caneta.id) {
      const c = caneta, dx = e.clientX - c.x, dy = e.clientY - c.y; c.x = e.clientX; c.y = e.clientY; c.forca = e.pressure;
      if (comBotao(e)) { if (c.anda) { c.anda = false; pedido.frente = pedido.giro = 0; } c.zoom = true; aproximar(-dy * 0.012); return; } if (c.zoom) { c.zoom = false; c.olha = true; }
      if (!c.anda && Math.hypot(c.x - c.x0, c.y - c.y0) > 9) c.olha = true; if (c.olha) { const g = 2.4 / Math.max(260, tela.clientWidth); virar(dx * g, dy * g); } return;
    }
    if (toque && e.pointerId === toque.id) { const [x, y, px, py] = bola(e.clientX - toque.x, e.clientY - toque.y, 44); if (solto.hidden && Math.hypot(px, py) > 9) solto.hidden = false; if (!solto.hidden) { pedido.giro = x; pedido.frente = y; solto.firstChild.style.transform = `translate(${px}px,${py}px)`; } return; }
    if (modo === 'caneta' && ehCaneta(e) && !e.pressure && e.target === tela && comBotao(e)) { if (zoomY !== null) aproximar((zoomY - e.clientY) * 0.012); zoomY = e.clientY; etiqueta.hidden = true; return; } zoomY = null; // botão apertado sem encostar
    if (ehCaneta(e) && !e.pressure && e.target === tela) { const h = performance.now(), [x, y, b] = local(e); if (h - busca > 120) { nome = pecaEm(e.clientX, e.clientY); const l = lugarEm(e.clientX, e.clientY); marcar(l?.chao ? l.ponto : null); busca = performance.now(); } etiqueta.hidden = !nome; if (nome) { etiqueta.textContent = nome; etiqueta.style.left = limitar(x, 70, b.width - 70) + 'px'; etiqueta.style.top = Math.max(44, y - 14) + 'px'; } }
  }, true);
  const fim = (e) => { if (caneta && e.pointerId === caneta.id) { caneta = null; pedido.frente = pedido.giro = 0; ctl.enabled = true; return; } if (e.target === tela) dedos = Math.max(0, dedos - 1); if (toque && e.pointerId === toque.id) largar(); };
  cena.addEventListener('pointerup', fim, true); cena.addEventListener('pointercancel', fim, true); tela.addEventListener('pointerleave', () => { etiqueta.hidden = true; marcar(null); }); tela.addEventListener('contextmenu', (e) => e.preventDefault());

  // ── Dois cliques com a caneta: vai até o ponto, como no mapa com fotos da rua ──
  const alvo3d = new T.Group(), anel = (a, b, o) => { const q = new T.Mesh(new T.RingGeometry(a, b, 48), new T.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: o, depthWrite: false })); q.rotation.x = -Math.PI / 2; alvo3d.add(q); };
  anel(0.2, 0.27, 0.95); anel(0, 0.2, 0.3); alvo3d.visible = false; espaco.add(alvo3d); let clique1 = null, apagar = 0;
  const marcar = (p) => { alvo3d.visible = !!p; if (p) alvo3d.position.set(p.x, p.y + 0.015, p.z); };
  /** Um clique da caneta espera um instante, para não confundir com dois. O dedo age na hora. */
  function clique(e, agir) {
    if (!ehCaneta(e)) return agir(); const c = clique1;
    if (c) { clearTimeout(c.espera); clique1 = null; if (Math.hypot(e.clientX - c.x, e.clientY - c.y) < 32) { irPara(e.clientX, e.clientY); return; } c.agir(); }
    clique1 = { x: e.clientX, y: e.clientY, agir, espera: setTimeout(() => { clique1 = null; agir(); }, 340) };
  }
  function irPara(x, y) {
    const l = lugarEm(x, y); if (!l) return; const p = l.ponto, [yaw, alto, n] = rumo(), g = geral(); let fx = p.x, fz = p.z, yaw1 = yaw, alto1 = 0;
    if (!l.chao) { // parede ou peça: para a 1,20 m dela, olhando para ela
      const dx = cam.position.x - p.x, dz = cam.position.z - p.z, r = Math.hypot(dx, dz) || 1, k = Math.min(1.2, r); fx += (dx / r) * k; fz += (dz / r) * k; yaw1 = Math.atan2(-dx, -dz); alto1 = limitar(Math.atan2(p.y - OLHOS, k), -1.25, 1.25);
    }
    if (Math.hypot(fx - g.foco[0], fz - g.foco[2]) > g.d * 1.7) return;
    aoMover(); aoAndar(); zerar(); aPe = true; t = 1; ctl.maxPolarAngle = 2.7; marcar(l.chao ? p : null); etiqueta.hidden = true; clearTimeout(apagar); apagar = setTimeout(() => marcar(null), 1100);
    salto = { p0: cam.position.clone(), p1: new T.Vector3(fx, OLHOS, fz), yaw, vira: Math.atan2(Math.sin(yaw1 - yaw), Math.cos(yaw1 - yaw)), alto, alto1, n, t: semMovimento ? 1 : 0 };
  }

  // ── Movimento ──
  const rumo = () => { d.copy(ctl.target).sub(cam.position); const n = d.length() || 1; return [Math.atan2(d.x, d.z), Math.asin(limitar(d.y / n, -1, 1)), n]; };
  function mirar(yaw, alto, n) { ctl.target.set(Math.sin(yaw) * Math.cos(alto), Math.sin(alto), Math.cos(yaw) * Math.cos(alto)).multiplyScalar(n).add(cam.position); }
  function entrar() { if (aPe) return; aoMover(); aoAndar(); aPe = true; t = 0; const [, alto, n] = rumo(); de = { y: cam.position.y, alto, n }; ctl.maxPolarAngle = 2.7; }
  function sair() { aPe = false; salto = null; ctl.maxPolarAngle = INCLINACAO; }
  function virar(x, y) { salto = null; entrar(); aoMover(); const [yaw, alto, n] = rumo(); if (t < 1) { mirar(yaw + x, alto, n); return; } mirar(yaw + x, limitar(alto + y, -1.25, 1.25), n); }
  /** Zoom da caneta: chega mais perto (ou longe) na direção em que se olha. */
  function aproximar(k) {
    salto = null; aoMover(); if (!aPe) { d.copy(cam.position).sub(ctl.target); d.setLength(limitar(d.length() * Math.exp(-k), 0.7, 45)); cam.position.copy(ctl.target).add(d); return; }
    const [yaw, alto, n] = rumo(), g = geral(), p = cam.position; d.normalize().multiplyScalar(k * 1.2); if (Math.hypot(p.x + d.x - g.foco[0], p.z + d.z - g.foco[2]) > g.d * 1.7) return; p.add(d); p.y = limitar(p.y, 0.25, 6); mirar(yaw, alto, n);
  }
  function passo(dt) {
    if (caneta && !caneta.olha && !caneta.zoom) { const c = caneta; c.t += dt; if (c.t > 0.35) { if (!c.anda) { c.anda = true; aoAndar(); } const b = tela.getBoundingClientRect(); pedido.frente = limitar(0.25 + c.forca, 0.3, 1); const q = ((c.x - b.left) / b.width) * 2 - 1; pedido.giro = Math.abs(q) < 0.15 ? 0 : q * 0.7; } }
    let mexe = false; const q = 1 - Math.exp(-dt * 12); for (const k in pedido) { agora[k] += (pedido[k] - agora[k]) * q; if (Math.abs(agora[k]) < 0.004) agora[k] = 0; else mexe = true; }
    const alvo = aPe ? CAMPO_A_PE : CAMPO; if (cam.fov !== alvo) { cam.fov += (alvo - cam.fov) * (1 - Math.exp(-dt * 6)); if (Math.abs(cam.fov - alvo) < 0.05) cam.fov = alvo; cam.updateProjectionMatrix(); }
    if (mexe) { aoMover(); salto = null; }
    if (salto) { const a = salto; a.t = Math.min(1, a.t + dt / 0.8); const k = a.t * a.t * (3 - 2 * a.t); cam.position.lerpVectors(a.p0, a.p1, k); mirar(a.yaw + a.vira * k, a.alto + (a.alto1 - a.alto) * k, a.n + (DISTANCIA - a.n) * k); if (a.t === 1) salto = null; return; }
    if (aPe && !CONTROLES[modo].pe && !mexe) return; // chegou por dois cliques com um controle de girar escolhido
    if (!CONTROLES[modo].pe) {
      if (!mexe) return; if (aPe) { voltar(); return; } d.copy(cam.position).sub(ctl.target); s.setFromVector3(d); s.theta += agora.giro * 1.7 * dt; s.phi = limitar(s.phi - agora.olhar * 1.1 * dt, 0.1, INCLINACAO); s.radius = limitar(s.radius * Math.exp(-agora.zoom * 1.2 * dt), 0.7, 45);
      cam.position.setFromSpherical(s).add(ctl.target); return;
    }
    if (mexe) entrar(); if (!aPe) return;
    let [yaw, alto, n] = rumo(); const p = cam.position;
    if (t < 1) { t = Math.min(1, t + dt / 0.9); const k = t * t * (3 - 2 * t); p.y = de.y + (OLHOS - de.y) * k; alto = de.alto * (1 - k); n = de.n + (DISTANCIA - de.n) * k; } else if (!mexe) { if (p.y < 0.25) { p.y = 0.25; mirar(yaw, alto, n); } return; }
    yaw -= agora.giro * 1.5 * dt; alto = limitar(alto + agora.olhar * 1.1 * dt, -1.25, 1.25);
    const sx = Math.sin(yaw), sz = Math.cos(yaw), v = 2.4 * dt; p.x += (sx * agora.frente - sz * agora.lado) * v; p.z += (sz * agora.frente + sx * agora.lado) * v; if (t === 1) p.y = limitar(p.y + agora.altura * 1.1 * dt, 0.25, 6);
    const g = geral(), dx = p.x - g.foco[0], dz = p.z - g.foco[2], r = Math.hypot(dx, dz), max = g.d * 1.7; if (r > max) { p.x = g.foco[0] + (dx / r) * max; p.z = g.foco[2] + (dz / r) * max; }
    mirar(yaw, alto, n);
  }
  desenhar();
  return { passo, sair, entrar, clique, get aPe() { return aPe; } };
}

/**
 * No celular, dentro do app, a página cresce com o conteúdo e quem rola é a tela do app: nenhum texto fica cortado.
 * Também mede o painel de baixo da tela cheia, para os controles ficarem acima dele.
 */
export function ajustarMoldura() {
  const painel = document.querySelector('aside'), corpo = document.body; let ultima = 0;
  const medir = () => {
    let alto = 0; try { if (parent !== window) alto = parent.innerHeight; } catch { /* página de outro endereço */ }
    corpo.classList.toggle('solto', alto > 0 && innerWidth < 640); const c = Math.round(limitar(alto * 0.36, 250, 400)); corpo.style.setProperty('--cena', c + 'px'); corpo.style.setProperty('--pe', painel.offsetHeight + 'px');
    if (corpo.hasAttribute('data-cheia')) return; const h = corpo.classList.contains('solto') ? c + painel.offsetHeight : 0; if (h !== ultima && parent !== window) { ultima = h; parent.postMessage({ camaraFriaAltura: h }, location.origin); }
  };
  new ResizeObserver(medir).observe(painel); addEventListener('resize', medir); medir();
}
