/**
 * Percorre todas as telas do tema Modos com conteúdo, nas nove versões, e confere cada uma: nada do Manifold, nada cortado ou para fora,
 * botões de 48 dp, contraste e erros. Também fotografa e compara a imagem com a mesma tela no Manifold e entre as versões.
 * Uso: npm run build && node tools/modos/todas.cjs [saida] [letra=1|1.15|1.3] [luz=claro|escuro] [ident=uni|propria] [tam=360x780] [v=a1,a2,…] [fotos] [comparar]
 */
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path'), N = require('./navegador.cjs');
const arg = (k, d) => (process.argv.find((x) => x.startsWith(k + '=')) ?? `${k}=${d}`).split('=')[1], tem = (k) => process.argv.includes(k), SAIDA = process.argv[2] && !/=/.test(process.argv[2]) ? process.argv[2] : null;
const MO = { a1: 'inst', a2: 'inst', c2: 'sup', c1: 'sup', h: 'sup', d: 'aten', e: 'eng', i2: 'foco', i1: 'foco' }, VS = arg('v', 'a1,a2,c2,c1,h,d,e,i2,i1').split(','), Z = +arg('letra', 1), LUZ = arg('luz', 'claro'), SO = arg('so', ''), ID = arg('ident', 'uni'), [W, H] = arg('tam', '360x780').split('x').map(Number);
/** Função da busca, com os toques seguintes (texto do botão). Tudo que abre janela ou estado novo entra aqui. */
const TELAS = exports.TELAS = ['Leituras digitadas', 'Leituras digitadas>Protocolo', 'Leituras digitadas>Relato', 'Leituras digitadas>Ler por foto', 'Leituras digitadas>#ctx', 'Leituras digitadas>#ajuda', 'Leituras digitadas>#lado', 'Leitura por foto (IA)', 'Vacuômetro', 'Vacuômetro>Meta de', 'Vacuômetro>Conectar o vac', 'Alicate amperímetro', 'Alicate amperímetro>Conectar ao', 'Gráfico', 'Gráfico>SA e SR', 'Relógio', 'Transmitir leituras', 'Captura Bluetooth', 'Instrumentos', 'Instrumentos>Testo', 'Resultado do diagnóstico', 'Mais leituras', 'Pressão estática', 'Equalizar', 'Pressão e temperatura', 'Ficha do fluido', 'Linha de líquido', 'Válvula de expansão', 'Faixas de referência', 'Compressores', 'Controladores', 'Carga térmica', 'Vinhos da adega', 'Projetos e 3D', 'Simulador do ciclo', 'Agenda', 'Agenda>Nova visita', 'Atendimentos', 'Atendimentos>Gravando', 'Atendimentos>Padaria', 'Equipamentos', 'Equipamentos>Câmara', 'Equipamentos>Novo', 'Salvar atendimento', 'Sistema, unidade e altitude', 'Aparência', 'Dados e exportação', 'Relatar problema', 'Ajuda', 'Atualizações e novidades', 'Sobre o app', 'Todos os ajustes', 'Todos os ajustes>Unidade', 'Todos os ajustes>Altitude', 'Gravações', 'Contestar e debater com a IA', 'Sintomas do cliente', 'Comparar visitas', 'Leituras digitadas>#limpar', 'Gráfico>#encerrar', 'Gráfico>#sair', 'Gráfico>#duas', 'Compressores>Filtros', 'Compressores>EGAS', 'Controladores>E34B', 'Mais leituras>#info', 'Carga térmica>Resultado', 'Carga térmica>Premissas', 'Ficha do fluido>Trocar fluido'];
exports.tocar = async (p, passo) => {
  if (passo === '#ctx') await p.evaluate(`(() => { ${N.RAIZES} acha('.cb-ctx, .mf-contexto').click(); })()`);
  else if (passo === '#ajuda') await p.evaluate(`(() => { ${N.RAIZES} acha('.cb-q').click(); })()`);
  else if (passo === '#limpar') await p.evaluate(`(() => { ${N.RAIZES} todos('.cb-b').find((x) => /Limpar/.test(x.textContent)).click(); })()`), await p.waitForTimeout(500);
  else if (passo === '#encerrar') await p.locator('.cm-encerrar').click();
  else if (passo === '#info') await p.locator('main .campo-explicar:visible').first().click();
  else if (passo === '#sair' || passo === '#duas') { for (let i = 0; i < 2; i++) { await p.evaluate(() => window.__voltar()); await p.waitForTimeout(200); } if (passo === '#duas') await p.evaluate(() => window.__voltar()); await p.waitForTimeout(700); }
  else if (passo === 'EGAS') { await p.locator('main input:visible').first().fill('EGAS'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.comp-cartao').scrollIntoView()); }
  else if (passo === '#lado') await p.locator('.md h2 button').first().click();
  else await p.locator('main button:visible, .folha button:visible, main summary:visible', { hasText: passo }).first().click();
  await p.waitForTimeout(/^Conectar/.test(passo) ? 3200 : 380);
};
/** Fecha o que estiver aberto por cima, como o Voltar do Android. */
exports.fechar = async (p) => { if (await p.locator('.dialogo').count()) await p.locator('.dialogo button', { hasText: 'Cancelar' }).click(); for (let i = 0; i < 4 && await p.locator('.folha, .dialogo').count(); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(260); } };
const CONFERE = `(() => { ${N.RAIZES}
  const R = [], W = innerWidth, vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0' && (!e.checkVisibility || e.checkVisibility()); }, nome = (e) => (e.getAttribute('aria-label') || e.textContent || e.className?.baseVal || e.className || e.tagName).trim().replace(/\\s+/g, ' ').slice(0, 34), pai = (e) => e.parentElement ?? (e.getRootNode().host ?? null);
  if (document.documentElement.dataset.visual !== 'modos') R.push('tema: data-visual=' + document.documentElement.dataset.visual);
  const mf = [...document.querySelectorAll('[class]')].filter((e) => /(^|\\s)mf-/.test(e.getAttribute('class'))); if (mf.length) R.push('manifold: ' + mf[0].getAttribute('class'));
  if (document.documentElement.scrollWidth > W + 1) R.push('largo: ' + document.documentElement.scrollWidth);
  /** Só o que está na frente: com janela aberta, o fundo não conta; atrás do pé e da faixa também não. */
  const frente = [...document.querySelectorAll('.folha, .dialogo')].pop(), topo = document.querySelector('.cm-topo.aberta .moldura')?.shadowRoot ?? document.querySelector('.moldura.janela')?.shadowRoot, dentro = (e) => frente ? frente.contains(e) : topo ? topo.contains(e) : true;
  const textos = [], pe = document.querySelector('.cm-faixas')?.getBoundingClientRect(), limite = !frente && pe && innerWidth > pe.width - 1 ? (pe.height ? pe.top : document.querySelector('.cm-nav')?.getBoundingClientRect().top ?? innerHeight) : innerHeight, fixo = (e) => { for (let x = e; x; x = pai(x)) if (x.matches?.('.cm-nav, .cm-faixas')) return true; return false; };
  const vistos = new Set(), poe = (x) => { if (!vistos.has(x)) { vistos.add(x); R.push(x); } };
  for (const e of todos('*')) {
    const tag = e.tagName; if (/^(STYLE|SCRIPT|OPTION|HEAD|META|LINK|TITLE)$/.test(tag) || e.closest('svg, canvas, .girando')) continue; if (!vis(e) || !dentro(e)) continue; const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    let rola = false; for (let x = pai(e); x; x = pai(x)) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { rola = true; break; } }
    if (!rola && s.position !== 'fixed' && (r.right > W + 1.5 || r.left < -1.5) && r.width < W * 2) poe('para fora: ' + nome(e));
    if (/^(BUTTON|A|SUMMARY|SELECT)$/.test(tag) && !e.disabled && !e.closest('[inert]') && r.width > 2) { const linha = s.display === 'inline'; const a = Math.max(r.height, 0), l = r.width; if (!linha && (a < 47.4 || l < 43.4)) { const b = getComputedStyle(e, '::before'), t = getComputedStyle(e, '::after'), ext = [b, t].some((z) => z.content !== 'none' && z.position === 'absolute' && parseFloat(z.height) >= 47.4); if (!ext) poe('alvo: ' + nome(e) + ' ' + Math.round(l) + 'x' + Math.round(a) + ' .' + (e.getAttribute('class') ?? tag)); } }
    const texto = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!texto) continue;
    const corta = /hidden|clip/.test(s.overflowX + s.overflowY), oculto = r.width <= 2 || /rect\\(0/.test(s.clip); const folga = e.querySelector('button') || e.closest('.aviso') ? 10 : 0; if (!oculto && (corta ? e.scrollWidth > e.clientWidth + 1.5 + folga || e.scrollHeight > e.clientHeight + 3 : s.display !== 'inline' && e.scrollWidth > e.clientWidth + 2 + folga)) poe('cortado: ' + nome(e) + ' .' + (e.getAttribute('class') ?? tag) + ' ' + e.scrollWidth + '>' + e.clientWidth);
    if (oculto || !dentro(e) || e.closest(':disabled, [aria-disabled=true], .desligado')) continue; const px = parseFloat(s.fontSize), cl = '.' + (e.getAttribute('class') ?? (e.parentElement?.getAttribute('class') ?? '') + ' ' + tag); if (px < (e.getRootNode().host?.matches('.modos-tela') ? 10.9 : 11.9)) poe('miúdo: ' + nome(e) + ' ' + px.toFixed(1) + ' ' + cl);
    const g = document.createRange(); g.selectNodeContents([...e.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())); const q = g.getClientRects()[0]; if (q && q.bottom > limite && !fixo(e)) continue; if (!q || q.width <= 3 || q.height <= 5) continue;
    const livre = [[.02, .1], [.98, .1], [.5, .5], [.02, .9], [.98, .9]].every(([a, b]) => { const cx = q.left + q.width * a, cy = q.top + q.height * b; if (cy < 0 || cy >= innerHeight || cx < 0 || cx >= W) return false; let x = document.elementFromPoint(cx, cy); while (x?.shadowRoot) { const y = x.shadowRoot.elementFromPoint(cx, cy); if (!y || y === x) break; x = y; } return x && (x === e || e.contains(x) || x.contains(e)); });
    if (livre && !e.getRootNode().host?.matches('.modos-tela')) textos.push({ n: nome(e), cl, cor: s.color, x: q.left, y: q.top, w: q.width, h: q.height, grande: px >= 24 || (px >= 18.6 && +s.fontWeight >= 700) });
  }
  return { R, textos }; })()`;
/** Imita a letra ampliada do Android: aumenta os tamanhos do documento e avisa os módulos. */
const LETRA = (z) => `(() => { const z = ${z}; const anda = (rs) => { for (const r of rs) { if (r.cssRules) anda(r.cssRules); const s = r.style; if (!s || s.__z) continue; s.__z = 1; for (const k of [...s]) { if (k === 'font-size' || /^--fs/.test(k)) { const v = s.getPropertyValue(k); if (/px|vw/.test(v)) s.setProperty(k, 'calc((' + v + ') * ' + z + ')', s.getPropertyPriority(k)); } } } }; for (const f of document.styleSheets) try { anda(f.cssRules); } catch {} document.documentElement.style.fontSize = 16 * z + 'px'; ${N.RAIZES} for (const l of todos('.lz')) l.className = 'lz lz' + (z === 1.15 ? 115 : 130); })()`;
/** Contraste medido na imagem: fotografa a tela sem as letras e compara a cor do texto com o que está atrás dele. */
const SEM_LETRA = '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; transition: none !important; caret-color: transparent !important; text-shadow: none !important; } svg { visibility: hidden !important; }';
exports.contraste = async (p, aux, textos) => {
  await p.evaluate(`(() => { ${N.RAIZES} for (const r of raizes()) { const e = document.createElement('style'); e.className = 'sem-letra'; e.textContent = ${JSON.stringify(SEM_LETRA)}; (r.head ?? r).append(e); } })()`);
  const png = (await p.screenshot()).toString('base64'); await p.evaluate(`(() => { ${N.RAIZES} todos('.sem-letra').forEach((e) => e.remove()); })()`);
  return aux.evaluate(async ({ png, textos }) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const lum = (r, v, b) => { const f = [r, v, b].map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, out = [], t = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    for (const x of textos) { const X = Math.max(0, x.x | 0), Y = Math.max(0, x.y | 0), W = Math.min(i.width - X, Math.ceil(x.w)), H = Math.min(i.height - Y, Math.ceil(x.h)); if (W < 2 || H < 3) continue; t.clearRect(0, 0, 1, 1); t.fillStyle = x.cor; t.fillRect(0, 0, 1, 1); const f = t.getImageData(0, 0, 1, 1).data; if (f[3] < 40) continue; const lf = lum(f[0], f[1], f[2]), d = g.getImageData(X, Y, W, H).data, rs = []; for (let k = 0; k < d.length; k += 4 * 3) { const l = lum(d[k], d[k + 1], d[k + 2]); rs.push((Math.max(l, lf) + .05) / (Math.min(l, lf) + .05)); } rs.sort((a, b) => a - b); const q = rs[Math.floor(rs.length * .15)]; if (q < (x.grande ? 2.95 : 4.4)) out.push({ ...x, q }); }
    return out; }, { png, textos });
};
exports.CONFERE = CONFERE; exports.LETRA = LETRA;
if (require.main === module) (async () => {
  const s = await N.servir(), b = await chromium.launch(), ruins = new Map(), fotos = {}; let n = 0; const J = VS.flatMap((v) => [0, 1].map((k) => ({ v, lista: TELAS.filter((t) => !SO || t.includes(SO)).filter((_, i) => i % 2 === k) }))); if (tem('comparar')) J.push(...[0, 1].map((k) => ({ v: 'mf', lista: TELAS.filter((t, i) => i % 2 === k) })));
  await Promise.all([0, 1, 2, 3].map(async () => { while (J.length) {
    const { v, lista } = J.shift(), p = await N.abrir(b, s.address().port, { w: W, h: H, luz: LUZ, guardar: tem('vazio') ? {} : N.DADOS, antes: N.COMO_APK, modos: { modo: MO[v], versao: { [MO[v]]: v }, identidade: ID } }); await p.waitForTimeout(3500); const aux = await b.newPage();
    for (const t of lista) { const chave = `${v} ${t}`; try {
      const [f, ...ps] = t.split('>'); await N.irPara(p, f); for (const x of ps) await exports.tocar(p, x); await p.waitForTimeout(250); if (Z !== 1) { await p.evaluate(LETRA(Z)); await p.waitForTimeout(150); }
      n++; const { R, textos } = await p.evaluate(CONFERE), poe = (q) => ruins.set(q, [...(ruins.get(q) ?? []), chave]); for (const x of R) poe(x.replace(/\d+/g, '9')); const alto = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (const x of await exports.contraste(p, aux, textos)) poe(`contraste ${x.cl.slice(0, 60)} (${v}) ${x.q.toFixed(1)} "${x.n.replace(/\d+/g, '9')}"`);
      if (!(await p.locator('.folha, .dialogo').count())) for (let y = H * 0.55; y < Math.min(alto + H * 0.4, H * 6); y += H * 0.55) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); const r = await p.evaluate(CONFERE); for (const x of await exports.contraste(p, aux, r.textos)) poe(`contraste ${x.cl.slice(0, 60)} (${v}) ${x.q.toFixed(1)} "${x.n.replace(/\d+/g, '9')}"`); }
      if (tem('fotos')) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(60); } if (tem('fotos')) fotos[chave] = await p.screenshot({ path: SAIDA ? path.join(SAIDA, `${chave.replace(/[^\p{L}\p{N}]+/gu, '-')}-${ID}-${LUZ}.png`) : undefined });
      await exports.fechar(p);
    } catch (e) { ruins.set(`falhou: ${e.message.split('\n')[0].slice(0, 110)}`, [...(ruins.get(`falhou: ${e.message.split('\n')[0].slice(0, 110)}`) ?? []), chave]); await exports.fechar(p).catch(() => {}); } }
    for (const e of new Set(p.erros)) ruins.set(`erro: ${e}`, [v]); await p.context().close();
  } }));
  for (const [x, onde] of [...ruins].sort()) console.log(`${x}  [${onde.length}] ${onde.slice(0, 3).join(' | ')}`);
  console.log(`${n} telas (${ID}, ${LUZ}, letra ${Z}, ${W}x${H}), ${ruins.size} achados`); await b.close(); s.close(); process.exit(ruins.size ? 1 : 0);
})();
