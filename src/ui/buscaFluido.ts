/**
 * Busca de fluido refrigerante pelo que o técnico digita no campo: "404", "R410", "r-410a",
 * "290", "propano", "co2"... Ignora maiúsculas, o "R" do começo, traço, espaço e acento.
 */
import { FLUIDOS, FLUIDOS_FORA, type Fluido, type GrupoFluido } from '../core/saturacao';

/** Deixa só letras e números, minúsculos e sem acento (₂ vira 2). */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Código sem o "R" da frente: "R404A" → "404a", "R1234ze" → "1234ze". */
function codigo(f: Fluido): string {
  return normalizar(f.id).replace(/^r/, '');
}

/** Nomes por extenso do rótulo ("propano", "amônia") e nomes comerciais ("MP39", "HP80"). */
function apelidos(f: Fluido): string[] {
  const dentro = f.rotulo.match(/\(([^)]*)\)/)?.[1];
  return [...(dentro ? [dentro] : []), ...(f.apelidos ?? [])].map(normalizar);
}

/** Grupos da lista completa, na ordem em que aparecem. */
export const GRUPOS_FLUIDO: { id: GrupoFluido; nome: string }[] = [
  { id: 'comum', nome: 'Mais usados' },
  { id: 'antigo', nome: 'Antigos (CFC, HCFC e históricos)' },
  { id: 'hfc', nome: 'HFC e retrofits' },
  { id: 'hfo', nome: 'Novos de baixo GWP (HFO)' },
  { id: 'natural', nome: 'Naturais' },
  { id: 'ultrabaixa', nome: 'Ultrabaixa temperatura' },
];

/** Fluidos do grupo: os comuns na ordem do dia a dia, os outros pelo número. */
export function fluidosDoGrupo(grupo: GrupoFluido): Fluido[] {
  const lista = FLUIDOS.filter((f) => f.grupo === grupo);
  return grupo === 'comum' ? lista : lista.sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR', { numeric: true }));
}

/** Fluido que existe mas ficou fora do app por falta de dado confiável ("504" → R-504 e o motivo). */
export function fluidoFora(texto: string): { rotulo: string; motivo: string } | null {
  const q = normalizar(texto).replace(/^r(?=\d)/, '');
  return FLUIDOS_FORA.find((f) => normalizar(f.id).replace(/^r/, '') === q) ?? null;
}

/**
 * Fluidos que combinam com o texto, do mais provável para o menos:
 * código igual, depois código que começa com o texto, depois código que contém, depois nome.
 * Entre iguais, os fluidos comuns vêm antes; "600" traz o R-600a (comum) antes do R-600 (raro).
 * Texto vazio devolve a lista vazia (a tela mostra os recentes); só "R" devolve todos.
 */
export function buscarFluidos(texto: string, lista: readonly Fluido[] = FLUIDOS): Fluido[] {
  const q = normalizar(texto);
  if (!q) return [];
  // Só o "R": todos os fluidos começam assim, mostra a lista inteira enquanto o número não vem.
  if (q === 'r') return [...lista];
  const semR = q.replace(/^r(?=\d)/, '');
  const nota = (f: Fluido): number => {
    const c = codigo(f), raro = f.grupo === 'comum' ? 0 : 1;
    if (c === semR) return raro * 2;
    if (!raro && c.startsWith(semR) && /^[a-z]+$/.test(c.slice(semR.length))) return 1;
    if (c.startsWith(semR)) return 3 + raro;
    if (c.includes(semR)) return 5 + raro;
    const nomes = apelidos(f);
    if (nomes.includes(q)) return 7;
    // Só algarismos não procuram no meio do nome comercial: "60" não deve trazer "Klea 60".
    if (/[a-z]/.test(q) && nomes.some((a) => a.includes(q))) return 8 + raro;
    return -1;
  };
  return lista
    .map((f, i) => ({ f, i, n: nota(f) }))
    .filter((x) => x.n >= 0)
    .sort((a, b) => a.n - b.n || a.i - b.i)
    .map((x) => x.f);
}
