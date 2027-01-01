/**
 * Coleta da conferência: junta a corrente do alicate e as leituras do manifold a cada 5 s, com qualquer tela aberta,
 * e guarda no aparelho para não perder se o app fechar.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Amostra } from '../../core/adega/ciclos';
import type { LeituraElitech } from '../../bluetooth/elitech';
import { ouvirSituacaoAlicate } from '../AlicateBluetooth';
import { ouvirManifold, situacaoManifold } from '../ManifoldBluetooth';

const CHAVE = 'refrigeracao.coletaAdega.v1';
const PASSO_S = 5;
/** 12 horas. */
const MAXIMO = (12 * 3600) / PASSO_S;
/** Leitura do manifold mais velha que isto não vale. */
const VELHA_MS = 10_000;

export interface Coleta { inicio: number; ativa: boolean; amostras: Amostra[] }

export function lerColeta(txt: string | null): Coleta | null {
  try {
    const x = JSON.parse(txt ?? 'null') as Coleta | null;
    if (!x || typeof x.inicio !== 'number' || !Array.isArray(x.amostras)) return null;
    return { inicio: x.inicio, ativa: !!x.ativa, amostras: x.amostras.filter((a) => Array.isArray(a) && a.length === 5 && typeof a[0] === 'number') };
  } catch { return null; }
}

let coleta: Coleta | null = (() => { try { return lerColeta(localStorage.getItem(CHAVE)); } catch { return null; } })();
const ouvintes = new Set<() => void>();
let parar: (() => void) | null = null;
let gravado = 0;

function gravar() {
  gravado = Date.now();
  try { if (coleta) localStorage.setItem(CHAVE, JSON.stringify(coleta)); else localStorage.removeItem(CHAVE); } catch { /* sem espaço: segue na memória */ }
}
const avisar = () => ouvintes.forEach((f) => f());

function ligar() {
  if (parar) return;
  let manifold: { l: LeituraElitech; t: number } | null = null;
  const guardar = (s: ReturnType<typeof situacaoManifold>) => { if (s.estado === 'lendo' && s.leitura) manifold = { l: s.leitura, t: s.quando ?? Date.now() }; };
  guardar(situacaoManifold());
  const fimManifold = ouvirManifold(guardar);
  const fimAlicate = ouvirSituacaoAlicate((s, _e, trocando) => {
    const l = s.leitura;
    if (!coleta?.ativa || trocando || s.estado !== 'lendo' || !l || l.funcao !== 'aac' || l.valor === null || l.hold || l.inrush || l.min || l.max || l.rel) return;
    const agora = Date.now(), t = Math.round((agora - coleta.inicio) / 1000);
    const ultima = coleta.amostras[coleta.amostras.length - 1];
    if (ultima && t - ultima[0] < PASSO_S) return;
    const m = manifold && agora - manifold.t < VELHA_MS ? manifold.l : null;
    coleta = { ...coleta, amostras: [...coleta.amostras, [t, l.valor, m?.pBaixa ?? null, m?.pAlta ?? null, m?.tAlta ?? null]] };
    if (coleta.amostras.length >= MAXIMO) { pararColeta(); return; }
    if (agora - gravado > 60_000) gravar();
    avisar();
  });
  parar = () => { fimManifold(); fimAlicate(); parar = null; };
}

export function comecarColeta(): void { coleta = { inicio: Date.now(), ativa: true, amostras: [] }; gravar(); ligar(); avisar(); }
export function pararColeta(): void { parar?.(); if (coleta) coleta = { ...coleta, ativa: false }; gravar(); avisar(); }
export function apagarColeta(): void { parar?.(); coleta = null; gravar(); avisar(); }

export function useColeta(): Coleta | null {
  const [, mudar] = useState(0);
  useEffect(() => {
    const f = () => mudar((n) => n + 1);
    ouvintes.add(f);
    if (coleta?.ativa) ligar();
    return () => { ouvintes.delete(f); };
  }, []);
  return coleta;
}
