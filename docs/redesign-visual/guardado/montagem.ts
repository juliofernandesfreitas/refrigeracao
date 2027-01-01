/**
 * Montar a minha: a combinação que a pessoa fez com as peças das versões do tema Modos. Só guarda a escolha e diz o que combina;
 * o desenho está em `m.tsx`. Entra no backup, como as outras preferências.
 */
import { useEffect, useState } from 'preact/hooks';
import { VIVA, contraste, regrasDaLetra, regrasDasCores, type Luz } from './identidade';
import { PALETAS } from './paletas';

/** Nome e letra de cada opção. A original deixa cada peça com a letra dela. */
export const LETRAS: Record<string, [nome: string, familia: string]> = {
  original: ['Original da peça', ''], archivo: ['Archivo', "'Archivo'"], saira: ['Saira', "'Saira'"], anek: ['Anek Latin', "'Anek Latin'"], encode: ['Encode Sans', "'Encode Sans'"],
  instrument: ['Instrument Sans', "'Instrument Sans'"], mona: ['Mona Sans', "'Mona Sans'"], redhat: ['Red Hat Display', "'Red Hat Display'"], geist: ['Geist', "'Geist'"],
};
export interface Montagem { inst: string; aval: string; graf: string; nav: string; cor: string; letra: string; ic: string; mov: string }
/** As peças. A ordem das opções faz parte do código da combinação: opção nova entra sempre no fim. */
export const PECAS: Record<keyof Montagem, [nome: string, opcoes: Record<string, string>]> = {
  inst: ['Instrumento', { a1: 'Mostrador analógico', a2: 'Fitas digitais', b: 'Plano pressão e temperatura', c1: 'Planta clássica', c2: 'Planta detalhada', d: 'Colunas de fluido', f: 'Blocos de pressão', h: 'Câmara fria 3D', j: 'Órbita' }],
  aval: ['Avaliações', { a1: 'Janelas', a2: 'Réguas segmentadas', b: 'Três números', c1: 'Barras analógicas', c2: 'Fichas compactas', f: 'Blocos de cor', nenhuma: 'Nenhuma' }],
  graf: ['Gráfico extra', { nenhum: 'Nenhum', tend: 'Último minuto', esc: 'Escada de temperaturas', pt: 'Pressão e temperatura' }],
  nav: ['Navegação', { barra: 'Barra embaixo', chave: 'Chave giratória', trilho: 'Trilho lateral', etapas: 'Etapas e botão central', perguntas: 'Abas de texto' }],
  cor: ['Cores', { original: 'Original de cada peça', uni: 'Unificada', a1: 'Analógico', a2: 'Digital', b: 'Isoterma', c1: 'Clássico', c2: 'Avançado', d: 'Visita', e: 'Engenharia', f: 'Blocos', h: 'Câmara 3D', i1: 'Mínimo', j: 'Órbita' }],
  letra: ['Letra', Object.fromEntries(Object.entries(LETRAS).map(([k, v]) => [k, v[0]]))],
  ic: ['Ícones', { fino: 'Finos', medio: 'Médios', forte: 'Fortes' }],
  mov: ['Movimento', { normal: 'Normal', calmo: 'Reduzido' }],
};
export const ORDEM_DAS_PECAS = Object.keys(PECAS) as (keyof Montagem)[];
export const opcoesDe = (k: keyof Montagem) => PECAS[k][1];
export const PRONTAS: readonly [nome: string, m: Montagem][] = [
  ['Instalação', { inst: 'c2', aval: 'c2', graf: 'nenhum', nav: 'barra', cor: 'uni', letra: 'archivo', ic: 'medio', mov: 'normal' }],
  ['Campo, no sol', { inst: 'a2', aval: 'c2', graf: 'nenhum', nav: 'barra', cor: 'i1', letra: 'archivo', ic: 'forte', mov: 'calmo' }],
  ['Oficina', { inst: 'a1', aval: 'a2', graf: 'nenhum', nav: 'chave', cor: 'a1', letra: 'saira', ic: 'forte', mov: 'normal' }],
  ['Análise', { inst: 'b', aval: 'b', graf: 'esc', nav: 'perguntas', cor: 'e', letra: 'encode', ic: 'medio', mov: 'normal' }],
];
/** Código curto da combinação: uma letra ou número por peça, para passar de um celular a outro. */
export const codigoDa = (m: Montagem): string => ORDEM_DAS_PECAS.map((k) => Object.keys(opcoesDe(k)).indexOf(m[k]).toString(36)).join('').toUpperCase();
export function doCodigo(s: string): Montagem | null {
  const t = s.trim().toLowerCase(), r = {} as Montagem;
  if (t.length !== ORDEM_DAS_PECAS.length) return null;
  for (const [i, k] of ORDEM_DAS_PECAS.entries()) { const v = Object.keys(opcoesDe(k))[parseInt(t[i], 36)]; if (!v) return null; r[k] = v; }
  return r;
}
/** Regras conhecidas antes de desenhar. O que depende de espaço é medido depois, na própria tela. */
export function combina(m: Montagem): { trava?: string; avisos: string[] } {
  const a: string[] = [];
  if (m.inst === 'd' && m.nav === 'trilho') return { trava: 'As colunas de fluido precisam da largura toda, e o trilho lateral ocupa uma parte dela.', avisos: a };
  if (m.inst === 'b' && m.graf === 'pt') a.push('O gráfico pequeno repete o instrumento.');
  if (m.inst === 'd' && m.aval !== 'nenhuma') a.push('As colunas de fluido já mostram as três avaliações: a linha extra repete.');
  if (m.aval === 'nenhuma' && m.inst !== 'd' && m.inst !== 'c2') a.push('Sem avaliações, os superaquecimentos e o sub-resfriamento não aparecem na tela.');
  return { avisos: a };
}

export const CHAVE_MONTAGEM = 'refrigeracao.modos.montagem.v1';
/** Combinação em uso e as salvas, com nome. */
export interface Guardada { codigo: string; salvas: [nome: string, codigo: string][] }
export function lerMontagem(t: string | null): Guardada {
  const padrao: Guardada = { codigo: codigoDa(PRONTAS[0][1]), salvas: [] };
  try {
    const x = JSON.parse(t ?? 'null') as Partial<Guardada> | null; if (!x || typeof x !== 'object') return padrao;
    const vale = (c: unknown): c is string => { const m = typeof c === 'string' ? doCodigo(c) : null; return !!m && !combina(m).trava; };
    return { codigo: vale(x.codigo) ? x.codigo : padrao.codigo, salvas: (Array.isArray(x.salvas) ? x.salvas : []).filter((s) => Array.isArray(s) && typeof s[0] === 'string' && vale(s[1])).slice(0, 6) };
  } catch { return padrao; }
}
let atual: Guardada = (() => { try { return lerMontagem(localStorage.getItem(CHAVE_MONTAGEM)); } catch { return lerMontagem(null); } })(), montagem = doCodigo(atual.codigo)!;
const ouvintes = new Set<() => void>();
function guarda(n: Guardada) {
  atual = n; montagem = doCodigo(n.codigo)!;
  try { localStorage.setItem(CHAVE_MONTAGEM, JSON.stringify(n)); } catch { /* sem armazenamento: vale só até fechar */ }
  ouvintes.forEach((f) => f());
}
export const montar = (m: Montagem): void => guarda({ ...atual, codigo: codigoDa(m) });
export const salvarMontagem = (nome: string): void => guarda({ ...atual, salvas: ([[nome, atual.codigo], ...atual.salvas] as Guardada['salvas']).slice(0, 6) });
export const apagarMontagem = (i: number): void => guarda({ ...atual, salvas: atual.salvas.filter((_, n) => n !== i) });
export function useMontagem(): [Montagem, Guardada] {
  const [, r] = useState(0);
  useEffect(() => { const f = () => r((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  return [montagem, atual];
}

export const paletaDa = (cor: string, luz: Luz): Record<string, string> => PALETAS[cor]?.[luz] ?? VIVA.meu[luz];
/** As cores da casca. Com "original", cada peça fica com as dela e a casca usa as da Unificada. */
export const paletaDaMontagem = (m: Montagem, luz: Luz): Record<string, string> => paletaDa(m.cor, luz);
export const menorContraste = (m: Montagem, luz: Luz): number => { const p = paletaDaMontagem(m, luz); return Math.min(...['tinta', 'suave', 'baixa', 'alta', 'alarme', 'verde'].flatMap((k) => ['fundo', 'sup', 'sup2'].map((f) => contraste(p[k], p[f])))); };
export function regrasDaMontagem(m: Montagem, luz: Luz): string {
  const p = paletaDaMontagem(m, luz), fam = LETRAS[m.letra][1];
  return (m.cor === 'original' ? '' : regrasDasCores('.qt', p)) + (fam ? regrasDaLetra('.qt', fam) : '')
    + `.qt .p.mm{${Object.entries(p).map(([k, x]) => `--${k}:${x}`).join(';')};font-family:${fam || "'Archivo'"},sans-serif;background:var(--fundo)}`;
}
