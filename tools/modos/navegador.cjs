/** Peças comuns das conferências do tema Modos no Chromium: serve o dist/, liga os instrumentos de teste e escolhe tema e modo. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const DIST = process.env.MODOS_DIST ?? path.resolve(__dirname, '../../dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png' };
exports.servir = (raiz = DIST) => new Promise((ok) => { const s = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(raiz, 'index.html'); r.setHeader('content-type', MIME[path.extname(f)] ?? 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0, () => ok(s)); });
/** Leituras que entram digitadas; as do manifold de teste passam por cima quando ele conecta. */
exports.LEITURAS = { tSaidaEvap: '3', tDescarga: '92', tArRetorno: '4', tArCondensador: '28' };
exports.abrir = async (b, porta, { tema = 'modos', modos = {}, luz = 'claro', vivo = true, leituras = exports.LEITURAS, cfg = {}, guardar = {}, w = 360, h = 780, dpr = 1, safe = [32, 15], antes, cel = 'light', hora } = {}) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, serviceWorkers: 'block', locale: 'pt-BR', colorScheme: cel });
  await c.addInitScript(({ tema, modos, luz, vivo, leituras, cfg, guardar }) => {
    if (localStorage.getItem('__pronto')) return; localStorage.setItem('__pronto', '1');
    const g = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    g('refrigeracao.tema.v1', tema); g('refrigeracao.manifold-luz.v1', luz); g('refrigeracao.modos.v1', modos);
    if (vivo) { g('refrigeracao.modoTesteInstrumentos', '1'); g('refrigeracao.manifold.v1', 'C7:EA:11:28:8D:29'); }
    g('refrigeracao.config.v1', { fluido: 'R404A', perfil: 'camara_resfriados', compressor: 'hermetico_refrig', ...cfg });
    g('refrigeracao.andamento.v1', { leituras, estatica: { pressao: '', temperatura: '' }, atendimentoId: null });
    for (const [k, v] of Object.entries(guardar)) g(k, v);
  }, { tema, modos, luz, vivo, leituras, cfg, guardar });
  if (antes) await c.addInitScript(antes);
  const p = await c.newPage(); if (hora) await p.clock.setFixedTime(new Date(hora)); p.erros = []; p.on('pageerror', (e) => p.erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) p.erros.push(m.text()); });
  await p.goto(`http://localhost:${porta}/`);
  if (safe) await p.evaluate(([a, z]) => { document.documentElement.style.setProperty('--st', `${a}px`); document.documentElement.style.setProperty('--sb', `${z}px`); }, safe);
  return p;
};
/** Raízes da página: o documento e as telas isoladas (a do modo e as duas pontas da moldura). */
exports.RAIZES = `const raizes = () => [document, ...[...document.querySelectorAll('.modos-tela,.moldura')].map((e) => e.shadowRoot).filter(Boolean)], acha = (s) => { for (const r of raizes()) { const e = r.querySelector(s); if (e) return e; } return null; }, todos = (s) => raizes().flatMap((r) => [...r.querySelectorAll(s)]);`;
/** Vai a qualquer função pela busca do próprio modo, de onde a pessoa estiver. */
exports.irPara = async (p, nome) => {
  await p.evaluate(`(async () => { ${exports.RAIZES} const b = acha('.a-bt') ?? acha('.d-centro1') ?? acha('.e-busca') ?? todos('.nv2 button,.c-rail button').find((x) => /Funções/.test(x.textContent)) ?? todos('.i-pe button,.i2-pe button,.h-pe button,.h-pn button').find((x) => /funções/i.test(x.textContent + (x.getAttribute('aria-label') ?? ''))); if (b) b.click(); else { for (let k = 0; k < 5 && !acha('.a-bt') && !acha('.d-centro1'); k++) { acha('.cb-volta')?.click(); await new Promise((k) => setTimeout(k, 250)); } (acha('.a-bt') ?? acha('.d-centro1')).click(); } for (let i = 0; i < 40; i++) { const x = todos('.fo-item').find((y) => y.textContent === ${JSON.stringify(nome)}); if (x) { x.click(); return; } await new Promise((k) => setTimeout(k, 50)); } throw new Error('função não encontrada: ' + ${JSON.stringify(nome)}); })()`);
  await p.waitForTimeout(450);
};
/** Atendimentos, agenda e cadastro de mentira (nomes e endereços inventados), para ver as telas com conteúdo. */
exports.DADOS = (() => {
  const h = new Date(), iso = (d, hh = 9) => { const x = new Date(h); x.setDate(x.getDate() - d); x.setHours(hh, 20, 0, 0); return x.toISOString(); }, dia = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
  const ctx = { fluido: 'R404A', perfil: 'camara_resfriados', altitude: '0', unidade: 'psig' }, at = (id, d, local, normal, sa, sr, falha, eq) => ({ id, criado: iso(d), atualizado: iso(d, 10), local, obs: '', contexto: ctx, leituras: { pBaixa: '42', pAlta: '249', tSuccao: '-5', tLiquido: '35' }, estatica: { pressao: '', temperatura: '' }, resumo: { sa, rotuloSA: 'SA do evaporador', sr, falha, normal }, resumoEstatica: null, equipamentoId: eq });
  const eq = (id, clienteId, local, marca, modelo, serie) => ({ id, clienteId, local, marca, modelo, serie, perfil: 'camara_resfriados', fluido: 'R404A', cargaG: 2400, tensao: '220 V tri', capacidade: 12000, capacidadeUnidade: 'btuh', obs: '', criado: iso(90), atualizado: iso(2) });
  const vis = (id, ordem, cliente, servico, hora, chegada, saida) => ({ id, dia, ordem, cliente, endereco: 'Rua de Exemplo, 100', servico, hora, obs: '', chegada, saida, criado: iso(3), atualizado: iso(1) });
  return {
    'refrigeracao.atendimentos.v1': [at('a1', 1, 'Padaria de Exemplo, câmara', false, 15.8, 1.2, 'Falta de fluido', 'e1'), at('a2', 4, 'Mercado de Exemplo', true, 5.1, 4.8, null, 'e2'), at('a3', 40, 'Padaria de Exemplo, câmara', true, 5.4, 4.2, null, 'e1')],
    'refrigeracao.agenda.v1': [vis('v1', 1, 'Padaria de Exemplo', 'Preventiva da câmara', '08:30', iso(0, 8), iso(0, 9)), vis('v2', 2, 'Mercado de Exemplo', 'Não gela', '10:30', null, null)],
    'refrigeracao.cadastro.v1': { clientes: [{ id: 'c1', nome: 'Padaria de Exemplo', telefone: '', endereco: 'Rua de Exemplo, 100', criado: iso(90), atualizado: iso(2) }], equipamentos: [eq('e1', 'c1', 'Câmara de resfriados', 'Marca A', 'UC-12', 'S-0001'), eq('e2', null, 'Balcão refrigerado', 'Marca B', 'BR-3', 'S-0002')] },
  };
})();
/** Imita o Android só para o botão Voltar: a página acha que está no APK e o ouvinte fica guardado. */
exports.COMO_APK = () => { const ouv = []; window.__voltar = () => ouv.forEach((f) => f({ canGoBack: true }));
  window.androidBridge = { postMessage: () => {} };
  window.Capacitor = { PluginHeaders: [{ name: 'App', methods: [{ name: 'addListener' }, { name: 'removeListener' }, { name: 'exitApp', rtype: 'promise' }] }],
    nativeCallback: (pl, m, o, cb) => { if (m === 'addListener' && o.eventName === 'backButton') ouv.push(cb); return Promise.resolve('1'); }, nativePromise: () => Promise.resolve({}) }; };
