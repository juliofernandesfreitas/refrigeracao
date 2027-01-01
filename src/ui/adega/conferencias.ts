/** O que fica guardado da conferência: as condições digitadas e a lista de conferências feitas. */
import type { Conferencia } from '../../core/adega/conferencia';

export const CHAVE_CONDICOES = 'refrigeracao.conferenciaAdega.condicoes.v1';
export const CHAVE_CONFERENCIAS = 'refrigeracao.conferenciasAdega.v1';

export interface Condicoes { compressorId: string; capFabricante: string; ti: string; sala: string; salaUr: string; rua: string; sol: string }
export const CONDICOES_VAZIAS: Condicoes = { compressorId: '', capFabricante: '', ti: '', sala: '', salaUr: '', rua: '', sol: '' };

const ler = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const gravar = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } };

export function lerCondicoes(): Condicoes {
  const x = ler(CHAVE_CONDICOES) as Record<string, unknown> | null;
  return Object.fromEntries(Object.keys(CONDICOES_VAZIAS).map((k) => [k, typeof x?.[k] === 'string' ? x[k] : ''])) as unknown as Condicoes;
}
export const gravarCondicoes = (c: Condicoes) => gravar(CHAVE_CONDICOES, c);

export function lerConferencias(): Conferencia[] {
  const x = ler(CHAVE_CONFERENCIAS);
  return Array.isArray(x) ? x.filter((c): c is Conferencia => !!c && typeof c.id === 'string' && c.medida_W > 0 && c.calculada_W > 0) : [];
}
export const gravarConferencias = (l: Conferencia[]) => gravar(CHAVE_CONFERENCIAS, l);
