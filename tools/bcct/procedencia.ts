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
 *   3. declaradaNoPontoExecutado (etapa L, AF-01): no código que o motor de fato executou (já transformado), o texto
 *      imediatamente antes da posição da função ([[FunctionLocation]]: linha e coluna) tem de ser a declaração dela pelo
 *      nome (function nome, ou const|let|var nome =). Um método de objeto com o mesmo nome, ou uma função renomeada por
 *      Object.defineProperty, fica noutra posição e não herda a declaração nem o marcador da função declarada;
 *   4. fechoDeImportacoes (etapa L, AF-02): os arquivos que o módulo importa, direta ou indiretamente, dentro do
 *      repositório, para o hash da versão cobrir também as dependências locais.
 *
 * Só roda no build e nos testes (Node). Fora do Node, ou sem o inspetor, localDaFuncao devolve null e o compilador
 * trata a evidência como sem procedência.
 */
import { Session } from 'node:inspector';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

interface Inspecao {
  local: string | null;
  /** Texto da linha executada antes da coluna em que a função começa; null se o inspetor não o deu. */
  antes: string | null;
}
const cache = new WeakMap<object, Inspecao>();

/** Caminho absoluto do arquivo em que a função foi definida, ou null (nativa, bind, sem inspetor). */
export function localDaFuncao(fn: unknown): string | null {
  return inspecionar(fn).local;
}

/**
 * AF-01: a função começa, no código executado, logo depois da declaração de `nome`? Devolve null quando sim, ou o
 * motivo da recusa.
 */
export function declaradaNoPontoExecutado(fn: unknown, nome: string): string | null {
  const { antes } = inspecionar(fn);
  if (antes === null) return 'o motor JavaScript não deu a posição da função no código executado';
  const n = escapar(nome);
  const declaracao = new RegExp(`(?:^|[^\\w$.])(?:function\\s*\\*?\\s*${n}\\s*|(?:const|let|var)\\s+${n}\\s*=\\s*(?:async\\s*)?(?:function\\s*\\*?\\s*(?:[A-Za-z_$][\\w$]*)?\\s*)?)$`);
  if (declaracao.test(antes)) return null;
  const trecho = antes.trim().slice(-60);
  return `a função executada (“${nome}”) não começa numa declaração de “${nome}” no código executado (texto antes dela: “${trecho}”): é outra função com o mesmo nome (método de objeto, função renomeada ou atribuída), e a declaração e o marcador BCCT de “${nome}” não se aplicam a ela`;
}

function inspecionar(fn: unknown): Inspecao {
  if (typeof fn !== 'function') return { local: null, antes: null };
  if (cache.has(fn)) return cache.get(fn)!;
  let local: string | null = null;
  let antes: string | null = null;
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
        const loc = r?.internalProperties?.find((p) => p.name === '[[FunctionLocation]]')?.value?.value as { scriptId?: string; lineNumber?: number; columnNumber?: number } | undefined;
        const url = loc?.scriptId ? scripts.get(loc.scriptId) : undefined;
        if (url) local = url.startsWith('file:') ? fileURLToPath(url) : url;
        if (loc?.scriptId && typeof loc.lineNumber === 'number' && typeof loc.columnNumber === 'number') {
          const { lineNumber, columnNumber } = loc;
          s!.post('Debugger.getScriptSource', { scriptId: loc.scriptId }, (_e2, r2) => {
            const linha = r2?.scriptSource?.split('\n')[lineNumber];
            if (typeof linha === 'string') antes = linha.slice(0, columnNumber);
          });
        }
      });
    }
    s.post('Debugger.disable');
  } catch {
    local = null;
    antes = null;
  } finally {
    delete g[chave];
    try {
      s?.disconnect();
    } catch {
      /* sessão já fechada */
    }
  }
  const r = { local, antes };
  cache.set(fn, r);
  return r;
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

// ------------------------------------------------------------------------------------------------ AF-02

/** Especificadores de importação estática, reexportação e importação dinâmica literal de um código-fonte. */
const RE_IMPORT = /(?:\bimport|\bexport)\s[^'";]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const EXTENSOES = ['', '.ts', '.tsx', '.mts', '.js', '.mjs', '/index.ts', '/index.js'];

/**
 * Arquivos do fecho de importações locais de um módulo (ele incluído), em caminho absoluto e em ordem: só os
 * especificadores relativos ou absolutos que resolvem para arquivo aceito por `dentro`. Pacotes (node_modules) e módulos
 * do Node ficam de fora: a versão deles é a do package-lock, não deste hash.
 */
export function fechoDeImportacoes(abs: string, dentro: (abs: string) => boolean): string[] {
  const vistos = new Set<string>();
  const fila = [abs];
  while (fila.length) {
    const a = fila.shift()!;
    if (vistos.has(a)) continue;
    vistos.add(a);
    let fonte: string;
    try {
      fonte = readFileSync(a, 'utf8');
    } catch {
      continue;
    }
    for (const m of fonte.matchAll(RE_IMPORT)) {
      const esp = m[1] ?? m[2] ?? m[3];
      if (!esp || !(esp.startsWith('.') || isAbsolute(esp))) continue;
      const base = isAbsolute(esp) ? esp : resolve(dirname(a), esp);
      const achado = EXTENSOES.map((x) => base + x).find((c) => existsSync(c) && statSync(c).isFile());
      if (achado && dentro(achado) && !vistos.has(achado)) fila.push(achado);
    }
  }
  return [...vistos];
}
