/** Testes das contas, com séries de resultado conhecido. Uso: node docs/redesign-visual/lab/web/testes.mjs */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const usa = async (f) => { const r = await build({ entryPoints: [fileURLToPath(new URL(f, import.meta.url))], bundle: true, write: false, format: 'esm', target: 'es2022' }); return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); };
const R = await usa('resultado.ts'), C = await usa('relogio.ts');
let n = 0; const t = (nome, f) => { f(); n++; console.log('ok', nome); };
const P = 1000 / 120, us = (k, p = P) => Array.from({ length: k }, (_, i) => Math.round(i * p * 1000)), perto = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const serie = (id, tt, v = tt.map(() => 1)) => ({ id, un: '', conf: 'medida', t: tt, v });

t('120 por segundo sem perda', () => { const c = R.cadencia(us(1201), 1e7, P); assert.equal(c.perdidos, 0); perto(c.p50, P, 0.01); assert.equal(c.pausas, 0); });
t('dois quadros faltando no movimento são dois perdidos', () => { const x = us(1200).filter((_, i) => i !== 500 && i !== 501); const c = R.cadencia(x, 1e7, P); assert.equal(c.perdidos, 2); perto(c.pior, 3 * P, 0.01); });
t('conteúdo a 30 por segundo não é perda', () => assert.equal(R.cadencia(us(300, 1000 / 30), 1e7, P).perdidos, 0));
t('tela parada é pausa, não perda', () => { const x = [...us(60), ...us(60).map((v) => v + 3e6)]; const c = R.cadencia(x, 4e6, P); assert.equal(c.perdidos, 0); assert.equal(c.pausas, 1); perto(c.pior, P, 0.01); });
t('sem taxa da tela, perda fica sem valor', () => assert.equal(R.cadencia(us(200), 2e6, null).perdidos, null));
t('percentil só com amostras suficientes', () => { assert.equal(R.dist([1, 2, 3]).p95, null); assert.equal(R.dist(Array(50).fill(1)).p99, null); assert.equal(R.dist(Array.from({ length: 100 }, (_, i) => i + 1)).p99, 99); });
t('só entra o que está no intervalo', () => { const r = R.resumir([serie('apresentado', [-50, ...us(120), 2e6]), serie('tela.taxa', [10], [120])], 1e6); assert.equal(r.cobertura.apresentado, 120); });
t('todas as fontes usam o mesmo corte', () => { const x = us(400).map((v) => v - 1e6); const r = R.resumir(['pagina.quadro', 'janela.total', 'apresentado', 'vsync'].map((i) => serie(i, x)), 1e6); assert.equal(new Set(Object.values(r.cobertura)).size, 1); });
t('ausência é null, nunca zero', () => { const r = R.resumir([], 1e6); for (const [k, v] of Object.entries(r)) if (k !== 'cobertura' && k !== 'perdidas') assert.equal(v, null, k); });
t('potência e energia conhecidas', () => { const x = Array.from({ length: 40 }, (_, i) => i * 250000); const e = R.energia({ t: x, v: x.map(() => -500000) }, { t: [0], v: [4000] }, 1e7); perto(e.w, 2); perto(e.mwh, 2 * 10 / 3.6, 1e-6); });
t('corrente com poucas leituras não vira consumo', () => assert.equal(R.energia({ t: [0, 1e6], v: [1, 1] }, { t: [0], v: [4000] }, 1e7), null));
t('CPU pela diferença dentro do trecho', () => perto(R.resumir([serie('cpu.lab', [0, 1e6, 2e6], [100, 400, 700])], 2e6).cpuPct, 30));
t('engasgos por tipo', () => assert.deepEqual(R.resumir([serie('engasgo', [1, 2, 3, 4], [0, 2, 1, 6])], 10).engasgos, { quadros: 4, doApp: 2, doCompositor: 1, outros: 1, horaAproximada: 0 }));
t('três repetições: faixas', () => { const f = R.faixa; assert.equal(R.comparar(f([1, 2, 3]), f([2.5, 4, 5])), 'sem'); assert.equal(R.comparar(f([1, 2, 3]), f([4, 5, 6])), 'observada'); assert.equal(R.comparar(f([1]), f([9])), 'insuficiente'); assert.ok(!Object.values(R.LEITURA).join().match(/melhor|venced|significa/i)); });
t('três contra três separam por acaso 1 vez em 10', () => { perto(R.acaso(3, 3), 0.1); perto(R.acaso(5, 5), 2 / 252); });
t('a redução das curvas guarda o pior quadro', () => { const x = us(1200).filter((_, i) => i < 600 || i > 606); assert.ok(Math.max(...R.curvas([serie('apresentado', x)], 1e7).apresentado.map((p) => p[1])) > 60); });
t('relógios com desvio conhecido', () => {
  // Android anda 50 ppm mais rápido e a leitura custa 0,1 ms em cada sentido.
  let agora = 0; const real = globalThis.performance.now; const and = (ms) => BigInt(Math.round((ms * 1.00005 + 7e6) * 1e6));
  Object.defineProperty(globalThis.performance, 'now', { value: () => (agora += 0.05), configurable: true });
  const rel = { agora: () => { agora += 0.1; const v = and(agora); agora += 0.1; return v.toString(); } };
  const a = C.alinhar(rel); agora += 60000; const b = C.alinhar(rel); Object.defineProperty(globalThis.performance, 'now', { value: real, configurable: true });
  const de = and(1000), p = C.ponte(a, b, de); perto(p.us(31000) / 1000, 30000 * 1.00005, a.incertezaMs + b.incertezaMs); assert.ok(p.incertezaMs < 1); assert.ok(p.desvioUs > 2500 && p.desvioUs < 3500);
});
const passo = (ritmo, apr, extra = {}) => { const m = ritmo ? us(ritmo * 5, 1000 / ritmo).map((x, i) => ({ us: x, codigo: i })) : []; return { ritmo, durUs: 5e6, marcas: m, apresentados: apr, janela: apr.length, ...extra }; };
const ler = (ritmo, lat) => Array.from({ length: 40 }, (_, i) => { const u = 300000 + i * 100000; return { us: u, codigo: Math.floor((u - lat * 1000) / (1e6 / ritmo)) }; });
t('evidência: apresentação que segue o conteúdo é aceita', () => { const j = R.julgar([passo(120, us(600)), passo(30, us(150, 1000 / 30), { leituras: ler(30, 20) }), passo(0, [])]); assert.equal(j.veredito, 'corresponde', j.motivos.join()); assert.ok(j.codigos.atrasoMaxMs >= 20); });
// Animação de 0,92 s e descanso de 0,08 s a cada segundo, como a fita da A2: 8 s.
const anima = (tira = () => false) => { const q = [], m = { t: [], v: [], atrasoUs: 20000 }; for (let s = 0; s < 8; s++) { m.t.push(s * 1e6, s * 1e6 + 916667); m.v.push(1, 0); for (let i = 0; i < 110; i++) if (!tira(s, i)) q.push(Math.round(s * 1e6 + 20000 + (i + 1) * P * 1000)); } return [q, m]; };
t('regra 2: descanso provado não é perda, e a contagem antiga fica guardada', () => { const [q, m] = anima(), n = R.cadencia(q, 8.1e6, P, m), v = R.cadencia(q, 8.1e6, P); assert.ok(v.perdidos >= 70, String(v.perdidos)); assert.equal(n.perdidos, 0); assert.equal(n.perdidosRegra1, v.perdidos); assert.equal(n.pausasProvadas, 7); assert.ok(n.pior < 10); });
t('regra 2: engasgo no meio da animação continua contado', () => { const [q, m] = anima((s, i) => s === 3 && i > 40 && i <= 50); assert.equal(R.cadencia(q, 8.1e6, P, m).perdidos, 10); });
t('regra 2: engasgo emendado no descanso só perde a parte provada', () => { const [q, m] = anima((s, i) => s === 3 && i >= 102); const n = R.cadencia(q, 8.1e6, P, m); assert.ok(n.perdidos === 0 && n.incertos >= 5 && n.incertos <= 8, JSON.stringify(n)); });
t('regra 2: pedido que esperou o próximo desenho não estica o atraso', () => {
  // Bancada no S25 Ultra: 0,42 s de animação por segundo; a maioria das respostas vem de pedidos que esperaram.
  const t = [], v = [], mt = [], mv = []; for (let s = 0; s < 8; s++) { mt.push(s * 1e6, s * 1e6 + 42e4); mv.push(1, 0); for (let i = 1; i <= 50; i++) { t.push(Math.round(s * 1e6 + 25000 + i * P * 1000)); v.push(i <= 20 ? 25 : 110); } }
  const r = R.resumir([serie('apresentado', t, v), serie('pagina.movimento', mt, mv), serie('tela.taxa', [0], [120])], 8e6).apresentado; assert.equal(r.perdidos, 0); assert.equal(r.incertos, 0); assert.equal(r.travadas, 0);
});
t('regra 2: travamento longo em movimento aparece', () => { const [q, m] = anima((s, i) => s === 3 && i > 40 && i <= 60); assert.equal(R.cadencia(q, 8.1e6, P, m).travadas, 1); });
t('regra 2: sem prova de pausa, vale perda', () => { const [q] = anima(), m = { t: [0], v: [1], atrasoUs: 20000 }; assert.equal(R.cadencia(q, 8.1e6, P, m).perdidos, R.cadencia(q, 8.1e6, P).perdidos); });
t('instantes repetidos contam um quadro só', () => { const x = us(150, 1000 / 30), r = [...x, ...x, ...x, ...x]; assert.equal(R.distintos(r).length, 150); assert.equal(R.julgar([passo(30, r, { leituras: ler(30, 20) }), passo(0, [])]).veredito, 'corresponde'); });
t('repetição não esconde quadro que a página não mudou', () => { const x = us(600); assert.equal(R.julgar([passo(30, [...x, ...x], { leituras: ler(30, 20) }), passo(0, [])]).veredito, 'nao'); });
t('repetição não muda perdas nem intervalos', () => { const x = us(1200).filter((_, i) => i !== 500), a = R.cadencia(x, 1e7, P), b = R.cadencia([...x, ...x].sort((p, q) => p - q), 1e7, P); assert.deepEqual(a, b); });
t('fora do prazo: primeiro quadro depois da pausa fica separado', () => {
  const ini = [-9e5, 0, 8333, 16667, 1e6, 1008333], r = (v) => R.resumir([serie('janela.total', ini), serie('janela.folga_prazo', ini, v)], 2e6);
  let x = r([-1, -1, 5, -1, -1, 5]); assert.equal(x.foraDoPrazo, 3); assert.equal(x.foraNaRetomada, 2); x = r([1, 1, 1, 1, 1, 1]); assert.equal(x.foraNaRetomada, 0); assert.equal(R.resumir([], 1e6).foraNaRetomada, null);
});
t('engasgos só com hora aproximada aparecem mesmo sem a outra fonte', () => assert.equal(R.resumir([serie('engasgo.hora_aproximada', [1, 2], [2, 0])], 10).engasgos.doApp, 1));
t('evidência: 120 apresentações para conteúdo a 30 é recusada', () => assert.equal(R.julgar([passo(120, us(600)), passo(30, us(600), { leituras: ler(30, 20) }), passo(0, [])]).veredito, 'nao'));
t('evidência: apresentar com a página parada é recusada', () => assert.equal(R.julgar([passo(30, us(150, 1000 / 30), { leituras: ler(30, 20) }), passo(0, us(600))]).veredito, 'nao'));
t('evidência: códigos fora de ordem são recusados', () => assert.equal(R.julgar([passo(30, us(150, 1000 / 30), { leituras: ler(30, 20).reverse() }), passo(0, [])]).veredito, 'nao'));
t('evidência: sem leitura de código é inconclusiva', () => assert.equal(R.julgar([passo(30, us(150, 1000 / 30)), passo(0, [])]).veredito, 'inconclusivo'));
const B = await usa('bruto.ts');
t('o resumo refeito do arquivo bruto é igual', () => {
  const de = 9_123_456_789_012n, un = 'ms', s = [{ id: 'apresentado', un, conf: 'medida', t: us(900).filter((_, i) => i % 211), v: us(900).filter((_, i) => i % 211).map((_, i) => 18 + (i % 7) / 3) }, { id: 'tela.taxa', un: 'Hz', conf: 'medida', t: [5, 1e6], v: [120, 120] }, { id: 'cpu.lab', un, conf: 'parcial', t: [0, 5e6], v: [10, 900] }, { id: 'mem.pss_depois', un: 'MB', conf: 'parcial', t: [9e6], v: [410.5] }];
  const csv = 'ensaio;sessao;trecho;fonte;t_ns;valor;unidade;confiabilidade;no_intervalo\n' + s.flatMap((x) => x.t.map((v, i) => `e;1;t1;${x.id};${de + BigInt(Math.round(v * 1000))};${x.v[i]};${x.un};${x.conf};1`)).join('\n') + '\n';
  assert.deepEqual(R.resumir(B.lerBruto(csv, { t1: { de: de.toString() } }).t1, 7e6), R.resumir(s, 7e6));
});
const V = await usa('servidor.ts'), env = (k) => new Map(Array.from({ length: k }, (_, i) => [i + 1, i * 1000]));
t('servidor: leitura que não chega é perdida', () => { const c = V.contar(env(5), [1, 2, 4, 5].map((x) => ({ n: x, t: (x - 1) * 1000 + 80 }))); assert.equal(c.perdidas, 1); assert.equal(c.foraDeOrdem, 0); perto(c.ms.p50, 80); });
t('servidor: repetida ao reconectar não conta duas vezes', () => { const c = V.contar(env(2), [{ n: 1, t: 50 }, { n: 2, t: 1050 }, { n: 2, t: 9000 }]); assert.equal(c.chegaram, 2); assert.equal(c.repetidas, 1); perto(c.ms.pior, 50); });
t('servidor: atrasada depois da seguinte é fora de ordem', () => { const c = V.contar(env(3), [{ n: 1, t: 50 }, { n: 3, t: 2050 }, { n: 2, t: 2090 }]); assert.equal(c.foraDeOrdem, 1); assert.equal(c.perdidas, 0); });
t('servidor: mensagem que não foi enviada é ignorada', () => { const c = V.contar(env(1), [{ n: 99, t: 5 }]); assert.equal(c.chegaram, 0); assert.equal(c.ms, null); });
t('servidor: uma falha vale mais que avisos', () => { const l = (...x) => x.map((nota) => ({ nome: '', nota, texto: '' })); assert.equal(V.veredito(l('ok', 'aviso', 'falha')), 'falha'); assert.equal(V.veredito(l('ok', 'nao')), 'aviso'); assert.equal(V.veredito(l('ok')), 'ok'); });
/* ---------- Lab 0.8 ---------- */
const M = await usa('monitor.ts'), BT = await usa('bateria.ts'), MT = await usa('metricas.ts'), json = (ms) => JSON.stringify({ v: 1, manifold: ms == null ? {} : { idadeMs: ms } }), passa = (v, de, ate) => { let p = 0; for (let x = de; x <= ate; x += 1000) if (v.tique(x)) p++; return p; };
t('monitor: o retrato inicial não conta como sinal', () => { const v = new M.Vigia(0); v.chegou({ expira: 9e9, em: 5, json: json(1) }, 0, true); passa(v, 0, 14000); assert.equal(v.s.paradas.length, 0); passa(v, 15000, 15000); assert.equal(v.s.leituras, 0); assert.equal(M.resposta(v.s).ms, 0); assert.ok(v.s.paradas[0]); });
t('monitor: a duração vai até a última leitura, não até perceber', () => { const v = new M.Vigia(0); for (let x = 1000; x <= 120000; x += 1000) { v.tique(x); if (x % 2000 === 0) v.chegou({ em: x, json: json(1) }, x); } passa(v, 121000, 136000); v.motivo('calou'); const r = M.resposta(v.s); assert.equal(r.ms, 120000); assert.equal(r.parou.motivo, 'calou'); assert.equal(v.s.maiorIntervaloMs, 2000); v.chegou({ em: 140000, json: json(1) }, 140000); assert.equal(v.s.paradas[0].ate, 140000); assert.equal(v.s.leituras, 61); });
t('monitor: leitura repetida não é sinal', () => { const v = new M.Vigia(0); v.chegou({ em: 1, json: json(1) }, 1000); v.chegou({ em: 1, json: json(1) }, 2000); assert.equal(v.s.leituras, 1); });
t('monitor: Lab pausado não vira queda nem espera', () => { const v = new M.Vigia(0); passa(v, 1000, 9000); v.chegou({ em: 9000, json: json(1) }, 9000); assert.equal(v.tique(300000), false); assert.deepEqual(v.s.naoVisto, [{ de: 9000, ate: 300000 }]); assert.equal(v.s.paradas.length, 0); v.chegou({ em: 301000, json: json(1) }, 301000); assert.equal(v.s.maiorIntervaloMs, 1000); });
t('monitor: fim no prazo e fim antes dele', () => { const f = (ex) => { const v = new M.Vigia(0); v.chegou({ expira: ex, em: 1, json: json(1) }, 0, true); v.chegou({ em: 5000, json: json(1) }, 5100); v.tique(8000); v.acabou('encerrada', 8000); return v.s; }; assert.equal(f(9000).fim.motivo, 'prazo'); assert.equal(f(9e6).fim.motivo, 'encerrada'); assert.equal(f(9e6).paradas[0].de, 5100); });
t('monitor: internet daqui não é culpa da transmissão', () => { const v = new M.Vigia(0); v.chegou({ em: 1, json: json(1) }, 1000); passa(v, 1000, 16000); v.motivo('internet'); assert.equal(v.s.paradas[0].motivo, 'internet'); v.motivo('calou'); assert.equal(v.s.paradas[0].motivo, 'calou'); });
t('monitor: instrumento sem medida é separado do sinal', () => { const v = new M.Vigia(0); v.chegou({ em: 1, json: json(1) }, 1000); v.chegou({ em: 2, json: json(null) }, 2000); v.chegou({ em: 3, json: json(null) }, 3000); v.chegou({ em: 4, json: json(10) }, 4000); assert.deepEqual(v.s.semMedida, [{ de: 2000, ate: 4000 }]); assert.equal(v.s.paradas.length, 0); });
const bl = (n, f = () => ({})) => Array.from({ length: n }, (_, i) => ({ t: i * 30000, cargaUAh: 4e6 - i * 5000, corrente: -6e5, tensaoMv: 4000, tempC: 30 + i / 10, nivel: 80, ligado: false, estado: 0, ...f(i) })), tb = (l, x = {}) => BT.resumir({ quando: '', minutos: 30, tela: 'app', brilho: 0.5, leituras: l, avisos: [], completo: true, fim: true, ...x });
t('bateria: 30 min a 5 mAh por leitura', () => { const r = tb(bl(61)); perto(r.mAh, 300); perto(r.mWh, 1200); perto(r.watts, 2.4); perto(r.autonomiaH, 3700 / 600, 1e-9); perto(r.tempMax, 36); assert.equal(r.origem, 'carga'); assert.deepEqual(r.parcial, []); });
t('bateria: sem contador, soma a corrente; em unidade duvidosa, não', () => { const r = tb(bl(61, () => ({ cargaUAh: null }))); perto(r.mAh, 300, 1e-6); assert.equal(r.origem, 'corrente'); assert.equal(r.autonomiaH, null); assert.equal(tb(bl(61, () => ({ cargaUAh: null, corrente: -600 }))).mAh, null); });
t('bateria: carregador e pausa deixam o teste parcial', () => { const r = tb(bl(61, (i) => (i > 50 ? { ligado: true } : {}))); assert.equal(r.autonomiaH, null); assert.ok(r.parcial.some((x) => /carregador/.test(x))); assert.ok(tb(bl(10, (i) => ({ t: i * 30000 + (i > 5 ? 6e5 : 0) }))).parcial.some((x) => /pausou/.test(x))); });
t('painel: o que falta leva o motivo, nunca zero', () => { const l = MT.montar({ janelaTotal: { ok: false, motivo: 'Exige Android 7' } }), p = l.find((i) => i.id === 'janelaP95'); assert.equal(p.etiqueta, 'indisponivel'); assert.match(p.motivo, /Exige Android 7/); assert.ok(l.every((i) => i.valor !== 0)); assert.equal(new Set(l.map((i) => i.id)).size, l.length); console.log(`   ${l.length} métricas no painel`); });
t('painel: autonomia e potência média', () => { const v = (valor, un) => ({ ok: true, valor, un, n: 1 }), b = { carga: v(4e6, 'µAh'), correnteMedia: v(5e5, 'µA'), tensao: v(4000, 'mV'), carregador: v('Sem carregar', '') }, g = (x, id) => MT.montar(x).find((i) => i.id === id); perto(g(b, 'autonomia').valor, 8); perto(g(b, 'potenciaMedia').valor, 2); perto(g(b, 'energiaWh').valor, 16); assert.equal(g({ ...b, carregador: v('Carregando', '') }, 'autonomia').etiqueta, 'indisponivel'); });
console.log(n, 'testes passaram');
