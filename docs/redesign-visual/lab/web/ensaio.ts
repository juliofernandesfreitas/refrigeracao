/** Execução dos testes: ordem sorteada e guardada, condições, resfriamento, interrupção e retomada. Não desenha nada durante um trecho. */
import type { VNode } from 'preact';
import { h } from 'preact';
import { est, muda, reiniciaLeituras, zeraTelas } from '../../prototipo/src/base';
import { MODOS } from '../../prototipo/src/modos';
import type { Identidade } from '../../prototipo/src/quatro';
import { CENAS, FINALISTAS, MODOS_NO_APP, MODOS_NO_APP_P, TEMAS_REAIS, fixaQuatro } from './cenas';
import { aoVivo, janelaDoApp } from './oficial';
import { rastrear } from './movimento';
import { BITS, CARGAS, CodigoVisual, RITMOS, TelaCarga, marcasCodigo, perceber, type Carga, type Percebido } from './evidencia';
import { aparelho, ensaio as nat, msg, type Info, type SerieBruta } from './ponte';
import { INCERTEZA_MAX_MS, alinhar, ponte } from './relogio';
import { curvas, julgar, porGesto, resumir, type Curva, type GestoMedido, type Julgamento, type Passo, type Resumo, type TipoTrecho } from './resultado';
import { executar, roteiroDe } from './roteiros';

export type TipoEnsaio = 'evidencia' | 'interferencia' | 'rapido' | 'comparacao' | 'finalistas' | 'aplicativo' | 'completo' | 'alternancia' | 'duracao' | 'consumo';
export type Nivel = 'minimo' | 'apresentacao' | 'completo';
export interface PTrecho { tipo: TipoTrecho; seg: number; arg?: string }
export interface Bloco { i: number; cena: string; luz: 'claro' | 'escuro'; rep: number; nivel: Nivel; trechos: PTrecho[]; esfria: boolean }
export interface Plano { esquema: 'refrigeracao-lab-ensaio/1'; id: string; tipo: TipoEnsaio; criado: string; semente: number; brilho: number; letra: number; folgaBase: number | null; identidade?: Identidade; blocos: Bloco[]; labVersao: string; aparelho: Info | null }
export interface Feito { chave: string; bloco: number; trecho: number; tentativa: number; sessao: number; quando: string; cena: string; luz: string; rep: number; nivel: Nivel; tipo: TipoTrecho; arg?: string; durUs: number; valido: boolean; motivo: string | null; avisos: string[]; incertezaMs: number | null; desvioUs: number | null; falhas: Record<string, string>; de: string; ate: string; resumo: Resumo; curvas: Record<string, Curva>; passo?: Passo; /** Só nos trechos de interação, a partir do Lab 0.5. */ gestos?: GestoMedido[] }
export interface Situacao { fase: 'medindo' | 'esfriando' | 'pausado' | 'pronto' | 'erro'; feito: number; total: number; texto: string; restanteS: number; folga?: number | null; temp?: number | null }

export const TESTES: Record<TipoEnsaio, { nome: string; para: string; dura: string }> = {
  evidencia: { nome: 'Conferir a evidência', para: 'Os quadros apresentados são mesmo os da página? O que cada medidor percebe?', dura: '3 min' },
  aplicativo: { nome: 'Aplicativo real', para: 'Os temas e os modos do Refrigeração de verdade, três vezes em ordem sorteada, com leitura mudando e gestos. Pode ser feita em partes', dura: '15 a 45 min' },
  interferencia: { nome: 'Interferência', para: 'Quanto a própria medição altera o resultado', dura: '6 min' },
  rapido: { nome: 'Rápido', para: 'As 12 versões, uma vez, para ver se tudo funciona', dura: '10 a 20 min' },
  finalistas: { nome: 'Finalistas', para: 'O estudo do app de quatro modos: as seis telas, três vezes em ordem sorteada, com leitura mudando e gestos', dura: '10 min' },
  comparacao: { nome: 'Comparação', para: 'As 12 versões, três vezes em ordem sorteada, com leitura mudando e gestos. Pode ser feita em partes', dura: '20 a 35 min' },
  completo: { nome: 'Completo', para: '12 versões, dois temas, três repetições em ordem sorteada', dura: '1h a 2h' },
  alternancia: { nome: 'Alternância', para: '200 trocas entre modos: tempo e memória', dura: '6 min' },
  duracao: { nome: 'Duração', para: 'Uma versão por 30 minutos: calor, quadros e consumo', dura: '30 min' },
  consumo: { nome: 'Consumo', para: 'Versões escolhidas contra uma tela de referência', dura: '10 min por versão, mais 10' },
};

/** Só para os testes automáticos no computador: encurta trechos e pausas. No celular é sempre 1. */
const ESCALA = Number((globalThis as { __labEscala?: number }).__labEscala) || 1;

/* ---------- Plano ---------- */
export function sorteio(semente: number) { let s = semente >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function embaralha<T>(v: T[], r: () => number): T[] { const o = [...v]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
const QUATRO: PTrecho[] = [{ tipo: 'abertura', seg: 2 }, { tipo: 'parada', seg: 6 }, { tipo: 'leitura', seg: 8 }, { tipo: 'interacao', seg: 12 }];
const DOIS: PTrecho[] = [{ tipo: 'leitura', seg: 8 }, { tipo: 'interacao', seg: 12 }];
export const VERSOES = CENAS.filter((c) => c.grupo === 'versoes').map((c) => c.id);
/** Telas do aplicativo real que podem ser medidas. */
export const REAIS = [...TEMAS_REAIS, ...MODOS_NO_APP].map((c) => c.id);
export type Conjunto = 'tudo' | 'temas' | 'modos';
export interface Opcoes { luz: 'claro' | 'escuro'; brilho: number; letra: number; versoes: string[]; identidade?: Identidade; conjunto?: Conjunto }

export function planejar(tipo: TipoEnsaio, o: Opcoes, semente: number, info: Info | null): Plano {
  const r = sorteio(semente), b: Omit<Bloco, 'i'>[] = [], { luz } = o, um = (cena: string, x: Partial<Bloco> = {}): Omit<Bloco, 'i'> => ({ cena, luz, rep: 1, nivel: 'completo', trechos: QUATRO, esfria: true, ...x });
  if (tipo === 'evidencia') {
    // Contagem e leitura da imagem ficam separadas: ler a imagem pesa e não pode entrar na contagem.
    b.push(um('ev:codigo', { trechos: [...RITMOS.map((x): PTrecho => ({ tipo: 'evidencia', seg: 6, arg: `conta:${x}` })), { tipo: 'evidencia', seg: 7, arg: 'le:60' }, { tipo: 'evidencia', seg: 7, arg: 'le:10' }] }));
    b.push(um('ev:carga', { trechos: (Object.keys(CARGAS) as Carga[]).map((c): PTrecho => ({ tipo: 'evidencia', seg: 5, arg: `carga:${c}` })) }));
  } else if (tipo === 'interferencia') {
    // Uma versão que anima o tempo todo e uma quase parada: a sonda poderia, ela mesma, manter a tela trabalhando.
    for (let k = 1; k <= 3; k++) for (const [cena, nivel] of embaralha((['d', 'e'] as const).flatMap((c) => (['minimo', 'apresentacao', 'completo'] as const).map((n) => [c, n] as const)), r)) b.push(um(cena, { nivel, rep: k, esfria: false, trechos: [{ tipo: 'parada', seg: 6 }, { tipo: 'leitura', seg: 8 }] }));
  } else if (tipo === 'rapido') for (const c of embaralha(VERSOES, r)) b.push(um(c));
  else if (tipo === 'finalistas') for (let k = 1; k <= 3; k++) for (const f of embaralha(FINALISTAS, r)) b.push(um(f.id, { rep: k, trechos: DOIS }));
  else if (tipo === 'aplicativo') { const m = o.identidade === 'propria' ? MODOS_NO_APP_P : MODOS_NO_APP, l = [...(o.conjunto === 'modos' ? [] : TEMAS_REAIS), ...(o.conjunto === 'temas' ? [] : m)]; for (let k = 1; k <= 3; k++) for (const c of embaralha(l, r)) b.push(um(c.id, { rep: k, trechos: DOIS })); }
  else if (tipo === 'comparacao') for (let k = 1; k <= 3; k++) for (const c of embaralha(VERSOES, r)) b.push(um(c, { rep: k, trechos: DOIS }));
  else if (tipo === 'completo') for (let k = 1; k <= 3; k++) for (const [c, l] of embaralha(VERSOES.flatMap((c) => (['claro', 'escuro'] as const).map((l) => [c, l] as const)), r)) b.push(um(c, { luz: l, rep: k }));
  else if (tipo === 'alternancia') b.push(...Array.from({ length: 10 }, (_, k) => um('modos', { rep: k + 1, esfria: k % 5 === 0, trechos: [{ tipo: 'troca', seg: 20, arg: '20' }] })));
  else if (tipo === 'duracao') b.push(um(o.versoes[0] ?? 'd', { trechos: Array.from({ length: 30 }, (): PTrecho => ({ tipo: 'leitura', seg: 60 })) }));
  else { const l = ['ref', ...o.versoes]; for (const [k, ord] of [l, [...l].reverse()].entries()) for (const c of ord) b.push(um(c === 'ref' ? 'ev:referencia' : c, { rep: k + 1, trechos: Array.from({ length: 5 }, (): PTrecho => ({ tipo: c === 'ref' ? 'referencia' : 'leitura', seg: 60 })) })); }
  const q = new Date(), id = `${tipo}-${q.toLocaleString('sv').replace(/[: ]/g, '-')}`;
  return { esquema: 'refrigeracao-lab-ensaio/1', id, tipo, criado: q.toISOString(), semente, brilho: o.brilho, letra: o.letra, folgaBase: null, ...(tipo === 'finalistas' || (tipo === 'aplicativo' && o.conjunto !== 'temas') ? { identidade: o.identidade ?? 'uni' } : {}), blocos: b.map((x, i) => ({ ...x, i })), labVersao: String(info?.labVersao ?? '?'), aparelho: info };
}

/* ---------- Arquivos ---------- */
export async function carregar(id: string): Promise<{ plano: Plano; feitos: Feito[] } | null> {
  const p = (await nat.ler({ ensaio: id, nome: 'plano' })).texto; if (!p) return null;
  let plano: Plano; try { plano = JSON.parse(p) as Plano; } catch { return null; }
  const feitos: Feito[] = [];
  // Uma linha por trecho. Se o Lab fechou no meio de uma gravação, a última linha fica incompleta e é ignorada: o trecho será refeito.
  for (const l of ((await nat.ler({ ensaio: id, nome: 'trechos' })).texto ?? '').split('\n')) { if (!l) continue; try { feitos.push(JSON.parse(l) as Feito); } catch { /* linha incompleta */ } }
  return { plano, feitos };
}
const TENTATIVAS = 3;
/** Um trecho está resolvido quando valeu ou quando esgotou as tentativas (interrupção da pessoa não gasta tentativa). */
export const resolvido = (f: Feito[], b: number, t: number) => f.some((x) => x.bloco === b && x.trecho === t && (x.valido || (x.tentativa >= TENTATIVAS && !x.motivo?.startsWith('Pausa:'))));
export const total = (p: Plano) => p.blocos.reduce((n, b) => n + b.trechos.length, 0);
export const feitosDe = (p: Plano, f: Feito[]) => p.blocos.reduce((n, b) => n + b.trechos.filter((_, t) => resolvido(f, b.i, t)).length, 0);
export function restante(p: Plano, f: Feito[]): number { let s = 0; for (const b of p.blocos) { let falta = false; const app = /^[to]-/.test(b.cena) ? 4 : 0; b.trechos.forEach((t, k) => { if (!resolvido(f, b.i, k)) { s += t.seg + 2.2; falta = true; } }); if (falta) s += (b.esfria ? 6 : 3) + app; } return Math.round(s); }

/* ---------- Execução ---------- */
class Parou extends Error { constructor(public motivo: string, public pessoa: boolean) { super(motivo); } }
export interface Ganchos { mostrar: (v: VNode | null) => void; situacao: (s: Situacao) => void; palco: () => Element | null }
const quadros = (n = 2) => new Promise<number>((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok(performance.now())); f(); });

export class Execucao {
  private parou: Parou | null = null; private acorda: (() => void) | null = null; private sessao = 1; private viva = false;
  constructor(public plano: Plano, public feitos: Feito[], private g: Ganchos) { this.sessao = Math.max(0, ...feitos.map((f) => f.sessao)) + 1; }

  /** Pausa pedida pela pessoa (toque, Voltar) ou causada pelo Android (aviso, outro app). */
  parar(motivo: string, pessoa: boolean) { if (!this.viva || this.parou) return; this.parou = new Parou(motivo, pessoa); this.acorda?.(); }
  private pausa = (ms: number) => new Promise<void>((ok, ruim) => {
    if (this.parou) { ruim(this.parou); return; }
    const t = setTimeout(() => { this.acorda = null; ok(); }, ms); this.acorda = () => { clearTimeout(t); this.acorda = null; ruim(this.parou!); };
  });
  private diz(fase: Situacao['fase'], texto: string, x: Partial<Situacao> = {}) { this.g.situacao({ fase, texto, feito: feitosDe(this.plano, this.feitos), total: total(this.plano), restanteS: restante(this.plano, this.feitos), ...x }); }

  /** Com `limiteS`, para entre uma versão e outra depois desse tempo. Cada parte faz pelo menos uma versão. */
  async rodar(limiteS: number | null = null): Promise<void> {
    this.viva = true; this.parou = null; const ini = performance.now(); let fez = 0; const antes = { luz: est.luz, zoom: est.zoom, cen: est.cen };
    const tq = () => this.parar('Você tocou na tela', true), pd = () => this.parar('Outro app ou aviso ficou por cima', false), vis = () => { if (document.hidden) this.parar('O Lab saiu da tela', false); };
    addEventListener('lab:toque', tq); addEventListener('lab:perdeu', pd); document.addEventListener('visibilitychange', vis);
    try {
      await nat.brilho({ valor: this.plano.brilho }); await aparelho.telaAcesa({ ligar: true });
      for (const b of this.plano.blocos) {
        if (b.trechos.every((_, t) => resolvido(this.feitos, b.i, t))) continue;
        if (fez && limiteS != null && performance.now() - ini >= limiteS * 1000 * ESCALA) throw new Parou('Parte concluída', true);
        await this.bloco(b); fez++;
      }
      this.diz('pronto', 'Teste concluído');
    } catch (e) { if (e instanceof Parou) this.diz('pausado', e.motivo); else this.diz('erro', msg(e)); }
    finally {
      this.viva = false; removeEventListener('lab:toque', tq); removeEventListener('lab:perdeu', pd); document.removeEventListener('visibilitychange', vis);
      await nat.guarda({ ligar: false }).catch(() => {}); await nat.cancelar().catch(() => {}); await nat.brilho({ valor: -1 }).catch(() => {}); await aparelho.telaAcesa({ ligar: false }).catch(() => {});
      this.g.mostrar(null); zeraTelas(); muda(antes);
    }
  }

  /** Condições que impedem um resultado comparável. Devolve a situação do aparelho. */
  private async condicoes(): Promise<Info> {
    const i = await aparelho.info(), nao = (m: string) => { throw new Parou(m, false); };
    if (i.carregando) nao('Tire o celular do carregador para continuar'); if (i.economiaEnergia) nao('Desligue a economia de energia para continuar'); if (i.telaDividida) nao('Feche a tela dividida para continuar');
    if (Number(i.bateriaPct) < 20) nao('Bateria abaixo de 20%: carregue, tire do carregador e continue'); if (Number(i.termicoEstado) >= 2) nao('O celular está quente demais. Espere esfriar e continue');
    return i;
  }

  /** Espera a folga térmica voltar ao valor do começo. Sem leitura térmica, só faz uma pausa fixa e avisa. */
  private async esfriar(b: Bloco): Promise<string | null> {
    await nat.guarda({ ligar: false }); this.g.mostrar(null);
    let i = await this.condicoes(); const f = (x: Info) => (x.termicoFolga == null ? null : Number(x.termicoFolga));
    if (this.plano.folgaBase == null && f(i) != null) { this.plano.folgaBase = f(i); await nat.gravar({ ensaio: this.plano.id, nome: 'plano', texto: JSON.stringify(this.plano) }); }
    const limite = this.plano.folgaBase == null ? null : Math.min(this.plano.folgaBase + 0.02, 0.82), ini = performance.now(), minimo = (b.esfria ? 4000 : 2000) * ESCALA;
    for (;;) {
      const v = f(i), t = performance.now() - ini, frio = limite == null || v == null || v <= limite; this.diz('esfriando', frio ? 'Preparando a próxima tela' : 'Esperando o celular voltar à temperatura do começo', { folga: v, temp: i.tempBateria == null ? null : Number(i.tempBateria) });
      if (t >= minimo && (frio || !b.esfria)) return frio ? (limite == null || v == null ? 'sem leitura térmica' : null) : 'aquecido';
      if (t > 180_000 * ESCALA) return 'aquecido';
      await this.pausa(t < minimo ? Math.min(4000, minimo - t + 50) : 5000 * ESCALA); i = await this.condicoes();
    }
  }

  private async bloco(b: Bloco) {
    let calor = await this.esfriar(b), aberta = false; await nat.guarda({ ligar: true });
    for (let t = 0; t < b.trechos.length; t++) {
      while (!resolvido(this.feitos, b.i, t)) {
        const p = b.trechos[t];
        if (p.tipo === 'abertura' || p.tipo === 'evidencia' || !aberta) { this.g.mostrar(null); await this.pausa(250); }
        if (p.tipo !== 'abertura' && p.tipo !== 'evidencia' && !aberta) { this.preparaTela(b); this.g.mostrar(this.tela(b, p)); aberta = true; await this.pausa(1200); await this.esperaApp(b); }
        await this.medir(b, t, p, calor); aberta = p.tipo === 'abertura' || aberta;
        // Depois de um trecho que falhou, a tela é aberta de novo: uma janela esquecida não pode contaminar a próxima tentativa.
        if (!this.feitos[this.feitos.length - 1].valido) aberta = false;
      }
      // Testes longos conferem calor e carregador entre trechos, sem fechar a tela.
      if (p60(b.trechos[t])) { await this.condicoes(); if (this.plano.tipo === 'duracao') calor = null; }
    }
  }
  /** O aplicativo real abre, conecta o manifold de teste e só então pode ser medido. */
  private async esperaApp(b: Bloco) {
    if (!CENAS.find((c) => c.id === b.cena)?.alvo) return; const ini = performance.now();
    while (!aoVivo(this.g.palco())) { if (performance.now() - ini > 15_000) throw new Error('o aplicativo não começou a ler o manifold de teste'); await this.pausa(150); }
    await this.pausa(900);
  }
  private preparaTela(b: Bloco) { zeraTelas(); CENAS.find((c) => c.id === b.cena)?.antes?.(); if (b.cena.startsWith('q-')) fixaQuatro(b.cena.slice(2), this.plano.identidade ?? 'uni'); muda({ luz: b.luz, zoom: this.plano.letra, cen: 'desvio', hold: false }); }
  private tela(b: Bloco, p: PTrecho): VNode {
    if (b.cena === 'ev:referencia') return h('div', { class: 'ev-tela ev-ref', 'data-luz': b.luz } as object, h('p', null, 'Tela de referência')) as VNode;
    if (p.arg?.startsWith('carga:')) return h(TelaCarga, { c: p.arg.slice(6) as Carga, key: p.arg }) as VNode;
    if (p.arg && /^(conta|le):/.test(p.arg)) return h(CodigoVisual, { ritmo: Number(p.arg.split(':')[1]), key: p.arg }) as VNode;
    const C = CENAS.find((c) => c.id === b.cena)!; return h(C.El, { ir: () => {}, key: `${b.i}-${this.feitos.length}` }) as VNode;
  }

  private async medir(b: Bloco, t: number, p: PTrecho, calor: string | null) {
    const tentativa = this.feitos.filter((f) => f.bloco === b.i && f.trecho === t && f.motivo !== null && !f.motivo.startsWith('Pausa:')).length + 1, vez = this.feitos.filter((f) => f.bloco === b.i && f.trecho === t).length + 1;
    const chave = `${String(b.i).padStart(3, '0')}-${String(t).padStart(2, '0')}-${vez}`, durMs = p.seg * 1000 * (p.tipo === 'interacao' ? 1 : ESCALA), marcas: [number, number][] = [], problemas: string[] = [];
    // Memória da página reservada antes do trecho.
    const q = new Float64Array(p.seg * 130 + 512), fim = { n: 0, id: 0 }; const longas: Record<string, [number, number][]> = { longtask: [], 'long-animation-frame': [] };
    if (p.tipo === 'evidencia') { this.preparaTela(b); this.g.mostrar(this.tela(b, p)); await this.pausa(900); }
    if (p.tipo === 'parada' || p.tipo === 'leitura' || p.tipo === 'interacao') { if (p.tipo !== 'leitura' || t === 0 || b.trechos[t - 1].tipo !== 'leitura') reiniciaLeituras(); muda({ hold: p.tipo === 'parada' }); await this.pausa(400); }
    const a0 = alinhar(); await nat.preparar({ nivel: b.nivel, segundos: p.seg + 4 }); await this.pausa(300);
    const obs = b.nivel === 'completo' ? Object.keys(longas).filter((x) => PerformanceObserver.supportedEntryTypes?.includes(x)).map((x) => { const o = new PerformanceObserver((l) => l.getEntries().forEach((e) => longas[x].push([e.startTime, e.duration]))); o.observe({ type: x }); return o; }) : [];
    // A sonda usa as funções originais: o rastreio de movimento só pode ver o que o conteúdo pede.
    const raf = requestAnimationFrame.bind(window), caf = cancelAnimationFrame.bind(window), J = janelaDoApp(this.g.palco()), iso = J?.document.querySelector('.modos-tela')?.shadowRoot, mov = b.nivel === 'completo' ? rastrear(J ?? window, iso ? [iso] : []) : null, nomes: string[] = [];
    if (J && b.nivel === 'completo' && J.PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) { const dif = J.performance.timeOrigin - performance.timeOrigin, o = new J.PerformanceObserver((l) => l.getEntries().forEach((e) => longas['long-animation-frame'].push([e.startTime + dif, e.duration]))); o.observe({ type: 'long-animation-frame' }); obs.push(o); }
    if (mov) { const f = (x: number) => { if (fim.n < q.length) q[fim.n++] = x; mov.olha(performance.now()); fim.id = raf(f); }; fim.id = raf(f); }
    const { de } = await nat.comecar(), t0 = performance.now(); let motivo: string | null = null, leituras: { t: string; codigo?: number }[] | null = null;
    const resta = () => Math.max(0, durMs - (performance.now() - t0));
    try {
      if (p.tipo === 'abertura') { this.preparaTela(b); const i = performance.now(); this.g.mostrar(this.tela(b, p)); marcas.push([i, (await quadros()) - i]); }
      else if (p.tipo === 'interacao') { for (const a of roteiroDe(b.cena)) { if (resta() < 900) { problemas.push('roteiro não coube no tempo'); break; } const i = performance.now(), e = await executar(a, this.g.palco() ?? document.body, this.pausa); marcas.push([i, performance.now() - i]); nomes.push(a.nome); if (e) { problemas.push(e); break; } } }
      else if (p.tipo === 'troca') await this.trocas(Number(p.arg), marcas);
      else if (p.arg?.startsWith('le:')) { const r = this.g.palco()?.querySelector('.ev-cod')?.getBoundingClientRect(); if (r) leituras = (await nat.lerCodigo({ x: r.left, y: r.top, l: r.width, a: r.height, bits: BITS, vezes: 40, pausaMs: 110 })).leituras; }
      if (resta() > 0) await this.pausa(resta());
    } catch (e) { if (!(e instanceof Parou)) throw e; motivo = `Pausa: ${e.motivo}`; }
    const fimP = performance.now(), ent = await nat.terminar({ ensaio: this.plano.id, sessao: this.sessao, trecho: chave });
    caf(fim.id); const movs = mov?.fim() ?? []; obs.forEach((o) => { if (o instanceof PerformanceObserver) o.takeRecords().forEach((e) => longas[e.entryType]?.push([e.startTime, e.duration])); o.disconnect(); });
    const a1 = alinhar(), durUs = Number(BigInt(ent.ate) - BigInt(ent.de)) / 1000, pg = a0 && a1 ? ponte(a0, a1, BigInt(de)) : null, us = (x: number) => (pg ? pg.us(x) : (x - t0) * 1000);
    const conf = pg && pg.incertezaMs <= INCERTEZA_MAX_MS ? 'medida' : 'parcial', S = (id: string, un: string, v: [number, number][], c = conf): SerieBruta => ({ id, un, conf: c, t: v.map((x) => Math.round(us(x[0]) * 10) / 10), v: v.map((x) => Math.round(x[1] * 1000) / 1000) });
    const eCodigo = !!p.arg && /^(conta|le):/.test(p.arg), cod = eCodigo ? marcasCodigo.filter((m) => m.p >= t0 - 3000 && m.p <= fimP + 50) : [];
    const pagina: SerieBruta[] = [];
    if (b.nivel === 'completo') { const v: [number, number][] = []; for (let i = 0; i < fim.n; i++) v.push([q[i], i ? q[i] - q[i - 1] : 0]); pagina.push(S('pagina.quadro', 'ms desde o anterior', v)); pagina.push(S('pagina.movimento', '1 move, 0 parado', movs)); if (obs.length > 0) pagina.push(S('pagina.tarefa_longa', 'ms', longas.longtask)); if (obs.length > 1) pagina.push(S('pagina.quadro_longo', 'ms', longas['long-animation-frame'])); }
    if (marcas.length) pagina.push(S('pagina.marca', 'ms', marcas)); if (cod.length) pagina.push(S('pagina.codigo', 'código', cod.map((m) => [m.p, m.codigo])));
    await nat.anexar({ ensaio: this.plano.id, sessao: this.sessao, trecho: chave, de: ent.de, ate: ent.ate, fontes: pagina });
    const series = [...ent.fontes, ...pagina], avisos = [calor, !pg ? 'relógios sem alinhamento' : pg.incertezaMs > INCERTEZA_MAX_MS ? 'relógios com incerteza acima de 1 ms' : null, series.some((s) => s.perdidas) ? 'parte das amostras não coube na memória' : null].filter((x): x is string => !!x);
    if (!motivo && problemas.length) motivo = problemas.join('; ');
    const f: Feito = { chave, bloco: b.i, trecho: t, tentativa, sessao: this.sessao, quando: new Date().toISOString(), cena: b.cena, luz: b.luz, rep: b.rep, nivel: b.nivel, tipo: p.tipo, arg: p.arg, durUs, valido: !motivo, motivo, avisos, incertezaMs: pg?.incertezaMs ?? null, desvioUs: pg?.desvioUs ?? null, falhas: ent.falhas, de: ent.de, ate: ent.ate, resumo: resumir(series, durUs), curvas: curvas(series, durUs) };
    if (p.tipo === 'interacao' && nomes.length) f.gestos = porGesto(series, durUs, nomes);
    if (eCodigo) f.passo = { ritmo: Number(p.arg!.split(':')[1]), durUs, marcas: cod.map((m) => ({ us: us(m.p), codigo: m.codigo })), apresentados: ent.fontes.find((x) => x.id === 'apresentado')?.t ?? [], janela: f.resumo.cobertura['janela.total'] ?? 0, ...(leituras ? { leituras: leituras.map((l) => ({ us: Number(BigInt(l.t) - BigInt(de)) / 1000, codigo: l.codigo ?? null })) } : {}) };
    await nat.gravar({ ensaio: this.plano.id, nome: 'trechos', texto: JSON.stringify(f) + '\n', somar: true }); this.feitos.push(f); marcasCodigo.length = 0;
    if (motivo?.startsWith('Pausa:')) throw this.parou ?? new Parou(motivo, false);
    this.diz('medindo', '');
  }

  /** Trocas de modo pelos mesmos botões que a pessoa usa; mede do comando até dois quadros depois. */
  private async trocas(n: number, marcas: [number, number][]) {
    for (let k = 0; k < n; k++) {
      const p = this.g.palco(), abre = p?.querySelector<HTMLElement>('.mo-m'); abre?.click(); await quadros(1);
      const it = p?.querySelectorAll<HTMLElement>('.mo-lista button:not(.mo-id)')[(k + 1) % MODOS.length]; if (!it) throw new Error('menu de modos não abriu');
      const i = performance.now(); it.click(); marcas.push([i, (await quadros()) - i]); await this.pausa(700);
    }
  }
}
const p60 = (t: PTrecho) => t.seg >= 60;

/* ---------- Veredito da evidência ---------- */
export interface ResultadoEvidencia { quando: string; j: Julgamento; cargas: Percebido[] }
export function avaliarEvidencia(f: Feito[], plano: Plano): ResultadoEvidencia {
  const v = f.filter((x) => x.valido), passos = v.filter((x) => x.passo).map((x) => x.passo!), conta = passos.filter((p) => !p.leituras), le = passos.filter((p) => p.leituras);
  // O ritmo é julgado só nos trechos sem leitura da imagem; os códigos, só nos com leitura.
  const j = julgar(conta.map((p) => ({ ...p, leituras: [] })).concat()), k = julgar([...conta, ...le.map((p) => ({ ...p }))]);
  const cod = k.codigos, motivos = j.motivos.filter((m) => !m.startsWith('Poucos códigos')), soLeitura = k.motivos.filter((m) => /códigos/.test(m) && !m.startsWith('Os quadros'));
  const ruimRitmo = motivos.some((m) => /apresentações/.test(m)), ruimCod = soLeitura.some((m) => /sequência/.test(m)), duvida = motivos.some((m) => /não sustentou|Sem horários|Faltam/.test(m)) || soLeitura.some((m) => m.startsWith('Poucos'));
  const veredito = ruimRitmo || ruimCod ? 'nao' as const : duvida ? 'inconclusivo' as const : 'corresponde' as const, ok = veredito === 'corresponde' ? ['Os quadros apresentados acompanham o ritmo do conteúdo, param com ele, e os códigos lidos na janela seguem a sequência da página.'] : [];
  const por: Partial<Record<Carga, Record<string, number | null>>> = {}; for (const x of v) if (x.arg?.startsWith('carga:')) por[x.arg.slice(6) as Carga] = { cpuPct: x.resumo.cpuPct, gpu: x.resumo.gpu?.p50 ?? null, rssMax: x.resumo.rssMax, pss: x.resumo.pss, graficos: x.resumo.graficos };
  return { quando: plano.criado, j: { veredito, motivos: [...motivos.filter((m) => !m.startsWith('Os quadros')), ...soLeitura, ...ok], passos: j.passos, codigos: cod }, cargas: perceber(por) };
}
