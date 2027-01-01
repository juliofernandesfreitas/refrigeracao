/**
 * Tema Modos: o que a pessoa escolheu (modo, versão, identidade e animação). Fica guardado no celular e entra no backup,
 * como as outras preferências. Aqui não há desenho nem conta.
 */
import { useEffect, useState } from 'preact/hooks';

export type IdModo = 'inst' | 'sup' | 'aten' | 'eng' | 'foco';
export type Versao = 'a1' | 'a2' | 'c1' | 'c2' | 'h' | 'd' | 'e' | 'i1' | 'i2';
export type Identidade = 'uni' | 'propria';
export type Movimento = 'economico' | 'continuo';

export interface InfoModo { id: IdModo; nome: string; para: string; versoes: readonly { id: Versao; nome: string }[] }
/** Os modos do aplicativo. Outra versão do estudo (docs/redesign-visual) entra com uma linha aqui e uma em `modulos.ts`. */
export const MODOS: readonly InfoModo[] = [
  { id: 'inst', nome: 'Instrumentação', para: 'Ler pressões e saturação como num manifold', versoes: [{ id: 'a1', nome: 'Analógico' }, { id: 'a2', nome: 'Digital' }] },
  { id: 'sup', nome: 'Supervisório', para: 'Achar cada medida no lugar da instalação', versoes: [{ id: 'c2', nome: 'Avançado' }, { id: 'c1', nome: 'Clássico' }, { id: 'h', nome: '3D' }] },
  { id: 'aten', nome: 'Atendimento', para: 'Seguir a visita, da chegada ao registro', versoes: [{ id: 'd', nome: 'Visita' }] },
  { id: 'eng', nome: 'Engenharia', para: 'Todos os indicadores na mesma mesa', versoes: [{ id: 'e', nome: 'Central' }] },
  { id: 'foco', nome: 'Foco', para: 'Uma medida por vez, para ler de longe', versoes: [{ id: 'i2', nome: 'Grande' }, { id: 'i1', nome: 'Mínimo' }] },
];
export const IDENTIDADES: readonly { id: Identidade; nome: string }[] = [{ id: 'uni', nome: 'Unificada' }, { id: 'propria', nome: 'De cada modo' }];
export const MOVIMENTOS: readonly { id: Movimento; nome: string }[] = [{ id: 'economico', nome: 'Econômica' }, { id: 'continuo', nome: 'Contínua' }];

export interface Escolhas { modo: IdModo; versao: Partial<Record<IdModo, Versao>>; identidade: Identidade; movimento: Movimento }
export const ESCOLHAS_PADRAO: Escolhas = { modo: 'inst', versao: {}, identidade: 'uni', movimento: 'economico' };
export const CHAVE_MODOS = 'refrigeracao.modos.v1';

/** Lê o que foi guardado, trocando pelo padrão o que não existir nesta versão do app. */
export function lerEscolhas(guardado: string | null): Escolhas {
  let b: Partial<Record<keyof Escolhas, unknown>> = {};
  try { const x = JSON.parse(guardado ?? '{}') as unknown; if (x && typeof x === 'object') b = x as typeof b; } catch { /* guardado estragado: fica o padrão */ }
  const versao: Escolhas['versao'] = {};
  const v = (b.versao && typeof b.versao === 'object' ? b.versao : {}) as Record<string, unknown>;
  for (const m of MODOS) { const x = m.versoes.find((y) => y.id === v[m.id]); if (x) versao[m.id] = x.id; }
  return {
    modo: MODOS.find((m) => m.id === b.modo)?.id ?? ESCOLHAS_PADRAO.modo, versao,
    identidade: IDENTIDADES.find((i) => i.id === b.identidade)?.id ?? ESCOLHAS_PADRAO.identidade,
    movimento: MOVIMENTOS.find((i) => i.id === b.movimento)?.id ?? ESCOLHAS_PADRAO.movimento,
  };
}
export const modoAtual = (e: Escolhas): InfoModo => MODOS.find((m) => m.id === e.modo) ?? MODOS[0];
export const versaoAtual = (e: Escolhas): Versao => { const m = modoAtual(e); return e.versao[m.id] ?? m.versoes[0].id; };

let atual: Escolhas = (() => { try { return lerEscolhas(localStorage.getItem(CHAVE_MODOS)); } catch { return ESCOLHAS_PADRAO; } })();
const ouvintes = new Set<() => void>();
export const escolhasDosModos = (): Escolhas => atual;

/** Marca o <html> com o modo e a identidade, para as telas comuns (Medir, Ferramentas…) usarem as mesmas cores. */
export function marcarModo(ligado: boolean): void {
  const r = document.documentElement;
  if (ligado) { r.dataset.modos = atual.modo; r.dataset.identidade = atual.identidade; r.dataset.versao = versaoAtual(atual); } else { delete r.dataset.modos; delete r.dataset.identidade; delete r.dataset.versao; }
}
export function escolher(m: Partial<Escolhas>): void {
  atual = { ...atual, ...m };
  try { localStorage.setItem(CHAVE_MODOS, JSON.stringify(atual)); } catch { /* sem armazenamento: vale só até fechar */ }
  if (typeof document !== 'undefined' && document.documentElement.dataset.modos) marcarModo(true);
  ouvintes.forEach((f) => f());
}
export function useEscolhas(): [Escolhas, (m: Partial<Escolhas>) => void] {
  const [, r] = useState(0);
  useEffect(() => { const f = () => r((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  return [atual, escolher];
}
