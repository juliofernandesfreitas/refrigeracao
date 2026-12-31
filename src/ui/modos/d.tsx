/** Modo Atendimento (Visita): o app acompanha o atendimento. O estado do fluido vira altura numa coluna de vidro e cobre. */
import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, Num, fluido, fmt, fmtP, guardar, noLugar, rotUn, sitTxt, tresDe, useEstado, useGuardado, useJanela, useLer, type Grandeza, type Janela, type Lida } from './base';
import type { PropsNavegacao } from './modulos';
import css from '../../estilo/modos/d.css?inline';
import { RAMPA_MS, useDesperto } from './movimento';

const ETAPAS = [
  ['Chegar', 'Cliente, aparelho e o que ele sente'], ['Medir', ''], ['Entender', 'O que as medidas dizem'], ['Agir', 'Peças, ajustes e parâmetros'], ['Registrar', 'O que fica guardado'],
] as const;

/* Coluna: a altura é temperatura. Em cada tubo, na pressão daquele lado, abaixo da saturação é líquido e acima é vapor. */
const W = 176, H = 440, T0 = -30, T1 = 48, TOPO = 24, BASE = H - 24;
const yT = (t: number) => BASE - ((Math.max(T0, Math.min(T1, t)) - T0) / (T1 - T0)) * (BASE - TOPO);
const TUBO = { alta: 8, baixa: 98 }, LT = 58;

type Tela = CanvasRenderingContext2D;
const lados = (L: Lida, esc: boolean) => [
  { x: TUBO.alta, ys: L.c.tCondBolha === null ? null : yT(L.c.tCondBolha), cor: esc ? ['#FF9A3D', '#C3261D', 'rgba(255,140,80,.30)'] : ['#FF9436', '#D22F1E', 'rgba(255,150,90,.42)'], sondas: [L.l.tLiquido], sem: 0.37 },
  { x: TUBO.baixa, ys: L.c.tEvap === null ? null : yT(L.c.tEvap), cor: esc ? ['#35E0D0', '#0A5CC9', 'rgba(60,200,235,.30)'] : ['#1CC9C4', '#0A5CC9', 'rgba(70,190,235,.42)'], sondas: [L.l.tSaidaEvap, L.l.tSuccao], sem: 0 },
];
const recorte = (ctx: Tela, x: number) => { ctx.beginPath(); ctx.roundRect(x, TOPO - 8, LT, BASE - TOPO + 16, 26); };

/** Atrás do líquido: o vapor, mais denso junto à superfície. Só muda com a leitura. */
function pintaFundo(ctx: Tela, L: Lida, esc: boolean) {
  ctx.clearRect(0, 0, W, H);
  for (const { x, ys, cor } of lados(L, esc)) { if (ys === null) continue; ctx.save(); recorte(ctx, x); ctx.clip(); const g = ctx.createLinearGradient(0, TOPO, 0, ys); g.addColorStop(0, esc ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.75)'); g.addColorStop(1, cor[2]); ctx.fillStyle = g; ctx.fillRect(x, 0, LT, H); ctx.restore(); }
}
/** Peça de cobre: tampa ou abraçadeira de sensor. */
function cobre(ctx: Tela, x: number, y: number, h: number, ext: number, raio: number) {
  const k = ctx.createLinearGradient(x - ext, 0, x + LT + ext, 0);
  k.addColorStop(0, '#5E2A10'); k.addColorStop(0.16, '#C8743C'); k.addColorStop(0.27, '#FFE0C2'); k.addColorStop(0.4, '#E08E52'); k.addColorStop(0.75, '#A85422'); k.addColorStop(1, '#4E210B');
  ctx.fillStyle = k; ctx.beginPath(); ctx.roundRect(x - ext, y, LT + ext * 2, h, raio); ctx.fill();
}
/** Na frente do líquido: vidro, contorno e tampas. Não depende da leitura: é feito uma vez por tema. */
function pintaFrente(ctx: Tela, esc: boolean) {
  for (const x of [TUBO.alta, TUBO.baixa]) {
    ctx.save(); recorte(ctx, x); ctx.clip();
    // Vidro: brilho lateral e sombra de volume.
    const g = ctx.createLinearGradient(x, 0, x + LT, 0);
    g.addColorStop(0, 'rgba(0,20,30,.42)'); g.addColorStop(0.1, 'rgba(0,20,30,.05)'); g.addColorStop(0.2, 'rgba(255,255,255,.6)'); g.addColorStop(0.27, 'rgba(255,255,255,.08)'); g.addColorStop(0.78, 'rgba(255,255,255,0)'); g.addColorStop(0.9, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,20,30,.45)');
    ctx.fillStyle = g; ctx.fillRect(x, 0, LT, H);
    ctx.restore();
    ctx.strokeStyle = esc ? 'rgba(190,230,240,.5)' : 'rgba(4,33,43,.45)'; ctx.lineWidth = 1.2; recorte(ctx, x); ctx.stroke();
    cobre(ctx, x, 2, 24, 1, 9); cobre(ctx, x, H - 26, 24, 1, 9); ctx.fillStyle = 'rgba(60,20,0,.35)'; ctx.fillRect(x - 1, 21, LT + 2, 2); ctx.fillRect(x - 1, H - 23, LT + 2, 2);
  }
}
/** O que se move: líquido ondulando de leve e bolhas, que são ilustração e sobem até a superfície. */
function pintaVivo(ctx: Tela, L: Lida, esc: boolean, t: number) {
  for (const { x, ys, cor, sem } of lados(L, esc)) {
    if (ys === null) continue; ctx.save(); recorte(ctx, x); ctx.clip();
    const linha = () => { for (let i = 0; i <= LT; i += 4) { const yy = ys + Math.sin(i * 0.13 + t * 1.6) * 1.6; if (i) ctx.lineTo(x + i, yy); else ctx.moveTo(x, yy); } };
    const g = ctx.createLinearGradient(0, ys, 0, BASE); g.addColorStop(0, cor[0]); g.addColorStop(1, cor[1]);
    ctx.beginPath(); linha(); ctx.lineTo(x + LT, H); ctx.lineTo(x, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); linha(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 0.9; ctx.beginPath();
    for (let i = 0; i < 13; i++) {
      const r = 1.6 + ((i * 7) % 5) * 0.8, prof = BASE - ys + 4, k = (((i * 0.618 + sem + t * (0.05 + (i % 4) * 0.018)) % 1) + 1) % 1;
      const bx = x + 9 + ((i * 23.7 + sem * 50) % (LT - 18)) + Math.sin(t * 1.3 + i) * 2, by = BASE + 4 - k * prof;
      ctx.moveTo(bx + r, by); ctx.arc(bx, by, r, 0, 7);
    }
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

function Coluna({ L }: { L: Lida }) {
  const e = useEstado(), ref = useRef<HTMLCanvasElement>(null), cur = useRef(L), refaz = useRef<() => void>(() => {}); cur.current = L;
  const anda = !e.hold && L.origem === 'aoVivo', desperto = useDesperto(L.fora.map((x) => x.id + x.sit).join(), anda), vivo = anda && desperto, alvo = useRef(vivo), fase = useRef(4.2); alvo.current = vivo;
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!, k = Math.min(3, Math.max(1, devicePixelRatio)), camada = () => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d')!; x.scale(k, k); return x; };
    cv.width = W * k; cv.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0);
    // Vidro, vapor e cobre ficam prontos: a cada quadro só o líquido e as bolhas são desenhados. O vapor é refeito quando o nível anda um ponto.
    const fundo = camada(), frente = camada(), esc = e.luz === 'escuro', calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let chave = '', id = 0, ant = 0, vel = alvo.current && !calmo ? 1 : 0, visivel = true;
    pintaFrente(frente, esc);
    const desenha = () => {
      const l = cur.current;
const ls = lados(l, esc), c = ls.map((x) => (x.ys === null ? '' : Math.round(x.ys))).join(); if (c !== chave) { chave = c; pintaFundo(fundo, l, esc); }
      ctx.clearRect(0, 0, W, H); ctx.drawImage(fundo.canvas, 0, 0, W, H); pintaVivo(ctx, l, esc, fase.current); ctx.drawImage(frente.canvas, 0, 0, W, H);
      // Abraçadeiras dos sensores, na altura da temperatura medida.
      for (const { x, sondas } of ls) for (const t of sondas) if (t !== null) cobre(ctx, x, yT(t) - 4, 8, 4, 3);
    };
    const passo = (ms: number) => {
      const dt = ant ? Math.min(50, ms - ant) : 8; ant = ms; const quer = alvo.current && !calmo ? 1 : 0;
      vel = quer > vel ? Math.min(1, vel + dt / RAMPA_MS) : Math.max(quer, vel - dt / RAMPA_MS); fase.current += (dt / 1000) * vel; desenha();
      if ((vel > 0 || quer) && visivel) id = requestAnimationFrame(passo); else { id = 0; ant = 0; }
    };
    // Parada, a coluna só é desenhada de novo quando a leitura ou a situação muda.
    refaz.current = () => { if (id || !visivel) return; if (alvo.current && !calmo) id = requestAnimationFrame(passo); else desenha(); };
    desenha(); refaz.current();
    // Fora da tela, para.
    const io = new IntersectionObserver(([x]) => { visivel = x.isIntersecting; if (visivel) refaz.current(); }); io.observe(cv);
    return () => { visivel = false; cancelAnimationFrame(id); io.disconnect(); refaz.current = () => {}; };
  }, [e.luz]);
  useEffect(() => { refaz.current(); });
  return <canvas ref={ref} class="d-cv" style={{ width: `${W}px`, height: `${H}px` }} aria-hidden="true" />;
}

function Medir({ L, abrir }: { L: Lida; abrir: (j: Janela, ev?: Event) => void }) {
  const e = useEstado(), { g, l, c } = L, X = 14;
  const y = (t: number) => yT(t), xb = X + TUBO.baixa + LT, em = (t: number | null) => (t === null ? null : yT(t)), ye = em(c.tEvap), ys = em(l.tSaidaEvap), yt = em(l.tSuccao), yq = em(l.tLiquido), semSat = (l.pBaixa !== null && c.tEvap === null) || (l.pAlta !== null && c.tCondBolha === null);
  // Com capilar não há faixa de SA no evaporador: o destaque é o SA total, e o DTD fica no meio.
  const comEvap = tresDe(L)[0] === 'saEvap', meio = comEvap ? g.saTotal : g.dtd, heroi = comEvap ? g.saEvap : g.saTotal, yh = comEvap ? ys : yt;
  const chave = (a: number, b: number, x: number) => `M${xb + 5} ${a}H${x}V${b}H${xb + 5}`;
  const Cart = ({ g: v, cls, topo }: { g: Grandeza; cls: string; topo: number }) => (
    <button class={`d-n ${cls} s-${v.sit}`} style={{ top: `${topo}px` }} onClick={(ev) => abrir({ t: 'valor', id: v.id }, ev)}>
      <span>{v.curto}</span><strong><Num v={v.valor} />{v.valor !== null && <small>K</small>}</strong><em><Forma sit={v.sit} />{sitTxt(v)}</em></button>);
  return (
    <>
      <div class="d-cena" style={{ height: `${H}px` }}>
        <Coluna L={L} />
        <svg class="d-lig" width="398" height={H} aria-hidden="true">
          {comEvap && ye !== null && yt !== null && <><path class="lg-t" d={chave(yt, ye, xb + 20)} /><path class="lg-t" d={`M${xb + 20} ${(yt + ye) / 2 - (yt < 200 ? 30 : 0)}C${xb + 32} ${(yt + ye) / 2 - 30} ${xb + 22} 186 ${xb + 38} 186`} /></>}
          {ye !== null && yh !== null && <><path class="lg-e" d={chave(yh, ye, xb + 11)} /><path class="lg-e" d={`M${xb + 11} ${(yh + ye) / 2}C${xb + 34} ${(yh + ye) / 2} ${xb + 18} 304 ${xb + 38} 304`} /></>}
          {yq !== null && <path class="lg-s" d={`M${X + TUBO.alta + LT + 5} ${yq}H${xb + 38}`} />}
          {[-20, 0, 20, 40].map((t) => <g class="lg-g"><path d={`M${X + 69} ${y(t)}h5M${X + 90} ${y(t)}h5`} /><text x={X + 82} y={y(t) + 4} text-anchor="middle">{fmt(t, 0)}</text></g>)}
        </svg>
        <Cart g={g.sr} cls="d-sr" topo={Math.max(2, Math.min(56, (yq ?? 98) - 48))} /><Cart g={meio} cls="d-tot" topo={140} /><Cart g={heroi} cls="d-heroi" topo={250} />
        <p class="d-ilu">{semSat ? `Com esta pressão, a saturação do ${fluido(e.fluido).rotulo} sai da tabela do app.` : 'Altura em °C. Abaixo do nível é líquido, acima é vapor. Bolhas, vidro e cobre são ilustração.'}</p>
      </div>
      <div class="d-pr">{(['pAlta', 'pBaixa'] as const).map((k) => { const s = g[k === 'pBaixa' ? 'dtd' : 'ctoa']; return (
        <button class={`d-${g[k].lado}`} onClick={(ev) => abrir({ t: 'valor', id: k }, ev)}><span>{g[k].nome}</span><strong>{fmtP(l[k], e.unidade)}<small>{rotUn(e.unidade)}</small></strong><em>{k === 'pAlta' ? 'condensa' : 'evapora'} a {fmt(g[k === 'pAlta' ? 'tBolha' : 'tEvap'].valor)} °C<br />{s.curto} {fmt(s.valor)} K, {sitTxt(s)}</em></button>); })}</div>
    </>
  );
}

/** Etapas e comandos. Guarda a etapa aqui, para um deslize não redesenhar a tela toda no meio do gesto. */
function Nav({ trilho, abrir }: { trilho: RefObject<HTMLDivElement>; abrir: (n: Janela) => void }) {
  const ler = useLer(), [et, setEt] = useGuardado('d.etapa', 1), atual = useRef(et); atual.current = et;
  const vai = (i: number, suave = true) => { const t = trilho.current; if (t) t.scrollTo({ left: i * t.clientWidth, behavior: suave ? 'smooth' : 'auto' }); };
  useLayoutEffect(() => {
    const t = trilho.current!; vai(atual.current, false);
    const f = () => { if (!t.clientWidth) return; const n = Math.max(0, Math.min(4, Math.round(t.scrollLeft / t.clientWidth))); if (n !== atual.current) setEt(n); };
    t.addEventListener('scroll', f, { passive: true }); return () => t.removeEventListener('scroll', f);
  }, []);
  return <nav class="d-nav">
    <div class="d-etapas" style={{ '--i': et }}><i />{ETAPAS.map(([n], i) => <button aria-current={i === et ? 'step' : undefined} onClick={() => vai(i)}><b />{n}</button>)}</div>
    <div class="d-dock">
      <button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.parada ? ler.nome : ler.curto}</button>
      <button class="d-centro1" onClick={() => abrir({ t: 'busca' })} aria-label="Buscar e ver todas as funções"><Ic n="lupa" t={30} /></button>
      <button onClick={() => vai(Math.min(4, et + 1))} disabled={et === 4}>{et === 4 ? 'Fim' : ETAPAS[et + 1][0]}<Ic n="direita" /></button>
    </div>
  </nav>;
}

function Visita() {
  const e = useEstado(), { L } = e, [j, setJ] = useJanela(), trilho = useRef<HTMLDivElement>(null), raiz = useRef<HTMLDivElement>(null), origem = useRef<DOMRect | null>(null);
  const abrir = useMemo(() => (n: Janela, ev?: Event) => { origem.current = n && ev ? (ev.currentTarget as HTMLElement).getBoundingClientRect() : null; setJ(n); }, []);
  /** O número tocado cresce até virar o cartão de detalhe: só posição, tamanho e opacidade, sem fotografar a página. */
  useLayoutEffect(() => {
    const o = origem.current, f = raiz.current?.querySelector<HTMLElement>('.fo'); origem.current = null; if (!j || !o || !f || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = f.getBoundingClientRect(); f.style.transformOrigin = '0 0';
    f.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px) scale(${o.width / r.width},${Math.max(0.2, o.height / r.height)})`, opacity: 0.35 }, { opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.22,1,.32,1)' });
  }, [j]);
  const planos = useMemo(() => ETAPAS.map(([n, sub], i) => (i === 1 ? null : <section class="d-plano" aria-label={n}><div class="d-dentro"><h2>{n}</h2><p class="d-sub">{sub}</p>{noLugar('d', n).map((f) => <button class="d-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={22} /></button>)}</div></section>)), []);
  return (
    <div class={`p pd${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz} ref={raiz}>
      <header class="d-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{e.local}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={18} /></span></button><Aviso lida={L} /></header>
      <div class="d-trilho" ref={trilho}>{planos[0]}<section class="d-plano" aria-label="Medir"><div class="d-dentro"><Medir L={L} abrir={abrir} /></div></section>{planos.slice(2)}</div>
      <Nav trilho={trilho} abrir={abrir} />
      <Janelas p="d" j={j} abrir={abrir} />
    </div>
  );
}

/** Os passos da visita nas outras telas: a bolinha fica na etapa a que a tela pertence. */
function PeDaVisita({ onde, ir, abrir }: PropsNavegacao) {
  const ler = useLer(), et = Math.max(0, ETAPAS.findIndex(([n]) => n === (onde ?? 'Medir'))), vai = (i: number) => { guardar('d.etapa', i); ir(); };
  return <nav class="d-nav"><div class="d-etapas" style={{ '--i': et } as never}><i />{ETAPAS.map(([n], i) => <button aria-current={i === et ? 'step' : undefined} onClick={() => vai(i)}><b />{n}</button>)}</div>
    <div class="d-dock"><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.parada ? ler.nome : ler.curto}</button><button class="d-centro1" onClick={() => abrir({ t: 'busca' })} aria-label="Buscar e ver todas as funções"><Ic n="lupa" t={30} /></button><button onClick={() => vai(Math.min(4, et + 1))} disabled={et === 4}>{et === 4 ? 'Fim' : ETAPAS[et + 1][0]}<Ic n="direita" /></button></div></nav>;
}

export const navegacao = { d: { Pe: PeDaVisita } };
export const estilo = css;
export const modulo = { d: () => <Visita /> };
