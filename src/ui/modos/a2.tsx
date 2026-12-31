/** Instrumentação, Digital: fitas verticais móveis e réguas segmentadas. Nada redondo: a escala corre, a leitura fica no lugar. */
import { Forma, fluido, fmt, fmtP, pressaoSaturacao, psigDe, psigPara, rotUn, sitTxt, tresDe, useEstado, useSegurar, type Grandeza, type Janela, type Lida, type Ponto } from './base';
import { useMemo, useRef } from 'preact/hooks';

/** Faixa de números longos (ar-condicionado com capilar) não cabe com a palavra "dentro": fica a faixa, com o sinal de dentro ao lado. */
const curta = (g: Grandeza): string => { const t = sitTxt(g); return t.length > 18 ? t.replace('dentro, ', '') : t; };

/** Dígitos que rolam só quando mudam; o leitor de tela recebe o número inteiro. */
function Rola({ txt }: { txt: string }) {
  return <span class="rola"><span class="so-leitor">{txt}</span><span aria-hidden="true">{[...txt].map((c, i) => (/\d/.test(c)
    ? <span class="rola-d" key={txt.length - i}><span style={{ transform: `translateY(${-c * 10}%)` } as never}>{'0123456789'.split('').map((n) => <i>{n}</i>)}</span></span>
    : <span class="rola-s" key={txt.length - i}>{c}</span>))}</span></span>;
}

const AH = 300, AW = 192, MEIO = AH / 2;
/** Alcances possíveis da janela: abre o bastante para a faixa esperada aparecer, em degraus, para a escala não respirar a cada leitura. */
const ALCANCE = { baixa: [15, 30, 40, 60, 80], alta: [40, 80, 130, 200] } as const;

function Fita({ lado, L, h, abrir }: { lado: 'baixa' | 'alta'; L: Lida; h: Ponto[]; abrir: (j: Janela) => void }) {
  const e = useEstado(), { g, l } = L;
  const kP = lado === 'baixa' ? 'pBaixa' as const : 'pAlta' as const, medida = l[kP], p = medida ?? 0, alvo = lado === 'baixa' ? L.alvoBaixa : L.alvoAlta, crit = g[lado === 'baixa' ? 'dtd' : 'ctoa'];
  const cx = lado === 'baixa' ? 'orvalho' as const : 'bolha' as const, sat = g[lado === 'baixa' ? 'tEvap' : 'tBolha'];
  const falta = !alvo || medida === null ? 0 : p < alvo[0] ? alvo[0] - p : p > alvo[1] ? alvo[1] - p : 0;
  const alc = ALCANCE[lado].find((a) => a >= Math.abs(falta) * 1.45) ?? ALCANCE[lado][ALCANCE[lado].length - 1], px = MEIO / alc;
  // A fita é desenhada em torno de uma âncora redonda e só desliza; os riscos não são refeitos a cada leitura.
  // A âncora só muda depois de 8 psi, para uma leitura que oscila não refazer a fita; a margem de 12 além da janela cobre a diferença.
  const guarda = useRef(Math.round(p / 10) * 10); if (Math.abs(p - guarda.current) > 8) guarda.current = Math.round(p / 10) * 10;
  const anc = guarda.current, desliza = (p - anc) * px, antes = useRef(desliza), salto = Math.abs(desliza - antes.current); antes.current = desliza;
  // Mudança menor que um ponto da tela não vira animação: seriam quadros iguais. As demais correm na taxa cheia, mais longas quanto maior o salto.
  const dura = salto < 0.6 ? 0 : Math.min(900, Math.round(420 + salto * 16)), y = (v: number) => MEIO - (v - anc) * px;
  const k = psigPara(1, e.unidade), alvoPasso = (alc * k) / 3, m = 10 ** Math.floor(Math.log10(alvoPasso)), passo = [1, 2, 5, 10].map((x) => x * m).find((x) => x >= alvoPasso * 0.62)!;
  // Riscos e números da fita: só são refeitos quando ela troca de lugar, não a cada leitura.
  const riscos = useMemo(() => {
    const lo = anc - alc - 12, hi = anc + alc + 12, us: number[] = [], ts: [number, number][] = [];
    for (let i = Math.ceil((lo * k) / (passo / 5)); i <= (hi * k) / (passo / 5); i++) us.push(i);
    for (let t = -50; t <= 70; t++) { const a = pressaoSaturacao(e.fluido, t, cx), q = a == null ? null : psigDe(a, L.patm); if (q != null && q > lo && q < hi) ts.push([t, q]); }
    const pt = ts.length > 26 ? 5 : ts.length > 12 ? 2 : 1;
    return <>
      {us.map((i) => { const v = (i * passo) / 5, yy = y(v / k), g1 = i % 5 === 0; return <><path class={g1 ? 'r1' : 'r2'} d={`M${g1 ? 58 : 67} ${yy}H78`} />{g1 && <text x="51" y={yy + 6} text-anchor="end">{fmt(v, passo < 1 ? 1 : 0)}</text>}</>; })}
      {ts.map(([t, q]) => { const yy = y(q), g1 = t % pt === 0; return <><path class={g1 ? 'r1 rt' : 'r2 rt'} d={`M114 ${yy}H${g1 ? 132 : 123}`} />{g1 && <text class="tt" x="138" y={yy + 5.5}>{fmt(t, 0)}°</text>}</>; })}
    </>;
  }, [anc, alc, passo, k, e.fluido, L.patm]);
  const p10 = h.length >= 11 ? h[h.length - 11][kP] : null, d10 = p10 === null || medida === null ? null : p - p10;
  const dT = d10 == null ? null : psigPara(d10, e.unidade), casas = e.unidade === 'kPa' ? 0 : e.unidade === 'psig' ? 1 : 2;
  return (
    <button class={`ft ft-${lado}`} onClick={() => abrir({ t: 'valor', id: kP })} aria-label={`${g[kP].nome} ${fmtP(medida, e.unidade)} ${rotUn(e.unidade)}, saturação ${fmt(sat.valor)} °C. ${crit.curto} ${fmt(crit.valor)} K, ${sitTxt(crit)}`}>
      <span class="ft-t"><b>{g[kP].curto}</b><i>{rotUn(e.unidade)}</i><small>{lado === 'baixa' ? '°C no orvalho' : '°C na bolha'}</small></span>
      <span class="ft-j">
        {/* Camada pronta que só desliza. A chave troca com a âncora: a fita nova já nasce no lugar, sem correr de uma para a outra. */}
        <span class="ft-m" key={`${anc}|${alc}`} style={{ transform: `translateY(${(desliza / AH) * 100}%)`, transitionDuration: `${dura}ms` } as never} aria-hidden="true"><svg viewBox={`0 0 ${AW} ${AH}`}>
            {alvo && <rect class="ft-faixa" x="78" width="36" y={y(alvo[1])} height={Math.max(3, y(alvo[0]) - y(alvo[1]))} rx="3" />}
            {riscos}
        </svg></span>
        <svg viewBox={`0 0 ${AW} ${AH}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path class="ft-col" d={`M78 0V${AH}M114 0V${AH}`} />
          {d10 != null && Math.abs(d10 * px) > 1.5 && <path class="ft-tend" d={`M96 ${MEIO}V${MEIO - d10 * px}`} />}
        </svg>
        <span class="ft-l"><strong><Rola txt={fmtP(medida, e.unidade)} /></strong><em>{fmt(sat.valor)}{sat.valor !== null && <small>°C</small>}</em></span>
      </span>
      <span class="ft-p">{medida === null ? 'Sem leitura' : falta !== 0 ? <>Faixa {fmt(psigPara(Math.abs(falta), e.unidade), casas)} {rotUn(e.unidade)} {falta > 0 ? 'acima' : 'abaixo'}</> : alvo ? 'Na faixa calculada' : 'Falta o ar para a faixa'}
        <small>{crit.curto} {fmt(crit.valor)} K, {curta(crit)}</small>
        <small class="ft-d">{dT == null ? ' ' : Math.abs(dT) < 10 ** -casas / 2 ? 'Estável em 10 s' : <><Forma sit={dT > 0 ? 'acima' : 'abaixo'} />{fmt(Math.abs(dT), casas)} em 10 s</>}</small></span>
    </button>
  );
}

const N = 30;
function Regua({ g, h, abrir }: { g: Grandeza; h: Ponto[]; abrir: (j: Janela) => void }) {
  const f = g.faixa, v = g.valor, max = Math.max((f?.[1] ?? 10) * 1.6, Math.abs(v ?? 0) * 1.12), s = max / N;
  const ys = h.map((x) => x[g.id as 'saEvap']), ok = ys.filter((x): x is number => x != null), lo = Math.min(...ok), hi = Math.max(...ok), a = Math.max(hi - lo, 2), md = (hi + lo) / 2;
  const tr = ok.length > 1 && ok.length === ys.length ? ys.map((x, i) => `${((i / (ys.length - 1)) * 78).toFixed(1)} ${(15 - ((x! - md) / a) * 20).toFixed(1)}`).join('L') : null;
  return (
    <button class={`rg s-${g.sit}`} onClick={() => abrir({ t: 'valor', id: g.id })}>
      <span class="rg-n">{g.curto}<small><Forma sit={g.sit} />{curta(g)}</small></span>
      <span class="rg-v"><Rola txt={fmt(v)} />{v !== null && <small>K</small>}</span>
      <span class="rg-g" aria-hidden="true">
        {tr && <svg viewBox="-2 0 86 30" preserveAspectRatio="none"><path d={`M${tr}`} /></svg>}
        <span class="rg-s">{Array.from({ length: N }, (_, i) => { const c = (i + 0.5) * s, na = !!f && c >= f[0] && c <= f[1]; return <i class={`${na ? 'na ' : ''}${v != null && c <= v ? 'on' : ''}`} />; })}</span>
      </span>
    </button>
  );
}

export function PainelDigital({ L, abrir }: { L: Lida; abrir: (j: Janela) => void }) {
  const e = useEstado(), h = e.hist, segura = useSegurar();
  return (
    <>
      <div class="ft-par" {...segura}>
        <Fita lado="baixa" L={L} h={h} abrir={abrir} /><Fita lado="alta" L={L} h={h} abrir={abrir} />
      </div>
      <div class="rgs">{tresDe(L).map((k) => <Regua key={k} g={L.g[k]} h={h} abrir={abrir} />)}<p>Traço: último minuto ao vivo. Blocos verdes: faixa do perfil. {fluido(e.fluido).rotulo}.</p></div>
    </>
  );
}
