/**
 * Proposta J, Futurismo científico: o ciclo inteiro numa única órbita. O ângulo é o lugar no circuito, o raio é a temperatura,
 * a espessura é a pressão e a textura é a fase. Gira-se a órbita para trazer cada estado ao foco.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, LOCAL, Num, PARADO, faixaTxt, fluido, fmt, fmtP, ler, muda, noLugar, rotUn, sitTxt, useEstado, type Janela, type Lida, useGuardado } from './base';
import { N, Q, R0, R1, curva, espessura, estados, fases, foraDaEscala, pressao, raio, type Entrada } from './orbita';

/** Oito estados, na ordem do escoamento. `k` é a grandeza em foco; `op`, a conta que a forma. */
const ESTADOS = [
  { nome: 'Entrada do evaporador', t: 'tEvap', k: 'pBaixa', op: null }, { nome: 'Fim da evaporação', t: 'tEvap', k: 'dtd', op: ['tCamara', 'tEvap'] }, { nome: 'Saída do evaporador', t: 'tSaidaEvap', k: 'saEvap', op: ['tSaidaEvap', 'tEvap'] }, { nome: 'Sucção do compressor', t: 'tSuccao', k: 'saTotal', op: ['tSuccao', 'tEvap'] },
  { nome: 'Descarga', t: 'tDescarga', k: 'pAlta', op: null }, { nome: 'Início da condensação', t: 'tOrvalhoAlta', k: 'ctoa', op: ['tCondMedia', 'tExterno'] }, { nome: 'Fim da condensação', t: 'tBolha', k: 'tBolha', op: null }, { nome: 'Linha de líquido', t: 'tLiquido', k: 'sr', op: ['tBolha', 'tLiquido'] },
] as const;
const PASSO = 360 / N, C = 198, R = raio;
const rad = (g: number) => ((g - 90) * Math.PI) / 180;
/** Escala térmica contínua: azul, ciano, verde, amarelo, laranja, vermelho. */
const ESP: Record<string, [number, number, number][]> = { escuro: [[45, 110, 255], [0, 205, 235], [70, 230, 160], [255, 214, 60], [255, 130, 40], [255, 70, 50]], claro: [[10, 70, 210], [0, 140, 175], [0, 160, 95], [240, 170, 0], [220, 88, 0], [200, 30, 20]] };
const corT = (t: number, luz: string, a = 1) => { const P = ESP[luz], f = Math.max(0, Math.min(0.9999, (t + 25) / 125)) * (P.length - 1), i = Math.floor(f), x = f - i; return `rgba(${P[i].map((v, n) => Math.round(v + (P[i + 1][n] - v) * x)).join()},${a})`; };

export const entrada = ({ l, c }: Lida): Entrada => ({ tEvap: c.tEvap, tSaidaEvap: l.tSaidaEvap!, tSuccao: l.tSuccao, tDescarga: l.tDescarga!, tOrvalho: c.tCondOrvalho, tBolha: c.tCondBolha, tLiquido: l.tLiquido, pBaixa: c.pBaixaAbs, pAlta: c.pAltaAbs });
const temps = (L: Lida) => estados(entrada(L));

export function Orbita({ L, giro, foco }: { L: Lida; giro: number; foco: number }) {
  const e = useEstado(), ref = useRef<HTMLCanvasElement>(null), T = temps(L), cur = useRef(T); cur.current = T;
  const en = useRef(entrada(L)); en.current = entrada(L);
  const anda = !PARADO && !e.hold && !L.semSinal, chave = T ? T.map((x) => x.toFixed(1)).join() : '';
  const redesenha = useRef<() => void>(() => {});
  useEffect(() => {
    const cv = ref.current!, x = cv.getContext('2d')!, k = Math.min(2, Math.max(1.5, devicePixelRatio)), D = C * 2; cv.width = cv.height = D * k;
    const fx = document.createElement('canvas'); fx.width = fx.height = D * k; const f = fx.getContext('2d')!; const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let M: number[] = [], id = 0, vivo = true, vis = true;
    const esp = (i: number) => espessura(pressao(en.current, i / Q));
    const pt = (i: number, d = 0): [number, number] => { const n = M.length, j = ((i % n) + n) % n, a = Math.floor(j), q = j - a, t = M[a] + (M[(a + 1) % n] - M[a]) * q, r = R(t) + d, g = rad((j / Q) * PASSO); return [C + Math.cos(g) * r, C + Math.sin(g) * r]; };
    const fita = () => {
      if (!cur.current) return; M = curva(cur.current); f.setTransform(k, 0, 0, k, 0, 0); f.clearRect(0, 0, D, D); f.lineCap = 'round';
      const luz = e.luz, n = M.length, FASE = fases(en.current);
      for (const [ex, al] of luz === 'escuro' ? [[16, 0.07], [8, 0.13]] : [[12, 0.08], [5, 0.12]]) for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1.2); f.strokeStyle = corT(M[i], luz, al); f.lineWidth = esp(i) + ex; f.beginPath(); f.moveTo(...a); f.lineTo(...b); f.stroke(); }
      f.lineCap = 'butt';
      for (let i = 0; i < n; i++) { const fa = FASE[Math.floor(i / Q)], w = esp(i), a = pt(i - 0.1), b = pt(i + 1.15); f.strokeStyle = corT(M[i], luz, fa === 'liquido' ? 1 : fa === 'mistura' ? 0.55 : fa === 'vapor' ? 0.2 : 0.06); f.lineWidth = w; f.beginPath(); f.moveTo(...a); f.lineTo(...b); f.stroke();
        if (fa !== 'liquido' && (fa !== 'indefinida' || i % 4 < 2)) { f.strokeStyle = corT(M[i], luz, 1); f.lineWidth = 1.7; for (const d of [-w / 2, w / 2]) { f.beginPath(); f.moveTo(...pt(i - 0.1, d)); f.lineTo(...pt(i + 1.15, d)); f.stroke(); } }
        if (fa === 'mistura' && i % 2 === 0) { const h = ((i * 7919) % 100) / 100 - 0.5, [px, py] = pt(i + 0.5, h * (w - 5)); f.fillStyle = luz === 'escuro' ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.95)'; f.beginPath(); f.arc(px, py, 1.3 + ((i * 31) % 10) / 9, 0, 7); f.fill(); } }
    };
    const passo = (ms: number) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); if (cur.current) { x.drawImage(fx, 0, 0); x.setTransform(k, 0, 0, k, 0, 0); const n = M.length, s = (ms / 1000) * 7.5; x.fillStyle = e.luz === 'escuro' ? '#fff' : '#06202A'; for (let q = 0; q < 24; q++) { const i = (s + (q * n) / 24) % n, w = esp(i), [a, b] = pt(i, (((q * 37) % 10) / 10 - 0.45) * (w - 5)); x.globalAlpha = 0.9; x.beginPath(); x.arc(a, b, 1.9, 0, 7); x.fill(); } x.globalAlpha = 1; } if (vivo && vis && anda && !calmo) id = requestAnimationFrame(passo); };
    fita(); passo(anda ? performance.now() : 900); redesenha.current = () => { fita(); if (!anda || calmo) passo(900); };
    const io = new IntersectionObserver(([z]) => { const era = vis; vis = z.isIntersecting; if (vis && !era && anda && !calmo) id = requestAnimationFrame(passo); }); io.observe(cv);
    return () => { vivo = false; cancelAnimationFrame(id); io.disconnect(); };
  }, [e.luz, anda]);
  useEffect(() => { redesenha.current(); }, [chave]);
  const { c, l, g } = L;
  /** Janelas de referência: onde cada estado ficaria com a grandeza dentro da faixa do perfil. */
  const alvo = useMemo(() => { if (!T) return []; const f = (k: string) => g[k].faixa!, ev = c.tEvap!, cam = l.tArRetorno!, ar = l.tArCondensador!; return [[1, cam - f('dtd')[1], cam - f('dtd')[0]], [2, ev + f('saEvap')[0], ev + f('saEvap')[1]], [3, ev + f('saTotal')[0], ev + f('saTotal')[1]], [5, ar + f('ctoa')[0], ar + f('ctoa')[1]], [7, c.tCondBolha! - f('sr')[1], c.tCondBolha! - f('sr')[0]]]; }, [chave]);
  const setor = (i: number, a: number, b: number) => { const g0 = rad(i * PASSO - 11), g1 = rad(i * PASSO + 11), r = R(a) - 1, s = Math.max(R(b) + 1, r + 4), p = (q: number, z: number) => `${(C + Math.cos(z) * q).toFixed(1)} ${(C + Math.sin(z) * q).toFixed(1)}`; return `M${p(r, g0)}A${r} ${r} 0 0 1 ${p(r, g1)}L${p(s, g1)}A${s} ${s} 0 0 0 ${p(s, g0)}z`; };
  return (
    <div class="j-gira" style={{ transform: `rotate(${giro}deg)` }}>
      <svg viewBox={`0 0 ${C * 2} ${C * 2}`} aria-hidden="true">{[-20, 0, 20, 40, 60, 80, 100].map((t) => <circle cx={C} cy={C} r={R(t)} class={t === 0 ? 'j-iso j-iso0' : 'j-iso'} />)}{ESTADOS.map((_, i) => { const a = rad(i * PASSO); return <path class="j-raio" d={`M${C + Math.cos(a) * R0} ${C + Math.sin(a) * R0}L${C + Math.cos(a) * R1} ${C + Math.sin(a) * R1}`} />; })}
        {alvo.map(([i, a, b]) => <path class="j-alvo" d={setor(i, a, b)} />)}</svg>
      <canvas ref={ref} aria-hidden="true" />
      <svg viewBox={`0 0 ${C * 2} ${C * 2}`} class="j-top" aria-hidden="true">{T && ESTADOS.map((s, i) => { const a = rad(i * PASSO), r = R(T[i]), fora = r > 150 ? r - 27 : r + 27; return <g><circle class={`j-no${i === foco ? ' on' : ''}`} cx={C + Math.cos(a) * r} cy={C + Math.sin(a) * r} r={i === foco ? 9 : 6} style={{ stroke: corT(T[i], e.luz) }} />
        <g style={{ transform: `rotate(${-giro}deg)`, transformOrigin: `${C + Math.cos(a) * fora}px ${C + Math.sin(a) * fora}px` }} class="j-rt"><text x={C + Math.cos(a) * fora} y={C + Math.sin(a) * fora + 5} text-anchor="middle">{fmt(T[i], 0)}°</text></g></g>; })}</svg>
    </div>
  );
}

function ComoLer() {
  return <dl class="dv j-ler"><dt>Ângulo</dt><dd>Ordem no circuito, no sentido do escoamento. Trechos iguais não representam comprimento de tubo.</dd><dt>Raio e cor</dt><dd>Temperatura, na mesma escala linear. O círculo tracejado é 0 °C.</dd><dt>Espessura da fita</dt><dd>Pressão absoluta, em escala logarítmica. Só muda no compressor e na expansão, porque a perda de carga dos trechos não é medida. O halo em volta é acabamento.</dd><dt>Textura</dt><dd>Fase, decidida pelas medidas: há vapor se o superaquecimento é maior que zero e líquido se o sub-resfriamento é maior que zero. Sem isso, o trecho fica como fase não provada.</dd><dt>Patamares</dt><dd>A condensação vai do orvalho à bolha. A evaporação é desenhada na temperatura de orvalho; em fluido com glide alto, a entrada real é mais fria.</dd><dt>O que é ilustração</dt><dd>A curva entre os oito estados e os pontos em movimento. Eles mostram o sentido, não velocidade nem vazão.</dd></dl>;
}

export function PropJ({ so = false }: { so?: boolean }) {
  const e = useEstado(), L = ler(e), { g, l, c } = L;
  const [j, abrir] = useState<Janela>(null), [foco, setFoco0] = useGuardado('j.foco', () => Math.max(0, ESTADOS.findIndex((x) => x.k === e.foco))), [orb, setOrb] = useState(false), [arr, setArr] = useState<number | null>(null);
  const ini = useRef<{ a: number; g: number } | null>(null), volta = useRef(0), cx = useRef<HTMLDivElement>(null);
  const setFoco = (i: number) => { setFoco0(i); muda({ foco: ESTADOS[i].k }); };
  const giro = arr ?? volta.current * 360 - foco * PASSO;
  const ir = (i: number) => { let d = i - foco; if (d > N / 2) { volta.current += 1; d -= N; } if (d < -N / 2) { volta.current -= 1; d += N; } navigator.vibrate?.(8); setFoco((i + N) % N); };
  const passo = (d: number) => { const n = foco + d; if (n >= N) volta.current -= 1; if (n < 0) volta.current += 1; navigator.vibrate?.(8); setFoco((n + N) % N); };
  const ang = (ev: PointerEvent) => { const r = cx.current!.getBoundingClientRect(); return (Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2) * 180) / Math.PI; };
  const tira = () => { if (!ini.current) return; ini.current = null; if (arr != null) { const k = Math.round(-arr / PASSO), n = ((k % N) + N) % N; volta.current = Math.round((arr + n * PASSO) / 360); setFoco(n); setArr(null); } };
  const E = ESTADOS[foco], q = g[E.k], ehP = E.k === 'pBaixa' || E.k === 'pAlta', crit = ehP ? g[E.k === 'pBaixa' ? 'dtd' : 'ctoa'] : q, T = temps(L), F = fases(entrada(L)), sai = T?.some(foraDaEscala);
  const extra: Record<string, [string, number | null]> = { tCondMedia: ['Condensação média', c.tCondBolha != null && c.tCondOrvalho != null ? (c.tCondBolha + c.tCondOrvalho) / 2 : null] }, term = (k: string): [string, number | null] => extra[k] ?? [g[k].curto, g[k].valor];
  const [A, B] = E.op ? [term(E.op[0]), term(E.op[1])] : [null, null];
  const orbe = (
        <div class={`j-orb${arr != null ? ' solta' : ''}`} ref={cx} onPointerDown={(ev) => { ini.current = { a: ang(ev), g: giro }; }} onPointerMove={(ev) => { if (!ini.current) return; let d = ang(ev) - ini.current.a; if (d > 180) d -= 360; if (d < -180) d += 360; if (arr == null && Math.abs(d) < 3) return; if (arr == null) (ev.currentTarget as Element).setPointerCapture(ev.pointerId); setArr(ini.current.g + d); }} onPointerUp={tira} onPointerCancel={tira}>
          {T ? <Orbita L={L} giro={giro} foco={foco} /> : <p class="j-fora">Com esta pressão, a saturação do {fluido(e.fluido).rotulo} sai da tabela do app.</p>}
          <button class={`j-nuc s-${crit.sit}`} onClick={() => abrir({ t: 'valor', id: q.id })}><span>{q.curto}</span><strong>{ehP ? fmtP(l[E.k as 'pBaixa'], e.unidade) : <Num v={q.valor} />}</strong><small>{q.un}</small></button>
          <span class="j-ag" />
          <button class="j-ant" aria-label="Estado anterior" onClick={() => passo(-1)}><Ic n="voltar" /></button><button class="j-seg" aria-label="Próximo estado" onClick={() => passo(1)}><Ic n="direita" /></button>
        </div>
  );
  if (so) return <>{orbe}<Janelas p="j" j={j} abrir={abrir} /></>;
  return (
    <div class={`p pj${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="j-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={18} /></strong><span>{LOCAL}</span></button><Aviso lida={L} /></header>
      {orb ? <main class="j-orbs">{['Órbita das medidas', 'Órbita do conhecimento', 'Órbita dos serviços', 'Órbita dos ajustes'].map((o) => <section><h2>{o}</h2><div>{noLugar('j', o).map((f) => <button onClick={() => abrir({ t: 'funcao', f })}>{f.nome}</button>)}</div></section>)}</main> : <>
        {orbe}
        <section class="j-lente">
          <h2>{E.nome}<small>{ehP ? `${crit.curto} ${fmt(crit.valor)} K, ${sitTxt(crit)}` : sitTxt(q)}</small></h2>
          {A && B ? <div class="j-eq" aria-label={`${fmt(A[1])} menos ${fmt(B[1])} é igual a ${fmt(q.valor)} K`}><span><b>{fmt(A[1])}</b><small>{A[0]}, °C</small></span><i>{'\u2212'}</i><span><b>{B[1] != null && B[1] < 0 ? `(${fmt(B[1])})` : fmt(B[1])}</b><small>{B[0]}, °C</small></span><i>=</i><span class={`s-${q.sit}`}><b>{fmt(q.valor)}</b><small>{q.faixa ? `K, faixa ${faixaTxt(q.faixa)}` : 'K'}</small></span></div>
            : <p class="j-txt">{q.conta}{ehP ? ` Saturação ${E.k === 'pBaixa' ? 'no orvalho' : 'na bolha'}: ${fmt(g[E.k === 'pBaixa' ? 'tEvap' : 'tBolha'].valor)} °C.` : ''}</p>}
          <div class="j-par">{[['saEvap', 2], ['saTotal', 3], ['sr', 7]].map(([k, i]) => <button aria-pressed={foco === i} class={`s-${g[k].sit}`} onClick={() => ir(i as number)}><span>{g[k].curto}</span><strong><Num v={g[k].valor} /><Forma sit={g[k].sit} /></strong></button>)}{[['pBaixa', 0], ['pAlta', 4]].map(([k, i]) => <button aria-pressed={foco === i} class={`j-${g[k].lado}`} onClick={() => ir(i as number)}><span>{g[k].curto}, {rotUn(e.unidade)}</span><strong>{fmtP(l[k as 'pBaixa'], e.unidade)}</strong></button>)}</div>
          <p class="j-leg"><span><i class="l1" />líquido</span><span><i class="l2" />mistura</span><span><i class="l3" />vapor</span>{F.includes('indefinida') && <span><i class="l5" />fase não provada</span>}<span><i class="l4" />faixa do perfil</span></p>
          <div class="j-esc" aria-label="Escalas do desenho"><span class="j-cor" style={{ background: `linear-gradient(90deg,${[-20, 0, 20, 40, 60, 80, 100].map((x) => corT(x, e.luz)).join()})` }} /><span class="j-cn">{[-20, 20, 60, 100].map((x) => <i>{fmt(x, 0)}°</i>)}</span><span class="j-esp"><b style={{ height: `${espessura(c.pBaixaAbs)}px` }} />{fmtP(l.pBaixa, e.unidade)}<b style={{ height: `${espessura(c.pAltaAbs)}px` }} />{fmtP(l.pAlta, e.unidade)} {rotUn(e.unidade)}</span></div>
          <button class="j-como" onClick={() => abrir({ t: 'livre', titulo: 'Como ler a órbita', Corpo: ComoLer })}>{sai ? 'Há temperatura fora da escala do desenho. ' : ''}Raio e cor: temperatura. Espessura: pressão. <u>Como ler</u></button>
        </section></>}
      <footer class="j-pe"><button disabled={L.semSinal} aria-pressed={e.hold} onClick={() => muda({ hold: !e.hold })}><Ic n={e.hold ? 'tocar' : 'pausa'} />{e.hold ? 'Ler' : 'Parar'}</button><button class="j-bt" aria-pressed={orb} onClick={() => setOrb(!orb)}><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><circle cx="20" cy="20" r="5" /><ellipse cx="20" cy="20" rx="17" ry="8" /><ellipse cx="20" cy="20" rx="17" ry="8" transform="rotate(60 20 20)" /><ellipse cx="20" cy="20" rx="17" ry="8" transform="rotate(120 20 20)" /></svg>{orb ? 'Voltar ao ciclo' : 'Órbitas'}</button><button onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" />Funções</button></footer>
      <Janelas p="j" j={j} abrir={abrir} />
    </div>
  );
}
