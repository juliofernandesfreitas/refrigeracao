/**
 * BCCT · etapa L · Observatório de Conhecimento Científico e Técnico (BCCT-10 §7; BCCT-12 §16).
 *
 * O Observatório não produz conhecimento: ele lê o registro (bcct/), o resultado do compilador e as tabelas dos
 * documentos de governança, e mostra. Tudo o que sai daqui é gerado; ninguém edita um relatório à mão (BCCT-10 §7.5,
 * regra 4). Saídas em docs/bcct/observatorio/: resumo, uma página por disciplina, diferenças entre versões, fila de
 * pesquisa, o JSON para uma futura tela (fase 3, só com aprovação) e o painel HTML autocontido (painel.ts).
 *
 * Regras que o código segue, e que os testes conferem:
 *
 *   1. nenhum percentual de completude: os valores são contagens, sempre com o universo escrito (§7.5, regras 1 e 2);
 *   2. as famílias de indicadores (mapa, documental, científico, governança, pesquisa, aplicação, evolução) nunca se
 *      somam num índice único (§7.7; BCCT-10 §1.4, regra 4: maturidade documental não é conhecimento validado);
 *   3. o que não dá para medir automaticamente aparece como “não verificável automaticamente” ou “não computável”, com
 *      o motivo, e nunca como zero;
 *   4. nada é promovido: os estados vêm do registro e do compilador como estão; o Observatório não muda VC, R nem A;
 *   5. leitura só de texto: nenhum caminho lido é importado, nenhuma expressão é avaliada.
 *
 * Roda só no build e nos testes (npm run bcct:gerar); nada daqui entra no bundle do app.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { lerYaml, tipoDoId, type Tipo } from './validador';
import { compilar, type Diagnostico, type ResultadoCompilacao } from './compilador';
import { lerTaxonomia } from './taxonomia';

// ---------------------------------------------------------------------------------------------- documentos

export const DOCS = {
  inventario: 'docs/bcct/BCCT-02-INVENTARIO-DE-CONHECIMENTO.md',
  auditoria: 'docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md',
  lacunas: 'docs/bcct/BCCT-03-MAPA-DE-LACUNAS.md',
  plano: 'docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md',
  taxonomia: 'docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md',
  cobertura: 'docs/bcct/BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md',
  expansao: 'docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md',
  fichas: 'docs/teoria/fichas',
} as const;

/** Pasta das saídas, relativa à raiz do repositório. */
export const PASTA_OBSERVATORIO = 'docs/bcct/observatorio';

type Obj = Record<string, unknown>;
const ehObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const texto = (x: unknown): string => (typeof x === 'string' ? x : '');
const barra = (c: string) => c.split(sep).join('/');
const ordenarIds = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { numeric: true });
const unicos = <T>(xs: Iterable<T>) => [...new Set(xs)];
const contar = <T extends string>(xs: Iterable<T>) => {
  const m: Record<string, number> = {};
  for (const x of xs) m[x] = (m[x] ?? 0) + 1;
  return Object.fromEntries(Object.entries(m).sort(([a], [b]) => ordenarIds(a, b)));
};

/** Células de uma linha de tabela Markdown; uma barra dentro de crase não separa célula. */
export function celulas(linha: string): string[] {
  const out: string[] = [];
  let atual = '';
  let crase = false;
  let anterior = '';
  for (const ch of linha.trim()) {
    if (ch === '`') crase = !crase;
    const escapada = anterior === '\\';
    anterior = ch;
    if (ch === '|' && escapada) {
      atual = `${atual.slice(0, -1)}|`;
      continue;
    }
    if (ch === '|' && !crase) {
      out.push(atual);
      atual = '';
      continue;
    }
    atual += ch;
  }
  out.push(atual);
  return out.slice(1, -1).map((c) => c.trim());
}

export interface Tabela {
  /** Título da seção em que a tabela está (o último cabeçalho #, ## ou ### acima dela). */
  secao: string;
  /** Título do cabeçalho de nível 2 (##) acima dela. */
  capitulo: string;
  cabecalho: string[];
  linhas: string[][];
}

/** Todas as tabelas de um documento Markdown, com a seção de cada uma. */
export function tabelas(md: string): Tabela[] {
  const out: Tabela[] = [];
  let secao = '';
  let capitulo = '';
  let atual: Tabela | null = null;
  const ls = md.split('\n');
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) {
      secao = h[2].trim();
      if (h[1].length <= 2) capitulo = secao;
    }
    if (!l.trim().startsWith('|')) {
      atual = null;
      continue;
    }
    if (!atual) {
      const sep2 = ls[i + 1] ?? '';
      if (!/^\s*\|[\s|:-]+\|\s*$/.test(sep2)) continue;
      atual = { secao, capitulo, cabecalho: celulas(l), linhas: [] };
      out.push(atual);
      i++;
      continue;
    }
    atual.linhas.push(celulas(l));
  }
  return out;
}

/** Texto sem marcação Markdown de ênfase, crase e link. */
export const semMarcacao = (t: string) =>
  t
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`/g, '')
    .trim();

/**
 * IDs de um prefixo citados num texto, com faixas por extenso (“PSI-001 a PSI-007”). Só faixas entre IDs do mesmo
 * prefixo e com o número final maior que o inicial; a largura do número é a do primeiro.
 */
export function idsCitados(t: string, prefixos: readonly string[]): string[] {
  const p = prefixos.join('|');
  const re = new RegExp(`(?<![A-Za-z0-9-])((?:${p})-\\d+(?:\\.\\d+)*)(?:\\s+a\\s+((?:${p})-\\d+))?(?![A-Za-z0-9])`, 'g');
  const out: string[] = [];
  for (const m of t.matchAll(re)) {
    const a = m[1];
    const b = m[2];
    const pa = a.slice(0, a.lastIndexOf('-'));
    const na = a.slice(a.lastIndexOf('-') + 1);
    if (b && b.startsWith(`${pa}-`) && !na.includes('.')) {
      const ini = Number(na);
      const fim = Number(b.slice(b.lastIndexOf('-') + 1));
      if (fim > ini && fim - ini < 1000) {
        for (let k = ini; k <= fim; k++) out.push(`${pa}-${String(k).padStart(na.length, '0')}`);
        continue;
      }
    }
    out.push(a);
    if (b) out.push(b);
  }
  return out;
}

const PREFIXOS_ITENS = ['TER', 'FLU', 'MET', 'CIC', 'DIA', 'EQU', 'SIM', 'PSI', 'CTE', 'ADG', 'SEL', 'CMP', 'CTL', 'VAC', 'ELE', 'IA', 'NOR', 'CLI', 'CON', 'TUB', 'SEG'] as const;

/** Item de aplicação do inventário (BCCT-02): as cinco escalas do BCCT-06 §3. */
export interface ItemApp {
  id: string;
  conhecimento: string;
  /** Profundidade (P1 a P5, ou “—”). */
  P: string;
  /** Fundamentação (F0 a F5). */
  F: string;
  /** Confiabilidade (A a E). */
  C: string;
  /** Abrangência (Am, Pa, Re). */
  Ab: string;
  /** Verificação e validação (V0 a V5). */
  V: string;
  dominio: string;
}

/** Os itens do inventário: linhas das tabelas com as colunas P, F, C, Ab e V (fora da seção dos PRs abertos). */
export function lerItens(md: string): ItemApp[] {
  const out: ItemApp[] = [];
  for (const t of tabelas(md)) {
    const col = (n: string) => t.cabecalho.indexOf(n);
    if (t.cabecalho[0] !== 'ID' || col('V') < 0 || col('F') < 0 || col('Ab') < 0) continue;
    if (/PRs abertos/i.test(t.capitulo)) continue;
    for (const c of t.linhas) {
      const id = c[0];
      if (!new RegExp(`^(${PREFIXOS_ITENS.join('|')})-\\d{3,}$`).test(id)) continue;
      out.push({ id, conhecimento: semMarcacao(c[1]), P: c[col('P')], F: c[col('F')], C: c[col('C')], Ab: c[col('Ab')], V: c[col('V')], dominio: id.slice(0, id.lastIndexOf('-')) });
    }
  }
  return out;
}

/** Nó principal de cada item (BCCT-10 §3), com as faixas expandidas. */
export function lerNosDosItens(md: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const t of tabelas(md)) {
    if (!/^3\. /.test(t.capitulo) || !['Nó principal', 'Nó'].includes(t.cabecalho[0])) continue;
    for (const c of t.linhas) {
      const no = c[0].replace(/`/g, '').trim();
      if (!/^TX-\d+/.test(no)) continue;
      for (const id of idsCitados(c[2] ?? '', PREFIXOS_ITENS)) out.set(id, no);
    }
  }
  return out;
}

export interface LinhaMatriz {
  tx: string;
  titulo: string;
  D: string;
  itens: number;
  C: string;
  verificados: string[];
  lac: string[];
  ach: string[];
  pq: string[];
}

/** Matriz por disciplina (BCCT-10 §4): nível C escrito à mão e as pendências por disciplina. */
export function lerMatriz(md: string): LinhaMatriz[] {
  const out: LinhaMatriz[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'TX' || t.cabecalho[3] !== 'C') continue;
    for (const c of t.linhas) {
      const m = /^(TX-\d{2,})\s+(.*)$/.exec(semMarcacao(c[0]));
      if (!m) continue;
      out.push({
        tx: m[1],
        titulo: m[2].trim(),
        D: (/D\d+/.exec(c[1]) ?? [''])[0],
        itens: Number(c[2]) || 0,
        C: (/C\d/.exec(c[3]) ?? [''])[0],
        verificados: idsCitados(c[4], PREFIXOS_ITENS),
        lac: idsCitados(c[6] ?? '', ['LAC']),
        ach: idsCitados(c[7] ?? '', ['ACH']),
        pq: idsCitados(c[8] ?? '', ['PQ']),
      });
    }
  }
  return out;
}

export interface OportunidadeDoc {
  id: string;
  disciplinas: string[];
  titulo: string;
  dependeDe: string;
  estado: string;
}
export function lerOportunidades(md: string): OportunidadeDoc[] {
  const out: OportunidadeDoc[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'ID' || !t.cabecalho.includes('Oportunidade')) continue;
    for (const c of t.linhas) {
      if (!/^OPO-\d+$/.test(c[0])) continue;
      out.push({ id: c[0], disciplinas: c[1] === 'Todas' ? ['Todas'] : idsCitados(c[1], ['TX']), titulo: semMarcacao(c[2]).replace(/^\(revisão 2\)\s*/, ''), dependeDe: semMarcacao(c[3]), estado: semMarcacao(c[4]).split(/[\s(]/)[0] });
    }
  }
  return out;
}

export interface ContradicaoDoc {
  id: string;
  contradicao: string;
  disciplina: string;
  onde: string;
}
export function lerContradicoes(md: string): ContradicaoDoc[] {
  const out: ContradicaoDoc[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[1] !== 'Contradição') continue;
    for (const c of t.linhas) out.push({ id: semMarcacao(c[0]), contradicao: semMarcacao(c[1]), disciplina: semMarcacao(c[2]), onde: semMarcacao(c[3]) });
  }
  return out;
}

export interface Pendencia {
  id: string;
  titulo: string;
  /** Severidade (ACH), prioridade (LAC) ou onda (PQ). */
  classe: string;
  dominio: string;
  ligados: string[];
}
const primeiraPorId = (xs: Pendencia[]) => {
  const m = new Map<string, Pendencia>();
  for (const x of xs) {
    const ja = m.get(x.id);
    if (ja) ja.ligados = unicos([...ja.ligados, ...x.ligados]);
    else m.set(x.id, x);
  }
  return [...m.values()].sort((a, b) => ordenarIds(a.id, b.id));
};
/** Achados (BCCT-01): ID, severidade, domínio, título. */
export function lerAchados(md: string): Pendencia[] {
  const out: Pendencia[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'ID' || t.cabecalho[1] !== 'Sev.') continue;
    for (const c of t.linhas) if (/^ACH-\d+$/.test(c[0])) out.push({ id: c[0], classe: c[1], dominio: c[2], titulo: semMarcacao(c[3]), ligados: [] });
  }
  return primeiraPorId(out);
}
/** Lacunas (BCCT-03): ID, lacuna, domínio, tipo, prioridade, afeta hoje, PQ. */
export function lerLacunas(md: string): Pendencia[] {
  const out: Pendencia[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'ID' || t.cabecalho[1] !== 'Lacuna') continue;
    for (const c of t.linhas) if (/^LAC-\d+$/.test(c[0])) out.push({ id: c[0], titulo: semMarcacao(c[1]), dominio: c[2], classe: semMarcacao(c[4]), ligados: idsCitados(c[6] ?? '', ['PQ']) });
  }
  return primeiraPorId(out);
}
/** Perguntas do Programa A (BCCT-07): PQ, título, onda, achados e lacunas. */
export function lerPerguntas(md: string): Pendencia[] {
  const out: Pendencia[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'PQ' || t.cabecalho[1] !== 'Título') continue;
    for (const c of t.linhas) if (/^PQ-\d+$/.test(c[0])) out.push({ id: c[0], titulo: semMarcacao(c[1]), classe: semMarcacao(c[2]), dominio: '', ligados: idsCitados(c[3] ?? '', ['ACH', 'LAC']) });
  }
  return primeiraPorId(out);
}

export interface Investigacao {
  id: string;
  frente: string;
  titulo: string;
  tipos: string[];
  /** Ciclo da revisão 2 (B1 a B5), pela seção do BCCT-11 §7 em que está. */
  ciclo: string;
  pq: string[];
}
export function lerInvestigacoes(md: string): Investigacao[] {
  const out: Investigacao[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'PB' || t.cabecalho[1] !== 'Frente') continue;
    const ciclo = (/Ciclo (B\d+)/.exec(t.secao) ?? ['', ''])[1];
    for (const c of t.linhas) {
      if (!/^PB-\d+$/.test(c[0])) continue;
      out.push({ id: c[0], frente: c[1], titulo: semMarcacao(c[2]), tipos: c[3].split('·').map((x) => x.trim()).filter(Boolean), ciclo, pq: idsCitados(c[2], ['PQ']) });
    }
  }
  return out;
}

/** Camada de dependência de cada disciplina (BCCT-09 §12); a transversal fica com −1. */
export function lerCamadas(md: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'Camada') continue;
    for (const c of t.linhas) {
      const n = /\*\*(\d+)\*\*/.exec(c[0]);
      const camada = n ? Number(n[1]) : -1;
      const disc = c[2];
      for (const m of disc.matchAll(/TX-(\d{2,})(?:\s+a\s+TX-(\d{2,}))?/g)) {
        const ini = Number(m[1]);
        const fim = m[2] ? Number(m[2]) : ini;
        for (let k = ini; k <= fim; k++) out.set(`TX-${String(k).padStart(2, '0')}`, camada);
      }
    }
  }
  return out;
}

/** Indicadores do plano (BCCT-10 §7.7), com o valor contado à mão em 2026-12-09. */
export interface IndicadorDoPlano {
  id: string;
  familia: string;
  indicador: string;
  universo: string;
  valor: string;
  fonte: string;
}
export function lerIndicadoresDoPlano(md: string): IndicadorDoPlano[] {
  const out: IndicadorDoPlano[] = [];
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== '#' || t.cabecalho[2] !== 'Indicador') continue;
    for (const c of t.linhas) if (/^I-\d+$/.test(c[0])) out.push({ id: c[0], familia: c[1], indicador: semMarcacao(c[2]), universo: semMarcacao(c[3]), valor: semMarcacao(c[4]), fonte: semMarcacao(c[5]) });
  }
  return out;
}

/** Data da primeira versão no histórico de um documento (tabela Versão | Data | …). */
export function dataDaPrimeiraVersao(md: string): string | null {
  for (const t of tabelas(md)) {
    if (t.cabecalho[0] !== 'Versão' || t.cabecalho[1] !== 'Data') continue;
    const datas = t.linhas.map((c) => c[1]).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
    if (datas.length) return datas[0];
  }
  return null;
}

export function lerFichas(raiz: string): string[] {
  const p = join(raiz, DOCS.fichas);
  if (!existsSync(p)) return [];
  return readdirSync(p)
    .map((n) => (/^(F-\d+)/.exec(n) ?? [])[1])
    .filter((x): x is string => !!x)
    .sort(ordenarIds);
}

// ---------------------------------------------------------------------------------------------- taxonomia (do BCCT-09)

export interface NoTaxonomia {
  id: string;
  titulo: string;
  grau: string;
  ancoras: string[];
  liga_com: string[];
  no_app: string[];
  nos: NoTaxonomia[];
}
export interface DisciplinaTaxonomia extends NoTaxonomia {
  area: string;
  nucleo: boolean;
  prioridade: boolean;
}

const lerNo = (n: Obj): NoTaxonomia => ({
  id: texto(n.id),
  titulo: texto(n.titulo),
  grau: texto(n.grau),
  ancoras: lista(n.ancoras).map(texto),
  liga_com: lista(n.liga_com).map(texto),
  no_app: lista(n.no_app).map(texto),
  nos: lista(n.nos).filter(ehObj).map(lerNo),
});
const todosOsNos = (n: NoTaxonomia): NoTaxonomia[] => n.nos.flatMap((x) => [x, ...todosOsNos(x)]);
const disciplinaDe = (id: string) => (/^TX-\d{2,}/.exec(id) ?? [''])[0];

// ---------------------------------------------------------------------------------------------- registro

export interface EntradaRegistro {
  id: string;
  tipo: Tipo;
  arquivo: string;
  d: Obj;
}

/** Entradas do registro, lidas como o compilador lê (bcct/ sem a pasta dos esquemas). */
export function lerRegistro(raizRegistro: string): EntradaRegistro[] {
  const out: EntradaRegistro[] = [];
  if (!existsSync(raizRegistro)) return out;
  const andar = (pasta: string) => {
    for (const e of readdirSync(pasta, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith('.')) continue;
      const c = join(pasta, e.name);
      const rel = barra(relative(raizRegistro, c));
      if (e.isDirectory()) {
        if (rel !== 'esquemas') andar(c);
        continue;
      }
      if (!e.name.endsWith('.yaml')) continue;
      let d: unknown;
      try {
        d = lerYaml(readFileSync(c, 'utf8'));
      } catch {
        continue;
      }
      if (!ehObj(d) || typeof d.id !== 'string') continue;
      const tipo = tipoDoId(d.id);
      if (tipo) out.push({ id: d.id, tipo, arquivo: rel, d });
    }
  };
  andar(raizRegistro);
  return out;
}

/** Tipos de conhecimento (com estado): fora as fontes, a taxonomia e as oportunidades. */
const TIPOS_DE_CONHECIMENTO = ['cpt', 'eq', 'mod', 'prp', 'grz', 'cst', 'rin', 'cau', 'cv', 'exp'] as const;
const PREFIXO_DO_TIPO: Record<string, string> = { cpt: 'CPT', eq: 'EQ', mod: 'MOD', prp: 'PRP', grz: 'GRZ', cst: 'CST', rin: 'RIN', cau: 'CAU', cv: 'CV', exp: 'EXP', fun: 'FUN', opo: 'OPO', fonte: 'fonte', tx: 'TX' };

// ---------------------------------------------------------------------------------------------- histórico

/** Resumo do registro compilado num instante: o mesmo formato para os commits antigos e para o atual. */
export interface ResumoRegistro {
  compilador: boolean;
  entradas: number;
  porTipo: Record<string, number>;
  erros: number | null;
  avisos: number | null;
  arestas: number | null;
  origens: Record<string, number>;
  casos: number | null;
  casosPassaram: number | null;
  evidencias: number | null;
  diagnosticos: Record<string, number>;
  estados: Record<string, { tipo: string; conteudo: string | null; validacao: string | null; autorizacao: string | null; revisao: string | null; execucao: string | null; uso: string | null; natureza: string | null }>;
}

/** Contagens feitas nos documentos de governança, pelos mesmos leitores, em qualquer instante. */
export interface ResumoDocumentos {
  disciplinas: number;
  nos: number;
  porGrau: Record<string, number>;
  nosD5: string[];
  itens: number;
  porF: Record<string, number>;
  porV: Record<string, number>;
  porConfiabilidade: Record<string, number>;
  achados: number;
  lacunas: number;
  perguntas: number;
  investigacoes: number;
  oportunidades: Record<string, number>;
  contradicoes: number;
  fichas: number;
}

export interface MedicaoTestes {
  total: number;
  passaram: number;
  /** it.fails: falha conhecida, escrita como teste. Ausente nas medições anteriores à RSV-0087. */
  falhas_esperadas?: number;
  falharam: number;
  /** Pulados e “todo”. Ausente nas medições anteriores à RSV-0087. */
  ignorados?: number;
  bcct: number;
  /** Testes adversariais: adversariais.test.ts, complementacao.test.ts e, desde a etapa L, correcoes-l.test.ts. */
  adversariais: number;
  arquivos: number;
  duracao_s: number;
  procedencia: string;
}

export interface Instantaneo {
  rotulo: string;
  descricao: string;
  commit: string;
  data: string;
  procedencia: string;
  registro: ResumoRegistro;
  documentos: ResumoDocumentos;
  testes: MedicaoTestes | null;
}

export interface Historico {
  nota: string;
  instantaneos: Instantaneo[];
}

export const ARQUIVO_HISTORICO = `${PASTA_OBSERVATORIO}/historico.json`;
export const ARQUIVO_MEDICAO = `${PASTA_OBSERVATORIO}/medicao-testes.json`;

export function resumirRegistro(r: ResultadoCompilacao): ResumoRegistro {
  const estados: ResumoRegistro['estados'] = {};
  for (const s of r.estados) estados[s.id] = { tipo: s.tipo, conteudo: s.conteudo ?? null, validacao: s.validacao ?? null, autorizacao: s.autorizacao ?? null, revisao: s.revisao ?? null, execucao: s.execucao ?? null, uso: s.uso ?? null, natureza: s.natureza ?? null };
  const diag: Record<string, number> = {};
  for (const d of r.diagnosticos) diag[`${d.nivel}:${d.codigo}`] = (diag[`${d.nivel}:${d.codigo}`] ?? 0) + 1;
  return {
    compilador: true,
    entradas: r.entradas,
    porTipo: { ...r.porTipo } as Record<string, number>,
    erros: r.erros,
    avisos: r.avisos,
    arestas: r.arestas.length,
    origens: contar(r.arestas.map((a) => a.origem)),
    casos: r.casos.length,
    casosPassaram: r.casos.filter((c) => c.situacao === 'passou').length,
    evidencias: r.evidencias.length,
    diagnosticos: diag,
    estados,
  };
}

/** Lê os documentos de um repositório (atual ou um worktree de um commit antigo) com os leitores acima. */
/** A taxonomia lida direto do BCCT-09, na mesma forma da do registro (para os instantâneos antigos, sem bcct/taxonomia/). */
export function taxonomiaDoDocumento(md: string): DisciplinaTaxonomia[] {
  return lerTaxonomia(md).disciplinas.map((d) => ({
    id: d.id,
    titulo: d.titulo,
    grau: d.grau,
    area: d.area,
    nucleo: d.nucleo,
    prioridade: d.prioridade,
    ancoras: d.ancoras ?? [],
    liga_com: [],
    no_app: [],
    nos: d.nos.map((n) => ({ id: n.id, titulo: n.titulo, grau: n.grau, ancoras: n.ancoras ?? [], liga_com: n.liga_com ?? [], no_app: n.no_app ?? [], nos: [] })),
  }));
}

export function resumirDocumentos(raiz: string): ResumoDocumentos {
  const ler = (p: string) => (existsSync(join(raiz, p)) ? readFileSync(join(raiz, p), 'utf8') : '');
  const tax = taxonomiaDoDocumento(ler(DOCS.taxonomia));
  const nos = tax.flatMap((d) => todosOsNos(d).filter((n) => n.id.split('.').length === 2));
  const itens = lerItens(ler(DOCS.inventario));
  const opo = lerOportunidades(ler(DOCS.cobertura));
  return {
    disciplinas: tax.length,
    nos: nos.length,
    porGrau: contar(tax.map((d) => d.grau)),
    nosD5: nos.filter((n) => Number(n.grau.slice(1)) >= 5).map((n) => n.id),
    itens: itens.length,
    porF: contar(itens.map((i) => i.F)),
    porV: contar(itens.map((i) => i.V)),
    porConfiabilidade: contar(itens.map((i) => i.C)),
    achados: lerAchados(ler(DOCS.auditoria)).length,
    lacunas: lerLacunas(ler(DOCS.lacunas)).length,
    perguntas: lerPerguntas(ler(DOCS.plano)).length,
    investigacoes: lerInvestigacoes(ler(DOCS.expansao)).length,
    oportunidades: contar(opo.map((o) => o.estado)),
    contradicoes: lerContradicoes(ler(DOCS.cobertura)).length,
    fichas: lerFichas(raiz).length,
  };
}

// ---------------------------------------------------------------------------------------------- resultado

export type Familia = 'mapa' | 'documental' | 'cientifico' | 'governanca' | 'pesquisa' | 'aplicacao' | 'evolucao';
export const FAMILIAS: Record<Familia, string> = {
  mapa: 'Mapa',
  documental: 'Documental',
  cientifico: 'Científico',
  governanca: 'Governança',
  pesquisa: 'Pesquisa',
  aplicacao: 'Aplicação',
  evolucao: 'Evolução',
};

export interface Indicador {
  id: string;
  familia: Familia;
  titulo: string;
  /** O conjunto contado, com o tamanho quando ele é finito e conhecido (§7.5, regra 2). */
  universo: string;
  tamanhoDoUniverso: number | null;
  /** Contagens por categoria; null quando o indicador não é computável. */
  valores: Record<string, number> | null;
  /** Leitura do valor em uma linha, sem percentual. */
  texto: string;
  /** Listas que sustentam a contagem (IDs). */
  listas: Record<string, string[]>;
  /** De onde a contagem saiu. */
  fonte: string;
  /** O valor contado à mão no plano (BCCT-10 §7.7, 2026-12-09). */
  noPlano: string;
  computavel: boolean;
  nota?: string;
}

export type Gravidade = 'erro' | 'aviso';
export type SituacaoAlerta = 'sem-ocorrencia' | 'com-ocorrencia' | 'legado' | 'nao-verificavel';
export interface Alerta {
  id: string;
  alerta: string;
  gravidade: Gravidade;
  situacao: SituacaoAlerta;
  ocorrencias: string[];
  como: string;
}

export interface NivelC {
  nivel: string;
  motivo: string;
}

export interface PaginaDisciplina {
  id: string;
  titulo: string;
  area: string;
  nucleo: boolean;
  prioridade: boolean;
  grau: string;
  camada: number | null;
  nos: number;
  nosComEntrada: string[];
  ancoras: number;
  ancorasSemEntrada: { no: string; ancora: string }[];
  itens: string[];
  itensPorV: Record<string, number>;
  itensDivida: string[];
  itensF0aF2: string[];
  entradasPrincipais: { id: string; tipo: string; conteudo: string | null; validacao: string | null; autorizacao: string | null; execucao: string | null; uso: string | null; revisao: string | null }[];
  entradasSecundarias: string[];
  C: NivelC;
  Cdocumentado: string;
  lac: string[];
  ach: string[];
  pq: string[];
  contradicoes: string[];
  dependencias: string[];
  usos: string[];
  oportunidades: string[];
  investigacoes: string[];
  ligaCom: string[];
  citadaPor: string[];
}

export interface ItemFila {
  posicao: number;
  id: string;
  titulo: string;
  programa: 'A' | 'B';
  criterios: { seguranca: boolean; prioridadeCientifica: boolean | null; ondaPQ: number | null; camada: number | null; ciclo: string | null };
  disciplina: string | null;
  porque: string;
}

export interface Diferenca {
  de: string;
  para: string;
  criadas: string[];
  retiradas: string[];
  mudaram: { id: string; eixo: string; antes: string | null; depois: string | null }[];
  documentos: { campo: string; antes: string; depois: string }[];
  testes: { campo: string; antes: number; depois: number }[];
}

export interface Observatorio {
  versao: 1;
  /** Data de referência dos relatórios: a da medição dos testes (determinística: muda só quando a medição muda). */
  dataDeReferencia: string;
  regras: string[];
  indicadores: Indicador[];
  disciplinas: PaginaDisciplina[];
  alertas: Alerta[];
  fila: { criterios: string[]; programaA: ItemFila[]; programaB: ItemFila[] };
  historico: Instantaneo[];
  diferencas: Diferenca[];
  comparacao: {
    app: { universo: string; total: number; porF: Record<string, number>; porV: Record<string, number>; porConfiabilidade: Record<string, number>; porP: Record<string, number>; porAb: Record<string, number>; disciplinas: number };
    registro: { universo: string; total: number; porE: Record<string, number>; porVC: Record<string, number>; porX: Record<string, number>; porA: Record<string, number>; porU: Record<string, number>; porR: Record<string, number>; porNatureza: Record<string, number>; disciplinas: number };
    porDisciplina: { id: string; titulo: string; itens: number; entradas: number; C: string; Cdocumentado: string }[];
  };
  compilador: { erros: number; avisos: number; informacoes: number; porCodigo: Record<string, number> };
}

export const REGRAS = [
  'Sem percentual: os valores são contagens, sempre com o universo escrito (BCCT-10 §7.5, regras 1 e 2).',
  'As famílias de indicadores nunca se somam: maturidade documental não é conhecimento validado (BCCT-10 §1.4, regra 4).',
  'Verificação não é validação: X1, V3 e casos de verificação que passam não sobem a VC (BCCT-10 §1.3).',
  'O que não dá para medir automaticamente aparece como não verificável ou não computável, nunca como zero.',
  'Gerado do registro e dos documentos: ninguém edita estes relatórios à mão (BCCT-10 §7.5, regra 4).',
  'Nenhuma disciplina recebe rótulo de fim: o mapa cresce sem teto (BCCT-09 §13).',
];

// ---------------------------------------------------------------------------------------------- cálculo

export interface OpcoesObservatorio {
  raizRepositorio: string;
  raizRegistro?: string;
  compilacao?: ResultadoCompilacao;
  historico?: Historico;
  medicao?: MedicaoTestes & { data: string };
  /** Rótulo do instantâneo atual no histórico (padrão: L). */
  rotuloAtual?: string;
  descricaoAtual?: string;
}

/** Disciplinas da taxonomia no registro (bcct/taxonomia/), na forma de árvore. */
export function taxonomiaDoRegistro(entradas: EntradaRegistro[]): DisciplinaTaxonomia[] {
  return entradas
    .filter((e) => e.tipo === 'tx')
    .map((e) => ({ ...lerNo(e.d), area: texto(e.d.area), nucleo: e.d.nucleo === true, prioridade: e.d.prioridade === true }))
    .sort((a, b) => ordenarIds(a.id, b.id));
}

const ORDEM = {
  F: ['F0', 'F1', 'F2', 'F3', 'F4', 'F5'],
  V: ['V0', 'V1', 'V2', 'V3', 'V4', 'V5'],
  Conf: ['A', 'B', 'C', 'D', 'E'],
  P: ['P1', 'P2', 'P3', 'P4', 'P5', '—'],
  Ab: ['Am', 'Pa', 'Re'],
  E: ['E0', 'E1', 'E2', 'E3'],
  VC: ['VC0', 'VC1', 'VC2', 'VC3'],
  X: ['X0', 'X1'],
  A: ['A0', 'A1', 'AL'],
  U: ['U0', 'U1'],
  R: ['R0', 'R1', 'R2', 'R3'],
  D: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'],
} as const;
export { ORDEM as ORDEM_DAS_ESCALAS };

/** Contagem em todas as categorias da escala, com zero explícito, mais as que a escala não previa. */
export function porEscala(xs: Iterable<string | null | undefined>, escala: readonly string[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const k of escala) m[k] = 0;
  for (const x of xs) {
    const k = x ?? 'sem valor';
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
}
const textoContagem = (m: Record<string, number>) =>
  Object.entries(m)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');

/** Uma linha de código que apresenta a pontuação heurística como porcentagem (alerta AL-03, ACH-27). */
export interface OcorrenciaPontuacao {
  /** Caminho a partir da raiz, com barras normais. */
  arquivo: string;
  linha: number;
  /** A linha sem os espaços das pontas: é ela, e não o número da linha, que identifica a ocorrência. */
  trecho: string;
  /** Qual padrão casou. */
  regra: 'pontuacao-vezes-100' | 'pontuacao-com-porcentagem' | 'texto-com-porcentagem';
}

/**
 * Padrões da varredura textual do AL-03 (ACH-27):
 * - a pontuação multiplicada por 100, em qualquer contexto (também largura de barra: uma barra de 0 a 100 é lida
 *   como porcentagem);
 * - uma linha que fala da pontuação e tem o sinal de porcentagem;
 * - texto que escreve nota, índice, pontuação ou hipótese com um número seguido do sinal de porcentagem
 *   (“nota abaixo de 40%”, “nota de 0 a 100%”).
 */
const REGRAS_PONTUACAO: [OcorrenciaPontuacao['regra'], RegExp][] = [
  ['pontuacao-vezes-100', /pontuac[aã]o\w*\s*\)?\s*\*\s*100\b/i],
  ['pontuacao-com-porcentagem', /pontuac[aã]o[^\n]*%|%[^\n]*pontuac[aã]o/i],
  ['texto-com-porcentagem', /(?:^|[^\p{L}\d_])(nota|[ií]ndice|pontua[cç][aã]o|hip[oó]tese)s?(?![\p{L}])[^'"`\n]{0,40}\d+\s*%/iu],
];

/** Varre src/ e netlify/ e devolve cada linha que casa com um padrão do AL-03, com o primeiro padrão que casou. */
export function ocorrenciasDePontuacao(raiz: string, pastas = ['src', 'netlify']): OcorrenciaPontuacao[] {
  const out: OcorrenciaPontuacao[] = [];
  const andar = (p: string) => {
    if (!existsSync(p)) return;
    for (const e of readdirSync(p, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const c = join(p, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') andar(c);
        continue;
      }
      if (!/\.(ts|tsx|js|mjs|jsx)$/.test(e.name)) continue;
      readFileSync(c, 'utf8')
        .split('\n')
        .forEach((l, i) => {
          const regra = REGRAS_PONTUACAO.find(([, re]) => re.test(l));
          if (regra) out.push({ arquivo: barra(relative(raiz, c)), linha: i + 1, trecho: l.trim(), regra: regra[0] });
        });
    }
  };
  for (const p of pastas) andar(join(raiz, p));
  return out;
}

/** As ocorrências como “arquivo:linha”. */
export function pontuacaoComoPercentual(raiz: string, pastas = ['src', 'netlify']): string[] {
  return ocorrenciasDePontuacao(raiz, pastas).map((o) => `${o.arquivo}:${o.linha}`);
}

/** Exceção aprovada do AL-03: vale para uma linha exata de um arquivo, nunca para o arquivo inteiro. */
export interface ExcecaoPontuacao {
  arquivo: string;
  /** A linha inteira, sem os espaços das pontas, como ocorrenciasDePontuacao a devolve. */
  trecho: string;
  /** Por que a linha pode ficar, e quem aprovou. */
  motivo: string;
}

/**
 * Exceções do AL-03, por ocorrência. Até o ACH-27 a lista era de arquivos inteiros (LEGADO_PONTUACAO_PERCENTUAL), e uma
 * ocorrência nova num desses arquivos passava por legado. As três ocorrências daquela lista foram corrigidas com a
 * aprovação do Júlio (2026-12-23), e a lista ficou vazia. Uma exceção nova precisa de aprovação e vale só para a linha
 * exata: mudar a linha, ou escrever outra igual em outro arquivo, volta a dar erro.
 */
export const EXCECOES_PONTUACAO_PERCENTUAL: readonly ExcecaoPontuacao[] = [];

/** Separa as ocorrências em exceções aprovadas (linha exata) e novas. */
export function classificarPontuacao(
  ocorrencias: readonly OcorrenciaPontuacao[],
  excecoes: readonly ExcecaoPontuacao[] = EXCECOES_PONTUACAO_PERCENTUAL,
): { excecoes: OcorrenciaPontuacao[]; novas: OcorrenciaPontuacao[] } {
  const aprovada = (o: OcorrenciaPontuacao) => excecoes.some((x) => x.arquivo === o.arquivo && x.trecho === o.trecho);
  return { excecoes: ocorrencias.filter(aprovada), novas: ocorrencias.filter((o) => !aprovada(o)) };
}

const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function observar(op: OpcoesObservatorio): Observatorio {
  const raiz = op.raizRepositorio;
  const raizRegistro = op.raizRegistro ?? join(raiz, 'bcct');
  const r = op.compilacao ?? compilar({ raizRegistro, raizRepositorio: raiz });
  const ler = (p: string) => (existsSync(join(raiz, p)) ? readFileSync(join(raiz, p), 'utf8') : '');
  const md = {
    inventario: ler(DOCS.inventario),
    auditoria: ler(DOCS.auditoria),
    lacunas: ler(DOCS.lacunas),
    plano: ler(DOCS.plano),
    taxonomia: ler(DOCS.taxonomia),
    cobertura: ler(DOCS.cobertura),
    expansao: ler(DOCS.expansao),
  };

  const registro = lerRegistro(raizRegistro);
  const porId = new Map(registro.map((e) => [e.id, e]));
  const tax = taxonomiaDoRegistro(registro);
  const estados = new Map(r.estados.map((s) => [s.id, s]));
  const conhecimento = registro.filter((e) => (TIPOS_DE_CONHECIMENTO as readonly string[]).includes(e.tipo));
  const fontes = registro.filter((e) => e.tipo === 'fonte');

  const itens = lerItens(md.inventario);
  const noDoItem = lerNosDosItens(md.cobertura);
  const matriz = new Map(lerMatriz(md.cobertura).map((l) => [l.tx, l]));
  const opoDoc = lerOportunidades(md.cobertura);
  const contradicoesDoc = lerContradicoes(md.cobertura);
  const achados = lerAchados(md.auditoria);
  const lacunas = lerLacunas(md.lacunas);
  const perguntas = lerPerguntas(md.plano);
  const investigacoes = lerInvestigacoes(md.expansao);
  const camadas = lerCamadas(md.taxonomia);
  const plano = new Map(lerIndicadoresDoPlano(md.cobertura).map((i) => [i.id, i]));
  const fichas = lerFichas(raiz);
  const dataContradicoes = dataDaPrimeiraVersao(md.cobertura);

  const anteriores = op.historico?.instantaneos ?? [];
  const dataRef = op.medicao?.data ?? anteriores.at(-1)?.data.slice(0, 10) ?? '2026-12-17';
  const rotulo = op.rotuloAtual ?? 'R';
  const testesAtuais: MedicaoTestes | null = op.medicao
    ? { total: op.medicao.total, passaram: op.medicao.passaram, falhas_esperadas: op.medicao.falhas_esperadas, falharam: op.medicao.falharam, ignorados: op.medicao.ignorados, bcct: op.medicao.bcct, adversariais: op.medicao.adversariais, arquivos: op.medicao.arquivos, duracao_s: op.medicao.duracao_s, procedencia: op.medicao.procedencia }
    : null;
  const atual: Instantaneo = {
    rotulo,
    descricao: op.descricaoAtual ?? 'Etapa R em andamento: branch de integração, com a main do app incorporada na Fase 0',
    commit: 'árvore de trabalho na geração',
    data: dataRef,
    procedencia: `registro compilado e documentos lidos na geração; testes: ${testesAtuais ? `medição de ${dataRef} (${ARQUIVO_MEDICAO})` : 'sem medição'}`,
    registro: resumirRegistro(r),
    documentos: resumirDocumentos(raiz),
    testes: testesAtuais,
  };
  const historico = [...anteriores.filter((h) => h.rotulo !== rotulo), atual];

  // Nós citados pelas entradas (principal e secundários), e o mapa nó → entradas.
  const principal = new Map<string, string[]>();
  const secundario = new Map<string, string[]>();
  for (const e of registro) {
    const np = texto(e.d.no_principal);
    if (np) principal.set(np, [...(principal.get(np) ?? []), e.id]);
    for (const s of lista(e.d.nos_secundarios).map(texto)) secundario.set(s, [...(secundario.get(s) ?? []), e.id]);
  }
  /** Um nó tem entrada quando alguma entrada o cita (como principal ou secundário) ou cita um descendente dele. */
  const temEntrada = (id: string) => [...principal.keys(), ...secundario.keys()].some((n) => n === id || n.startsWith(`${id}.`));

  // Arestas do grafo compilado, por entrada.
  const arestasDe = (id: string, tipos: string[]) => r.arestas.filter((a) => a.de === id && tipos.includes(a.tipo)).map((a) => `${a.tipo} ${a.para}`);

  // IDs de pendências e investigações citados em qualquer texto do registro.
  const citados = new Set<string>();
  const varrer = (x: unknown) => {
    if (typeof x === 'string') for (const id of idsCitados(x, ['PQ', 'PB', 'LAC', 'ACH', 'OPO'])) citados.add(id);
    else if (Array.isArray(x)) x.forEach(varrer);
    else if (ehObj(x)) Object.values(x).forEach(varrer);
  };
  for (const e of registro.filter((x) => x.tipo !== 'tx')) varrer(e.d);

  // ------------------------------------------------------------------ indicadores
  const ind: Indicador[] = [];
  const add = (i: Omit<Indicador, 'noPlano' | 'listas'> & { listas?: Record<string, string[]> }) =>
    ind.push({ listas: {}, ...i, noPlano: plano.get(i.id)?.valor ?? 'não consta do plano' });

  const nosSub = tax.flatMap((d) => todosOsNos(d).filter((n) => n.id.split('.').length === 2));
  const todos = tax.flatMap((d) => todosOsNos(d));
  add({
    id: 'I-01',
    familia: 'mapa',
    titulo: 'Disciplinas por grau D',
    universo: `${tax.length} disciplinas da taxonomia no registro (bcct/taxonomia/)`,
    tamanhoDoUniverso: tax.length,
    valores: porEscala(tax.map((d) => d.grau), ['D3', 'D4']),
    texto: `${textoContagem(porEscala(tax.map((d) => d.grau), ['D3', 'D4']))}, de ${tax.length} disciplinas`,
    fonte: 'bcct/taxonomia/TX-nn.yaml (gerado do BCCT-09 por tools/bcct/taxonomia.ts)',
    computavel: true,
    nota: 'O grau D mede o desdobramento do mapa, não o conhecimento: o mapa cresce sem que nada tenha sido pesquisado.',
  });
  add({
    id: 'I-02',
    familia: 'mapa',
    titulo: 'Subdisciplinas com código',
    universo: 'Nós TX-nn.m da taxonomia no registro',
    tamanhoDoUniverso: null,
    valores: { subdisciplinas: nosSub.length },
    texto: `${nosSub.length} subdisciplinas com código TX-nn.m, em ${tax.length} disciplinas`,
    fonte: 'bcct/taxonomia/',
    computavel: true,
  });
  const d5 = nosSub.filter((n) => Number(n.grau.slice(1)) >= 5);
  add({
    id: 'I-03',
    familia: 'mapa',
    titulo: 'Subdisciplinas em D5 ou mais',
    universo: `${nosSub.length} subdisciplinas`,
    tamanhoDoUniverso: nosSub.length,
    valores: { 'D5 ou mais': d5.length },
    texto: `${d5.length} de ${nosSub.length} subdisciplinas (${d5.map((n) => n.id).join(', ')})`,
    listas: { nos: d5.map((n) => n.id) },
    fonte: 'bcct/taxonomia/',
    computavel: true,
  });
  const ancorasDe = (d: NoTaxonomia) => [d, ...todosOsNos(d)].flatMap((n) => n.ancoras.map((a) => ({ no: n.id, ancora: a })));
  const ancoras = tax.flatMap(ancorasDe);
  const ancorasSem = ancoras.filter((a) => !temEntrada(a.no));
  const nosComAncora = unicos(ancoras.map((a) => a.no));
  add({
    id: 'I-04',
    familia: 'mapa',
    titulo: 'Lacunas da taxonomia: âncoras sem entrada',
    universo: `${ancoras.length} âncoras de pesquisa em ${nosComAncora.length} nós`,
    tamanhoDoUniverso: ancoras.length,
    valores: { 'âncoras sem entrada': ancorasSem.length, 'âncoras em nó com entrada': ancoras.length - ancorasSem.length },
    texto: `${ancorasSem.length} de ${ancoras.length} âncoras estão em nós sem nenhuma entrada do registro; ${ancoras.length - ancorasSem.length} estão em nós que têm entrada (o que não quer dizer que a âncora foi pesquisada)`,
    listas: { 'nós com âncora e com entrada': unicos(ancoras.filter((a) => temEntrada(a.no)).map((a) => a.no)) },
    fonte: 'bcct/taxonomia/ × no_principal e nos_secundarios das entradas',
    computavel: true,
    nota: 'A âncora conta como coberta quando o nó dela (ou um descendente) é citado por alguma entrada. Isso é um limite superior: a entrada pode tratar de outra âncora do mesmo nó.',
  });
  const porTipoConh = porEscala(conhecimento.map((e) => PREFIXO_DO_TIPO[e.tipo]), ['CPT', 'EQ', 'MOD', 'PRP', 'GRZ', 'CST', 'RIN', 'CAU', 'CV', 'EXP']);
  const porE = porEscala(conhecimento.map((e) => estados.get(e.id)?.conteudo), ORDEM.E);
  add({
    id: 'I-05',
    familia: 'documental',
    titulo: 'Entradas por tipo e por estado E',
    universo: `${conhecimento.length} entradas de conhecimento do registro (fora fontes, taxonomia e oportunidades)`,
    tamanhoDoUniverso: conhecimento.length,
    valores: { ...Object.fromEntries(Object.entries(porTipoConh).map(([k, v]) => [`tipo ${k}`, v])), ...Object.fromEntries(Object.entries(porE).map(([k, v]) => [`estado ${k}`, v])) },
    texto: `por tipo: ${textoContagem(porTipoConh)}; por estado E: ${textoContagem(porE)}; de ${conhecimento.length} entradas`,
    listas: Object.fromEntries(ORDEM.E.map((k) => [k, conhecimento.filter((e) => estados.get(e.id)?.conteudo === k).map((e) => e.id)])),
    fonte: 'bcct/ (compilador: estados)',
    computavel: true,
  });
  const eqs = conhecimento.filter((e) => e.tipo === 'eq');
  const errosMat = (id: string) => r.diagnosticos.filter((d) => d.id === id && d.nivel === 'erro' && d.camada === 'matematica');
  const eqOk = eqs.filter((e) => lista(e.d.formas).length > 0 && errosMat(e.id).length === 0);
  add({
    id: 'I-06',
    familia: 'documental',
    titulo: 'Equações com checagem dimensional aprovada',
    universo: `${eqs.length} entradas EQ`,
    tamanhoDoUniverso: eqs.length,
    valores: { aprovadas: eqOk.length, 'formas conferidas': eqOk.reduce((s, e) => s + lista(e.d.formas).length, 0) },
    texto: `${eqOk.length} de ${eqs.length} equações, com ${eqOk.reduce((s, e) => s + lista(e.d.formas).length, 0)} formas conferidas sem erro de dimensão`,
    listas: { aprovadas: eqOk.map((e) => e.id) },
    fonte: 'compilador: conferirExpressao e unidades (camada matemática)',
    computavel: true,
    nota: 'Consistência dimensional não é prova física: uma fórmula pode ter as dimensões certas e estar errada.',
  });
  const mods = conhecimento.filter((e) => e.tipo === 'mod');
  const modDom = mods.filter((e) => ehObj(e.d.dominio));
  const modValidade = mods.filter((e) => texto(e.d.validade) || ehObj(e.d.dominio));
  add({
    id: 'I-07',
    familia: 'documental',
    titulo: 'Modelos com domínio de validade',
    universo: `${mods.length} ${mods.length === 1 ? 'entrada' : 'entradas'} MOD`,
    tamanhoDoUniverso: mods.length,
    valores: { 'com validade escrita': modValidade.length, 'com domínio estruturado': modDom.length, 'com pontos verificados': mods.filter((e) => (estados.get(e.id)?.dominios?.verificado.pontos.length ?? 0) > 0).length },
    texto: `${modValidade.length} de ${mods.length} modelos com validade escrita; ${modDom.length} com domínio estruturado (variáveis e intervalos); declarar o domínio não demonstra cobertura`,
    listas: { 'com validade escrita': modValidade.map((e) => e.id), 'com domínio estruturado': modDom.map((e) => e.id) },
    fonte: 'bcct/ (campo dominio) e compilador (domínios verificado e validado)',
    computavel: true,
  });
  add({
    id: 'I-08',
    familia: 'documental',
    titulo: 'Fichas de teoria',
    universo: 'docs/teoria/fichas/',
    tamanhoDoUniverso: null,
    valores: { fichas: fichas.length },
    texto: `${fichas.length} fichas (${fichas.join(', ')})`,
    listas: { fichas },
    fonte: 'pasta docs/teoria/fichas/',
    computavel: true,
  });
  const porF = porEscala(itens.map((i) => i.F), ORDEM.F);
  add({
    id: 'I-09',
    familia: 'documental',
    titulo: 'Itens do app por fundamentação F',
    universo: `${itens.length} itens do inventário (BCCT-02)`,
    tamanhoDoUniverso: itens.length,
    valores: porF,
    texto: `${textoContagem(porF)}, de ${itens.length} itens`,
    fonte: 'BCCT-02, coluna F das tabelas do inventário',
    computavel: true,
  });
  const porAcesso = porEscala(fontes.map((f) => texto(f.d.acesso)), ['direto', 'transcricao', 'citacao', 'alvo']);
  const comHash = fontes.filter((f) => typeof f.d.hash_original === 'string');
  const comAvaliacao = fontes.filter((f) => ehObj(f.d.avaliacao) && ['metodologia', 'qualidade_da_evidencia', 'dominio', 'condicoes_experimentais', 'aplicabilidade', 'atualidade', 'independencia'].every((k) => texto((f.d.avaliacao as Obj)[k])));
  add({
    id: 'I-10',
    familia: 'documental',
    titulo: 'Referências verificadas no registro de fontes',
    universo: `${fontes.length} fontes registradas (bcct/fontes/)`,
    tamanhoDoUniverso: fontes.length,
    valores: { ...porAcesso, 'com hash do original': comHash.length, 'com avaliação nos sete critérios': comAvaliacao.length },
    texto: `acesso direto ${porAcesso.direto}, transcrição ${porAcesso.transcricao}, por citação ${porAcesso.citacao}, alvo (não consultada) ${porAcesso.alvo}; ${comHash.length} com hash do original; ${comAvaliacao.length} com avaliação nos sete critérios do BCCT-06 §4.4; de ${fontes.length} fontes`,
    listas: { alvo: fontes.filter((f) => f.d.acesso === 'alvo').map((f) => f.id), 'por citação': fontes.filter((f) => f.d.acesso === 'citacao').map((f) => f.id), 'com avaliação completa': comAvaliacao.map((f) => f.id) },
    fonte: 'bcct/fontes/ (campos acesso, hash_original e avaliacao)',
    computavel: true,
    nota: 'Acesso direto quer dizer que alguém abriu o documento; não quer dizer que cada valor citado foi conferido. A conferência de cada local está nas entradas.',
  });
  const porV = porEscala(itens.map((i) => i.V), ORDEM.V);
  add({
    id: 'I-11',
    familia: 'cientifico',
    titulo: 'Itens do app por nível de verificação V',
    universo: `${itens.length} itens do inventário`,
    tamanhoDoUniverso: itens.length,
    valores: porV,
    texto: `${textoContagem(porV)}, de ${itens.length} itens`,
    fonte: 'BCCT-02, coluna V',
    computavel: true,
    nota: 'V1 a V3 são verificação (o código faz o que a fonte diz); só V4 e V5 validam.',
  });
  const v45 = itens.filter((i) => i.V === 'V4' || i.V === 'V5');
  add({
    id: 'I-12',
    familia: 'cientifico',
    titulo: 'Itens do app com validação V4 ou V5',
    universo: `${itens.length} itens do inventário`,
    tamanhoDoUniverso: itens.length,
    valores: { 'V4 ou V5': v45.length },
    texto: `${v45.length} de ${itens.length} itens`,
    listas: { itens: v45.map((i) => i.id) },
    fonte: 'BCCT-02, coluna V',
    computavel: true,
  });
  const porConf = porEscala(itens.map((i) => i.C), ORDEM.Conf);
  add({
    id: 'I-13',
    familia: 'cientifico',
    titulo: 'Itens do app por confiabilidade',
    universo: `${itens.length} itens do inventário`,
    tamanhoDoUniverso: itens.length,
    valores: porConf,
    texto: `${textoContagem(porConf)}, de ${itens.length} itens`,
    listas: { 'D ou E': itens.filter((i) => i.C === 'D' || i.C === 'E').map((i) => i.id) },
    fonte: 'BCCT-02, coluna C',
    computavel: true,
  });
  const porVC = porEscala(conhecimento.map((e) => estados.get(e.id)?.validacao), ORDEM.VC);
  const porIndep = contar(r.casos.map((c) => c.independencia));
  const porClasse = contar(r.casos.map((c) => c.comparacao ?? 'sem classe'));
  add({
    id: 'I-14',
    familia: 'cientifico',
    titulo: 'Entradas por nível VC e casos de validação por grau de independência',
    universo: `${conhecimento.length} entradas de conhecimento; ${r.casos.length} casos CV executados`,
    tamanhoDoUniverso: conhecimento.length,
    valores: { ...Object.fromEntries(Object.entries(porVC).map(([k, v]) => [`entradas ${k}`, v])), ...Object.fromEntries(Object.entries(porIndep).map(([k, v]) => [`casos ${k}`, v])) },
    texto: `entradas: ${textoContagem(porVC)}; casos por independência: ${textoContagem(porIndep)}; casos por classe de comparação: ${textoContagem(porClasse)}; ${r.casos.filter((c) => c.situacao === 'passou').length} de ${r.casos.length} casos passaram`,
    listas: { 'VC1 ou mais': conhecimento.filter((e) => ['VC1', 'VC2', 'VC3'].includes(estados.get(e.id)?.validacao ?? '')).map((e) => e.id), 'casos de validação empírica': r.casos.filter((c) => c.comparacao === 'validacao-empirica').map((c) => c.id) },
    fonte: 'compilador: estados e casos',
    computavel: true,
    nota: 'Um caso de verificação que passa não é validação. Só a classe “validação empírica” (grau experimento ou campo) sobe a VC, e a VC vale só no escopo demonstrado.',
  });
  const porA = porEscala(conhecimento.map((e) => estados.get(e.id)?.autorizacao), ORDEM.A);
  add({
    id: 'I-15',
    familia: 'governanca',
    titulo: 'Itens do app com autorização AL e entradas com A1',
    universo: `${itens.length} itens em uso no app; ${conhecimento.length} entradas do registro`,
    tamanhoDoUniverso: itens.length,
    valores: { 'itens AL': itens.length, ...Object.fromEntries(Object.entries(porA).map(([k, v]) => [`entradas ${k}`, v])) },
    texto: `itens: AL ${itens.length} de ${itens.length} (por definição, BCCT-12 §4.6: tudo o que o app usava antes da governança é legado); entradas: ${textoContagem(porA)}`,
    fonte: 'BCCT-12 §4.6 (itens) e compilador (entradas)',
    computavel: true,
    nota: 'AL não é aprovação retroativa. A1 só existe com ficha e decisão registrada do Júlio; o Observatório não promove ninguém.',
  });
  const porSev = contar(achados.map((a) => a.classe));
  const porPrior = contar(lacunas.map((l) => l.classe));
  const porOnda = contar(perguntas.map((p) => `onda ${p.classe}`));
  const pendCitadas = [...citados].filter((id) => /^(PQ|LAC|ACH)-/.test(id)).sort(ordenarIds);
  add({
    id: 'I-16',
    familia: 'pesquisa',
    titulo: 'Lacunas, achados e perguntas do Programa A',
    universo: 'BCCT-01, BCCT-03 e BCCT-07',
    tamanhoDoUniverso: null,
    valores: { LAC: lacunas.length, ACH: achados.length, PQ: perguntas.length, 'citadas por entradas do registro': pendCitadas.length },
    texto: `${lacunas.length} LAC (${textoContagem(porPrior)}); ${achados.length} ACH (${textoContagem(porSev)}); ${perguntas.length} PQ (${textoContagem(porOnda)}); ${pendCitadas.length} delas citadas por entradas do registro`,
    listas: { 'citadas pelo registro': pendCitadas },
    fonte: 'tabelas dos documentos; registro (textos que citam os IDs)',
    computavel: true,
    nota: 'Os documentos não têm campo de situação para LAC, ACH e PQ: “respondida” ou “fechada” não é computável. Citação pelo registro não quer dizer que a pendência foi resolvida.',
  });
  const porCiclo = porEscala(investigacoes.map((p) => p.ciclo), ['B1', 'B2', 'B3', 'B4', 'B5']);
  const pbCitadas = [...citados].filter((id) => id.startsWith('PB-')).sort(ordenarIds);
  add({
    id: 'I-17',
    familia: 'pesquisa',
    titulo: 'Investigações do Programa B por situação',
    universo: `${investigacoes.length} investigações PB registradas (BCCT-11 §7)`,
    tamanhoDoUniverso: investigacoes.length,
    valores: { ...porCiclo, 'citadas por entradas do registro': pbCitadas.length },
    texto: `${investigacoes.length} propostas, por ciclo: ${textoContagem(porCiclo)}; ${pbCitadas.length} citadas por entradas do registro`,
    listas: { 'citadas pelo registro': pbCitadas },
    fonte: 'BCCT-11 §7 e registro',
    computavel: true,
    nota: 'O BCCT-11 não tem campo de situação por investigação: “concluída” não é computável e não é inferida da citação.',
  });
  const contradizReg = r.arestas.filter((a) => a.tipo === 'contradiz' && a.origem === 'explicita');
  add({
    id: 'I-18',
    familia: 'pesquisa',
    titulo: 'Contradições abertas',
    universo: 'BCCT-10 §6.1 e relações contradiz do registro',
    tamanhoDoUniverso: null,
    valores: { 'BCCT-10 §6.1': contradicoesDoc.length, 'contradiz no registro': contradizReg.length },
    texto: `${contradicoesDoc.length} na matriz (§6.1) e ${contradizReg.length} relações contradiz no registro`,
    listas: { 'BCCT-10 §6.1': contradicoesDoc.map((c) => c.id) },
    fonte: 'BCCT-10 §6.1; compilador (arestas)',
    computavel: true,
  });
  const opoReg = registro.filter((e) => e.tipo === 'opo');
  const estadoOpo = (o: OportunidadeDoc) => {
    const e = porId.get(o.id);
    return e ? texto(e.d.situacao) || o.estado : o.estado;
  };
  const porEstadoOpo = porEscala(opoDoc.map(estadoOpo), ['registrada', 'analisada', 'priorizada', 'aprovada', 'implementada', 'descartada']);
  add({
    id: 'I-19',
    familia: 'aplicacao',
    titulo: 'Oportunidades por estado',
    universo: `${opoDoc.length} OPO registradas (BCCT-10 §5.3); ${opoReg.length} com entrada no registro`,
    tamanhoDoUniverso: opoDoc.length,
    valores: porEstadoOpo,
    texto: `${textoContagem(porEstadoOpo)}, de ${opoDoc.length} oportunidades; o estado do registro tem precedência sobre o da tabela`,
    listas: { 'no registro': opoReg.map((e) => e.id) },
    fonte: 'BCCT-10 §5.3 e bcct/oportunidades/',
    computavel: true,
    nota: 'Nenhuma oportunidade é implementada sem aprovação do Júlio (BCCT-11 §15.4).',
  });
  const e2 = conhecimento.filter((e) => ['E2', 'E3'].includes(estados.get(e.id)?.conteudo ?? ''));
  const semUso = e2.filter((e) => estados.get(e.id)?.uso === 'U0');
  add({
    id: 'I-20',
    familia: 'aplicacao',
    titulo: 'Conhecimento sem aplicação prática',
    universo: `${e2.length} entradas com E ≥ E2`,
    tamanhoDoUniverso: e2.length,
    valores: { 'E ≥ E2 e U0': semUso.length },
    texto: `${semUso.length} de ${e2.length} entradas documentadas não têm uso no app (U0); cada uma é candidata a oportunidade, nunca obrigação`,
    listas: { 'sem uso': semUso.map((e) => e.id) },
    fonte: 'compilador (estados E e U)',
    computavel: true,
    nota: 'Conhecimento sem aplicação não é defeito: a diretriz pede conhecimento antes da funcionalidade.',
  });
  const difs = diferencas(historico);
  add({
    id: 'I-21',
    familia: 'evolucao',
    titulo: 'Diferença entre versões',
    universo: `${historico.length} instantâneos do registro (${historico.map((h) => h.rotulo).join(', ')})`,
    tamanhoDoUniverso: historico.length,
    valores: historico.length < 2 ? null : Object.fromEntries(difs.map((d) => [`${d.de} → ${d.para}`, d.criadas.length + d.retiradas.length + d.mudaram.length])),
    texto:
      historico.length < 2
        ? 'não computável: menos de dois instantâneos'
        : difs.map((d) => `${d.de} → ${d.para}: ${d.criadas.length} criadas, ${d.retiradas.length} retiradas, ${d.mudaram.length} mudanças de estado`).join('; '),
    fonte: `${ARQUIVO_HISTORICO} (medições por commit) e o registro atual`,
    computavel: historico.length >= 2,
  });

  // ------------------------------------------------------------------ disciplinas
  const ligaComDe = new Map<string, Set<string>>();
  const citadaPor = new Map<string, Set<string>>();
  for (const d of tax) {
    const alvos = new Set([...d.liga_com, ...todosOsNos(d).flatMap((n) => n.liga_com)].map(disciplinaDe).filter((x) => x && x !== d.id));
    ligaComDe.set(d.id, alvos);
    for (const a of alvos) (citadaPor.get(a) ?? citadaPor.set(a, new Set()).get(a)!).add(d.id);
  }
  const contradicoesPorDisc = (id: string) => contradicoesDoc.filter((c) => disciplinaDe(c.disciplina) === id).map((c) => c.id);
  const paginas: PaginaDisciplina[] = tax.map((d) => {
    const nos = todosOsNos(d);
    const itensD = itens.filter((i) => disciplinaDe(noDoItem.get(i.id) ?? '') === d.id);
    const entradasP = registro.filter((e) => disciplinaDe(texto(e.d.no_principal)) === d.id);
    const entradasS = registro.filter((e) => lista(e.d.nos_secundarios).map(texto).some((s) => disciplinaDe(s) === d.id) && !entradasP.includes(e));
    const anc = ancorasDe(d);
    const m = matriz.get(d.id);
    return {
      id: d.id,
      titulo: d.titulo,
      area: d.area,
      nucleo: d.nucleo,
      prioridade: d.prioridade,
      grau: d.grau,
      camada: camadas.get(d.id) ?? null,
      nos: nos.length,
      nosComEntrada: nos.filter((n) => [...principal.keys(), ...secundario.keys()].includes(n.id)).map((n) => n.id),
      ancoras: anc.length,
      ancorasSemEntrada: anc.filter((a) => !temEntrada(a.no)),
      itens: itensD.map((i) => i.id),
      itensPorV: contar(itensD.map((i) => i.V)),
      itensDivida: itensD.filter((i) => i.C === 'D' || i.C === 'E').map((i) => i.id),
      itensF0aF2: itensD.filter((i) => ['F0', 'F1', 'F2'].includes(i.F)).map((i) => i.id),
      entradasPrincipais: entradasP.map((e) => {
        const s = estados.get(e.id);
        return { id: e.id, tipo: PREFIXO_DO_TIPO[e.tipo], conteudo: s?.conteudo ?? null, validacao: s?.validacao ?? null, autorizacao: s?.autorizacao ?? null, execucao: s?.execucao ?? null, uso: s?.uso ?? null, revisao: s?.revisao ?? null };
      }),
      entradasSecundarias: entradasS.map((e) => e.id),
      C: nivelC(d, itensD, entradasP.map((e) => ({ id: e.id, s: estados.get(e.id) })), r),
      Cdocumentado: m?.C ?? '—',
      lac: m?.lac ?? [],
      ach: m?.ach ?? [],
      pq: m?.pq ?? [],
      contradicoes: contradicoesPorDisc(d.id),
      dependencias: unicos(entradasP.flatMap((e) => arestasDe(e.id, ['depende_de', 'deriva_de', 'usa_grandeza']))),
      usos: unicos(entradasP.flatMap((e) => arestasDe(e.id, ['usado_por', 'implementado_em']))),
      oportunidades: opoDoc.filter((o) => o.disciplinas.some((x) => disciplinaDe(x) === d.id) || o.disciplinas.includes('Todas')).map((o) => o.id),
      investigacoes: investigacoes.filter((p) => p.frente === `FB-${d.id.slice(3)}`).map((p) => p.id),
      ligaCom: [...(ligaComDe.get(d.id) ?? [])].sort(ordenarIds),
      citadaPor: [...(citadaPor.get(d.id) ?? [])].sort(ordenarIds),
    };
  });

  // ------------------------------------------------------------------ alertas (BCCT-10 §7.4)
  const diagsDe = (codigos: string[], nivel?: Diagnostico['nivel']) => r.diagnosticos.filter((x) => codigos.includes(x.codigo) && (!nivel || x.nivel === nivel)).map((x) => `${x.id ?? x.arquivo ?? ''}: ${x.codigo}`);
  const itensDE = itens.filter((i) => i.C === 'D' || i.C === 'E');
  const emUsoDE = conhecimento.filter((e) => estados.get(e.id)?.uso === 'U1' && ['heuristica-de-campo', 'nao-validado', 'hipotese'].includes(texto(e.d.natureza)));
  const rins = conhecimento.filter((e) => e.tipo === 'rin');
  const rinSemCV = rins.filter((e) => !r.arestas.some((a) => a.para === e.id && (a.tipo === 'verifica' || a.tipo === 'valida') && a.de.startsWith('CV-')));
  const soIA = conhecimento.filter((e) => {
    const fs = lista(e.d.fontes).filter(ehObj).map((f) => porId.get(texto(f.ref)));
    return fs.length > 0 && fs.every((f) => f && /\b(ia|ai|chatgpt|gpt|claude|gemini|llm)\b/i.test(`${texto(f.d.tipo)} ${texto(f.d.autor_ou_editor)}`));
  });
  const semLicenca = fontes.filter((f) => !texto(f.d.licenca));
  const pontuacao = classificarPontuacao(ocorrenciasDePontuacao(raiz));
  const onde = (o: OcorrenciaPontuacao) => `${o.arquivo}:${o.linha}`;
  const contradicoesVelhas = dataContradicoes && diasEntre(dataContradicoes, dataRef) > 90 ? contradicoesDoc.map((c) => c.id) : [];
  const alertas: Alerta[] = [];
  const alerta = (a: Omit<Alerta, 'situacao'> & { situacao?: SituacaoAlerta }) => alertas.push({ situacao: a.ocorrencias.length ? 'com-ocorrencia' : 'sem-ocorrencia', ...a });
  alerta({
    id: 'AL-01',
    alerta: 'Item ou entrada usada por cálculo do app com confiabilidade D ou E',
    gravidade: 'aviso',
    situacao: itensDE.length ? 'legado' : 'sem-ocorrencia',
    ocorrencias: [...itensDE.map((i) => `${i.id} (${i.C}, AL)`), ...emUsoDE.map((e) => `${e.id} (entrada nova em uso)`)],
    como: `itens do BCCT-02 com C = D ou E (${itensDE.length} de ${itens.length}): aviso de legado, dívida conhecida; entrada nova em uso (U1) com natureza heurística, hipótese ou não validada seria erro (${emUsoDE.length})`,
  });
  alerta({
    id: 'AL-02',
    alerta: 'Entrada A1 sem o mínimo da classe; funcionalidade usando entrada A0',
    gravidade: 'erro',
    ocorrencias: diagsDe(['uso-sem-autorizacao', 'execucao-sem-autorizacao', 'execucao-dependencia-sem-autorizacao', 'autorizacao-dependencia', 'x1-sem-e3', 'al-sem-uso']),
    como: 'diagnósticos de autorização do compilador (camada autorização)',
  });
  alerta({
    id: 'AL-03',
    alerta: 'Pontuação heurística exibida como probabilidade',
    gravidade: 'erro',
    situacao: pontuacao.novas.length ? 'com-ocorrencia' : pontuacao.excecoes.length ? 'legado' : 'sem-ocorrencia',
    ocorrencias: [...pontuacao.novas.map(onde), ...pontuacao.excecoes.map((o) => `${onde(o)} (exceção aprovada)`)],
    como: 'varredura textual de apoio em src/ e netlify/, linha a linha: pontuação multiplicada por 100 (também em largura de barra), linha que fala da pontuação e tem o sinal de porcentagem, e texto de nota, índice ou hipótese com número seguido do sinal de porcentagem. Exceção só por linha exata (EXCECOES_PONTUACAO_PERCENTUAL, hoje vazia): as três ocorrências de legado foram corrigidas no ACH-27 com aprovação do Júlio (2026-12-23). Probabilidade apresentada sem esses padrões textuais escapa da varredura; a verificação completa é a revisão humana da tela.',
  });
  alerta({ id: 'AL-04', alerta: 'Relação causal sem evidência contrária', gravidade: 'aviso', ocorrencias: diagsDe(['cau-sem-evidencia-contra']), como: 'diagnóstico cau-sem-evidencia-contra do compilador' });
  alerta({ id: 'AL-05', alerta: 'Regra de diagnóstico sem caso de validação', gravidade: 'aviso', ocorrencias: rinSemCV.map((e) => e.id), como: `entradas RIN sem caso CV que as verifique ou valide (${rins.length} RIN no registro)` });
  alerta({
    id: 'AL-06',
    alerta: 'Entrada cuja única fonte é uma resposta de IA',
    gravidade: 'erro',
    ocorrencias: [...soIA.map((e) => e.id), ...diagsDe(['revisao-por-ia'])],
    como: 'fontes de cada entrada × tipo e autor da fonte; o esquema de fontes não tem tipo para resposta de IA, e revisão R2/R3 por IA é recusada pelo compilador',
  });
  alerta({ id: 'AL-07', alerta: 'Fonte sem licença registrada', gravidade: 'erro', ocorrencias: semLicenca.map((f) => f.id), como: `campo licenca das ${fontes.length} fontes. Trecho reproduzido além do permitido não é verificável automaticamente.` });
  alerta({ id: 'AL-08', alerta: 'Norma citada cancelada ou substituída', gravidade: 'aviso', ocorrencias: [...fontes.filter((f) => ['cancelada', 'substituida'].includes(texto(f.d.situacao))).map((f) => f.id), ...diagsDe(['fonte-substituida'])], como: 'campo situacao das fontes e diagnóstico fonte-substituida' });
  alerta({
    id: 'AL-09',
    alerta: 'Contradição aberta há mais de 90 dias',
    gravidade: 'aviso',
    ocorrencias: contradicoesVelhas,
    como: `as contradições do §6.1 estão na matriz desde ${dataContradicoes ?? 'data desconhecida'} (primeira versão do BCCT-10); na data de referência (${dataRef}) são ${dataContradicoes ? diasEntre(dataContradicoes, dataRef) : '?'} dias, limite inferior da idade de cada uma`,
  });
  alerta({ id: 'AL-10', alerta: 'ID citado que não existe; ID duplicado', gravidade: 'erro', ocorrencias: diagsDe(['referencia-inexistente', 'id-duplicado', 'id-colisao'], 'erro'), como: 'diagnósticos estruturais do compilador' });
  alerta({ id: 'AL-11', alerta: 'Comentário BCCT: no código apontando para entrada inexistente', gravidade: 'erro', ocorrencias: diagsDe(['marcador-inexistente', 'teste-id-inexistente']), como: 'diagnósticos marcador-inexistente e teste-id-inexistente do compilador' });
  alerta({
    id: 'AL-12',
    alerta: 'Texto de relatório com percentual de disciplina ou rótulo de fim aplicado à ciência',
    gravidade: 'erro',
    ocorrencias: [],
    como: 'termosProibidos() em cada relatório gerado (os termos estão listados no BCCT-10 §7.4); com termo encontrado, o teste do Observatório falha e nada é aceito',
  });

  // ------------------------------------------------------------------ fila de pesquisa (BCCT-11 §4.1)
  const prioridade = new Map(tax.map((d) => [d.id, d.prioridade]));
  const achS2 = new Set(achados.filter((a) => a.classe === 'S2').map((a) => a.id));
  const pqSeguranca = new Set(perguntas.filter((p) => p.id === 'PQ-17' || p.ligados.some((x) => achS2.has(x) || x === 'LAC-01')).map((p) => p.id));
  for (const l of lacunas) if (l.id === 'LAC-01') l.ligados.forEach((pq) => pqSeguranca.add(pq));
  const ondaDe = new Map(perguntas.map((p) => [p.id, Number(p.classe) || null]));
  const programaA: ItemFila[] = perguntas
    .map((p) => ({
      id: p.id,
      titulo: p.titulo,
      programa: 'A' as const,
      criterios: { seguranca: pqSeguranca.has(p.id), prioridadeCientifica: null, ondaPQ: ondaDe.get(p.id) ?? null, camada: null, ciclo: null },
      disciplina: null,
      porque: pqSeguranca.has(p.id) ? `segurança ou falha crítica (${p.ligados.filter((x) => achS2.has(x) || x === 'LAC-01').join(', ') || 'PQ-17'})` : `onda ${p.classe} do BCCT-07`,
      posicao: 0,
    }))
    .sort((a, b) => Number(b.criterios.seguranca) - Number(a.criterios.seguranca) || (a.criterios.ondaPQ ?? 9) - (b.criterios.ondaPQ ?? 9) || ordenarIds(a.id, b.id))
    .map((x, i) => ({ ...x, posicao: i + 1 }));
  const programaB: ItemFila[] = investigacoes
    .map((p) => {
      const disc = `TX-${p.frente.slice(3)}`;
      const seg = p.pq.some((q) => pqSeguranca.has(q));
      const onda = p.pq.length ? Math.min(...p.pq.map((q) => ondaDe.get(q) ?? 9)) : null;
      const pri = prioridade.get(disc) ?? false;
      const cam = camadas.get(disc) ?? null;
      const motivo = [seg ? `responde a PQ de segurança (${p.pq.filter((q) => pqSeguranca.has(q)).join(', ')})` : '', pri ? 'disciplina prioritária da segunda diretriz' : '', p.pq.length ? `responde a ${p.pq.join(', ')} (onda ${onda})` : '', cam !== null ? `camada ${cam}` : ''].filter(Boolean);
      return { id: p.id, titulo: p.titulo, programa: 'B' as const, criterios: { seguranca: seg, prioridadeCientifica: pri, ondaPQ: onda, camada: cam, ciclo: p.ciclo }, disciplina: disc, porque: motivo.join('; '), posicao: 0 };
    })
    .sort(
      (a, b) =>
        Number(b.criterios.seguranca) - Number(a.criterios.seguranca) ||
        Number(b.criterios.prioridadeCientifica) - Number(a.criterios.prioridadeCientifica) ||
        (a.criterios.ondaPQ ?? 9) - (b.criterios.ondaPQ ?? 9) ||
        (a.criterios.camada ?? 9) - (b.criterios.camada ?? 9) ||
        ordenarIds(a.criterios.ciclo ?? '', b.criterios.ciclo ?? '') ||
        ordenarIds(a.id, b.id),
    )
    .map((x, i) => ({ ...x, posicao: i + 1 }));

  // ------------------------------------------------------------------ comparação com o app original
  const discComItem = unicos(itens.map((i) => disciplinaDe(noDoItem.get(i.id) ?? '')).filter(Boolean));
  const discComEntrada = unicos(conhecimento.map((e) => disciplinaDe(texto(e.d.no_principal))).filter(Boolean));

  const porNivel = contar(r.diagnosticos.map((x) => x.nivel));
  return {
    versao: 1,
    dataDeReferencia: dataRef,
    regras: REGRAS,
    indicadores: ind,
    disciplinas: paginas,
    alertas,
    fila: {
      criterios: [
        '1. Precedência do Programa A em segurança: LAC-01, PQ-17 e achados S2 (e as PQ ligadas a eles) passam à frente.',
        '2. Disciplinas prioritárias da segunda diretriz (30 marcadas no BCCT-09 §2).',
        '3. Base do Programa A: a investigação que responde a uma PQ segue a onda da PQ.',
        '4. Dependência: camada mais básica primeiro (BCCT-09 §12).',
        '5. Uso no campo e 6. fontes acessíveis: não computáveis automaticamente; ficam para o Júlio decidir.',
        'Desempate: ciclo da revisão 2 (B1 a B5) e número.',
      ],
      programaA,
      programaB,
    },
    historico,
    diferencas: difs,
    comparacao: {
      app: {
        universo: `${itens.length} itens do inventário do app original (BCCT-02), todos em uso com autorização AL`,
        total: itens.length,
        porF,
        porV,
        porConfiabilidade: porConf,
        porP: porEscala(itens.map((i) => i.P), ORDEM.P),
        porAb: porEscala(itens.map((i) => i.Ab), ORDEM.Ab),
        disciplinas: discComItem.length,
      },
      registro: {
        universo: `${conhecimento.length} entradas de conhecimento do registro científico (bcct/)`,
        total: conhecimento.length,
        porE,
        porVC,
        porX: porEscala(conhecimento.map((e) => estados.get(e.id)?.execucao), ORDEM.X),
        porA,
        porU: porEscala(conhecimento.map((e) => estados.get(e.id)?.uso), ORDEM.U),
        porR: porEscala(conhecimento.map((e) => estados.get(e.id)?.revisao), ORDEM.R),
        porNatureza: contar(conhecimento.map((e) => texto(e.d.natureza) || 'sem natureza')),
        disciplinas: discComEntrada.length,
      },
      porDisciplina: paginas.map((p) => ({ id: p.id, titulo: p.titulo, itens: p.itens.length, entradas: p.entradasPrincipais.filter((e) => e.tipo !== 'OPO').length, C: p.C.nivel, Cdocumentado: p.Cdocumentado })),
    },
    compilador: { erros: porNivel.erro ?? 0, avisos: porNivel.aviso ?? 0, informacoes: porNivel.info ?? 0, porCodigo: contar(r.diagnosticos.map((x) => `${x.nivel}:${x.codigo}`)) },
  };
}

/**
 * Nível C de uma disciplina (BCCT-10 §1.5 e §1.6): o mais alto entre os itens do app e as entradas com nó principal
 * nela. C3 por “documento equivalente fora do registro” não é computável aqui e aparece só no nível documentado.
 */
function nivelC(d: DisciplinaTaxonomia, itens: ItemApp[], entradas: { id: string; s: ResultadoCompilacao['estados'][number] | undefined }[], r: ResultadoCompilacao): NivelC {
  let nivel = Number(d.grau.slice(1)) >= 3 ? 2 : 1;
  let motivo = nivel === 2 ? `desdobrada até ${d.grau} na taxonomia` : 'só mapeada';
  const subir = (n: number, m: string) => {
    if (n > nivel) {
      nivel = n;
      motivo = m;
    }
  };
  for (const e of entradas) {
    if (!e.s) continue;
    if (e.s.conteudo === 'E2') subir(3, `${e.id} documentada (E2)`);
    if (e.s.conteudo === 'E3') subir(4, `${e.id} formalizada (E3)`);
    if (e.s.execucao === 'X1' && e.s.uso === 'U1') {
      subir(5, `${e.id} executável e em uso (X1, U1)`);
      if (r.evidencias.some((v) => v.entrada === e.id && v.situacao === 'passou' && v.comparacao === 'verificacao-cruzada')) subir(6, `${e.id} verificada contra referência independente`);
    }
  }
  if (itens.length) subir(5, `${itens.length} ${itens.length === 1 ? 'item' : 'itens'} do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2)`);
  const v3 = itens.filter((i) => ['V3', 'V4', 'V5'].includes(i.V));
  if (v3.length) subir(6, `${v3.map((i) => i.id).join(', ')} verificados contra referência independente (V3 ou mais)`);
  return { nivel: `C${nivel}`, motivo };
}

/** Diferenças entre instantâneos consecutivos do histórico (I-21; BCCT-10 §7.3, relatório 3). */
export function diferencas(hs: Instantaneo[]): Diferenca[] {
  const out: Diferenca[] = [];
  const EIXOS = ['conteudo', 'validacao', 'autorizacao', 'revisao', 'execucao', 'uso', 'natureza'] as const;
  for (let i = 1; i < hs.length; i++) {
    const a = hs[i - 1];
    const b = hs[i];
    const ea = a.registro.estados;
    const eb = b.registro.estados;
    const mudaram: Diferenca['mudaram'] = [];
    for (const id of Object.keys(eb).filter((k) => k in ea).sort(ordenarIds)) for (const x of EIXOS) if (ea[id][x] !== eb[id][x]) mudaram.push({ id, eixo: x, antes: ea[id][x], depois: eb[id][x] });
    const docs: Diferenca['documentos'] = [];
    for (const k of Object.keys(b.documentos) as (keyof ResumoDocumentos)[]) {
      const va = JSON.stringify(a.documentos[k]);
      const vb = JSON.stringify(b.documentos[k]);
      if (va !== vb) docs.push({ campo: k, antes: va, depois: vb });
    }
    const tests: Diferenca['testes'] = [];
    if (a.testes && b.testes) for (const k of ['total', 'bcct', 'adversariais', 'arquivos'] as const) if (a.testes[k] !== b.testes[k]) tests.push({ campo: k, antes: a.testes[k], depois: b.testes[k] });
    // Fontes e taxonomia não têm estado: entram nas criadas e retiradas pela contagem por tipo.
    const tiposA = a.registro.porTipo;
    const tiposB = b.registro.porTipo;
    const semEstado = ['fonte', 'tx', 'opo'].flatMap((t) => {
      const da = tiposA[t] ?? 0;
      const db = tiposB[t] ?? 0;
      return db > da ? [`+${db - da} ${t}`] : db < da ? [`−${da - db} ${t}`] : [];
    });
    out.push({
      de: a.rotulo,
      para: b.rotulo,
      criadas: [...Object.keys(eb).filter((k) => !(k in ea)).sort(ordenarIds), ...semEstado.filter((s) => s.startsWith('+'))],
      retiradas: [...Object.keys(ea).filter((k) => !(k in eb)).sort(ordenarIds), ...semEstado.filter((s) => s.startsWith('−'))],
      mudaram,
      documentos: docs,
      testes: tests,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------- texto proibido

/**
 * Termos que o BCCT-10 §7.4 recusa num relatório: percentual de completude e os rótulos “completa”, “esgotada” e
 * “concluída” aplicados a uma disciplina, à ciência ou à base. Devolve os trechos encontrados.
 */
export function termosProibidos(t: string): string[] {
  const res = [
    /%\s*d[ae]\s+(disciplina|ci[eê]ncia|completude|cobertura|taxonomia|base)/gi,
    /\b(completude)\b/gi,
    /\b(disciplinas?|ci[eê]ncias?|[áa]reas?|base|taxonomia|conhecimento)\s+(est[áa]\s+|foi\s+|fica\s+)?(complet[ao]s?|esgotad[ao]s?|conclu[ií]d[ao]s?)\b/gi,
    /\besgotad[ao]s?\b/gi,
  ];
  const out: string[] = [];
  for (const re of res) for (const m of t.matchAll(re)) out.push(m[0]);
  return out;
}

// ---------------------------------------------------------------------------------------------- relatórios Markdown

const cel = (t: string | number | null | undefined) => String(t ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ') || '—';
const listaOuTraco = (xs: string[]) => (xs.length ? xs.join(', ') : '—');
const CABECALHO_GERADO = (dataRef: string) =>
  `> Gerado por \`tools/bcct/observatorio.ts\` (\`npm run bcct:gerar\`) a partir do registro científico (\`bcct/\`), do compilador e das tabelas dos documentos de governança. **Não editar à mão** (BCCT-10 §7.5). Data de referência: ${dataRef}.\n`;
const SITUACAO_ALERTA: Record<SituacaoAlerta, string> = {
  'sem-ocorrencia': 'sem ocorrência',
  'com-ocorrencia': 'com ocorrência',
  legado: 'ocorrência de legado',
  'nao-verificavel': 'não verificável automaticamente',
};

export function resumoMarkdown(o: Observatorio): string {
  const L: string[] = [];
  L.push('# Observatório de Conhecimento Científico e Técnico · resumo geral', '', CABECALHO_GERADO(o.dataDeReferencia));
  L.push('O Observatório lê o registro e mostra; ele não produz conhecimento nem promove nenhuma entrada (BCCT-10 §7.1). Painel interativo: [`painel.html`](painel.html). Dados: [`observatorio.json`](observatorio.json).', '');
  L.push('## Regras de leitura', '', ...o.regras.map((r) => `- ${r}`), '');
  L.push('## Os 21 indicadores (BCCT-10 §7.7)', '');
  L.push('As famílias não se somam. “No plano” é o valor contado à mão em 2026-12-09, antes do registro existir.', '');
  L.push('| # | Família | Indicador | Universo | Valor calculado | No plano (2026-12-09) |', '|---|---|---|---|---|---|');
  for (const i of o.indicadores) L.push(`| ${i.id} | ${FAMILIAS[i.familia]} | ${cel(i.titulo)} | ${cel(i.universo)} | ${cel(i.texto)} | ${cel(i.noPlano)} |`);
  L.push('', '### Notas dos indicadores', '');
  for (const i of o.indicadores.filter((x) => x.nota)) L.push(`- **${i.id}.** ${i.nota}`);
  L.push('', '## Alertas (BCCT-10 §7.4)', '');
  L.push('| ID | Alerta | Gravidade | Situação | Ocorrências | Como se confere |', '|---|---|---|---|---|---|');
  for (const a of o.alertas) L.push(`| ${a.id} | ${cel(a.alerta)} | ${a.gravidade} | ${SITUACAO_ALERTA[a.situacao]} | ${a.ocorrencias.length ? cel(a.ocorrencias.join('; ')) : '—'} | ${cel(a.como)} |`);
  L.push('', '## Compilador do registro', '');
  L.push(`${o.compilador.erros} erros, ${o.compilador.avisos} avisos e ${o.compilador.informacoes} informações no registro atual. Por código:`, '');
  for (const [k, v] of Object.entries(o.compilador.porCodigo)) L.push(`- \`${k}\`: ${v}`);
  const c = o.comparacao;
  L.push('', '## Comparação com o aplicativo original', '');
  L.push(`Dois universos diferentes, lado a lado e nunca somados: **${c.app.universo}** e **${c.registro.universo}**. Os itens do app são o que ele já usava antes da governança; as entradas são o conhecimento formalizado desde a etapa K.`, '');
  L.push('| Escala | App original (itens) | Registro (entradas) |', '|---|---|---|');
  L.push(`| Fundamentação F / conteúdo E | ${textoContagem(c.app.porF)} | ${textoContagem(c.registro.porE)} |`);
  L.push(`| Verificação V / validação científica VC | ${textoContagem(c.app.porV)} | ${textoContagem(c.registro.porVC)} |`);
  L.push(`| Confiabilidade / natureza | ${textoContagem(c.app.porConfiabilidade)} | ${textoContagem(c.registro.porNatureza)} |`);
  L.push(`| Autorização | AL: ${c.app.total} | ${textoContagem(c.registro.porA)} |`);
  L.push(`| Execução / uso | todos em uso | ${textoContagem(c.registro.porX)}; ${textoContagem(c.registro.porU)} |`);
  L.push(`| Revisão | — | ${textoContagem(c.registro.porR)} |`);
  L.push(`| Disciplinas com nó principal | ${c.app.disciplinas} de ${o.disciplinas.length} | ${c.registro.disciplinas} de ${o.disciplinas.length} |`);
  L.push('', 'F e E não são a mesma escala, nem V e VC: a tabela as põe na mesma linha só porque respondem a perguntas parecidas (de onde vem, se foi mostrado contra a realidade).', '');
  L.push('## Escala C por disciplina', '');
  L.push('C calculado: o mais alto entre os itens do app e as entradas do registro com nó principal na disciplina (BCCT-10 §1.5 e §1.6). C escrito: o da matriz do BCCT-10 §4, que inclui documentos fora do registro (C3 por documento equivalente não é computável aqui).', '');
  L.push('| Disciplina | D | Itens do app | Entradas (nó principal) | C calculado | C escrito no BCCT-10 §4 | Por quê |', '|---|---|---|---|---|---|---|');
  for (const d of o.disciplinas) L.push(`| [${d.id}](disciplinas/${d.id}.md) ${cel(d.titulo)} | ${d.grau} | ${d.itens.length} | ${d.entradasPrincipais.length} | ${d.C.nivel} | ${d.Cdocumentado} | ${cel(d.C.motivo)} |`);
  const diverg = o.disciplinas.filter((d) => d.C.nivel !== d.Cdocumentado);
  L.push('', `Divergências entre o C calculado e o escrito: ${diverg.length} de ${o.disciplinas.length} disciplinas (${listaOuTraco(diverg.map((d) => `${d.id} ${d.C.nivel} × ${d.Cdocumentado}`))}).`);
  if (diverg.some((d) => d.Cdocumentado === 'C3' && d.C.nivel === 'C2')) L.push('C3 escrito com C2 calculado: o BCCT-10 conta texto fora do registro (especificações, fichas, documentos de bloco) como “documento equivalente”; o Observatório só enxerga o registro. A divergência fica até essas fontes virarem entradas.');
  L.push('', '## Linha do tempo', '');
  L.push('| Instantâneo | Data | Commit | Entradas (todas) | Erros | Avisos | Arestas | Casos CV (passaram) | Evidências | npm test | Testes BCCT | Adversariais |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const h of o.historico) {
    const r = h.registro;
    const t = h.testes;
    L.push(`| ${h.rotulo} | ${h.data.slice(0, 10)} | ${h.commit.length === 40 ? `\`${h.commit.slice(0, 7)}\`` : h.commit} | ${r.entradas} | ${r.erros ?? '—'} | ${r.avisos ?? '—'} | ${r.arestas ?? '—'} | ${r.casos ?? '—'} (${r.casosPassaram ?? '—'}) | ${r.evidencias ?? '—'} | ${t?.total ?? '—'} | ${t?.bcct ?? '—'} | ${t?.adversariais ?? '—'} |`);
  }
  const t = o.historico.at(-1)?.testes;
  if (t?.falhas_esperadas) L.push('', `Na última medição, ${t.falhas_esperadas} dos ${t.total} testes são falhas esperadas (\`it.fails\`): lacunas conhecidas, que não contam como aprovadas.`);
  L.push('', 'Testes medidos num contêiner de nuvem: as durações não descrevem o desempenho no celular. Procedência de cada linha em [`historico.json`](historico.json) e em [`diferencas.md`](diferencas.md).', '');
  L.push('## Outros relatórios', '', '- [Páginas por disciplina](disciplinas/) (58)', '- [Diferenças entre versões](diferencas.md)', '- [Fila de pesquisa](fila-de-pesquisa.md)', '- [Painel interativo](painel.html)', '');
  return `${L.join('\n')}\n`;
}

export function disciplinaMarkdown(o: Observatorio, d: PaginaDisciplina): string {
  const L: string[] = [];
  L.push(`# ${d.id} · ${d.titulo}`, '', CABECALHO_GERADO(o.dataDeReferencia));
  L.push('| Campo | Valor |', '|---|---|');
  L.push(`| Área | ${d.area} |`, `| Núcleo | ${d.nucleo ? 'sim' : 'não'} |`, `| Prioritária na segunda diretriz | ${d.prioridade ? 'sim' : 'não'} |`, `| Grau D | ${d.grau} |`, `| Camada de dependência (BCCT-09 §12) | ${d.camada === null ? '—' : d.camada === -1 ? 'transversal' : d.camada} |`);
  L.push(`| Nível C calculado | ${d.C.nivel}: ${cel(d.C.motivo)} |`, `| Nível C escrito (BCCT-10 §4) | ${d.Cdocumentado} |`);
  L.push(`| Subdisciplinas | ${d.nos} |`, `| Subdisciplinas citadas por entradas | ${d.nosComEntrada.length} de ${d.nos} (${listaOuTraco(d.nosComEntrada)}) |`);
  L.push(`| Âncoras de pesquisa sem entrada | ${d.ancorasSemEntrada.length} de ${d.ancoras} |`);
  L.push('', 'Contagens, não frações: um nível C alto quer dizer que pelo menos uma entrada ou item chegou lá, não quanto da disciplina a base conhece (BCCT-10 §1.6, regra 3).', '');
  L.push('## Itens do app (nó principal aqui)', '');
  if (d.itens.length) {
    L.push(`${d.itens.length} itens: ${d.itens.join(', ')}.`, '');
    L.push(`Por verificação: ${textoContagem(d.itensPorV)}. Confiabilidade D ou E (dívida): ${listaOuTraco(d.itensDivida)}. Fundamentação F0 a F2: ${listaOuTraco(d.itensF0aF2)}.`);
  } else L.push('Nenhum item do app tem nó principal nesta disciplina. Não é falha do app: é campo aberto para o Programa B (BCCT-10 §3).');
  L.push('', '## Entradas do registro', '');
  if (d.entradasPrincipais.length) {
    L.push('| Entrada | Tipo | E | VC | A | X | U | R |', '|---|---|---|---|---|---|---|---|');
    for (const e of d.entradasPrincipais) L.push(`| ${e.id} | ${e.tipo} | ${e.conteudo ?? '—'} | ${e.validacao ?? '—'} | ${e.autorizacao ?? '—'} | ${e.execucao ?? '—'} | ${e.uso ?? '—'} | ${e.revisao ?? '—'} |`);
  } else L.push('Nenhuma entrada com nó principal nesta disciplina.');
  L.push('', `Entradas que usam a disciplina como nó secundário: ${listaOuTraco(d.entradasSecundarias)}.`, '');
  L.push('## Dependências e usos', '', `Dependências das entradas (depende_de, deriva_de, usa_grandeza): ${listaOuTraco(d.dependencias)}.`, '', `Usos (usado_por, implementado_em): ${listaOuTraco(d.usos)}.`, '');
  L.push(`Liga com (taxonomia): ${listaOuTraco(d.ligaCom)}. Citada por: ${listaOuTraco(d.citadaPor)}.`, '');
  L.push('## Pendências, contradições, oportunidades e investigações', '');
  L.push(`- Lacunas (BCCT-10 §4): ${listaOuTraco(d.lac)}`, `- Achados: ${listaOuTraco(d.ach)}`, `- Perguntas do Programa A: ${listaOuTraco(d.pq)}`, `- Contradições abertas (§6.1): ${listaOuTraco(d.contradicoes)}`, `- Oportunidades: ${listaOuTraco(d.oportunidades)}`, `- Investigações do Programa B (frente FB-${d.id.slice(3)}): ${listaOuTraco(d.investigacoes)}`, '');
  L.push('## Âncoras de pesquisa sem entrada', '');
  if (d.ancorasSemEntrada.length) {
    L.push('| Nó | Âncora |', '|---|---|');
    for (const a of d.ancorasSemEntrada) L.push(`| ${a.no} | ${cel(a.ancora)} |`);
  } else L.push('Todas as âncoras estão em nós citados por alguma entrada (o que não quer dizer que cada âncora foi pesquisada).');
  L.push('', '[Resumo geral](../resumo.md) · [Painel](../painel.html)', '');
  return `${L.join('\n')}\n`;
}

export function diferencasMarkdown(o: Observatorio): string {
  const L: string[] = [];
  L.push('# Observatório · diferenças entre versões', '', CABECALHO_GERADO(o.dataDeReferencia));
  L.push('Comparação entre instantâneos consecutivos do registro, dos documentos e dos testes (I-21; BCCT-10 §7.3, relatório 3). Os instantâneos antigos são medições gravadas em [`historico.json`](historico.json); o último é o registro atual.', '');
  for (const h of o.historico) L.push(`- **${h.rotulo}** (${h.data.slice(0, 10)}): ${h.descricao}. Procedência: ${h.procedencia}.`);
  for (const d of o.diferencas) {
    L.push('', `## ${d.de} → ${d.para}`, '');
    L.push(`Entradas criadas (${d.criadas.length}): ${listaOuTraco(d.criadas)}.`, '', `Entradas retiradas (${d.retiradas.length}): ${listaOuTraco(d.retiradas)}.`, '');
    if (d.mudaram.length) {
      L.push('| Entrada | Eixo | Antes | Depois |', '|---|---|---|---|');
      for (const m of d.mudaram) L.push(`| ${m.id} | ${m.eixo} | ${m.antes ?? '—'} | ${m.depois ?? '—'} |`);
    } else L.push('Nenhuma entrada mudou de estado.');
    L.push('');
    if (d.documentos.length) {
      L.push('Contagens dos documentos que mudaram:', '');
      for (const x of d.documentos) L.push(`- ${x.campo}: ${cel(x.antes)} → ${cel(x.depois)}`);
    } else L.push('As contagens dos documentos não mudaram.');
    L.push('');
    if (d.testes.length) L.push(`Testes: ${d.testes.map((t) => `${t.campo} ${t.antes} → ${t.depois}`).join('; ')}.`);
  }
  L.push('');
  return `${L.join('\n')}\n`;
}

export function filaMarkdown(o: Observatorio): string {
  const L: string[] = [];
  L.push('# Observatório · fila de pesquisa', '', CABECALHO_GERADO(o.dataDeReferencia));
  L.push('Perguntas abertas ordenadas pelas regras do BCCT-11 §4.1. A ordem é uma sugestão calculada; quem fecha um ciclo e escolhe a próxima investigação é o Júlio (BCCT-11 §4.2).', '');
  L.push('Critérios, na ordem:', '', ...o.fila.criterios.map((c) => `- ${c}`), '');
  L.push(`## Programa A (${o.fila.programaA.length} perguntas do BCCT-07)`, '');
  L.push('| Posição | PQ | Título | Segurança | Onda | Por quê |', '|---|---|---|---|---|---|');
  for (const x of o.fila.programaA) L.push(`| ${x.posicao} | ${x.id} | ${cel(x.titulo)} | ${x.criterios.seguranca ? 'sim' : 'não'} | ${x.criterios.ondaPQ ?? '—'} | ${cel(x.porque)} |`);
  L.push('', `## Programa B (${o.fila.programaB.length} investigações do BCCT-11 §7)`, '');
  L.push('| Posição | PB | Disciplina | Investigação | Segurança | Prioritária | Onda da PQ | Camada | Ciclo |', '|---|---|---|---|---|---|---|---|---|');
  for (const x of o.fila.programaB) L.push(`| ${x.posicao} | ${x.id} | ${x.disciplina ?? '—'} | ${cel(x.titulo)} | ${x.criterios.seguranca ? 'sim' : 'não'} | ${x.criterios.prioridadeCientifica ? 'sim' : 'não'} | ${x.criterios.ondaPQ ?? '—'} | ${x.criterios.camada === null ? '—' : x.criterios.camada === -1 ? 'transversal' : x.criterios.camada} | ${x.criterios.ciclo ?? '—'} |`);
  L.push('');
  return `${L.join('\n')}\n`;
}

/** Todos os arquivos do Observatório (caminho relativo a docs/bcct/observatorio/ → conteúdo), sem o painel. */
export function relatorios(o: Observatorio): Map<string, string> {
  const out = new Map<string, string>();
  out.set('resumo.md', resumoMarkdown(o));
  for (const d of o.disciplinas) out.set(`disciplinas/${d.id}.md`, disciplinaMarkdown(o, d));
  out.set('diferencas.md', diferencasMarkdown(o));
  out.set('fila-de-pesquisa.md', filaMarkdown(o));
  out.set('observatorio.json', `${JSON.stringify(o, null, 1)}\n`);
  return out;
}
