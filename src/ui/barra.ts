/**
 * Barra de atalhos (a barra de baixo): estilo da animação e quais telas aparecem nela.
 * Fica guardada à parte da configuração técnica; "Mais" é fixo no fim para nunca sumir o caminho
 * de volta às configurações.
 */
import { useEffect, useState } from 'preact/hooks';
import type { NomeIcone } from './comp/Icone';

export type EstiloBarra = 'flutuante' | 'classica' | 'lampada' | 'bolha' | 'preencher';

export const ESTILOS_BARRA: readonly { id: EstiloBarra; nome: string; descricao: string }[] = [
  { id: 'flutuante', nome: 'Flutuante', descricao: 'Barra solta, cada atalho de uma cor e brilho no escolhido' },
  { id: 'lampada', nome: 'Lâmpada', descricao: 'Uma luz desliza e ilumina o atalho escolhido' },
  { id: 'bolha', nome: 'Bolha', descricao: 'O atalho escolhido sobe numa bolinha' },
  { id: 'preencher', nome: 'Preencher', descricao: 'O atalho escolhido se enche de cor' },
  { id: 'classica', nome: 'Simples', descricao: 'Sem animação, como antes' },
];

export type IdAtalho = 'diag' | 'pt' | 'estatica' | 'linha' | 'vet' | 'faixas' | 'agenda' | 'vacuo';

export interface Atalho {
  id: IdAtalho;
  /** Nome curto, embaixo do ícone. */
  nome: string;
  /** Título no topo da tela. */
  titulo: string;
  icone: NomeIcone;
  /** Explicação na lista de escolha. */
  descricao: string;
  /** Cor do atalho no estilo Flutuante (sem vermelho, que no app é o lado de alta). */
  cor: string;
}

export const ATALHOS: readonly Atalho[] = [
  { id: 'diag', nome: 'Diagnóstico', titulo: 'Diagnóstico', icone: 'diagnostico', descricao: 'Leituras, SA, SR e resultado', cor: '#2F7BF6' },
  { id: 'pt', nome: 'P×T', titulo: 'Tabela P×T', icone: 'tabela', descricao: 'Pressão e temperatura de saturação', cor: '#0FA67A' },
  { id: 'estatica', nome: 'Estática', titulo: 'Pressão estática', icone: 'estatica', descricao: 'Pressão com o sistema parado', cor: '#E8930C' },
  { id: 'linha', nome: 'Linha', titulo: 'SR na entrada da válvula', icone: 'subida', descricao: 'SR perdido na subida da linha de líquido', cor: '#8B5CF6' },
  { id: 'vet', nome: 'VET', titulo: 'Válvula de expansão (VET)', icone: 'valvula', descricao: 'Teste do bulbo, ajuste e instalação', cor: '#E0479E' },
  { id: 'faixas', nome: 'Faixas', titulo: 'Faixas de referência', icone: 'ajustes', descricao: 'SA, SR, DTD e CTOA de cada sistema', cor: '#0EA5C6' },
  { id: 'agenda', nome: 'Agenda', titulo: 'Agenda do dia', icone: 'agenda', descricao: 'Visitas do dia, rota e tempo de cada serviço', cor: '#14A44D' },
  { id: 'vacuo', nome: 'Vácuo', titulo: 'Vácuo e estanqueidade', icone: 'cronometro', descricao: 'Nitrogênio, vácuo em mícrons e decaimento', cor: '#2563EB' },
];

/** Quantos atalhos cabem antes do "Mais" (5 lugares no total). */
export const MAX_ATALHOS = 4;

export interface Barra {
  estilo: EstiloBarra;
  atalhos: IdAtalho[];
}

/** Cor do "Mais" no estilo Flutuante. */
export const COR_MAIS = '#64748B';

export const BARRA_PADRAO: Barra = { estilo: 'flutuante', atalhos: ['diag', 'pt', 'estatica'] };

const CHAVE = 'refrigeracao.barra.v1';

/** Lê o que foi guardado, descartando estilo ou atalho desconhecido, repetido ou a mais. */
export function lerBarra(guardado: string | null): Barra {
  let bruto: unknown = null;
  try { bruto = guardado ? JSON.parse(guardado) : null; } catch { bruto = null; }
  const b = (bruto && typeof bruto === 'object' ? bruto : {}) as { estilo?: unknown; atalhos?: unknown };
  const estilo = ESTILOS_BARRA.some((e) => e.id === b.estilo) ? (b.estilo as EstiloBarra) : BARRA_PADRAO.estilo;
  const lista = Array.isArray(b.atalhos) ? b.atalhos : [];
  const atalhos: IdAtalho[] = [];
  for (const id of lista) {
    if (ATALHOS.some((a) => a.id === id) && !atalhos.includes(id as IdAtalho) && atalhos.length < MAX_ATALHOS) atalhos.push(id as IdAtalho);
  }
  return { estilo, atalhos: atalhos.length ? atalhos : [...BARRA_PADRAO.atalhos] };
}

export function atalho(id: IdAtalho): Atalho {
  return ATALHOS.find((a) => a.id === id)!;
}

/** Liga ou desliga um atalho (sempre fica pelo menos um, e no máximo MAX_ATALHOS). */
export function alternarAtalho(lista: readonly IdAtalho[], id: IdAtalho): IdAtalho[] {
  if (lista.includes(id)) return lista.length > 1 ? lista.filter((x) => x !== id) : [...lista];
  return lista.length < MAX_ATALHOS ? [...lista, id] : [...lista];
}

/** Move um atalho uma posição para a esquerda (-1) ou para a direita (+1) na barra. */
export function moverAtalho(lista: readonly IdAtalho[], id: IdAtalho, passo: -1 | 1): IdAtalho[] {
  const i = lista.indexOf(id);
  const j = i + passo;
  if (i < 0 || j < 0 || j >= lista.length) return [...lista];
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  return nova;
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
