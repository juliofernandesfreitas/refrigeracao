/**
 * Busca nos parâmetros: pelo código (F01, f1, r.d, rd, SP) ou por palavras da descrição (degelo, diferencial,
 * retardo, sensor). Sem acento e sem maiúsculas; com várias palavras, todas precisam aparecer.
 */
import type { Controlador, Parametro } from './tipos';
import { nomeCategoria } from './tipos';

/** Minúsculas e sem acento. */
export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Código comparável: sem pontos e espaços, e "F1" vale "F01" (zeros à esquerda não contam). */
export function chaveCodigo(s: string): string {
  return semAcento(s).replace(/[.\s_-]/g, '').replace(/([a-z])0+(\d)/g, '$1$2');
}

export interface Achado { controlador: Controlador; parametro: Parametro; porCodigo: boolean }

/** Texto onde a busca por palavra procura. */
function textoDe(p: Parametro): string {
  return semAcento([p.codigo, p.nome, p.descricao, nomeCategoria(p.categoria), ...(p.opcoes ?? []).map((o) => o.rotulo)].join(' '));
}

/** Parâmetros de um modelo que combinam com o texto (código exato ou palavras). Vazio devolve todos. */
export function buscarParametros(c: Controlador, texto: string): Parametro[] {
  return buscarEm([c], texto).map((a) => a.parametro);
}

/** Busca em vários modelos de uma vez (todo o catálogo, por exemplo). */
export function buscarEm(lista: readonly Controlador[], texto: string): Achado[] {
  const q = texto.trim();
  const todos = lista.flatMap((c) => c.parametros.map((p) => ({ controlador: c, parametro: p })));
  if (!q) return todos.map((x) => ({ ...x, porCodigo: false }));
  const chave = chaveCodigo(q);
  const palavras = semAcento(q).split(/\s+/).filter(Boolean);
  const porCodigo: Achado[] = [];
  const porTexto: Achado[] = [];
  for (const x of todos) {
    if (chave && chaveCodigo(x.parametro.codigo) === chave) porCodigo.push({ ...x, porCodigo: true });
    else {
      const t = textoDe(x.parametro);
      if (palavras.every((w) => t.includes(w))) porTexto.push({ ...x, porCodigo: false });
    }
  }
  // Quem digita um código quer aquela função: com código encontrado, as menções no texto (ex.: "(F02)") ficam de fora.
  return porCodigo.length ? porCodigo : porTexto;
}

/** Só letras e números, sem acento: "TC-900E" e "tc 900e" viram "tc900e". */
const compacto = (s: string) => semAcento(s).replace(/[^a-z0-9]/g, '');

/**
 * Busca de modelos pela lista: fabricante, modelo, código de identificação (o id do catálogo) ou parte de qualquer um.
 * Sem maiúsculas, sem acento e sem ligar para hífen ou espaço; com várias palavras, todas precisam aparecer.
 * Texto vazio devolve a lista inteira.
 */
export function buscarModelos(lista: readonly Controlador[], texto: string): Controlador[] {
  const palavras = semAcento(texto).split(/\s+/).map(compacto).filter(Boolean);
  if (palavras.length === 0) return [...lista];
  return lista.filter((c) => {
    const alvo = compacto(`${c.marca} ${c.modelo} ${c.id}`);
    return palavras.every((w) => alvo.includes(w));
  });
}
