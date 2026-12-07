/**
 * O histórico do navegador/WebView sobrevive a recarregar a página; o estado do app (qual subtela está aberta) não.
 * Depois de "Atualizar agora" (que recarrega) o app nasce na tela principal, mas a entrada do histórico ainda diz
 * {sub:'atualizacoes'}. Aí o nível das subtelas parte do número velho e o Voltar cai de volta em Atualizações.
 */
export interface HistoricoLike {
  readonly state: unknown;
  replaceState(dados: unknown, titulo: string): void;
}

/** Estado que só o app grava no histórico (subtela de Ajustes, Resultado e ficha de equipamento). */
function ehEstadoDoApp(s: unknown): boolean {
  if (typeof s !== 'object' || s === null) return false;
  return 'sub' in s || 'resultado' in s || 'nivel' in s || 'equip' in s;
}

/** Ao abrir o app: solta o estado de tela que sobrou de antes da recarga. Devolve true se limpou. */
export function limparEstadoPreso(h: HistoricoLike): boolean {
  if (!ehEstadoDoApp(h.state)) return false;
  h.replaceState(null, '');
  return true;
}
