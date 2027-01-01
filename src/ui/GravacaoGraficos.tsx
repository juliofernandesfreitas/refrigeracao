/**
 * Gráficos e tabela do datalog de uma gravação: pressões de alta e de baixa, temperaturas (pinças do manifold e câmara
 * anotada à mão), vácuo e a tabela segundo a segundo. Os três gráficos usam o mesmo eixo de tempo (do segundo 0 ao fim).
 */
import { useMemo, useState } from 'preact/hooks';
import {
  casasDaUnidade, colunasDatalog, datalogDaGravacao, duracaoS, fmtRelogio, psiPara, type Gravacao,
} from '../core/gravacao';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import { fmt } from './campos';

const L = 340, A = 176, MX = 46, MY = 12, MB = 24, MD = 6;
const larg = L - MX - MD, alt = A - MY - MB;

/** Passos bonitos para o eixo: 1, 2, 5 × potência de 10. */
export function passoBonito(bruto: number): number {
  if (!(bruto > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

export function marcasY(lo: number, hi: number, n = 4): number[] {
  const passo = passoBonito((hi - lo) / n);
  const out: number[] = [];
  for (let v = Math.ceil(lo / passo) * passo; v <= hi + passo * 1e-9; v += passo) out.push(Math.round(v / passo) * passo);
  return out;
}

const PASSOS_TEMPO = [10, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200];
export function marcasTempo(fim: number, max = 6): number[] {
  const passo = PASSOS_TEMPO.find((p) => fim / p <= max) ?? 14400;
  const out: number[] = [];
  for (let t = 0; t <= fim; t += passo) out.push(t);
  return out;
}

/** Caminho SVG de uma série, com um corte onde faltou leitura (a conexão caiu). */
function caminho(ts: readonly number[], vs: readonly (number | null)[], x: (t: number) => number, y: (v: number) => number, salto: number): string {
  let d = '', solto = true;
  for (let i = 0; i < vs.length; i++) {
    const v = vs[i];
    if (v === null || !Number.isFinite(v) || (i > 0 && ts[i] - ts[i - 1] > salto)) solto = true;
    if (v === null || !Number.isFinite(v)) continue;
    d += `${solto ? 'M' : 'L'}${x(ts[i]).toFixed(1)},${y(v).toFixed(1)}`;
    solto = false;
  }
  return d;
}

interface Serie {
  nome: string;
  classe: string;
  ts: readonly number[];
  valores: readonly (number | null)[];
  /** Só os pontos (anotações à mão). */
  pontos?: boolean;
}

interface QuadroProps {
  titulo: string;
  series: Serie[];
  /** Fim do eixo de tempo (s). */
  fim: number;
  passo: number;
  unidade: string;
  casas: number;
  /** Escala logarítmica (vácuo). */
  log?: boolean;
  legenda?: string;
}

/** Um gráfico de linhas com grade, eixo de tempo e legenda. */
function Quadro({ titulo, series, fim, passo, unidade, casas, log, legenda }: QuadroProps) {
  const todos = series.flatMap((s) => s.valores).filter((v): v is number => v !== null && Number.isFinite(v));
  if (todos.length === 0) return null;
  const t1 = Math.max(fim, 1);
  const x = (t: number) => MX + (t / t1) * larg;
  let lo: number, hi: number, y: (v: number) => number, marcas: number[];
  if (log) {
    const l0 = Math.log10(Math.max(10, Math.min(...todos) * 0.8)), h0 = Math.log10(Math.min(20000, Math.max(...todos) * 1.25));
    const h = Math.max(h0, l0 + 0.3);
    lo = 10 ** l0; hi = 10 ** h;
    y = (v) => MY + (1 - (Math.log10(Math.max(v, 10)) - l0) / (h - l0)) * alt;
    marcas = [];
    for (let e = Math.ceil(l0); e <= h; e++) marcas.push(10 ** e);
    for (let e = Math.floor(l0); e <= h; e++) for (const m of [2, 5]) { const v = m * 10 ** e; if (v >= lo && v <= hi) marcas.push(v); }
    marcas.sort((a, b) => a - b);
    if (marcas.length < 2) marcas = [Math.round(lo), Math.round(hi)];
  } else {
    const l0 = Math.min(...todos), h0 = Math.max(...todos);
    const folga = Math.max((h0 - l0) * 0.08, 0.5);
    lo = l0 - folga; hi = h0 + folga;
    y = (v) => MY + (1 - (v - lo) / (hi - lo)) * alt;
    marcas = marcasY(lo, hi);
  }
  const fmtY = (v: number) => (log ? Math.round(v).toLocaleString('pt-BR') : fmt(v, casas));
  const tempos = marcasTempo(t1);
  return (
    <figure class="grav-grafico">
      <figcaption class="grav-grafico-titulo">{titulo} <small>{unidade}</small></figcaption>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${titulo}, ${fmtRelogio(t1)} de gravação`}>
        {marcas.map((m) => (
          <g>
            <line x1={MX} x2={L - MD} y1={y(m)} y2={y(m)} class="grav-grade" />
            <text x={MX - 4} y={y(m) + 3.5} class="grav-texto" text-anchor="end">{fmtY(m)}</text>
          </g>
        ))}
        {tempos.map((t) => (
          <g>
            <line x1={x(t)} x2={x(t)} y1={MY} y2={MY + alt} class="grav-grade grav-grade-v" />
            <text x={x(t)} y={A - 7} class="grav-texto" text-anchor={t === 0 ? 'start' : t + 1 >= t1 ? 'end' : 'middle'}>{fmtRelogio(t)}</text>
          </g>
        ))}
        {series.map((s) => (s.pontos ? (
          <g class={`grav-linha-pontos ${s.classe}`}>
            <path d={caminho(s.ts, s.valores, x, y, Infinity)} class="grav-linha grav-linha-fina" />
            {s.ts.map((t, i) => (s.valores[i] === null ? null : <circle cx={x(t)} cy={y(s.valores[i]!)} r="3.4" />))}
          </g>
        ) : (
          <path d={caminho(s.ts, s.valores, x, y, passo * 4)} class={`grav-linha ${s.classe}`} />
        )))}
      </svg>
      <figcaption class="grav-legendas">
        {series.map((s) => <span class={`grav-legenda ${s.classe}`}>{s.nome}</span>)}
        {legenda && <span class="grav-legenda-nota">{legenda}</span>}
      </figcaption>
    </figure>
  );
}

/** Os três gráficos da gravação, no mesmo eixo de tempo. */
export function GraficosDaGravacao({ g, u }: { g: Gravacao; u: UnidadePressao }) {
  const rot = UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
  const fim = Math.max(duracaoS(g), g.camara.at(-1)?.[0] ?? 0, 1);
  const m = g.manifold, v = g.vacuometro;
  const tm = useMemo(() => m.map((p) => p[0]), [m]);
  const series = useMemo(() => ({
    alta: m.map((p) => psiPara(p[2], u)),
    baixa: m.map((p) => psiPara(p[1], u)),
    pinAlta: m.map((p) => p[4]),
    pinBaixa: m.map((p) => p[3]),
    vac: v.map((p) => p[1]),
    tv: v.map((p) => p[0]),
  }), [m, v, u]);
  const temCamara = g.camara.length > 0;
  const a = g.alicate ?? [];
  const temPinca = m.some((p) => p[3] !== null || p[4] !== null);
  return (
    <>
      {m.length >= 2 && (
        <Quadro titulo="Pressões de alta e de baixa" unidade={rot} casas={casasDaUnidade(u)} fim={fim} passo={g.passo}
          series={[{ nome: 'alta', classe: 'grav-linha-alta', ts: tm, valores: series.alta }, { nome: 'baixa', classe: 'grav-linha-baixa', ts: tm, valores: series.baixa }]} />
      )}
      {(temPinca || temCamara) && m.length + g.camara.length >= 2 && (
        <Quadro titulo="Temperaturas" unidade="°C" casas={1} fim={fim} passo={g.passo}
          series={[
            ...(temPinca ? [
              { nome: 'pinça de alta', classe: 'grav-linha-alta grav-tracejada', ts: tm, valores: series.pinAlta },
              { nome: 'pinça de baixa', classe: 'grav-linha-baixa grav-tracejada', ts: tm, valores: series.pinBaixa },
            ] : []),
            ...(temCamara ? [{ nome: 'câmara (anotada)', classe: 'grav-linha-camara', ts: g.camara.map((p) => p[0]), valores: g.camara.map((p) => p[1]), pontos: true }] : []),
          ]} />
      )}
      {a.length >= 2 && (
        <Quadro titulo="Corrente" unidade="A" casas={2} fim={fim} passo={g.passo}
          series={[{ nome: 'corrente', classe: 'grav-linha-camara', ts: a.map((p) => p[0]), valores: a.map((p) => p[1]) }]} />
      )}
      {v.length >= 2 && (
        <Quadro titulo="Vácuo" unidade="µ" casas={0} fim={fim} passo={g.passo} log legenda="escala logarítmica"
          series={[{ nome: 'vácuo', classe: 'grav-linha-vacuo', ts: series.tv, valores: series.vac }]} />
      )}
    </>
  );
}

const LINHAS_POR_PAGINA = 60;

/** Datalog completo: uma linha por segundo, do segundo 0 ao fim, de 60 em 60 linhas (um minuto por página). */
export function TabelaDatalog({ g, u }: { g: Gravacao; u: UnidadePressao }) {
  const linhas = useMemo(() => datalogDaGravacao(g), [g]);
  const cols = useMemo(() => colunasDatalog(u, g), [u, g]);
  const [pagina, setPagina] = useState(0);
  const paginas = Math.max(1, Math.ceil(linhas.length / LINHAS_POR_PAGINA));
  const p = Math.min(pagina, paginas - 1);
  const parte = linhas.slice(p * LINHAS_POR_PAGINA, (p + 1) * LINHAS_POR_PAGINA);
  if (linhas.length === 0) return null;
  const hora = (s: number) => new Date(g.inicio + s * 1000).toLocaleTimeString('pt-BR');
  return (
    <section class="grav-datalog" aria-label="Datalog">
      <h3 class="grav-datalog-titulo">Datalog completo <small>{linhas.length.toLocaleString('pt-BR')} linhas · {fmtRelogio(linhas[0].s)} a {fmtRelogio(linhas[linhas.length - 1].s)}</small></h3>
      <div class="grav-datalog-rolagem" tabIndex={0}>
        <table class="grav-datalog-tabela">
          <thead>
            <tr><th scope="col">Tempo</th><th scope="col">Hora</th>{cols.map((c) => <th scope="col">{c.titulo}</th>)}</tr>
          </thead>
          <tbody>
            {parte.map((l) => (
              <tr>
                <th scope="row">{fmtRelogio(l.s)}</th>
                <td>{hora(l.s)}</td>
                {cols.map((c) => {
                  const val = l[c.id] as number | null;
                  return <td class={c.id === 'camara' && val !== null ? 'grav-celula-camara' : undefined}>{val === null ? '' : fmt(c.conv ? c.conv(val) : val, c.casas)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {paginas > 1 && (
        <div class="grav-paginas">
          <button type="button" class="botao botao-secundario" disabled={p === 0} onClick={() => setPagina(0)} aria-label="Primeira página">«</button>
          <button type="button" class="botao botao-secundario" disabled={p === 0} onClick={() => setPagina(p - 1)}>‹ Antes</button>
          <span class="grav-paginas-texto">{fmtRelogio(parte[0].s)} – {fmtRelogio(parte[parte.length - 1].s)}<small>página {p + 1} de {paginas}</small></span>
          <button type="button" class="botao botao-secundario" disabled={p >= paginas - 1} onClick={() => setPagina(p + 1)}>Depois ›</button>
          <button type="button" class="botao botao-secundario" disabled={p >= paginas - 1} onClick={() => setPagina(paginas - 1)} aria-label="Última página">»</button>
        </div>
      )}
    </section>
  );
}
