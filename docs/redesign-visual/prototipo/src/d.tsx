/** Proposta D, Visita: o app acompanha o atendimento. O estado do fluido vira altura numa coluna de vidro e cobre. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, LOCAL, Num, PARADO, fluido, fmt, fmtP, ler, muda, noLugar, rotUn, sitTxt, useEstado, type Grandeza, type Janela, type Lida, useGuardado } from './base';

const ETAPAS = [
  ['Chegar', 'Cliente, aparelho e o que ele sente'], ['Medir', ''], ['Entender', 'O que as medidas dizem'], ['Agir', 'Peças, ajustes e parâmetros'], ['Registrar', 'O que fica guardado'],
] as const;

/* Coluna: a altura é temperatura. Em cada tubo, na pressão daquele lado, abaixo da saturação é líquido e acima é vapor. */
const W = 176, H = 440, T0 = -30, T1 = 48, TOPO = 24, BASE = H - 24;
const yT = (t: number) => BASE - ((Math.max(T0, Math.min(T1, t)) - T0) / (T1 - T0)) * (BASE - TOPO);
const TUBO = { alta: 8, baixa: 98 }, LT = 58;

function pinta(ctx: CanvasRenderingContext2D, L: Lida, luz: string, t: number) {
  const { l, c } = L, esc = luz === 'escuro';
  ctx.clearRect(0, 0, W, H);
  const lado = (x: number, sat: number, cor: [string, string, string], sondas: number[], sem: number) => {
    const cx = x + LT / 2, ys = yT(sat);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, TOPO - 8, LT, BASE - TOPO + 16, 26); ctx.clip();
    // Vapor: mais denso junto à superfície.
    let g = ctx.createLinearGradient(0, TOPO, 0, ys);
    g.addColorStop(0, esc ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.75)'); g.addColorStop(1, cor[2]);
    ctx.fillStyle = g; ctx.fillRect(x, 0, LT, H);
    // Líquido, com a superfície ondulando de leve.
    const onda = (d: number) => { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, ys); for (let i = 0; i <= LT; i += 4) ctx.lineTo(x + i, ys + Math.sin(i * 0.13 + t * 1.6 + d) * 1.6); ctx.lineTo(x + LT, H); ctx.closePath(); };
    g = ctx.createLinearGradient(0, ys, 0, BASE); g.addColorStop(0, cor[0]); g.addColorStop(1, cor[1]);
    onda(0); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i <= LT; i += 4) { const yy = ys + Math.sin(i * 0.13 + t * 1.6) * 1.6; if (i) ctx.lineTo(x + i, yy); else ctx.moveTo(x, yy); } ctx.stroke();
    // Bolhas: ilustração, sobem até a superfície.
    for (let i = 0; i < 13; i++) {
      const r = 1.6 + ((i * 7) % 5) * 0.8, prof = BASE - ys + 4, k = (((i * 0.618 + sem + t * (0.05 + (i % 4) * 0.018)) % 1) + 1) % 1;
      const bx = x + 9 + ((i * 23.7 + sem * 50) % (LT - 18)) + Math.sin(t * 1.3 + i) * 2, by = BASE + 4 - k * prof;
      ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 0.9; ctx.stroke();
    }
    // Vidro: brilho lateral e sombra de volume.
    g = ctx.createLinearGradient(x, 0, x + LT, 0);
    g.addColorStop(0, 'rgba(0,20,30,.42)'); g.addColorStop(0.1, 'rgba(0,20,30,.05)'); g.addColorStop(0.2, 'rgba(255,255,255,.6)'); g.addColorStop(0.27, 'rgba(255,255,255,.08)'); g.addColorStop(0.78, 'rgba(255,255,255,0)'); g.addColorStop(0.9, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,20,30,.45)');
    ctx.fillStyle = g; ctx.fillRect(x, 0, LT, H);
    ctx.restore();
    ctx.strokeStyle = esc ? 'rgba(190,230,240,.5)' : 'rgba(4,33,43,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x, TOPO - 8, LT, BASE - TOPO + 16, 26); ctx.stroke();
    // Cobre: tampas e as abraçadeiras dos sensores, na altura da temperatura medida.
    const cobre = (y: number, h: number, ext: number, raio: number) => {
      const k = ctx.createLinearGradient(x - ext, 0, x + LT + ext, 0);
      k.addColorStop(0, '#5E2A10'); k.addColorStop(0.16, '#C8743C'); k.addColorStop(0.27, '#FFE0C2'); k.addColorStop(0.4, '#E08E52'); k.addColorStop(0.75, '#A85422'); k.addColorStop(1, '#4E210B');
      ctx.fillStyle = k; ctx.beginPath(); ctx.roundRect(x - ext, y, LT + ext * 2, h, raio); ctx.fill();
    };
    cobre(2, 24, 1, 9); cobre(H - 26, 24, 1, 9); ctx.fillStyle = 'rgba(60,20,0,.35)'; ctx.fillRect(x - 1, 21, LT + 2, 2); ctx.fillRect(x - 1, H - 23, LT + 2, 2);
    sondas.forEach((s) => cobre(yT(s) - 4, 8, 4, 3));
    void cx;
  };
  lado(TUBO.alta, c.tCondBolha!, esc ? ['#FF9A3D', '#C3261D', 'rgba(255,140,80,.30)'] : ['#FF9436', '#D22F1E', 'rgba(255,150,90,.42)'], [l.tLiquido], 0.37);
  lado(TUBO.baixa, c.tEvap!, esc ? ['#35E0D0', '#0A5CC9', 'rgba(60,200,235,.30)'] : ['#1CC9C4', '#0A5CC9', 'rgba(70,190,235,.42)'], [l.tSaidaEvap!, l.tSuccao], 0);
}

function Coluna({ L }: { L: Lida }) {
  const e = useEstado(), ref = useRef<HTMLCanvasElement>(null), cur = useRef(L); cur.current = L;
  const anda = !PARADO && !e.hold && !L.semSinal;
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!, k = Math.min(2, Math.max(1, devicePixelRatio));
    cv.width = W * k; cv.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0, vivo = true, visivel = true;
    const passo = (ms: number) => { if (cur.current.c.tEvap != null && cur.current.c.tCondBolha != null) pinta(ctx, cur.current, e.luz, ms / 1000); if (vivo && visivel && anda && !calmo) id = requestAnimationFrame(passo); };
    passo(anda ? performance.now() : 4200);
    // Fora da tela ou com o app em segundo plano, a coluna para.
    const io = new IntersectionObserver(([x]) => { const era = visivel; visivel = x.isIntersecting; if (visivel && !era && anda) id = requestAnimationFrame(passo); }); io.observe(cv);
    return () => { vivo = false; cancelAnimationFrame(id); io.disconnect(); };
  }, [e.luz, anda, anda ? 0 : e.fluido + e.cen]);
  return <canvas ref={ref} class="d-cv" style={{ width: `${W}px`, height: `${H}px` }} aria-hidden="true" />;
}

export function Medir({ L, abrir }: { L: Lida; abrir: (j: Janela, ev?: Event) => void }) {
  const e = useEstado(), { g, l, c } = L, X = 14;
  if (c.tEvap == null || c.tCondBolha == null) return <p class="d-fora">Com esta pressão, a saturação do {fluido(e.fluido).rotulo} sai da tabela do app.</p>;
  const y = (t: number) => yT(t), xb = X + TUBO.baixa + LT, ye = y(c.tEvap), ys = y(l.tSaidaEvap!), yt = y(l.tSuccao), yq = y(l.tLiquido);
  const chave = (a: number, b: number, x: number) => `M${xb + 5} ${a}H${x}V${b}H${xb + 5}`;
  const Cart = ({ g: v, cls, topo }: { g: Grandeza; cls: string; topo: number }) => (
    <button class={`d-n ${cls} s-${v.sit}`} style={{ top: `${topo}px` }} onClick={(ev) => abrir({ t: 'valor', id: v.id }, ev)}>
      <span>{v.curto}</span><strong><Num v={v.valor} /><small>K</small></strong><em><Forma sit={v.sit} />{sitTxt(v)}</em></button>);
  return (
    <>
      <div class="d-cena" style={{ height: `${H}px` }}>
        <Coluna L={L} />
        <svg class="d-lig" width="398" height={H} aria-hidden="true">
          <path class="lg-t" d={chave(yt, ye, xb + 20)} /><path class="lg-e" d={chave(ys, ye, xb + 11)} />
          <path class="lg-t" d={`M${xb + 20} ${(yt + ye) / 2 - (yt < 200 ? 30 : 0)}C${xb + 32} ${(yt + ye) / 2 - 30} ${xb + 22} 186 ${xb + 38} 186`} />
          <path class="lg-e" d={`M${xb + 11} ${(ys + ye) / 2}C${xb + 34} ${(ys + ye) / 2} ${xb + 18} 304 ${xb + 38} 304`} />
          <path class="lg-s" d={`M${X + TUBO.alta + LT + 5} ${yq}H${xb + 38}`} />
          {[-20, 0, 20, 40].map((t) => <g class="lg-g"><path d={`M${X + 69} ${y(t)}h5M${X + 90} ${y(t)}h5`} /><text x={X + 82} y={y(t) + 4} text-anchor="middle">{fmt(t, 0)}</text></g>)}
        </svg>
        <Cart g={g.sr} cls="d-sr" topo={yq - 48} /><Cart g={g.saTotal} cls="d-tot" topo={140} /><Cart g={g.saEvap} cls="d-heroi" topo={250} />
        <p class="d-ilu">Altura em °C. Abaixo do nível é líquido, acima é vapor. Bolhas, vidro e cobre são ilustração.</p>
      </div>
      <div class="d-pr">{(['pAlta', 'pBaixa'] as const).map((k) => { const s = g[k === 'pBaixa' ? 'dtd' : 'ctoa']; return (
        <button class={`d-${g[k].lado}`} onClick={(ev) => abrir({ t: 'valor', id: k }, ev)}><span>{g[k].nome}</span><strong>{fmtP(l[k], e.unidade)}<small>{rotUn(e.unidade)}</small></strong><em>{k === 'pAlta' ? 'condensa' : 'evapora'} a {fmt(g[k === 'pAlta' ? 'tBolha' : 'tEvap'].valor)} °C<br />{s.curto} {fmt(s.valor)} K, {sitTxt(s)}</em></button>); })}</div>
    </>
  );
}

export function PropD() {
  const e = useEstado(), L = ler(e);
  const [j, setJ] = useState<Janela>(null);
  const [et, setEt] = useGuardado('d.etapa', 1);
  const trilho = useRef<HTMLDivElement>(null);
  /** O número tocado cresce até virar o cartão de detalhe. */
  const abrir = (n: Janela, ev?: Event) => {
    const el = ev?.currentTarget as HTMLElement | undefined, doc = document as Document & { startViewTransition?: (f: () => Promise<void>) => { finished: Promise<void> } };
    if (!el || !doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { setJ(n); return; }
    el.style.setProperty('view-transition-name', 'd-valor');
    doc.startViewTransition(async () => { el.style.removeProperty('view-transition-name'); setJ(n); await new Promise((r) => setTimeout(r, 24)); });
  };
  const vai = (i: number, suave = true) => { const t = trilho.current; if (t) t.scrollTo({ left: i * t.clientWidth, behavior: suave ? 'smooth' : 'auto' }); };
  useEffect(() => { vai(et, false); }, []);
  return (
    <div class={`p pd${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="d-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{LOCAL}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={18} /></span></button><Aviso lida={L} /></header>
      <div class="d-trilho" ref={trilho} onScroll={(ev) => { const t = ev.currentTarget; if (!t.clientWidth) return; const n = Math.max(0, Math.min(4, Math.round(t.scrollLeft / t.clientWidth))); if (n !== et) setEt(n); }}>
        {ETAPAS.map(([n, sub], i) => (
          <section class="d-plano" aria-label={n}><div class="d-dentro">
            {i === 1 ? <Medir L={L} abrir={abrir} /> : <><h2>{n}</h2><p class="d-sub">{sub}</p>{noLugar('d', n).map((f) => <button class="d-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={22} /></button>)}</>}
          </div></section>
        ))}
      </div>
      <nav class="d-nav">
        <div class="d-etapas" style={{ '--i': et }}><i />{ETAPAS.map(([n], i) => <button aria-current={i === et ? 'step' : undefined} onClick={() => vai(i)}><b />{n}</button>)}</div>
        <div class="d-dock">
          <button disabled={L.semSinal} aria-pressed={e.hold} onClick={() => muda({ hold: !e.hold })}><Ic n={e.hold ? 'tocar' : 'pausa'} />{e.hold ? 'Voltar a ler' : 'Parar'}</button>
          <button class="d-centro1" onClick={() => abrir({ t: 'busca' })} aria-label="Buscar e ver todas as funções"><Ic n="lupa" t={30} /></button>
          <button onClick={() => vai(Math.min(4, et + 1))} disabled={et === 4}>{et === 4 ? 'Fim' : ETAPAS[et + 1][0]}<Ic n="direita" /></button>
        </div>
      </nav>
      <Janelas p="d" j={j} abrir={abrir} />
    </div>
  );
}
