/** Isoterma (B), do modo Científico: o plano pressão × temperatura é a tela; tudo é ponto, curva ou distância. */
import type { VNode } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import css from '../../estilo/modos/b.css?inline';
import { temperaturaSaturacao } from '../../core/saturacao';
import { Aviso, Forma, Ic, Janelas, Num, fluido, fmt, fmtP, guardar, noLugar, pressaoSaturacao, psigDe, psigPara, rotUn, sitTxt, useEstado, useGuardado, useJanela, useLer, type Grandeza, type Janela, type Lida } from './base';
import { faixaLetra, useEscalaDaLetra } from './letra';
import type { PropsNavegacao } from './modulos';
import { CASAS, absDe } from './sessao';

const orvalhoAlta = (L: Lida) => (L.l.pAlta === null ? null : temperaturaSaturacao(L.fluido, absDe(L.l.pAlta, L.patm), 'orvalho'));
const QUESTOES = ['Agora', 'Comparar', 'Consultar', 'Registrar'] as const;
interface Vista { t0: number; t1: number; p0: number; p1: number }
const ln = Math.log;
/** O enquadramento inicial. Falta alguma medida: o plano usa uma pressão comum só para se desenhar, sem marcar ponto nenhum. */
export const VISTAS: Record<string, (L: Lida) => Vista> = {
  Tudo: (L) => {
    const pb = L.l.pBaixa === null ? null : absDe(L.l.pBaixa, L.patm), { tEvap, tCondBolha } = L.c, t = [L.l.tSuccao, L.l.tSaidaEvap, L.l.tLiquido].filter((x): x is number => x !== null);
    return { t0: Math.min(-34, (tEvap ?? 0) - 8), t1: Math.max(56, (tCondBolha ?? 0) + 8, ...t.map((x) => x + 6)), p0: pb === null ? absDe(10, L.patm) : Math.min(pb * 0.62, absDe(Math.max(-5, L.l.pBaixa! * 0.2), L.patm)), p1: absDe(Math.max(L.l.pAlta ?? 250, 60) * 2.7, L.patm) };
  },
  Baixa: (L) => { const p = absDe(L.l.pBaixa!, L.patm); return { t0: L.c.tEvap! - 8, t1: Math.max(L.l.tSuccao ?? L.c.tEvap! + 20, L.l.tSaidaEvap ?? -99, L.c.tEvap! + 4) + 9, p0: p * 0.7, p1: p * 1.4 }; },
  Alta: (L) => { const p = absDe(L.l.pAlta!, L.patm), o = orvalhoAlta(L) ?? L.c.tCondBolha! + 1; return { t0: Math.min(L.l.tLiquido ?? L.c.tCondBolha! - 8, L.c.tCondBolha! - 1) - 2.2, t1: o + 1.6, p0: p * 0.957, p1: p * 1.043 }; },
};
const podeVer = (v: string, L: Lida) => (v === 'Baixa' ? L.c.tEvap !== null && L.l.pBaixa !== null : v === 'Alta' ? L.c.tCondBolha !== null && L.l.pAlta !== null : true);
/** Símbolo de cada grandeza: a letra e o índice. */
const SIMBOLO: Record<string, readonly [string, string]> = {
  pBaixa: ['p', 'baixa'], pAlta: ['p', 'alta'], tSaidaEvap: ['T', 'saída'], tSuccao: ['T', 'suc'], tLiquido: ['T', 'líq'], tDescarga: ['T', 'desc'], tCamara: ['T', 'câm'], tExterno: ['T', 'ext'], corrente: ['I', ''],
  tEvap: ['T', 'evap'], tBolha: ['T', 'bolha'], saEvap: ['ΔT', 'SA,evap'], saTotal: ['ΔT', 'SA,total'], sr: ['ΔT', 'SR'], dtd: ['ΔT', 'DTD'], ctoa: ['ΔT', 'CTOA'],
};
const simbolo = (g: Grandeza) => SIMBOLO[g.id] ?? ['x', ''];
const S = ({ g }: { g: Grandeza }) => <span class="sim"><i>{simbolo(g)[0]}</i><sub>{simbolo(g)[1]}</sub></span>;
const bonito = (b: number) => { const m = 10 ** Math.floor(Math.log10(b)), r = b / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };

export function Plano({ L, w, h, base, vista, setVista, so }: { so?: boolean; L: Lida; w: number; h: number; base: number; vista: Vista; setVista: (v: Vista) => void }) {
  const e = useEstado(), lz = faixaLetra(useEscalaDaLetra()), { l, c, g } = L, psig = (p: number) => psigDe(p, L.patm), abs = (p: number) => absDe(p, L.patm);
  const [mira, setMira] = useState<number | null>(null);
  const dedos = useRef(new Map<number, [number, number]>());
  const id = useMemo(() => `b${Math.random().toString(36).slice(2, 7)}`, []);
  const ref = useRef<{ v: Vista; d: number; cx: number; cy: number } | null>(null);
  const X = (t: number) => ((t - vista.t0) / (vista.t1 - vista.t0)) * w;
  const Y = (p: number) => base - ((ln(p) - ln(vista.p0)) / (ln(vista.p1) - ln(vista.p0))) * (base - 8);
  const curva = (cx: 'bolha' | 'orvalho') => {
    const pts: string[] = [], passo = (vista.t1 - vista.t0) / 90;
    for (let t = vista.t0 - passo; t <= vista.t1 + passo; t += passo) { const p = pressaoSaturacao(e.fluido, t, cx); if (p != null) pts.push(`${X(t).toFixed(1)} ${Y(p).toFixed(1)}`); }
    return pts;
  };
  const [bolha, orv] = useMemo(() => [curva('bolha'), curva('orvalho')], [e.fluido, vista.t0, vista.t1, vista.p0, vista.p1, w, base]);
  const pt = bonito((vista.t1 - vista.t0) / 6), pp = bonito((psigPara(psig(vista.p1), e.unidade) - psigPara(psig(vista.p0), e.unidade)) / 5);
  const kUn = psigPara(1, e.unidade);
  const tis: number[] = []; for (let t = Math.ceil(vista.t0 / pt) * pt; t <= vista.t1; t += pt) tis.push(t);
  const pis: number[] = []; for (let p = Math.ceil(psigPara(psig(vista.p0), e.unidade) / pp) * pp; p <= psigPara(psig(vista.p1), e.unidade); p += pp) pis.push(p);
  const yb = c.tEvap === null || l.pBaixa === null ? null : Y(abs(l.pBaixa)), ya = c.tCondBolha === null || l.pAlta === null ? null : Y(abs(l.pAlta)), emX = (t: number | null) => (t === null ? null : X(t));
  /** Cota: a distância horizontal é a diferença de temperatura. As etiquetas ocupam lugar: nenhum outro texto entra por cima. */
  const kz = lz === 130 ? 1.13 : lz === 115 ? 1.07 : 1, vistasL = w < 380 ? 176 : lz === 130 ? 190 : 206;
  const ocup: [number, number, number, number][] = so ? [] : [[w - vistasL, base - 78, w, base - 24]];
  const livre = (x0: number, y0: number, x1: number, y1: number) => ocup.every(([a, b, c2, d]) => x1 < a || x0 > c2 || y1 < b || y0 > d);
  const cota = (x1: number, x2: number, y: number, ry: number, gz: Grandeza, cls: string, abaixo = false) => {
    const a = Math.min(x1, x2), b = Math.max(x1, x2), curta = b - a < 74, m = curta ? b + 10 : (a + b) / 2;
    // Etiqueta própria: o número nunca fica por cima de linha ou de curva.
    const sb = simbolo(gz), val = `${fmt(gz.valor)} K`, larg = (42 + sb[1].length * 6.3 + val.length * 9.7) * kz, alt = 29 * kz;
    let y0 = abaixo ? y + 8 : curta ? y - 14 : y - 8 - alt, x0 = Math.max(6, Math.min(w - 6 - larg, curta ? b + 12 : m - larg / 2));
    if (!livre(x0, y0, x0 + larg, y0 + alt)) { const xe = w - vistasL - 6 - larg; if (!so && y0 + alt > base - 78 && xe >= 6) x0 = Math.min(x0, xe); else for (let i = 0; i < 12 && !livre(x0, y0, x0 + larg, y0 + alt); i++) y0 += abaixo ? -6 : 6; }
    ocup.push([x0 - 2, y0 - 2, x0 + larg + 2, y0 + alt + 2]);
    return <g class={`cota ${cls}`}><path class="cota-g" d={`M${x1} ${ry}V${y}M${x2} ${ry}V${y}`} /><path class="cota-h" d={`M${x1} ${y}H${x2}`} />
      {b - a > 16 && <path class="cota-p" d={`M${a} ${y}l8 -4v8zM${b} ${y}l-8 -4v8z`} />}
      <rect class="cota-s" x={x0} y={y0 + 2.5} width={larg} height={alt} rx="9" /><rect class="cota-e" x={x0} y={y0} width={larg} height={alt} rx="9" />
      <text x={x0 + 10} y={y0 + alt * 0.69}><tspan class="stix">{sb[0]}</tspan><tspan class="stix sb" dy="4">{sb[1]}</tspan><tspan dy="-4" class="cota-v" dx="6">{val}</tspan></text></g>;
  };
  // Só se marca o que foi medido: cada ponto e cada distância existe ou não existe.
  const xe = emX(c.tEvap), xs = emX(l.tSaidaEvap), xt = emX(l.tSuccao), xb = emX(c.tCondBolha), xl = emX(l.tLiquido), cotas = <>
    {xe !== null && xs !== null && yb !== null && g.saEvap.valor !== null && cota(xe, xs, yb - 30, yb, g.saEvap, `s-${g.saEvap.sit}`)}
    {xe !== null && xt !== null && yb !== null && g.saTotal.valor !== null && cota(xe, xt, yb + 34, yb, g.saTotal, `s-${g.saTotal.sit}`, true)}
    {xb !== null && xl !== null && ya !== null && g.sr.valor !== null && cota(xb, xl, ya + 34, ya, g.sr, `s-${g.sr.sit}`, xb > w - 130)}</>;
  // Nomes dos pontos: a saída do evaporador embaixo dela; a sucção ao lado do ponto, onde sempre há espaço.
  const nomes: VNode[] = [], topoTxt = 150 + (lz - 100) * 0.7;
  const nome = (t: string, x: number, y: number, larg: number, anc: 'start' | 'middle' | 'end', cl?: string) => { const L0 = larg * kz, a = anc === 'start' ? x : anc === 'end' ? x - L0 : x - L0 / 2; if (a < 2 || a + L0 > w - 2 || !livre(a, y - 13 * kz, a + L0, y + 4)) return false; ocup.push([a, y - 13 * kz, a + L0, y + 4]); nomes.push(<text class={cl} x={x} y={y} text-anchor={anc}>{t}</text>); return true; };
  if (yb !== null && xe !== null) {
    if (xs !== null && xs - xe > 60) nome('saída evap.', xs, yb + 21, 74, 'middle');
    if (xt !== null && xt - xe > 100) nome('sucção', xt + 15, yb + 5, 46, 'start') || nome('sucção', Math.min(xt, w - 34), yb - 17, 46, 'middle');
  }
  const regioes: VNode[] = []; { const n0 = nomes.length; nome('região de líquido', 16, topoTxt - 14, 124, 'start', 'reg');
    [base - 104, (yb ?? base) - 92, base - 130, (yb ?? base) + 100].some((y) => y > topoTxt && y < base - 20 && nome('região de vapor', w - 16, y, 116, 'end', 'reg')); regioes.push(...nomes.splice(n0)); }
  const down = (ev: PointerEvent) => {
    (ev.currentTarget as Element).setPointerCapture(ev.pointerId); dedos.current.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
    const d = [...dedos.current.values()];
    if (d.length === 1) setMira(ev.offsetX);
    if (d.length === 2) { setMira(null); ref.current = { v: vista, d: Math.hypot(d[0][0] - d[1][0], d[0][1] - d[1][1]), cx: (d[0][0] + d[1][0]) / 2, cy: (d[0][1] + d[1][1]) / 2 }; }
  };
  const aplica = (v: Vista, z: number, cx: number, cy: number, nx: number, ny: number) => {
    const dt = (v.t1 - v.t0) * z, dl = (ln(v.p1) - ln(v.p0)) * z;
    if (dt < 1.5 || dt > 130) return;
    const t = v.t0 + (cx / w) * (v.t1 - v.t0), lp = ln(v.p0) + ((base - cy) / (base - 8)) * (ln(v.p1) - ln(v.p0));
    const t0 = t - (nx / w) * dt, l0 = lp - ((base - ny) / (base - 8)) * dl;
    setVista({ t0, t1: t0 + dt, p0: Math.exp(l0), p1: Math.exp(l0 + dl) });
  };
  const move = (ev: PointerEvent) => {
    if (!dedos.current.has(ev.pointerId)) return;
    dedos.current.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
    const d = [...dedos.current.values()], r = ref.current;
    if (d.length === 1 && !r) setMira(ev.offsetX);
    if (d.length === 2 && r) aplica(r.v, r.d / Math.max(20, Math.hypot(d[0][0] - d[1][0], d[0][1] - d[1][1])), r.cx, r.cy, (d[0][0] + d[1][0]) / 2, (d[0][1] + d[1][1]) / 2);
  };
  const up = (ev: PointerEvent) => { dedos.current.delete(ev.pointerId); if (dedos.current.size === 0) { ref.current = null; setMira(null); } };
  const tm = mira == null ? null : vista.t0 + (mira / w) * (vista.t1 - vista.t0);
  const pmB = tm == null ? null : pressaoSaturacao(e.fluido, tm, 'bolha'), pmO = tm == null ? null : pressaoSaturacao(e.fluido, tm, 'orvalho');
  const zona = 10 * Math.max(1, Math.round((vista.t1 - vista.t0) / 90)), passoCor = vista.t1 - vista.t0 > 40 ? zona : pt;
  const faixas: number[] = []; for (let t = Math.floor(vista.t0 / passoCor) * passoCor; t < vista.t1; t += passoCor) faixas.push(t);
  return (
    <svg class="b-plano" width={w} height={h} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onWheel={(ev) => { ev.preventDefault(); aplica(vista, ev.deltaY > 0 ? 1.12 : 0.89, ev.offsetX, ev.offsetY, ev.offsetX, ev.offsetY); }}
      role="img" aria-label={`Plano pressão por temperatura. ${g.saEvap.nome} ${fmt(g.saEvap.valor)} K, ${g.saTotal.nome} ${fmt(g.saTotal.valor)} K, ${g.sr.nome} ${fmt(g.sr.valor)} K`}>
      <defs>
        <linearGradient id={`${id}t`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">{Array.from({ length: 13 }, (_, i) => <stop offset={i / 12} style={{ stopColor: corT(vista.t0 + ((vista.t1 - vista.t0) * i) / 12, e.luz) }} />)}</linearGradient>
        <linearGradient id={`${id}l`} x2="0" y2="1"><stop offset="0" class="lz0" /><stop offset=".55" class="lz1" /><stop offset="1" class="lz2" /></linearGradient>
        <linearGradient id={`${id}q`} x2="1" y2="1"><stop offset="0" class="lq0" /><stop offset="1" class="lq1" /></linearGradient><clipPath id={id}><path d={orv.length ? `M${orv.join('L')}L${w + 40} -40L${w + 40} ${h}L${orv[0].split(' ')[0]} ${h}z` : ''} /></clipPath></defs>
      <rect width={w} height={h} fill={`url(#${id}q)`} />
      {/* Isotermas: a cor segue a temperatura em transição contínua; as linhas finas marcam cada passo do eixo. */}
      <g clip-path={`url(#${id})`}><rect width={w} height={h} fill={`url(#${id}t)`} /><rect width={w} height={h} fill={`url(#${id}l)`} />{faixas.map((t) => <path class="iso" d={`M${X(t)} 0V${h}`} />)}</g>
      {tis.map((t) => <path class="gr" d={`M${X(t)} 0V${base}`} />)}{pis.map((p) => <path class="gr" d={`M0 ${Y(abs(p / kUn))}H${w}`} />)}
      {orv.length > 0 && <><path class="cv-b2" d={`M${orv.join('L')}`} /><path class="cv-b1" d={`M${orv.join('L')}`} /></>}{bolha.length > 0 && <path class="cv" d={`M${bolha.join('L')}`} />}{orv.length > 0 && <path class="cv cv-o" d={`M${orv.join('L')}`} />}
      {regioes}
      {yb !== null && xe !== null && xt !== null && <g class="iso-b"><path d={`M${xe} ${yb}H${xt}`} /></g>}
      {cotas}
      <g class="hl">{yb !== null && [xs, xt].map((x) => x !== null && <circle class="h-b" cx={x} cy={yb} r="13" />)}{ya !== null && xl !== null && <circle class="h-a" cx={xl} cy={ya} r="13" />}</g>
      {yb !== null && <g class="pb"><circle cx={xe!} cy={yb} r="6" class="calc" />{[xs, xt].map((x) => x !== null && <circle cx={x} cy={yb} r="7" />)}</g>}
      {ya !== null && <g class="pa2"><circle cx={xb!} cy={ya} r="6" class="calc" />{xl !== null && <circle cx={xl} cy={ya} r="7" />}</g>}
      <g class="rot">{nomes}</g>
      {pis.map((p) => { const y = Y(abs(p / kUn)); return y > topoTxt && y < base - 26 && livre(8, y - 16, 44, y) && <text class="ex" x="8" y={y - 4}>{fmt(p, pp < 1 ? 1 : 0)}</text>; })}
      {tis.map((t) => X(t) > 18 && X(t) < w - 22 && livre(X(t) - 14, base - 20, X(t) + 14, base - 4) && <text class="ex" x={X(t)} y={base - 7} text-anchor="middle">{fmt(t, pt < 1 ? 1 : 0)}</text>)}
      {mira != null && tm != null && <g class="mira"><path d={`M${mira} 0V${base}`} /><g transform={`translate(${Math.max(6, Math.min(w - 176, mira - 85))} 128)`}><rect width="170" height="66" rx="4" /><text x="12" y="21">{fmt(tm)} °C</text>
        <text x="12" y="40">bolha {pmB == null ? 'fora da tabela' : `${fmtP(psig(pmB), e.unidade)} ${rotUn(e.unidade)}`}</text><text x="12" y="57">orvalho {pmO == null ? 'fora da tabela' : `${fmtP(psig(pmO), e.unidade)} ${rotUn(e.unidade)}`}</text></g></g>}
    </svg>
  );
}
/** Escala térmica: azul frio, turquesa, amarelo, laranja. */
function corT(t: number, luz: string) {
  const f = Math.max(0, Math.min(1, (t + 35) / 90));
  const P = luz === 'claro' ? [[168, 205, 250], [160, 226, 236], [186, 236, 208], [252, 232, 150], [255, 196, 128]] : [[8, 52, 110], [0, 78, 104], [0, 94, 80], [110, 88, 0], [138, 58, 0]];
  const k = f * 4, i = Math.min(3, Math.floor(k)), x = k - i;
  return `rgb(${P[i].map((v, n) => Math.round(v + (P[i + 1][n] - v) * x)).join()})`;
}

function Linha({ g, abrir }: { g: Grandeza; abrir: (j: Janela) => void }) {
  const e = useEstado();
  return <button class={`b-l s-${g.sit}`} onClick={() => abrir({ t: 'valor', id: g.id })}><S g={g} /><span class="b-l-n">{g.nome}<small>{g.tipo}{g.faixa ? `, ${sitTxt(g)}` : ''}</small></span><span class="b-l-v"><Num v={g.valor} casas={g.id === 'pBaixa' || g.id === 'pAlta' ? CASAS[e.unidade] : 1} /> {g.valor !== null && g.un}</span></button>;
}

function Isoterma() {
  const e = useEstado(), lz = faixaLetra(useEscalaDaLetra()), { L } = e, { g } = L, ler = useLer();
  const [j, abrir] = useJanela();
  const [aba, setAba] = useGuardado<(typeof QUESTOES)[number]>('b.aba', 'Agora');
  const [nome, setNome] = useGuardado<string | null>('b.vista', 'Tudo');
  const [livre, setLivre] = useGuardado<Vista | null>('b.livre', null);
  const [nivel, setNivel] = useGuardado('b.nivel', 1);
  const [arr, setArr] = useState<number | null>(null);
  const caixa = useRef<HTMLDivElement>(null), ini = useRef<{ y: number; n: number } | null>(null);
  const [tam, setTam] = useState({ w: 412, h: 848 });
  useLayoutEffect(() => { const o = new ResizeObserver(([x]) => setTam({ w: x.contentRect.width, h: x.contentRect.height })); o.observe(caixa.current!); return () => o.disconnect(); }, []);
  const alturas = [84, lz === 130 ? 336 : lz === 115 ? 300 : 288, tam.h - 150], alt = Math.max(84, Math.min(alturas[2], alturas[nivel] - (arr ?? 0)));
  const vista = livre ?? VISTAS[nome && podeVer(nome, L) ? nome : 'Tudo'](L);
  const foraDaTabela = g.tEvap.foraDaTabela || g.tBolha.foraDaTabela, falta = L.c.tEvap === null || L.c.tCondBolha === null;
  const larga = () => { if (!ini.current) return; ini.current = null; const n = alturas.map((a, i) => [Math.abs(a - alt), i]).sort((a, b) => a[0] - b[0])[0][1]; setNivel(arr != null && Math.abs(arr) < 5 ? (nivel === 1 ? 2 : 1) : n); setArr(null); };
  return (
    <div class={`p pb1${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz} ref={caixa}>
      <Plano L={L} w={tam.w} h={tam.h} base={tam.h - 60 - alturas[Math.min(nivel, 1)] + 4} vista={vista} setVista={(v) => { setLivre(v); setNome(null); }} />
      {falta && <p class="b-fora">{foraDaTabela ? `Com esta pressão, a saturação do ${fluido(e.fluido).rotulo} sai da tabela do app.` : L.origem === 'vazio' ? 'Ligue o manifold ou digite as leituras em Medir: os pontos aparecem na curva.' : 'Falta uma das pressões: o plano marca só o que já foi medido.'}</p>}
      <header class="b-topo">
        <button class="b-fl" onClick={() => abrir({ t: 'fluido' })}><strong>{fluido(e.fluido).rotulo}</strong><span>{e.local}</span></button>
        <button class="b-ic" onClick={() => abrir({ t: 'busca' })} aria-label="Todas as funções"><Ic n="lupa" /></button>
        <Aviso lida={L} />
      </header>
      <div class="b-vistas" role="group" aria-label="Aproximar" style={{ bottom: `${60 + alturas[Math.min(nivel, 1)] + 26}px` }}>{Object.keys(VISTAS).map((v) => <button aria-pressed={nome === v} disabled={!podeVer(v, L)} onClick={() => { setNome(v); setLivre(null); }}>{v}</button>)}</div>
      <section class={`b-folha${arr != null ? ' solta' : ''}`} style={{ height: `${alturas[2]}px`, transform: `translateY(${alturas[2] - alt}px)` }}>
        <button class="b-puxa" aria-label={nivel === 2 ? 'Recolher a tabela' : 'Abrir a tabela'}
          onPointerDown={(ev) => { ini.current = { y: ev.clientY, n: nivel }; ev.currentTarget.setPointerCapture(ev.pointerId); setArr(0); }}
          onPointerMove={(ev) => { if (ini.current) setArr(ev.clientY - ini.current.y); }} onPointerUp={larga} onPointerCancel={larga}
          onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') setNivel(nivel === 2 ? 1 : 2); }}><i /></button>
        {aba === 'Agora' ? <>
          <div class="b-tres">{['saEvap', 'saTotal', 'sr'].map((k) => (
            <button class={`s-${g[k].sit}`} onClick={() => abrir({ t: 'valor', id: k })}><span class="b-n">{g[k].curto}</span><strong><Num v={g[k].valor} /><small>K</small></strong><span class="b-s"><Forma sit={g[k].sit} />{sitTxt(g[k])}</span></button>))}</div>
          <div class="b-pres">{(['pBaixa', 'pAlta'] as const).map((k) => { const s = g[k === 'pBaixa' ? 'dtd' : 'ctoa']; return (
            <button class={`b-${g[k].lado}`} onClick={() => abrir({ t: 'valor', id: k })}><span class="b-n">{g[k].nome}</span><strong>{fmtP(L.l[k], e.unidade)}<small>{rotUn(e.unidade)}</small></strong><span class="b-s2">{s.curto} {fmt(s.valor)} K, {sitTxt(s)}</span></button>); })}</div>
          <div class="b-ac"><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.nome}</button><button class="b-forte" onClick={() => e.acoes.resultado()}>Ver resultado</button></div>
          <div class="b-tab"><h3>Todas as grandezas</h3>{Object.values(g).map((x) => <Linha g={x} abrir={abrir} />)}
            <p>Os dois pontos de baixa usam a pressão medida na sucção, sem descontar a perda de carga da linha.</p>
            <h3>Outras funções de Agora</h3>{noLugar('b', 'Agora').map((f) => <button class="b-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={20} /></button>)}</div>
        </> : <div class="b-tab b-tab1"><h3>{aba}</h3>{noLugar('b', aba).map((f) => <button class="b-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={20} /></button>)}</div>}
      </section>
      <nav class="b-nav">{QUESTOES.map((x) => <button aria-current={x === aba ? 'page' : undefined} onClick={() => { setAba(x); setNivel(x === 'Agora' ? 1 : 2); }}>{x}</button>)}</nav>
      <Janelas p="b" j={j} abrir={abrir} />
    </div>
  );
}

/** As quatro perguntas, também embaixo das outras telas. */
function Pe({ onde, ir }: PropsNavegacao) {
  return <nav class="b-nav">{QUESTOES.map((x) => <button aria-current={x === onde ? 'page' : undefined} onClick={() => { guardar('b.aba', x); guardar('b.nivel', x === 'Agora' ? 1 : 2); ir(); }}>{x}</button>)}</nav>;
}

export const navegacao = { b: { Pe } };
export const estilo = css;
export const modulo = { b: () => <Isoterma /> };
