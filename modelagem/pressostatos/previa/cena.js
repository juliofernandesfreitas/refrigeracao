{
const $ = (i) => document.getElementById(i), num = (v) => v.toFixed(1).replace('.', ',') + ' bar';
/* Peças: quadro em mm (igual ao de vasos/render.py) e camadas na ordem do desenho. */
const P = {
  kp5: { q: [-4, 88, -34, 74], aberto: false, s: 0,
    camadas: ['corte', 'estribo', 'fole', 'mola', 'mola_dif', 'porca', 'porca_dif', 'braco', 'eixos', 'mola_f', 'mola_dif_f', 'gatilho', 'contato'],
    partes: [
      ['Conexão', 24.5, -18, 9, 'Rosca de 1/4 pol. A pressão entra e para aqui: não há circulação de refrigerante, só pressão.'],
      ['Fole', 24.5, 3, 9, 'Estica com a pressão e empurra o estribo para cima. Só anda quando a pressão chega ao desarme ou ao rearme.'],
      ['Mola principal', 24.5, 31, 17, 'Segura o fole. Quanto mais apertada, maior a pressão de desarme.'],
      ['Eixo de faixa', 24.5, 69, 8, 'Regula o desarme. Uma volta muda cerca de 2,3 bar.'],
      ['Eixo do diferencial', 44, 69, 7, 'Regula quanto a pressão precisa cair para rearmar. Uma volta muda cerca de 0,3 bar.'],
      ['Braço', 45, 58.4, 9, 'Alavanca que leva o movimento do fole até o gatilho.'],
      ['Contatos', 66, 46, 10, 'O terminal 1 é o comum. Normal: 1-2 fechado. Na pressão alta: 1-2 abre e 1-4 fecha.'],
      ['Terminais', 66, 29.4, 16, 'Da esquerda para a direita: 4 (alarme), 2 (compressor) e 1 (comum).'],
    ] },
  acb: { q: [-16, 16, -3, 66], aberto: false, s: 0,
    camadas: ['corte', 'disco', 'mola', 'contato', 'eixo', 'mola_f'],
    partes: [
      ['Conexão', 0, 5, 7, 'Fêmea de 1/4 pol. O pino do meio abre a válvula de serviço quando a peça é rosqueada.'],
      ['Diafragma', 0, 20.6, 10, 'Disco curvo. Em 26,5 bar a curva vira de uma vez para cima; em 18 bar ela volta.'],
      ['Eixo', 0, 26, 5, 'Leva o movimento do diafragma até a lâmina.'],
      ['Contato', -2, 31, 6, 'Normalmente fechado: a corrente passa de um fio para o outro. O eixo levanta a lâmina e abre.'],
      ['Fios', 0, 52, 9, 'Dois fios que saem pelo topo. O corpo é vedado (IP65).'],
    ] },
};
let foraVista = false;
const par = { p: 14, d: 24, h: 4 }, reduz = matchMedia('(prefers-reduced-motion: reduce)');
/* Regra de liga e desliga com memória: entre rearme e desarme, fica como estava. */
const regra = (aberto, p, desarme, rearme) => (p >= desarme ? true : p <= rearme ? false : aberto);
window.regraPressostato = regra;

const img = {};
const carrega = (n, c) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = `img/${n}_${c}.webp`; img[n + c] = i; });

function desenha(n, t) {
  const o = P[n], cv = $('c_' + n), dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
  if (!W) return;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'), [x0, x1, z0, z1] = o.q, e = Math.min(cv.width / (x1 - x0), cv.height / (z1 - z0)), s = o.s;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  /* mm com z para cima */
  g.setTransform(e, 0, 0, -e, cv.width / 2 - e * (x0 + x1) / 2, cv.height / 2 + e * (z0 + z1) / 2);
  const poe = (c, { dz = 0, giro, z } = {}) => {
    const i = img[n + c];
    if (!i || !i.naturalWidth) return;
    g.save();
    if (giro) { const [px, pz, gr] = giro; g.translate(px, pz); g.rotate(-gr * Math.PI / 180); g.translate(-px, -pz); }
    if (z) { const [a, b, na, nb] = z, k = (nb - na) / (b - a); g.translate(0, na - a * k); g.scale(1, k); }
    g.translate(0, dz); g.scale(1, -1);
    g.drawImage(i, x0, -z1, x1 - x0, z1 - z0);
    g.restore();
  };
  /* gás de alta: cor pela pressão, sem escoamento */
  const f = par.p / 35, cor = `rgba(${Math.round(255)},${Math.round(150 - 120 * f)},${Math.round(70 - 50 * f)},${.28 + .42 * f})`;
  const gas = (pts) => { g.beginPath(); pts.forEach(([x, z], k) => (k ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fillStyle = cor; g.fill(); };
  if (foraVista) {
    poe('fora');
    if (n === 'kp5') escalas(g);
  } else if (n === 'kp5') {
    const sobe = 1.2 * s, porca = 3 - 8 * (par.d - 8) / 24, dif = 4 * (par.h - 1.8) / 4.2, gc = 8 * (2 * s - 1), lev = Math.atan(1.2 / 19.5) * 180 / Math.PI * s;
    poe('corte');
    poe('estribo', { dz: sobe });
    poe('fole', { z: [-5.35, 11.4, -5.35, 11.4 + sobe] });
    gas([[22.2, -28.6], [26.8, -28.6], [26.8, -5], [29, -4.6], [29, 10.8 + sobe], [20, 10.8 + sobe], [20, -4.6], [22.2, -5]]);
    const mz = { z: [13.05, 47.55, 13 + sobe, 47.6 + porca] }, dz = { z: [26.78, 43.22, 26.8, 43.4 + dif] };
    poe('mola', mz); poe('mola_dif', dz);
    poe('porca', { dz: porca }); poe('porca_dif', { dz: dif });
    poe('braco', { giro: [44, 58.4, lev] });
    poe('eixos'); poe('mola_f', mz); poe('mola_dif_f', dz);
    poe('gatilho', { giro: [74, 51.4, 14 * (2 * s - 1)] });
    poe('contato', { giro: [77.4, 46.6, gc] });
    numeros(g, [['4', 56, 22.6], ['2', 66, 22.6], ['1', 76, 22.6]]);
    faisca(g, o, t, 64, 43.6);
  } else {
    const k = 1 - 2 * s, zr = 20.6, arco = [];
    for (let i = -10; i <= 10; i++) arco.push([i * .82, zr - .9 * (1 - (i * .82 / 9.3) ** 2) * k]);
    poe('corte');
    const rosca = [[-4.9, 0], [-4.9, 9], [-1.6, 12], [-1.6, 16.8], [-4.6, 16.8], [-7.2, 17.2], [-8.2, 17.2]];
    gas([...rosca, ...arco, ...rosca.map(([x, z]) => [-x, z]).reverse()]);
    g.save(); g.translate(0, zr); g.scale(1, k || .01); g.translate(0, -zr); poe('disco'); g.restore();
    const ml = { z: [32.3, 38, 32.3 + 1.2 * s, 38] };
    poe('mola', ml);
    poe('contato', { giro: [5.4, 31.9, 13 * s] });
    poe('eixo', { dz: 1.8 * s });
    poe('mola_f', ml);
    faisca(g, o, t, -4, 31.2);
  }
  if (o.foco != null && !foraVista) {
    const [, x, z, r] = o.partes[o.foco];
    g.lineWidth = .7; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, z, r + .5, 0, 7); g.stroke();
    g.strokeStyle = '#ff5a30'; g.lineWidth = .4; g.beginPath(); g.arc(x, z, r + .5, 0, 7); g.stroke();
  }
}
function texto(g, s, x, z, tam, cor, al = 'center') {
  g.save(); g.translate(x, z); g.scale(1, -1); g.font = `600 ${tam}px "Instrument Sans",sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = cor; g.fillText(s, 0, 0); g.restore();
}
const numeros = (g, l) => l.forEach(([s, x, z]) => texto(g, s, x, z, 3.6, '#fff'));
/* escalas da tampa do KP5: ponteiros seguem os dois ajustes */
function escalas(g) {
  for (const [x, a, b, v, marcas, nome] of [[24.5, 8, 32, par.d, [8, 14, 20, 26, 32], 'bar'], [44.5, 1.8, 6, par.h, [2, 3, 4, 5, 6], 'dif.']]) {
    const l = x < 30 ? 21 : 11, z = (q) => 19 + 27 * (q - a) / (b - a);
    g.fillStyle = '#f4f1ea'; g.fillRect(x - l / 2, 16, l, 38);
    texto(g, nome, x, 50.6, 3.4, '#1b1b1b');
    g.fillStyle = '#1b1b1b';
    for (const m of marcas) { g.fillRect(x - l / 2 + 1, z(m) - .15, 3, .3); texto(g, String(m), x + l / 2 - 1, z(m), 3.4, '#1b1b1b', 'right'); }
    g.fillStyle = '#d62d0c'; g.fillRect(x - l / 2, z(v) - .45, l * .62, .9);
  }
}
/* faísca curta quando o contato abre: ilustrativa */
function faisca(g, o, t, x, z) {
  const d = (t - (o.abriu ?? -1e9)) / 160;
  if (d < 0 || d > 1 || reduz.matches) return;
  const r = g.createRadialGradient(x, z, 0, x, z, 4);
  r.addColorStop(0, `rgba(235,245,255,${1 - d})`); r.addColorStop(.3, `rgba(120,180,255,${.8 * (1 - d)})`); r.addColorStop(1, 'rgba(120,180,255,0)');
  g.fillStyle = r; g.fillRect(x - 4, z - 4, 8, 8);
}

/* esquema elétrico: as duas proteções em série com a bobina do contator */
function esquema() {
  const k = P.kp5.aberto, a = P.acb.aberto, liga = !k && !a, v = (c) => `class="fio${c ? ' v' : ''}"`;
  const lig = (x, y, t, on) => `<circle cx="${x}" cy="${y}" r="20" fill="${on ? 'var(--ac)' : 'var(--bg)'}" stroke="var(--sub)" stroke-width="3"/><text x="${x}" y="${y + 42}" text-anchor="middle">${t}</text>`;
  const larga = `<svg class="larga" viewBox="0 0 900 190" role="img" aria-label="Esquema: fase, KP5, ACB e bobina do contator em série">
<text x="6" y="66">Fase</text><path ${v(1)} d="M50 60H190"/><circle cx="194" cy="60" r="5" fill="var(--ink)"/>
<path ${v(1)} d="M194 60L${k ? '262 98' : '268 60'}"/><circle cx="272" cy="60" r="5" fill="var(--ink)"/><circle cx="266" cy="102" r="5" fill="var(--ink)"/>
<text x="180" y="44">1</text><text x="280" y="44">2</text><text x="246" y="124">4</text><text x="205" y="24">KP5</text>
<path ${v(!k)} d="M276 60H440"/><circle cx="444" cy="60" r="5" fill="var(--ink)"/><path ${v(!k)} d="M444 60L${a ? '512 28' : '518 60'}"/><circle cx="522" cy="60" r="5" fill="var(--ink)"/><text x="462" y="96">ACB</text>
<path ${v(liga)} d="M526 60H690M730 60H850"/>${lig(710, 60, 'Bobina do contator', liga)}<text x="856" y="66">N</text>
<path ${v(k)} d="M270 102H380V140H490M530 140H850V60"/>${lig(510, 140, '', k)}<text x="540" y="172">Alarme de alta</text></svg>`;
  const alta = `<svg class="alta" viewBox="0 0 330 400" role="img" aria-label="Esquema: fase, KP5, ACB e bobina do contator em série">
<text x="70" y="22" text-anchor="middle">Fase</text><path ${v(1)} d="M70 30V70"/><circle cx="70" cy="74" r="5" fill="var(--ink)"/><path ${v(1)} d="M70 74L${k ? '116 132' : '70 134'}"/><circle cx="70" cy="140" r="5" fill="var(--ink)"/><circle cx="120" cy="138" r="5" fill="var(--ink)"/>
<text x="46" y="80">1</text><text x="46" y="146">2</text><text x="128" y="132">4</text><text x="2" y="112">KP5</text>
<path ${v(!k)} d="M70 144V184"/><circle cx="70" cy="188" r="5" fill="var(--ink)"/><path ${v(!k)} d="M70 188L${a ? '34 240' : '70 246'}"/><circle cx="70" cy="252" r="5" fill="var(--ink)"/><text x="82" y="226">ACB</text>
<path ${v(liga)} d="M70 256V292M70 332V372"/><path ${v(k)} d="M120 142V180H230V292M230 332V372H70"/>${lig(70, 312, '', liga)}${lig(230, 312, '', k)}
<text x="98" y="308">Bobina do</text><text x="98" y="326">contator</text><text x="258" y="308">Alarme</text><text x="258" y="326">de alta</text><text x="64" y="394">N</text></svg>`;
  $('esq').innerHTML = larga + alta;
  $('comp').textContent = liga ? 'Compressor ligado' : k && a ? 'Compressor parado: os dois abriram' : k ? 'Compressor parado: o KP5 abriu' : 'Compressor parado: o ACB abriu';
}

let vivo = 0, ant = 0, auto = 0, sentido = 1;
function avalia(t) {
  const novo = { kp5: regra(P.kp5.aberto, par.p, par.d, par.d - par.h), acb: regra(P.acb.aberto, par.p, 26.5, 18) };
  let mudou = false;
  for (const n in P) if (novo[n] !== P[n].aberto) { P[n].aberto = novo[n]; if (novo[n]) P[n].abriu = t; mudou = true; }
  $('vp').textContent = num(par.p); $('vd').textContent = num(par.d); $('vh').textContent = `${num(par.h)} (rearma em ${num(par.d - par.h)})`;
  for (const n in P) {
    const a = P[n].aberto, x = $('e_' + n), s = n === 'kp5' ? (a ? 'Desarmado: 1-2 aberto, 1-4 fechado' : 'Normal: 1-2 fechado') : a ? 'Desarmado: contato aberto' : 'Normal: contato fechado';
    if (x.textContent !== s) { x.textContent = s; x.className = 'est ' + (a ? 'off' : 'on'); }
  }
  if (mudou || !$('esq').firstChild) esquema();
}
function quadro(t) {
  const dt = Math.min(t - ant, 50); ant = t;
  if (auto) {
    par.p += sentido * dt * .004;
    if (par.p >= 30) { par.p = 30; sentido = -1; } if (par.p <= 12) { par.p = 12; sentido = 1; }
    $('p').value = par.p;
  }
  avalia(t);
  let mexe = auto;
  for (const n in P) {
    const o = P[n], alvo = +o.aberto;
    if (o.s !== alvo) { const d = reduz.matches ? 1 : dt / 130; o.s = alvo > o.s ? Math.min(1, o.s + d) : Math.max(0, o.s - d); mexe = 1; }
    if (t - (o.abriu ?? -1e9) < 200) mexe = 1;
    desenha(n, t);
  }
  vivo = mexe ? requestAnimationFrame(quadro) : 0;
}
const pede = () => { if (!vivo) { ant = performance.now(); vivo = requestAnimationFrame(quadro); } };
for (const i of ['p', 'd', 'h']) $(i).addEventListener('input', () => { if (i === 'p') para(); par[i] = +$(i).value; pede(); });
function para() { auto = 0; $('auto').textContent = 'Subir e descer sozinho'; $('auto').setAttribute('aria-pressed', 'false'); }
$('auto').onclick = () => { if (auto) para(); else { auto = 1; $('auto').textContent = 'Parar'; $('auto').setAttribute('aria-pressed', 'true'); } pede(); };
$('vista').onclick = () => { foraVista = !foraVista; $('vista').textContent = foraVista ? 'Ver em corte' : 'Ver por fora'; $('vista').setAttribute('aria-pressed', foraVista); pede(); };
for (const n in P) {
  const o = P[n], cx = $('b_' + n);
  o.partes.forEach(([nome, , , , fala], k) => {
    const b = document.createElement('button');
    b.textContent = nome; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { o.foco = o.foco === k ? null : k; [...cx.children].forEach((q, j) => q.setAttribute('aria-pressed', j === o.foco)); $('f_' + n).textContent = o.foco == null ? 'Toque numa parte para achar no desenho.' : fala; pede(); };
    cx.append(b);
  });
  $('f_' + n).textContent = 'Toque numa parte para achar no desenho.';
}
const ro = new ResizeObserver(pede);
for (const n in P) ro.observe($('c_' + n));
Promise.all(Object.entries(P).flatMap(([n, o]) => [...o.camadas, 'fora'].map((c) => carrega(n, c)))).then(pede);
pede();
}
