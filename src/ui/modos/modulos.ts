/** De onde vem cada versão. Só é carregada quando aparece; as outras são buscadas com o app parado, para a troca ser na hora. */
import type { VNode } from 'preact';
import type { Versao } from './escolhas';

export interface Pacote { estilo: string; modulo: Partial<Record<Versao, () => VNode>> }
const PACOTES: Record<Versao, () => Promise<Pacote>> = {
  a1: () => import('./a'), a2: () => import('./a'), c1: () => import('./c'), c2: () => import('./c2'), d: () => import('./d'), e: () => import('./e'),
};
const prontos = new Map<Versao, Pacote>();
export const pronto = (v: Versao): Pacote | undefined => prontos.get(v);
export async function carregar(v: Versao): Promise<Pacote> { const p = await PACOTES[v](); prontos.set(v, p); return p; }
export const VERSOES = Object.keys(PACOTES) as Versao[];
