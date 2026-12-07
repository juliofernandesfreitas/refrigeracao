/** Montagem da entrada da Equalização a partir dos campos digitados (testável, sem interface). */
import type { EntradaEqualizacao } from '../core/equalizacao';
import type { Leituras } from '../core/diagnostico';
import { EXTRAS, OBRIGATORIOS, type Contexto, type Campos } from './leituras';
import { lerNumero } from './campos';

export type UnidadeCapacidade = 'kW' | 'btuh';

export interface Catalogo {
  unidade: UnidadeCapacidade;
  capCompressor: string; potencia: string;
  capEvaporador: string; dtEvaporador: string;
  capCondensador: string; dtCondensador: string;
  capExpansao: string;
  tEvapMin: string; tEvapMax: string; tCondMax: string;
}

export const CATALOGO_VAZIO: Catalogo = {
  unidade: 'kW', capCompressor: '', potencia: '', capEvaporador: '', dtEvaporador: '',
  capCondensador: '', dtCondensador: '', capExpansao: '', tEvapMin: '', tEvapMax: '', tCondMax: '',
};

const BTUH_POR_KW = 3412.14;

export function lerCatalogo(s: string | null): Catalogo {
  try {
    const o = s ? JSON.parse(s) : null;
    if (!o || typeof o !== 'object') return CATALOGO_VAZIO;
    const r = { ...CATALOGO_VAZIO };
    for (const k of Object.keys(CATALOGO_VAZIO) as (keyof Catalogo)[]) {
      if (typeof o[k] === 'string') (r as Record<string, string>)[k] = o[k];
    }
    if (o.unidade !== 'kW' && o.unidade !== 'btuh') r.unidade = 'kW';
    return r;
  } catch { return CATALOGO_VAZIO; }
}

/** Devolve null enquanto faltar uma das quatro leituras do manifold. A potência elétrica é sempre em kW. */
export function montarEntrada(ctx: Contexto, c: Campos, cat: Catalogo, auto: Campos = {}): EntradaEqualizacao | null {
  const num = (k: string) => lerNumero(c[k] || auto[k] || '');
  if (!OBRIGATORIOS.every((o) => num(o.k) !== undefined)) return null;
  const l: Leituras = {
    fluido: ctx.fluido, unidade: ctx.unidade, altitude: lerNumero(ctx.altitude) ?? 0, compressor: ctx.compressor,
    pBaixa: num('pBaixa')!, pAlta: num('pAlta')!, tSuccao: num('tSuccao')!, tLiquido: num('tLiquido')!,
  };
  for (const e of EXTRAS) (l as unknown as Record<string, number | undefined>)[e.k] = num(e.k);
  const kw = (s: string) => {
    const v = lerNumero(s);
    return v !== undefined && v > 0 ? (cat.unidade === 'btuh' ? v / BTUH_POR_KW : v) : undefined;
  };
  const trocador = (cap: string, dt: string) => {
    const k = kw(cap), d = lerNumero(dt);
    return k !== undefined && d !== undefined && d > 0 ? { kW: k, dtNominal: d } : undefined;
  };
  const e: EntradaEqualizacao = { leituras: l };
  const cc = kw(cat.capCompressor); if (cc !== undefined) e.capCompressor = cc;
  const pw = lerNumero(cat.potencia); if (pw !== undefined && pw > 0) e.potenciaCompressor = pw;
  const ev = trocador(cat.capEvaporador, cat.dtEvaporador); if (ev) e.capEvaporador = ev;
  const co = trocador(cat.capCondensador, cat.dtCondensador); if (co) e.capCondensador = co;
  const ex = kw(cat.capExpansao); if (ex !== undefined) e.capExpansao = ex;
  const env = { tEvapMin: lerNumero(cat.tEvapMin), tEvapMax: lerNumero(cat.tEvapMax), tCondMax: lerNumero(cat.tCondMax) };
  if (Object.values(env).some((v) => v !== undefined)) {
    e.envelope = {};
    for (const [k, v] of Object.entries(env)) if (v !== undefined) (e.envelope as Record<string, number>)[k] = v;
  }
  return e;
}
