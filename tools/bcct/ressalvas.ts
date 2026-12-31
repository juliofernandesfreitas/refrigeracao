/**
 * BCCT · Quadro de Ressalvas Científicas e Técnicas (BCCT-15).
 *
 * Registro permanente das ressalvas de auditoria, revisão e etapa: achados, limitações, riscos, dívidas técnicas,
 * lacunas, verificações independentes pendentes e correções concluídas. Separado do quadro de ideias (os relatos de
 * erro e ideia do app, que viram chamados no GitHub) e separado do registro científico (bcct/): o cartão aponta para
 * os IDs da BCCT e não copia o conteúdo deles.
 *
 * Cartões: docs/bcct/ressalvas/cartoes/RSV-nnnn-<descrição>.yaml, editados à mão. Este módulo valida os cartões (o
 * esquema e as regras entre cartões), conta e gera o quadro: quadro.md, quadro.json e painel.html, na mesma pasta.
 * Tudo se regenera com npm run bcct:gerar. Nada daqui entra no app.
 *
 * O que o quadro não faz: não altera estado de validação, revisão ou autorização de nenhuma entrada, não conta
 * conferência por IA como reverificação e não publica porcentagem de completude.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { lerYaml } from './validador';

export const PASTA_RESSALVAS = 'docs/bcct/ressalvas';
export const PASTA_CARTOES = `${PASTA_RESSALVAS}/cartoes`;
export const ARQUIVO_ESQUEMA = `${PASTA_RESSALVAS}/ressalva.schema.json`;
/** O documento de governança do quadro: fica fora do corpus de conferência dos IDs, para não se confirmar sozinho. */
export const DOCUMENTO_DO_QUADRO = 'docs/bcct/BCCT-15-QUADRO-DE-RESSALVAS.md';

export const ESTADOS = [
  'A confirmar',
  'Aberta',
  'Em investigação',
  'Planejada',
  'Em correção',
  'Corrigida — aguardando reverificação',
  'Corrigida e reverificada',
  'Limitação aceita/documentada',
  'Superada/agrupada',
] as const;
export type Estado = (typeof ESTADOS)[number];
export const PRIORIDADES = ['crítica', 'alta', 'média', 'baixa'] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

/** Os quatro grupos do resumo. Superada/agrupada não entra em nenhum: o cartão principal já conta o problema. */
export const GRUPOS = {
  pendentes: { nome: 'Pendências abertas', estados: ['A confirmar', 'Aberta', 'Em investigação', 'Planejada', 'Em correção'] },
  reverificacao: { nome: 'Corrigidas, aguardando reverificação', estados: ['Corrigida — aguardando reverificação'] },
  limitacoes: { nome: 'Limitações aceitas ou documentadas', estados: ['Limitação aceita/documentada'] },
  resolvidas: { nome: 'Histórico resolvido (corrigidas e reverificadas)', estados: ['Corrigida e reverificada'] },
} as const satisfies Record<string, { nome: string; estados: readonly Estado[] }>;
export type Grupo = keyof typeof GRUPOS;
export const grupoDe = (e: Estado): Grupo | null =>
  (Object.keys(GRUPOS) as Grupo[]).find((g) => (GRUPOS[g].estados as readonly string[]).includes(e)) ?? null;

export interface Evidencia {
  tipo: 'documento' | 'codigo' | 'teste' | 'commit' | 'pacote' | 'conversa';
  local: string;
  nota?: string;
}
export interface Cartao {
  id: string;
  titulo: string;
  ids_relacionados: string[];
  origem: { fonte: string; data: string; etapa: string; procedencia: 'repositório' | 'conversa recuperada' | 'repositório e conversa' };
  categoria: string;
  prioridade: Prioridade;
  prioridade_origem: string;
  bloqueio?: string;
  estado: Estado;
  agrupada_em?: string;
  programa: string;
  descricao: string;
  impacto: string;
  condicoes: string;
  evidencias: Evidencia[];
  correcao?: { commits: string[]; pr?: number; testes: string[]; resultado: string };
  criterio_de_encerramento: string;
  proxima_acao: string;
  etapa_prevista: string;
  responsavel: string;
  dependencias: string[];
  verificacao: { computacional: string; validacao_empirica: string; revisao_humana: string; autorizacao_uso: string; reverificacao: string; conferencia_externa?: string };
  limitacoes_residuais: { texto: string; cartao?: string }[];
  historico: { data: string; evento: string; estado: Estado }[];
  atualizado: string;
  /** Caminho do arquivo, a partir da raiz (não vem do YAML). */
  arquivo: string;
}

export interface DiagnosticoRessalva {
  nivel: 'erro' | 'informacao';
  cartao: string;
  regra: string;
  mensagem: string;
}

const barra = (p: string) => p.split(sep).join('/');
const numero = (id: string) => Number(id.slice(4));
/** Quem não pode reverificar, revisar nem validar: IA não é revisor nem fonte (CLAUDE.md, diretriz 6). */
const RE_IA = /\b(chatgpt|gpt|claude|gemini|copilot|llm|ia|intelig[eê]ncia artificial)\b/i;
const RE_DATA = /\d{4}-\d{2}-\d{2}/;
/** Valor de um eixo que não registra nada: “nenhuma…”, “não se aplica”, “não autorizado”. */
const semRegistro = (t: string) => /^(nenhum|não se aplica|não autoriz)/i.test(t);

/** Lê os cartões, na ordem numérica dos IDs. Arquivo que não é YAML válido vira diagnóstico. */
export function lerCartoes(raiz: string): { cartoes: Cartao[]; diagnosticos: DiagnosticoRessalva[] } {
  const pasta = join(raiz, PASTA_CARTOES);
  const cartoes: Cartao[] = [];
  const diagnosticos: DiagnosticoRessalva[] = [];
  for (const nome of readdirSync(pasta).sort()) {
    const rel = barra(relative(raiz, join(pasta, nome)));
    if (!nome.endsWith('.yaml')) {
      diagnosticos.push({ nivel: 'erro', cartao: rel, regra: 'arquivo-extensao', mensagem: 'a pasta de cartões só tem .yaml' });
      continue;
    }
    try {
      cartoes.push({ ...(lerYaml(readFileSync(join(pasta, nome), 'utf8')) as Omit<Cartao, 'arquivo'>), arquivo: rel });
    } catch (e) {
      diagnosticos.push({ nivel: 'erro', cartao: rel, regra: 'arquivo-yaml', mensagem: (e as Error).message });
    }
  }
  cartoes.sort((a, b) => numero(String(a.id)) - numero(String(b.id)));
  return { cartoes, diagnosticos };
}

/** Texto do repositório em que um ID relacionado precisa aparecer: documentos, registro e ferramentas da BCCT. */
export function corpusDoRepositorio(raiz: string): string {
  const partes: string[] = [];
  const fora = new Set([PASTA_RESSALVAS, DOCUMENTO_DO_QUADRO]);
  const andar = (p: string) => {
    const rel = barra(relative(raiz, p));
    if (fora.has(rel) || !existsSync(p)) return;
    if (statSync(p).isDirectory()) {
      for (const n of readdirSync(p).sort()) andar(join(p, n));
      return;
    }
    if (/\.(md|yaml|ts|json)$/.test(p)) partes.push(`${rel}\n${readFileSync(p, 'utf8')}`);
  };
  for (const p of ['docs', 'bcct', 'tools/bcct']) andar(join(raiz, p));
  return partes.join('\n');
}

const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const citaId = (corpus: string, id: string) => new RegExp(`(?<![A-Za-z0-9-])${escRe(id)}(?![0-9])`).test(corpus);

/** O caminho de uma evidência de documento, código ou teste: a primeira palavra de local. */
export const caminhoDaEvidencia = (e: Evidencia) => e.local.split(/\s+/)[0].replace(/[:#].*$/, '');

export interface OpcoesValidacao {
  /** Confere se cada commit existe (o teste passa uma função que pergunta ao git). */
  commitExiste?: ConferirCommit;
}

/** true: o commit existe; false: não existe no histórico completo; undefined: o clone não permite saber. */
export type ConferirCommit = (hash: string) => boolean | undefined;

/**
 * Pergunta ao git. Num clone raso (a montagem do APK baixa só o último commit) o que não foi baixado não está
 * desmentido. Fora do git não há o que perguntar.
 */
export function commitsDoHistorico(raiz: string): ConferirCommit | undefined {
  if (!existsSync(join(raiz, '.git'))) return undefined;
  const git = (...args: string[]) => spawnSync('git', args, { cwd: raiz, encoding: 'utf8' });
  const raso = git('rev-parse', '--is-shallow-repository').stdout?.trim() !== 'false';
  return (h) => (git('cat-file', '-e', `${h}^{commit}`).status === 0 ? true : raso ? undefined : false);
}

/** Esquema e regras entre cartões. Erro quebra o npm test; informação só aparece no quadro. */
export function validarCartoes(raiz: string, cartoes: Cartao[], op: OpcoesValidacao = {}): DiagnosticoRessalva[] {
  const d: DiagnosticoRessalva[] = [];
  const erro = (c: string, regra: string, mensagem: string) => d.push({ nivel: 'erro', cartao: c, regra, mensagem });
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
  const validar = ajv.compile(JSON.parse(readFileSync(join(raiz, ARQUIVO_ESQUEMA), 'utf8')));
  const porId = new Map<string, Cartao>();
  const corpus = corpusDoRepositorio(raiz);

  for (const c of cartoes) {
    const { arquivo, ...dados } = c;
    if (!validar(dados)) {
      for (const e of validar.errors ?? []) erro(c.id ?? arquivo, 'esquema', `${e.instancePath || '/'} ${e.message}${e.params && 'allowedValues' in e.params ? ` (${(e.params as { allowedValues: unknown[] }).allowedValues.join(', ')})` : ''}`);
      continue;
    }
    if (porId.has(c.id)) erro(c.id, 'id-repetido', `ID também usado em ${porId.get(c.id)!.arquivo}`);
    porId.set(c.id, c);
    const nome = arquivo.split('/').pop()!;
    if (!nome.startsWith(`${c.id}-`)) erro(c.id, 'arquivo-nome', `o arquivo ${nome} não começa com ${c.id}-`);
  }

  for (const c of porId.values()) {
    // Referências a outros cartões.
    const refs = [...c.dependencias, ...c.limitacoes_residuais.flatMap((r) => (r.cartao ? [r.cartao] : [])), ...(c.agrupada_em ? [c.agrupada_em] : [])];
    for (const r of refs) {
      if (r === c.id) erro(c.id, 'referencia-propria', 'o cartão aponta para si mesmo');
      else if (!porId.has(r)) erro(c.id, 'referencia-inexistente', `${r} não existe`);
    }
    if (c.agrupada_em && porId.get(c.agrupada_em)?.estado === 'Superada/agrupada') erro(c.id, 'agrupamento-em-cadeia', `${c.agrupada_em} também está agrupada: aponte para o cartão principal`);
    if (c.agrupada_em && c.estado !== 'Superada/agrupada') erro(c.id, 'agrupada-sem-estado', 'agrupada_em só vale no estado Superada/agrupada');

    // Evidências que apontam para o repositório.
    for (const e of c.evidencias) {
      if (!['documento', 'codigo', 'teste'].includes(e.tipo)) continue;
      const p = caminhoDaEvidencia(e);
      if (!existsSync(join(raiz, p))) erro(c.id, 'evidencia-inexistente', `${e.tipo} ${p} não existe no repositório`);
    }
    for (const e of c.evidencias.filter((x) => x.tipo === 'commit')) {
      if (!/^[0-9a-f]{7,40}$/.test(e.local)) erro(c.id, 'commit-invalido', `${e.local} não é um hash de commit`);
    }

    // Correção: commits e testes reais.
    if (c.correcao) {
      for (const t of c.correcao.testes) if (!existsSync(join(raiz, t))) erro(c.id, 'teste-inexistente', `${t} não existe`);
      if (op.commitExiste) for (const h of c.correcao.commits) if (op.commitExiste(h) === false) erro(c.id, 'commit-inexistente', `o commit ${h} não existe no histórico`);
      if (c.correcao.testes.length === 0 && (c.estado === 'Corrigida — aguardando reverificação' || c.estado === 'Corrigida e reverificada')) {
        erro(c.id, 'correcao-sem-teste', 'correção sem teste de regressão');
      }
    }

    if (c.estado === 'A confirmar' && c.correcao) erro(c.id, 'a-confirmar-com-correcao', 'um problema ainda não confirmado não tem correção: mude o estado ou retire a correção');

    // Os eixos: o que um cartão declara precisa de pessoa e data, e IA não reverifica, não revisa e não valida.
    const v = c.verificacao;
    if (c.estado === 'Corrigida e reverificada' && semRegistro(v.reverificacao)) {
      erro(c.id, 'reverificacao-ausente', 'Corrigida e reverificada exige a reverificação registrada (quem e quando)');
    }
    const eixos = [
      { texto: v.reverificacao, porIa: 'reverificacao-por-ia', semData: 'reverificacao-sem-data', nome: 'a reverificação' },
      { texto: v.revisao_humana, porIa: 'revisao-por-ia', semData: 'revisao-sem-data', nome: 'a revisão humana' },
      { texto: v.validacao_empirica, porIa: 'validacao-por-ia', semData: 'validacao-sem-data', nome: 'a validação empírica' },
    ];
    for (const x of eixos) {
      if (semRegistro(x.texto)) continue;
      if (RE_IA.test(x.texto)) erro(c.id, x.porIa, `${x.nome} por IA não conta: registre-a em conferencia_externa`);
      if (!RE_DATA.test(x.texto)) erro(c.id, x.semData, `${x.nome} precisa de quem fez e da data`);
    }
    if (!semRegistro(v.autorizacao_uso) && !(/júlio/i.test(v.autorizacao_uso) && RE_DATA.test(v.autorizacao_uso))) {
      erro(c.id, 'autorizacao-sem-decisao', 'a autorização de uso é decisão do Júlio: registre quem e a data');
    }

    // Histórico coerente com o estado.
    const h = c.historico;
    for (let i = 1; i < h.length; i++) if (h[i].data < h[i - 1].data) erro(c.id, 'historico-fora-de-ordem', `${h[i].data} vem depois de ${h[i - 1].data}`);
    if (h[h.length - 1].estado !== c.estado) erro(c.id, 'historico-estado', `o último evento do histórico diz “${h[h.length - 1].estado}”, e o cartão, “${c.estado}”`);
    if (c.atualizado < h[h.length - 1].data) erro(c.id, 'atualizado-antigo', `atualizado (${c.atualizado}) é anterior ao último evento (${h[h.length - 1].data})`);

    // IDs relacionados: existem no repositório, ou o cartão declara que vieram da conversa recuperada.
    const ausentes = c.ids_relacionados.filter((x) => !citaId(corpus, x));
    if (ausentes.length) {
      if (c.origem.procedencia === 'repositório') erro(c.id, 'id-relacionado-inexistente', `${ausentes.join(', ')} não aparece em docs/, bcct/ nem tools/bcct/`);
      else d.push({ nivel: 'informacao', cartao: c.id, regra: 'id-so-na-conversa', mensagem: `${ausentes.join(', ')}: só na conversa ou nos pacotes de entrega, não no repositório` });
    }
  }
  return d;
}

// ---------------------------------------------------------------------------------------------- contagem

export interface Contagem {
  rotulo: string;
  porGrupo: Record<Grupo, number>;
  total: number;
}
export interface Quadro {
  /** Data do último cartão atualizado: o quadro é determinístico, não leva a data da geração. */
  atualizado: string;
  cartoes: Omit<Cartao, 'arquivo'>[];
  totais: { cartoes: number; ativos: number; agrupados: number; idsHistoricos: number; porGrupo: Record<Grupo, number>; porEstado: Record<string, number> };
  porPrioridade: Contagem[];
  porCategoria: Contagem[];
  porPrograma: Contagem[];
  porEtapa: Contagem[];
  porProcedencia: Contagem[];
  diagnosticos: DiagnosticoRessalva[];
}

const vazioPorGrupo = (): Record<Grupo, number> => ({ pendentes: 0, reverificacao: 0, limitacoes: 0, resolvidas: 0 });
function contarPor(ativos: Cartao[], chave: (c: Cartao) => string, ordem?: readonly string[]): Contagem[] {
  const m = new Map<string, Contagem>();
  for (const c of ativos) {
    const k = chave(c);
    const x = m.get(k) ?? { rotulo: k, porGrupo: vazioPorGrupo(), total: 0 };
    x.porGrupo[grupoDe(c.estado)!]++;
    x.total++;
    m.set(k, x);
  }
  const lista = [...m.values()];
  return ordem ? lista.sort((a, b) => ordem.indexOf(a.rotulo) - ordem.indexOf(b.rotulo)) : lista.sort((a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo));
}

export function montarQuadro(cartoes: Cartao[], diagnosticos: DiagnosticoRessalva[]): Quadro {
  const ativos = cartoes.filter((c) => c.estado !== 'Superada/agrupada');
  const porGrupo = vazioPorGrupo();
  for (const c of ativos) porGrupo[grupoDe(c.estado)!]++;
  const porEstado = Object.fromEntries(ESTADOS.map((e) => [e, cartoes.filter((c) => c.estado === e).length]));
  const ids = new Set(ativos.flatMap((c) => c.ids_relacionados));
  return {
    atualizado: cartoes.map((c) => c.atualizado).sort().pop() ?? '',
    cartoes: cartoes.map(({ arquivo: _a, ...c }) => c),
    totais: { cartoes: cartoes.length, ativos: ativos.length, agrupados: cartoes.length - ativos.length, idsHistoricos: ids.size, porGrupo, porEstado },
    porPrioridade: contarPor(ativos, (c) => c.prioridade, PRIORIDADES),
    porCategoria: contarPor(ativos, (c) => c.categoria),
    porPrograma: contarPor(ativos, (c) => c.programa),
    porEtapa: contarPor(ativos, (c) => c.origem.etapa, ['anterior à Fase 1', 'J', 'K', 'K+', 'K+ final', 'L', 'ACH-27', 'R']),
    porProcedencia: contarPor(ativos, (c) => c.origem.procedencia),
    diagnosticos,
  };
}

/** Lê, valida e conta. */
export function quadroDoRepositorio(raiz: string, op: OpcoesValidacao = {}): Quadro {
  const { cartoes, diagnosticos } = lerCartoes(raiz);
  return montarQuadro(cartoes, [...diagnosticos, ...validarCartoes(raiz, cartoes, op)]);
}

// ---------------------------------------------------------------------------------------------- relatório em Markdown

const cel = (t: unknown) => String(t ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const ORDEM_GRUPOS: Grupo[] = ['pendentes', 'reverificacao', 'limitacoes', 'resolvidas'];

function tabelaContagem(titulo: string, xs: Contagem[]): string[] {
  return [
    `| ${titulo} | Pendências abertas | Aguardando reverificação | Limitações aceitas | Resolvidas | Total |`,
    '|---|---:|---:|---:|---:|---:|',
    ...xs.map((x) => `| ${cel(x.rotulo)} | ${x.porGrupo.pendentes} | ${x.porGrupo.reverificacao} | ${x.porGrupo.limitacoes} | ${x.porGrupo.resolvidas} | ${x.total} |`),
    '',
  ];
}

export function quadroMarkdown(q: Quadro): string {
  const L: string[] = [];
  const porPri = (a: Omit<Cartao, 'arquivo'>, b: Omit<Cartao, 'arquivo'>) => PRIORIDADES.indexOf(a.prioridade) - PRIORIDADES.indexOf(b.prioridade) || numero(a.id) - numero(b.id);
  L.push(
    '# Quadro de Ressalvas Científicas e Técnicas',
    '',
    `> Gerado por \`tools/bcct/ressalvas.ts\` a partir de \`${PASTA_CARTOES}/\`; não edite à mão. Regenere com \`npm run bcct:gerar\`. Regras do quadro: [BCCT-15](../BCCT-15-QUADRO-DE-RESSALVAS.md). Painel: [painel.html](painel.html). Dados: [quadro.json](quadro.json).`,
    '',
    `Último cartão atualizado em ${q.atualizado}.`,
    '',
    '**Como ler.**',
    '- A prioridade é ordinal (crítica, alta, média, baixa) e não é probabilidade de ocorrência.',
    '- “Corrigida — aguardando reverificação” quer dizer que a correção foi informada, com commit e teste, mas ninguém independente refez os cenários. Conferência por IA nunca conta como reverificação.',
    '- Os quatro eixos de cada cartão (verificação computacional, validação empírica, revisão humana, autorização de uso) não se somam.',
    '- Os números abaixo contam cartões; um cartão agrupado em outro não é contado duas vezes. Nada aqui mede completude científica.',
    '',
    '## Resumo',
    '',
    '| Grupo | Cartões |',
    '|---|---:|',
    ...ORDEM_GRUPOS.map((g) => `| ${GRUPOS[g].nome} | ${q.totais.porGrupo[g]} |`),
    `| **Cartões ativos** | **${q.totais.ativos}** |`,
    `| Agrupados em outro cartão (fora da soma) | ${q.totais.agrupados} |`,
    '',
    `IDs históricos distintos vinculados aos cartões ativos: ${q.totais.idsHistoricos}.`,
    '',
    '| Estado | Cartões |',
    '|---|---:|',
    ...ESTADOS.map((e) => `| ${e} | ${q.totais.porEstado[e]} |`),
    '',
    ...tabelaContagem('Prioridade', q.porPrioridade),
    ...tabelaContagem('Categoria', q.porCategoria),
    ...tabelaContagem('Programa', q.porPrograma),
    ...tabelaContagem('Etapa de origem', q.porEtapa),
    ...tabelaContagem('Procedência', q.porProcedencia),
  );
  for (const g of ORDEM_GRUPOS) {
    const xs = q.cartoes.filter((c) => grupoDe(c.estado) === g).sort(porPri);
    L.push(`## ${GRUPOS[g].nome} (${xs.length})`, '');
    if (!xs.length) {
      L.push('Nenhum cartão.', '');
      continue;
    }
    L.push('| ID | Prioridade | Estado | Título | IDs históricos | Próxima ação |', '|---|---|---|---|---|---|');
    for (const c of xs) L.push(`| [${c.id}](#${c.id.toLowerCase()}) | ${c.prioridade} | ${c.estado} | ${cel(c.titulo)} | ${cel(c.ids_relacionados.join(', ') || '—')} | ${cel(c.proxima_acao)} |`);
    L.push('');
  }
  const agr = q.cartoes.filter((c) => c.estado === 'Superada/agrupada');
  L.push(`## Agrupados em outro cartão (${agr.length})`, '', agr.length ? agr.map((c) => `- ${c.id} → ${c.agrupada_em}: ${c.titulo}`).join('\n') : 'Nenhum cartão.', '');

  const info = q.diagnosticos.filter((x) => x.nivel === 'informacao');
  L.push(`## IDs que só existem na conversa ou nos pacotes (${info.length} cartões)`, '');
  L.push(info.length ? info.map((x) => `- ${x.cartao}: ${x.mensagem}`).join('\n') : 'Nenhum.', '');

  L.push('## Cartões', '');
  for (const c of q.cartoes) {
    L.push(`### ${c.id}`, '', `**${c.titulo}**`, '');
    L.push('| Campo | Valor |', '|---|---|');
    const linhas: [string, string][] = [
      ['IDs históricos e relacionados', c.ids_relacionados.join(', ') || '—'],
      ['Origem', `${c.origem.fonte} · ${c.origem.data} · etapa ${c.origem.etapa} · procedência: ${c.origem.procedencia}`],
      ['Categoria', c.categoria],
      ['Prioridade', `${c.prioridade} (${c.prioridade_origem})`],
      ...(c.bloqueio ? [['Bloqueio', c.bloqueio] as [string, string]] : []),
      ['Estado', c.estado + (c.agrupada_em ? ` em ${c.agrupada_em}` : '')],
      ['Programa', c.programa],
      ['Descrição', c.descricao],
      ['Impacto', c.impacto],
      ['Condições de ocorrência', c.condicoes],
      ['Evidências', c.evidencias.map((e) => `${e.tipo}: ${e.local}${e.nota ? ` (${e.nota})` : ''}`).join('; ')],
      ...(c.correcao
        ? [['Correção', `commits ${c.correcao.commits.join(', ')}${c.correcao.pr ? `, PR #${c.correcao.pr}` : ''}; testes: ${c.correcao.testes.join(', ') || '—'}; ${c.correcao.resultado}`] as [string, string]]
        : []),
      ['Critério de encerramento', c.criterio_de_encerramento],
      ['Próxima ação', c.proxima_acao],
      ['Etapa prevista', c.etapa_prevista],
      ['Responsável', c.responsavel],
      ['Dependências', c.dependencias.join(', ') || '—'],
      ['Verificação computacional', c.verificacao.computacional],
      ['Validação empírica', c.verificacao.validacao_empirica],
      ['Revisão humana', c.verificacao.revisao_humana],
      ['Autorização de uso', c.verificacao.autorizacao_uso],
      ['Reverificação', c.verificacao.reverificacao],
      ...(c.verificacao.conferencia_externa ? [['Conferência externa (não conta como reverificação)', c.verificacao.conferencia_externa] as [string, string]] : []),
      ['Limitações residuais', c.limitacoes_residuais.map((r) => `${r.texto}${r.cartao ? ` → ${r.cartao}` : ''}`).join('; ') || '—'],
      ['Histórico', c.historico.map((h) => `${h.data}: ${h.evento} [${h.estado}]`).join(' · ')],
      ['Atualizado', c.atualizado],
    ];
    for (const [k, v] of linhas) L.push(`| ${k} | ${cel(v)} |`);
    L.push('');
  }
  return `${L.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

export function quadroJSON(q: Quadro): string {
  const { diagnosticos, ...resto } = q;
  return `${JSON.stringify({ nota: 'Gerado por tools/bcct/ressalvas.ts; não edite à mão. Prioridade é ordinal, não probabilidade; nenhum número aqui mede completude científica.', ...resto, informacoes: diagnosticos.filter((x) => x.nivel === 'informacao') }, null, 1)}\n`;
}

// ---------------------------------------------------------------------------------------------- painel HTML

const esc = (t: unknown) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Painel autocontido: cartões, filtros (etapa, categoria, prioridade, estado, programa e busca), contadores que seguem
 * o filtro e seções separadas para pendências e histórico. Os dados vão num bloco JSON; o script só monta elementos
 * com textContent, sem avaliar texto.
 */
export function painelRessalvasHTML(q: Quadro): string {
  const dados = JSON.stringify({ cartoes: q.cartoes, grupos: Object.fromEntries(ORDEM_GRUPOS.map((g) => [g, GRUPOS[g]])), prioridades: PRIORIDADES }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quadro de Ressalvas Científicas e Técnicas · BCCT</title>
<style>
:root{color-scheme:light dark;--fundo:#f7f7f5;--cartao:#fff;--tinta:#1d2430;--suave:#5b6573;--linha:#dfe3e8;--pend:#b45309;--pend-f:#fef3c7;--rev:#1d4ed8;--rev-f:#dbeafe;--lim:#4b5563;--lim-f:#e5e7eb;--res:#047857;--res-f:#d1fae5;--alta:#b91c1c}
@media (prefers-color-scheme:dark){:root{--fundo:#12151a;--cartao:#1b2028;--tinta:#e7eaee;--suave:#a3adba;--linha:#2c333d;--pend:#fbbf24;--pend-f:#3a2c0b;--rev:#93c5fd;--rev-f:#13233f;--lim:#cbd5e1;--lim-f:#272d36;--res:#6ee7b7;--res-f:#0f2e24;--alta:#fca5a5}}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--fundo);color:var(--tinta)}
header,main{max-width:1180px;margin:0 auto;padding:16px}h1{font-size:1.5rem;margin:.2em 0}h2{font-size:1.15rem;margin:1.4em 0 .5em}
.nota{color:var(--suave);font-size:.9rem;margin:.3em 0}
.resumo{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:14px 0}
.tile{background:var(--cartao);border:1px solid var(--linha);border-radius:10px;padding:10px 12px}.tile b{display:block;font-size:1.6rem}.tile span{color:var(--suave);font-size:.85rem}
.tile.pendentes{border-left:5px solid var(--pend)}.tile.reverificacao{border-left:5px solid var(--rev)}.tile.limitacoes{border-left:5px solid var(--lim)}.tile.resolvidas{border-left:5px solid var(--res)}
.filtros{display:flex;flex-wrap:wrap;gap:8px;align-items:end;background:var(--cartao);border:1px solid var(--linha);border-radius:10px;padding:10px;position:sticky;top:0;z-index:2}
.filtros label{display:flex;flex-direction:column;font-size:.8rem;color:var(--suave)}select,input{font:inherit;padding:4px 6px;border:1px solid var(--linha);border-radius:6px;background:var(--fundo);color:var(--tinta);min-width:140px}
button{font:inherit;padding:5px 10px;border-radius:6px;border:1px solid var(--linha);background:var(--fundo);color:var(--tinta);cursor:pointer}
.barras{display:grid;grid-template-columns:minmax(150px,220px) 1fr auto;gap:4px 10px;align-items:center;font-size:.85rem;background:var(--cartao);border:1px solid var(--linha);border-radius:10px;padding:10px 12px}
.barra{display:flex;height:14px;border-radius:4px;overflow:hidden;background:var(--linha)}.barra i{display:block}
.i-pendentes{background:var(--pend)}.i-reverificacao{background:var(--rev)}.i-limitacoes{background:var(--lim)}.i-resolvidas{background:var(--res)}
.legenda{display:flex;gap:14px;flex-wrap:wrap;font-size:.8rem;color:var(--suave);margin:6px 0}.legenda i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}
.lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:10px}
details.c{background:var(--cartao);border:1px solid var(--linha);border-radius:10px;padding:10px 12px}details.c[open]{grid-column:1/-1}
details.c summary{cursor:pointer;list-style:none}details.c summary::-webkit-details-marker{display:none}
.topo{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:.8rem}.id{font-weight:700}
.selo{padding:1px 7px;border-radius:99px;font-size:.75rem;border:1px solid var(--linha)}.s-pendentes{background:var(--pend-f);color:var(--pend)}.s-reverificacao{background:var(--rev-f);color:var(--rev)}.s-limitacoes{background:var(--lim-f);color:var(--lim)}.s-resolvidas{background:var(--res-f);color:var(--res)}
.p-crítica,.p-alta{color:var(--alta);font-weight:600}.t{font-weight:600;margin:.3em 0}.d{color:var(--suave);font-size:.9rem;margin:0}
dl{display:grid;grid-template-columns:minmax(140px,210px) 1fr;gap:4px 12px;font-size:.88rem;margin:10px 0 0}dt{color:var(--suave)}dd{margin:0}
.eixos{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;margin-top:8px}.eixo{border:1px dashed var(--linha);border-radius:8px;padding:6px 8px;font-size:.85rem}.eixo b{display:block;font-size:.75rem;color:var(--suave);font-weight:600}
ol.h{margin:4px 0;padding-left:18px;font-size:.85rem}a{color:var(--rev)}.vazio{color:var(--suave);font-style:italic}
</style>
</head>
<body>
<header>
<h1>Quadro de Ressalvas Científicas e Técnicas</h1>
<p class="nota">BCCT-15 · gerado de ${esc(PASTA_CARTOES)}/ por tools/bcct/ressalvas.ts · último cartão atualizado em ${esc(q.atualizado)}. Não edite à mão: regenere com npm run bcct:gerar.</p>
<p class="nota">Prioridade é ordinal, não probabilidade. “Aguardando reverificação” quer dizer correção informada com commit e teste, sem reexecução independente; conferência por IA não conta. Os quatro eixos (verificação computacional, validação empírica, revisão humana, autorização de uso) não se somam. Cartão agrupado não conta duas vezes. Nada aqui mede completude científica.</p>
<div class="resumo" id="resumo"></div>
</header>
<main>
<div class="filtros" role="search">
<label>Etapa de origem<select id="f-etapa"></select></label>
<label>Categoria<select id="f-categoria"></select></label>
<label>Prioridade<select id="f-prioridade"></select></label>
<label>Estado<select id="f-estado"></select></label>
<label>Programa<select id="f-programa"></select></label>
<label>Busca<input id="f-busca" type="search" placeholder="ID, título, texto"></label>
<button id="limpar" type="button">Limpar</button>
<span class="nota" id="contagem" aria-live="polite"></span>
</div>
<h2>Por categoria</h2>
<div class="legenda" id="legenda"></div>
<div class="barras" id="barras"></div>
<div id="secoes"></div>
</main>
<script type="application/json" id="dados">${dados}</script>
<script>
(function(){
var D=JSON.parse(document.getElementById('dados').textContent);
var G=D.grupos, ORD=Object.keys(G);
function grupo(e){for(var i=0;i<ORD.length;i++){if(G[ORD[i]].estados.indexOf(e)>=0)return ORD[i];}return null;}
function el(t,cls,txt){var x=document.createElement(t);if(cls)x.className=cls;if(txt!==undefined&&txt!==null)x.textContent=String(txt);return x;}
var campos={etapa:function(c){return c.origem.etapa},categoria:function(c){return c.categoria},prioridade:function(c){return c.prioridade},estado:function(c){return c.estado},programa:function(c){return c.programa}};
Object.keys(campos).forEach(function(k){
  var s=document.getElementById('f-'+k);s.appendChild(new Option('Todos',''));
  var vs=[];D.cartoes.forEach(function(c){var v=campos[k](c);if(vs.indexOf(v)<0)vs.push(v);});
  if(k==='prioridade')vs.sort(function(a,b){return D.prioridades.indexOf(a)-D.prioridades.indexOf(b)});else vs.sort();
  vs.forEach(function(v){s.appendChild(new Option(v,v));});
  s.addEventListener('change',desenhar);
});
document.getElementById('f-busca').addEventListener('input',desenhar);
document.getElementById('limpar').addEventListener('click',function(){Object.keys(campos).forEach(function(k){document.getElementById('f-'+k).value='';});document.getElementById('f-busca').value='';desenhar();});
var leg=document.getElementById('legenda');ORD.forEach(function(g){var s=el('span');var i=el('i','i-'+g);s.appendChild(i);s.appendChild(document.createTextNode(G[g].nome));leg.appendChild(s);});
function passa(c){
  for(var k in campos){var v=document.getElementById('f-'+k).value;if(v&&campos[k](c)!==v)return false;}
  var b=document.getElementById('f-busca').value.trim().toLowerCase();
  if(b&&JSON.stringify(c).toLowerCase().indexOf(b)<0)return false;return true;
}
function linha(dl,k,v){if(v===undefined||v===null||v==='')return;dl.appendChild(el('dt',null,k));var dd=el('dd');if(typeof v==='string')dd.textContent=v;else dd.appendChild(v);dl.appendChild(dd);}
function refs(ids){var f=document.createDocumentFragment();ids.forEach(function(id,i){if(i)f.appendChild(document.createTextNode(', '));var a=el('a',null,id);a.href='#'+id;f.appendChild(a);});return f;}
function cartao(c){
  var g=grupo(c.estado);var d=el('details','c');d.id=c.id;
  var s=el('summary');var topo=el('div','topo');topo.appendChild(el('span','id',c.id));topo.appendChild(el('span','selo s-'+(g||'limitacoes'),c.estado));topo.appendChild(el('span','selo p-'+c.prioridade,'prioridade '+c.prioridade));topo.appendChild(el('span','selo',c.categoria));topo.appendChild(el('span','selo','etapa '+c.origem.etapa));
  s.appendChild(topo);s.appendChild(el('p','t',c.titulo));s.appendChild(el('p','d',c.ids_relacionados.length?'IDs: '+c.ids_relacionados.join(', '):'Sem ID histórico'));d.appendChild(s);
  var dl=el('dl');
  linha(dl,'Descrição',c.descricao);linha(dl,'Impacto',c.impacto);linha(dl,'Condições de ocorrência',c.condicoes);
  linha(dl,'Origem',c.origem.fonte+' · '+c.origem.data+' · procedência: '+c.origem.procedencia);linha(dl,'Programa',c.programa);linha(dl,'Prioridade',c.prioridade+' ('+c.prioridade_origem+')');
  if(c.bloqueio)linha(dl,'Bloqueio',c.bloqueio);if(c.agrupada_em)linha(dl,'Agrupada em',refs([c.agrupada_em]));
  var ul=el('ul');c.evidencias.forEach(function(e){ul.appendChild(el('li',null,e.tipo+': '+e.local+(e.nota?' ('+e.nota+')':'')));});linha(dl,'Evidências',ul);
  if(c.correcao)linha(dl,'Correção','commits '+c.correcao.commits.join(', ')+(c.correcao.pr?', PR #'+c.correcao.pr:'')+'; testes: '+(c.correcao.testes.join(', ')||'—')+'. '+c.correcao.resultado);
  linha(dl,'Critério de encerramento',c.criterio_de_encerramento);linha(dl,'Próxima ação',c.proxima_acao);linha(dl,'Etapa prevista',c.etapa_prevista);linha(dl,'Responsável',c.responsavel);
  if(c.dependencias.length)linha(dl,'Dependências',refs(c.dependencias));
  if(c.limitacoes_residuais.length){var ur=el('ul');c.limitacoes_residuais.forEach(function(r){var li=el('li',null,r.texto);if(r.cartao){li.appendChild(document.createTextNode(' → '));li.appendChild(refs([r.cartao]));}ur.appendChild(li);});linha(dl,'Limitações residuais',ur);}
  d.appendChild(dl);
  var ex=el('div','eixos');[['Verificação computacional',c.verificacao.computacional],['Validação empírica',c.verificacao.validacao_empirica],['Revisão humana',c.verificacao.revisao_humana],['Autorização de uso',c.verificacao.autorizacao_uso],['Reverificação',c.verificacao.reverificacao],['Conferência externa (não conta)',c.verificacao.conferencia_externa]].forEach(function(p){if(!p[1])return;var e=el('div','eixo');e.appendChild(el('b',null,p[0]));e.appendChild(document.createTextNode(p[1]));ex.appendChild(e);});d.appendChild(ex);
  var dh=el('dl');var ol=el('ol','h');c.historico.forEach(function(h){ol.appendChild(el('li',null,h.data+' · '+h.evento+' ['+h.estado+']'));});linha(dh,'Histórico (atualizado em '+c.atualizado+')',ol);d.appendChild(dh);
  return d;
}
function desenhar(){
  var vis=D.cartoes.filter(passa), ativos=vis.filter(function(c){return c.estado!=='Superada/agrupada'});
  var cont={};ORD.forEach(function(g){cont[g]=0});ativos.forEach(function(c){cont[grupo(c.estado)]++;});
  var r=document.getElementById('resumo');r.textContent='';
  ORD.forEach(function(g){var t=el('div','tile '+g);t.appendChild(el('b',null,cont[g]));t.appendChild(el('span',null,G[g].nome));r.appendChild(t);});
  var t=el('div','tile');t.appendChild(el('b',null,ativos.length));t.appendChild(el('span',null,'cartões ativos no filtro (de '+D.cartoes.filter(function(c){return c.estado!=='Superada/agrupada'}).length+')'));r.appendChild(t);
  document.getElementById('contagem').textContent=vis.length+' cartões no filtro';
  var b=document.getElementById('barras');b.textContent='';var cats={};
  ativos.forEach(function(c){cats[c.categoria]=cats[c.categoria]||{};var g=grupo(c.estado);cats[c.categoria][g]=(cats[c.categoria][g]||0)+1;});
  var maior=0;Object.keys(cats).forEach(function(k){var s=0;ORD.forEach(function(g){s+=cats[k][g]||0});if(s>maior)maior=s;});
  Object.keys(cats).sort().forEach(function(k){var s=0;b.appendChild(el('span',null,k));var bar=el('div','barra');bar.setAttribute('role','img');var desc=[];
    ORD.forEach(function(g){var n=cats[k][g]||0;s+=n;if(n){var i=el('i','i-'+g);i.style.flex=String(n);i.title=G[g].nome+': '+n;bar.appendChild(i);desc.push(G[g].nome+' '+n);}});
    if(maior-s>0){var v=el('i');v.style.flex=String(maior-s);v.style.background='transparent';bar.appendChild(v);}
    bar.setAttribute('aria-label',k+': '+desc.join(', '));b.appendChild(bar);b.appendChild(el('span',null,s));});
  if(!Object.keys(cats).length)b.appendChild(el('span','vazio','Nenhum cartão no filtro.'));
  var sec=document.getElementById('secoes');sec.textContent='';
  var blocos=ORD.map(function(g){return [G[g].nome,vis.filter(function(c){return grupo(c.estado)===g})];});
  blocos.push(['Agrupados em outro cartão (fora da soma)',vis.filter(function(c){return c.estado==='Superada/agrupada'})]);
  blocos.forEach(function(bl){sec.appendChild(el('h2',null,bl[0]+' ('+bl[1].length+')'));var l=el('div','lista');
    bl[1].sort(function(a,b){return D.prioridades.indexOf(a.prioridade)-D.prioridades.indexOf(b.prioridade)||Number(a.id.slice(4))-Number(b.id.slice(4));}).forEach(function(c){l.appendChild(cartao(c));});
    if(!bl[1].length)l.appendChild(el('p','vazio','Nenhum cartão.'));sec.appendChild(l);});
  if(location.hash){var alvo=document.getElementById(location.hash.slice(1));if(alvo&&alvo.tagName==='DETAILS')alvo.open=true;}
}
window.addEventListener('hashchange',function(){var a=document.getElementById(location.hash.slice(1));if(a&&a.tagName==='DETAILS'){a.open=true;a.scrollIntoView();}});
desenhar();
})();
</script>
</body>
</html>
`;
}

/** Os arquivos gerados do quadro, com o caminho relativo a PASTA_RESSALVAS. */
export function arquivosDoQuadro(q: Quadro): Map<string, string> {
  return new Map([
    ['quadro.md', quadroMarkdown(q)],
    ['quadro.json', quadroJSON(q)],
    ['painel.html', painelRessalvasHTML(q)],
  ]);
}
