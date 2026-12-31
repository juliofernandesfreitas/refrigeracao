/* Celular imitado para testar o Lab no computador. Injetado antes da página. Opções em window.__cfg. Nenhum número daqui é medição. */
(() => {
  const C = Object.assign({ honesto: true, folga: 0.7, carregando: false, sdk: 37, letra: 1.15, sobe: 0 }, window.__cfg), D = 7_000_000_000_000n, K = 1.00002;
  const ns = (p) => D + BigInt(Math.round((performance.timeOrigin % 1e7 + p) * K * 1e6)), agora = () => ns(performance.now());
  window.LabRelogio = { agora: () => agora().toString() };
  const disco = () => JSON.parse(localStorage.getItem('__disco') || '{}'), poe = (d) => localStorage.setItem('__disco', JSON.stringify(d));
  // Conteúdo novo na tela: anotado quando o código visual é pintado ou quando a página muda.
  const mud = []; const fr = CanvasRenderingContext2D.prototype.fillRect; CanvasRenderingContext2D.prototype.fillRect = function (x, y, a, b) { if (this.canvas.className === 'ev-cod' && x === 0) mud.push(performance.now()); return fr.call(this, x, y, a, b); };
  window.__salvos = []; window.__cfgv = C; let at = null, calor = 0, brilho = -1; window.__log = [];
  const ok = (v) => Promise.resolve(v);
  window.__labFalso = {
    Aparelho: { letraDaPagina: (o) => { window.__letra = o.porcento; return ok(); }, info: () => ok({ rede: 'wifi', labVersao: '0.6', labCommit: 'teste', fabricante: 'samsung', modelo: 'SM-S938B', android: '17', sdk: C.sdk, webview: 'com.google.android.webview 159', escalaLetra: C.letra, taxaHz: 120, navegacao: 'gestos', telaDividida: false, temaEscuro: false, carregando: C.carregando, economiaEnergia: false, bateriaPct: 80, termicoEstado: C.estado || 0, termicoFolga: C.folga + (calor = Math.max(0, calor - 0.02)), tempBateria: 35.2 }), barras: () => ok(), orientar: () => ok(), telaAcesa: () => ok() },
    Metricas: { sondar: () => ok({}), rastro: () => ok({ ok: false, motivo: 'x' }) },
    Relatorio: { salvar: (o) => { window.__salvos.push(o); return ok({ uri: 'content://media/' + window.__salvos.length, onde: 'Downloads › Refrigeração Lab › ' + o.nome, mime: o.mime }); }, foto: () => ok({}), compartilhar: (o) => { window.__env = o.uris; return ok(); } },
    Ensaio: {
      preparar: (o) => { at = { nivel: o.nivel, q: [], id: 0, ini: performance.now() }; const f = (t) => { at && at.q.push(t); if (at) at.id = requestAnimationFrame(f); }; at.id = requestAnimationFrame(f); return ok(); },
      comecar: () => { at.de = agora(); at.p0 = performance.now(); window.__medindo = true; return ok({ de: at.de.toString() }); },
      terminar: async (o) => {
        window.__medindo = false;
        const a = at, ate = agora(), p1 = performance.now(); await new Promise((r) => setTimeout(r, 60)); at = null; cancelAnimationFrame(a.id); calor += C.sobe;
        const us = (p) => (p - a.p0) * K * 1000, dur = Number(ate - a.de) / 1000, F = (id, un, conf, t, v) => ({ id, un, conf, t, v: v || t.map(() => 1), perdidas: 0 }), cada = (ms) => { const t = []; for (let x = -200; x < dur / 1000 + 200; x += ms) t.push(x * 1000); return t; };
        const cod = mud.filter((x) => x > a.p0 - 300 && x < p1 + 50), temCod = document.querySelector('.ev-cod'), quad = temCod ? (C.honesto ? cod.map((x) => us(x + 18)) : cada(8.333)) : a.q.map(us), i5 = cada(300), s1 = cada(1000), carga = document.querySelector('.ev-tela p')?.textContent || '';
        const js = /JavaScript em/.test(carga) && C.veJs, cpu = cada(500), gb = /imagens/.test(carga) ? 96 : 0;
        const f = [F('janela.total', 'ms', 'parcial', quad, quad.map(() => 9 + Math.random() * 3)), F('janela.gpu', 'ms', 'parcial', quad, quad.map(() => (/Desenho/.test(carga) ? 12 : 5) + Math.random())), F('janela.folga_prazo', 'ms', 'calculada', quad, quad.map(() => 12)), F('engasgo', 'tipo', 'medida', quad, quad.map((_, i) => (i % 97 === 96 ? 2 : 0))),
          F('bateria.corrente', 'µA', 'parcial', i5, i5.map(() => -450000 - Math.random() * 40000)), F('bateria.tensao', 'mV', 'medida', s1, s1.map(() => 4300)), F('bateria.temperatura', '°C', 'medida', s1, s1.map((_, i) => 35 + i * 0.02)), F('termico.folga', 'fração', 'medida', s1, s1.map((_, i) => C.folga + i * 0.002)), F('termico.estado', 'nível', 'medida', s1, s1.map(() => 0)), F('cpu.lab', 'ms acumulados', 'parcial', cpu, cpu.map((_, i) => i * (js ? 400 : 150))), F('mem.rss', 'MB', 'parcial', cpu, cpu.map(() => 300 + gb + Math.random() * 4)), F('tela.taxa', 'Hz', 'medida', s1, s1.map(() => C.hz || 60)), F('mem.pss_depois', 'MB', 'parcial', [dur + 4e5], [420 + gb]), F('mem.graficos_depois', 'MB', 'parcial', [dur + 4e5], [300 + gb])];
        // Como no S25 Ultra: há resposta a cada volta da tela enquanto o conteúdo muda, e as que caem no mesmo quadro repetem o instante.
        const rep = temCod && quad.length ? a.q.map(us).map((x) => quad.filter((y) => y <= x + 18000).pop()).filter((x) => x != null).concat(quad) : quad;
        if (a.nivel !== 'minimo') f.push(F('apresentado', 'ms até a tela', 'medida', rep, rep.map(() => 20)), F('vsync', 'ms até o prazo', 'medida', a.q.map(us)));
        const d = disco(); (d[o.ensaio] ??= {})[o.trecho + '.android'] = f.length; poe(d); return { de: a.de.toString(), ate: ate.toString(), falhas: {}, pedidos: 0, respostas: 0, fontes: f };
      },
      cancelar: () => { if (at) cancelAnimationFrame(at.id); at = null; return ok(); },
      gesto: async (o) => { const de = agora().toString(); await window.__toque(o); return { de, ate: agora().toString() }; },
      guarda: (o) => { window.__guarda = o.ligar; return ok(); }, brilho: (o) => { brilho = o.valor; window.__brilho = brilho; return ok(); },
      lerCodigo: async (o) => { const l = []; for (let i = 0; i < Math.min(15, o.vezes); i++) { const c = document.querySelector('.ev-cod'), x = c.getContext('2d').getImageData(0, 0, c.width, 1).data; let v = 0; for (let b = 0; b < o.bits; b++) v = (v << 1) | (x[((b + 1) * 8 + 4) * 4] > 128 ? 1 : 0); l.push({ pediu: agora().toString(), t: agora().toString(), codigo: C.embaralha ? (v * 7919) % 4096 : v }); await new Promise((r) => setTimeout(r, 60)); } return { leituras: l }; },
      gravar: (o) => { const d = disco(), e = (d[o.ensaio] ??= {}); e[o.nome] = o.somar ? (e[o.nome] || '') + o.texto : o.texto; poe(d); return ok(); },
      ler: (o) => ok({ texto: disco()[o.ensaio]?.[o.nome] ?? null }), listar: () => ok({ ensaios: Object.keys(disco()) }), apagar: (o) => { const d = disco(); delete d[o.ensaio]; poe(d); return ok(); },
      anexar: (o) => { window.__log.push(o); return ok(); }, exportarBruto: (o) => ok({ uri: 'content://media/bruto', onde: 'Downloads › Refrigeração Lab › ' + o.nome + '.csv.gz', mime: 'application/gzip' }),
    },
  };
})();
