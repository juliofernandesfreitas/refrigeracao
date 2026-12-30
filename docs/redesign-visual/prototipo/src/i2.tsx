/** I2, Foco: a mesma grandeza única, agora usando a tela toda. O fundo é o último minuto; "De longe" vira o número e ocupa o comprimento do celular. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, Num, PARADO, Troca, fluido, fmt, fmtP, historico, ler, muda, rotUn, sitTxt, useEstado, useGuardado, type Janela } from './base';
import { ORDEM } from './i';

/** As grandezas que formam a conta de cada uma. */
const PARTES: Record<string, string[]> = { saEvap: ['tSaidaEvap', 'tEvap'], saTotal: ['tSuccao', 'tEvap'], sr: ['tBolha', 'tLiquido'], dtd: ['tCamara', 'tEvap'], ctoa: ['tBolha', 'tExterno'], pBaixa: ['tEvap', 'dtd'], pAlta: ['tBolha', 'ctoa'] };

export function PropI2({ aoTrocar }: { aoTrocar?: () => void }) {
  const e = useEstado(), L = ler(e), { g } = L, h = historico(e);
  const [j, abrir] = useState<Janela>(null), [longe, setLonge] = useGuardado('i.longe', false), [roda, setRoda] = useState(false);
  const i = Math.max(0, ORDEM.indexOf(e.foco)), k = ORDEM[i], q = g[k], ehP = k === 'pBaixa' || k === 'pAlta', c = ehP ? g[k === 'pBaixa' ? 'dtd' : 'ctoa'] : q;
  const vai = (d: number) => { navigator.vibrate?.(8); muda({ foco: ORDEM[(i + d + ORDEM.length) % ORDEM.length] }); };
  const vz = useRef(vai); vz.current = vai;
  useEffect(() => { if (!roda || PARADO) return; const t = setInterval(() => vz.current(1), 6000); return () => clearInterval(t); }, [roda]);
  const txt = ehP ? fmtP(L.l[k as 'pBaixa'], e.unidade) : q.valor == null ? 'sem valor' : fmt(q.valor);
  // Fundo: a faixa e a curva do último minuto, na largura toda. DTD e CTOA não guardam histórico no protótipo.
  const tem = k === 'saEvap' || k === 'saTotal' || k === 'sr' || ehP, ys = tem ? h.map((p) => p[k as 'sr']).filter((v): v is number => v != null) : [], alvo = ehP ? (k === 'pBaixa' ? L.alvoBaixa : L.alvoAlta) : q.faixa;
  const v0 = ehP ? L.l[k as 'pBaixa'] : q.valor, lo0 = Math.min(...ys, v0 ?? 0, alvo?.[0] ?? v0 ?? 0), hi0 = Math.max(...ys, v0 ?? 0, alvo?.[1] ?? v0 ?? 1), m = (hi0 - lo0) * 0.16 || 1, Y = (v: number) => 100 - ((v - lo0 + m) / (hi0 - lo0 + 2 * m)) * 100;
  const x0 = useRef(0);
  return (
    <div class={`p pi pi2 s-${c.sit}${longe ? ' i2-longe' : ''}${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz} data-k={k}>
      <header class="i-topo"><button onClick={() => abrir({ t: 'fluido' })}>{fluido(e.fluido).rotulo}<span>Câmara 1</span></button><Aviso lida={L} /></header>
      <Troca ops={['Mínimo', 'Foco']} i={1} aoTrocar={aoTrocar} />
      <main class="i2-c" onPointerDown={(ev) => { x0.current = ev.clientX; }} onPointerUp={(ev) => { const d = ev.clientX - x0.current; if (Math.abs(d) > 60) vai(d < 0 ? 1 : -1); }}>
        {longe ? <div class="i2-gira"><button onClick={() => setLonge(false)} aria-label={`${q.nome} ${txt} ${q.un}. Tocar para voltar`}><strong style={{ '--n': txt.length } as never}>{txt}</strong><span><b>{q.nome}</b><i>{q.un}</i><em><Forma sit={c.sit} />{ehP ? `${c.curto} ${sitTxt(c)}` : sitTxt(q)}</em></span></button></div> : <>
          <section class="i2-n"><h2>{q.nome}</h2><button class="i2-v" onClick={() => abrir({ t: 'valor', id: k })}>{ehP ? <span class="num">{txt}</span> : <Num v={q.valor} />}<small>{q.un}</small></button><p><Forma sit={c.sit} />{ehP ? `${c.curto} ${fmt(c.valor)} K, ${sitTxt(c)}` : sitTxt(q)}</p></section>
          <section class="i2-g" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">{alvo && <rect class="g-faixa" x="0" width="100" y={Y(alvo[1])} height={Y(alvo[0]) - Y(alvo[1])} />}{ys.length > 1 && <><path class="i2-a" d={`M0 100L${ys.map((v, n) => `${((n / (ys.length - 1)) * 100).toFixed(2)} ${Y(v).toFixed(2)}`).join('L')}L100 100z`} /><path class="i2-l" d={`M${ys.map((v, n) => `${((n / (ys.length - 1)) * 100).toFixed(2)} ${Y(v).toFixed(2)}`).join('L')}`} /></>}{ys.length < 2 && v0 != null && <path class="i2-l" d={`M0 ${Y(v0)}H100`} />}</svg>
            {alvo && <span class="i2-f" style={{ top: `${(Y(alvo[0]) + Y(alvo[1])) / 2}%` }}>{ehP ? `faixa ${fmtP(alvo[0], e.unidade)} a ${fmtP(alvo[1], e.unidade)}` : `faixa ${fmt(alvo[0], alvo[0] % 1 ? 1 : 0)} a ${fmt(alvo[1], alvo[1] % 1 ? 1 : 0)}`} {ehP ? rotUn(e.unidade) : 'K'}</span>}<span class="i2-t">{ys.length > 1 ? 'último minuto, simulado' : 'valor atual'}</span></section>
          <section class="i2-p">{PARTES[k].map((x) => <button onClick={() => abrir({ t: 'valor', id: x })}><span>{g[x].nome}</span><strong><Num v={g[x].valor} /><small>{g[x].un}</small></strong></button>)}</section></>}
      </main>
      <nav class="i2-nav"><button aria-label="Grandeza anterior" onClick={() => vai(-1)}><Ic n="voltar" t={30} /></button><div aria-hidden="true">{ORDEM.map((o, n) => <i class={n === i ? 'on' : ''} key={o} />)}</div><button aria-label="Próxima grandeza" onClick={() => vai(1)}><Ic n="direita" t={30} /></button></nav>
      <footer class="i2-pe"><button aria-pressed={longe} onClick={() => setLonge(!longe)}><Ic n="abrir" />De longe</button><button aria-pressed={roda} onClick={() => setRoda(!roda)}><Ic n="trocar" />Alternar</button><button disabled={L.semSinal} aria-pressed={e.hold} onClick={() => muda({ hold: !e.hold })}><Ic n={e.hold ? 'tocar' : 'pausa'} />{e.hold ? 'Ler' : 'Parar'}</button><button onClick={() => abrir({ t: 'busca' })} aria-label="Buscar em todas as funções"><Ic n="lupa" />Funções</button></footer>
      <Janelas p="i" j={j} abrir={abrir} />
    </div>
  );
}
