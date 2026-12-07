/**
 * Barra de baixo: cinco abas fixas (Diagnóstico, Consulta, Aparelhos, Serviço e Ajustes) e o estilo da animação.
 * Fica guardada à parte da configuração técnica.
 */
import { useEffect, useState } from 'preact/hooks';
import type { NomeIcone } from './comp/Icone';

export type EstiloBarra = 'flutuante' | 'classica' | 'lampada' | 'bolha' | 'preencher';

export const ESTILOS_BARRA: readonly { id: EstiloBarra; nome: string; descricao: string }[] = [
  { id: 'flutuante', nome: 'Flutuante', descricao: 'Barra solta, cada aba de uma cor e brilho na escolhida' },
  { id: 'lampada', nome: 'Lâmpada', descricao: 'Uma luz desliza e ilumina a aba escolhida' },
  { id: 'bolha', nome: 'Bolha', descricao: 'A aba escolhida sobe numa bolinha' },
  { id: 'preencher', nome: 'Preencher', descricao: 'A aba escolhida se enche de cor' },
  { id: 'classica', nome: 'Simples', descricao: 'Sem animação, como antes' },
];

export type IdAba = 'diag' | 'consulta' | 'aparelhos' | 'servico' | 'ajustes';

export interface Aba {
  id: IdAba;
  /** Nome curto, embaixo do ícone. */
  nome: string;
  /** Título no topo da tela. */
  titulo: string;
  icone: NomeIcone;
  /** Cor da aba no estilo Flutuante (sem vermelho, que no app é o lado de alta). */
  cor: string;
}

/** As cinco abas fixas da barra de baixo, sempre nesta ordem. */
export const ABAS: readonly Aba[] = [
  { id: 'diag', nome: 'Diagnóstico', titulo: 'Diagnóstico', icone: 'diagnostico', cor: '#2F7BF6' },
  { id: 'consulta', nome: 'Consulta', titulo: 'Consulta', icone: 'tabela', cor: '#0FA67A' },
  { id: 'aparelhos', nome: 'Aparelhos', titulo: 'Aparelhos', icone: 'bluetooth', cor: '#8B5CF6' },
  { id: 'servico', nome: 'Serviço', titulo: 'Serviço', icone: 'agenda', cor: '#E8930C' },
  { id: 'ajustes', nome: 'Ajustes', titulo: 'Ajustes', icone: 'mais', cor: '#64748B' },
];

export function aba(id: IdAba): Aba {
  return ABAS.find((a) => a.id === id)!;
}

/** A barra é fixa: só o estilo da animação é escolha do usuário. */
export interface Barra {
  estilo: EstiloBarra;
}

export const BARRA_PADRAO: Barra = { estilo: 'flutuante' };

const CHAVE = 'refrigeracao.barra.v1';

/** Lê o que foi guardado: só o estilo vale (a lista de atalhos das versões antigas é ignorada). */
export function lerBarra(guardado: string | null): Barra {
  let bruto: unknown = null;
  try { bruto = guardado ? JSON.parse(guardado) : null; } catch { bruto = null; }
  const b = (bruto && typeof bruto === 'object' ? bruto : {}) as { estilo?: unknown };
  const estilo = ESTILOS_BARRA.some((e) => e.id === b.estilo) ? (b.estilo as EstiloBarra) : BARRA_PADRAO.estilo;
  return { estilo };
}

function carregar(): Barra {
  try { return lerBarra(localStorage.getItem(CHAVE)); } catch { return lerBarra(null); }
}

export function useBarra(): [Barra, (m: Partial<Barra>) => void] {
  const [b, setB] = useState<Barra>(carregar);
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(b)); } catch { /* sem armazenamento: vale só até fechar */ }
  }, [b]);
  return [b, (m) => setB((atual) => ({ ...atual, ...m }))];
}
