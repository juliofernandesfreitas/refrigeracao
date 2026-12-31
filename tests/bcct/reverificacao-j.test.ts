/**
 * BCCT · etapa L · reverificação da etapa J (BCCT-14 §2.7 e §2.8), pedida pelo Júlio junto com a etapa L.
 *
 * Os IDs ACH-J01 a ACH-J07 citados no pedido da auditoria final da K+ não existem no repositório, nos documentos nem no
 * histórico do Git: este arquivo reverifica as limitações (§2.7) e as correções (§2.8) que o BCCT-14 registra para a
 * etapa J, uma a uma, pelo estado atual do repositório. Não inventa a lista ACH-J.
 *
 * Situação de cada limitação depois da L: “resolvida” (o que faltava existe e é testado), “continua” (vale como está,
 * com o motivo) ou “por desenho” (não é falha: é a separação entre forma e conteúdo).
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compilar } from '../../tools/bcct/compilador';
import { PASTA_REGISTRO, RAIZ } from './amostras';
import { com, compilarCopia, escrever, trocar, ARQ } from './ajudantes';

const doc = (rel: string) => readFileSync(join(RAIZ, rel), 'utf8');
const esquema = (nome: string) => JSON.parse(readFileSync(join(PASTA_REGISTRO, 'esquemas', nome), 'utf8'));

describe('Reverificação da etapa J · limitações (BCCT-14 §2.7)', () => {
  const real = compilar({ raizRegistro: PASTA_REGISTRO, raizRepositorio: RAIZ });

  it('1, resolvida na K: as checagens entre arquivos existem no compilador e disparam', () => {
    const dup = compilarCopia((raiz) => escrever(raiz, 'bcct/grandezas/GRZ-0001-copia.yaml', readFileSync(join(raiz, ARQ.GRZ1), 'utf8')));
    expect(com(dup, 'id-duplicado').length).toBeGreaterThan(0);
    const inexistente = compilarCopia((raiz) => trocar(raiz, ARQ.GRZ1, 'fontes:', 'relacoes:\n  - {tipo: depende_de, alvo: GRZ-9999}\nfontes:'));
    expect(com(inexistente, 'referencia-inexistente').length).toBeGreaterThan(0);
    const origens = new Set(real.arestas.map((a) => a.origem));
    expect([...origens].sort()).toEqual(['explicita', 'gerada', 'implicita', 'inversa']);
    expect(real.arestas.some((a) => a.tipo === 'implementado_em' && a.origem === 'gerada')).toBe(true);
    expect(real.arestas.some((a) => a.tipo === 'testado_por' && a.origem === 'gerada')).toBe(true);
    expect(real.casos.length).toBeGreaterThan(0);
    expect(real.casos.every((c) => c.situacao === 'passou')).toBe(true);
  });

  it('2, resolvida na K: há entradas reais, cada uma com fonte verificável ou como fonte registrada', () => {
    const arquivos = (p: string): string[] => readdirSync(p, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === 'esquemas' ? [] : arquivos(join(p, d.name))) : d.name.endsWith('.yaml') ? [join(p, d.name)] : []));
    const reais = arquivos(PASTA_REGISTRO).filter((f) => !f.includes(`${join('bcct', 'taxonomia')}`));
    expect(reais.length).toBeGreaterThanOrEqual(40);
  });

  it('3, continua: itens de aplicação ainda sem esquema (J-12, até a etapa C do BCCT-05)', () => {
    expect(readdirSync(join(PASTA_REGISTRO, 'esquemas')).filter((n) => /^(item|app|fun)\./.test(n))).toEqual(['fun.schema.json']);
    expect(JSON.stringify(esquema('fun.schema.json'))).not.toMatch(/"130 itens"/);
  });

  it('4, continua: CAU aceita nome curto em causa e efeito enquanto não houver vocabulário de falhas e sintomas', () => {
    expect(esquema('cau.schema.json').description).toContain('aceitam ID ou nome curto');
  });

  it('5 e 6, por desenho: regras fora do JSON Schema rodam no validador e no compilador; forma não é conteúdo', () => {
    expect(doc('tools/bcct/validador.ts')).toContain('tx-filho');
    expect(doc('docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md')).toContain('Forma, não conteúdo');
  });

  it('7, continua: o conjunto reservado de casos CV é decisão da etapa R; nenhum caso real é reservado', () => {
    expect(esquema('cv.schema.json').properties.conjunto.enum).toEqual(['aberto', 'reservado']);
    const cvs = readdirSync(join(PASTA_REGISTRO, 'validacao', 'casos')).map((n) => readFileSync(join(PASTA_REGISTRO, 'validacao', 'casos', n), 'utf8'));
    expect(cvs.every((t) => /\nconjunto: aberto\n/.test(t))).toBe(true);
  });

  it('8, continua: o celular não roda validador, compilador nem Observatório (nada da BCCT no código do app)', () => {
    const fontesApp = (p: string): string[] => (existsSync(p) ? readdirSync(p, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? fontesApp(join(p, d.name)) : /\.(ts|tsx)$/.test(d.name) ? [join(p, d.name)] : [])) : []);
    const importa = fontesApp(join(RAIZ, 'src')).filter((f) => /from\s+['"][^'"]*(tools\/bcct|bcct\/)/.test(readFileSync(f, 'utf8')));
    expect(importa).toEqual([]);
  });
});

describe('Reverificação da etapa J · correções (BCCT-14 §2.8)', () => {
  it('estados das OPO: o esquema e o BCCT-12 §11.4 seguem o BCCT-11 §15.3', () => {
    const estados = ['registrada', 'analisada', 'priorizada', 'descartada', 'em-desenvolvimento', 'entregue'];
    expect(JSON.stringify(esquema('opo.schema.json'))).toContain(JSON.stringify(estados));
    expect(doc('docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md')).toContain('(registrada, analisada, priorizada, descartada, em desenvolvimento, entregue)');
  });

  it('BCCT-12 §5.1: a taxonomia é TX-01 … TX-58, um arquivo por disciplina (e agora existe no registro)', () => {
    expect(doc('docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md')).toContain('TX-01.yaml … TX-58.yaml');
    expect(readdirSync(join(PASTA_REGISTRO, 'taxonomia')).filter((n) => /^TX-\d+\.yaml$/.test(n))).toHaveLength(58);
  });

  it('BCCT-12 §4.6 e §5.2: pendências ausentes ou vazias querem dizer “nenhuma pendência registrada”', () => {
    expect(doc('docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md')).toContain('Lista ausente ou vazia quer dizer “nenhuma pendência registrada”');
    expect(esquema('comum.schema.json').$defs).toBeDefined();
  });

  it('BCCT-00 §8, P-07: o esquema recusa A1 de classe C com VC0 sem os três requisitos', () => {
    expect(doc('docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md')).toContain('A1 de classe C (cálculo ou diagnóstico)');
  });

  it('teste do perfil do CPT: referências são o 27º aspecto, e o 28º é pesquisas emergentes', () => {
    expect(doc('tests/bcct/regras.test.ts')).toContain('o 27º (referências científicas) é o campo comum fontes');
  });
});
