/**
 * Tema da interface (cores e quantidade de texto de ajuda), guardado à parte da configuração técnica.
 * Só muda atributos no <html>: o CSS (estilo/tokens.css e estilo/clean.css) faz o resto.
 */
import { useEffect, useState } from 'preact/hooks';

export type Tema = 'auto' | 'claro' | 'escuro' | 'clean' | 'clean-escuro' | 'futuro' | 'new';

export interface OpcaoTema {
  id: Tema;
  nome: string;
  descricao: string;
}

export const TEMAS: readonly OpcaoTema[] = [
  { id: 'auto', nome: 'Automático', descricao: 'Segue o claro ou escuro do celular' },
  { id: 'claro', nome: 'Claro', descricao: 'Fundo claro, melhor no sol' },
  { id: 'escuro', nome: 'Escuro AMOLED', descricao: 'Preto puro, gasta menos bateria' },
  { id: 'clean', nome: 'Clean', descricao: 'Claro, sem textos de ajuda nem sombras' },
  { id: 'clean-escuro', nome: 'Clean escuro', descricao: 'Preto puro e só o essencial' },
  { id: 'futuro', nome: 'Futuro Neon', descricao: 'Ousado: vidro, brilho ciano e verde-água' },
  { id: 'new', nome: 'New', descricao: 'Modo campo: manômetros em arco, gráficos e barra flutuante' },
];

const CHAVE = 'refrigeracao.tema.v1';

export function lerTema(guardado: string | null): Tema {
  return TEMAS.some((t) => t.id === guardado) ? (guardado as Tema) : 'auto';
}

/** Atributos do <html> para cada tema: data-theme (cores) e data-visual (menos informação). */
export function atributosDoTema(t: Tema): { theme: 'light' | 'dark' | null; visual: 'clean' | 'futuro' | 'new' | null } {
  switch (t) {
    case 'claro': return { theme: 'light', visual: null };
    case 'escuro': return { theme: 'dark', visual: null };
    case 'clean': return { theme: 'light', visual: 'clean' };
    case 'clean-escuro': return { theme: 'dark', visual: 'clean' };
    case 'futuro': return { theme: 'dark', visual: 'futuro' };
    case 'new': return { theme: 'dark', visual: 'new' };
    default: return { theme: null, visual: null };
  }
}

function carregar(): Tema {
  try { return lerTema(localStorage.getItem(CHAVE)); } catch { return 'auto'; }
}

/** Tema aplicado agora (para as telas que mudam de estrutura no tema New). */
let aplicado: Tema = 'auto';
const ouvintes = new Set<(t: Tema) => void>();

export function aplicarTema(t: Tema): void {
  if (aplicado !== t) { aplicado = t; ouvintes.forEach((f) => f(t)); }
  const raiz = document.documentElement;
  const { theme, visual } = atributosDoTema(t);
  if (theme) raiz.dataset.theme = theme; else delete raiz.dataset.theme;
  if (visual) raiz.dataset.visual = visual; else delete raiz.dataset.visual;
  // Barra de status do celular acompanha o painel do topo.
  const cor = visual === 'new' ? '#090D13' : visual === 'futuro' ? '#05070F' : theme === 'dark' ? '#000000' : visual === 'clean' ? '#FFFFFF' : theme === 'light' ? '#0F2336' : null;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    if (!m.dataset.original) m.dataset.original = m.content;
    m.content = cor ?? m.dataset.original;
  });
}

// Aplica já ao carregar o módulo, antes da primeira pintura da tela.
if (typeof document !== 'undefined') aplicarTema(carregar());

export function useTema(): [Tema, (t: Tema) => void] {
  const [t, setT] = useState<Tema>(carregar);
  useEffect(() => {
    aplicarTema(t);
    try { localStorage.setItem(CHAVE, t); } catch { /* sem armazenamento: vale só até fechar */ }
  }, [t]);
  // Aplica já na troca: as telas do New leem o tema no mesmo quadro, sem piscar o desenho antigo.
  return [t, (n: Tema) => { aplicarTema(n); setT(n); }];
}

/** O tema New está ligado? Muda junto com a troca de tema (as telas do New têm outra estrutura). */
export function ehNew(): boolean { return aplicado === 'new'; }

export function useNew(): boolean {
  const [n, setN] = useState(ehNew);
  useEffect(() => {
    const f = (t: Tema) => setN(t === 'new');
    ouvintes.add(f);
    setN(ehNew());
    return () => { ouvintes.delete(f); };
  }, []);
  return n;
}
