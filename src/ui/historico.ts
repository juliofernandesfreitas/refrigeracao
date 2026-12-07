/**
 * O histórico do navegador/WebView sobrevive a recarregar a página; o estado do app (qual subtela está aberta) não.
 * Depois de "Atualizar agora" (que recarrega) o app nasce no menu Mais, mas a entrada do histórico ainda diz
 * {sub:'atualizacoes'}. Aí o nível das subtelas parte do número velho e o Voltar cai de volta em Atualizações.
 */
export interface HistoricoLike {
  readonly state: unknown;
  replaceState(dados: unknown, titulo: string): void;
}

/** Estado que só o app grava no histórico (subtela e Resultado). */
function ehEstadoDoApp(s: unknown): boolean {
  if (typeof s !== 'object' || s === null) return false;
  return 'sub' in s || 'resultado' in s || 'nivel' in s;
}

/** Ao abrir o app: solta o estado de tela que sobrou de antes da recarga. Devolve true se limpou. */
export function limparEstadoPreso(h: HistoricoLike): boolean {
  if (!ehEstadoDoApp(h.state)) return false;
  h.replaceState(null, '');
  return true;
}

/**
 * Voltar a partir de "Atendimentos salvos": o 1º Voltar fecha a subtela (volta ao menu Mais, 1 página);
 * o 2º, no menu Mais, leva ao Diagnóstico. Diz se o popstate acabou de sair de Atendimentos para o menu Mais.
 */
export function voltouDeAtendimentos(antes: string | null, depois: string | null): boolean {
  return antes === 'atendimentos' && depois === null;
}
