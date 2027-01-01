/** Modo Engenharia (Central): mesa de painéis modulares, densa, em que cada painel amplia. */
import type { ComponentChildren } from 'preact';
import { Aviso, Forma, Ic, Janelas, Num, faixaTxt, fluido, fmt, fmtP, guardar, noLugar, rotUn, sitTxt, tresDe, useEstado, useGuardado, useJanela, useLer, type Janela, type NomeIc } from './base';
import { fundo } from './escala';
import { CASAS } from './sessao';
import type { PropsNavegacao } from './modulos';
import css from '../../estilo/modos/e.css?inline';
import { CINCO, Escada, MiniPT, Tendencia, afastamento } from './graficos';

/** Curvas de nível do painel principal: desenho fixo, sem significado de medida. */
const Relevo = () => <svg class="e-rel" viewBox="0 0 390 110" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <path d={`M${150 + i * 9} 118C${190 + i * 13} ${92 - i * 5} ${232 + i * 9} ${108 - i * 11} ${276 + i * 8} ${66 - i * 6}S${352 + i * 5} ${44 - i * 4} 400 ${22 - i * 7}`} />)}</svg>;
/** Anel das cinco avaliações: um segmento por grandeza, na ordem dos botões. */
const Anel = ({ s }: { s: (boolean | null)[] }) => <svg class="e-anel" viewBox="0 0 64 64" aria-hidden="true">{s.map((f, i) => { const a = ((i * 72 - 86) * Math.PI) / 180, b = ((i * 72 - 24) * Math.PI) / 180; return <path class={f === null ? 'n' : f ? 'f' : ''} d={`M${32 + 26 * Math.cos(a)} ${32 + 26 * Math.sin(a)}A26 26 0 0 1 ${32 + 26 * Math.cos(b)} ${32 + 26 * Math.sin(b)}`} />; })}</svg>;
const Ch = ({ n }: { n: NomeIc }) => <span class="e-ch"><Ic n={n} t={17} /></span>;
const MESAS = ['Medição', 'Biblioteca', 'Operação', 'Configuração'];

/** Desvio de cada avaliação em larguras da própria faixa: as cinco ficam comparáveis no mesmo eixo. */
function Balanco({ grande = false }: { grande?: boolean }) {
  const { g } = useEstado().L, lim = 4.5, w = grande ? 340 : 176, x0 = grande ? 170 : 88, lh = grande ? 40 : 22;
  return <svg class="e-bal" viewBox={`0 0 ${w} ${lh * 5 + 16}`} aria-hidden="true"><rect class="g-faixa" x={x0 - 5} y="0" width="10" height={lh * 5} /><path class="g-eixo" d={`M${x0} 0V${lh * 5}`} />
    {CINCO.map((k, i) => { const sem = g[k].sit === null, a = sem ? 0 : afastamento(g[k]) ?? 0, c = Math.max(-lim, Math.min(lim, a)), L = (Math.abs(c) / lim) * (w / 2 - 34), y = i * lh + 5, n = { saEvap: 'SA evap.', saTotal: 'SA total', sr: 'SR', dtd: 'DTD', ctoa: 'CTOA' }[k];
      return <g class={a ? 'e-fora' : ''}><text x={a > 0 ? x0 - 10 : x0 + 10} y={y + lh * 0.5} text-anchor={a > 0 ? 'end' : 'start'}>{n}</text>{a ? <><rect x={a > 0 ? x0 + 5 : x0 - 5 - L} y={y} width={L} height={lh - 9} rx="2.5" /><text class="g-v" x={a > 0 ? x0 + L + 9 : x0 - L - 9} y={y + lh * 0.5} text-anchor={a > 0 ? 'start' : 'end'}>{fmt(Math.abs(a))}×</text></> : !sem && <circle cx={x0} cy={y + lh * 0.32} r="4" />}</g>; })}
    <text x={x0} y={lh * 5 + 13} text-anchor="middle">faixa</text></svg>;
}

export function Tabela({ abrir }: { abrir: (j: Janela) => void }) {
  const e = useEstado(), { g } = e.L;
  return <div class="e-tab">{Object.values(g).map((x) => <button onClick={() => abrir({ t: 'valor', id: x.id })}><span>{x.nome}<small>{x.tipo}{x.faixa ? `, faixa ${faixaTxt(x.faixa)}` : ''}</small></span><strong><Num v={x.valor} casas={x.id === 'pBaixa' || x.id === 'pAlta' ? CASAS[e.unidade] : 1} /> {x.valor !== null && x.un}</strong></button>)}</div>;
}
const Ampliado = { bal: () => <><Balanco grande /><p class="fo-nota">Cada barra mede quantas larguras da própria faixa a grandeza passou do limite. Serve para comparar o tamanho dos desvios entre si. Não indica gravidade nem causa.</p></>,
  esc: () => { const { L } = useEstado(); return <><div class="e-rol"><Escada L={L} w={620} a={150} /></div><p class="fo-nota">Ponto cheio: medido. Ponto vazado: calculado pela saturação do fluido. Escala em °C.</p></>; },
  pt: () => { const e = useEstado(), { L } = e; return <><MiniPT L={L} e={e} w={340} a={260} /><p class="fo-nota">Curva de orvalho do {fluido(e.fluido).rotulo}, com a pressão em escala logarítmica. A linha azul vai da evaporação até a sucção: o comprimento dela é o superaquecimento total, {fmt(L.g.saTotal.valor)} K.</p></>; } };

function Central() {
  const e = useEstado(), { L, hist: h } = e, { g, l } = L, ler = useLer(), dois = tresDe(L).slice(0, 2) as ('saEvap' | 'saTotal' | 'sr')[], outros = Object.keys(g).length;
  const [j, abrir] = useJanela(), [mesa, setMesa] = useGuardado('e.mesa', 0);
  const P = ({ ic, t, cls, children, amp, sub }: { ic: NomeIc; t: string; cls: string; children: ComponentChildren; amp?: () => void; sub?: string }) => <section class={`e-p ${cls}`}><header><Ch n={ic} /><h2>{t}</h2>{sub && <span>{sub}</span>}{amp && <button onClick={amp} aria-label={`Ampliar ${t}`}><Ic n="abrir" t={17} /></button>}</header>{children}</section>;
  const livre = (titulo: string, Corpo: () => ComponentChildren) => () => abrir({ t: 'livre', titulo, Corpo: Corpo as never });
  return (
    <div class={`p pe${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="e-topo"><button onClick={() => abrir({ t: 'fluido' })}><strong>{e.local}</strong><span>{fluido(e.fluido).rotulo}<Ic n="abaixo" t={16} /></span></button><Aviso lida={L} /></header>
      <nav class="e-mesas">{MESAS.map((m, i) => <button aria-current={i === mesa ? 'page' : undefined} onClick={() => setMesa(i)}>{m}</button>)}</nav>
      <main class="e-corpo">
        {mesa > 0 ? <div class="e-lista">{noLugar('e', MESAS[mesa]).map((f) => <button onClick={() => abrir({ t: 'funcao', f })}><span>{f.nome}</span><small>{f.tb}</small></button>)}</div> : <>
          <section class="e-estr"><Relevo /><div class="e-kpi"><span class="e-an"><Anel s={CINCO.map((k) => (g[k].sit === null ? null : g[k].sit !== 'dentro'))} /><strong>{L.fora.length}</strong></span><p><b>{L.avaliadas === 0 ? 'Sem leitura para avaliar' : L.fora.length === 0 ? `${L.avaliadas} na faixa` : `${L.fora.length} de ${L.avaliadas} fora da faixa`}</b><span>{L.sistema}</span></p></div>
            <div class="e-cin">{CINCO.map((k) => <button class={`s-${g[k].sit}`} onClick={() => abrir({ t: 'valor', id: k })} aria-label={`${g[k].nome} ${fmt(g[k].valor)} K, ${sitTxt(g[k])}`}><Forma sit={g[k].sit} /><b>{{ saEvap: 'SA evap.', saTotal: 'SA total', sr: 'SR', dtd: 'DTD', ctoa: 'CTOA' }[k]}</b></button>)}</div></section>
          {(['pBaixa', 'pAlta'] as const).map((k) => { const lado = g[k].lado, alvo = lado === 'baixa' ? L.alvoBaixa : L.alvoAlta, max = fundo(e.fluido, lado, L.patm), c = g[lado === 'baixa' ? 'dtd' : 'ctoa'], s = g[lado === 'baixa' ? 'tEvap' : 'tBolha'], pc = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`; return (
            <button class={`e-p e-pr e-${lado}`} onClick={() => abrir({ t: 'valor', id: k })}><span class="e-pt"><Ch n="mostrador" />{g[k].nome}</span><strong>{fmtP(l[k], e.unidade)}{l[k] !== null && <small>{rotUn(e.unidade)}</small>}</strong>
              <span class="e-reg">{alvo && <b style={{ left: pc(alvo[0]), width: `calc(${pc(alvo[1])} - ${pc(alvo[0])})` }} />}<i style={{ width: pc(l[k] ?? 0) }} /></span>
              <span class="e-sat"><em>{s.valor === null ? '–' : `${fmt(s.valor)}\u00a0°C`}</em>{lado === 'baixa' ? 'orvalho' : 'bolha'}</span><span class="e-cr"><Forma sit={c.sit} />{c.curto} {c.valor !== null && `${fmt(c.valor)} K, `}{sitTxt(c)}</span></button>); })}
          {dois.map((k) => <button class={`e-p e-te s-${g[k].sit}`} onClick={() => abrir({ t: 'valor', id: k })}><span class="e-pt"><Ch n="curva" />{g[k].curto}</span><strong><Num v={g[k].valor} />{g[k].valor !== null && <small>K</small>}</strong><span class="e-cr"><Forma sit={g[k].sit} />{sitTxt(g[k])}</span><Tendencia h={h} k={k} g={g[k]} w={180} a={66} /></button>)}
          <P ic="ajuste" t="Desvios" cls="e-m" sub="em faixas" amp={livre('Tamanho dos desvios', Ampliado.bal)}><Balanco /></P>
          <P ic="livro" t="Plano P×T" cls="e-m" amp={livre('Plano P×T', Ampliado.pt)}><MiniPT L={L} e={e} w={176} a={126} /></P>
          <P ic="gota" t="Temperaturas" cls="e-l" sub="°C" amp={livre('Temperaturas', Ampliado.esc)}><Escada L={L} /></P>
          <button class={`e-p e-sr s-${g.sr.sit}`} onClick={() => abrir({ t: 'valor', id: 'sr' })}><span class="e-pt"><Ch n="gota" />{g.sr.nome}</span><strong><Num v={g.sr.valor} />{g.sr.valor !== null && <small>K</small>}</strong><span class="e-cr"><Forma sit={g.sr.sit} />{sitTxt(g.sr)}</span></button>
          <button class="e-p e-sr" onClick={() => abrir({ t: 'livre', titulo: 'Todas as grandezas', Corpo: Tabela })}><span class="e-pt"><Ch n="ficha" />Tabela completa</span><span class="e-ver">{outros} grandezas<Ic n="direita" t={20} /></span></button>
        </>}
      </main>
      <footer class="e-cmd"><button class="e-busca" onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" t={22} />Buscar função</button><button class="e-parar" aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button></footer>
      <Janelas p="e" j={j} abrir={abrir} />
    </div>
  );
}

/** As mesas da central ficam no alto e a busca embaixo, como na tela inicial do modo. */
const MesasNoTopo = ({ onde, ir }: PropsNavegacao) => <nav class="e-mesas" aria-label="Mesas">{MESAS.map((m, i) => <button aria-current={m === onde ? 'page' : undefined} onClick={() => { guardar('e.mesa', i); ir(); }}>{m}</button>)}</nav>;
function PeDaCentral({ abrir }: PropsNavegacao) { const ler = useLer(); return <footer class="e-cmd"><button class="e-busca" onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" t={22} />Buscar função</button><button class="e-parar" aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.curto}</button></footer>; }

export const navegacao = { e: { Topo: MesasNoTopo, Pe: PeDaCentral } };
export const estilo = css;
export const modulo = { e: () => <Central /> };
