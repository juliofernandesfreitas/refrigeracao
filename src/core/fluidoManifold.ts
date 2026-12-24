/**
 * Qual fluido vale nas contas das leituras do manifold: o que está escolhido no próprio aparelho ou o escolhido
 * à mão no app (para quando o sistema tem um gás que o manifold não tem na lista, ex.: R-402B).
 * Do manifold só entram pressões e temperaturas medidas: saturação, SA e SR são sempre refeitos com as tabelas do app.
 */
import { FLUIDOS, fluido as dadosFluido } from './saturacao';

/** A escolha do técnico (vem da configuração do app). */
export interface EscolhaFluido {
  /** Fluido escolhido no app (id da tabela). */
  fluido: string;
  /** true = o fluido do app vale mesmo com o manifold em outro gás. Ausente ou false = vale o do manifold. */
  fluidoManual?: boolean;
}

const limpar = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, '');

/** Acha o fluido do app pelo nome que o aparelho mostra ("R134a", "r-134A", "134a"). */
export function idDoFluido(texto: string | null | undefined): string | null {
  if (!texto) return null;
  let t = limpar(texto);
  if (!t.startsWith('R')) t = `R${t}`;
  const achar = (x: string) => FLUIDOS.find((f) => limpar(f.id) === x)?.id ?? null;
  // No visor de 7 segmentos o "a" minúsculo às vezes vira "8".
  return achar(t) ?? (t.endsWith('8') ? achar(`${t.slice(0, -1)}A`) : null);
}

/** Nome do fluido para a tela; código que não está no app aparece como veio. */
export function nomeDoGas(texto: string): string {
  const id = idDoFluido(texto);
  return id ? dadosFluido(id).rotulo : texto;
}

/** Fluido das contas (id da tabela). `gas`: o texto que o manifold mandou. */
export function fluidoDaConta(gas: string | null | undefined, e: EscolhaFluido): string {
  return e.fluidoManual ? e.fluido : idDoFluido(gas) ?? e.fluido;
}

/**
 * O que a tela precisa avisar:
 * - 'nada': o app e o manifold estão no mesmo gás, ou o manifold não informou o dele;
 * - 'manual-diferente': fluido escolhido à mão, e o manifold está em outro gás;
 * - 'app-diferente': segue o manifold, mas o Diagnóstico do app está em outro fluido;
 * - 'desconhecido': segue o manifold, mas o gás dele não existe no app; vale o fluido do app.
 */
export type AvisoFluido = 'nada' | 'manual-diferente' | 'app-diferente' | 'desconhecido';

export function avisoDoFluido(gas: string | null | undefined, e: EscolhaFluido): AvisoFluido {
  if (!gas) return 'nada';
  const id = idDoFluido(gas);
  if (id === e.fluido) return 'nada';
  if (e.fluidoManual) return 'manual-diferente';
  return id ? 'app-diferente' : 'desconhecido';
}
