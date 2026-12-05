/**
 * Cabeçalho das telas com contexto (Diagnóstico, P×T, Estática): fixo ou rolável, e quais indicadores aparecem.
 * Guardado à parte da configuração técnica, na chave 'refrigeracao.cabecalho.v1'.
 */
import { useEffect, useState } from 'preact/hooks';

export type IdItemCabecalho = 'fluido' | 'sistema' | 'unidade' | 'altitude';

export const ITENS_CABECALHO: readonly { id: IdItemCabecalho; nome: string; descricao: string }[] = [
  { id: 'fluido', nome: 'Fluido refrigerante', descricao: 'Ex.: R410A' },
  { id: 'sistema', nome: 'Sistema', descricao: 'Tipo de equipamento (só no Diagnóstico)' },
  { id: 'unidade', nome: 'Unidade de pressão', descricao: 'psig, bar, kPa…' },
  { id: 'altitude', nome: 'Altitude', descricao: 'Pelo GPS ou digitada' },
];

export interface Cabecalho {
  /** true: o cabeçalho fica travado no topo; false: rola junto com a tela. */
  fixo: boolean;
  /** Indicadores visíveis, na ordem em que aparecem. */
  itens: IdItemCabecalho[];
}

export const CABECALHO_PADRAO: Cabecalho = { fixo: true, itens: ITENS_CABECALHO.map((i) => i.id) };

const CHAVE = 'refrigeracao.cabecalho.v1';

/** Lê o que foi guardado, descartando item desconhecido ou repetido. Lista vazia é válida: o título da tela sempre fica. */
export function lerCabecalho(guardado: string | null): Cabecalho {
  let bruto: unknown = null;
  try { bruto = guardado ? JSON.parse(guardado) : null; } catch { bruto = null; }
  const b = (bruto && typeof bruto === 'object' ? bruto : {}) as { fixo?: unknown; itens?: unknown };
  const fixo = typeof b.fixo === 'boolean' ? b.fixo : CABECALHO_PADRAO.fixo;
  if (!Array.isArray(b.itens)) return { fixo, itens: [...CABECALHO_PADRAO.itens] };
  const itens: IdItemCabecalho[] = [];
  for (const id of b.itens) {
    if (ITENS_CABECALHO.some((i) => i.id === id) && !itens.includes(id as IdItemCabecalho)) itens.push(id as IdItemCabecalho);
  }
  return { fixo, itens: ITENS_CABECALHO.map((i) => i.id).filter((id) => itens.includes(id)) };
}

/** Liga ou desliga um indicador, mantendo a ordem de sempre. */
export function alternarItem(lista: readonly IdItemCabecalho[], id: IdItemCabecalho): IdItemCabecalho[] {
  const liga = !lista.includes(id);
  return ITENS_CABECALHO.map((i) => i.id).filter((x) => (x === id ? liga : lista.includes(x)));
}

function carregar(): Cabecalho {
  try { return lerCabecalho(localStorage.getItem(CHAVE)); } catch { return lerCabecalho(null); }
}

export function useCabecalho(): [Cabecalho, (m: Partial<Cabecalho>) => void] {
  const [c, setC] = useState<Cabecalho>(carregar);
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(c)); } catch { /* sem armazenamento: vale só até fechar */ }
  }, [c]);
  return [c, (m) => setC((atual) => ({ ...atual, ...m }))];
}
