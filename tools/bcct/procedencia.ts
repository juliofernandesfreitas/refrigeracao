/**
 * BCCT · complementação da etapa K+ (KP-01) · procedência da função executada.
 *
 * O registro de executores declara um módulo, mas o que conta como evidência é a função que de fato rodou. Aqui:
 *
 *   1. localDaFuncao: o arquivo em que a função foi definida, lido do próprio motor JavaScript (propriedade interna
 *      [[FunctionLocation]] do V8, pelo módulo node:inspector, de forma síncrona). Não depende de nenhum texto escrito à
 *      mão: uma reexportação aponta para o arquivo original, e função nativa ou ligada (bind) não tem local;
 *   2. declaracaoNaFonte: a declaração da função, pelo nome, no código-fonte desse arquivo, e os IDs do marcador
 *      `BCCT:` no bloco de comentário imediatamente acima dela (o marcador liga a função, não o arquivo, à entrada).
 *
 * Só roda no build e nos testes (Node). Fora do Node, ou sem o inspetor, localDaFuncao devolve null e o compilador
 * trata a evidência como sem procedência.
 */
import { Session } from 'node:inspector';
import { fileURLToPath } from 'node:url';

const cache = new WeakMap<object, string | null>();

/** Caminho absoluto do arquivo em que a função foi definida, ou null (nativa, bind, sem inspetor). */
export function localDaFuncao(fn: unknown): string | null {
  if (typeof fn !== 'function') return null;
  if (cache.has(fn)) return cache.get(fn)!;
  let local: string | null = null;
  let s: Session | null = null;
  const chave = `__bcct_procedencia_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const g = globalThis as Record<string, unknown>;
  try {
    s = new Session();
    s.connect();
    const scripts = new Map<string, string>();
    s.on('Debugger.scriptParsed', (m: { params: { scriptId: string; url: string } }) => scripts.set(m.params.scriptId, m.params.url));
    // Num inspetor da mesma thread, post responde de forma síncrona: os callbacks rodam antes do retorno.
    s.post('Debugger.enable');
    g[chave] = fn;
    let objectId: string | undefined;
    s.post('Runtime.evaluate', { expression: `globalThis[${JSON.stringify(chave)}]` }, (_e, r) => {
      objectId = r?.result?.objectId;
    });
    if (objectId) {
      s.post('Runtime.getProperties', { objectId, ownProperties: true }, (_e, r) => {
        const loc = r?.internalProperties?.find((p) => p.name === '[[FunctionLocation]]')?.value?.value as { scriptId?: string } | undefined;
        const url = loc?.scriptId ? scripts.get(loc.scriptId) : undefined;
        if (url) local = url.startsWith('file:') ? fileURLToPath(url) : url;
      });
    }
    s.post('Debugger.disable');
  } catch {
    local = null;
  } finally {
    delete g[chave];
    try {
      s?.disconnect();
    } catch {
      /* sessão já fechada */
    }
  }
  cache.set(fn, local);
  return local;
}

/** O mesmo formato que o compilador lê para as relações implementado_em: comentário de linha `// BCCT: …` ou `# BCCT: …`. */
export const RE_MARCADOR = /^\s*(?:\/\/|#)\s*BCCT:\s*(.+?)\s*$/;
/** IDs de um marcador: “EQ-0001, MOD-0001” → [EQ-0001, MOD-0001]. */
export const idsDoMarcador = (texto: string): string[] => texto.split(/[\s,;]+/).filter(Boolean);
const ehComentario = (l: string) => /^\s*(\/\/|\/\*|\*)/.test(l);
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** linha: da declaração (1 em diante); marcadores: texto depois de “BCCT:” em cada marcador do bloco, com a linha. */
export type Declaracao = { linha: number; marcadores: { linha: number; texto: string }[] } | { erro: string };

/**
 * Declaração única de `nome` no código-fonte (function nome, const|let|var nome =) e os marcadores BCCT do bloco de
 * comentário contíguo imediatamente acima dela. Uma linha em branco ou de código encerra o bloco.
 */
export function declaracaoNaFonte(fonte: string, nome: string): Declaracao {
  if (!/^[A-Za-z_$][\w$]*$/.test(nome)) return { erro: `a função executada não tem nome declarável (“${nome}”)` };
  const n = escapar(nome);
  const re = new RegExp(`^\\s*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function\\s*\\*?\\s*${n}\\s*[(<]|(?:const|let|var)\\s+${n}\\s*[:=])`);
  const linhas = fonte.split('\n');
  const achadas = linhas.map((l, i) => (re.test(l) ? i : -1)).filter((i) => i >= 0);
  if (achadas.length === 0) return { erro: `nenhuma declaração de “${nome}” no código-fonte do módulo (reexportação ou atribuição de outra função não é declaração)` };
  if (achadas.length > 1) return { erro: `“${nome}” é declarada ${achadas.length} vezes no módulo (linhas ${achadas.map((i) => i + 1).join(', ')}): declaração ambígua` };
  const i = achadas[0];
  const marcadores: { linha: number; texto: string }[] = [];
  for (let j = i - 1; j >= 0 && ehComentario(linhas[j]); j--) {
    const m = RE_MARCADOR.exec(linhas[j]);
    if (m) marcadores.unshift({ linha: j + 1, texto: m[1] });
  }
  return { linha: i + 1, marcadores };
}
