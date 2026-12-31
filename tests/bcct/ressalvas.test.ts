/**
 * Quadro de Ressalvas Científicas e Técnicas (BCCT-15): as regras permanentes de integridade dos cartões reais, a
 * preservação da evidência histórica, testes adversariais em cópias temporárias e os arquivos gerados.
 *
 * Aqui não há asserção sobre o estado de um problema no dia em que se escreveu o teste: estados mudam, cartões entram,
 * correções são autorizadas e nada disso pode quebrar o npm test. O que o quadro dizia quando foi entregue à
 * auditoria externa fica em fixtures/ressalvas-entregues-a-auditoria.json, um retrato que não se edita; a regra
 * permanente é que os cartões continuem contando essa história (histórico só cresce, IDs originais ficam).
 *
 * Com BCCT_GERAR=1 (npm run bcct:gerar), os arquivos gerados são reescritos; sem ele, o teste confere que são iguais.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import {
  ARQUIVO_ESQUEMA,
  GRUPOS,
  PASTA_CARTOES,
  PASTA_RESSALVAS,
  arquivosDoQuadro,
  commitsDoHistorico,
  grupoDe,
  lerCartoes,
  montarQuadro,
  quadroDoRepositorio,
  validarCartoes,
  type Cartao,
} from '../../tools/bcct/ressalvas';
import { RAIZ } from './amostras';

const commitExiste = commitsDoHistorico(RAIZ);
const q = quadroDoRepositorio(RAIZ, commitExiste ? { commitExiste } : {});
const arquivos = arquivosDoQuadro(q);

if (process.env.BCCT_GERAR) {
  for (const [rel, conteudo] of arquivos) writeFileSync(join(RAIZ, PASTA_RESSALVAS, rel), conteudo);
}

const erros = <T extends { nivel: string }>(d: T[]) => d.filter((x) => x.nivel === 'erro');
const ORIGINAIS_DE_AUDITORIA = [
  ...Array.from({ length: 7 }, (_, i) => `ACH-J0${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `K-AUD-${String(i + 1).padStart(2, '0')}`),
  'KP-01', 'KP-02', 'KP-03',
  ...Array.from({ length: 10 }, (_, i) => `AF-${String(i + 1).padStart(2, '0')}`),
  'OBS-L01', 'OBS-L02',
];
/** O achado de auditoria que dá título ao cartão, se o título começar por um. */
const achadoDoTitulo = (titulo: string) => /^((?:ACH-J|K-AUD-|KP-|AF-|OBS-L)\d+)/.exec(titulo)?.[1];

describe('Quadro de Ressalvas · regras permanentes dos cartões reais', () => {
  it('todos os cartões passam no esquema e nas regras entre cartões', () => {
    expect(erros(q.diagnosticos)).toEqual([]);
    expect(q.totais.cartoes).toBeGreaterThan(0);
  });

  it('nenhum commit de correção é desmentido pelo git (o que o histórico não permite conferir é avisado)', () => {
    const semResposta: string[] = [];
    for (const c of q.cartoes.filter((x) => x.correcao)) {
      for (const h of c.correcao!.commits) {
        const existe = commitExiste?.(h);
        if (existe === undefined) semResposta.push(`${c.id} ${h}`);
        else expect(existe, `${c.id} ${h}`).toBe(true);
      }
    }
    if (semResposta.length) console.warn(`Commits não conferidos (sem git ou clone raso): ${semResposta.join(', ')}`);
  });

  it('os IDs são RSV com quatro dígitos ou mais, sem repetição, e o prefixo está registrado no BCCT-04', () => {
    const ids = q.cartoes.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^RSV-\d{4,}$/);
    expect(readFileSync(join(RAIZ, 'docs/bcct/BCCT-04-INDICE-MESTRE-CIENTIFICO.md'), 'utf8')).toMatch(/`RSV-nnnn`, ressalva do Quadro de Ressalvas/);
  });

  it('cada ID original do documento de ressalvas está preservado em algum cartão', () => {
    const originais = [
      ...ORIGINAIS_DE_AUDITORIA,
      'AL-03', 'ACH-27', 'ACH-17', 'PQ-05', 'PQ-01', 'PB-001', 'OPO-0001', 'CV-0004', 'PRP-0001',
      'CAU-0003', 'CAU-0004', 'CAU-0005', 'RIN-0001', 'CST-0001', 'EQ-0002', 'TER-002', 'TER-003', 'J-10', 'J-12', 'M02', 'M10',
    ];
    const todos = new Set(q.cartoes.flatMap((c) => c.ids_relacionados));
    for (const id of originais) expect(todos.has(id), id).toBe(true);
  });

  it('um problema, um cartão principal: cada achado de auditoria é o título de um só cartão', () => {
    const principais = q.cartoes.map((c) => achadoDoTitulo(c.titulo)).filter(Boolean);
    expect(new Set(principais).size).toBe(principais.length);
    for (const id of ORIGINAIS_DE_AUDITORIA) expect(principais, id).toContain(id);
  });
});

interface Entregue {
  id: string;
  ids_relacionados: string[];
  historico: { data: string; evento: string; estado: string }[];
}
const ARQ_ENTREGUE = 'tests/bcct/fixtures/ressalvas-entregues-a-auditoria.json';
const entregues = (JSON.parse(readFileSync(join(RAIZ, ARQ_ENTREGUE), 'utf8')) as { cartoes: Entregue[] }).cartoes;

/** O que se perdeu da história entregue: cartão apagado, ID original retirado, evento apagado ou reescrito. */
function perdasDeHistoria(antes: Entregue[], agora: Entregue[]): string[] {
  const porId = new Map(agora.map((c) => [c.id, c]));
  return antes.flatMap((a) => {
    const c = porId.get(a.id);
    if (!c) return [`${a.id}: cartão apagado`];
    const ids = a.ids_relacionados.filter((i) => !c.ids_relacionados.includes(i)).map((i) => `${a.id}: ID original ${i} retirado`);
    const eventos = a.historico.flatMap((h, i) => {
      const x = c.historico[i];
      return x && x.data === h.data && x.evento === h.evento && x.estado === h.estado ? [] : [`${a.id}: evento ${i + 1} do histórico apagado ou reescrito`];
    });
    return [...ids, ...eventos];
  });
}

describe('Quadro de Ressalvas · evidência histórica', () => {
  it('o retrato entregue à auditoria externa não foi editado', () => {
    const conteudo = readFileSync(join(RAIZ, ARQ_ENTREGUE), 'utf8').replace(/\r\n/g, '\n');
    expect(createHash('sha256').update(conteudo).digest('hex')).toBe('81b2fdf5651bdbf120952e1cbe8cec90b4952d6d16a58440f59752690814d11e');
    expect(entregues).toHaveLength(73);
  });

  it('nada da história entregue se perdeu: nenhum cartão apagado, nenhum ID retirado, nenhum evento reescrito', () => {
    expect(perdasDeHistoria(entregues, q.cartoes)).toEqual([]);
  });

  it('a conferência acusa cartão apagado, ID retirado e histórico reescrito, e aceita o que só acrescenta', () => {
    const copia = () => structuredClone(entregues);
    const acusa = (mudar: (cs: Entregue[]) => void) => { const cs = copia(); mudar(cs); return perdasDeHistoria(entregues, cs); };
    expect(acusa((cs) => { cs.pop(); })).toHaveLength(1);
    expect(acusa((cs) => { cs.find((c) => c.ids_relacionados.length)!.ids_relacionados.pop(); })).toHaveLength(1);
    expect(acusa((cs) => { cs[0].historico[0].estado = 'Corrigida e reverificada'; })).toHaveLength(1);
    expect(acusa((cs) => { cs[0].historico.shift(); })).not.toEqual([]);
    expect(acusa((cs) => {
      cs[0].historico.push({ data: '2027-01-02', evento: 'mudou de estado', estado: 'Planejada' });
      cs[0].ids_relacionados.push('AF-99');
      cs.push({ id: 'RSV-9000', ids_relacionados: [], historico: [] });
    })).toEqual([]);
  });
});

describe('Quadro de Ressalvas · conferência de commits', () => {
  it('clone raso confirma o que tem e não desmente o que não baixou; clone completo acusa commit inexistente; sem git, nada se confere', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'bcct-git-'));
    try {
      const git = (cwd: string, ...args: string[]) => {
        const r = spawnSync('git', ['-c', 'user.name=teste', '-c', 'user.email=teste@exemplo.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
        expect(r.status, `git ${args.join(' ')}: ${r.stderr}`).toBe(0);
        return r.stdout.trim();
      };
      const cheio = join(tmp, 'cheio');
      mkdirSync(cheio);
      git(cheio, 'init', '-q');
      git(cheio, 'commit', '-q', '--allow-empty', '-m', 'um');
      const primeiro = git(cheio, 'rev-parse', 'HEAD');
      git(cheio, 'commit', '-q', '--allow-empty', '-m', 'dois');
      const ultimo = git(cheio, 'rev-parse', 'HEAD');
      git(tmp, 'clone', '-q', '--depth', '1', `file://${cheio}`, 'raso');
      const raso = commitsDoHistorico(join(tmp, 'raso'))!;
      expect(raso(ultimo)).toBe(true);
      expect(raso(primeiro)).toBeUndefined();
      expect(commitsDoHistorico(cheio)!(primeiro)).toBe(true);
      expect(commitsDoHistorico(cheio)!('0000000')).toBe(false);
      expect(commitsDoHistorico(tmp)).toBeUndefined();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('Quadro de Ressalvas · contagem', () => {
  it('os quatro grupos somam os cartões ativos, e cada cartão ativo cai em um só grupo', () => {
    const soma = Object.values(q.totais.porGrupo).reduce((a, b) => a + b, 0);
    expect(soma).toBe(q.totais.ativos);
    for (const c of q.cartoes.filter((x) => x.estado !== 'Superada/agrupada')) expect(grupoDe(c.estado), c.id).not.toBeNull();
    for (const t of [q.porPrioridade, q.porCategoria, q.porPrograma, q.porEtapa, q.porProcedencia]) expect(t.reduce((a, x) => a + x.total, 0)).toBe(q.totais.ativos);
  });

  it('um cartão agrupado não conta duas vezes', () => {
    const { cartoes } = lerCartoes(RAIZ);
    const principal = cartoes.find((c) => c.estado !== 'Superada/agrupada')!;
    const agrupado: Cartao = { ...principal, id: 'RSV-9999', estado: 'Superada/agrupada', agrupada_em: principal.id };
    const q2 = montarQuadro([...cartoes, agrupado], []);
    expect(q2.totais.ativos).toBe(q.totais.ativos);
    expect(q2.totais.agrupados).toBe(q.totais.agrupados + 1);
    expect(Object.values(q2.totais.porGrupo).reduce((a, b) => a + b, 0)).toBe(q.totais.ativos);
  });
});

describe('Quadro de Ressalvas · regras (cópias temporárias)', () => {
  type Sintetico = Record<string, any>;
  const DIA = '2026-12-23';
  /** Um cartão válido e conhecido: os testes mexem nele, nunca no estado de um cartão real. */
  const sintetico = (extra: Sintetico = {}): Sintetico => ({
    id: 'RSV-9001', titulo: 'Cartão sintético de teste', ids_relacionados: [],
    origem: { fonte: 'teste', data: DIA, etapa: 'L', procedencia: 'repositório' },
    categoria: 'software/compilador', prioridade: 'baixa', prioridade_origem: 'proposta na abertura do cartão', estado: 'Aberta', programa: 'App',
    descricao: 'sintético', impacto: 'nenhum', condicoes: 'só na cópia', evidencias: [{ tipo: 'conversa', local: 'sintético' }],
    criterio_de_encerramento: 'sintético', proxima_acao: 'sintético', etapa_prevista: 'sintético', responsavel: 'sintético', dependencias: [],
    verificacao: { computacional: 'nenhuma específica', validacao_empirica: 'nenhuma', revisao_humana: 'nenhuma (R0)', autorizacao_uso: 'não se aplica', reverificacao: 'nenhuma registrada' },
    limitacoes_residuais: [], historico: [{ data: DIA, evento: 'aberto', estado: 'Aberta' }], atualizado: DIA,
    ...extra,
  });
  const mudarEstado = (c: Sintetico, estado: string) => { c.estado = estado; c.historico.push({ data: DIA, evento: 'mudança', estado }); };
  const corrigir = (c: Sintetico) => {
    c.correcao = { commits: ['abcdef1'], testes: ['tests/bcct/ressalvas.test.ts'], resultado: 'sintético' };
    mudarEstado(c, 'Corrigida — aguardando reverificação');
  };
  const reverificar = (c: Sintetico, quem: string) => { corrigir(c); mudarEstado(c, 'Corrigida e reverificada'); c.verificacao.reverificacao = quem; };

  /** Uma cópia do repositório para todos os cenários: copiar a cada um passava do limite de tempo na CI. */
  let tmp = '';
  let reais: string[] = [];
  beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), 'bcct-rsv-'));
    for (const p of ['docs', 'bcct', 'tools/bcct', 'tests', 'src']) cpSync(join(RAIZ, p), join(tmp, p), { recursive: true, filter: (s) => !s.includes('node_modules') });
    reais = readdirSync(join(tmp, PASTA_CARTOES)).sort().map((n) => readFileSync(join(tmp, PASTA_CARTOES, n), 'utf8'));
  });
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  /** Refaz a pasta de cartões da cópia com os cartões reais e o sintético, aplica a mudança e valida. */
  const comMudanca = (mudar: (c: Sintetico, todos: Sintetico[]) => void) => {
    const pasta = join(tmp, PASTA_CARTOES);
    const dados = reais.map((t) => parse(t) as Sintetico);
    const c = sintetico();
    dados.push(c);
    mudar(c, dados);
    rmSync(pasta, { recursive: true });
    mkdirSync(pasta);
    dados.forEach((d, i) => writeFileSync(join(pasta, `${d.id}-teste-${i}.yaml`), stringify(d)));
    return validarCartoes(tmp, lerCartoes(tmp).cartoes);
  };
  const regras = (d: { nivel: string; regra: string }[]) => erros(d).map((x) => x.regra);
  const regrasDe = (mudar: (c: Sintetico, todos: Sintetico[]) => void) => regras(comMudanca(mudar));

  it('controle: a cópia com o cartão sintético sem mudança não tem erro', () => {
    expect(regrasDe(() => {})).toEqual([]);
  });

  it('mudanças legítimas não são erro: novo estado, correção autorizada, cartão agrupado e achado novo', () => {
    expect(regrasDe((c) => mudarEstado(c, 'Planejada'))).toEqual([]);
    expect(regrasDe((c) => corrigir(c))).toEqual([]);
    expect(regrasDe((c, todos) => { mudarEstado(c, 'Superada/agrupada'); c.agrupada_em = todos.find((x) => x !== c && x.estado !== 'Superada/agrupada')!.id; })).toEqual([]);
    expect(regrasDe((c) => { c.titulo = 'AF-99 · achado sintético: 40% das leituras'; })).toEqual([]);
  });

  it('reverificação humana, revisão humana, validação empírica e autorização registradas com pessoa e data são aceitas', () => {
    expect(regrasDe((c) => reverificar(c, 'Revisor humano identificado reexecutou os cenários em 2026-12-23'))).toEqual([]);
    expect(regrasDe((c) => {
      c.verificacao.revisao_humana = 'R2 · revisor humano identificado · 2026-12-23';
      c.verificacao.validacao_empirica = 'medição em bancada por técnico identificado, 2026-12-23';
      c.verificacao.autorizacao_uso = 'autorizado pelo Júlio em 2026-12-23';
    })).toEqual([]);
  });

  it('“Corrigida e reverificada” sem reverificação registrada é erro', () => {
    expect(regrasDe((c) => reverificar(c, 'nenhuma registrada'))).toContain('reverificacao-ausente');
  });

  it('reverificação feita por IA é erro, mesmo com data e mesmo antes de mudar o estado', () => {
    expect(regrasDe((c) => reverificar(c, 'Reexecutado pelo ChatGPT em 2026-12-23'))).toContain('reverificacao-por-ia');
    expect(regrasDe((c) => { corrigir(c); c.verificacao.reverificacao = 'Conferido pelo Claude em 2026-12-23'; })).toContain('reverificacao-por-ia');
  });

  it('reverificação sem data é erro', () => {
    expect(regrasDe((c) => reverificar(c, 'Revisor humano identificado'))).toContain('reverificacao-sem-data');
  });

  it('IA como revisor humano ou como validação empírica é erro', () => {
    expect(regrasDe((c) => { c.verificacao.revisao_humana = 'R2 pelo Claude em 2026-12-23'; })).toContain('revisao-por-ia');
    expect(regrasDe((c) => { c.verificacao.validacao_empirica = 'conferida pelo Gemini em 2026-12-23'; })).toContain('validacao-por-ia');
  });

  it('revisão humana ou validação empírica sem data é erro', () => {
    expect(regrasDe((c) => { c.verificacao.revisao_humana = 'R2 feita'; })).toContain('revisao-sem-data');
    expect(regrasDe((c) => { c.verificacao.validacao_empirica = 'validada'; })).toContain('validacao-sem-data');
  });

  it('autorização de uso só vale com a decisão do Júlio e a data', () => {
    expect(regrasDe((c) => { c.verificacao.autorizacao_uso = 'autorizado'; })).toContain('autorizacao-sem-decisao');
    expect(regrasDe((c) => { c.verificacao.autorizacao_uso = 'autorizado pelo Claude em 2026-12-23'; })).toContain('autorizacao-sem-decisao');
    expect(regrasDe((c) => { c.verificacao.autorizacao_uso = 'autorizado pelo Júlio'; })).toContain('autorizacao-sem-decisao');
  });

  it('cartão “A confirmar” não pode declarar correção', () => {
    expect(regrasDe((c) => { corrigir(c); mudarEstado(c, 'A confirmar'); })).toContain('a-confirmar-com-correcao');
  });

  it('ID repetido, referência inexistente, evidência inexistente e histórico incoerente são erros', () => {
    expect(regrasDe((c, todos) => { todos.push({ ...c }); })).toContain('id-repetido');
    expect(regrasDe((c) => { c.dependencias = ['RSV-8999']; })).toContain('referencia-inexistente');
    expect(regrasDe((c) => { c.evidencias.push({ tipo: 'documento', local: 'docs/nao-existe.md' }); })).toContain('evidencia-inexistente');
    expect(regrasDe((c) => { c.historico[0].estado = 'Planejada'; })).toContain('historico-estado');
    expect(regrasDe((c) => { c.historico.push({ data: '2020-01-01', evento: 'x', estado: 'Aberta' }); })).toContain('historico-fora-de-ordem');
  });

  it('correção sem commit é recusada pelo esquema; teste de correção inexistente é erro', () => {
    expect(regrasDe((c) => { corrigir(c); c.correcao.commits = []; })).toContain('esquema');
    expect(regrasDe((c) => { corrigir(c); c.correcao.testes = ['tests/nao-existe.test.ts']; })).toContain('teste-inexistente');
    expect(regrasDe((c) => { corrigir(c); c.correcao.testes = []; })).toContain('correcao-sem-teste');
    expect(regrasDe((c) => mudarEstado(c, 'Corrigida — aguardando reverificação'))).toContain('esquema');
  });

  it('prioridade crítica exige o bloqueio; agrupada exige o cartão principal', () => {
    expect(regrasDe((c) => { c.prioridade = 'crítica'; })).toContain('esquema');
    expect(regrasDe((c) => mudarEstado(c, 'Superada/agrupada'))).toContain('esquema');
  });

  it('ID relacionado que não existe no repositório: erro se o cartão diz “repositório”; informação se veio da conversa', () => {
    expect(regrasDe((c) => { c.ids_relacionados.push('ACH-999'); })).toContain('id-relacionado-inexistente');
    const d = comMudanca((c) => { c.origem.procedencia = 'conversa recuperada'; c.ids_relacionados.push('ACH-999'); });
    expect(regras(d)).toEqual([]);
    expect(d.some((x) => x.nivel === 'informacao' && x.mensagem.includes('ACH-999'))).toBe(true);
  });

  it('estado fora da lista é recusado', () => {
    expect(regrasDe((c) => { c.estado = 'Resolvida'; })).toContain('esquema');
  });
});

describe('Quadro de Ressalvas · gerado, nunca editado à mão', () => {
  it('quadro.md, quadro.json e painel.html são iguais ao que o gerador produz hoje', () => {
    for (const [rel, conteudo] of arquivos) {
      const p = join(RAIZ, PASTA_RESSALVAS, rel);
      expect(existsSync(p), `${rel} não foi gerado (npm run bcct:gerar)`).toBe(true);
      expect(readFileSync(p, 'utf8'), `${rel} difere do gerado: regenere com npm run bcct:gerar`).toBe(conteudo);
    }
  });

  it('a pasta só tem os cartões, o esquema e os arquivos gerados', () => {
    const esperados = new Set(['cartoes', ARQUIVO_ESQUEMA.split('/').pop()!, ...arquivos.keys()]);
    for (const n of readdirSync(join(RAIZ, PASTA_RESSALVAS))) expect(esperados.has(n), n).toBe(true);
  });

  it('o resumo não publica porcentagem: só contagens de cartões', () => {
    // Só o que o gerador escreve: o texto de um cartão pode citar uma porcentagem (é o caso de problemas sobre isso).
    const md = arquivos.get('quadro.md')!;
    const resumo = md.slice(0, md.indexOf(`## ${GRUPOS.pendentes.nome}`));
    expect(resumo).toContain('## Resumo');
    expect(resumo).not.toMatch(/%/);
    const semCartoes = arquivosDoQuadro(montarQuadro([], []));
    for (const [, t] of semCartoes) expect(t).not.toMatch(/\d\s*%\s*(de\s+)?(complet|conclu|cobert|validad|pront)/i);
  });

  it('o resumo separa pendências, aguardando reverificação, limitações e histórico resolvido', () => {
    const md = arquivos.get('quadro.md')!;
    for (const g of Object.values(GRUPOS)) expect(md).toContain(`## ${g.nome}`);
    const html = arquivos.get('painel.html')!;
    for (const f of ['f-etapa', 'f-categoria', 'f-prioridade', 'f-estado', 'f-programa', 'f-busca']) expect(html).toContain(`id="${f}"`);
    // O painel não avalia texto: monta elementos com textContent e lê os dados de um bloco JSON.
    expect(html).not.toMatch(/\beval\s*\(|new Function|innerHTML/);
  });

  it('o esquema é JSON válido e está na pasta do quadro', () => {
    expect(() => JSON.parse(readFileSync(join(RAIZ, ARQUIVO_ESQUEMA), 'utf8'))).not.toThrow();
  });
});
