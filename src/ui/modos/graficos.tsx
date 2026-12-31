/** Gráficos pequenos do modo Engenharia. Só desenho; os números vêm prontos da sessão. */
import { useMemo } from 'preact/hooks';
import { fmt, pressaoSaturacao, type Estado, type Grandeza, type Lida, type Ponto } from './base';

/** psi manométrico → kPa absoluto, com a atmosfera local. */
const absDe = (p: number, patm: number) => p * 6.894757 + patm;

/** Quanto a grandeza está longe da faixa, em larguras da própria faixa. Zero é dentro. */
export const afastamento = (g: Grandeza) => { const f = g.faixa, v = g.valor; if (!f || v == null) return null; const w = f[1] - f[0] || 1; return v > f[1] ? (v - f[1]) / w : v < f[0] ? (v - f[0]) / w : 0; };
export const CINCO = ['saEvap', 'saTotal', 'sr', 'dtd', 'ctoa'] as const;

/** Linha do último minuto ao vivo, com a faixa do perfil ao fundo e eixo próprio. */
export function Tendencia({ h, k, g, w = 340, a = 92, eixo = true }: { h: Ponto[]; k: 'saEvap' | 'saTotal' | 'sr'; g: Grandeza; w?: number; a?: number; eixo?: boolean }) {
  const ys = h.map((p) => p[k]).filter((v): v is number => v != null), f = g.faixa;
  if (ys.length < 2 || !f) return <p class="g-vazio">A curva aparece com a leitura ao vivo.</p>;
  const lo = Math.min(f[0], ...ys), hi = Math.max(f[1], ...ys), m = (hi - lo) * 0.12 || 1, l0 = lo - m, l1 = hi + m, x0 = eixo ? 30 : 2;
  const X = (i: number) => x0 + (i / (ys.length - 1)) * (w - x0 - 8), Y = (v: number) => a - 4 - ((v - l0) / (l1 - l0)) * (a - 8);
  return <svg class="g-tend" viewBox={`0 0 ${w} ${a}`} aria-hidden="true"><rect class="g-faixa" x={x0} y={Y(f[1])} width={w - x0 - 8} height={Y(f[0]) - Y(f[1])} /><path class="g-lim" d={`M${x0} ${Y(f[1])}H${w - 8}M${x0} ${Y(f[0])}H${w - 8}`} />
    {eixo && <>{[f[0], f[1]].map((v, i) => { const junto = Math.max(0, 12 - (Y(f[0]) - Y(f[1]))) / 2; return <text x={x0 - 5} y={Y(v) + 4.5 + (i ? -junto : junto)} text-anchor="end">{fmt(v, v % 1 ? 1 : 0)}</text>; })}</>}
    <path class="g-area" d={`M${x0} ${a - 4}L${ys.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}L${X(ys.length - 1)} ${a - 4}z`} /><path class="g-linha" d={`M${ys.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}`} /><circle class="g-ponto" cx={X(ys.length - 1)} cy={Y(ys[ys.length - 1])} r="4.5" /></svg>;
}

/** Plano pressão × temperatura reduzido, com os pontos da leitura. */
export function MiniPT({ L, e, w = 170, a = 130 }: { L: Lida; e: Estado; w?: number; a?: number }) {
  const { l, c } = L, t0 = -36, t1 = 60, p0 = absDe(-4, L.patm), p1 = absDe(Math.max(400, Math.ceil(((l.pAlta ?? 0) * 1.5) / 50) * 50), L.patm), X = (t: number) => 6 + ((t - t0) / (t1 - t0)) * (w - 12), Y = (p: number) => a - 18 - ((Math.log(p) - Math.log(p0)) / (Math.log(p1) - Math.log(p0))) * (a - 26);
  const cv = useMemo(() => { const r: string[] = []; for (let t = t0; t <= t1; t += 2) { const p = pressaoSaturacao(e.fluido, t, 'orvalho'); if (p != null && p > p0 * 0.9 && p < p1 * 1.1) r.push(`${X(t).toFixed(1)} ${Y(p).toFixed(1)}`); } return r.join('L'); }, [e.fluido, w, a, p1]);
  if (c.tEvap === null || c.tCondBolha === null || l.pBaixa === null || l.pAlta === null) return <p class="g-vazio">Aparece com as duas pressões.</p>;
  const pb = absDe(l.pBaixa, L.patm), pa = absDe(l.pAlta, L.patm);
  return <svg class="g-pt" viewBox={`0 0 ${w} ${a}`} aria-hidden="true">{[-20, 0, 20, 40].map((t) => <><path class="g-gr" d={`M${X(t)} 6V${a - 18}`} /><text x={X(t)} y={a - 4} text-anchor="middle">{fmt(t, 0)}</text></>)}
    <path class="g-vap" d={`M${cv}L${w - 6} ${a - 18}L6 ${a - 18}z`} /><path class="g-cv" d={`M${cv}`} />{l.tSuccao !== null && <path class="g-bx" d={`M${X(c.tEvap)} ${Y(pb)}H${X(l.tSuccao)}`} />}<circle class="g-b0" cx={X(c.tEvap)} cy={Y(pb)} r="4" />{l.tSaidaEvap !== null && <circle class="g-b" cx={X(l.tSaidaEvap)} cy={Y(pb)} r="4.5" />}{l.tSuccao !== null && <circle class="g-b" cx={X(l.tSuccao)} cy={Y(pb)} r="4.5" />}{l.tLiquido !== null && <circle class="g-a" cx={X(l.tLiquido)} cy={Y(pa)} r="5" />}</svg>;
}

/** Todas as temperaturas no mesmo eixo: cheio é medido, vazado é calculado. Os rótulos se afastam sozinhos. */
export function Escada({ L, w = 372, a = 118 }: { L: Lida; w?: number; a?: number }) {
  const its = ['tEvap', 'tSaidaEvap', 'tCamara', 'tSuccao', 'tExterno', 'tLiquido', 'tBolha', 'tDescarga'].map((k) => L.g[k]).filter((g) => g.valor != null).sort((x, y) => x.valor! - y.valor!);
  if (!its.length) return <p class="g-vazio">Aparece quando houver temperatura.</p>;
  const t0 = Math.min(-30, Math.floor(its[0].valor! / 10) * 10), t1 = Math.max(110, Math.ceil(its[its.length - 1].valor! / 10) * 10), X = (t: number) => 10 + ((t - t0) / (t1 - t0)) * (w - 20), y = a / 2;
  const cima: [number, number][] = [], baixo: [number, number][] = [];
  return <svg class="g-esc" viewBox={`0 0 ${w} ${a}`} aria-hidden="true"><path class="g-eixo" d={`M10 ${y}H${w - 10}`} />{[-20, 0, 20, 40, 60, 80, 100].map((t) => <path class="g-tk" d={`M${X(t)} ${y - 4}v8`} />)}
    {its.map((g, i) => { const x = X(g.valor!), up = i % 2 === 0, pilha = up ? cima : baixo, larg = Math.max(44, g.curto.length * 6.7 + 6); let tx = Math.max(larg / 2, Math.min(w - larg / 2, x)); const ult = pilha[pilha.length - 1]; if (ult != null && tx - ult[0] < (larg + ult[1]) / 2) tx = ult[0] + (larg + ult[1]) / 2; pilha.push([tx, larg]); const yy = up ? y - 34 : y + 28;
      return <g class={`g-${g.lado}`}><path class="g-lg" d={`M${x} ${y}L${tx} ${up ? y - 17 : y + 14}`} /><circle class={g.tipo === 'medido' ? 'g-m' : 'g-c'} cx={x} cy={y} r="5" /><text x={tx} y={yy} text-anchor="middle">{g.curto}</text><text class="g-v" x={tx} y={yy + 14.5} text-anchor="middle">{fmt(g.valor)}</text></g>; })}</svg>;
}
