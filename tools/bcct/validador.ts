/**
 * BCCT · etapa J · validador do registro científico (BCCT-12 §5 e §16).
 *
 * Faz, por arquivo: leitura do YAML, esquema JSON do tipo, vocabulário fechado de relações, histórico,
 * pasta e nome do arquivo. Não faz o que exige ver o registro inteiro (ID repetido, ID citado que não
 * existe, relações inversas, checagem dimensional, casos CV contra o código): isso é o compilador da etapa K,
 * que vai usar este módulo como primeira passada.
 *
 * Roda só no build e nos testes (npm test, npm run bcct). Nada daqui entra no bundle do app.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import Ajv2020, { type ErrorObject, type ValidateFunction } from 'ajv/dist/2020';
import { parseDocument } from 'yaml';

export interface ErroBCCT {
  /** Caminho do arquivo relativo à raiz do registro, quando o erro veio de um arquivo. */
  arquivo?: string;
  id?: string;
  /** Ponteiro JSON dentro da entrada (vazio = a entrada inteira). */
  caminho: string;
  /** Palavra-chave do esquema que falhou, ou o código da regra do validador (ex.: relacao-inversa). */
  palavra: string;
  /** Campo faltante ou não permitido, quando houver. */
  campo?: string;
  mensagem: string;
}

/** Tipos com esquema, pelo nome do arquivo de esquema. `pasta` segue o BCCT-12 §5.1. */
export const TIPOS = {
  cpt: { prefixos: ['CPT'], descricao: 'conceito' },
  eq: { prefixos: ['EQ'], descricao: 'equação' },
  mod: { prefixos: ['MOD'], descricao: 'modelo' },
  prp: { prefixos: ['PRP'], descricao: 'propriedade ou conjunto de dados' },
  grz: { prefixos: ['GRZ'], descricao: 'grandeza' },
  cst: { prefixos: ['CST'], descricao: 'constante' },
  rin: { prefixos: ['RIN'], descricao: 'regra de inferência' },
  cau: { prefixos: ['CAU'], descricao: 'relação causal contextualizada' },
  cv: { prefixos: ['CV'], descricao: 'caso de validação' },
  exp: { prefixos: ['EXP'], descricao: 'experiência de campo' },
  fun: { prefixos: ['FUN'], descricao: 'funcionalidade do app' },
  opo: { prefixos: ['OPO'], descricao: 'oportunidade de aplicação' },
  tx: { prefixos: ['TX'], descricao: 'disciplina da taxonomia e os seus nós' },
  fonte: { prefixos: [], descricao: 'fonte (chave mnemônica)' },
} as const satisfies Record<string, { prefixos: readonly string[]; descricao: string }>;
export type Tipo = keyof typeof TIPOS;

/** Prefixos da tabela do BCCT-12 §4.1 que não ganham arquivo no registro nesta etapa, com o motivo. */
export const PREFIXOS_FORA_DO_REGISTRO: Record<string, string> = {
  PB: 'Investigações do Programa B: continuam nas tabelas do BCCT-11 §7; o BCCT-12 §5.1 não prevê pasta para elas.',
  FB: 'Frentes do Programa B: continuam no BCCT-11 §6; o BCCT-12 §5.1 não prevê pasta para elas.',
};

/** Prefixos de itens de aplicação (BCCT-04 §1.1). Ainda sem esquema: etapa C do BCCT-05. */
const ITENS = ['TER', 'FLU', 'MET', 'CIC', 'DIA', 'EQU', 'SIM', 'PSI', 'CTE', 'ADG', 'SEL', 'CMP', 'CTL', 'VAC', 'ELE', 'IA', 'NOR', 'CLI', 'CON', 'TUB', 'SEG'];

const BASE_ID = 'https://bcct.invalid/esquemas/';
const RE_CHAVE_FONTE = /^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*$/;
const RE_PREFIXO = /^([A-Z]+)-\d/;
/**
 * Prefixos de apoio do BCCT-04 (achados, lacunas, perguntas, validações, fontes F-nnn, Programa B) e RSV, os cartões
 * do Quadro de Ressalvas: reservado para nenhuma fonte usar a forma, mas fora de idApoio, porque o registro não se
 * relaciona com cartões (RSV-0073).
 */
const APOIO = ['ACH', 'LAC', 'PQ', 'VAL', 'F', 'PB', 'FB', 'RSV'];
/** Prefixos reservados a IDs: o resto com a mesma forma (ex.: CALLEN-1985) é chave de fonte. */
export const PREFIXOS_RESERVADOS: ReadonlySet<string> = new Set<string>([...Object.values(TIPOS).flatMap((d) => d.prefixos as readonly string[]), ...ITENS, ...APOIO]);

/** Prefixo reservado de um ID, ou null quando o texto não tem a forma de um ID reservado. */
function prefixoReservado(id: string): string | null {
  const m = RE_PREFIXO.exec(id);
  return m && PREFIXOS_RESERVADOS.has(m[1]) ? m[1] : null;
}

export interface Relacao {
  nome: string;
  inversa?: string;
  simetrica?: boolean;
  gerada?: boolean;
  /** Prefixos de origem permitidos (ou ITEM, FONTE). Ausente = qualquer. */
  origem?: string[];
  alvo?: string[];
}

export function vocabularioDeRelacoes(pastaEsquemas: string): Relacao[] {
  return (JSON.parse(readFileSync(join(pastaEsquemas, 'relacoes.json'), 'utf8')) as { relacoes: Relacao[] }).relacoes;
}

/** Lê YAML 1.2 (datas continuam texto) e recusa chave repetida. */
export function lerYaml(texto: string): unknown {
  const doc = parseDocument(texto, { uniqueKeys: true, prettyErrors: false });
  if (doc.errors.length) throw new Error(doc.errors.map((e) => e.message).join('; '));
  return doc.toJS();
}

/** Classe de um ID para as regras de relação: prefixo de tipo, ITEM, FONTE ou null. */
function classeDoAlvo(alvo: string): string | null {
  const p = prefixoReservado(alvo);
  if (p) return ITENS.includes(p) ? 'ITEM' : p;
  return RE_CHAVE_FONTE.test(alvo) ? 'FONTE' : null;
}

/** Tipo de esquema pelo ID: prefixo de tipo novo, TX, ou chave de fonte. */
export function tipoDoId(id: string): Tipo | null {
  const p = prefixoReservado(id);
  if (p) {
    for (const [t, d] of Object.entries(TIPOS)) if ((d.prefixos as readonly string[]).includes(p)) return t as Tipo;
    return null;
  }
  return RE_CHAVE_FONTE.test(id) ? 'fonte' : null;
}

function deAjv(e: ErrorObject): ErroBCCT {
  const p = e.params as Record<string, unknown>;
  const campo = (p.missingProperty ?? p.additionalProperty ?? p.unevaluatedProperty) as string | undefined;
  const extra = p.allowedValues ? `: ${JSON.stringify(p.allowedValues)}` : p.allowedValue !== undefined ? `: ${JSON.stringify(p.allowedValue)}` : '';
  return { caminho: e.instancePath, palavra: e.keyword, campo, mensagem: `${e.message ?? 'inválido'}${extra}` };
}

const regra = (palavra: string, caminho: string, mensagem: string): ErroBCCT => ({ caminho, palavra, mensagem });

export interface ResultadoRegistro {
  arquivos: number;
  entradas: number;
  porTipo: Partial<Record<Tipo, number>>;
  erros: ErroBCCT[];
}

export function criarValidador(pastaEsquemas: string) {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, strictTypes: false, allowUnionTypes: true });
  for (const f of readdirSync(pastaEsquemas).filter((n) => n.endsWith('.schema.json')).sort()) {
    ajv.addSchema(JSON.parse(readFileSync(join(pastaEsquemas, f), 'utf8')));
  }
  const compilados = {} as Record<Tipo, ValidateFunction>;
  for (const t of Object.keys(TIPOS) as Tipo[]) {
    const v = ajv.getSchema(`${BASE_ID}${t}.schema.json`);
    if (!v) throw new Error(`esquema ${t}.schema.json não encontrado em ${pastaEsquemas}`);
    compilados[t] = v;
  }
  const vocab = new Map(vocabularioDeRelacoes(pastaEsquemas).map((r) => [r.nome, r]));
  const inversas = new Map([...vocab.values()].filter((r) => r.inversa).map((r) => [r.inversa!, r.nome]));

  /** Regras por entrada que o esquema não expressa bem. */
  function regrasExtras(o: Record<string, unknown>, tipo: Tipo): ErroBCCT[] {
    const erros: ErroBCCT[] = [];
    const id = typeof o.id === 'string' ? o.id : '';
    const origem = classeDoAlvo(id);

    // Relações: lista fechada, sem inversas nem geradas, origem e alvo onde o BCCT-12 §4.3 os define.
    const rels = Array.isArray(o.relacoes) ? (o.relacoes as Record<string, unknown>[]) : [];
    rels.forEach((r, i) => {
      const nome = String(r?.tipo ?? '');
      const alvo = String(r?.alvo ?? '');
      const c = `/relacoes/${i}`;
      const def = vocab.get(nome);
      if (!def) {
        if (inversas.has(nome)) erros.push(regra('relacao-inversa', c, `“${nome}” é a inversa de “${inversas.get(nome)}”: escreva a relação na entrada de origem; o compilador gera a inversa`));
        else erros.push(regra('relacao-fora-do-vocabulario', c, `“${nome}” não está na lista fechada do BCCT-12 §4.3`));
        return;
      }
      if (def.gerada) {
        erros.push(regra('relacao-gerada', c, `“${nome}” é gerada pelo compilador (marcador BCCT: no código ou ID no nome do teste), não escrita à mão`));
        return;
      }
      if (alvo === id) erros.push(regra('relacao-consigo', c, 'uma entrada não se relaciona com ela mesma'));
      if (def.origem && !(origem && def.origem.includes(origem))) {
        erros.push(regra('relacao-origem', c, `“${nome}” só sai de ${def.origem.join(', ')}`));
      }
      const classe = classeDoAlvo(alvo);
      if (def.alvo && !(classe && def.alvo.includes(classe))) {
        erros.push(regra('relacao-alvo', c, `“${nome}” só aponta para ${def.alvo.join(', ')}`));
      }
    });

    // Histórico: versões crescentes, e a última é a versão da entrada.
    const hist = Array.isArray(o.historico) ? (o.historico as { versao?: unknown }[]) : [];
    const versoes = hist.map((h) => h?.versao).filter((x): x is number => typeof x === 'number');
    if (versoes.some((x, i) => i > 0 && x < versoes[i - 1])) erros.push(regra('historico-versao', '/historico', 'as versões do histórico devem crescer'));
    if (typeof o.versao === 'number' && versoes.length && versoes[versoes.length - 1] !== o.versao) {
      erros.push(regra('historico-versao', '/versao', `a versão ${o.versao} não é a última do histórico (${versoes[versoes.length - 1]})`));
    }

    // RIN formalizada deriva de uma CAU (BCCT-12 §4.5, regra 1).
    const estado = (o.estado ?? {}) as Record<string, unknown>;
    if (tipo === 'rin' && estado.conteudo === 'E3' && !rels.some((r) => r?.tipo === 'deriva_de' && classeDoAlvo(String(r?.alvo)) === 'CAU')) {
      erros.push(regra('rin-deriva-de', '/relacoes', 'regra formalizada (E3) declara deriva_de para a CAU de que é a leitura inversa'));
    }

    // CV: o propósito e a relação concordam (verificação não é validação).
    if (tipo === 'cv' && (o.proposito === 'verificacao' || o.proposito === 'validacao')) {
      const precisa = o.proposito === 'verificacao' ? 'verifica' : 'valida';
      const outra = precisa === 'verifica' ? 'valida' : 'verifica';
      if (!rels.some((r) => r?.tipo === precisa)) erros.push(regra('cv-relacao', '/relacoes', `caso de ${o.proposito} declara a relação “${precisa}”`));
      if (rels.some((r) => r?.tipo === outra)) erros.push(regra('cv-relacao', '/relacoes', `caso de ${o.proposito} não usa a relação “${outra}”`));
    }

    // TX: o código de cada filho estende o do pai em exatamente um nível.
    if (tipo === 'tx') {
      const andar = (pai: string, nos: unknown, c: string) => {
        if (!Array.isArray(nos)) return;
        nos.forEach((n: Record<string, unknown>, i) => {
          const filho = String(n?.id ?? '');
          if (!filho.startsWith(`${pai}.`) || filho.slice(pai.length + 1).includes('.')) {
            erros.push(regra('tx-filho', `${c}/${i}/id`, `${filho} não é filho direto de ${pai}`));
          }
          andar(filho, n?.nos, `${c}/${i}/nos`);
        });
      };
      andar(id, o.nos, '/nos');
    }
    return erros;
  }

  /** Valida uma entrada já lida. Sem `tipo`, deduz pelo ID. */
  function validarEntrada(dados: unknown, tipo?: Tipo | string): ErroBCCT[] {
    const o = (dados ?? {}) as Record<string, unknown>;
    const t = (tipo ?? (typeof o.id === 'string' ? tipoDoId(o.id) : null)) as Tipo | null;
    if (!t || !(t in TIPOS)) return [regra('tipo-desconhecido', '', `não sei que esquema usar para o ID “${String(o.id)}”`)];
    const v = compilados[t];
    const erros = v(o) ? [] : (v.errors ?? []).map(deAjv);
    return [...erros, ...regrasExtras(o, t)];
  }

  /** Tipo esperado pela pasta (BCCT-12 §5.1); `null` = pasta fora do layout; 'item' = ainda sem esquema. */
  function tipoDaPasta(partes: string[]): { tipo: Tipo | 'item' | null; disciplina?: string; motor?: string } {
    const [p0, p1, p2] = partes;
    if (partes.length === 1 && p0 === 'fontes') return { tipo: 'fonte' };
    if (partes.length === 1 && p0 === 'taxonomia') return { tipo: 'tx' };
    if (partes.length === 1 && p0 === 'grandezas') return { tipo: null }; // GRZ e CST: decidido pelo ID
    if (partes.length === 1 && p0 === 'propriedades') return { tipo: 'prp' };
    if (partes.length === 1 && p0 === 'causais') return { tipo: 'cau' };
    if (partes.length === 1 && p0 === 'oportunidades') return { tipo: 'opo' };
    if (partes.length === 1 && p0 === 'campo') return { tipo: 'exp' };
    if (partes.length === 1 && p0 === 'funcionalidades') return { tipo: 'fun' };
    if (partes.length === 1 && p0 === 'itens') return { tipo: 'item' };
    if (partes.length === 2 && p0 === 'validacao' && p1 === 'casos') return { tipo: 'cv' };
    if (partes.length === 2 && p0 === 'regras') return { tipo: 'rin', motor: p1 };
    if (partes.length === 3 && p0 === 'disciplinas' && /^TX-(\d{2}|[1-9]\d{2,})$/.test(p1)) {
      const t = ({ conceitos: 'cpt', equacoes: 'eq', modelos: 'mod' } as Record<string, Tipo>)[p2];
      return { tipo: t ?? null, disciplina: p1 };
    }
    return { tipo: null };
  }

  /** Valida um arquivo YAML do registro: leitura, pasta, nome, esquema e regras. */
  function validarArquivo(caminhoAbs: string, raiz: string): { tipo: Tipo | null; erros: ErroBCCT[] } {
    const rel = relative(raiz, caminhoAbs).split(sep).join('/');
    const partes = rel.split('/').slice(0, -1);
    const nome = basename(caminhoAbs);
    const marcar = (es: ErroBCCT[], id?: string) => es.map((e) => ({ ...e, arquivo: rel, id }));

    let dados: unknown;
    try {
      dados = lerYaml(readFileSync(caminhoAbs, 'utf8'));
    } catch (e) {
      return { tipo: null, erros: marcar([regra('arquivo-yaml', '', `YAML inválido: ${(e as Error).message}`)]) };
    }
    const o = (dados ?? {}) as Record<string, unknown>;
    const id = typeof o.id === 'string' ? o.id : '';
    const pasta = tipoDaPasta(partes);
    if (pasta.tipo === 'item') {
      return { tipo: null, erros: marcar([regra('arquivo-sem-esquema', '', 'item de aplicação ainda não tem esquema (etapa C do BCCT-05); o arquivo não foi validado')], id) };
    }
    const doId = tipoDoId(id);
    const ehGrandezas = partes.length === 1 && partes[0] === 'grandezas';
    if (pasta.tipo === null && !ehGrandezas) {
      return { tipo: null, erros: marcar([regra('arquivo-pasta', '', `pasta “${partes.join('/')}” fora do layout do BCCT-12 §5.1`)], id) };
    }
    const esperado: Tipo | null = ehGrandezas ? (doId === 'grz' || doId === 'cst' ? doId : null) : (pasta.tipo as Tipo);
    const erros: ErroBCCT[] = [];
    if (!esperado || doId !== esperado) {
      erros.push(regra('arquivo-tipo', '/id', `“${id}” não é do tipo da pasta ${partes.join('/')} (${ehGrandezas ? 'GRZ ou CST' : TIPOS[esperado!].descricao})`));
    }
    // Nome: fontes e taxonomia, exatamente <ID>.yaml; demais, <ID>.yaml ou <ID>-<descrição>.yaml.
    const exato = esperado === 'fonte' || esperado === 'tx';
    const nomeOk = nome === `${id}.yaml` || (!exato && nome.startsWith(`${id}-`) && nome.endsWith('.yaml'));
    if (!id || !nomeOk) erros.push(regra('arquivo-nome', '', `o nome “${nome}” não começa pelo ID “${id}”${exato ? ' (aqui o nome é exatamente <ID>.yaml)' : ''}`));
    if (pasta.disciplina) {
      const np = String(o.no_principal ?? '');
      if (np !== pasta.disciplina && !np.startsWith(`${pasta.disciplina}.`)) {
        erros.push(regra('arquivo-disciplina', '/no_principal', `o nó principal “${np}” não é da disciplina da pasta ${pasta.disciplina}`));
      }
    }
    if (pasta.motor !== undefined && o.motor !== pasta.motor) {
      erros.push(regra('rin-motor', '/motor', `a regra do motor “${String(o.motor)}” está na pasta regras/${pasta.motor}`));
    }
    const tipo = esperado && doId === esperado ? esperado : doId;
    if (tipo) erros.push(...validarEntrada(o, tipo));
    return { tipo, erros: marcar(erros, id) };
  }

  /** Percorre a pasta do registro. Markdown e a pasta esquemas/ não são entradas. */
  function validarRegistro(raiz: string): ResultadoRegistro {
    const r: ResultadoRegistro = { arquivos: 0, entradas: 0, porTipo: {}, erros: [] };
    const andar = (pasta: string) => {
      for (const e of readdirSync(pasta, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const c = join(pasta, e.name);
        const rel = relative(raiz, c).split(sep).join('/');
        if (e.name.startsWith('.')) continue;
        if (e.isDirectory()) {
          if (rel !== 'esquemas') andar(c);
          continue;
        }
        r.arquivos++;
        if (e.name.endsWith('.md')) continue;
        if (!e.name.endsWith('.yaml')) {
          r.erros.push({ arquivo: rel, caminho: '', palavra: 'arquivo-extensao', mensagem: 'o registro só tem entradas .yaml e textos .md' });
          continue;
        }
        const { tipo, erros } = validarArquivo(c, raiz);
        r.erros.push(...erros);
        if (tipo) {
          r.entradas++;
          r.porTipo[tipo] = (r.porTipo[tipo] ?? 0) + 1;
        }
      }
    };
    andar(raiz);
    return r;
  }

  return { tipos: () => Object.keys(compilados), validarEntrada, validarArquivo, validarRegistro };
}

export type ValidadorBCCT = ReturnType<typeof criarValidador>;
