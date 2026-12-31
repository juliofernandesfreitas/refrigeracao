/** Modo Instrumentação (Bancada): o celular é um instrumento só. Mostrador duplo e chave giratória. */
import { useMemo, useRef, useState } from 'preact/hooks';
import { PainelDigital } from './a2';
import { fundo } from './escala';
import { Aviso, Forma, Ic, Janelas, Num, fluido, fmt, fmtP, muda, noLugar, pressaoSaturacao, psigDe, psigPara, rotUn, sitTxt, tresDe, useEstado, useJanela, useLer, useSegurar, type Grandeza, type Janela, type Lida, type NomeIc } from './base';
import type { UnidadePressao } from '../../core/unidades';
import type { PropsNavegacao } from './modulos';
import css from '../../estilo/modos/a.css?inline';
import css2 from '../../estilo/modos/a2.css?inline';

export const POS: { nome: string; ic: NomeIc }[] = [
  { nome: 'Ajustes', ic: 'ajuste' }, { nome: 'Elétrica', ic: 'raio' }, { nome: 'Vácuo', ic: 'vacuo' },
  { nome: 'Pressões', ic: 'mostrador' }, { nome: 'Consulta', ic: 'livro' }, { nome: 'Serviço', ic: 'ficha' },
];
const PASSO = 21;

const C = 200;
const rad = (g: number) => ((g - 90) * Math.PI) / 180;
const pt = (r: number, g: number): [number, number] => [C + r * Math.cos(rad(g)), C + r * Math.sin(rad(g))];
const arco = (r: number, a: number, b: number) => { const [x, y] = pt(r, a), [u, v] = pt(r, b); return `M${x} ${y}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${u} ${v}`; };
const risco = (r1: number, r2: number, g: number) => { const [x, y] = pt(r1, g), [u, v] = pt(r2, g); return `M${x} ${y}L${u} ${v}`; };
/** Baixa sobe pela esquerda, alta sobe pela direita; as duas partem de baixo. */
const INI = 146, FIM = 13;

/** Metade do mostrador: pressão por fora, saturação do fluido por dentro (a escala é refeita a cada fluido). */
function Escala({ lado, id, faixa, un, patm }: { lado: 'baixa' | 'alta'; id: string; faixa: [number, number] | null; un: UnidadePressao; patm: number }) {
  const psig = (k: number) => psigDe(k, patm);
  const s = lado === 'baixa' ? -1 : 1, cx = lado === 'baixa' ? 'orvalho' as const : 'bolha' as const;
  const max = fundo(id, lado, patm);
  const ang = (p: number) => s * (INI - (INI - FIM) * Math.max(0, Math.min(1, p / max)));
  // Os riscos seguem a unidade escolhida; o fim de escala é o mesmo.
  const k = psigPara(1, un), maxU = max * k, b = maxU / 6, m = 10 ** Math.floor(Math.log10(b)), passo = [1, 2, 5, 10].map((x) => x * m).find((x) => x >= b * 0.8)!;
  const temps: number[] = [];
  for (let t = -60; t <= 70; t += 5) { const p = pressaoSaturacao(id, t, cx); if (p != null && psig(p) >= 0 && psig(p) <= max) temps.push(t); }
  let ult = 999;
  return (
    <g class={`e-${lado}`}>
      <path d={arco(178, ang(0), ang(max))} class="e-trilho" />
      {faixa && <path d={arco(178, ang(faixa[0]), ang(faixa[1]))} class="e-faixa" />}
      {Array.from({ length: Math.floor(maxU / (passo / 10) + 1e-6) + 1 }, (_, i) => i).map((i) => (
        <path d={risco(172, i % 10 === 0 ? 156 : i % 5 === 0 ? 162 : 167, ang((i * passo) / 10 / k))} class={i % 10 === 0 ? 'e-t1' : 'e-t2'} />
      ))}
      {Array.from({ length: Math.floor(maxU / passo + 1e-6) + 1 }, (_, i) => i * passo).map((v) => { const [x, y] = pt(143, ang(v / k)); return <text x={x} y={y + 5} class="e-n">{fmt(v, passo < 1 ? 1 : 0)}</text>; })}
      <path d={arco(125, ang(0), ang(max))} class="e-linha" />
      {temps.map((t) => {
        const a = ang(psig(pressaoSaturacao(id, t, cx)!));
        const mostra = t % 10 === 0 && Math.abs(a - ult) > 10.5; if (mostra) ult = a;
        const [x, y] = pt(109, a);
        return <><path d={risco(125, t % 10 === 0 ? 118 : 121, a)} class="e-tt" />{mostra && <text x={x} y={y + 4} class="e-nt">{fmt(t, 0)}</text>}</>;
      })}
    </g>
  );
}
const Ponteiro = ({ lado, p, id, patm }: { lado: 'baixa' | 'alta'; p: number | null; id: string; patm: number }) => {
  const a = (lado === 'baixa' ? -1 : 1) * (INI - (INI - FIM) * Math.max(0, Math.min(1, (p ?? 0) / fundo(id, lado, patm))));
  return <g class={`pont pont-${lado}${p === null ? ' vazio' : ''}`} style={{ transform: `rotate(${a}deg)` }}><path d={`M${C - 5.5} ${C - 88}L${C - 1.200} ${C - 170}h2.400L${C + 5.5} ${C - 88}z`} /></g>;
};

export function Janelinha({ g, abrir }: { g: Grandeza; abrir: (j: Janela) => void }) {
  const f = g.faixa, v = g.valor ?? 0, max = Math.max((f?.[1] ?? 10) * 1.6, Math.abs(v) * 1.12), pc = (x: number) => `${Math.max(0, Math.min(100, (x / max) * 100))}%`;
  return (
    <button class={`jan j-${g.sit}`} onClick={() => abrir({ t: 'valor', id: g.id })}>
      <span class="jan-n">{g.curto}</span>
      <span class="jan-v"><Num v={g.valor} />{g.valor !== null && <i>K</i>}</span>
      <span class="jan-r">{f && <b style={{ left: pc(f[0]), width: `calc(${pc(f[1])} - ${pc(f[0])})` }} />}{g.valor != null && <u style={{ left: pc(v) }} />}</span>
      <span class="jan-s"><Forma sit={g.sit} />{sitTxt(g)}</span>
    </button>
  );
}

function Medir({ L, abrir }: { L: Lida; abrir: (j: Janela) => void }) {
  const e = useEstado(), { g, l } = L;
  const segura = useSegurar(), chave = (f: [number, number] | null) => f?.map((x) => x.toFixed(1)).join() ?? '';
  // Riscos, números e faixa só mudam com o fluido, a unidade, a altitude ou o alvo: refazê-los a cada leitura custava quadros.
  const baixa = useMemo(() => <Escala un={e.unidade} lado="baixa" id={e.fluido} faixa={L.alvoBaixa} patm={L.patm} />, [e.unidade, e.fluido, L.patm, chave(L.alvoBaixa)]);
  const alta = useMemo(() => <Escala un={e.unidade} lado="alta" id={e.fluido} faixa={L.alvoAlta} patm={L.patm} />, [e.unidade, e.fluido, L.patm, chave(L.alvoAlta)]);
  return (
    <>
      <div class="a-disco" {...segura}>
        <svg viewBox="0 0 400 400" role="img" aria-label={`Baixa ${fmtP(l.pBaixa, e.unidade)}, alta ${fmtP(l.pAlta, e.unidade)} ${rotUn(e.unidade)}`}>
          <defs><radialGradient id="a-fc" cx="42%" cy="34%" r="75%"><stop offset="0" class="fc0" /><stop offset=".72" class="fc1" /><stop offset="1" class="fc2" /></radialGradient></defs>
          <circle cx={C} cy={C} r="187" fill="url(#a-fc)" /><circle cx={C} cy={C} r="187" class="d-borda" />
          {baixa}{alta}
          <text x={C} y="38" class="d-un">{rotUn(e.unidade)}</text><text x={C} y="96" class="d-un2">°C</text>
          <text x={C} y="346" class="d-fl">{fluido(e.fluido).rotulo}</text>
          <text x={C} y="364" class="d-un2">{e.hold ? 'parada' : L.origem === 'aoVivo' ? 'ao vivo' : L.origem === 'semSinal' ? 'sem sinal' : L.origem === 'digitado' ? 'digitado' : 'sem leitura'}</text>
          <Ponteiro lado="baixa" p={l.pBaixa} id={e.fluido} patm={L.patm} /><Ponteiro lado="alta" p={l.pAlta} id={e.fluido} patm={L.patm} />
          <circle cx={C} cy={C + 3} r="91" class="d-somb" /><circle cx={C} cy={C} r="89" class="d-centro" /><path d={`M${C} ${C - 58}v112`} class="d-div" />
        </svg>
        <div class="a-centro">
          {([['pBaixa', 'tEvap', 'evapora', 'baixa'], ['pAlta', 'tBolha', 'condensa', 'alta']] as const).map(([p, t, r, lado]) => (
            <button class={`a-p a-${lado}`} onClick={() => abrir({ t: 'valor', id: p })}>
              <span>{g[p].curto}</span><strong>{fmtP(lado === 'baixa' ? l.pBaixa : l.pAlta, e.unidade)}</strong><small>{rotUn(e.unidade)}</small><em>{fmt(g[t].valor)} °C</em><small>{r}</small>
            </button>
          ))}
        </div>
      </div>
      {(L.alvoBaixa || L.alvoAlta) && <p class="a-leg"><b /> Faixa verde: pressão com DTD e CTOA dentro do perfil, para o ar medido.</p>}
      <div class="a-jans">{tresDe(L).map((k) => <Janelinha key={k} g={g[k]} abrir={abrir} />)}</div>
    </>
  );
}

/** Chave giratória: gira com encaixe, ou toca-se direto na posição. */
export function Chave({ pos, setPos }: { pos: number; setPos: (n: number) => void }) {
  const [giro, setGiro] = useState<number | null>(null);
  const ini = useRef({ x: 0, on: false, arrastou: false });
  const vai = (i: number) => { const n = Math.max(0, Math.min(POS.length - 1, i)); if (n !== pos) navigator.vibrate?.(9); setPos(n); };
  const fim = () => { if (!ini.current.on) return; ini.current.on = false; if (giro != null) vai(pos - Math.round(giro / PASSO)); setGiro(null); };
  return (
      <nav class="a-chave" aria-label="Chave de funções"
        onPointerDown={(ev) => { ini.current = { x: ev.clientX, on: true, arrastou: false }; }}
        onPointerMove={(ev) => { const i = ini.current; if (!i.on) return; const dx = ev.clientX - i.x; if (!i.arrastou && Math.abs(dx) < 8) return; if (!i.arrastou) { i.arrastou = true; ev.currentTarget.setPointerCapture(ev.pointerId); } setGiro((dx / 285) * 57.3); }}
        onPointerUp={fim} onPointerCancel={fim}>
        <div class={`a-roda${giro != null ? ' a-solta' : ''}`} style={{ transform: `rotate(${-(pos * PASSO) + (giro ?? 0)}deg)` }}>
          <span class="a-serrilha" />
          {POS.map((x, i) => (
            <button style={{ transform: `rotate(${i * PASSO}deg)` }} aria-current={i === pos ? 'page' : undefined} onClick={() => { if (!ini.current.arrastou) vai(i); }}>
              <Ic n={x.ic} t={26} /><span>{x.nome}</span>
            </button>
          ))}
        </div>
        <span class="a-indice" />
      </nav>
  );
}

function Bancada({ digital = false }: { digital?: boolean }) {
  const e = useEstado(), { L } = e, ler = useLer();
  const [j, abrir] = useJanela();
  const pos = e.posA, setPos = (n: number) => muda({ posA: n });
  return (
    <div class={`p pa${digital ? ' pdig' : ''}${L.semSinal ? ' sem-sinal' : ''}`} data-luz={e.luz}>
      <header class="a-topo">
        <button class="a-fluido" onClick={() => abrir({ t: 'fluido' })}><strong>{fluido(e.fluido).rotulo}</strong><span>{e.local}</span></button>
        <button class="a-bt" onClick={() => abrir({ t: 'busca' })}><Ic n="lupa" />Funções</button>
      </header>
      <div class="a-placa"><Aviso lida={L} /></div>
      <main class="a-corpo">
        {pos === 3 ? (digital ? <PainelDigital L={L} abrir={abrir} /> : <Medir L={L} abrir={abrir} />) : (
          <div class="a-lista"><h2>{POS[pos].nome}</h2>
            {noLugar('a', POS[pos].nome).map((f) => <button key={f.nome} onClick={() => abrir({ t: 'funcao', f })}><i />{f.nome}<Ic n="direita" t={20} /></button>)}
          </div>
        )}
      </main>
      {pos === 3 && <div class="a-acoes">
        <button aria-pressed={ler.parada} onClick={ler.f}><Ic n={ler.ic} />{ler.nome}</button>
        <button class="a-forte" onClick={e.acoes.resultado}><Ic n="laudo" />Ver resultado</button>
      </div>}
      <Chave pos={pos} setPos={setPos} />
      <Janelas p="a" j={j} abrir={abrir} />
    </div>
  );
}

/** A chave giratória também manda nas outras telas: girar leva à posição escolhida. */
const PeDaChave = ({ onde, ir }: PropsNavegacao) => <Chave pos={Math.max(0, POS.findIndex((x) => x.nome === (onde ?? 'Pressões')))} setPos={(n) => { muda({ posA: n }); ir(); }} />;

export const navegacao = { a1: { Pe: PeDaChave }, a2: { Pe: PeDaChave } };
export const estilo = css + css2;
export const modulo = { a1: () => <Bancada />, a2: () => <Bancada digital /> };
