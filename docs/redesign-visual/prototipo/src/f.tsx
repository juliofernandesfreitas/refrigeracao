/** Proposta F, Espaço de trabalho adaptativo: a tela é do usuário. Blocos que mudam de lugar, tamanho e formato, por atividade. */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Aviso, FUNCOES, Forma, Ic, Janelas, LOCAL, Num, PARADO, fluido, fmt, fmtP, historico, ler, lugar, muda, rotUn, sitTxt, useEstado, type Grandeza, type Janela, type Lida, useGuardado } from './base';
import { Escada, MiniPT, Tendencia } from './graficos';

type Formato = 'numero' | 'regua' | 'grafico';
type Estilo = 'cheio' | 'contorno' | 'tarja' | 'relevo';
interface Gosto { int: 'viva' | 'media' | 'suave' | 'neutra'; est: Estilo; canto: 'retos' | 'medios' | 'redondos' }
/** O padrão é o visual original da proposta. */
const GOSTO: Gosto = { int: 'viva', est: 'cheio', canto: 'redondos' };
const OPC = { int: [['viva', 'Viva'], ['media', 'Média'], ['suave', 'Suave'], ['neutra', 'Neutra']], est: [['cheio', 'Cheio'], ['contorno', 'Contorno'], ['tarja', 'Tarja'], ['relevo', 'Relevo']], canto: [['retos', 'Retos'], ['medios', 'Médios'], ['redondos', 'Redondos']] } as const;
const CORES: [string, string][] = [['', 'Original'], ['c1', 'Amarelo'], ['c2', 'Laranja'], ['c3', 'Azul'], ['c4', 'Vermelho'], ['c5', 'Turquesa'], ['c6', 'Neutra']];
interface Bloco { id: number; t: string; w: number; h: number; f?: Formato; c?: string; e?: Estilo }
interface Espaco { nome: string; meu?: boolean; bl: Bloco[] }
const B = (t: string, w: number, h: number, f?: Formato) => ({ t, w, h, f });
const monta = (nome: string, l: Omit<Bloco, 'id'>[], meu = false): Espaco => ({ nome, meu, bl: l.map((b, i) => ({ ...b, id: i + 1 })) });
const PADRAO = () => [
  monta('Medir', [B('saEvap', 2, 2, 'regua'), B('saTotal', 2, 2, 'regua'), B('pBaixa', 2, 2), B('pAlta', 2, 2), B('sr', 2, 1), B('dtd', 1, 1), B('ctoa', 1, 1), B('escada', 4, 2)]),
  monta('Regular a VET', [B('saEvap', 4, 3, 'grafico'), B('tSaidaEvap', 2, 1), B('tEvap', 2, 1), B('pBaixa', 2, 2), B('saTotal', 2, 2, 'regua'), B('f:Válvula de expansão', 2, 1), B('f:Como medir', 2, 1)]),
  monta('Lado de alta', [B('pAlta', 4, 2), B('sr', 2, 2, 'regua'), B('ctoa', 2, 2, 'regua'), B('tLiquido', 2, 1), B('tBolha', 2, 1), B('tExterno', 2, 1), B('tDescarga', 2, 1), B('f:Pressão estática', 4, 1)]),
  monta('Diagnosticar', [B('desvios', 4, 2), B('pt', 2, 3), B('saEvap', 2, 1), B('saTotal', 2, 1), B('sr', 2, 1), B('pBaixa', 2, 1), B('pAlta', 2, 1), B('f:Resultado do diagnóstico', 4, 1)]),
];
const CHAVE = 'redesenho.espacos.v1', CHAVE_G = 'redesenho.gosto.v1';
const ESPECIAIS: Record<string, string> = { escada: 'Todas as temperaturas', pt: 'Plano P×T', desvios: 'Desvios operacionais' };
const nomeDe = (t: string, L: Lida) => (t.startsWith('f:') ? t.slice(2) : ESPECIAIS[t] ?? L.g[t].nome);
const FMT: Record<Formato, string> = { numero: 'Número', regua: 'Régua', grafico: 'Gráfico' };
const formatos = (t: string): Formato[] => (['saEvap', 'saTotal', 'sr'].includes(t) ? ['numero', 'regua', 'grafico'] : ['dtd', 'ctoa'].includes(t) ? ['numero', 'regua'] : ['numero']);

function Reguinha({ g }: { g: Grandeza }) {
  const f = g.faixa!, v = g.valor ?? 0, max = Math.max(f[1] * 1.6, v * 1.1), pc = (x: number) => `${Math.max(0, Math.min(100, (x / max) * 100))}%`;
  return <span class="f-reg" aria-hidden="true"><b style={{ left: pc(f[0]), width: `calc(${pc(f[1])} - ${pc(f[0])})` }} /><i style={{ left: pc(v) }} /></span>;
}

export function Conteudo({ b }: { b: Bloco }) {
  const e = useEstado(), L = ler(e), h = historico(e);
  if (b.t.startsWith('f:')) return <span class="f-fn"><Ic n="direita" /><strong>{b.t.slice(2)}</strong></span>;
  if (b.t === 'escada') return <><span class="f-n">Todas as temperaturas, °C</span><Escada L={L} /></>;
  if (b.t === 'pt') return <><span class="f-n">Plano P×T</span><MiniPT L={L} e={e} w={170} a={210} /></>;
  if (b.t === 'desvios') return <><span class="f-n">Desvios operacionais</span><span class="f-dv">{L.fora.length ? L.fora.map((g) => <span><Forma sit={g.sit} />{g.curto}<b>{fmt(g.valor)} K</b></span>) : 'Nenhuma avaliação fora da faixa'}</span></>;
  const g = L.g[b.t], p = b.t === 'pBaixa' || b.t === 'pAlta', c = p ? L.g[b.t === 'pBaixa' ? 'dtd' : 'ctoa'] : g, s = p ? L.g[b.t === 'pBaixa' ? 'tEvap' : 'tBolha'] : null, alto = b.h > 1, f = b.f ?? 'numero';
  return <><span class="f-n">{b.w === 1 ? g.curto : alto || b.w > 2 ? g.nome : g.curto}</span>
    <strong class="f-v">{p ? fmtP(L.l[b.t as 'pBaixa'], e.unidade) : <Num v={g.valor} />}<small>{g.un}</small></strong>
    {s && (alto || b.w > 2) && <span class="f-s">{b.t === 'pBaixa' ? 'evapora' : 'condensa'} a {fmt(s.valor)} °C</span>}
    {alto && f === 'grafico' && g.faixa && <Tendencia h={h} k={b.t as 'sr'} g={g} w={b.w * 88} a={(b.h - 1) * 74 - 26} eixo={b.w > 2} />}{alto && f === 'regua' && g.faixa && <Reguinha g={g} />}
    {c.sit && <span class={`f-st s-${c.sit}`}><Forma sit={c.sit} />{b.w === 1 ? '' : p ? `${c.curto} ${sitTxt(c)}` : sitTxt(c)}</span>}</>;
}

export function PropF() {
  const e = useEstado(), L = ler(e);
  const [j, abrir] = useState<Janela>(null);
  const [esp, setEsp0] = useState<Espaco[]>(() => { try { const x = PARADO ? null : (JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Espaco[] | null); return x?.length ? x : PADRAO(); } catch { return PADRAO(); } });
  const [at, setAt] = useGuardado('f.espaco', 0), [ed, setEd] = useState(false), [sel, setSel] = useState<number | null>(null), [gav, setGav] = useState(false), [nome, setNome] = useState<string | null>(null), [msg, setMsg] = useState('');
  const [gosto, setGosto0] = useState<Gosto>(() => { const q = new URLSearchParams(location.search); const fixo = { ...(q.get('int') ? { int: q.get('int') as Gosto['int'] } : {}), ...(q.get('est') ? { est: q.get('est') as Estilo } : {}) }; try { return { ...GOSTO, ...(PARADO ? {} : JSON.parse(localStorage.getItem(CHAVE_G) ?? '{}')), ...fixo }; } catch { return { ...GOSTO, ...fixo }; } });
  const [verG, setVerG] = useState(false);
  const setGosto = (m: Partial<Gosto>) => { const n = { ...gosto, ...m }; setGosto0(n); try { localStorage.setItem(CHAVE_G, JSON.stringify(n)); } catch { /* vale até fechar */ } };
  const guarda = (n: Espaco[]) => { setEsp0(n); try { localStorage.setItem(CHAVE, JSON.stringify(n)); } catch { setMsg('Este navegador não deixou guardar. A mudança vale até fechar.'); } };
  const E = esp[Math.min(at, esp.length - 1)], bl = E.bl, troca = (n: Bloco[]) => guarda(esp.map((x, i) => (i === at ? { ...x, bl: n } : x)));
  const grade = useRef<HTMLDivElement>(null), pos = useRef(new Map<number, [number, number]>()), dr = useRef<{ id: number; ox: number; oy: number; x: number; y: number } | null>(null), rz = useRef<{ id: number; x: number; y: number; w: number; h: number } | null>(null), seg = useRef(0);
  const el = (id: number) => grade.current?.querySelector<HTMLElement>(`[data-b="${id}"]`);
  const solta = (id: number) => { const x = el(id), d = dr.current, g = grade.current; if (x && d && g) { const r = g.getBoundingClientRect(); x.style.transform = `translate(${d.x - r.left - d.ox - x.offsetLeft}px,${d.y - r.top - d.oy - x.offsetTop}px) scale(1.03)`; } };
  // Os outros blocos deslizam até o novo lugar; só transform, sem recalcular a grade a cada quadro.
  useLayoutEffect(() => {
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    grade.current?.querySelectorAll<HTMLElement>('[data-b]').forEach((x) => { const id = +x.dataset.b!, a = pos.current.get(id), n: [number, number] = [x.offsetLeft, x.offsetTop];
      if (dr.current?.id === id) solta(id); else if (a && !calmo && (a[0] !== n[0] || a[1] !== n[1])) x.animate([{ transform: `translate(${a[0] - n[0]}px,${a[1] - n[1]}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)' });
      pos.current.set(id, n); });
  }, [bl, at]);
  const muta = (id: number, m: Partial<Bloco>) => troca(bl.map((b) => (b.id === id ? { ...b, ...m } : b)));
  const mover = (id: number, d: number) => { const i = bl.findIndex((b) => b.id === id), k = Math.max(0, Math.min(bl.length - 1, i + d)); if (k === i) return; const n = [...bl], [x] = n.splice(i, 1); n.splice(k, 0, x); troca(n); };
  const down = (ev: PointerEvent, b: Bloco) => {
    const alvo = ev.currentTarget as HTMLElement;
    if (!ed) { const pid = ev.pointerId; seg.current = window.setTimeout(() => { navigator.vibrate?.(20); setEd(true); setSel(b.id); }, 550); void pid; return; }
    setSel(b.id); if ((ev.target as Element).closest('.f-puxa')) return;
    const r = alvo.getBoundingClientRect(); alvo.setPointerCapture(ev.pointerId); dr.current = { id: b.id, ox: ev.clientX - r.left, oy: ev.clientY - r.top, x: ev.clientX, y: ev.clientY }; alvo.classList.add('f-leva');
  };
  const move = (ev: PointerEvent) => {
    const d = dr.current; if (!d) return; d.x = ev.clientX; d.y = ev.clientY; solta(d.id);
    const sob = document.elementsFromPoint(ev.clientX, ev.clientY).map((x) => (x as HTMLElement).closest?.('[data-b]') as HTMLElement | null).find((x) => x && +x.dataset.b! !== d.id && grade.current?.contains(x));
    if (!sob || sob.getAnimations().length) return; const n = [...bl], a = n.findIndex((b) => b.id === d.id), k = n.findIndex((b) => b.id === +sob.dataset.b!); if (a < 0 || k < 0) return; const [x] = n.splice(a, 1); n.splice(k, 0, x); troca(n);
  };
  const up = (ev: PointerEvent) => { clearTimeout(seg.current); if (dr.current) { const x = el(dr.current.id); dr.current = null; if (x) { x.classList.remove('f-leva'); x.style.transform = ''; } } void ev; };
  const toca = (b: Bloco) => { if (ed) return; if (b.t.startsWith('f:')) { const f = FUNCOES.find((x) => x.nome === b.t.slice(2)); if (f) abrir({ t: 'funcao', f }); } else if (L.g[b.t]) abrir({ t: 'valor', id: b.t }); else setMsg(`Segure para mudar o bloco ${ESPECIAIS[b.t]}.`); };
  const S = bl.find((b) => b.id === sel), novo = (t: string) => { const id = Math.max(0, ...bl.map((b) => b.id)) + 1; troca([...bl, { id, t, w: ESPECIAIS[t] ? 4 : 2, h: ESPECIAIS[t] ? 2 : 1, f: 'numero' }]); setSel(id); setGav(false); };
  return (
    <div class={`p pf${L.semSinal ? ' sem-sinal' : ''}${ed ? ' f-ed' : ''} f-i-${gosto.int} f-q-${gosto.canto}`} data-luz={e.luz}>
      <header class="f-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{LOCAL}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={16} /></span></button><Aviso lida={L} /></header>
      <nav class="f-esp" aria-label="Espaços de trabalho">{esp.map((x, i) => <button aria-current={i === at ? 'page' : undefined} onClick={(ev) => { pos.current.clear(); setAt(i); setSel(null); ev.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>{x.nome}</button>)}<button class="f-mais" aria-label="Salvar como novo espaço" onClick={() => setNome('')}><Ic n="mais" t={20} /></button></nav>
      <main class="f-corpo"><div class="f-grade" ref={grade}>{bl.map((b) => (
        <div key={`${at}-${b.id}`} data-b={b.id} data-t={b.t} data-cor={b.c || undefined} class={`f-b f-e-${b.e ?? gosto.est} f-w${b.w} f-h${b.h}${sel === b.id && ed ? ' f-sel' : ''}${b.t.startsWith('f:') ? ' f-atalho' : ''}`} style={{ gridColumn: `span ${b.w}`, gridRow: `span ${b.h}` }} role="button" tabIndex={0} aria-label={`${nomeDe(b.t, L)}${L.g[b.t] ? `, ${fmt(L.g[b.t].valor)} ${L.g[b.t].un}` : ''}`}
          onPointerDown={(ev) => down(ev, b)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => clearTimeout(seg.current)} onClick={() => toca(b)}
          onKeyDown={(ev) => { if (ev.key === 'Enter') toca(b); if (ed && ev.key === 'ArrowRight') mover(b.id, 1); if (ed && ev.key === 'ArrowLeft') mover(b.id, -1); }}>
          <Conteudo b={b} />
          {ed && sel === b.id && <span class="f-puxa" aria-hidden="true" onPointerDown={(ev) => { ev.stopPropagation(); (ev.currentTarget as Element).setPointerCapture(ev.pointerId); rz.current = { id: b.id, x: ev.clientX, y: ev.clientY, w: b.w, h: b.h }; }}
            onPointerMove={(ev) => { const r = rz.current; if (!r) return; const cw = (grade.current!.clientWidth + 8) / 4, ch = parseFloat(getComputedStyle(grade.current!).gridAutoRows) + 8, w = Math.max(1, Math.min(4, Math.round(r.w + (ev.clientX - r.x) / cw))), h = Math.max(1, Math.min(4, Math.round(r.h + (ev.clientY - r.y) / ch))); if (w !== b.w || h !== b.h) muta(b.id, { w, h }); }}
            onPointerUp={() => { rz.current = null; }} onPointerCancel={() => { rz.current = null; }} />}
        </div>))}{bl.length === 0 && <p class="f-vazio">Espaço vazio. Toque em Adicionar para trazer um bloco.</p>}</div></main>
      {msg && <button class="f-msg" onClick={() => setMsg('')}>{msg}<Ic n="fechar" t={18} /></button>}
      {ed ? <footer class="f-fer">
        {S && <><p><strong>{nomeDe(S.t, L)}</strong>{S.w} por {S.h}</p><div>
          <button onClick={() => mover(S.id, -1)}><Ic n="voltar" />Antes</button><button onClick={() => mover(S.id, 1)}><Ic n="direita" />Depois</button>
          <button onClick={() => muta(S.id, { w: S.w === 4 ? 1 : S.w + 1 })}><b>{S.w}</b>Largura</button><button onClick={() => muta(S.id, { h: S.h === 4 ? 1 : S.h + 1 })}><b>{S.h}</b>Altura</button>
          <button disabled={formatos(S.t).length < 2} onClick={() => { const l = formatos(S.t); muta(S.id, { f: l[(l.indexOf(S.f ?? 'numero') + 1) % l.length] }); }}><Ic n="curva" />{FMT[S.f ?? 'numero']}</button><button onClick={() => { const i = CORES.findIndex((c) => c[0] === (S.c ?? '')); muta(S.id, { c: CORES[(i + 1) % CORES.length][0] }); }}><b class="f-am" data-cor={S.c || undefined} data-t={S.t} />{CORES.find((c) => c[0] === (S.c ?? ''))![1]}</button><button onClick={() => { const l = OPC.est.map((x) => x[0]), i = l.indexOf(S.e ?? gosto.est); muta(S.id, { e: l[(i + 1) % l.length] }); }}><Ic n="ficha" />{OPC.est.find((x) => x[0] === (S.e ?? gosto.est))![1]}</button>
          <button onClick={() => { troca(bl.filter((b) => b.id !== S.id)); setSel(null); }}><Ic n="fechar" />Tirar</button></div></>}
        <div class="f-fim"><button onClick={() => setGav(true)}><Ic n="mais" />Bloco</button><button onClick={() => setVerG(true)}><Ic n="ajuste" />Cores</button><button onClick={() => { const p = PADRAO().find((x) => x.nome === E.nome); if (p) { troca(p.bl); setMsg(`${E.nome} voltou ao original.`); } else { guarda(esp.filter((_, i) => i !== at)); setAt(0); setMsg(`Espaço ${E.nome} apagado.`); } setSel(null); }}>{E.meu ? 'Apagar' : 'Original'}</button><button class="f-ok" onClick={() => { setEd(false); setSel(null); }}>Pronto</button></div>
      </footer> : <footer class="f-pe"><button onClick={() => setEd(true)}><Ic n="ajuste" />Montar</button><button class="f-bus" onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" />Funções</button><button disabled={L.semSinal} aria-pressed={e.hold} onClick={() => muda({ hold: !e.hold })}><Ic n={e.hold ? 'tocar' : 'pausa'} />{e.hold ? 'Ler' : 'Parar'}</button></footer>}
      {(gav || nome != null) && <div class="fo-fundo" onClick={() => { setGav(false); setNome(null); }}><div class={`fo${gav ? ' fo-alta' : ''}`} role="dialog" aria-modal="true" aria-label={gav ? 'Adicionar bloco' : 'Novo espaço'} onClick={(ev) => ev.stopPropagation()}>
        <div class="fo-topo"><h2>{gav ? 'Adicionar bloco' : 'Salvar como novo espaço'}</h2><button class="fo-x" aria-label="Fechar" onClick={() => { setGav(false); setNome(null); }}><Ic n="fechar" /></button></div>
        <div class="fo-corpo">{gav ? <><section class="fo-grupo"><h3>Leituras e gráficos</h3>{[...Object.keys(L.g), ...Object.keys(ESPECIAIS)].map((t) => <button class="fo-item" onClick={() => novo(t)}>{nomeDe(t, L)}<Ic n="mais" /></button>)}</section>
          {['medir', 'consultar', 'atender', 'ajustar'].map((s) => <section class="fo-grupo"><h3>Atalhos, {s}</h3>{FUNCOES.filter((f) => lugar(f, 'f') === `Gaveta, ${s}`).map((f) => <button class="fo-item" onClick={() => novo(`f:${f.nome}`)}>{f.nome}<Ic n="mais" /></button>)}</section>)}</>
          : <form onSubmit={(ev) => { ev.preventDefault(); const n = (nome ?? '').trim(); if (!n) return; const l = [...esp, { nome: n, meu: true, bl: bl.map((b) => ({ ...b })) }]; guarda(l); setAt(l.length - 1); setNome(null); setMsg(`Espaço ${n} salvo neste aparelho.`); }}><p class="fo-nota">Guarda os blocos que estão na tela com um nome seu.</p><label class="f-nome">Nome do espaço<input value={nome ?? ''} maxLength={18} onInput={(ev) => setNome(ev.currentTarget.value)} /></label><button class="f-salva" disabled={!(nome ?? '').trim()}>Salvar espaço</button></form>}</div></div></div>}
      {verG && <div class="fo-fundo f-gs" onClick={() => setVerG(false)}><div class="fo" role="dialog" aria-modal="true" aria-label="Cores e estilo" onClick={(ev) => ev.stopPropagation()}><div class="fo-topo"><h2>Cores e estilo</h2><button class="fo-x" aria-label="Fechar" onClick={() => setVerG(false)}><Ic n="fechar" /></button></div><div class="fo-corpo">
        {(['int', 'est', 'canto'] as const).map((k) => <div class="f-op"><h3>{{ int: 'Intensidade das cores', est: 'Estilo dos blocos', canto: 'Cantos' }[k]}</h3><div>{OPC[k].map(([v, n]) => <button aria-pressed={gosto[k] === v} onClick={() => setGosto({ [k]: v })}>{n}</button>)}</div></div>)}
        <button class="f-rest" onClick={() => setGosto(GOSTO)}>Voltar ao visual original</button><p class="fo-nota">Vale para todos os espaços. Para mudar um bloco só, toque nele em Montar.</p></div></div></div>}
      <Janelas p="f" j={j} abrir={abrir} />
    </div>
  );
}
