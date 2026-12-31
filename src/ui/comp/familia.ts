/**
 * As telas da Casca servem a duas famílias de desenho: a do Manifold (classes mf-) e a dos modos (classes cm-).
 * A tela e as regras são uma só; aqui se escolhe a família, para nenhum estilo de uma chegar à outra.
 */
export const nosModos = (): boolean => typeof document !== 'undefined' && !!document.documentElement.dataset.modos;
export const cls = (c: string): string => (nosModos() ? c.replace(/(^|\s)mf-/g, '$1cm-') : c);
