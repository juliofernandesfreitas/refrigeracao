/** Proposta I, Minimalismo técnico: uma grandeza por vez. A altura da tela é a escala; o resto aparece quando se pede. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, LOCAL, Num, Troca, faixaTxt, fluido, fmt, fmtP, historico, ler, muda, noLugar, rotUn, sitTxt, useEstado, type Grandeza, type Janela, type Ponto } from './base';
import { Tendencia } from './graficos';
import { Tabela } from './e';

export const ORDEM = ['saEvap', 'saTotal', 'sr', 'dtd', 'ctoa', 'pBaixa', 'pAlta'];
export const SIGLA: Record<string, string> = { saEvap: 'SA evaporador', saTotal: 'SA total', sr: 'Sub-resfr.', dtd: 'DTD', ctoa: 'CTOA', pBaixa: 'Baixa', pAlta: 'Alta' };

function Regua({ g, alvo, un }: { g: Grandeza; alvo: [number, number] | null; un: number }) {
  // A régua ocupa a altura toda da página: faixa clara, posição da leitura em traço cheio.
  const f = g.faixa ?? (alvo && [alvo[0] * un, alvo[1] * un]), v = g.valor; if (!f || v == null) return null;
  const m = Math.max(f[1] - f[0], 0.001), lo = Math.min(f[0] - m, v - m * 0.35), hi = Math.max(f[1] + m, v + m * 0.35), pc = (x: number) => ((hi - x) / (hi - lo)) * 100;
  const casas = f[0] % 1 || f[1] % 1 ? 1 : 0;
  return <div class="i-reg" aria-hidden="true"><b style={{ top: `${pc(f[1])}%`, height: `${pc(f[0]) - pc(f[1])}%` }} /><u style={{ top: `${pc(f[1])}%` }}>{fmt(f[1], casas)}</u><u class="i-u2" style={{ top: `${pc(f[0])}%` }}>{fmt(f[0], casas)}</u><i style={{ transform: `translateY(calc(${pc(v)} * var(--ah) / 100))` }} /></div>;
}

function Pagina({ k, h, prof, setProf, abrir }: { k: string; h: Ponto[]; prof: number; setProf: (n: number) => void; abrir: (j: Janela) => void }) {
  const e = useEstado(), L = ler(e), g = L.g[k], ehP = k === 'pBaixa' || k === 'pAlta', c = ehP ? L.g[k === 'pBaixa' ? 'dtd' : 'ctoa'] : g, s = ehP ? L.g[k === 'pBaixa' ? 'tEvap' : 'tBolha'] : null;
  const alvo = k === 'pBaixa' ? L.alvoBaixa : k === 'pAlta' ? L.alvoAlta : null, tem = k === 'saEvap' || k === 'saTotal' || k === 'sr';
  return (
    <section class={`i-pg i-${g.lado} s-${c.sit}`} data-k={k} aria-label={g.nome}>
      <Regua g={g} alvo={alvo as [number, number] | null} un={ehP && g.valor ? g.valor / L.l[k as 'pBaixa'] : 1} />
      <div class="i-c">
        <h2>{g.nome}</h2>
        <button class="i-num" onClick={() => setProf(prof === 0 ? 1 : 0)} aria-expanded={prof > 0}>{ehP ? <span class="num">{fmtP(L.l[k as 'pBaixa'], e.unidade)}</span> : <Num v={g.valor} />}<small>{g.un}</small></button>
        <p class="i-sit"><Forma sit={c.sit} />{ehP ? `${c.curto} ${fmt(c.valor)} K, ${sitTxt(c)}` : sitTxt(g)}</p>
        {s && <p class="i-sat">{k === 'pBaixa' ? 'Evapora' : 'Condensa'} a {fmt(s.valor)} °C, {k === 'pBaixa' ? 'no orvalho' : 'na bolha'}</p>}
        {prof > 0 && <div class="i-mais"><p>{g.conta}</p>{prof > 1 && <>{tem && <Tendencia h={h} k={k as 'sr'} g={g} w={300} a={84} />}{tem && <p class="i-leg">Último minuto simulado. Área clara: faixa do perfil.</p>}<p>{g.faixa ? `Referência: ${faixaTxt(g.faixa)}. ` : ''}{g.origem}</p></>}
          <button onClick={() => (prof === 1 ? setProf(2) : abrir({ t: 'funcao', f: noLugar('i', 'Medir').find((f) => f.nome.startsWith('Resultado'))! }))}>{prof === 1 ? 'Ver histórico e referência' : 'Ver diagnóstico'}</button></div>}
      </div>
    </section>
  );
}

export function PropI({ aoTrocar }: { aoTrocar?: () => void }) {
  const e = useEstado(), L = ler(e), { g } = L, h = historico(e);
  const [j, abrir] = useState<Janela>(null), [i, setI0] = useState(() => Math.max(0, ORDEM.indexOf(e.foco))), [prof, setProf] = useState(0), [menu, setMenu] = useState<string | null>(null);
  const setI = (n: number) => { setI0(n); muda({ foco: ORDEM[n] }); };
  const tr = useRef<HTMLDivElement>(null);
  const vai = (n: number, suave = true) => { const t = tr.current; if (t) t.scrollTo({ top: n * t.clientHeight, behavior: suave && Math.abs(n - i) < 3 ? 'smooth' : 'auto' }); };
  useEffect(() => { const t = tr.current; if (!t) return; const o = new ResizeObserver(() => t.style.setProperty('--ah', `${t.clientHeight - 48}px`)); o.observe(t); if (i) vai(i, false); return () => o.disconnect(); }, [menu]);
  const val = (k: string) => (k === 'pBaixa' || k === 'pAlta' ? fmtP(L.l[k], e.unidade) : fmt(g[k].valor));
  return (
    <div class={`p pi${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="i-topo"><button onClick={() => abrir({ t: 'fluido' })}>{LOCAL}<span>{fluido(e.fluido).rotulo}</span></button><Aviso lida={L} /></header>
      <Troca ops={['Mínimo', 'Foco']} i={0} aoTrocar={aoTrocar} />
      {menu ? <main class="i-menu"><nav>{['Medir', 'Consultar', 'Atender', 'Ajustar'].map((m) => <button aria-current={m === menu ? 'page' : undefined} onClick={() => setMenu(m)}>{m}</button>)}</nav>{noLugar('i', menu).map((f) => <button class="i-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}</button>)}</main> : <>
        <div class="i-tr" ref={tr} onScroll={(ev) => { const t = ev.currentTarget; if (!t.clientHeight) return; const n = Math.max(0, Math.min(ORDEM.length - 1, Math.round(t.scrollTop / t.clientHeight))); if (n !== i) { setI(n); setProf(0); } }}>{ORDEM.map((k, n) => <Pagina k={k} h={h} prof={n === i ? prof : 0} setProf={setProf} abrir={abrir} />)}</div>
        <nav class="i-idx" aria-label="Grandezas">{ORDEM.map((k, n) => { const c = g[k]; return <button aria-current={n === i ? 'true' : undefined} onClick={() => vai(n)} class={`s-${c.sit}`}><span>{SIGLA[k]}</span><strong>{val(k)}</strong>{c.sit && <Forma sit={c.sit} />}</button>; })}<button onClick={() => abrir({ t: 'livre', titulo: 'Todas as grandezas', Corpo: Tabela })}><span>Todas</span><strong>{Object.keys(g).length}</strong><Ic n="direita" t={17} /></button></nav></>}
      <footer class="i-pe"><button onClick={() => setMenu(menu ? null : 'Medir')} aria-expanded={!!menu}><Ic n={menu ? 'fechar' : 'menu'} />{menu ? 'Fechar' : 'Menu'}</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" /></button><button disabled={L.semSinal} aria-pressed={e.hold} onClick={() => muda({ hold: !e.hold })}><Ic n={e.hold ? 'tocar' : 'pausa'} />{e.hold ? 'Ler' : 'Parar'}</button></footer>
      <Janelas p="i" j={j} abrir={abrir} />
    </div>
  );
}
