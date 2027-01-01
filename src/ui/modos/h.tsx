/** Supervisório, 3D (proposta H do estudo): a instalação em três dimensões. Anda-se em volta dela e segue-se o caminho do refrigerante. O modelo é ilustração; os números são os da sessão. */
import { useEffect, useRef, useState } from 'preact/hooks';
import css from '../../estilo/modos/h.css?inline';
import { Aviso, Forma, Ic, Janelas, Num, fluido, fmt, fmtP, guardar, noLugar, sitTxt, useEstado, useGuardado, useJanela, useLer, type Peca } from './base';
import { escolhasDosModos, useEscolhas } from './escolhas';
import { useEscalaDaLetra } from './letra';
import type { PropsNavegacao } from './modulos';
import { DADOS } from './pecasDoSistema';
import { PECAS3, PONTOS, criarTela, type Cam } from './tela3d';

const NIVEIS = ['Local', 'Unidade', 'Peça'] as const;
const VISTAS: Cam[] = [{ foco: [0.0, 0.92, -0.1], d: 9.2, yaw: 0.42, pitch: 0.34 }, { foco: [1.55, 0.78, 0], d: 5.0, yaw: 0.36, pitch: 0.28 }];
/** O que cada distância mostra: de longe, só o essencial; de perto, tudo o que se mede naquela peça. */
const ROTULOS: string[][] = [['saEvap', 'pBaixa', 'pAlta', 'tCamara'], ['pAlta', 'tDescarga', 'tLiquido', 'pBaixa', 'ctoa']];
const DA_PECA: Record<string, string[]> = { ...DADOS, Condensador: ['tBolha', 'tExterno', 'ctoa'], 'Linha de líquido': ['tLiquido', 'sr', 'pAlta'], 'Linha de sucção': ['tSuccao', 'pBaixa', 'saTotal'], 'Válvula de expansão': ['saEvap', 'tSaidaEvap', 'tEvap'] };

function Instalacao3D() {
  const e = useEstado(), { L } = e, { g } = L, ler = useLer(), lz = useEscalaDaLetra(), [, escolher] = useEscolhas();
  const [j, abrir] = useJanela(), [nivel, setNivel] = useGuardado('h.nivel', 0), [pi, setPi] = useGuardado('h.peca', 0), [dentro, setDentro] = useGuardado('h.dentro', false), [sem3d, setSem] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), cx = useRef<HTMLDivElement>(null), tela = useRef<ReturnType<typeof criarTela>>(null), ini = () => (nivel === 2 ? { foco: PECAS3[pi].foco, d: PECAS3[pi].d, yaw: PECAS3[pi].yaw, pitch: PECAS3[pi].pitch } : { ...VISTAS[nivel] }), cam = useRef<Cam>(ini()), alvo = useRef<Cam>(ini()), xr = useRef(0), raf = useRef(0), pede = useRef<() => void>(() => {});
  const luz = useRef(e.luz); luz.current = e.luz; const dr = useRef(dentro); dr.current = dentro;
  const peca = PECAS3[pi], chaves = nivel === 2 ? DA_PECA[peca.id] : ROTULOS[nivel], ck = useRef(chaves); ck.current = chaves;
  useEffect(() => {
    try { tela.current = criarTela(cv.current!); } catch { tela.current = null; } if (!tela.current) { setSem(true); return; }
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let ant = 0, perdeu = false;
    // O Android pode tomar a memória de vídeo de volta: nesse caso o desenho sai de cena e o aviso entra.
    const caiu = (ev: Event) => { ev.preventDefault(); perdeu = true; tela.current = null; setSem(true); }, quadroDoDesenho = cv.current!; quadroDoDesenho.addEventListener('webglcontextlost', caiu);
    const quadro = (t: number) => {
      raf.current = 0; if (!cx.current || !tela.current) return; const c = cam.current, a = alvo.current, dt = ant ? Math.min(50, t - ant) : 16, k = calmo ? 1 : 1 - Math.exp(-dt / 130); ant = t; let falta = 0;
      const vai = (x: number, y: number) => { const n = x + (y - x) * k; falta = Math.max(falta, Math.abs(y - n)); return n; };
      c.d = vai(c.d, a.d); c.yaw = vai(c.yaw, a.yaw); c.pitch = vai(c.pitch, a.pitch); c.foco = c.foco.map((v, i) => vai(v, a.foco[i])) as Cam['foco']; xr.current = vai(xr.current, dr.current ? 1 : 0);
      const w = cx.current!.clientWidth, h = cx.current!.clientHeight; tela.current!.pinta(c, w, h, luz.current === 'escuro', xr.current); etiquetas(w, h);
      if (falta > 0.0015) raf.current = requestAnimationFrame(quadro); else ant = 0;
    };
    pede.current = () => { if (!raf.current && !perdeu) raf.current = requestAnimationFrame(quadro); };
    const o = new ResizeObserver(() => pede.current()); o.observe(cx.current!); pede.current();
    return () => { quadroDoDesenho.removeEventListener('webglcontextlost', caiu); cancelAnimationFrame(raf.current); raf.current = 0; o.disconnect(); tela.current?.fim(); tela.current = null; };
  }, []);
  /** Etiquetas presas aos pontos de medição; quando duas se tocariam, a de baixo desce. */
  const etiquetas = (w: number, h: number) => {
    if (!cx.current || !tela.current) return;
    const el = [...cx.current!.querySelectorAll<HTMLElement>('.h-t')], ls = [...cx.current!.querySelectorAll<SVGPathElement>('.h-ln')], pts = [...cx.current!.querySelectorAll<SVGCircleElement>('.h-pt')];
    // Duas colunas acima do modelo, na ordem dos pontos: nenhuma etiqueta cobre uma peça.
    const it = el.map((x, i) => { const [px, py] = tela.current!.onde(PONTOS[ck.current[i]] ?? [0, 0, 0], w, h); return { i, x, px, py, lw: x.offsetWidth, lh: x.offsetHeight }; }).sort((p, q) => p.px - q.px);
    const meio = Math.ceil(it.length / 2), topo = 88;
    // Letra grande em tela estreita: as duas colunas encolhem juntas o necessário para não se tocarem.
    const maior = (v: typeof it) => Math.max(0, ...v.map((q) => q.lw)), ap = Math.min(1, (w - 28) / Math.max(1, maior(it.slice(0, meio)) + maior(it.slice(meio)))); it.forEach((q) => { q.lw *= ap; q.x.style.minHeight = `${48 / ap}px`; q.lh = q.x.offsetHeight * ap; });
    [it.slice(0, meio), it.slice(meio)].forEach((col, c) => col.sort((p, q) => p.py - q.py).forEach((q, n) => {
      const tx = c ? w - q.lw - 10 : 10, ty = topo + n * (q.lh + 6), ax = c ? tx + 16 + n * 9 : tx + q.lw - 16 - n * 9;
      q.x.style.transform = `translate(${tx}px,${ty}px) scale(${ap})`; ls[q.i]?.setAttribute('d', `M${q.px} ${q.py}L${ax} ${ty + q.lh}`); pts[q.i]?.setAttribute('cx', `${q.px}`); pts[q.i]?.setAttribute('cy', `${q.py}`);
    }));
  };
  useEffect(() => { pede.current(); }, [e.luz, dentro, nivel, pi, lz]);
  // Leitura nova só rearruma as etiquetas: o modelo não é pintado de novo.
  useEffect(() => { if (!raf.current && cx.current) etiquetas(cx.current.clientWidth, cx.current.clientHeight); }, [L]);
  const ir = (n: number, p = pi) => { setNivel(n); setPi(p); alvo.current = n === 2 ? { foco: PECAS3[p].foco, d: PECAS3[p].d, yaw: PECAS3[p].yaw, pitch: PECAS3[p].pitch } : { ...VISTAS[n] }; pede.current(); };
  const ded = useRef(new Map<number, [number, number]>()), pin = useRef<{ d: number; z: number } | null>(null), and = useRef(0);
  const down = (ev: PointerEvent) => { (ev.currentTarget as Element).setPointerCapture(ev.pointerId); ded.current.set(ev.pointerId, [ev.clientX, ev.clientY]); and.current = 0; if (ded.current.size === 2) { const [a, b] = [...ded.current.values()]; pin.current = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: alvo.current.d }; } };
  const zoom = (d: number) => { if (!tela.current) return; alvo.current.d = Math.max(1.4, Math.min(11, d)); const n = alvo.current.d > 7 ? 0 : alvo.current.d > 3.9 ? 1 : 2; if (n !== nivel) { if (n === 2) { let m = 1e9, k = pi; PECAS3.forEach((p, i) => { const q = tela.current!.onde(p.c, 1, 1), r = Math.hypot(q[0] - 0.5, q[1] - 0.5); if (r < m) { m = r; k = i; } }); setPi(k); alvo.current.foco = PECAS3[k].foco; } setNivel(n); } pede.current(); };
  const move = (ev: PointerEvent) => { const a = ded.current.get(ev.pointerId); if (!a) return; const dx = ev.clientX - a[0], dy = ev.clientY - a[1]; ded.current.set(ev.pointerId, [ev.clientX, ev.clientY]); and.current += Math.abs(dx) + Math.abs(dy);
    if (ded.current.size === 2 && pin.current) { const [p, q] = [...ded.current.values()]; zoom((pin.current.z * pin.current.d) / Math.max(30, Math.hypot(p[0] - q[0], p[1] - q[1]))); return; } alvo.current.yaw = Math.max(-1.0, Math.min(1.25, alvo.current.yaw - dx * 0.0075)); alvo.current.pitch = Math.max(0.04, Math.min(1.25, alvo.current.pitch + dy * 0.006)); cam.current.yaw = alvo.current.yaw; cam.current.pitch = alvo.current.pitch; pede.current(); };
  const up = (ev: PointerEvent) => { ded.current.delete(ev.pointerId); if (ded.current.size < 2) pin.current = null; if (and.current < 8 && ev.type === 'pointerup' && tela.current) { const r = cx.current!.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let m = 74, k = -1; PECAS3.forEach((p, i) => { const q = tela.current!.onde(p.c, r.width, r.height), d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; k = i; } }); if (k >= 0) ir(2, k); } };
  const val = (k: string) => (k === 'pBaixa' || k === 'pAlta' ? fmtP(L.l[k], e.unidade) : fmt(g[k].valor));
  const lug = nivel === 0 ? 'Local' : nivel === 1 ? 'Unidade' : peca.id, fs = noLugar('h', lug);
  const fora = (k: string) => g[k].sit === 'acima' || g[k].sit === 'abaixo';
  const cena = (
      <div class="h-cena" ref={cx}>
        <canvas ref={cv} class="h-cv" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(ev) => { ev.preventDefault(); zoom(alvo.current.d * (ev.deltaY > 0 ? 1.12 : 0.89)); }} role="img" aria-label="Modelo ilustrativo da instalação. Arraste para girar; use os botões abaixo para ir às peças." />
        {sem3d && <div class="h-sem"><p>O desenho 3D não abriu neste celular. As medidas continuam no cartão abaixo.</p><button onClick={() => escolher({ versao: { ...escolhasDosModos().versao, sup: 'c2' } })}>Usar a versão Avançado</button></div>}
        {!sem3d && <><svg class="h-lns" aria-hidden="true">{chaves.map((k) => <path class="h-ln" key={k} />)}{chaves.map((k) => <circle class="h-pt" r="5" key={k} />)}</svg>
        {chaves.map((k) => <button key={k} class={`h-t h-${g[k].lado}${fora(k) ? ' h-dv' : ''}${g[k].tipo === 'medido' ? ' h-md' : ''}`} onClick={() => abrir({ t: 'valor', id: k })}>{fora(k) && <Forma sit={g[k].sit} />}<span>{g[k].curto}</span><strong>{val(k)}</strong><small>{g[k].un}</small></button>)}</>}
        <header class="h-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{e.local}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={16} /></span></button><Aviso lida={L} /></header>
        <div class="h-niv" role="group" aria-label="Distância">{NIVEIS.map((n, i) => <button aria-pressed={i === nivel} onClick={() => ir(i)}>{n}</button>)}</div>
        {!sem3d && <><button class="h-den" aria-pressed={dentro} onClick={() => setDentro(!dentro)}><Ic n="olho" />Por dentro</button>
        <span class="h-ilu">Modelo ilustrativo</span></>}
      </div>
  );
  return (
    <div class={`p ph${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      {cena}
      <nav class="h-cam" aria-label="Caminho do refrigerante"><button aria-label="Peça anterior no caminho" onClick={() => ir(2, (pi + PECAS3.length - 1) % PECAS3.length)}><Ic n="voltar" /></button><div>{PECAS3.map((p, i) => <button aria-label={p.nome} aria-current={nivel === 2 && i === pi ? 'step' : undefined} onClick={() => ir(2, i)}><i /></button>)}</div><button aria-label="Próxima peça no caminho" onClick={() => ir(2, nivel === 2 ? (pi + 1) % PECAS3.length : pi)}><Ic n="direita" /></button></nav>
      <section class="h-card">
        <h2>{nivel === 0 ? 'Instalação' : nivel === 1 ? 'Unidade externa' : peca.nome}<small>{nivel === 2 ? `${pi + 1} de ${PECAS3.length} no caminho do refrigerante` : nivel === 0 ? (L.avaliadas ? `${L.fora.length} de ${L.avaliadas} avaliações fora da faixa` : L.origem === 'vazio' ? 'Ligue o manifold ou digite as leituras em Medir' : 'Falta leitura para avaliar') : 'Compressor, condensador e tanque de líquido'}</small></h2>
        <div class="h-vs">{(nivel === 2 ? DADOS[peca.id as Peca] : nivel === 0 ? ['saEvap', 'saTotal', 'sr'] : ['pAlta', 'tBolha', 'ctoa']).slice(0, 4).map((k) => <button class={`s-${g[k].sit}`} onClick={() => abrir({ t: 'valor', id: k })}><span>{g[k].curto}</span><strong>{k === 'pBaixa' || k === 'pAlta' ? val(k) : <Num v={g[k].valor} />}<small>{g[k].un}</small></strong><em>{g[k].faixa ? <><Forma sit={g[k].sit} />{sitTxt(g[k])}</> : g[k].tipo}</em></button>)}</div>
        <div class="h-fs">{fs.slice(0, 6).map((f) => <button onClick={() => abrir({ t: 'funcao', f })}>{f.nome}</button>)}</div>
        <div class="h-pe"><button onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" />Todas as funções</button><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button></div>
      </section>
      <Janelas p="h" j={j} abrir={abrir} />
    </div>
  );
}

/** O pé das outras telas: volta ao modelo inteiro ou à unidade externa. */
function Pe({ ir, abrir }: PropsNavegacao) {
  const ler = useLer(), vai = (n: number) => () => { guardar('h.nivel', n); ir(); };
  return <footer class="h-pn"><button onClick={vai(0)}><Ic n="planta" />Local</button><button onClick={vai(1)}><Ic n="ajuste" />Unidade</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" />Funções</button><button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button></footer>;
}

export const navegacao = { h: { Pe } };
export const estilo = css;
export const modulo = { h: () => <Instalacao3D /> };
