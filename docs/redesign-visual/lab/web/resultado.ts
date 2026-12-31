/** Todas as contas do Lab. Só usa amostras de dentro do intervalo do trecho; o que falta sai como null, nunca zero. */
export interface Serie { id: string; un: string; conf: string; /** µs a partir do começo do trecho */ t: number[]; v: (number | null)[]; perdidas?: number }
export type TipoTrecho = 'abertura' | 'parada' | 'leitura' | 'interacao' | 'troca' | 'referencia' | 'evidencia';

export const posto = (o: ArrayLike<number>, p: number) => (o.length ? o[Math.max(0, Math.min(o.length - 1, Math.ceil(p * o.length) - 1))] : NaN);
const soma = (v: ArrayLike<number>) => { let s = 0; for (let i = 0; i < v.length; i++) s += v[i]; return s; };
/** Um percentil só é informado com amostras suficientes para ele existir. */
export const MIN = { p95: 20, p99: 100, corrente: 5 };

export interface Dist { n: number; media: number; p50: number; p95: number | null; p99: number | null; pior: number }
export function dist(v: number[]): Dist | null {
  if (!v.length) return null; const o = Float64Array.from(v).sort();
  return { n: o.length, media: soma(o) / o.length, p50: posto(o, 0.5), p95: o.length >= MIN.p95 ? posto(o, 0.95) : null, p99: o.length >= MIN.p99 ? posto(o, 0.99) : null, pior: o[o.length - 1] };
}
export function recorta(s: Serie | undefined, durUs: number): { t: number[]; v: (number | null)[] } {
  const t: number[] = [], v: (number | null)[] = []; if (!s) return { t, v };
  const i = s.t.map((x, k) => [x, s.v[k]] as const).filter(([x]) => x >= 0 && x <= durUs).sort((a, b) => a[0] - b[0]); for (const [x, y] of i) { t.push(x); v.push(y); }
  return { t, v };
}

/** Consultas que caem no mesmo quadro recebem do Android o mesmo instante: cada quadro conta uma vez só. Entrada em µs. */
export function distintos(t: number[]): number[] { const o: number[] = []; for (const x of [...t].sort((a, b) => a - b)) if (!o.length || x - o[o.length - 1] > 500) o.push(x); return o; }

/** Um intervalo maior que isto é pausa: a tela não tinha o que mostrar. */
export const PAUSA_MS = 100;
export interface Cadencia extends Dist { porSegundo: number; perdidos: number | null; pausas: number;
  /** Só com registro de movimento (regra 2): o que a regra 1 contaria, para comparar com testes antigos, e quantos buracos de até 100 ms são pausa provada. */
  perdidosRegra1?: number | null; pausasProvadas?: number;
  /** Quadros que podem ter faltado em buracos acima de 100 ms com pausa provada só em parte: a página pode ter ficado em movimento sem ter imagem nova. Somados aos perdidos, dão o limite de cima. */
  incertos?: number;
  /** Buracos acima de 100 ms com movimento o tempo todo. Não entram nos perdidos; pedem conferência. */
  travadas?: number }
/** Tempo (µs) sem nenhum movimento na página entre dois instantes. Fora do que foi registrado, vale movimento: só se desconta o que está provado. */
export function semMovimento(m: { t: number[]; v: (number | null)[] }, a: number, b: number): number {
  let s = 0; for (let i = 0; i < m.t.length; i++) { if (m.v[i] !== 0) continue; const fim = i + 1 < m.t.length ? m.t[i + 1] : Infinity; s += Math.max(0, Math.min(b, fim) - Math.max(a, m.t[i])); } return s;
}
/** Depois de uma pausa provada, o primeiro quadro leva até dois períodos para sair. Acima disso, conta como perda. */
const ARRANQUE = 2;
/**
 * Cadência de uma sequência de quadros. Quadro perdido: buraco de até 100 ms no meio de um movimento, isto é, depois de pelo menos
 * três quadros no ritmo da tela. Conteúdo que se atualiza mais devagar de propósito não conta como perda.
 */
/*
 * Regra 2, quando há registro de movimento: de cada buraco se desconta só o tempo em que a página comprovadamente não tinha nada para mover.
 * O resto continua contando. Sem o registro (testes até o Lab 0.3), vale a regra 1, igual à de antes.
 */
export function cadencia(t: number[], durUs: number, periodoMs: number | null, mov?: { t: number[]; v: (number | null)[]; atrasoUs: number }): Cadencia | null {
  if (t.length < 2) return null;
  const iv: number[] = [], par: number[] = [], T2 = (periodoMs ?? 0) * 2; for (let i = 1; i < t.length; i++) { const d = (t[i] - t[i - 1]) / 1000; if (d > 0.5) { iv.push(d); par.push(mov && periodoMs && d > periodoMs * 1.5 ? semMovimento(mov, t[i - 1] - mov.atrasoUs, t[i] - mov.atrasoUs) / 1000 : 0); } }
  const provada = (i: number) => T2 > 0 && par[i] >= T2, curtos = iv.filter((d, i) => d <= PAUSA_MS && !provada(i)), d = dist(curtos.length ? curtos : iv); if (!d) return null;
  let perdidos: number | null = null;
  if (periodoMs) { perdidos = 0; let ritmo = 0; for (const x of iv) { if (x <= periodoMs * 1.5) { ritmo++; continue; } if (ritmo >= 3 && x <= PAUSA_MS) perdidos += Math.round(x / periodoMs) - 1; ritmo = 0; } }
  if (mov && periodoMs) {
    let p = 0, r = 0, pr = 0, tr = 0, inc = 0; iv.forEach((x, i) => { if (x <= periodoMs * 1.5) { r++; return; }
if (r >= 3) {
        // O excesso além da pausa provada conta como perda; emendado num descanso longo, fica como incerto. Acima de 100 ms de excesso, é buraco a conferir.
        const pv = provada(i), sobra = x - par[i]; if (pv && x <= PAUSA_MS) pr++;
        const n = Math.max(0, Math.round(sobra / periodoMs) - 1 - (pv ? ARRANQUE : 0)); if (sobra > PAUSA_MS) tr++; else if (pv && x > PAUSA_MS) inc += n; else p += n;
      } r = 0; });
    return { ...d, porSegundo: (distintos(t).length / durUs) * 1e6, perdidos: p, pausas: iv.length - curtos.length, perdidosRegra1: perdidos, pausasProvadas: pr, incertos: inc, travadas: tr };
  }
  return { ...d, porSegundo: (distintos(t).length / durUs) * 1e6, perdidos, pausas: iv.length - curtos.length };
}

export interface Resumo {
  /** Três medidas diferentes: nunca somadas, trocadas nem usadas uma no lugar da outra. */
  pagina: Cadencia | null; janela: Cadencia | null; apresentado: Cadencia | null;
  janelaTotal: Dist | null; gpu: Dist | null; ateTela: Dist | null; foraDoPrazo: number | null;
  /** Dos quadros fora do prazo, os que são o primeiro depois de uma pausa. Não interrompem nenhum movimento. Ausente nos testes feitos no Lab 0.2. */
  foraNaRetomada?: number | null;
  engasgos: { quadros: number; doApp: number; doCompositor: number; outros: number; horaAproximada: number } | null;
  tarefasLongas: number | null; quadrosLongos: number | null;
  cpuPct: number | null; rssMax: number | null; pss: number | null; graficos: number | null;
  potenciaW: number | null; energiaMWh: number | null; tempIni: number | null; tempFim: number | null; folgaIni: number | null; folgaFim: number | null; estadoMax: number | null;
  /** Duração de cada evento marcado pela página: trocas de modo e gestos. */
  marcas: Dist | null;
  hz: number | null; aberturaMs: number | null; ateApresentarMs: number | null;
  /** Amostras de cada fonte dentro do intervalo. */
  cobertura: Record<string, number>; perdidas: Record<string, number>;
}
const num = (v: (number | null)[]) => v.filter((x): x is number => x != null && Number.isFinite(x));

/** Energia no intervalo: cada corrente vale até a próxima leitura, com a última tensão conhecida. Só com leituras que cubram o trecho. */
export function energia(i: { t: number[]; v: (number | null)[] }, u: { t: number[]; v: (number | null)[] }, durUs: number): { w: number; mwh: number } | null {
  if (i.t.length < MIN.corrente || !u.t.length || i.t[0] > durUs * 0.25 || durUs - i.t[i.t.length - 1] > durUs * 0.35) return null;
  let j = 0, us = 0, k = 0;
  for (let x = 0; x < i.t.length; x++) { const a = i.v[x]; if (a == null) continue; while (k + 1 < u.t.length && u.t[k + 1] <= i.t[x]) k++; const mv = u.v[k]; if (mv == null) continue; const dt = (x + 1 < i.t.length ? i.t[x + 1] : durUs) - i.t[x]; j += (Math.abs(a) / 1e6) * (mv / 1e3) * dt; us += dt; }
  if (!us) return null; const w = j / us; return { w, mwh: (w * durUs) / 3.6e6 };
}

export function resumir(series: Serie[], durUs: number): Resumo {
  const por = new Map(series.map((s) => [s.id, s])), r = (id: string) => recorta(por.get(id), durUs), tem = (id: string) => por.has(id);
  const hzs = num(r('tela.taxa').v), hz = hzs.length ? posto(Float64Array.from(hzs).sort(), 0.5) : null, T = hz ? 1000 / hz : null;
  const cad = (id: string) => cadencia(r(id).t, durUs, T), ds = (id: string) => dist(num(r(id).v));
  const folga = num(r('janela.folga_prazo').v), e = [r('engasgo'), r('engasgo.hora_aproximada')], tipos = e.flatMap((x) => num(x.v));
  const cpu = r('cpu.lab'), nc = cpu.t.length, rss = num(r('mem.rss').v), en = energia(r('bateria.corrente'), r('bateria.tensao'), durUs), tb = num(r('bateria.temperatura').v), fo = num(r('termico.folga').v), es = num(r('termico.estado').v);
  // Leituras feitas de propósito logo depois do trecho: fora do intervalo, com nome próprio.
  const depois = (id: string) => num(por.get(id)?.v ?? [])[0] ?? null;
  // O quadro anterior pode estar antes do trecho: a série inteira diz se havia movimento.
  const fp = por.get('janela.folga_prazo'), inst = distintos(por.get('janela.total')?.t ?? fp?.t ?? []);
  const depoisDePausa = (x: number) => { let k = inst.length - 1; while (k >= 0 && inst[k] > x - 500) k--; return k < 0 || x - inst[k] > PAUSA_MS * 1000; };
  const conta = (id: string) => (tem(id) ? r(id).t.length : null), ult = <X,>(v: X[]) => (v.length ? v[v.length - 1] : null);
  const m = r('pagina.marca'), ap = r('apresentado').t, aberturaMs = m.t.length ? m.v[0] : null, prim = m.t.length ? ap.find((x) => x > m.t[0]) : undefined;
  // O movimento é da página; o quadro chega à tela um pouco depois. Um pedido feito com a tela parada espera o próximo desenho e infla o
  // valor: por isso vale o décimo mais rápido do trecho, não o do meio (erro do Lab 0.4, que contava descanso como perda).
  const mv = por.get('pagina.movimento'), at = num(r('apresentado').v), atraso = at.length ? posto(Float64Array.from(at).sort(), 0.1) : 20;
  const cobertura: Record<string, number> = {}, perdidas: Record<string, number> = {};
  for (const s of series) { cobertura[s.id] = r(s.id).t.length; if (s.perdidas) perdidas[s.id] = s.perdidas; }
  return {
    pagina: cad('pagina.quadro'), janela: cad('janela.total'), apresentado: cadencia(ap, durUs, T, mv?.t.length ? { ...mv, atrasoUs: atraso * 1000 } : undefined), janelaTotal: ds('janela.total'), gpu: ds('janela.gpu'), ateTela: ds('apresentado'),
    foraDoPrazo: folga.length ? folga.filter((x) => x < 0).length : null,
    foraNaRetomada: folga.length ? fp!.t.filter((x, i) => x >= 0 && x <= durUs && (fp!.v[i] ?? 0) < 0 && depoisDePausa(x)).length : null,
    engasgos: tipos.length ? { quadros: tipos.length, doApp: tipos.filter((x) => x & 2).length, doCompositor: tipos.filter((x) => x & 1).length, outros: tipos.filter((x) => x & 4).length, horaAproximada: e[1].t.length } : null,
    tarefasLongas: conta('pagina.tarefa_longa'), quadrosLongos: conta('pagina.quadro_longo'),
    cpuPct: nc >= 2 && cpu.t[nc - 1] > cpu.t[0] ? (100 * (cpu.v[nc - 1]! - cpu.v[0]!)) / ((cpu.t[nc - 1] - cpu.t[0]) / 1000) : null, rssMax: rss.length ? Math.max(...rss) : null, pss: depois('mem.pss_depois'), graficos: depois('mem.graficos_depois'),
    potenciaW: en?.w ?? null, energiaMWh: en?.mwh ?? null, tempIni: tb[0] ?? null, tempFim: ult(tb), folgaIni: fo[0] ?? null, folgaFim: ult(fo), estadoMax: es.length ? Math.max(...es) : null,
    marcas: dist(num(m.v)), hz, aberturaMs, ateApresentarMs: prim != null && aberturaMs != null ? (prim - m.t[0]) / 1000 : null, cobertura, perdidas,
  };
}

export interface GestoMedido { nome: string; ms: number; perdidos: number | null; incertos: number; pior: number | null }
/** Onde se perde quadro: a mesma conta do trecho, separada por gesto. Cada gesto vai do toque até o começo do próximo. */
export function porGesto(series: Serie[], durUs: number, nomes: string[]): GestoMedido[] {
  const por = new Map(series.map((s) => [s.id, s])), m = recorta(por.get('pagina.marca'), durUs), ap = recorta(por.get('apresentado'), durUs), hzs = num(recorta(por.get('tela.taxa'), durUs).v), T = hzs.length ? 1000 / posto(Float64Array.from(hzs).sort(), 0.5) : null;
  const mv = por.get('pagina.movimento'), at = num(ap.v), atraso = (at.length ? posto(Float64Array.from(at).sort(), 0.1) : 20) * 1000;
  return m.t.map((ini, i) => { const fim = m.t[i + 1] ?? durUs, t = ap.t.filter((x) => x >= ini + atraso && x < fim + atraso), c = cadencia(t, Math.max(1, fim - ini), T, mv?.t.length ? { ...mv, atrasoUs: atraso } : undefined); return { nome: nomes[i] ?? `gesto ${i + 1}`, ms: Math.round((fim - ini) / 1000), perdidos: c?.perdidos ?? null, incertos: c?.incertos ?? 0, pior: c ? Math.round(c.pior * 10) / 10 : null }; });
}

/** Curvas leves para o painel: o pior intervalo de cada faixa de tempo, para nenhum engasgo sumir na redução. O bruto fica no arquivo. */
export type Curva = [number, number][];
export function curvas(series: Serie[], durUs: number, faixas = 160): Record<string, Curva> {
  const por = new Map(series.map((s) => [s.id, s])), c: Record<string, Curva> = {}, larg = durUs / faixas;
  for (const [id, nome] of [['pagina.quadro', 'pagina'], ['janela.total', 'janela'], ['apresentado', 'apresentado']] as const) {
    const { t } = recorta(por.get(id), durUs); if (t.length < 2) continue; const b = new Map<number, number>();
    for (let i = 1; i < t.length; i++) { const k = Math.min(faixas - 1, Math.floor(t[i] / larg)); b.set(k, Math.max(b.get(k) ?? 0, (t[i] - t[i - 1]) / 1000)); }
    c[nome] = [...b].sort((x, y) => x[0] - y[0]).map(([k, v]) => [((k + 0.5) * larg) / 1e6, Math.round(v * 100) / 100]);
  }
  const eng = recorta(por.get('engasgo'), durUs), en: Curva = []; eng.v.forEach((v, i) => { if (v) en.push([eng.t[i] / 1e6, v]); }); if (en.length) c.engasgo = en.slice(0, 400);
  for (const [id, nome] of [['termico.folga', 'folga'], ['bateria.temperatura', 'temp'], ['mem.rss', 'rss']] as const) { const { t, v } = recorta(por.get(id), durUs); const p: Curva = []; t.forEach((x, i) => { if (v[i] != null) p.push([x / 1e6, v[i]!]); }); if (p.length) c[nome] = p.filter((_, i) => i % Math.ceil(p.length / 60) === 0); }
  const a = recorta(por.get('bateria.corrente'), durUs), u = num(recorta(por.get('bateria.tensao'), durUs).v); if (a.t.length && u.length) { const p: Curva = []; a.t.forEach((x, i) => { if (a.v[i] != null) p.push([x / 1e6, Math.round((Math.abs(a.v[i]!) / 1e6) * (u[0] / 1e3) * 1000) / 1000]); }); c.potencia = p.filter((_, i) => i % Math.ceil(p.length / 60) === 0); }
  return c;
}

/* ---------- Repetições ---------- */
export interface Faixa { valores: number[]; min: number; max: number; meio: number }
export function faixa(v: (number | null | undefined)[]): Faixa | null { const o = v.filter((x): x is number => x != null && Number.isFinite(x)); if (!o.length) return null; const s = [...o].sort((a, b) => a - b), m = s.length >> 1; return { valores: o, min: s[0], max: s[s.length - 1], meio: s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }; }
/** Chance de as faixas de duas versões iguais saírem separadas só por acaso: 2 em C(a+b, a) ordens possíveis. Com 3 e 3, 1 em 10. */
export function acaso(a: number, b: number): number { let c = 1; for (let i = 1; i <= a; i++) c = (c * (b + i)) / i; return Math.min(1, 2 / c); }
export type Leitura = 'insuficiente' | 'sem' | 'observada';
export const LEITURA: Record<Leitura, string> = { insuficiente: 'Repetições insuficientes para comparar', sem: 'Sem diferença observada: as faixas se sobrepõem', observada: 'Diferença observada, a confirmar com mais repetições' };
/** Três repetições mostram variação, não provam superioridade: nunca há vencedora nem significância. */
export function comparar(a: Faixa | null, b: Faixa | null): Leitura { if (!a || !b || a.valores.length < 3 || b.valores.length < 3) return 'insuficiente'; return a.max < b.min || b.max < a.min ? 'observada' : 'sem'; }

/* ---------- Conferir a evidência ---------- */
export interface LeituraCodigo { us: number; codigo: number | null }
export interface Passo { ritmo: number; durUs: number; /** instantes (µs) e códigos que a página desenhou */ marcas: { us: number; codigo: number }[]; apresentados: number[]; janela: number; leituras?: LeituraCodigo[] }
export type Veredito = 'corresponde' | 'nao' | 'inconclusivo';
export interface Julgamento { veredito: Veredito; motivos: string[]; passos: { ritmo: number; atualizacoes: number; janela: number; apresentados: number; razao: number | null }[]; codigos: { lidos: number; validos: number; foraDeOrdem: number; desconhecidos: number; /** Pelo menos um código já estava na janela este tempo depois de desenhado. O Android só diz quando a cópia terminou, então não há limite inferior que se possa provar. */ atrasoMaxMs: number | null } }

export function julgar(passos: Passo[]): Julgamento {
  const mot: string[] = []; let v: Veredito = 'corresponde'; const pior = (x: Veredito, m: string) => { mot.push(m); if (x === 'nao' || v === 'corresponde') v = x; };
  const linhas = passos.map((p) => { const s = p.durUs / 1e6, at = p.marcas.filter((m) => m.us >= 0 && m.us <= p.durUs).length / s, ap = distintos(p.apresentados.filter((x) => x >= 0 && x <= p.durUs)).length / s; return { ritmo: p.ritmo, atualizacoes: at, janela: p.janela / s, apresentados: ap, razao: at > 0 ? ap / at : null }; });
  for (const l of linhas) {
    if (l.ritmo === 0) { if (l.apresentados > 2) pior('nao', `Com a página parada, ainda houve ${l.apresentados.toFixed(1).replace('.', ',')} apresentações por segundo.`); continue; }
    if (l.atualizacoes < l.ritmo * 0.85) { pior('inconclusivo', `A página não sustentou ${l.ritmo} atualizações por segundo.`); continue; }
    if (l.apresentados === 0) pior('inconclusivo', `Sem horários de apresentação a ${l.ritmo} por segundo.`); else if (Math.abs(l.razao! - 1) > 0.1) pior('nao', `A ${l.ritmo} atualizações por segundo, houve ${l.razao!.toFixed(2).replace('.', ',')} apresentações para cada mudança do conteúdo.`);
  }
  if (!linhas.some((l) => l.ritmo === 0) || !linhas.some((l) => l.ritmo > 0 && l.ritmo < 100)) pior('inconclusivo', 'Faltam a tela parada ou um ritmo mais lento que a tela.');
  let lidos = 0, validos = 0, fora = 0, desc = 0, max = Infinity;
  for (const p of passos) { let ant = -1; for (const r of p.leituras ?? []) { lidos++; if (r.codigo == null) continue; validos++; const i = p.marcas.findIndex((m) => m.codigo === r.codigo); if (i < 0) { desc++; continue; } if (i < ant) fora++; ant = Math.max(ant, i); max = Math.min(max, (r.us - p.marcas[i].us) / 1000); } }
  if (lidos === 0 || validos < lidos * 0.8) pior('inconclusivo', 'Poucos códigos foram lidos na imagem da janela.'); else if (fora > validos * 0.02 || desc > validos * 0.02) pior('nao', 'Os códigos lidos na janela não seguem a sequência desenhada pela página.');
  if (v === 'corresponde') mot.push('Os quadros apresentados acompanham o ritmo do conteúdo, param com ele, e os códigos lidos na janela seguem a sequência da página.');
  return { veredito: v, motivos: mot, passos: linhas, codigos: { lidos, validos, foraDeOrdem: fora, desconhecidos: desc, atrasoMaxMs: Number.isFinite(max) ? max : null } };
}
