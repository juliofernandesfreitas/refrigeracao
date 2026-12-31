/**
 * Modo Supervisório, Avançado. Três coisas, três desenhos: local da medição (ponto neutro), desvio operacional
 * (marca na grandeza calculada, entre os pontos que a formam) e hipótese de defeito (só na lista, nunca confirmada).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, Num, fluido, fmt, fmtP, muda, noLugar, rotUn, sitTxt, useEstado, useJanela, useLer, type Grandeza, type Janela, type Lida, type NomeIc, type Peca } from './base';
import { DADOS } from './pecasDoSistema';
import { RAMPA_MS, useDesperto } from './movimento';
import { Compressor, Condensador, DefsPecas, Evaporador, Filtro, GradesFrente, Isolado, Pas, Registro, Tanque, Tubo, Valvula, Visor } from './pecas';
import type { PropsNavegacao } from './modulos';
import css from '../../estilo/modos/c2.css?inline';

const VW = 412, VH = 496;
const FAN_C: [number, number, number] = [128, 84, 42], FANS_E: [number, number, number][] = [[128, 398, 25], [196, 398, 25]];
/** Área de cada peça na planta: alvo do toque, foco da aproximação e contorno de "verificar aqui". */
const AREA: Record<Exclude<Peca, 'Sistema'>, [number, number, number, number]> = {
  Condensador: [10, 28, 206, 122], Compressor: [288, 170, 102, 126], 'Linha de líquido': [14, 154, 254, 144], 'Válvula de expansão': [10, 292, 62, 66], Câmara: [58, 344, 210, 128], 'Linha de sucção': [276, 306, 132, 146],
};
const ONDE: Record<string, Exclude<Peca, 'Sistema'> | null> = { falta: null, excesso: null, gnc: null, carga_termica: null, restricao: 'Linha de líquido', ar_evap: 'Câmara', ar_cond: 'Condensador', vet_fechada: 'Válvula de expansão', vet_aberta: 'Válvula de expansão', compressor: 'Compressor' };
const INDICIO: Record<string, string> = { pBaixa: 'pressão de baixa (DTD)', pAlta: 'pressão de alta (CTOA)', sa: 'superaquecimento no evaporador', sr: 'sub-resfriamento', corrente: 'corrente', dtAr: 'ΔT do ar' };

/** Tubos, máquinas e parede: não dependem da leitura. Montados uma vez, o app não volta a conferi-los a cada segundo. */
const FIXO = (
      <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
    <DefsPecas />
    <path class="piso" d="M0 306h412v190H0z" />
    {/* Câmara: painel isolado em volta do evaporador. */}
    <rect x="58" y="344" width="210" height="128" rx="6" class="cam2-p" /><rect x="66" y="352" width="194" height="112" rx="3" class="cam2-d" />
    <Tubo d="M326 178V34Q326 26 318 26H224Q216 26 216 34V52H206" luvas={[[326, 100, 'v'], [272, 26, 'h']]} />
    <Tubo d="M206 134H268Q278 134 278 144V262Q278 272 270 272H262" luvas={[[240, 134, 'h'], [278, 200, 'v']]} />
    <Tubo d="M236 172H44Q34 172 34 182V304" w={8} luvas={[[34, 230, 'v']]} />
    <Tubo d="M34 346V392Q34 400 42 400H82" w={7} />
    <path d="M60 325C82 325 78 338 92 338H284Q297 338 297 350V428" fill="none" stroke="#431A08" stroke-width="3.400" /><path d="M60 325C82 325 78 338 92 338H284Q297 338 297 350V428" fill="none" stroke="#F0A878" stroke-width="1.500" />
    <Tubo d="M242 436H304" w={11} luvas={[[272, 436, 'h']]} /><Isolado d="M304 436H388Q398 436 398 426V252" /><Tubo d="M398 258V240Q398 232 390 232H382" w={11} />
    <Condensador x={20} y={36} w={190} h={106} fan={FAN_C} /><Evaporador x={76} y={366} w={172} h={66} fans={FANS_E} />
    <Compressor x={292} y={174} w={92} h={108} /><Tanque x={218} y={184} w={44} h={100} /><Registro x={240} y={174} />
    <Filtro x={150} y={172} /><Visor x={98} y={172} /><Valvula x={34} y={325} />
    <rect x="280" y="425" width="34" height="9" rx="4" fill="url(#k-cobreV)" stroke="#431A08" /><path d="M287 423v20M307 423v20" stroke="#C9D3D8" stroke-width="2.600" />
    <path class="seta2" d="M290 22l-8 4 8 4zM274 170M322 66l4 -9 4 9zM274 224l4 9 4 -9zM72 168l-8 4 8 4zM30 254l4 9 4 -9zM350 432l9 4 -9 4zM394 352l4 -9 4 9z" />
  </svg>
);
const GRADES = <GradesFrente fans={[FAN_C, ...FANS_E]} />;

/** Ventilador: gira no compositor e desacelera até parar, sem salto, quando a ilustração descansa. */
function Helice({ gira, desperto, style, children }: { gira: boolean; desperto: boolean; style: Record<string, string>; children: ComponentChildren }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const a = gira ? ref.current?.getAnimations()[0] : undefined; if (!a) return;
    const N = 9, de = a.playState === 'paused' ? 0 : a.playbackRate, ate = desperto ? 1 : 0; if (de === ate) return; if (ate) { a.updatePlaybackRate(0.1); a.play(); }
    let n = 0; const id = setInterval(() => { n++; const k = n / N, v = de + (ate - de) * k * (2 - k); if (n < N) a.updatePlaybackRate(Math.max(0.05, v)); else { clearInterval(id); if (ate) a.updatePlaybackRate(1); else a.pause(); } }, RAMPA_MS / N);
    return () => clearInterval(id);
  }, [gira, desperto]);
  return <span ref={ref} class={`fan2${gira ? ' gira' : ''}`} style={style}>{children}</span>;
}

function Planta({ L, ir, abrir, foco }: { L: Lida; ir: (p: Peca) => void; abrir: (j: Janela) => void; foco: Peca | null }) {
  const e = useEstado(), { g, l } = L, anda = !e.hold && L.origem === 'aoVivo';
  const desperto = useDesperto(L.fora.map((x) => x.id + x.sit).join(), anda);
  /** Local da medição: ponto no tubo e linha até o valor, sem juízo. */
  const Med = ({ p, t, r, v, u, a = 'start', lado = '', s }: { p: [number, number]; t: [number, number]; r: string; v: string; u: string; a?: 'start' | 'end'; lado?: string; s?: string }) => (
    <g class={`m2 ${lado}`} text-anchor={a}><path class="m2-l" d={`M${p[0]} ${p[1]}L${a === 'end' ? t[0] + 3 : t[0] - 3} ${t[1] + 13}`} /><circle cx={p[0]} cy={p[1]} r="5.500" class="m2-p" /><circle cx={p[0]} cy={p[1]} r="1.900" class="m2-c" />
      <text x={t[0]} y={t[1]} class="m2-r">{r}</text><text x={t[0]} y={t[1] + 20} class="m2-v">{v}<tspan class="m2-u" dx="3">{u}</tspan></text>{s && <text x={t[0]} y={t[1] + 35} class="m2-r">{s}</text>}</g>);
  /** Desvio operacional: na grandeza calculada, com colchete entre os dois pontos que a formam. */
  const Desvio = ({ k, x, y, w, d, n }: { k: string; x: number; y: number; w: number; d: string; n: string }) => { const q = g[k]; if (q.sit !== 'acima' && q.sit !== 'abaixo') return null; return (
    <g class="dv2" role="button" tabIndex={0} aria-label={`Desvio: ${q.nome} ${fmt(q.valor)} K, ${sitTxt(q)}`} onClick={() => abrir({ t: 'valor', id: k })} onKeyDown={(ev) => { if (ev.key === 'Enter') abrir({ t: 'valor', id: k }); }}>
      <path class="dv2-c2" d={d} /><path class="dv2-c" d={d} /><rect class="dv2-t" x={x} y={y - 9} width={w} height="44" /><rect x={x} y={y} width={w} height="26" rx="13" /><path class="dv2-f" d={q.sit === 'acima' ? `M${x + 14} ${y + 7}l6 11h-12z` : `M${x + 14} ${y + 19}l6 -11h-12z`} /><text x={x + 24} y={y + 18}>{n} <tspan class="dv2-v">{fmt(q.valor)} K</tspan></text></g>); };
  const alvo = (p: Exclude<Peca, 'Sistema'>) => { const [x, y, w, h] = AREA[p]; return <rect class="alv2" x={x} y={y} width={w} height={h} rx="10" role="button" tabIndex={0} aria-label={`Abrir ${p}`} onClick={() => ir(p)} onKeyDown={(ev) => { if (ev.key === 'Enter') ir(p); }} />; };
  const h = e.verificarC ? ONDE[e.verificarC] : null, hx = h && AREA[h];
  const z = foco && foco !== 'Sistema' ? AREA[foco] : null;
  const fan = ([cx, cy, r]: [number, number, number], frio: boolean) => <Helice gira={anda} desperto={desperto} style={{ left: `${((cx - r * 0.96) / VW) * 100}%`, top: `${((cy - r * 0.96) / VH) * 100}%`, width: `${((r * 1.92) / VW) * 100}%` }}><Pas frio={frio} /></Helice>;
  return (
    <div class={`pl2${z ? ' pl2-z' : ''}`}><div class="pl2-in" style={z ? { transformOrigin: '0 0', transform: `translate(${Math.max(-55, Math.min(0, 50 - ((z[0] + z[2] / 2) / VW) * 155))}%, ${Math.max(-101, Math.min(0, 26.5 - ((z[1] + z[3] / 2) / VH) * 155))}%) scale(1.55)` } : undefined}>
      {FIXO}
      {fan(FAN_C, false)}{FANS_E.map((f) => fan(f, true))}
      <svg viewBox={`0 0 ${VW} ${VH}`} class="pl2-top" role="group" aria-label="Planta do sistema, desenho ilustrativo">
        {GRADES}
        {(Object.keys(AREA) as Exclude<Peca, 'Sistema'>[]).map(alvo)}
        {hx && <g class="hip2"><rect x={hx[0]} y={hx[1]} width={hx[2]} height={hx[3]} rx="10" /></g>}
        <text x="16" y="19" class="m2-r">Ar no condensador <tspan class="m2-v m2-s">{fmt(l.tArCondensador)}</tspan> °C</text>
        <Med p={[326, 152]} t={[335, 96]} r="Alta" v={fmtP(l.pAlta, e.unidade)} u={rotUn(e.unidade)} lado="alta" s={`bolha ${fmt(g.tBolha.valor)} °C`} />
        <Med p={[326, 112]} t={[312, 50]} a="end" r="Descarga" v={fmt(l.tDescarga)} u="°C" />
        <Med p={[222, 134]} t={[226, 94]} r="Líquido" v={fmt(l.tLiquido)} u="°C" />
        <Med p={[398, 286]} t={[384, 316]} a="end" r="Baixa" v={fmtP(l.pBaixa, e.unidade)} u={rotUn(e.unidade)} lado="baixa" />
        <Med p={[398, 392]} t={[384, 384]} a="end" r="Sucção" v={fmt(l.tSuccao)} u="°C" />
        <Med p={[297, 436]} t={[312, 462]} r="Saída evap." v={fmt(l.tSaidaEvap)} u="°C" />
        <text x="72" y="361" class="m2-r">Retorno <tspan class="m2-v m2-s">{fmt(l.tArRetorno)}</tspan> °C</text><text x="256" y="361" class="m2-r" text-anchor="end">evapora <tspan class="m2-v m2-s">{fmt(g.tEvap.valor)}</tspan> °C</text>
        <Desvio k="ctoa" n="CTOA" x={78} y={122} w={108} d="M60 24V135H78" />
        <Desvio k="dtd" n="DTD" x={78} y={309} w={104} d="M100 335V348M182 322H194V348" />
        <Desvio k="saEvap" n="SA evaporador" x={56} y={468} w={166} d="M162 442V468M222 481H290V442" />
        <Desvio k="saTotal" n="SA total" x={88} y={264} w={132} d="M212 290V348M220 277H306V412H398V398" />
        <Desvio k="sr" n="SR" x={120} y={206} w={96} d="M216 219H222V140" />
      </svg>
    </div></div>
  );
}

/** Uma avaliação: número, régua com a faixa do perfil e a palavra. */
function Medida({ g, abrir }: { g: Grandeza; abrir: (j: Janela) => void }) {
  if (!g.faixa) return null;
  const f = g.faixa, v = g.valor, m = f[1] - f[0], lo = f[0] - m, hi = f[1] + m, pc = (x: number) => Math.max(3, Math.min(97, ((x - lo) / (hi - lo)) * 100)), n = { saEvap: 'SA do evaporador', saTotal: 'SA total na sucção', sr: 'Sub-resfriamento', dtd: 'DTD', ctoa: 'CTOA' }[g.id];
  return <button class={`md2 s-${g.sit}`} onClick={() => abrir({ t: 'valor', id: g.id })} aria-label={`${g.nome} ${fmt(v)} K, ${sitTxt(g)}`}><span class="md2-n">{n}</span><strong><Num v={v} />{v !== null && <small>K</small>}</strong>
    <span class="md2-r"><b />{v != null && <i style={{ left: `${pc(v)}%` }} />}</span><span class="md2-s"><Forma sit={g.sit} />{g.sit === 'acima' ? `> ${fmt(f[1], f[1] % 1 ? 1 : 0)}` : g.sit === 'abaixo' ? `< ${fmt(f[0], f[0] % 1 ? 1 : 0)}` : g.sit ? `${fmt(f[0], f[0] % 1 ? 1 : 0)} a ${fmt(f[1], f[1] % 1 ? 1 : 0)}` : v === null ? 'falta' : 'duvidosa'}</span></button>;
}

function Desvios({ abrir }: { abrir: (j: Janela) => void }) {
  const e = useEstado(), { L } = e;
  return <div class="ls2"><p class="fo-nota">Desvio é uma grandeza fora da faixa do perfil. Não diz qual peça tem defeito. A ordem é a do cálculo, não de gravidade.</p>
    {L.fora.map((g) => { const c = e.vistosC.includes(g.id + g.sit); return <div class="ls2-i"><button class="ls2-a" onClick={() => abrir({ t: 'valor', id: g.id })}><Forma sit={g.sit} /><span><strong>{g.nome}</strong>{fmt(g.valor)} K, {sitTxt(g)}</span></button><button class="ls2-c" disabled={c} onClick={() => muda({ vistosC: [...e.vistosC, g.id + g.sit] })}>{c ? 'Ciência dada' : 'Dar ciência'}</button></div>; })}
    {!L.fora.length && <p>{L.avaliadas ? `Nenhuma das ${L.avaliadas} avaliações está fora da faixa.` : 'Ainda não há leitura para avaliar.'}</p>}</div>;
}

function Hipoteses({ abrir }: { abrir: (j: Janela) => void }) {
  const e = useEstado(), { L } = e;
  if (!L.d) return <div class="ls2"><p class="fo-nota">{L.completo ? 'O app está em só medição ou esperando você pedir o diagnóstico. As causas possíveis aparecem no Resultado, quando você pedir.' : 'Faltam leituras. O app precisa das duas pressões e das temperaturas da sucção e do líquido.'}</p><div class="hp2"><button onClick={() => { abrir(null); e.acoes.resultado(); }}>{L.completo ? 'Abrir o resultado' : 'Ir para Medir'}</button></div></div>;
  const l3 = L.d.normal ? [] : L.d.hipoteses.slice(0, 3);
  return <div class="ls2"><p class="fo-nota">São causas possíveis que o app ordena pelo quanto as medidas combinam com cada uma. Só o teste em campo confirma.</p>
    {l3.map((h) => { const o = ONDE[h.falha.id]; return <article class="hp2"><span class="hp2-t">{h.confirmada ? 'Confirmada por você' : 'Hipótese, não confirmada'}</span><h3>{h.falha.nome}</h3>
      <p><b>Combina:</b> {h.combinam.map((k) => INDICIO[k]).join(', ') || 'nenhum indício'}.</p>{h.contrariam.length > 0 && <p><b>Contraria:</b> {h.contrariam.map((k) => INDICIO[k]).join(', ')}.</p>}
      <p><b>Para verificar:</b> {h.falha.confirmar}</p>
      {o ? <button onClick={() => { muda({ verificarC: e.verificarC === h.falha.id ? null : h.falha.id, nivelC: 2 }); abrir(null); }}>{e.verificarC === h.falha.id ? 'Tirar da planta' : 'Mostrar onde verificar'}</button> : <p class="hp2-s">Diz respeito ao sistema todo, sem uma peça para apontar.</p>}</article>; })}
    {!l3.length && <p>O app não levanta hipótese: nenhum indicador usado por ele está fora da faixa.</p>}</div>;
}

const ir = (p: Peca) => muda({ pecaC: p, nivelC: 3 });
function Avancado() {
  const e = useEstado(), { L } = e, { g } = L, ler = useLer();
  const [j, abrir] = useJanela();
  const nivel = e.nivelC, peca = e.pecaC;
  const novos = L.fora.filter((x) => !e.vistosC.includes(x.id + x.sit)), qh = !L.d || L.d.normal ? 0 : Math.min(3, L.d.hipoteses.length);
  const hip = e.verificarC ? L.d?.hipoteses.find((h) => h.falha.id === e.verificarC) : null;
  const T = ({ ic, n, on, f }: { ic: NomeIc; n: string; on?: boolean; f: () => void }) => <button aria-pressed={on} onClick={f}><Ic n={ic} />{n}</button>;
  // Abrir uma janela ou trocar de nível não refaz a planta: só uma leitura nova refaz.
  const foco = nivel === 3 ? peca : null, planta = useMemo(() => <Planta L={L} ir={ir} abrir={abrir} foco={foco} />, [L, foco, e.hold, e.verificarC]);
  return (
    <div class={`p pc2${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="t2"><button class="t2-f" onClick={() => abrir({ t: 'fluido' })}><strong>{e.local}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={17} /></span></button></header>
      <div class="q2"><Aviso lida={L} />
        <button class={`q2-b${novos.length && !L.semSinal ? ' on' : ''}`} onClick={() => abrir({ t: 'livre', titulo: 'Desvios operacionais', Corpo: Desvios })}><Forma sit={L.fora[0]?.sit ?? 'dentro'} />{L.semSinal ? 'Última leitura' : L.fora.length ? `${L.fora.length} ${L.fora.length === 1 ? 'desvio' : 'desvios'}${novos.length ? '' : ', cientes'}` : L.avaliadas ? 'Sem desvios' : 'Sem avaliação'}</button>
        <button class="q2-b q2-h" onClick={() => abrir({ t: 'livre', titulo: 'Hipóteses a verificar', Corpo: Hipoteses })}><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><rect x="1.500" y="1.500" width="11" height="11" rx="3" /></svg>{L.d ? `${qh} ${qh === 1 ? 'hipótese' : 'hipóteses'}` : 'Hipóteses'}</button></div>
      <main class={`co2 n${nivel}`}>
        {nivel === 1 ? <div class="l1-2"><h2>Equipamentos</h2><button class="eq2" onClick={() => muda({ nivelC: 2 })}><strong>{e.local}</strong><small>{L.fora.length ? `${L.fora.length} avaliações fora da faixa` : 'Em medição'}</small></button>{e.equipamentos.map((x) => <button class="eq2" key={x.id} onClick={() => e.acoes.ficha(x.id)}><strong>{x.nome}</strong><small>{x.sub}</small></button>)}
          <h3>Agenda, cadastro e aplicativo</h3>{noLugar('c', 'Equipamentos').map((f) => <button class="fn2" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={20} /></button>)}</div>
        : <>
          {!(nivel === 3 && peca === 'Sistema') && planta}
          {nivel === 2 ? <>
            {hip ? <p class="lg2 lg2-h"><i class="lg-h" />Verificar aqui: {hip.falha.nome.split(' (')[0].toLowerCase()}. Hipótese não confirmada.<button onClick={() => muda({ verificarC: null })}>Tirar</button></p>
              : <p class="lg2"><span><i class="lg-m" />medição</span><span><i class="lg-d" />desvio</span><span><i class="lg-h" />hipótese</span><span class="lg2-i"><span class="lg2-l">Desenho e animação ilustrativos</span><span class="lg2-c">Desenho ilustrativo</span></span></p>}
            <div class="mds2" style={{ gridTemplateColumns: `repeat(${DADOS.Sistema.filter((k) => g[k].faixa).length},1fr)` }}>{DADOS.Sistema.map((k) => <Medida key={k} g={g[k]} abrir={abrir} />)}</div>
          </> : <section class="fc2">
            <h2>{peca}</h2>
            <div class="fc2-g">{DADOS[peca].map((k) => <button onClick={() => abrir({ t: 'valor', id: k })}><span>{g[k].nome}<small>{g[k].tipo}{g[k].faixa ? '' : ', sem faixa própria'}</small></span><strong>{k === 'pBaixa' || k === 'pAlta' ? fmtP(L.l[k], e.unidade) : <Num v={g[k].valor} />}{g[k].valor !== null && <small>{g[k].un}</small>}</strong>{g[k].faixa && <em class={`s-${g[k].sit}`}><Forma sit={g[k].sit} />{sitTxt(g[k])}</em>}</button>)}</div>
            {noLugar('c', peca).map((f) => <button class="fn2" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" t={20} /></button>)}
          </section>}
        </>}
      </main>
      <nav class="nv2" aria-label="Comandos">
        <T ic="ficha" n="Clientes" on={nivel === 1} f={() => muda({ nivelC: 1 })} /><T ic="planta" n="Planta" on={nivel === 2} f={() => muda({ nivelC: 2 })} />
        <T ic={ler.ic} n={ler.curto} f={ler.f} />
        <T ic="laudo" n="Sistema" on={nivel === 3 && peca === 'Sistema'} f={() => ir('Sistema')} /><T ic="lupa" n="Funções" f={() => abrir({ t: 'busca' })} />
      </nav>
      <Janelas p="c" j={j} abrir={abrir} />
    </div>
  );
}

/** Os comandos da planta nas outras telas. O botão aceso é o da peça a que a tela pertence. */
function PeDaPlanta({ onde, ir, abrir }: PropsNavegacao) {
  const ler = useLer(), vai = (m: Parameters<typeof muda>[0]) => () => { muda(m); ir(); }, eq = onde === 'Equipamentos', T = ({ ic, n, on, f }: { ic: NomeIc; n: string; on?: boolean; f: () => void }) => <button aria-pressed={on} onClick={f}><Ic n={ic} />{n}</button>;
  return <nav class="nv2" aria-label="Comandos"><T ic="ficha" n="Clientes" on={eq} f={vai({ nivelC: 1 })} /><T ic="planta" n="Planta" f={vai({ nivelC: 2 })} /><T ic={ler.ic} n={ler.curto} f={ler.f} /><T ic="laudo" n="Sistema" on={onde === 'Sistema'} f={vai({ nivelC: 3, pecaC: 'Sistema' })} /><T ic="lupa" n="Funções" f={() => abrir({ t: 'busca' })} /></nav>;
}

export const navegacao = { c2: { Pe: PeDaPlanta } };
export const estilo = css;
export const modulo = { c2: () => <Avancado /> };
