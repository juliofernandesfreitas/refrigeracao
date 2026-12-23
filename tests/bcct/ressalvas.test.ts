/**
 * Quadro de Ressalvas Científicas e Técnicas (BCCT-15): os cartões reais, as regras entre cartões, com testes
 * adversariais em cópias temporárias, e os arquivos gerados (quadro.md, quadro.json, painel.html).
 *
 * Com BCCT_GERAR=1 (npm run bcct:gerar), os arquivos gerados são reescritos; sem ele, o teste confere que são iguais.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import {
  ARQUIVO_ESQUEMA,
  GRUPOS,
  PASTA_CARTOES,
  PASTA_RESSALVAS,
  arquivosDoQuadro,
  grupoDe,
  lerCartoes,
  montarQuadro,
  quadroDoRepositorio,
  validarCartoes,
  type Cartao,
} from '../../tools/bcct/ressalvas';
import { RAIZ } from './amostras';

const temGit = existsSync(join(RAIZ, '.git'));
const commitExiste = (h: string) => spawnSync('git', ['cat-file', '-e', `${h}^{commit}`], { cwd: RAIZ }).status === 0;
const q = quadroDoRepositorio(RAIZ, temGit ? { commitExiste } : {});
const arquivos = arquivosDoQuadro(q);

if (process.env.BCCT_GERAR) {
  for (const [rel, conteudo] of arquivos) writeFileSync(join(RAIZ, PASTA_RESSALVAS, rel), conteudo);
}

const erros = <T extends { nivel: string }>(d: T[]) => d.filter((x) => x.nivel === 'erro');
const card = (id: string) => q.cartoes.find((c) => c.id === id)!;
const comIds = (...ids: string[]) => q.cartoes.filter((c) => ids.every((i) => c.ids_relacionados.includes(i)));

describe('Quadro de Ressalvas · cartões reais', () => {
  it('todos os cartões passam no esquema e nas regras entre cartões (commits conferidos no git)', () => {
    expect(erros(q.diagnosticos)).toEqual([]);
    expect(q.totais.cartoes).toBeGreaterThan(0);
  });

  it('os IDs são RSV com quatro dígitos ou mais, sem repetição, e o prefixo está registrado no BCCT-04', () => {
    const ids = q.cartoes.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^RSV-\d{4,}$/);
    expect(readFileSync(join(RAIZ, 'docs/bcct/BCCT-04-INDICE-MESTRE-CIENTIFICO.md'), 'utf8')).toMatch(/`RSV-nnnn`, ressalva do Quadro de Ressalvas/);
  });

  it('cada ID original do documento de ressalvas está preservado em algum cartão', () => {
    const originais = [
      ...Array.from({ length: 7 }, (_, i) => `ACH-J0${i + 1}`),
      ...Array.from({ length: 10 }, (_, i) => `K-AUD-${String(i + 1).padStart(2, '0')}`),
      'KP-01', 'KP-02', 'KP-03',
      ...Array.from({ length: 10 }, (_, i) => `AF-${String(i + 1).padStart(2, '0')}`),
      'OBS-L01', 'OBS-L02', 'AL-03', 'ACH-27', 'ACH-17', 'PQ-05', 'PQ-01', 'PB-001', 'OPO-0001', 'CV-0004', 'PRP-0001',
      'CAU-0003', 'CAU-0004', 'CAU-0005', 'RIN-0001', 'CST-0001', 'EQ-0002', 'TER-002', 'TER-003', 'J-10', 'J-12', 'M02', 'M10',
    ];
    const todos = new Set(q.cartoes.flatMap((c) => c.ids_relacionados));
    for (const id of originais) expect(todos.has(id), id).toBe(true);
  });

  it('um problema, um cartão principal: cada achado de auditoria (ACH-J, K-AUD, KP, AF, OBS-L) é o título de um só cartão', () => {
    const principais = q.cartoes.map((c) => /^((?:ACH-J|K-AUD-|KP-|AF-|OBS-L)\d+)/.exec(c.titulo)?.[1]).filter(Boolean);
    expect(new Set(principais).size).toBe(principais.length);
    expect(principais).toHaveLength(7 + 10 + 3 + 10 + 2);
  });

  it('ACH-J01 a ACH-J07 ficam “A confirmar”, vindos da conversa, sem solução atribuída', () => {
    for (let i = 1; i <= 7; i++) {
      const [c] = comIds(`ACH-J0${i}`);
      expect(c.estado).toBe('A confirmar');
      expect(c.origem.procedencia).toBe('conversa recuperada');
      expect(c.correcao).toBeUndefined();
    }
  });

  it('nenhuma correção histórica aparece como reverificada: sem reverificação registrada, fica “aguardando reverificação”', () => {
    for (const c of q.cartoes.filter((x) => x.correcao)) {
      expect(c.estado).not.toBe('Corrigida e reverificada');
      expect(c.verificacao.reverificacao).toMatch(/^nenhuma/);
    }
    for (const id of ['K-AUD-01', 'KP-01', 'AF-06', 'ACH-27']) expect(comIds(id).some((c) => c.estado === 'Corrigida — aguardando reverificação'), id).toBe(true);
  });

  it('os eixos ficam separados: nenhum cartão tem validação empírica, revisão humana ou autorização registradas', () => {
    for (const c of q.cartoes) {
      expect(c.verificacao.validacao_empirica, c.id).toBe('nenhuma');
      expect(c.verificacao.revisao_humana, c.id).toMatch(/^nenhuma/);
    }
  });

  it('situações conferidas no repositório: AF-08, AF-10, OBS-L01, OBS-L02 e ACH-17 abertos; título e duplicação de exceção abertos', () => {
    for (const id of ['AF-08', 'AF-10', 'OBS-L01', 'OBS-L02']) expect(q.cartoes.find((c) => c.titulo.startsWith(id))!.estado, id).toBe('Aberta');
    expect(q.cartoes.find((c) => c.titulo.startsWith('ACH-17'))!.estado).toBe('Aberta');
    expect(readFileSync(join(RAIZ, 'src/ui/ResultadoDiagnostico.tsx'), 'utf8')).toContain('Diagnóstico provável');
    expect(q.cartoes.find((c) => c.titulo.startsWith('Título “Diagnóstico provável”'))!.estado).toBe('Aberta');
    // A contagem do I-21 que o OBS-L01 descreve continua nos relatórios gerados.
    const dif = readFileSync(join(RAIZ, 'docs/bcct/observatorio/diferencas.md'), 'utf8');
    expect(dif).toContain('Entradas criadas (27)');
    expect(dif).toContain('Entradas criadas (1): +58 tx.');
  });

  it('as limitações residuais apontam para o cartão que acompanha o resto do problema', () => {
    const obs = q.cartoes.find((c) => c.titulo.startsWith('OBS-L02'))!.id;
    for (const id of ['K-AUD-09', 'KP-03', 'AF-06']) {
      const c = q.cartoes.find((x) => x.titulo.startsWith(id))!;
      expect(c.limitacoes_residuais.some((r) => r.cartao === obs), id).toBe(true);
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
    const agrupado: Cartao = { ...cartoes[0], id: 'RSV-9999', estado: 'Superada/agrupada', agrupada_em: cartoes[1].id };
    const q2 = montarQuadro([...cartoes, agrupado], []);
    expect(q2.totais.ativos).toBe(q.totais.ativos);
    expect(q2.totais.agrupados).toBe(1);
    expect(Object.values(q2.totais.porGrupo).reduce((a, b) => a + b, 0)).toBe(q.totais.ativos);
  });
});

describe('Quadro de Ressalvas · regras (cópias temporárias)', () => {
  /** Copia o esquema e os cartões reais para uma raiz temporária, aplica a mudança e valida. */
  const comMudanca = (mudar: (cartoes: Record<string, unknown>[]) => void) => {
    const tmp = mkdtempSync(join(tmpdir(), 'bcct-rsv-'));
    try {
      for (const p of ['docs', 'bcct', 'tools/bcct', 'tests', 'src']) cpSync(join(RAIZ, p), join(tmp, p), { recursive: true, filter: (s) => !s.includes('node_modules') });
      const pasta = join(tmp, PASTA_CARTOES);
      const nomes = readdirSync(pasta).sort();
      const dados = nomes.map((n) => parse(readFileSync(join(pasta, n), 'utf8')) as Record<string, unknown>);
      mudar(dados);
      rmSync(pasta, { recursive: true });
      mkdirSync(pasta);
      dados.forEach((d, i) => writeFileSync(join(pasta, `${d.id}-teste-${i}.yaml`), stringify(d)));
      const { cartoes } = lerCartoes(tmp);
      return validarCartoes(tmp, cartoes);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  };
  const regras = (d: { nivel: string; regra: string }[]) => erros(d).map((x) => x.regra);
  const corrigido = (cs: Record<string, unknown>[]) => cs.find((c) => c.correcao)! as Record<string, any>;

  it('controle: as cópias sem mudança não têm erro', () => {
    expect(regras(comMudanca(() => {}))).toEqual([]);
  });

  it('“Corrigida e reverificada” sem reverificação registrada é erro', () => {
    const r = regras(comMudanca((cs) => {
      const c = corrigido(cs);
      c.estado = 'Corrigida e reverificada';
      c.historico.push({ data: '2026-12-23', evento: 'x', estado: 'Corrigida e reverificada' });
    }));
    expect(r).toContain('reverificacao-ausente');
  });

  it('reverificação feita por IA é erro, mesmo com data', () => {
    const r = regras(comMudanca((cs) => {
      const c = corrigido(cs);
      c.estado = 'Corrigida e reverificada';
      c.verificacao.reverificacao = 'Reexecutado pelo ChatGPT em 2026-12-23';
      c.historico.push({ data: '2026-12-23', evento: 'x', estado: 'Corrigida e reverificada' });
    }));
    expect(r).toContain('reverificacao-por-ia');
  });

  it('reverificação humana com data é aceita (controle positivo)', () => {
    const r = regras(comMudanca((cs) => {
      const c = corrigido(cs);
      c.estado = 'Corrigida e reverificada';
      c.verificacao.reverificacao = 'Revisor humano identificado reexecutou os cenários em 2026-12-23';
      c.historico.push({ data: '2026-12-23', evento: 'x', estado: 'Corrigida e reverificada' });
    }));
    expect(r).toEqual([]);
  });

  it('IA como revisor humano é erro', () => {
    expect(regras(comMudanca((cs) => { (cs[0] as any).verificacao.revisao_humana = 'R2 pelo Claude'; }))).toContain('revisao-por-ia');
  });

  it('ID repetido, referência inexistente, evidência inexistente e histórico incoerente são erros', () => {
    expect(regras(comMudanca((cs) => { cs[1].id = cs[0].id; }))).toContain('id-repetido');
    expect(regras(comMudanca((cs) => { (cs[0] as any).dependencias = ['RSV-9999']; }))).toContain('referencia-inexistente');
    expect(regras(comMudanca((cs) => { (cs[0] as any).evidencias.push({ tipo: 'documento', local: 'docs/nao-existe.md' }); }))).toContain('evidencia-inexistente');
    expect(regras(comMudanca((cs) => { cs[0].estado = 'Aberta'; (cs[0] as any).historico.at(-1).estado = 'Planejada'; }))).toContain('historico-estado');
  });

  it('correção sem commit é recusada pelo esquema; teste de correção inexistente é erro', () => {
    expect(regras(comMudanca((cs) => { corrigido(cs).correcao.commits = []; }))).toContain('esquema');
    expect(regras(comMudanca((cs) => { corrigido(cs).correcao.testes = ['tests/nao-existe.test.ts']; }))).toContain('teste-inexistente');
  });

  it('prioridade crítica exige o bloqueio; agrupada exige o cartão principal', () => {
    expect(regras(comMudanca((cs) => { cs[0].prioridade = 'crítica'; }))).toContain('esquema');
    expect(regras(comMudanca((cs) => { cs[0].estado = 'Superada/agrupada'; (cs[0] as any).historico.at(-1).estado = 'Superada/agrupada'; }))).toContain('esquema');
  });

  it('ID relacionado que não existe no repositório: erro se o cartão diz “repositório”; informação se veio da conversa', () => {
    const d1 = comMudanca((cs) => { const c = cs.find((x: any) => x.origem.procedencia === 'repositório') as any; c.ids_relacionados.push('ACH-999'); });
    expect(regras(d1)).toContain('id-relacionado-inexistente');
    const d2 = comMudanca((cs) => { const c = cs.find((x: any) => x.origem.procedencia === 'conversa recuperada') as any; c.ids_relacionados.push('ACH-999'); });
    expect(regras(d2)).toEqual([]);
    expect(d2.some((x) => x.nivel === 'informacao' && x.mensagem.includes('ACH-999'))).toBe(true);
  });

  it('estado fora da lista é recusado', () => {
    expect(regras(comMudanca((cs) => { cs[0].estado = 'Resolvida'; }))).toContain('esquema');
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
    const md = arquivos.get('quadro.md')!;
    expect(md.slice(0, md.indexOf('## Cartões'))).not.toMatch(/%/);
    for (const [, t] of arquivos) expect(t).not.toMatch(/\d\s*%\s*(de\s+)?(complet|conclu|cobert|validad|pront)/i);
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
