/** Modo Supervisório, Clássico: a planta do sistema é o menu. Cinza calmo; cor viva só no que saiu da faixa. */
import { useEffect, useRef } from 'preact/hooks';
import { Aviso, Forma, Ic, Janelas, Num, fluido, fmt, fmtP, muda, noLugar, rotUn, sitTxt, useEstado, useGuardado, useJanela, useLer, type Grandeza, type Janela, type Lida, type NomeIc, type Peca } from './base';
import { DADOS } from './pecasDoSistema';
import type { PropsNavegacao } from './modulos';
import css from '../../estilo/modos/c.css?inline';

const ZIG = (x: number, y: number, n: number, p: number, h: number) => `M${x} ${y}` + Array.from({ length: n }, (_, i) => `l${p / 2} ${i % 2 ? -h : h}l${p / 2} 0`).join('');

function Planta({ L, ir }: { L: Lida; ir: (p: Peca) => void }) {
  const e = useEstado(), { g, l } = L;
  const marca = (k: string, x: number, y: number) => { const s = g[k].sit; return (s === 'acima' || s === 'abaixo') && <g class="c-marca" transform={`translate(${x} ${y})`}><rect x="-13" y="-13" width="26" height="26" rx="3" /><path d={s === 'acima' ? 'M0 -7l8 13h-16z' : 'M0 7l-8 -13h16z'} /></g>; };
  const alvo = (p: Peca, x: number, y: number, w: number, h: number) => <rect class="c-alvo" x={x} y={y} width={w} height={h} rx="6" role="button" tabIndex={0} aria-label={`Abrir ${p}`} onClick={() => ir(p)} onKeyDown={(ev) => { if (ev.key === 'Enter') ir(p); }} />;
  const V = ({ x, y, r, v, u, a = 'start', c = '' }: { x: number; y: number; r: string; v: string; u: string; a?: 'start' | 'end' | 'middle'; c?: string }) => (
    <g text-anchor={a} class={`c-v ${c}`}><text x={x} y={y} class="c-r">{r}</text><text x={x} y={y + 21} class="c-n">{v}<tspan class="c-u" dx="4">{u}</tspan></text></g>);
  return (
    <svg class="c-planta" viewBox="0 0 350 392" role="group" aria-label="Planta do sistema, desenho ilustrativo">
      <rect x="66" y="290" width="206" height="98" rx="4" class="c-camara" />
      <path class="c-tubo ta" d="M302 168V48H252M84 48H34V92M34 168V236" /><path class="c-tubo tb" d="M34 264V340H84M252 340H302V224" />
      <path class="c-seta" d="M296 108l6 -10 6 10zM150 0M28 206l6 10 6 -10zM296 286l6 -10 6 10z" />
      <rect x="84" y="22" width="168" height="52" rx="3" class="c-eq" /><path class="c-serp" d={ZIG(94, 32, 9, 16.4, 32)} />
      <rect x="84" y="314" width="168" height="52" rx="3" class="c-eq" /><path class="c-serp" d={ZIG(94, 324, 9, 16.4, 32)} />
      <rect x="17" y="92" width="34" height="76" rx="17" class="c-eq" /><path class="c-nivel" d="M19 128h30v23a15 15 0 0 1-30 0z" />
      <path class="c-eq" d="M20 236h28L20 264h28z" /><path class="c-serp" d="M34 250H54" />
      <circle cx="302" cy="196" r="28" class="c-eq" /><path class="c-serp" d="M282 215L292 170M322 215L312 170" />
      <V x={168} y={95} a="middle" r="Alta" v={fmtP(l.pAlta, e.unidade)} u={rotUn(e.unidade)} c="v-alta" />
      <V x={294} y={95} a="end" r="Descarga" v={fmt(l.tDescarga)} u="°C" />
      <V x={62} y={139} r="Condensação" v={fmt(g.tBolha.valor)} u="°C" /><V x={62} y={187} r="Líquido" v={fmt(l.tLiquido)} u="°C" />
      <V x={266} y={187} a="end" r="Baixa" v={fmtP(l.pBaixa, e.unidade)} u={rotUn(e.unidade)} c="v-baixa" />
      <V x={294} y={240} a="end" r="Sucção" v={fmt(l.tSuccao)} u="°C" /><V x={78} y={240} r="Saída evap." v={fmt(l.tSaidaEvap)} u="°C" />
      <text x="76" y="306" class="c-r">Retorno {fmt(l.tArRetorno)} °C</text><text x="262" y="306" class="c-r" text-anchor="end">evapora {fmt(g.tEvap.valor)} °C</text>
      <text x="88" y="15" class="c-r">Condensador, ar {fmt(l.tArCondensador)} °C</text>
      {marca('ctoa', 252, 22)}{marca('dtd', 252, 366)}{marca('saEvap', 58, 264)}{marca('saTotal', 330, 262)}{marca('sr', 34, 190)}
      {alvo('Condensador', 80, 2, 176, 76)}{alvo('Compressor', 270, 164, 66, 64)}{alvo('Linha de líquido', 8, 88, 52, 116)}{alvo('Válvula de expansão', 8, 226, 62, 54)}{alvo('Câmara', 66, 290, 206, 98)}{alvo('Linha de sucção', 276, 236, 60, 70)}
    </svg>
  );
}

/** Indicador analógico em movimento: a posição diz mais rápido que o número se está fora. */
function Barra({ g, abrir }: { g: Grandeza; abrir: (j: Janela) => void }) {
  if (!g.faixa) return null;
  const f = g.faixa, v = g.valor ?? 0, m = (f[1] - f[0]) || 1, lo = f[0] - m * 0.9, hi = f[1] + m * 0.9, pc = (x: number) => Math.max(1.5, Math.min(98.5, ((x - lo) / (hi - lo)) * 100));
  const saiu = v > hi || v < lo;
  return (
    <button class={`c-b s-${g.sit}`} onClick={() => abrir({ t: 'valor', id: g.id })}>
      <span class="c-b-n">{g.curto}</span>
      <span class={`c-b-t${pc(f[1]) - pc(f[0]) < 45 ? ' perto' : ''}`}><b style={{ left: `${pc(f[0])}%`, width: `${pc(f[1]) - pc(f[0])}%` }} />{g.valor != null && <svg viewBox="0 0 14 20" style={{ left: `${pc(v)}%` }}>{saiu ? <path d={v > hi ? 'M1 1l12 9-12 9z' : 'M13 1L1 10l12 9z'} /> : <path d="M7 20L1 9V1h12v8z" />}</svg>}<i style={{ left: `${pc(f[0])}%` }}>{fmt(f[0], f[0] % 1 ? 1 : 0)}</i><i style={{ left: `${pc(f[1])}%` }}>{fmt(f[1], f[1] % 1 ? 1 : 0)}</i></span>
      <span class="c-b-v">{g.valor === null ? '–' : <><Forma sit={g.sit} /><Num v={g.valor} /><small>K</small></>}</span>
    </button>
  );
}

function Supervisorio() {
  const e = useEstado(), { L } = e, { g } = L, ler = useLer();
  const [j, abrir] = useJanela();
  const nivel = e.nivelC, setNivel = (n: 1 | 2 | 3) => muda({ nivelC: n }), peca = e.pecaC;
  const [esq, setEsq] = useGuardado('c.mao', false);
  const vistos = e.vistosC, setVistos = (v: string[]) => muda({ vistosC: v });
  const ir = (p: Peca) => muda({ pecaC: p, nivelC: 3 });
  const fila = L.fora.filter((x) => !vistos.includes(x.id + x.sit)), a = fila[0];
  const x0 = useRef(0), arr = useRef(false);
  const rec = () => { if (a) setVistos([...vistos, a.id + a.sit]); };
  const T = ({ ic, n, on, f }: { ic: NomeIc; n: string; on?: boolean; f: () => void}) => <button aria-pressed={on} onClick={f}><Ic n={ic} />{n}</button>;
  return (
    <div class={`p pc${L.semSinal ? ' sem-sinal' : ''}${esq ? ' c-esq' : ''}`} data-luz={e.luz}>
      <div class={`c-alarme${a && !L.semSinal ? ' on' : ''}`} onPointerDown={(ev) => { x0.current = ev.clientX; arr.current = false; }} onPointerUp={(ev) => { if (Math.abs(ev.clientX - x0.current) > 70) { arr.current = true; rec(); } }}>
        {L.semSinal ? <p><strong>Sem sinal dos instrumentos</strong><span>Os valores abaixo são da última leitura</span></p> : a ? <>
          <button class="c-al-t" onClick={() => { if (!arr.current) abrir({ t: 'valor', id: a.id }); }}><Forma sit={a.sit} /><span><strong>{a.nome}</strong><span>{fmt(a.valor)} K, {sitTxt(a)}. {fila.length > 1 ? `Mais ${fila.length - 1} na fila` : 'Último da fila'}</span></span></button>
          <button class="c-rec" onClick={rec}>Ciente</button></> : <p><strong>{L.fora.length ? `${L.fora.length} fora da faixa, todos com ciência` : L.avaliadas ? `Nenhuma das ${L.avaliadas} avaliações fora da faixa` : 'Sem leitura para avaliar'}</strong><span>{L.sistema}</span></p>}
      </div>
      <div class="c-trilha"><button onClick={() => setNivel(1)}>Equipamentos</button><Ic n="direita" t={16} /><button onClick={() => setNivel(2)} aria-current={nivel === 2 ? 'page' : undefined} disabled={nivel === 1}>Planta</button>{nivel === 3 && <><Ic n="direita" t={16} /><span>{peca}</span></>}</div>
      <main class="c-corpo">
        <div class="c-tela" key={nivel + peca} data-n={nivel}>
          {nivel === 1 && <>
            <h2>Equipamentos</h2>
            <button class="c-eqp" onClick={() => setNivel(2)}><span class="c-led"><Forma sit={L.fora.length ? 'acima' : null} /></span><span><strong>{e.local}</strong><small>{L.fora.length ? `${L.fora.length} avaliações fora da faixa` : 'Em medição'}</small></span></button>
            {e.equipamentos.map((x) => <button class="c-eqp" key={x.id} onClick={() => e.acoes.ficha(x.id)}><span class="c-led"><Forma sit={null} /></span><span><strong>{x.nome}</strong><small>{x.sub}</small></span></button>)}
            <h3>Agenda, cadastro e aplicativo</h3>{noLugar('c', 'Equipamentos').map((f) => <button class="c-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}</button>)}
          </>}
          {nivel === 2 && <>
            <div class="c-cab"><button onClick={() => abrir({ t: 'fluido' })}>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={18} /></button><Aviso lida={L} /></div>
            <Planta L={L} ir={ir} />
            <div class="c-bs">{DADOS.Sistema.map((k) => <Barra g={g[k]} abrir={abrir} />)}</div>
            <p class="c-nota">Desenho ilustrativo. Área clara: faixa do perfil, em K.</p>
          </>}
          {nivel === 3 && <>
            <div class="c-cab"><h2>{peca}</h2><Aviso lida={L} /></div>
            <div class="c-grd">{DADOS[peca].map((k) => <button class={`s-${g[k].sit}`} onClick={() => abrir({ t: 'valor', id: k })}><span>{g[k].nome}</span><strong>{k === 'pBaixa' || k === 'pAlta' ? fmtP(L.l[k], e.unidade) : <Num v={g[k].valor} />}{g[k].valor !== null && <small>{g[k].un}</small>}</strong><em>{g[k].faixa || g[k].valor === null ? <><Forma sit={g[k].sit} />{sitTxt(g[k])}</> : g[k].tipo}</em></button>)}</div>
            <h3>O que fazer aqui</h3>{noLugar('c', peca).map((f) => <button class="c-f" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}</button>)}
          </>}
        </div>
        <nav class="c-rail" aria-label="Comandos">
          {nivel === 3 ? <T ic="voltar" n="Planta" f={() => setNivel(2)} /> : nivel === 2 ? <T ic="subir" n="Subir" f={() => setNivel(1)} /> : <T ic="planta" n="Planta" f={() => setNivel(2)} />}
          <T ic="laudo" n="Sistema" on={nivel === 3 && peca === 'Sistema'} f={() => ir('Sistema')} />
          <T ic={ler.ic} n={ler.curto} on={ler.parada} f={ler.f} />
          <T ic="lupa" n="Funções" f={() => abrir({ t: 'busca' })} />
          <T ic="trocar" n="Mão" f={() => setEsq(!esq)} />
        </nav>
      </main>
      <Janelas p="c" j={j} abrir={abrir} />
    </div>
  );
}

/** A coluna de comandos, do lado da mão que a pessoa escolheu. */
function ColunaDeComandos({ onde, ir, abrir }: PropsNavegacao) {
  const ler = useLer(), [esq, setEsq] = useGuardado('c.mao', false), vai = (m: Parameters<typeof muda>[0]) => () => { muda(m); ir(); }, T = ({ ic, n, on, f }: { ic: NomeIc; n: string; on?: boolean; f: () => void }) => <button aria-pressed={on} onClick={f}><Ic n={ic} />{n}</button>;
  useEffect(() => { document.documentElement.dataset.mao = esq ? 'esquerda' : 'direita'; return () => { delete document.documentElement.dataset.mao; }; }, [esq]);
  return <nav class="c-rail" aria-label="Comandos"><T ic="planta" n="Planta" f={vai({ nivelC: 2 })} /><T ic="laudo" n="Sistema" on={onde === 'Sistema'} f={vai({ nivelC: 3, pecaC: 'Sistema' })} /><T ic={ler.ic} n={ler.curto} on={ler.parada} f={ler.f} /><T ic="lupa" n="Funções" f={() => abrir({ t: 'busca' })} /><T ic="trocar" n="Mão" f={() => setEsq(!esq)} /></nav>;
}

export const navegacao = { c1: { Pe: ColunaDeComandos } };
export const estilo = css;
export const modulo = { c1: () => <Supervisorio /> };
