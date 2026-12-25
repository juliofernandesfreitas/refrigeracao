/**
 * BCCT · etapa K · catálogo de IDs que existem fora do registro (bcct/), nos documentos de governança.
 *
 * Itens de aplicação (BCCT-04), achados, lacunas e perguntas (BCCT-01, 03, 04, 07), investigações e frentes do
 * Programa B (BCCT-11), oportunidades ainda não migradas (BCCT-10 §5.3), nós da taxonomia (BCCT-09) e fichas de
 * teoria (docs/teoria/fichas) e os cartões do Quadro de Ressalvas (docs/bcct/ressalvas/cartoes). O compilador usa o
 * catálogo para saber se um ID citado existe. Só leitura de texto: a primeira coluna de cada linha de tabela Markdown,
 * os nós em negrito do BCCT-09 e os nomes das fichas e dos cartões. Do cartão só se sabe que o ID existe: ele não é
 * entrada do registro e não ganha validação, revisão nem autorização.
 *
 * Desde a etapa L a taxonomia está no registro (bcct/taxonomia/, gerada do BCCT-09 por tools/bcct/taxonomia.ts) e os
 * nós do registro têm precedência: com ela presente, o compilador não aceita um TX só porque aparece num documento.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export interface EntradaCatalogo {
  id: string;
  /** Documento onde o ID aparece pela primeira vez (relativo à raiz do repositório). */
  origem: string;
  /** Células da linha da tabela, quando veio de tabela. */
  celulas?: string[];
}

const PREFIXOS_TABELA = ['TER', 'FLU', 'MET', 'CIC', 'DIA', 'EQU', 'SIM', 'PSI', 'CTE', 'ADG', 'SEL', 'CMP', 'CTL', 'VAC', 'ELE', 'IA', 'NOR', 'CLI', 'CON', 'TUB', 'SEG', 'ACH', 'LAC', 'PQ', 'VAL', 'PB', 'FB', 'OPO'];
const RE_LINHA = new RegExp(`^\\|\\s*\\**((?:${PREFIXOS_TABELA.join('|')})-\\d+)\\**\\s*\\|`);
const RE_TX_NEGRITO = /\*\*(TX-\d{2,}(?:\.\d+)*)[ .*]/g;
const RE_TX_TITULO = /^#{2,6}\s+(TX-\d{2,})\b/;
const RE_FICHA = /^(F-\d{3,})-.*\.md$/;
const RE_CARTAO = /^(RSV-\d{4,})-.*\.yaml$/;

function arquivosMd(pasta: string): string[] {
  const out: string[] = [];
  for (const nome of readdirSync(pasta).sort()) {
    const c = join(pasta, nome);
    if (statSync(c).isDirectory()) out.push(...arquivosMd(c));
    else if (nome.endsWith('.md')) out.push(c);
  }
  return out;
}

/**
 * Lê os documentos de governança. `raizRepositorio` é a pasta com docs/. Pastas ausentes são ignoradas,
 * para que o compilador rode também sobre fixtures.
 */
export function lerCatalogo(raizRepositorio: string): Map<string, EntradaCatalogo> {
  const cat = new Map<string, EntradaCatalogo>();
  const incluir = (e: EntradaCatalogo) => {
    if (!cat.has(e.id)) cat.set(e.id, e);
  };
  const rel = (c: string) => relative(raizRepositorio, c).split(sep).join('/');

  const pastaBcct = join(raizRepositorio, 'docs', 'bcct');
  let docs: string[] = [];
  try {
    docs = arquivosMd(pastaBcct);
  } catch {
    docs = [];
  }
  for (const f of docs) {
    const linhas = readFileSync(f, 'utf8').split('\n');
    for (const linha of linhas) {
      const m = RE_LINHA.exec(linha);
      if (m) {
        const celulas = linha.split('|').slice(1, -1).map((c) => c.trim());
        incluir({ id: m[1], origem: rel(f), celulas });
      }
      const t = RE_TX_TITULO.exec(linha);
      if (t) incluir({ id: t[1], origem: rel(f) });
      for (const n of linha.matchAll(RE_TX_NEGRITO)) incluir({ id: n[1], origem: rel(f) });
    }
  }

  const pastaFichas = join(raizRepositorio, 'docs', 'teoria', 'fichas');
  try {
    for (const nome of readdirSync(pastaFichas)) {
      const m = RE_FICHA.exec(nome);
      if (m) incluir({ id: m[1], origem: rel(join(pastaFichas, nome)) });
    }
  } catch {
    /* sem fichas */
  }

  const pastaCartoes = join(pastaBcct, 'ressalvas', 'cartoes');
  try {
    for (const nome of readdirSync(pastaCartoes).sort()) {
      const m = RE_CARTAO.exec(nome);
      if (m) incluir({ id: m[1], origem: rel(join(pastaCartoes, nome)) });
    }
  } catch {
    /* sem quadro */
  }
  return cat;
}
