/** Modo Foco: uma medida por vez. Mínimo (I1): a altura da tela é a escala e o resto aparece quando se pede. Grande (I2): a tela toda é o número, com o último minuto ao fundo. */
import { useEffect, useRef, useState } from 'preact/hooks';
import css from '../../estilo/modos/i.css?inline';
import { Aviso, Forma, Ic, Janelas, Num, faixaTxt, fluido, fmt, fmtP, guardar, noLugar, psigPara, rotUn, sitTxt, useEstado, useGuardado, useJanela, useLer, type Grandeza, type Janela, type Ponto } from './base';
import { Tabela } from './e';
import { Tendencia } from './graficos';
import type { PropsNavegacao } from './modulos';
import { CASAS } from './sessao';

const ORDEM = ['saEvap', 'saTotal', 'sr', 'dtd', 'ctoa', 'pBaixa', 'pAlta'];
const SIGLA: Record<string, string> = { saEvap: 'SA evaporador', saTotal: 'SA total', sr: 'Sub-resfr.', dtd: 'DTD', ctoa: 'CTOA', pBaixa: 'Baixa', pAlta: 'Alta' };

function Regua({ g, alvo, un, txt }: { g: Grandeza; alvo: [number, number] | null; un: (x: number) => number; txt: (x: number) => string }) {
  // A régua ocupa a altura toda da página: faixa clara, posição da leitura em traço cheio.
  const f = g.faixa ?? (alvo && [un(alvo[0]), un(alvo[1])]), v = g.valor; if (!f || v == null) return null;
  const m = Math.max(f[1] - f[0], 0.001), lo = Math.min(f[0] - m, v - m * 0.35), hi = Math.max(f[1] + m, v + m * 0.35), pc = (x: number) => ((hi - x) / (hi - lo)) * 100;
  return <div class="i-reg" aria-hidden="true"><b style={{ top: `${pc(f[1])}%`, height: `${pc(f[0]) - pc(f[1])}%` }} /><u style={{ top: `${pc(f[1])}%` }}>{txt(f[1])}</u><u class="i-u2" style={{ top: `${pc(f[0])}%` }}>{txt(f[0])}</u><i style={{ transform: `translateY(calc(${pc(v)} * var(--ah) / 100))` }} /></div>;
}

function Pagina({ k, h, prof, setProf, abrir }: { k: string; h: Ponto[]; prof: number; setProf: (n: number) => void; abrir: (j: Janela) => void }) {
  const e = useEstado(), { L } = e, g = L.g[k], ehP = k === 'pBaixa' || k === 'pAlta', c = ehP ? L.g[k === 'pBaixa' ? 'dtd' : 'ctoa'] : g, s = ehP ? L.g[k === 'pBaixa' ? 'tEvap' : 'tBolha'] : null;
  const alvo = k === 'pBaixa' ? L.alvoBaixa : k === 'pAlta' ? L.alvoAlta : null, tem = k === 'saEvap' || k === 'saTotal' || k === 'sr';
  return (
    <section class={`i-pg i-${g.lado} s-${c.sit}`} data-k={k} aria-label={g.nome}>
      <Regua g={g} alvo={alvo} un={(x) => psigPara(x, e.unidade)} txt={(x) => fmt(x, ehP ? CASAS[e.unidade] : x % 1 ? 1 : 0)} />
      <div class="i-c">
        <h2>{g.nome}</h2>
        <button class="i-num" onClick={() => setProf(prof === 0 ? 1 : 0)} aria-expanded={prof > 0}>{ehP ? <span class="num">{fmtP(L.l[k as 'pBaixa'], e.unidade)}</span> : <Num v={g.valor} />}<small>{g.un}</small></button>
        <p class="i-sit"><Forma sit={c.sit} />{ehP ? `${c.curto} ${fmt(c.valor)} K, ${sitTxt(c)}` : sitTxt(g)}</p>
        {s && <p class="i-sat">{k === 'pBaixa' ? 'Evapora' : 'Condensa'} a {fmt(s.valor)} °C, {k === 'pBaixa' ? 'no orvalho' : 'na bolha'}</p>}
        {g.valor === null && prof === 0 && <p class="i-falta">{L.origem === 'vazio' ? 'Ligue o manifold ou digite as leituras em Medir.' : g.conta}</p>}
        {prof > 0 && <div class="i-mais"><p>{g.conta}</p>{prof > 1 && <>{tem && <Tendencia h={h} k={k as 'sr'} g={g} w={300} a={84} />}{tem && <p class="i-leg">Último minuto ao vivo. Área clara: faixa do perfil.</p>}<p>{g.faixa ? `Referência: ${faixaTxt(g.faixa)}. ` : ''}{g.origem}</p></>}
          <button onClick={() => (prof === 1 ? setProf(2) : e.acoes.resultado())}>{prof === 1 ? 'Ver histórico e referência' : 'Ver resultado'}</button></div>}
      </div>
    </section>
  );
}

function Minimo() {
  const e = useEstado(), { L, hist: h } = e, { g } = L, ler = useLer();
  const [j, abrir] = useJanela(), [foco, setFoco] = useGuardado('i.foco', 'saEvap'), [prof, setProf] = useState(0), [menu, setMenu] = useGuardado<string | null>('i.menu', null);
  const i = Math.max(0, ORDEM.indexOf(foco)), setI = (n: number) => setFoco(ORDEM[n]);
  const tr = useRef<HTMLDivElement>(null);
  const vai = (n: number, suave = true) => { const t = tr.current; if (t) t.scrollTo({ top: n * t.clientHeight, behavior: suave && Math.abs(n - i) < 3 ? 'smooth' : 'auto' }); };
  useEffect(() => { const t = tr.current; if (!t) return; const o = new ResizeObserver(() => t.style.setProperty('--ah', `${t.clientHeight - 48}px`)); o.observe(t); if (i) vai(i, false); return () => o.disconnect(); }, [menu]);
  const val = (k: string) => (k === 'pBaixa' || k === 'pAlta' ? fmtP(L.l[k], e.unidade) : fmt(g[k].valor));
  return (
    <div class={`p pi${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="i-topo"><button onClick={() => abrir({ t: 'fluido' })}>{e.local}<span>{fluido(e.fluido).rotulo}</span></button><Aviso lida={L} /></header>
      {menu ? <main class="i-menu"><nav>{['Medir', 'Consultar', 'Atender', 'Ajustar'].map((m) => <button aria-current={m === menu ? 'page' : undefined} onClick={() => setMenu(m)}>{m}</button>)}</nav>{noLugar('i', menu).map((f) => <button class="i-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}</button>)}</main> : <>
        <div class="i-tr" ref={tr} onScroll={(ev) => { const t = ev.currentTarget; if (!t.clientHeight) return; const n = Math.max(0, Math.min(ORDEM.length - 1, Math.round(t.scrollTop / t.clientHeight))); if (n !== i) { setI(n); setProf(0); } }}>{ORDEM.map((k, n) => <Pagina key={k} k={k} h={h} prof={n === i ? prof : 0} setProf={setProf} abrir={abrir} />)}</div>
        <nav class="i-idx" aria-label="Grandezas">{ORDEM.map((k, n) => { const c = g[k]; return <button aria-current={n === i ? 'true' : undefined} onClick={() => vai(n)} class={`s-${c.sit}`}><span>{SIGLA[k]}</span><strong>{val(k)}</strong>{c.sit && <Forma sit={c.sit} />}</button>; })}<button onClick={() => abrir({ t: 'livre', titulo: 'Todas as grandezas', Corpo: Tabela })}><span>Todas</span><strong>{Object.keys(g).length}</strong><Ic n="direita" t={17} /></button></nav></>}
      <footer class="i-pe"><button onClick={() => setMenu(menu ? null : 'Medir')} aria-expanded={!!menu}><Ic n={menu ? 'fechar' : 'menu'} />{menu ? 'Fechar' : 'Menu'}</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" /></button><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button></footer>
      <Janelas p="i" j={j} abrir={abrir} />
    </div>
  );
}

/** As grandezas que formam a conta de cada uma. */
const PARTES: Record<string, string[]> = { saEvap: ['tSaidaEvap', 'tEvap'], saTotal: ['tSuccao', 'tEvap'], sr: ['tBolha', 'tLiquido'], dtd: ['tCamara', 'tEvap'], ctoa: ['tBolha', 'tExterno'], pBaixa: ['tEvap', 'dtd'], pAlta: ['tBolha', 'ctoa'] };

function Grande() {
  const e = useEstado(), { L, hist: h } = e, { g } = L, ler = useLer();
  const [j, abrir] = useJanela(), [foco, setFoco] = useGuardado('i.foco', 'saEvap'), [longe, setLonge] = useGuardado('i.longe', false), [roda, setRoda] = useState(false);
  const i = Math.max(0, ORDEM.indexOf(foco)), k = ORDEM[i], q = g[k], ehP = k === 'pBaixa' || k === 'pAlta', c = ehP ? g[k === 'pBaixa' ? 'dtd' : 'ctoa'] : q;
  const vai = (d: number) => { navigator.vibrate?.(8); setFoco(ORDEM[(i + d + ORDEM.length) % ORDEM.length]); };
  const vz = useRef(vai); vz.current = vai;
  useEffect(() => { if (!roda) return; const t = setInterval(() => vz.current(1), 6000); return () => clearInterval(t); }, [roda]);
  const txt = ehP ? fmtP(L.l[k as 'pBaixa'], e.unidade) : q.valor == null ? 'sem valor' : fmt(q.valor);
  // Fundo: a faixa e a curva do último minuto, na largura toda. DTD e CTOA não têm histórico: fica a linha do valor atual.
  const tem = k === 'saEvap' || k === 'saTotal' || k === 'sr' || ehP, ys = tem ? h.map((p) => p[k as 'sr']).filter((v): v is number => v != null) : [], alvo = ehP ? (k === 'pBaixa' ? L.alvoBaixa : L.alvoAlta) : q.faixa;
  const v0 = ehP ? L.l[k as 'pBaixa'] : q.valor, lo0 = Math.min(...ys, v0 ?? 0, alvo?.[0] ?? v0 ?? 0), hi0 = Math.max(...ys, v0 ?? 0, alvo?.[1] ?? v0 ?? 1), m = (hi0 - lo0) * 0.16 || 1, Y = (v: number) => 100 - ((v - lo0 + m) / (hi0 - lo0 + 2 * m)) * 100;
  const x0 = useRef(0);
  return (
    <div class={`p pi pi2 s-${c.sit}${longe ? ' i2-longe' : ''}${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz} data-k={k}>
      <header class="i-topo"><button onClick={() => abrir({ t: 'fluido' })}>{fluido(e.fluido).rotulo}<span>{e.local}</span></button><Aviso lida={L} /></header>
      <main class="i2-c" onPointerDown={(ev) => { x0.current = ev.clientX; }} onPointerUp={(ev) => { const d = ev.clientX - x0.current; if (Math.abs(d) > 60) vai(d < 0 ? 1 : -1); }}>
        {longe ? <div class="i2-gira"><button onClick={() => setLonge(false)} aria-label={`${q.nome} ${txt} ${q.un}. Tocar para voltar`}><strong style={{ '--n': txt.length } as never}>{txt}</strong><span><b>{q.nome}</b><i>{q.un}</i><em><Forma sit={c.sit} />{ehP ? `${c.curto} ${sitTxt(c)}` : sitTxt(q)}</em></span></button></div> : <>
          <section class="i2-n"><h2>{q.nome}</h2><button class="i2-v" onClick={() => abrir({ t: 'valor', id: k })}>{ehP ? <span class="num">{txt}</span> : <Num v={q.valor} />}<small>{q.un}</small></button><p><Forma sit={c.sit} />{ehP ? `${c.curto} ${fmt(c.valor)} K, ${sitTxt(c)}` : sitTxt(q)}</p></section>
          <section class="i2-g" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">{alvo && <rect class="g-faixa" x="0" width="100" y={Y(alvo[1])} height={Y(alvo[0]) - Y(alvo[1])} />}{ys.length > 1 && <><path class="i2-a" d={`M0 100L${ys.map((v, n) => `${((n / (ys.length - 1)) * 100).toFixed(2)} ${Y(v).toFixed(2)}`).join('L')}L100 100z`} /><path class="i2-l" d={`M${ys.map((v, n) => `${((n / (ys.length - 1)) * 100).toFixed(2)} ${Y(v).toFixed(2)}`).join('L')}`} /></>}{ys.length < 2 && v0 != null && <path class="i2-l" d={`M0 ${Y(v0)}H100`} />}</svg>
            {alvo && <span class="i2-f" style={{ top: `${(Y(alvo[0]) + Y(alvo[1])) / 2}%` }}>{ehP ? `faixa ${fmtP(alvo[0], e.unidade)} a ${fmtP(alvo[1], e.unidade)}` : `faixa ${fmt(alvo[0], alvo[0] % 1 ? 1 : 0)} a ${fmt(alvo[1], alvo[1] % 1 ? 1 : 0)}`} {ehP ? rotUn(e.unidade) : 'K'}</span>}<span class="i2-t">{ys.length > 1 ? 'último minuto' : v0 == null ? (L.origem === 'vazio' ? 'Ligue o manifold ou digite em Medir' : 'falta leitura para esta conta') : 'valor atual'}</span></section>
          <section class="i2-p">{PARTES[k].map((x) => <button onClick={() => abrir({ t: 'valor', id: x })}><span>{g[x].nome}</span><strong><Num v={g[x].valor} /><small>{g[x].un}</small></strong></button>)}</section></>}
      </main>
      <nav class="i2-nav"><button aria-label="Grandeza anterior" onClick={() => vai(-1)}><Ic n="voltar" t={30} /></button><div aria-hidden="true">{ORDEM.map((o, n) => <i class={n === i ? 'on' : ''} key={o} />)}</div><button aria-label="Próxima grandeza" onClick={() => vai(1)}><Ic n="direita" t={30} /></button></nav>
      <footer class="i2-pe"><button aria-pressed={longe} onClick={() => setLonge(!longe)}><Ic n="abrir" />De longe</button><button aria-pressed={roda} onClick={() => setRoda(!roda)}><Ic n="trocar" />Alternar</button><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" />Funções</button></footer>
      <Janelas p="i" j={j} abrir={abrir} />
    </div>
  );
}

/** O pé do Mínimo nas outras telas: o assunto aberto fica escrito no botão do menu. */
function PeDoMinimo({ onde, ir, abrir }: PropsNavegacao) {
  const ler = useLer(), vai = (m: string | null) => () => { guardar('i.menu', m); ir(); };
  return <footer class="i-pe"><button onClick={vai(onde ?? 'Medir')}><Ic n="menu" />{onde ?? 'Menu'}</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" /></button><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button></footer>;
}
function PeDoGrande({ ir, abrir }: PropsNavegacao) {
  const ler = useLer(), vai = (longe: boolean) => () => { guardar('i.longe', longe); ir(); };
  return <footer class="i2-pe"><button onClick={vai(false)}><Ic n="olho" />Foco</button><button onClick={vai(true)}><Ic n="abrir" />De longe</button><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" />Funções</button></footer>;
}

export const navegacao = { i1: { Pe: PeDoMinimo }, i2: { Pe: PeDoGrande } };
export const estilo = css;
export const modulo = { i1: () => <Minimo />, i2: () => <Grande /> };
