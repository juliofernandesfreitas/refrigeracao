/** Faixa do resultado: recalcula a adega mudando um dado assumido de cada vez e junta os desvios. */
import { type ProjetoAdega, calcularAdega } from './cargaAdega';

export interface Variacao { id: string; nome: string; menos: ProjetoAdega; mais: ProjetoAdega; texto: string }
export interface Peso { id: string; nome: string; texto: string; min_W: number; max_W: number; amplitude_W: number }
export interface FaixaAdega { min_W: number; max_W: number; pesos: Peso[] }

/** Desvios somados pela raiz da soma dos quadrados: os dados são independentes e dificilmente erram todos para o mesmo lado. */
export function calcularFaixa(base_W: number, variacoes: Variacao[]): FaixaAdega {
  let baixo = 0, alto = 0;
  const pesos: Peso[] = [];
  for (const v of variacoes) {
    const q = [calcularAdega(v.menos), calcularAdega(v.mais)].filter((r) => r.ok).map((r) => r.qReq_W);
    if (q.length === 0) continue;
    const min_W = Math.min(base_W, ...q), max_W = Math.max(base_W, ...q);
    baixo += (base_W - min_W) ** 2;
    alto += (max_W - base_W) ** 2;
    if (max_W - min_W >= base_W * 0.01) pesos.push({ id: v.id, nome: v.nome, texto: v.texto, min_W, max_W, amplitude_W: max_W - min_W });
  }
  pesos.sort((a, b) => b.amplitude_W - a.amplitude_W);
  return { min_W: Math.max(0, base_W - Math.sqrt(baixo)), max_W: base_W + Math.sqrt(alto), pesos };
}
