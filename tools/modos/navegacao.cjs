/**
 * Percorre o aplicativo no Chromium com o tema Modos: todas as funções abrem, o Voltar volta, a leitura, a pausa, a gravação,
 * o salvar, a persistência e os 11 temas de sempre. Uso: npm run build && node tools/modos/navegacao.cjs [grupo]
 */
const { chromium } = require('playwright'), N = require('./navegador.cjs');
let falhas = 0, n = 0; const T = (nome, v, x = '') => { n++; if (!v) { falhas++; console.log('FALHOU', nome, String(x).slice(0, 300)); } };
/** Tudo o que se faz dentro do Shadow DOM do modo. */
const R = (p, f, a) => p.evaluate(`(async (a) => { const r = document.querySelector('.modos-tela')?.shadowRoot, q = (x) => r?.querySelector(x), qs = (x) => [...(r?.querySelectorAll(x) ?? [])], espera = (t) => new Promise((k) => setTimeout(k, t)); return (${f})({ r, q, qs, espera, a }); })(${JSON.stringify(a ?? null)})`);
const noModo = (p) => p.evaluate(() => !!document.querySelector('.modos-tela') && !document.querySelector('.mf-nav'));
/** O botão Voltar do Android, como o app o recebe. */
const voltar = async (p) => { await p.evaluate(() => window.__voltar()); await p.waitForTimeout(140); };
/** Imita o Android só para o botão Voltar: a página acha que está no APK e o ouvinte fica guardado. */
const COMO_APK = () => { const ouv = []; window.__voltar = () => ouv.forEach((f) => f({ canGoBack: true }));
  window.androidBridge = { postMessage: () => {} };
  window.Capacitor = { PluginHeaders: [{ name: 'App', methods: [{ name: 'addListener' }, { name: 'removeListener' }, { name: 'exitApp', rtype: 'promise' }] }],
    nativeCallback: (pl, m, o, cb) => { if (m === 'addListener' && o.eventName === 'backButton') ouv.push(cb); return Promise.resolve('1'); }, nativePromise: () => Promise.resolve({}) }; };
const abrir = async (b, porta, x = {}) => { const p = await N.abrir(b, porta, { ...x, antes: COMO_APK }); await p.waitForTimeout(x.espera ?? 900); return p; };

const G = {
  async funcoes(b, porta) {
    const p = await abrir(b, porta, { leituras: { ...N.LEITURAS, pBaixa: '40', pAlta: '215', tSuccao: '16', tLiquido: '34' }, vivo: false, modos: { modo: 'eng' } });
    const lista = await R(p, async ({ q, qs, espera }) => { q('.e-busca').click(); await espera(150); return qs('.fo-item').map((x) => x.textContent); }); T('busca lista as 39 funções', lista.length === 39, lista.length);
    await voltar(p); T('Voltar fecha a busca sem sair do modo', await R(p, ({ q }) => !q('.fo')) && await noModo(p));
    for (const nome of lista) {
      await R(p, async ({ q, qs, espera, a }) => { q('.e-busca').click(); await espera(60); qs('.fo-item').find((x) => x.textContent === a).click(); }, nome); await p.waitForTimeout(260);
      const e = await p.evaluate(() => ({ modo: !!document.querySelector('.modos-tela'), folha: document.querySelector('.folha h2')?.textContent ?? null, titulo: document.querySelector('.mf-topo h1')?.textContent ?? null, txt: document.querySelector('main')?.textContent.length ?? 0 }));
      T(`${nome}: abre alguma coisa`, e.folha || (!e.modo && e.titulo && e.txt > 20), JSON.stringify(e)); await voltar(p); T(`${nome}: Voltar devolve ao modo`, await noModo(p) && await p.evaluate(() => !document.querySelector('.folha')), nome);
    }
    T('nenhum erro de página nas funções', p.erros.length === 0, p.erros.join(' | ')); await p.context().close();
  },
  async voltar(b, porta) {
    const p = await abrir(b, porta, { vivo: false });
    await R(p, async ({ q, espera }) => { q('.mo-m').click(); await espera(80); }); T('menu abre', await R(p, ({ q }) => !!q('.mo-lista'))); await voltar(p); T('Voltar fecha o menu', await R(p, ({ q }) => !q('.mo-lista')) && await noModo(p));
    await R(p, async ({ q, espera }) => { q('.jan').click(); await espera(80); }); await voltar(p); T('Voltar fecha o detalhe', await R(p, ({ q }) => !q('.fo')));
    for (const aba of ['Medir', 'Ferramentas', 'Serviços']) { await R(p, async ({ q, qs, espera, a }) => { q('.mo-m').click(); await espera(60); qs('.qt-atal button').find((x) => x.textContent === a).click(); }, aba); await p.waitForTimeout(200); T(`menu leva a ${aba}`, await p.evaluate(() => document.querySelector('.mf-nav [aria-current]')?.textContent) === aba); T(`barra de baixo inteira em ${aba}`, await p.evaluate(() => { const b = [...document.querySelectorAll('.mf-nav button')], y = b[0].getBoundingClientRect().top; return b.length === 5 && b.every((x) => Math.abs(x.getBoundingClientRect().top - y) < 1 && [...x.children].every((c) => c.scrollWidth <= x.clientWidth)); })); await voltar(p); T(`Voltar de ${aba} vai ao modo`, await noModo(p)); }
    await R(p, async ({ q, qs, espera }) => { q('.mo-m').click(); await espera(60); qs('.qt-atal button')[3].click(); }); await p.waitForTimeout(200); await p.click('.mf-linha:has-text("Aparência")'); await p.waitForTimeout(200);
    T('Aparência mostra identidade e animação', await p.locator('text=Identidade dos modos').count() === 1 && await p.locator('.tema-opcao').count() === 15);
    for (const [nome, id] of [['Supervisório', 'sup'], ['Atendimento', 'aten'], ['Engenharia', 'eng'], ['Instrumentação', 'inst']]) { await p.locator('.tema-opcao', { hasText: nome }).click(); await p.waitForTimeout(80); T(`botão ${nome} escolhe o modo`, await p.evaluate(() => document.documentElement.dataset.modos) === id && await p.locator('.tema-opcao.ativo').count() === 1 && await p.locator('.tema-opcao.ativo', { hasText: nome }).count() === 1); }
    await p.click('.chip:text-is("De cada modo")'); T('identidade trocada em Ajustes', await p.evaluate(() => document.documentElement.dataset.identidade) === 'propria');
    await voltar(p); await voltar(p); T('dois Voltar: Ajustes e depois o modo', await noModo(p)); T('o modo já está na identidade nova', await R(p, ({ q }) => !!q('.qt-propria')));
    await voltar(p); T('na casa, o 1º Voltar só avisa', await p.evaluate(() => /sair/i.test(document.body.textContent)) && await noModo(p)); T('nenhum erro de página no Voltar', p.erros.length === 0, p.erros.join(' | ')); await p.context().close();
  },
  async leitura(b, porta) {
    const p = await abrir(b, porta, { espera: 4200 }), num = () => R(p, ({ qs }) => qs('.a-p strong').map((x) => x.textContent).join('/'));
    T('manifold conectou sozinho e está ao vivo', await R(p, ({ q }) => /Modo de teste/.test(q('.aviso').textContent)), await R(p, ({ q }) => q('.aviso').textContent)); const a = await num(); await p.waitForTimeout(2300); const c = await num(); T('a leitura anda', a !== c, `${a} ${c}`);
    await R(p, ({ qs }) => qs('.a-acoes button')[0].click()); await p.waitForTimeout(300); const d = await num(); await p.waitForTimeout(2300); T('Parar congela a tela', await num() === d); T('e diz que está parada', await R(p, ({ q }) => /Parada às/.test(q('.aviso').textContent)));
    const g1 = await R(p, ({ q }) => q('.qt-grav')?.textContent); await p.waitForTimeout(1300); const g2 = await R(p, ({ q }) => q('.qt-grav')?.textContent); T('a gravação continua com a tela parada', g1 && g2 && g1 !== g2, `${g1} ${g2}`);
    await R(p, async ({ q, espera }) => { q('.mo-m').click(); await espera(60); q('.qt-m[data-modo=eng]').click(); }); await p.waitForTimeout(500); T('a pausa vale no outro modo', await R(p, ({ q }) => q('.e-parar').textContent === 'Ler')); await R(p, ({ q }) => q('.e-parar').click()); await p.waitForTimeout(2500);
    // As outras telas mostram os mesmos números, com a mesma conexão.
    await R(p, ({ q }) => q('.e-parar').click()); await p.waitForTimeout(300);
    const sa = await R(p, ({ qs }) => qs('.e-te strong')[0].textContent.replace(/[^\d,−]/g, '')); await R(p, async ({ q, qs, espera }) => { q('.mo-m').click(); await espera(60); qs('.qt-atal button')[0].click(); }); await p.waitForTimeout(400); const med = await p.evaluate(() => document.querySelector('main').textContent); T('Medir mostra o mesmo SA que o modo', med.includes(sa), sa);
    await p.evaluate(() => [...document.querySelectorAll('.mf-nav button')][0].click()); await p.waitForTimeout(300); T('a primeira aba tem o nome do modo e volta a ele', await noModo(p));
    await R(p, ({ q }) => q('.qt-grav').click()); await p.waitForTimeout(300); T('o tempo de gravação abre a gravação', await p.evaluate(() => document.querySelector('.mf-topo h1').textContent) === 'Gravando agora'); await p.click('.mf-encerrar'); await p.waitForTimeout(300);
    T('Encerrar pergunta antes', await p.locator('.folha, .dialogo').count() > 0); T('nenhum erro de página na leitura', p.erros.length === 0, p.erros.join(' | ')); await p.context().close();
  },
  async persistencia(b, porta) {
    const p = await abrir(b, porta, { vivo: false, leituras: { ...N.LEITURAS, pBaixa: '40', pAlta: '215', tSuccao: '16', tLiquido: '34' } }); await R(p, async ({ q, qs, espera }) => { q('.mo-m').click(); await espera(60); q('.qt-m[data-modo=sup]').click(); await espera(300); qs('.mo-v button')[1].click(); }); await p.waitForTimeout(200);
    const ant = await p.evaluate(() => ({ ...localStorage })); await p.reload(); await p.waitForTimeout(900); T('modo e versão voltam depois de fechar', await R(p, ({ q }) => q('.qt').dataset.modo === 'sup' && !!q('.pc'))); T('as leituras digitadas continuam', await R(p, ({ q }) => /40,0/.test(q('.pc').textContent)));
    // Troca para cada tema antigo e volta: nada do atendimento, da configuração nem das escolhas muda.
    const temas = ['auto', 'claro', 'escuro', 'clean', 'clean-escuro', 'futuro', 'new', 'manifold', 'hud-ciclo', 'hud-arco', 'hud-painel'];
    for (const t of temas) { await p.evaluate((t) => localStorage.setItem('refrigeracao.tema.v1', t), t); await p.reload(); await p.waitForTimeout(350); const r = await p.evaluate(() => ({ modo: !!document.querySelector('.modos-tela') || 'modos' in document.documentElement.dataset || 'identidade' in document.documentElement.dataset, nav: !!document.querySelector('.nav-inferior, .mf-nav'), css: [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => /Archivo/.test(r.cssText)); } catch { return false; } }) })); T(`tema ${t}: abre sem nada do Modos`, !r.modo && r.nav && !r.css, JSON.stringify(r)); }
    await p.evaluate(() => localStorage.setItem('refrigeracao.tema.v1', 'modos')); await p.reload(); await p.waitForTimeout(800); const dep = await p.evaluate(() => ({ ...localStorage })); for (const k of ['refrigeracao.andamento.v1', 'refrigeracao.config.v1', 'refrigeracao.modos.v1']) T(`${k} intacto depois de passar pelos 11 temas`, ant[k] === dep[k], `${ant[k]} → ${dep[k]}`);
    T('nenhum erro de página na persistência', p.erros.length === 0, p.erros.join(' | ')); await p.context().close();
  },
  async semSinal(b, porta) {
    const p = await abrir(b, porta, { espera: 4200, modos: { modo: 'sup' } }); T('ventiladores giram com leitura ao vivo', await R(p, ({ r }) => r.querySelectorAll('.gira').length === 3 && r.querySelector('.gira').getAnimations()[0].playState === 'running'));
    await p.waitForTimeout(4500); T('e descansam depois de 6 s', await R(p, ({ r }) => r.querySelector('.gira').getAnimations()[0].playState === 'paused')); const a = await R(p, ({ qs }) => q('.baixa .m2-v').textContent); await p.waitForTimeout(2300); T('com a leitura andando', a !== await R(p, ({ qs }) => q('.baixa .m2-v').textContent), a);
    await R(p, async ({ q, espera }) => { q('.aviso').click(); }); await p.waitForTimeout(300); T('o aviso abre os instrumentos', await p.evaluate(() => document.querySelector('.mf-topo h1').textContent) === 'Instrumentos'); await p.locator('button:has-text("Manifold")').first().click(); await p.waitForTimeout(500); await voltar(p);
    const t = await R(p, ({ q }) => q('.aviso').textContent); T('desconectado, o modo diz que as leituras não são ao vivo', /digitadas|Sem sinal/.test(t), t); T('nenhum erro de página sem sinal', p.erros.length === 0, p.erros.join(' | ')); await p.context().close();
  },
};
(async () => { const s = await N.servir(), b = await chromium.launch(), so = process.argv[2]?.split(','); await Promise.all(Object.entries(G).filter(([k]) => !so || so.includes(k)).map(([k, f]) => f(b, s.address().port).catch((e) => T(`exceção em ${k}`, false, e.message)))); console.log(`${n} verificações, ${falhas} falhas`); await b.close(); s.close(); process.exit(falhas ? 1 : 0); })();
