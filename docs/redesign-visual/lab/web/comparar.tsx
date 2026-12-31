/** Painel comparativo. Uma linha por versão, sempre com nome: nada depende só de cor. Trechos aquecidos ou inválidos ficam de fora e são contados. */
import { useState } from 'preact/hooks';
import { CENAS } from './cenas';
import type { Feito, Plano } from './ensaio';
import type { Etiqueta } from './metricas';
import { Escolha, Selo } from './pecas';
import { LEITURA, acaso, comparar, faixa, type Curva, type Faixa, type Resumo, type TipoTrecho } from './resultado';

export interface Ind { id: string; nome: string; un: string; et: Etiqueta; de: (r: Resumo) => number | null; casas: number; nota?: string; so?: TipoTrecho; /** Mostrado, mas fora de qualquer comparação entre versões. */ soInfo?: boolean }
/** Indicadores do painel. As três medidas de quadro têm linhas próprias. */
export const INDS: Ind[] = [
  { id: 'apPerd', nome: 'Apresentação: quadros perdidos', un: 'quadros', et: 'calculada', de: (r) => r.apresentado?.perdidos ?? null, casas: 0, nota: 'Buracos de até 100 ms no meio de um movimento. Só deixa de contar o tempo em que a página comprovadamente não movia nada.' },
  { id: 'apInc', nome: 'Apresentação: quadros incertos', un: 'quadros', et: 'estimada', de: (r) => r.apresentado?.incertos ?? null, casas: 0, nota: 'Podem ter faltado ao lado de um descanso longo. Somados aos perdidos, dão o pior caso.' },
  { id: 'apTrav', nome: 'Apresentação: buracos acima de 100 ms em movimento', un: 'buracos', et: 'calculada', de: (r) => r.apresentado?.travadas ?? null, casas: 0, nota: 'A conferir: pode ser travamento ou uma animação que já não mudava a imagem.' },
  { id: 'apR1', nome: 'Apresentação: perdidos pela contagem antiga', un: 'quadros', et: 'calculada', de: (r) => (r.apresentado ? r.apresentado.perdidosRegra1 ?? r.apresentado.perdidos : null), casas: 0, soInfo: true, nota: 'Regra usada até o Lab 0.3, em que o descanso de uma animação podia contar como perda. Fica aqui para comparar com os testes antigos.' },
  { id: 'apP95', nome: 'Apresentação: intervalo P95', un: 'ms', et: 'calculada', de: (r) => r.apresentado?.p95 ?? null, casas: 1 },
  { id: 'apP99', nome: 'Apresentação: intervalo P99', un: 'ms', et: 'calculada', de: (r) => r.apresentado?.p99 ?? null, casas: 1 },
  { id: 'apPior', nome: 'Apresentação: pior intervalo', un: 'ms', et: 'calculada', de: (r) => r.apresentado?.pior ?? null, casas: 1 },
  { id: 'jaTot', nome: 'Janela: tempo de quadro P95', un: 'ms', et: 'parcial', de: (r) => r.janelaTotal?.p95 ?? null, casas: 1, nota: 'O Android prepara quadros em paralelo: passar de 8,3 ms não é atraso.' },
  { id: 'jaPrazo', nome: 'Janela: fora do prazo, em movimento', un: 'quadros', et: 'calculada', de: (r) => (r.foraDoPrazo == null || r.foraNaRetomada == null ? null : r.foraDoPrazo - r.foraNaRetomada), casas: 0 },
  { id: 'jaRet', nome: 'Janela: fora do prazo, depois de pausa', un: 'quadros', et: 'calculada', de: (r) => r.foraNaRetomada ?? null, casas: 0, nota: 'Primeiro quadro depois da tela parada. Costuma atrasar e não interrompe nenhum movimento.' },
  { id: 'jsP95', nome: 'JavaScript: intervalo P95', un: 'ms', et: 'parcial', de: (r) => r.pagina?.p95 ?? null, casas: 1, nota: 'Cadência pedida pela página. Não prova apresentação.' },
  { id: 'jsPior', nome: 'JavaScript: pior intervalo', un: 'ms', et: 'parcial', de: (r) => r.pagina?.pior ?? null, casas: 1 },
  { id: 'eng', nome: 'Engasgos apontados pelo sistema', un: 'quadros', et: 'medida', de: (r) => (r.engasgos ? r.engasgos.doApp + r.engasgos.doCompositor + r.engasgos.outros : null), casas: 0 },
  { id: 'desenhos', nome: 'Quadros desenhados por segundo', un: 'por segundo', et: 'parcial', de: (r) => r.janela?.porSegundo ?? null, casas: 0, nota: 'Com a leitura parada, quanto menos, melhor: é trabalho que ninguém vê.' },
  { id: 'gpu', nome: 'GPU por quadro', un: 'ms', et: 'parcial', de: (r) => r.gpu?.p50 ?? null, casas: 1, soInfo: true, nota: 'Só informação: não compare versões por aqui. O celular muda a velocidade da GPU, e no S25 Ultra a mesma versão deu 3,3 e 7 ms.' },
  { id: 'cpu', nome: 'CPU do processo do Lab', un: '% de um núcleo', et: 'parcial', de: (r) => r.cpuPct, casas: 0, nota: 'Não inclui o JavaScript da página, que roda em outro processo. Medir também gasta: compare só no mesmo nível de medição.' },
  { id: 'mem', nome: 'Memória do Lab, depois do trecho', un: 'MB', et: 'parcial', de: (r) => r.pss, casas: 0 },
  { id: 'abre', nome: 'Abertura da tela', un: 'ms', et: 'medida', de: (r) => r.aberturaMs, casas: 0, so: 'abertura', nota: 'Do comando até dois quadros da página.' },
  { id: 'troca', nome: 'Troca de modo: tempo do meio', un: 'ms', et: 'medida', de: (r) => r.marcas?.p50 ?? null, casas: 0, so: 'troca', nota: 'Do toque até dois quadros da página.' },
  { id: 'trocaP', nome: 'Troca de modo: a mais lenta', un: 'ms', et: 'medida', de: (r) => r.marcas?.pior ?? null, casas: 0, so: 'troca' },
  { id: 'pot', nome: 'Potência do celular', un: 'W', et: 'calculada', de: (r) => r.potenciaW, casas: 2, nota: 'Celular inteiro. Em trechos curtos serve só como sinal; compare no teste de Consumo.' },
  { id: 'temp', nome: 'Temperatura da bateria no fim', un: '°C', et: 'medida', de: (r) => r.tempFim, casas: 1 },
  { id: 'sobe', nome: 'Bateria: quanto esquentou no trecho', un: '°C', et: 'calculada', de: (r) => (r.tempIni == null || r.tempFim == null ? null : r.tempFim - r.tempIni), casas: 1, nota: 'Trecho curto mal aparece: a bateria demora a esquentar. Use Consumo ou Duração.' },
  { id: 'folga', nome: 'Folga térmica no fim', un: 'do limite', et: 'medida', de: (r) => r.folgaFim, casas: 2, nota: '1,00 é o limite severo.' },
];
/** Enquanto a evidência não estiver confirmada, a medida leva o nome do que ela garante: a janela foi à tela. */
export const titulo = (nome: string, ev: string | null) => (ev === 'corresponde' ? nome : nome.replace(/^Apresentação/, 'Janela na tela'));
const NIVEL = { minimo: 'Só o Android', apresentacao: 'Com apresentação', completo: 'Completo' } as const;
export const nomeDe = (id: string) => (id in NIVEL ? NIVEL[id as keyof typeof NIVEL] : id === 'ev:referencia' ? 'Tela de referência' : CENAS.find((c) => c.id === id)?.nome ?? id);
export const curto = (id: string) => (id === 'minimo' ? 'Mín.' : id === 'apresentacao' ? 'Apres.' : id === 'completo' ? 'Tudo' : id.startsWith('ev:') ? 'Ref.' : id.startsWith('q-') ? id.slice(2).toUpperCase() : /^o-/.test(id) ? `${id.slice(2).replace(/-p$/, '').toUpperCase()} no app` : id.startsWith('t-') ? nomeDe(id).replace(/^Tema /, '') : id.length <= 2 ? id.toUpperCase() : nomeDe(id));
export const usavel = (f: Feito) => f.valido && !f.avisos.includes('aquecido');
export interface Perda { cena: string; nome: string; perdidos: number; incertos: number; pior: number; vezes: number }
/** Soma as repetições por gesto e põe na frente onde mais se perdeu quadro. */
export function ondePerde(fs: Feito[]): Perda[] {
  const m = new Map<string, Perda>(); for (const f of fs) for (const g of f.gestos ?? []) { if (g.perdidos == null) continue; const k = `${f.cena}|${g.nome}`, a = m.get(k) ?? { cena: f.cena, nome: g.nome, perdidos: 0, incertos: 0, pior: 0, vezes: 0 }; a.perdidos += g.perdidos; a.incertos += g.incertos; a.pior = Math.max(a.pior, g.pior ?? 0); a.vezes++; m.set(k, a); }
  return [...m.values()].sort((a, b) => b.perdidos - a.perdidos || b.incertos - a.incertos || b.pior - a.pior);
}
const n1 = (v: number, c: number) => v.toFixed(c).replace('.', ',').replace('-', '\u2212');
export const TIPOS: Partial<Record<TipoTrecho, string>> = { abertura: 'Abertura', parada: 'Leitura parada', leitura: 'Leitura mudando', interacao: 'Interação', troca: 'Troca de modo', referencia: 'Referência' };

/** Um valor por repetição: trechos da mesma repetição (os cinco minutos do Consumo) viram uma média só. */
export function porRepeticao(fs: Feito[], d: (r: Resumo) => number | null): Faixa | null {
  const m = new Map<number, number[]>(); for (const f of fs) { const v = d(f.resumo); if (v != null) m.set(f.rep, [...(m.get(f.rep) ?? []), v]); }
  return faixa([...m.values()].map((v) => v.reduce((a, b) => a + b, 0) / v.length));
}

/** Diferença de potência contra a referência, repetição por repetição. */
export function acimaDaReferencia(fs: Feito[], ref: Feito[]): Faixa | null {
  const med = (x: Feito[], k: number) => porRepeticao(x.filter((f) => f.rep === k), (r) => r.potenciaW)?.meio ?? null;
  return faixa([...new Set(fs.map((f) => f.rep))].map((k) => { const a = med(fs, k), b = med(ref, k); return a == null || b == null ? null : a - b; }));
}

function Pontos({ linhas, ind }: { linhas: { id: string; f: Faixa | null }[]; ind: Ind }) {
  const vs = linhas.flatMap((l) => l.f?.valores ?? []); if (!vs.length) return <p class="lab-nota">Sem leitura neste trecho.</p>;
  const max = Math.max(...vs), min = Math.min(...vs, max), folga = (max - min) * 0.12 || Math.abs(max) * 0.1 || 1, a = min >= 0 ? Math.max(0, min - folga) : min - folga, b = max + folga, X = (v: number) => ((v - a) / (b - a)) * 100;
  return <div class="cp-pts">{linhas.map(({ id, f }) => <div class="cp-l"><span>{curto(id)}</span><div class="cp-tr" role="img" aria-label={f ? `${nomeDe(id)}: ${f.valores.map((v) => n1(v, ind.casas)).join('; ')} ${ind.un}` : `${nomeDe(id)}: sem leitura`}>{f && <><i class="cp-fx" style={{ left: `${X(f.min)}%`, width: `${X(f.max) - X(f.min)}%` }} />{f.valores.map((v) => <i class="cp-pt" style={{ left: `${X(v)}%` }} />)}</>}</div><b>{f ? n1(f.meio, ind.casas) : 'sem leitura'}</b></div>)}<div class="cp-ax"><span>{n1(a, ind.casas)}</span><span>{ind.un}</span><span>{n1(b, ind.casas)}</span></div></div>;
}

interface Eixo { t0: number; t1: number; y0: number; y1: number }
const W = 320, H = 64;
/** Curva no tempo, uma por versão, com a mesma escala. Toque para ler o valor. */
function Tempo({ c, ex, un, casas, marcas, ref0 }: { c: Curva; ex: Eixo; un: string; casas: number; marcas?: Curva; ref0?: number }) {
  const [p, setP] = useState<[number, number] | null>(null), X = (t: number) => ((t - ex.t0) / (ex.t1 - ex.t0 || 1)) * W, Y = (v: number) => H - 3 - ((Math.min(ex.y1, v) - ex.y0) / (ex.y1 - ex.y0 || 1)) * (H - 8);
  const toca = (ev: PointerEvent) => { const r = (ev.currentTarget as Element).getBoundingClientRect(), t = ex.t0 + ((ev.clientX - r.left) / r.width) * (ex.t1 - ex.t0); if (c.length) setP(c.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a))); };
  const seg: string[] = []; c.forEach(([t, v], i) => seg.push(`${i && t - c[i - 1][0] < (ex.t1 - ex.t0) * 0.08 ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`));
  return <div class="cp-g"><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" onPointerDown={toca} onPointerMove={(e) => e.buttons && toca(e)} role="img" aria-label={c.length ? `De ${n1(Math.min(...c.map((x) => x[1])), casas)} a ${n1(Math.max(...c.map((x) => x[1])), casas)} ${un}` : 'sem leitura'}>
    <path class="cp-base" d={`M0 ${H - 3}H${W}`} />{ref0 != null && <path class="cp-ref" d={`M0 ${Y(ref0)}H${W}`} />}<path class="cp-ln" d={seg.join('')} />{marcas?.map(([t]) => <path class="cp-en" d={`M${X(t)} 0V9`} />)}{p && <path class="cp-mi" d={`M${X(p[0])} 0V${H}`} />}</svg>
    {p && <output>{n1(p[0], 1)} s: {n1(p[1], casas)} {un}</output>}{!c.length && <span class="cp-vz">sem leitura</span>}</div>;
}
/** Emenda os trechos de uma versão numa linha do tempo só, com uma pausa visível entre eles. */
function emenda(fs: Feito[], k: string): Curva { let o = 0; const r: Curva = []; for (const f of fs) { for (const [t, v] of f.curvas[k] ?? []) r.push([t + o, v]); o += f.durUs / 1e6 + 0.5; } return r; }
const dura = (fs: Feito[]) => fs.reduce((s, f) => s + f.durUs / 1e6 + 0.5, 0);

function NoTempo({ titulo, nota, k, un, casas, gr, teto, ref0, eng }: { titulo: string; nota?: string; k: string; un: string; casas: number; gr: [string, Feito[]][]; teto?: number; ref0?: number; eng?: boolean }) {
  const c = gr.map(([id, f]) => [id, emenda(f, k), eng ? emenda(f, 'engasgo') : undefined] as const), vs = c.flatMap((x) => x[1].map((p) => p[1])); if (!vs.length) return <section class="cp-s"><h3>{titulo}</h3><p class="lab-nota">Sem leitura neste trecho.</p></section>;
  const mx = Math.max(...vs), mn = Math.min(...vs), d = (mx - mn) * 0.1 || 0.5, zero = teto != null, ex: Eixo = { t0: 0, t1: Math.max(...gr.map((g) => dura(g[1]))), y0: zero ? 0 : mn - d, y1: zero ? Math.max(20, Math.min(teto, mx * 1.05)) : mx + d };
  return <section class="cp-s"><h3>{titulo}</h3>{nota && <p class="lab-nota">{nota}</p>}{c.map(([id, cv, m]) => <div class="cp-linha"><span>{curto(id)}</span><Tempo c={cv} marcas={m} ex={ex} un={un} casas={casas} ref0={ref0} /></div>)}<div class="cp-ax"><span>0 s</span><span>{n1(ex.y0, casas)} a {n1(ex.y1, casas)} {un}{zero && mx > ex.y1 ? `; pior ${n1(mx, casas)}` : ''}</span><span>{Math.round(ex.t1)} s</span></div></section>;
}

/** Na ordem em que foi feito: mostra se a posição no teste, e não a tela, explica o calor ou o consumo. */
function Calor({ fs }: { fs: Feito[] }) {
  const o = [...fs].sort((a, b) => a.quando.localeCompare(b.quando)), L = (nome: string, un: string, casas: number, de: (r: Resumo) => number | null) => {
    const v = o.map((f, i) => [i, de(f.resumo)] as const).filter((x): x is readonly [number, number] => x[1] != null); if (v.length < 2) return <section class="cp-s"><h3>{nome}</h3><p class="lab-nota">Sem leitura suficiente.</p></section>;
    const ys = v.map((x) => x[1]), mn = Math.min(...ys), mx = Math.max(...ys), X = (i: number) => 4 + (i / Math.max(1, o.length - 1)) * (W - 8), Y = (y: number) => 88 - ((y - mn) / (mx - mn || 1)) * 80, alto = v.reduce((a, b) => (b[1] > a[1] ? b : a));
    return <section class="cp-s"><h3>{nome}</h3><svg class="cp-cal" viewBox={`0 0 ${W} 96`} role="img" aria-label={`${nome}: de ${n1(mn, casas)} a ${n1(mx, casas)} ${un}`}><path class="cp-base" d={`M0 92H${W}`} /><path class="cp-ln" d={v.map(([i, y], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join('')} /></svg>
      <p class="lab-nota">Do primeiro ao último trecho: {n1(ys[0], casas)} a {n1(ys[ys.length - 1], casas)} {un}. Menor {n1(mn, casas)}; maior {n1(mx, casas)}, em {nomeDe(o[alto[0]].cena)}.</p></section>; };
  return <>{L('Temperatura da bateria', '°C', 1, (r) => r.tempFim)}{L('Folga térmica', 'do limite', 2, (r) => r.folgaFim)}{L('Potência do celular', 'W', 2, (r) => r.potenciaW)}<p class="lab-nota">Entram todos os trechos válidos, na ordem em que foram feitos. Potência de trecho curto é só um sinal.</p></>;
}
export function Comparar({ feitos, plano, evidencia }: { feitos: Feito[]; plano: Plano; evidencia: string | null }) {
  const tem = <T,>(v: T[]) => [...new Set(v)], todas = tem(feitos.map((f) => f.cena)).filter((c) => !/^ev:(codigo|carga)/.test(c)).sort((a, b) => CENAS.findIndex((x) => x.id === a) - CENAS.findIndex((x) => x.id === b)), tipos = tem(feitos.map((f) => f.tipo)).filter((t) => t !== 'evidencia' && t !== 'referencia'), luzes = tem(feitos.map((f) => f.luz)), niveis = tem(feitos.map((f) => f.nivel));
  const [quais, setQ] = useState<string[]>(() => todas.slice(0, plano.tipo === 'interferencia' ? 1 : 4)), [tipo, setT] = useState<TipoTrecho>(() => (tipos.includes('interacao') ? 'interacao' : tipos[0])), [luz, setL] = useState(luzes[0]), [nivel, setN] = useState(niveis[niveis.length - 1]), [vista, setV] = useState<'ind' | 'gestos' | 'tempo' | 'calor' | 'tab'>('ind');
  if (!todas.length || !tipos.length) return <p>Este teste ainda não tem trechos para comparar.</p>;
  // No teste de Interferência a pergunta é outra: a mesma versão, com níveis de medição diferentes.
  const porNivel = plano.tipo === 'interferencia', linhas = porNivel ? (['minimo', 'apresentacao', 'completo'] as const).filter((n) => niveis.includes(n)) as string[] : quais, base = porNivel ? quais[0] : null;
  const do_ = (id: string) => feitos.filter((f) => f.cena === (base ?? id) && f.luz === luz && f.nivel === (base ? id : nivel) && (f.tipo === tipo || (f.tipo === 'referencia' && tipo === 'leitura'))), gr = linhas.map((id): [string, Feito[]] => [id, do_(id).filter(usavel)]), fora = linhas.flatMap((id) => do_(id)).filter((f) => !usavel(f));
  const inds = INDS.filter((i) => !i.so || i.so === tipo).sort((a, b) => Number(!!a.soInfo) - Number(!!b.soInfo)), reps = Math.max(0, ...gr.map((g) => new Set(g[1].map((f) => f.rep)).size)), alterna = (id: string) => setQ(porNivel ? [id] : quais.includes(id) ? quais.filter((x) => x !== id) : quais.length < 4 ? [...quais, id] : quais);
  const minutos = gr.some((g) => g[1].length > new Set(g[1].map((f) => f.rep)).size), ref = plano.tipo === 'consumo' ? gr.find((g) => g[0] === 'ev:referencia')?.[1] ?? feitos.filter((f) => f.cena === 'ev:referencia' && f.luz === luz && usavel(f)) : [];
  const hz = gr[0]?.[1][0]?.resumo.hz ?? null;
  return <div class="cp">
    <div class="lab-esc" role="group" aria-label="Versões"><span>{porNivel ? 'Versão' : `Versões, até 4 (${quais.length})`}</span><div>{todas.map((id) => <button aria-pressed={quais.includes(id)} disabled={!porNivel && !quais.includes(id) && quais.length >= 4} aria-label={nomeDe(id)} onClick={() => alterna(id)}>{curto(id)}</button>)}</div></div>
    {tipos.length > 1 && <Escolha nome="Trecho" ops={tipos.map((t): [TipoTrecho, string] => [t, TIPOS[t] ?? t])} v={tipo} muda={setT} />}{luzes.length > 1 && <Escolha nome="Tema" ops={luzes.map((l): [string, string] => [l, l === 'claro' ? 'Claro' : 'Escuro'])} v={luz} muda={setL} />}{niveis.length > 1 && !porNivel && <Escolha nome="Nível de medição" ops={niveis.map((n): [typeof n, string] => [n, NIVEL[n]])} v={nivel} muda={setN} />}
    {feitos.some((f) => f.resumo.apresentado && f.resumo.apresentado.perdidosRegra1 === undefined && f.nivel === 'completo') && <p class="ts-aviso">Este teste usou a contagem antiga de quadros perdidos: o descanso de uma animação pode aparecer como perda, principalmente na A2. Os números foram mantidos como estavam.</p>}
    <Escolha nome="Mostrar" ops={[['ind', 'Indicadores'], ['gestos', 'Onde trava'], ['tempo', 'No tempo'], ['calor', 'Calor e consumo'], ['tab', 'Tabela']]} v={vista} muda={setV} />
    <p class="lab-nota">{reps < 3 ? `${reps === 1 ? 'Uma repetição' : `${reps} repetições`}: mostra os valores, mas não permite comparar versões.` : `${reps} repetições: avaliação preliminar da variação. Não aponta versão superior. Com ${reps} repetições, cerca de 1 em cada ${Math.round(1 / acaso(reps, reps))} comparações mostra faixas separadas só por acaso.`}{minutos ? ' Cada ponto é a média dos trechos de uma repetição.' : ''}{fora.length > 0 ? ` ${fora.length} ${fora.length === 1 ? 'trecho ficou' : 'trechos ficaram'} de fora (aquecido, interrompido ou com gesto que falhou).` : ''}{plano.tipo !== 'evidencia' && evidencia !== 'corresponde' ? ' Sem a evidência confirmada, "Janela na tela" diz que a janela foi mostrada, não que o conteúdo da página mudou.' : ''}</p>
    {vista === 'ind' && plano.tipo === 'consumo' && (() => { const l = linhas.filter((x) => x !== 'ev:referencia').map((id) => ({ id, f: acimaDaReferencia(gr.find((g) => g[0] === id)?.[1] ?? [], ref) })); return <section class="cp-s"><div class="lab-cab"><h3>Consumo acima da tela de referência</h3><Selo e={l.some((x) => x.f) ? 'estimada' : 'indisponivel'} /></div><Pontos linhas={l} ind={{ id: 'dif', nome: '', un: 'W', et: 'estimada', de: () => null, casas: 2 }} /><p class="lab-nota">Potência do celular com a versão menos a da tela de referência, na mesma repetição. São duas repetições: serve para ver a ordem de grandeza.</p></section>; })()}
    {vista === 'ind' && inds.map((i) => { const l = linhas.map((id, k) => ({ id, f: porRepeticao(gr[k][1], i.de) })), par = !i.soInfo && l.length > 1 && reps >= 3 ? l.flatMap((a, x) => l.slice(x + 1).map((b) => ({ a: a.id, b: b.id, r: comparar(a.f, b.f), d: a.f && b.f ? Math.abs(a.f.meio - b.f.meio) : 0 }))) : [], ob = par.filter((p) => p.r === 'observada'); return <section class="cp-s"><div class="lab-cab"><h3>{titulo(i.nome, evidencia)}</h3><Selo e={l.some((x) => x.f) ? i.et : 'indisponivel'} /></div><Pontos linhas={l} ind={i} />{par.length > 0 && l.some((x) => x.f) && <p class="cp-r">{ob.length ? `${LEITURA.observada}: ${ob.map((p) => `${curto(p.a)} e ${curto(p.b)}, ${n1(p.d, i.casas)} ${i.un}`).join('; ')}.` : par.every((p) => p.r === 'insuficiente') ? `${LEITURA.insuficiente}.` : `${LEITURA.sem}.`}</p>}{i.nota && <p class="lab-nota">{i.nota}</p>}</section>; })}
    {vista === 'tempo' && <><NoTempo titulo={titulo('Apresentação: intervalo entre quadros', evidencia)} nota="Quando a janela chegou à tela. Riscos no alto: engasgos apontados pelo sistema. Pausas longas são tela parada." k="apresentado" un="ms" casas={1} gr={gr} teto={60} ref0={hz ? 1000 / hz : undefined} eng /><NoTempo titulo="Janela: intervalo entre quadros desenhados" nota="Quando o Android desenhou a janela." k="janela" un="ms" casas={1} gr={gr} teto={60} ref0={hz ? 1000 / hz : undefined} /><NoTempo titulo="JavaScript: intervalo entre pedidos" nota="Quando a página pediu quadro. Não prova que ele apareceu." k="pagina" un="ms" casas={1} gr={gr} teto={60} ref0={hz ? 1000 / hz : undefined} />
      <NoTempo titulo="Folga térmica" nota="1,00 é o limite severo." k="folga" un="do limite" casas={2} gr={gr} /><NoTempo titulo="Temperatura da bateria" k="temp" un="°C" casas={1} gr={gr} /><NoTempo titulo="Memória residente do Lab" nota="Não inclui o processo da página." k="rss" un="MB" casas={0} gr={gr} /><NoTempo titulo="Potência do celular" nota="Corrente vezes tensão, do celular inteiro." k="potencia" un="W" casas={2} gr={gr} /></>}
    {vista === 'calor' && <Calor fs={feitos.filter((f) => f.valido && f.tipo !== 'evidencia')} />}
    {vista === 'gestos' && (() => { const l = ondePerde(feitos.filter((f) => usavel(f) && f.luz === luz && quais.includes(f.cena))); return l.length ? <section class="cp-s"><h3>Quadros perdidos em cada gesto</h3><p class="lab-nota">Soma das repetições, só das versões escolhidas acima. Primeiro o que mais perdeu. Incertos ficam ao lado de um descanso longo.</p><div class="cp-tab cp-tab4"><table><thead><tr><th>Gesto</th><th>Perdidos</th><th>Incertos</th><th>Pior, ms</th></tr></thead><tbody>{l.slice(0, 24).map((x) => <tr><th>{curto(x.cena)}: {x.nome}</th><td>{x.perdidos}</td><td>{x.incertos}</td><td>{n1(x.pior, 1)}</td></tr>)}</tbody></table></div></section> : <p class="lab-nota">Este teste não separou os gestos. Isso existe a partir do Lab 0.5, nos trechos de interação.</p>; })()}
    {vista === 'tab' && <div class="cp-tab"><table><caption>{TIPOS[tipo]}, tema {luz}. Valor do meio e, entre parênteses, a faixa entre repetições.</caption><thead><tr><th>Indicador</th>{linhas.map((id) => <th>{curto(id)}</th>)}</tr></thead><tbody>{inds.map((i) => <tr><th>{titulo(i.nome, evidencia)}, {i.un}{i.soInfo ? ' (não compare)' : ''}</th>{gr.map((g) => { const f = porRepeticao(g[1], i.de); return <td>{f ? <>{n1(f.meio, i.casas)}{f.valores.length > 1 && <small>({n1(f.min, i.casas)} a {n1(f.max, i.casas)})</small>}</> : 'sem leitura'}</td>; })}</tr>)}</tbody></table></div>}
  </div>;
}
