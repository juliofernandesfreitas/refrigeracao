/**
 * Tema da interface (cores e quantidade de texto de ajuda), guardado à parte da configuração técnica.
 * Só muda atributos no <html>: o CSS (estilo/tokens.css e estilo/clean.css) faz o resto.
 */
import { useEffect, useState } from 'preact/hooks';
import { escolhasDosModos, marcarModo, modoAtual } from './modos/escolhas';

export type Tema = 'auto' | 'claro' | 'escuro' | 'clean' | 'clean-escuro' | 'futuro' | 'new' | 'manifold' | 'hud-ciclo' | 'hud-arco' | 'hud-painel' | 'modos';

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
  // Visual da Central do PC. Os ids ficam guardados no celular: para trocar o nome, mude só o `nome`.
  { id: 'hud-ciclo', nome: 'Circuito', descricao: 'Visual da Central do PC: o desenho do ciclo com as leituras' },
  { id: 'hud-arco', nome: 'Telemetria', descricao: 'Visual da Central do PC: mostradores em arco e gráfico na tela inicial' },
  { id: 'hud-painel', nome: 'Cabine', descricao: 'Visual da Central do PC: pressões grandes, instrumentos e atalhos' },
  // Cinco experiências de medir na mesma tela inicial (src/ui/modos). O resto do app é o do Manifold.
  { id: 'modos', nome: 'Modos', descricao: 'Instrumentação, Supervisório, Atendimento, Engenharia e Foco, com troca na hora' },
];

/** Qual das três telas iniciais do visual da Central do PC; null nos outros temas. */
export type Hud = 'ciclo' | 'arco' | 'painel';
export const hudDoTema = (t: Tema): Hud | null => (t === 'hud-ciclo' ? 'ciclo' : t === 'hud-arco' ? 'arco' : t === 'hud-painel' ? 'painel' : null);

/** Temas com a organização em abas do Manifold (src/ui/manifold/Casca.tsx). */
export const usaCasca = (t: Tema): boolean => t === 'manifold' || t === 'modos' || hudDoTema(t) !== null;

/** O Manifold é um tema só, com versão clara e escura; "auto" segue o celular. */
export type Luz = 'auto' | 'claro' | 'escuro';
export const LUZES: readonly { id: Luz; nome: string }[] = [
  { id: 'auto', nome: 'Automático' },
  { id: 'claro', nome: 'Claro' },
  { id: 'escuro', nome: 'Escuro' },
];

const CHAVE = 'refrigeracao.tema.v1';
const CHAVE_LUZ = 'refrigeracao.manifold-luz.v1';
const CHAVE_LUZ_HUD = 'refrigeracao.hud-luz.v1';

export function lerTema(guardado: string | null): Tema {
  return TEMAS.some((t) => t.id === guardado) ? (guardado as Tema) : 'auto';
}

export function lerLuz(guardado: string | null): Luz {
  return LUZES.some((l) => l.id === guardado) ? (guardado as Luz) : 'auto';
}

/** Atributos do <html> para cada tema: data-theme (cores) e data-visual (menos informação). `luz` só vale no Manifold. */
export function atributosDoTema(t: Tema, luz: Luz = 'auto'): { theme: 'light' | 'dark' | null; visual: 'clean' | 'futuro' | 'new' | 'manifold' | 'modos' | null } {
  switch (t) {
    case 'claro': return { theme: 'light', visual: null };
    case 'escuro': return { theme: 'dark', visual: null };
    case 'clean': return { theme: 'light', visual: 'clean' };
    case 'clean-escuro': return { theme: 'dark', visual: 'clean' };
    case 'futuro': return { theme: 'dark', visual: 'futuro' };
    case 'new': return { theme: 'dark', visual: 'new' };
    case 'modos': return { ...atributosDoTema('manifold', luz), visual: 'modos' };
    case 'manifold': case 'hud-ciclo': case 'hud-arco': case 'hud-painel': return { theme: luz === 'claro' ? 'light' : luz === 'escuro' ? 'dark' : null, visual: 'manifold' };
    default: return { theme: null, visual: null };
  }
}

function carregar(): Tema {
  try { return lerTema(localStorage.getItem(CHAVE)); } catch { return 'auto'; }
}

/** Os temas da Central nascem no escuro, como ela; o Manifold segue o celular. A escolha de cada um é guardada à parte. */
function carregarLuz(t: Tema): Luz {
  const hud = hudDoTema(t) !== null;
  try {
    const guardado = localStorage.getItem(hud ? CHAVE_LUZ_HUD : CHAVE_LUZ);
    return hud && guardado === null ? 'escuro' : lerLuz(guardado);
  } catch { return hud ? 'escuro' : 'auto'; }
}

/** Tema aplicado agora (para as telas que mudam de estrutura no tema New). */
let aplicado: Tema = 'auto';
const ouvintes = new Set<(t: Tema) => void>();

export function aplicarTema(t: Tema): void {
  if (aplicado !== t) { aplicado = t; ouvintes.forEach((f) => f(t)); }
  const raiz = document.documentElement;
  const { theme, visual } = atributosDoTema(t, carregarLuz(t));
  const hud = hudDoTema(t);
  if (hud) raiz.dataset.hud = hud; else delete raiz.dataset.hud;
  if (theme) raiz.dataset.theme = theme; else delete raiz.dataset.theme;
  if (visual) raiz.dataset.visual = visual; else delete raiz.dataset.visual;
  marcarModo(t === 'modos');
  // Barra de status do celular acompanha o painel do topo.
  const cor = visual === 'new' ? '#090D13' : visual === 'futuro' ? '#05070F' : theme === 'dark' ? '#000000' : visual === 'clean' ? '#FFFFFF' : theme === 'light' ? '#0F2336' : null;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    if (!m.dataset.original) m.dataset.original = m.content;
    // Manifold: o topo é da cor do fundo; no automático cada <meta> já vale para o seu lado (claro ou escuro).
    const doManifold = visual === 'manifold' || visual === 'modos' ? ((theme ?? (m.media.includes('dark') ? 'dark' : 'light')) === 'dark' ? '#000000' : '#FFFFFF') : null;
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

/** Nome para mostrar em Ajustes: no tema Modos, é o do modo escolhido. */
export const nomeDoTema = (t: Tema): string => (t === 'modos' ? modoAtual(escolhasDosModos()).nome : TEMAS.find((x) => x.id === t)?.nome ?? '');

/** Quem depende do claro ou escuro sem ser a tela que o troca. */
const ouvintesLuz = new Set<() => void>();

/** Claro, escuro ou automático do tema em uso (Manifold e os da Central). */
export function useLuz(): [Luz, (l: Luz) => void] {
  const [, redesenhar] = useState(0);
  return [carregarLuz(aplicado), (n) => {
    try { localStorage.setItem(hudDoTema(aplicado) ? CHAVE_LUZ_HUD : CHAVE_LUZ, n); } catch { /* sem armazenamento: fica no automático */ }
    aplicarTema(aplicado);
    redesenhar((x) => x + 1);
    ouvintesLuz.forEach((f) => f());
  }];
}

const escuroDoCelular = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
/** Claro ou escuro que está valendo agora, já com o automático resolvido pelo celular. */
export function useLuzResolvida(): 'claro' | 'escuro' {
  const [luz] = useLuz(), [cel, setCel] = useState(escuroDoCelular), [, r] = useState(0);
  useEffect(() => {
    const q = matchMedia('(prefers-color-scheme: dark)'), f = () => setCel(q.matches), g = () => r((x) => x + 1);
    q.addEventListener('change', f); ouvintesLuz.add(g);
    return () => { q.removeEventListener('change', f); ouvintesLuz.delete(g); };
  }, []);
  return luz === 'auto' ? (cel ? 'escuro' : 'claro') : luz;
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
