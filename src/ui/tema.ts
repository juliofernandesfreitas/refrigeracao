/**
 * Tema da interface (cores e quantidade de texto de ajuda), guardado à parte da configuração técnica.
 * Só muda atributos no <html>: o CSS (estilo/tokens.css e estilo/clean.css) faz o resto.
 */
import { useEffect, useState } from 'preact/hooks';

export type Tema = 'auto' | 'claro' | 'escuro' | 'clean' | 'clean-escuro' | 'futuro' | 'new' | 'manifold';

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
  { id: 'manifold', nome: 'Manifold', descricao: 'Quatro abas embaixo: Início, Medir, Ferramentas e Serviços' },
];

/** O Manifold é um tema só, com versão clara e escura; "auto" segue o celular. */
export type Luz = 'auto' | 'claro' | 'escuro';
export const LUZES: readonly { id: Luz; nome: string }[] = [
  { id: 'auto', nome: 'Automático' },
  { id: 'claro', nome: 'Claro' },
  { id: 'escuro', nome: 'Escuro' },
];

const CHAVE = 'refrigeracao.tema.v1';
const CHAVE_LUZ = 'refrigeracao.manifold-luz.v1';

export function lerTema(guardado: string | null): Tema {
  return TEMAS.some((t) => t.id === guardado) ? (guardado as Tema) : 'auto';
}

export function lerLuz(guardado: string | null): Luz {
  return LUZES.some((l) => l.id === guardado) ? (guardado as Luz) : 'auto';
}

/** Atributos do <html> para cada tema: data-theme (cores) e data-visual (menos informação). `luz` só vale no Manifold. */
export function atributosDoTema(t: Tema, luz: Luz = 'auto'): { theme: 'light' | 'dark' | null; visual: 'clean' | 'futuro' | 'new' | 'manifold' | null } {
  switch (t) {
    case 'claro': return { theme: 'light', visual: null };
    case 'escuro': return { theme: 'dark', visual: null };
    case 'clean': return { theme: 'light', visual: 'clean' };
    case 'clean-escuro': return { theme: 'dark', visual: 'clean' };
    case 'futuro': return { theme: 'dark', visual: 'futuro' };
    case 'new': return { theme: 'dark', visual: 'new' };
    case 'manifold': return { theme: luz === 'claro' ? 'light' : luz === 'escuro' ? 'dark' : null, visual: 'manifold' };
    default: return { theme: null, visual: null };
  }
}

function carregar(): Tema {
  try { return lerTema(localStorage.getItem(CHAVE)); } catch { return 'auto'; }
}

function carregarLuz(): Luz {
  try { return lerLuz(localStorage.getItem(CHAVE_LUZ)); } catch { return 'auto'; }
}

/** Tema aplicado agora (para as telas que mudam de estrutura no tema New). */
let aplicado: Tema = 'auto';
const ouvintes = new Set<(t: Tema) => void>();

export function aplicarTema(t: Tema): void {
  if (aplicado !== t) { aplicado = t; ouvintes.forEach((f) => f(t)); }
  const raiz = document.documentElement;
  const { theme, visual } = atributosDoTema(t, carregarLuz());
  if (theme) raiz.dataset.theme = theme; else delete raiz.dataset.theme;
  if (visual) raiz.dataset.visual = visual; else delete raiz.dataset.visual;
  // Barra de status do celular acompanha o painel do topo.
  const cor = visual === 'new' ? '#090D13' : visual === 'futuro' ? '#05070F' : theme === 'dark' ? '#000000' : visual === 'clean' ? '#FFFFFF' : theme === 'light' ? '#0F2336' : null;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    if (!m.dataset.original) m.dataset.original = m.content;
    // Manifold: o topo é da cor do fundo; no automático cada <meta> já vale para o seu lado (claro ou escuro).
    const doManifold = visual === 'manifold' ? ((theme ?? (m.media.includes('dark') ? 'dark' : 'light')) === 'dark' ? '#000000' : '#FFFFFF') : null;
    m.content = doManifold ?? cor ?? m.dataset.original;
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

/** Claro, escuro ou automático do tema Manifold. */
export function useLuz(): [Luz, (l: Luz) => void] {
  const [l, setL] = useState<Luz>(carregarLuz);
  return [l, (n) => {
    try { localStorage.setItem(CHAVE_LUZ, n); } catch { /* sem armazenamento: fica no automático */ }
    aplicarTema(aplicado);
    setL(n);
  }];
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
