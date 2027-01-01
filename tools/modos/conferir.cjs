/**
 * Confere os cinco modos no Chromium: texto cortado ou sobreposto e área de toque, em todas as combinações.
 * Usa o conferidor do Refrigeração Lab. Uso: npm run build && node tools/modos/conferir.cjs [rapido|vivo|vazio|capilar|bar]
 */
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), path = require('node:path'), N = require('./navegador.cjs');
const CONF = buildSync({ entryPoints: [path.resolve(__dirname, '../../docs/redesign-visual/lab/web/conferidor.ts')], bundle: true, write: false, format: 'iife', globalName: 'Conf', target: 'chrome120' }).outputFiles[0].text;
const CAMPO = '^(parar|ler|medir|voltar a ler|ver resultado|funções|buscar|ciente|entender)\\b';
const V = [['inst', 'a1'], ['inst', 'a2'], ['sup', 'c2'], ['sup', 'c1'], ['aten', 'd'], ['eng', 'e'], ['foco', 'i2'], ['foco', 'i1'], ['sup', 'h']], rapido = process.argv[2] === 'rapido';
const TAM = rapido ? [[360, 780]] : [[360, 780], [412, 915], [780, 360]], LETRAS = rapido ? [1.15] : [1, 1.15, 1.3], CASOS = { vivo: {}, vazio: { vivo: false, leituras: {} }, ...(rapido ? {} : { capilar: { cfg: { perfil: 'ac_capilar', fluido: 'R410A', unidade: 'kPa' } }, bar: { cfg: { unidade: 'bar' } } }) };
(async () => {
  const s = await N.servir(), b = await chromium.launch(), J = [], ruins = [], alvos = new Map(); let n = 0;
  for (const [caso, x] of Object.entries(CASOS).filter(([k]) => rapido || !process.argv[2] || k === process.argv[2])) for (const [w, h] of TAM) for (const z of LETRAS) J.push({ caso, x, w, h, z });
  await Promise.all([0, 1, 2, 3].map(async () => { while (J.length) {
    const { caso, x, w, h, z } = J.shift(), p = await N.abrir(b, s.address().port, { ...x, w, h, modos: {}, luz: 'claro' });
    await p.waitForTimeout(x.vivo === false ? 700 : 3300); await p.addScriptTag({ content: CONF + ';window.Conf=Conf' });
    for (const [m, v] of V) for (const id of ['uni', 'propria']) for (const luz of ['claro', 'escuro']) {
      // Troca pelo próprio menu guardado; a letra ampliada pelo Android é imitada pela classe de desenho.
      const r = await p.evaluate(async ({ m, v, id, luz, z, CAMPO }) => {
        const raiz = document.querySelector('.modos-tela').shadowRoot, espera = (t) => new Promise((k) => setTimeout(k, t)), q = (x) => raiz.querySelector(x), qs = (x) => [...raiz.querySelectorAll(x)];
        const clica = async (x, t) => { qs(x).find((y) => y.textContent.startsWith(t))?.click(); await espera(20); };
        if (q('.qt').dataset.modo !== m || !q(`.qt-${id}`) || q('.qt').dataset.luz !== luz) { q('.mo-m').click(); await espera(30); await clica('.qt-op button', id === 'uni' ? 'Unificada' : 'De cada'); await clica('.qt-op button', luz === 'claro' ? 'Claro' : 'Escuro'); q(`.qt-m[data-modo=${m}]`).click(); await espera(40); }
        await clica('.mo-v button', { a1: 'Analógico', a2: 'Digital', c1: 'Clássico', c2: 'Avançado', h: '3D', i1: 'Mínimo', i2: 'Grande' }[v] ?? '\u0000');
        if (!q('style[data-z]')) { const e = document.createElement('style'); e.dataset.z = '1'; e.textContent = '.lz{--tz:1 !important}'; raiz.append(e); }
        const lz = q('.lz'); lz.className = `lz lz${z === 1 ? 100 : z === 1.15 ? 115 : 130}`; await espera(650); lz.className = `lz lz${z === 1 ? 100 : z === 1.15 ? 115 : 130}`; await espera(60);
        return { ...window.Conf.conferir(lz, new RegExp(CAMPO, 'i')), largo: lz.scrollWidth > innerWidth };
      }, { m, v, id, luz, z, CAMPO });
      n++; if (r.sobrepostos.length || r.cortados.length || r.largo) ruins.push(`${v} ${id} ${luz} ${w}x${h} ${z} ${caso}: S ${r.sobrepostos.slice(0, 2).join(' | ')} C ${r.cortados.slice(0, 2).join(' | ')}${r.largo ? ' LARGO' : ''}`);
      for (const a of r.alvos) alvos.set(`${v} ${a.replace(/: .*/, '')}`, a);
    }
    if (p.erros.length) ruins.push(`erro na página: ${p.erros[0]}`); await p.context().close();
  } }));
  for (const x of ruins) console.log(x); for (const a of alvos.entries()) console.log('alvo', ...a);
  console.log(`${n} telas, ${ruins.length} com defeito, ${alvos.size} alvos pequenos`); await b.close(); s.close(); process.exit(ruins.length || alvos.size ? 1 : 0);
})();
