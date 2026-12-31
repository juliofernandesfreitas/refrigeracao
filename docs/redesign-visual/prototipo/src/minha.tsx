/** "Montar a minha": combina peças das propostas. Cada peça roda com o próprio desenho dentro de uma casca comum. */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { VNode } from 'preact';
import { Aviso, Forma, Ic, Janelas, LOCAL, Num, fluido, fmt, historico, ler, muda, noLugar, sitTxt, useEstado, type Janela, type Lida, type NomeIc } from './base';
import { Chave, Janelinha, Medir as A1, POS } from './a';
import { PainelDigital, Regua } from './a2';
import { Plano, VISTAS } from './b';
import { Barra, DADOS, Planta as C1 } from './c';
import { Medida, Planta as C2 } from './c2';
import { Medir as D } from './d';
import { Conteudo } from './f';
import { Escada, MiniPT, Tendencia } from './graficos';
import { PropH } from './h';
import { PropJ } from './j';
import { LETRAS, contraste, paleta, regras } from './identidade';

export interface Cfg { inst: string; aval: string; graf: string; nav: string; cor: string; letra: string; ic: string; mov: string }
const PECAS = {
  inst: ['Instrumento', { a1: 'Mostrador analógico', a2: 'Fitas digitais', b: 'Plano P×T', c1: 'Planta clássica', c2: 'Planta detalhada', d: 'Colunas de fluido', f: 'Blocos de pressão', h: 'Modelo 3D', j: 'Órbita' }],
  aval: ['Avaliações', { a1: 'Janelas', a2: 'Réguas segmentadas', b: 'Três números', c1: 'Barras analógicas', c2: 'Fichas compactas', f: 'Blocos de cor', nenhuma: 'Nenhuma' }],
  graf: ['Gráfico extra', { nenhum: 'Nenhum', tend: 'Tendência de 60 s', esc: 'Escada de temperaturas', pt: 'Plano P×T pequeno' }],
  nav: ['Navegação', { barra: 'Barra inferior', chave: 'Chave giratória', trilho: 'Trilho lateral', etapas: 'Etapas e botão central', perguntas: 'Abas de texto' }],
  cor: ['Cores', { original: 'Original de cada peça', refri: 'Identidade única', a1: 'Bancada', a2: 'Bancada digital', b: 'Isoterma', c1: 'Supervisório', c2: 'Supervisório avançado', d: 'Visita', e: 'Engenharia', f: 'Espaço adaptativo', h: 'Digital Twin', i1: 'Minimalismo', j: 'Futurismo' }],
  letra: ['Letra', Object.fromEntries(Object.entries(LETRAS).map(([k, v]) => [k, v[0]]))],
  ic: ['Ícones', { fino: 'Finos', medio: 'Médios', forte: 'Fortes' }],
  mov: ['Movimento', { normal: 'Normal', calmo: 'Reduzido' }],
} as const;
const ORDEM = Object.keys(PECAS) as (keyof Cfg)[];
const op = (k: keyof Cfg) => PECAS[k][1] as Record<string, string>;
export const PRONTAS: [string, Cfg][] = [
  ['Campo, no sol', { inst: 'a2', aval: 'c2', graf: 'nenhum', nav: 'barra', cor: 'i1', letra: 'archivo', ic: 'forte', mov: 'calmo' }],
  ['Oficina', { inst: 'a1', aval: 'a2', graf: 'nenhum', nav: 'chave', cor: 'a1', letra: 'saira', ic: 'forte', mov: 'normal' }],
  ['Análise', { inst: 'b', aval: 'b', graf: 'esc', nav: 'perguntas', cor: 'e', letra: 'encode', ic: 'medio', mov: 'normal' }],
  ['Instalação', { inst: 'c2', aval: 'c2', graf: 'nenhum', nav: 'barra', cor: 'refri', letra: 'archivo', ic: 'medio', mov: 'normal' }],
];
const codigo = (c: Cfg) => ORDEM.map((k) => Object.keys(op(k)).indexOf(c[k]).toString(36)).join('').toUpperCase();
const deCodigo = (s: string): Cfg | null => { const t = s.trim().toLowerCase(); if (t.length !== ORDEM.length) return null; const r = {} as Cfg; for (let i = 0; i < ORDEM.length; i++) { const v = Object.keys(op(ORDEM[i]))[parseInt(t[i], 36)]; if (!v) return null; r[ORDEM[i]] = v; } return r; };

/** Regras conhecidas antes de desenhar. O que depende de espaço é medido depois, na própria tela. */
export function regra(c: Cfg): { trava?: string; avisos: string[] } {
  const a: string[] = [];
  if (c.inst === 'd' && c.nav === 'trilho') return { trava: 'As colunas de fluido precisam da largura toda; o trilho lateral tira 68 px.', avisos: a };
  if (c.inst === 'b' && c.graf === 'pt') a.push('O gráfico pequeno repete o instrumento.');
  if (c.inst === 'd' && c.aval !== 'nenhuma') a.push('As colunas de fluido já mostram as três avaliações; a linha extra repete.');
  if (c.aval === 'nenhuma' && c.inst !== 'd' && c.inst !== 'c2') a.push('Sem avaliações, os superaquecimentos e o sub-resfriamento ficam a um toque, na busca.');
  if ((c.letra === 'geist' || c.letra === 'redhat') && (c.inst === 'a2' || c.aval === 'c2' || c.aval === 'a1')) a.push('Letra larga em peça estreita: confira se algum texto aperta.');
  return { avisos: a };
}

/** Lugar de uma peça: dá a ela a classe de origem, e o CSS que já existe continua valendo. */
const Vaga = ({ cl, luz, children, alt }: { cl: string; luz: string; children: VNode | VNode[]; alt?: string }) => <div class={`p vaga ${cl}`} data-luz={luz} style={alt ? { height: alt } : undefined}>{children}</div>;

function Instrumento({ id, L, abrir }: { id: string; L: Lida; abrir: (j: Janela) => void }) {
  const e = useEstado(), cx = useRef<HTMLDivElement>(null), [w, setW] = useState(412), [v, setV] = useState(() => VISTAS.Tudo(L));
  useLayoutEffect(() => { const o = new ResizeObserver(([x]) => setW(x.contentRect.width)); o.observe(cx.current!); return () => o.disconnect(); }, []);
  const sem = L.c.tEvap == null || L.c.tCondBolha == null, F = <p class="vg-f">Fora da tabela do app para este fluido.</p>;
  const d = { a1: () => <Vaga cl="pa" luz={e.luz}><A1 L={L} abrir={abrir} so /></Vaga>, a2: () => <Vaga cl="pa pdig" luz={e.luz} alt="330px"><PainelDigital L={L} abrir={abrir} so /></Vaga>, b: () => <Vaga cl="pb1" luz={e.luz} alt="360px">{sem ? F : <Plano so L={L} w={w} h={360} base={344} vista={v} setVista={setV} />}</Vaga>,
    c1: () => <Vaga cl="pc" luz={e.luz}><C1 L={L} ir={() => abrir({ t: 'busca' })} /></Vaga>, c2: () => <Vaga cl="pc2" luz={e.luz}><C2 L={L} ir={() => abrir({ t: 'busca' })} abrir={abrir} foco={null} /></Vaga>, d: () => <Vaga cl="pd" luz={e.luz}>{sem ? F : <D L={L} abrir={abrir} />}</Vaga>,
    f: () => <Vaga cl="pf" luz={e.luz}><div class="f-grade">{['pBaixa', 'pAlta'].map((t, i) => <button class="f-b f-e-cheio f-w2 f-h2" data-t={t} style={{ gridColumn: 'span 2', gridRow: 'span 2' }} onClick={() => abrir({ t: 'valor', id: t })}><Conteudo b={{ id: i, t, w: 2, h: 2 }} /></button>)}</div></Vaga>,
    h: () => <Vaga cl="ph" luz={e.luz} alt="430px"><PropH so /></Vaga>, j: () => <Vaga cl="pj" luz={e.luz}><PropJ so /></Vaga> }[id]!;
  return <div ref={cx} class={`vg-i vg-${id}`}>{d()}</div>;
}
function Avaliacoes({ id, L, abrir }: { id: string; L: Lida; abrir: (j: Janela) => void }) {
  const e = useEstado(), { g } = L, tres = ['saEvap', 'saTotal', 'sr'], h = historico(e);
  if (id === 'a1') return <Vaga cl="pa" luz={e.luz}><div class="a-jans">{tres.map((k) => <Janelinha g={g[k]} abrir={abrir} />)}</div></Vaga>;
  if (id === 'a2') return <Vaga cl="pa pdig" luz={e.luz}><div class="rgs">{tres.map((k) => <Regua g={g[k]} h={h} abrir={abrir} />)}</div></Vaga>;
  if (id === 'b') return <Vaga cl="pb1" luz={e.luz}><div class="b-tres">{tres.map((k) => <button class={`s-${g[k].sit}`} onClick={() => abrir({ t: 'valor', id: k })}><span class="b-n">{g[k].curto}</span><strong><Num v={g[k].valor} /><small>K</small></strong><span class="b-s"><Forma sit={g[k].sit} />{sitTxt(g[k])}</span></button>)}</div></Vaga>;
  if (id === 'c1') return <Vaga cl="pc" luz={e.luz}><div class="c-bs">{DADOS.Sistema.map((k) => <Barra g={g[k]} abrir={abrir} />)}</div></Vaga>;
  if (id === 'c2') return <Vaga cl="pc2" luz={e.luz}><div class="mds2">{DADOS.Sistema.map((k) => <Medida g={g[k]} abrir={abrir} />)}</div></Vaga>;
  if (id === 'f') return <Vaga cl="pf" luz={e.luz}><div class="f-grade vg-f3">{tres.map((t, i) => <button class="f-b f-e-cheio f-w2 f-h1" data-t={t} onClick={() => abrir({ t: 'valor', id: t })}><Conteudo b={{ id: i, t, w: 2, h: 1 }} /></button>)}</div></Vaga>;
  return null;
}

const DEST: [string, NomeIc][] = [['Medir', 'mostrador'], ['Consultar', 'livro'], ['Atender', 'ficha'], ['Ajustar', 'ajuste']];
export function Minha({ c }: { c: Cfg }) {
  const e = useEstado(), L = ler(e), [j, abrir] = useState<Janela>(null), [d, setD] = useState(0), [pos, setPos] = useState(3);
  const base = c.cor === 'original' ? 'c2' : c.cor, chave = c.nav === 'chave', onde = chave ? POS[pos].nome : DEST[d][0], casa = chave ? pos === 3 : d === 0, lista = noLugar(chave ? 'a' : 'i', onde);
  const B = (n: string, ic: NomeIc, i: number, cl = '') => <button class={cl} aria-current={i === d ? 'page' : undefined} onClick={() => setD(i)}><Ic n={ic} />{n}</button>;
  const Busca = <button onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" />Funções</button>, Para = <button disabled={L.semSinal} aria-pressed={e.hold} onClick={() => muda({ hold: !e.hold })}><Ic n={e.hold ? 'tocar' : 'pausa'} />{e.hold ? 'Ler' : 'Parar'}</button>;
  const nav = chave ? <Vaga cl="pa" luz={e.luz} alt="112px"><Chave pos={pos} setPos={setPos} /></Vaga>
    : c.nav === 'etapas' ? <nav class="mm-et"><div>{DEST.map(([n], i) => <button aria-current={i === d ? 'step' : undefined} onClick={() => setD(i)}><b />{n}</button>)}</div><div class="mm-dk">{Para}<button class="mm-ct" aria-label="Buscar em todas as funções" onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" t={28} /></button><button onClick={() => setD((d + 1) % 4)}>{DEST[(d + 1) % 4][0]}<Ic n="direita" /></button></div></nav>
    : c.nav === 'perguntas' ? <nav class="mm-ab">{DEST.map(([n], i) => <button aria-current={i === d ? 'page' : undefined} onClick={() => setD(i)}>{n}</button>)}</nav>
    : <nav class={c.nav === 'trilho' ? 'mm-tr' : 'mm-bi'}>{DEST.map(([n, ic], i) => B(n, ic, i))}{Busca}</nav>;
  return (
    <div class={`mm mm-ic-${c.ic}${c.mov === 'calmo' ? ' mm-calmo' : ''}${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <style>{regras('.mm', c.cor === 'original' ? null : c.cor, c.letra, e.luz)}{`.mm{${Object.entries(paleta(base, e.luz)).map(([k, v]) => `--${k}:${v}`).join(';')};font-family:${LETRAS[c.letra][1] || "'Archivo'"},sans-serif}`}</style>
      <header class="mm-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{LOCAL}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={16} /></span></button><Aviso lida={L} />{(chave || c.nav === 'perguntas') && <button class="mm-lu" aria-label="Todas as funções" onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" /></button>}</header>
      <div class={`mm-meio${c.nav === 'trilho' ? ' tr' : ''}`}><main class="mm-corpo">{casa ? <>
        <Instrumento key={c.inst} id={c.inst} L={L} abrir={abrir} /><Avaliacoes id={c.aval} L={L} abrir={abrir} />
        {c.graf !== 'nenhum' && <Vaga cl="pe vg-g" luz={e.luz}><div class="e-p">{c.graf === 'tend' ? <><b>{L.g.saEvap.curto}, último minuto simulado</b><Tendencia h={historico(e)} k="saEvap" g={L.g.saEvap} w={360} a={92} /></> : c.graf === 'esc' ? <><b>Temperaturas, °C</b><Escada L={L} /></> : <><b>Plano P×T</b><MiniPT L={L} e={e} w={360} a={150} /></>}</div></Vaga>}
        {c.nav !== 'etapas' && <div class="mm-ac">{Para}<button class="mm-dg" onClick={() => abrir({ t: 'funcao', f: noLugar('i', 'Medir').find((f) => f.nome.startsWith('Resultado'))! })}>Ver diagnóstico</button></div>}
      </> : <div class="mm-li"><h2>{onde}</h2>{lista.map((f) => <button onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={20} /></button>)}</div>}</main>{c.nav === 'trilho' && nav}</div>
      {c.nav !== 'trilho' && nav}
      <div class={`p vg-j pc2`} data-luz={e.luz}><Janelas p="i" j={j} abrir={abrir} /></div>
    </div>
  );
}

const CH = 'redesenho.minhas.v1';
export function useMinha() {
  const [c, setC] = useState<Cfg>(() => deCodigo(new URLSearchParams(location.search).get('mm') ?? '') ?? PRONTAS[3][1]);
  const [salvas, setS] = useState<[string, string][]>(() => { try { return JSON.parse(localStorage.getItem(CH) ?? '[]'); } catch { return []; } });
  return { c, setC, salvas, guarda: (l: [string, string][]) => { setS(l); try { localStorage.setItem(CH, JSON.stringify(l)); } catch { /* vale até fechar */ } } };
}
export function Controles({ m, raiz }: { m: ReturnType<typeof useMinha>; raiz: () => HTMLElement | null }) {
  const e = useEstado(), { c, setC, salvas, guarda } = m, [med, setMed] = useState<{ sobra: number; largo: number } | null>(null), [cod, setCod] = useState(''), [erro, setErro] = useState(''), r = regra(c);
  // Mede na tela montada: quanto passa da altura e se alguma peça estoura na largura.
  useLayoutEffect(() => { const t = setTimeout(() => { const x = raiz()?.querySelector<HTMLElement>('.mm-corpo'); if (x) setMed({ sobra: Math.max(0, x.scrollHeight - x.clientHeight), largo: Math.max(0, x.scrollWidth - x.clientWidth) }); }, 350); return () => clearTimeout(t); }, [JSON.stringify(c), e.zoom, e.luz]);
  const p = c.cor === 'original' ? null : paleta(c.cor, e.luz), ct = p ? Math.min(...['tinta', 'suave', 'baixa', 'alta', 'alarme', 'verde'].flatMap((k) => ['fundo', 'sup', 'sup2'].map((f) => contraste(p[k], p[f])))) : null;
  const bom = !r.trava && (med?.largo ?? 0) < 2;
  return <div class="mm-ctl">
    <div class={`mm-st${bom ? '' : ' nao'}`} role="status"><strong>{r.trava ? 'Combinação incompatível' : (med?.largo ?? 0) >= 2 ? 'Uma peça passa da largura' : (med?.sobra ?? 0) > 2 ? 'Funciona, com rolagem' : 'Cabe na tela, sem rolar'}</strong>
      <ul>{r.trava && <li>{r.trava}</li>}{r.avisos.map((a) => <li>{a}</li>)}{(med?.sobra ?? 0) > 2 && <li>Passa {Math.round(med!.sobra)} px da altura.</li>}{ct != null && <li>Menor contraste da paleta: {fmt(ct)} para 1.</li>}</ul></div>
    <div class="k-g"><span>Começar por</span><div class="k-ops k-lin">{PRONTAS.map(([n, x]) => <button aria-pressed={codigo(x) === codigo(c)} onClick={() => setC(x)}>{n}</button>)}</div></div>
    {ORDEM.map((k) => <label class="mm-sel"><span>{PECAS[k][0]}</span><select value={c[k]} onChange={(ev) => { const n = { ...c, [k]: ev.currentTarget.value }; if (k === 'inst' && n.inst === 'd') n.aval = 'nenhuma'; setC(n); }}>{Object.entries(op(k)).map(([v, n]) => <option value={v} disabled={!!regra({ ...c, [k]: v }).trava}>{n}</option>)}</select></label>)}
    <div class="k-g"><span>Código desta combinação: <b class="mm-cod">{codigo(c)}</b></span><div class="k-ops k-lin"><button onClick={() => guarda([[`Minha ${salvas.length + 1}`, codigo(c)], ...salvas].slice(0, 6) as [string, string][])}>Salvar</button>{salvas.map(([n, x]) => <button onClick={() => { const y = deCodigo(x); if (y) setC(y); }}>{n}</button>)}{salvas.length > 0 && <button onClick={() => guarda([])}>Apagar salvas</button>}</div></div>
    <form class="mm-form" onSubmit={(ev) => { ev.preventDefault(); const y = deCodigo(cod); if (y && !regra(y).trava) { setC(y); setErro(''); } else setErro('Código não reconhecido. São 8 letras ou números.'); }}><label>Abrir por código<input value={cod} maxLength={8} onInput={(ev) => setCod(ev.currentTarget.value)} /></label><button>Abrir</button></form>{erro && <small>{erro}</small>}
  </div>;
}
