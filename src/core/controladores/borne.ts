import { FUNCOES_BORNE, type Borne } from './tipos';

/** Palavras de um texto, sem acento, caixa ou pontuação, para comparar conteúdo e não escrita. */
function palavras(t: string): Set<string> {
  return new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) ?? []);
}

const contidas = (a: Set<string>, b: Set<string>) => [...a].every((p) => b.has(p));

/**
 * Função e ligação de um borne, sem repetir o mesmo texto duas vezes na tela.
 * Quando um dos dois já diz tudo o que o outro diz, fica só o mais completo; senão, a função é o título
 * e a ligação vai embaixo. Nenhuma palavra da ficha se perde.
 */
export function textoDoBorne(b: Pick<Borne, 'funcao' | 'rotulo'>): { titulo: string; ligacao?: string } {
  const funcao = FUNCOES_BORNE[b.funcao];
  const pf = palavras(funcao), pr = palavras(b.rotulo);
  if (contidas(pr, pf)) return { titulo: funcao };
  if (contidas(pf, pr)) return { titulo: b.rotulo };
  // "Válvula VEE: bobina A" embaixo de "Válvula de expansão (VEE)": o começo já está no título, fica só "Bobina A".
  const corte = b.rotulo.indexOf(': ');
  if (corte > 0 && contidas(palavras(b.rotulo.slice(0, corte)), pf)) {
    const resto = b.rotulo.slice(corte + 2);
    return { titulo: funcao, ligacao: resto.charAt(0).toUpperCase() + resto.slice(1) };
  }
  return { titulo: funcao, ligacao: b.rotulo };
}
