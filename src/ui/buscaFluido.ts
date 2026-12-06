/**
 * Busca de fluido refrigerante pelo que o técnico digita no campo: "404", "R410", "r-410a",
 * "290", "propano", "co2"... Ignora maiúsculas, o "R" do começo, traço, espaço e acento.
 */
import { FLUIDOS, type Fluido } from '../core/saturacao';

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

/** Nomes por extenso que aparecem no rótulo, como "propano" ou "amônia". */
function apelidos(f: Fluido): string[] {
  const dentro = f.rotulo.match(/\(([^)]*)\)/)?.[1];
  return dentro ? [normalizar(dentro)] : [];
}

/**
 * Fluidos que combinam com o texto, do mais provável para o menos:
 * código igual, depois código que começa com o texto, depois código que contém, depois nome.
 * Texto vazio devolve a lista vazia (a tela mostra os recentes); só "R" devolve todos.
 */
export function buscarFluidos(texto: string, lista: readonly Fluido[] = FLUIDOS): Fluido[] {
  const q = normalizar(texto);
  if (!q) return [];
  // Só o "R": todos os fluidos começam assim, mostra a lista inteira enquanto o número não vem.
  if (q === 'r') return [...lista];
  const semR = q.replace(/^r(?=\d)/, '');
  const nota = (f: Fluido): number => {
    const c = codigo(f);
    if (c === semR) return 0;
    if (c.startsWith(semR)) return 1;
    if (c.includes(semR)) return 2;
    if (apelidos(f).some((a) => a.includes(q))) return 3;
    return -1;
  };
  return lista
    .map((f, i) => ({ f, i, n: nota(f) }))
    .filter((x) => x.n >= 0)
    .sort((a, b) => a.n - b.n || a.i - b.i)
    .map((x) => x.f);
}
