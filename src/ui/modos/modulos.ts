/** De onde vem cada versão. Só é carregada quando aparece; as outras são buscadas com o app parado, para a troca ser na hora. */
import type { ComponentType, VNode } from 'preact';
import type { Janela } from './base';
import type { Versao } from './escolhas';

/** Navegação do modo nas outras telas do app: a mesma da tela inicial dele. `onde` é o lugar da função aberta (posição da chave, peça, etapa ou mesa). */
export interface PropsNavegacao { onde: string | null; /** Volta à tela do modo, já com o lugar escolhido. */ ir: () => void; abrir: (j: Janela) => void }
export interface Navegacao { /** Fica embaixo do título (as mesas da Engenharia). */ Topo?: ComponentType<PropsNavegacao>; Pe: ComponentType<PropsNavegacao> }
export interface Pacote { estilo: string; modulo: Partial<Record<Versao, () => VNode>>; navegacao: Partial<Record<Versao, Navegacao>> }
const PACOTES: Record<Versao, () => Promise<Pacote>> = {
  a1: () => import('./a'), a2: () => import('./a'), c1: () => import('./c'), c2: () => import('./c2'), d: () => import('./d'), e: () => import('./e'),
  h: () => import('./h'), i1: () => import('./i'), i2: () => import('./i'),
};
const prontos = new Map<Versao, Pacote>();
export const pronto = (v: Versao): Pacote | undefined => prontos.get(v);
export async function carregar(v: Versao): Promise<Pacote> { const p = await PACOTES[v](); prontos.set(v, p); return p; }
export const VERSOES = Object.keys(PACOTES) as Versao[];
/** A câmara 3D só vem quando a pessoa abre: é a maior e pouca gente troca para ela no meio do serviço. */
export const SO_QUANDO_PEDIDA: readonly Versao[] = ['h'];
