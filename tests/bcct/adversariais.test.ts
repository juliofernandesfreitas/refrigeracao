/**
 * BCCT · etapa K+ · testes adversariais do compilador (tools/bcct/compilador.ts).
 *
 * Cada bloco reproduz um achado da auditoria da etapa K (K-AUD-01 a K-AUD-10) tentando provocar uma aprovação
 * incorreta, e confere também o contrário: o que está bem estruturado continua aceito. Cada caso roda numa cópia
 * temporária do registro com uma única mudança (tests/bcct/ajudantes.ts); o registro real nunca é alterado.
 *
 * Nomes de revisor, autorizações e valores marcados como “sintéticos” só existem dentro dessas cópias: servem para
 * exercitar as regras e não são revisão, decisão nem dado de ninguém. Os títulos não citam IDs do registro, salvo
 * quando o teste executa a implementação daquela entrada (convenção da etapa K, BCCT-12 §5.4).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compilar, type ResultadoCompilacao } from '../../tools/bcct/compilador';
import { EXECUTORES, type Executor } from '../../tools/bcct/referencia/executores';
import { pressaoSaturacao, saturacao } from '../../tools/bcct/referencia/iapws-sr1-86';
import { pressaoIntegrada } from '../../tools/bcct/referencia/clapeyron';
import { ARQ, com, codigosDeErro, compilarCopia, errosDe, escrever, ler, trocar, trocarTolerancia } from './ajudantes';
import { PASTA_REGISTRO, RAIZ } from './amostras';

/** Registro de executores com um executor trocado (só nesta compilação). */
const comExecutor = (nome: string, mudar: Partial<Executor>): Record<string, Executor> => ({ ...EXECUTORES, [nome]: { ...EXECUTORES[nome], ...mudar } });
const caso = (r: ResultadoCompilacao, cv: string, rotulo: string) => r.casos.find((c) => c.cv === cv && c.rotulo === rotulo);
const nivelDe = (r: ResultadoCompilacao, codigo: string, id?: string) => com(r, codigo, id).map((d) => d.nivel);

/** Autorização sintética (classe I) com revisão R2 e um registro de revisão sintético da versão atual. */
function autorizarSintetico(raiz: string, rel: string) {
  const versao = Number(/^versao: (\d+)$/m.exec(ler(raiz, rel))![1]);
  trocar(raiz, rel, 'autorizacao: A0', 'autorizacao: A1\n  classe: I\n  decisao: {data: "2026-12-10", por: Júlio, motivo: "autorização sintética, só dentro da cópia de teste"}');
  trocar(raiz, rel, 'revisao: R0', 'revisao: R2');
  revisarSintetico(raiz, rel, { versao });
}
function revisarSintetico(raiz: string, rel: string, o: { versao: number; nivel?: string; nome?: string; decisao?: string; extra?: string }) {
  const bloco = [
    `  - nivel: ${o.nivel ?? 'R2'}`,
    `    revisor: {nome: "${o.nome ?? 'Pessoa Sintética de Teste'}", qualificacao: "qualificação sintética de teste"}`,
    '    data: "2026-12-10"',
    '    escopo: "revisão sintética, só dentro da cópia de teste"',
    `    versao_revisada: ${o.versao}`,
    '    evidencias: [{ref: IAPWS-SR1-86-1992, local: "teste sintético"}]',
    `    decisao: ${o.decisao ?? 'aprovada'}`,
    ...(o.extra ? [o.extra] : []),
  ].join('\n');
  const atual = ler(raiz, rel);
  if (/^revisoes:\n/m.test(atual)) escrever(raiz, rel, atual.replace(/^revisoes:\n/m, `revisoes:\n${bloco}\n`));
  else escrever(raiz, rel, `${atual.trimEnd()}\nrevisoes:\n${bloco}\n`);
}

let real: ResultadoCompilacao;
beforeAll(() => {
  real = compilar({ raizRegistro: PASTA_REGISTRO, raizRepositorio: RAIZ });
});

// ------------------------------------------------------------------------------------------------ K-AUD-01

describe('K-AUD-01 · aprovação sem comparação efetiva', () => {
  it('caso sem nenhuma saída esperada não passa', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, '      p: {valor: "611.657", unidade: Pa}\n', ''));
    expect(caso(r, 'CV-0004', 'ponto-triplo')?.situacao).not.toBe('passou');
    expect(com(r, 'caso-sem-comparacao', 'CV-0004')).toMatchObject([{ nivel: 'erro', camada: 'computacional' }]);
    expect(com(r, 'vc-caso-falhou', 'PRP-0001')).toHaveLength(1);
  });

  it('executor que devolve texto no lugar de número não passa (a coerção numérica do JavaScript não vale como resultado)', () => {
    const ex = comExecutor('iapws-sr1-86/pressao', { funcao: () => ({ p: '611.657' }) });
    const r = compilarCopia(() => {}, { executores: ex });
    expect(caso(r, 'CV-0004', 'ponto-triplo')).toMatchObject({ situacao: 'falhou', classe: 'implementacao' });
    expect(com(r, 'executor-saida-invalida', 'CV-0004')).toHaveLength(1);
  });

  it('executor que omite uma saída declarada falha como erro de implementação', () => {
    const r = compilarCopia(() => {}, { executores: comExecutor('iapws-sr1-86/pressao', { funcao: () => ({}) }) });
    expect(caso(r, 'CV-0004', 'ponto-triplo')).toMatchObject({ situacao: 'falhou', classe: 'implementacao' });
    expect(com(r, 'executor-saida-invalida', 'CV-0004')).toHaveLength(1);
  });

  it('executor que devolve NaN ou Infinity falha como falha computacional', () => {
    for (const v of [Number.NaN, Number.POSITIVE_INFINITY]) {
      const r = compilarCopia(() => {}, { executores: comExecutor('iapws-sr1-86/pressao', { funcao: () => v }) });
      expect(caso(r, 'CV-0004', 'ponto-triplo')).toMatchObject({ situacao: 'falhou', classe: 'computacional' });
      expect(com(r, 'executor-saida-invalida', 'CV-0004')).toHaveLength(1);
    }
  });

  it('valor esperado não finito é recusado na leitura (NaN, Infinity, .nan, .inf)', () => {
    for (const v of ['"NaN"', '"Infinity"', '.nan', '.inf']) {
      const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'p: {valor: "611.657"', `p: {valor: ${v}`));
      expect(caso(r, 'CV-0004', 'ponto-triplo')?.situacao).not.toBe('passou');
      expect(com(r, 'valor-invalido', 'CV-0004')).toHaveLength(1);
    }
  });

  it('caso CV sem nenhum caso executável é erro e não sustenta validação', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.CV4, /\n  casos:\n    - rotulo: ponto-triplo\n      T: .*\n/, '\n  casos: []\n');
      trocar(raiz, ARQ.CV4, /\n  casos:\n    - rotulo: ponto-triplo\n      p: .*\n/, '\n  casos: []\n');
    });
    expect(com(r, 'cv-sem-casos', 'CV-0004')).toMatchObject([{ nivel: 'erro' }]);
    expect(com(r, 'vc-caso-falhou', 'PRP-0001')).toHaveLength(1);
  });

  it('resultado parcialmente correto: uma saída errada derruba o caso, mesmo com as outras nove certas', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV3, 'h_v: {valor: "2500.5e3"', 'h_v: {valor: "2600.5e3"'));
    const c = caso(r, 'CV-0003', 'ponto-triplo')!;
    expect(c.situacao).toBe('falhou');
    expect(c.comparacoes).toHaveLength(10);
    expect(c.comparacoes.filter((x) => x.passou)).toHaveLength(9);
  });

  it('no registro real, todo caso aprovado tem comparação executada ou recusa por domínio', () => {
    expect(real.casos.length).toBe(14);
    for (const c of real.casos) {
      expect(c.situacao).toBe('passou');
      if (c.comparacoes.length === 0) expect(c.classe).toBe('dominio');
      else expect(c.comparacoes.every((x) => x.passou && Number.isFinite(x.obtido))).toBe(true);
    }
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-02

describe('K-AUD-02 · identificadores inequívocos de casos e verificações', () => {
  it('saída esperada repetida com o mesmo rótulo é recusada antes de executar (antes, a última sobrescrevia a primeira)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'saida_esperada:\n  casos:\n', 'saida_esperada:\n  casos:\n    - rotulo: ponto-triplo\n      p: {valor: "999", unidade: Pa}\n'));
    expect(r.casos.filter((c) => c.cv === 'CV-0004').every((c) => c.situacao !== 'passou')).toBe(true);
    expect(com(r, 'rotulo-duplicado', 'CV-0004')).toMatchObject([{ nivel: 'erro' }]);
  });

  it('caso de entrada repetido com o mesmo rótulo é recusado', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, '  casos:\n    - rotulo: ponto-triplo\n      T: {valor: "273.16", unidade: K}\n', '  casos:\n    - rotulo: ponto-triplo\n      T: {valor: "273.16", unidade: K}\n    - rotulo: ponto-triplo\n      T: {valor: "273.16", unidade: K}\n'));
    expect(com(r, 'rotulo-duplicado', 'CV-0004')).toHaveLength(1);
    expect(r.casos.filter((c) => c.cv === 'CV-0004').some((c) => c.situacao === 'passou')).toBe(false);
  });

  it('saída esperada sem caso de entrada e tolerância de caso inexistente são erros (antes, ignoradas em silêncio)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'saida_esperada:\n  casos:\n', 'saida_esperada:\n  casos:\n    - rotulo: fantasma\n      p: {valor: "1", unidade: Pa}\n'));
    expect(com(r, 'saida-sem-caso', 'CV-0004')).toHaveLength(1);
    const r2 = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, '  por_caso:\n', '  por_caso:\n    inexistente: {tipo: computacional, absoluta: 1, unidade: J/kg}\n'));
    expect(com(r2, 'tolerancia-sem-caso', 'CV-0001')).toHaveLength(1);
  });

  it('rótulo fora do formato (barra, espaço, acento, vazio) é recusado', () => {
    for (const ruim of ['ponto/triplo', '"ponto triplo"', 'ponto-tríplice', '""']) {
      const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, /rotulo: ponto-triplo/g, `rotulo: ${ruim}`));
      expect(com(r, 'rotulo-invalido', 'CV-0004').length).toBeGreaterThan(0);
      expect(r.casos.filter((c) => c.cv === 'CV-0004').some((c) => c.situacao === 'passou')).toBe(false);
    }
  });

  it('rótulos que só diferem em maiúscula contam como repetidos', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV2, '    - rotulo: integrada-hlv-em-T2\n      executor', '    - rotulo: integrada-hlv-em-t1\n      executor'));
    expect(com(r, 'rotulo-duplicado', 'CV-0002')).toHaveLength(1);
  });

  it('a mesma saída escrita duas vezes no mesmo caso é recusada pelo leitor YAML (chave repetida)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, '      p: {valor: "611.657", unidade: Pa}\n', '      p: {valor: "611.657", unidade: Pa}\n      p: {valor: "999", unidade: Pa}\n'));
    expect(com(r, 'arquivo-yaml').length).toBeGreaterThan(0);
    expect(r.casos.some((c) => c.cv === 'CV-0004')).toBe(false);
  });

  it('no registro real, cada caso e cada comparação têm identificador único (CV/rótulo e CV/rótulo/saída)', () => {
    const ids = real.casos.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id, i) => id === `${real.casos[i].cv}/${real.casos[i].rotulo}`)).toBe(true);
    const cmp = real.casos.flatMap((c) => c.comparacoes.map((x) => x.id));
    expect(new Set(cmp).size).toBe(cmp.length);
    expect(cmp).toContain('CV-0004/ponto-triplo/p');
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-03

describe('K-AUD-03 · VC1, VC2 e VC3 pelos critérios do BCCT-10 §1.3', () => {
  it('VC2 com caso cujos dados participaram do ajuste é recusado (antes, VC2 era aceito como VC1)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.PRP1, 'validacao: VC1', 'validacao: VC2'));
    expect(com(r, 'vc2-sem-evidencia-independente', 'PRP-0001')).toMatchObject([{ nivel: 'erro', camada: 'cientifica' }]);
  });

  it('controle positivo: VC2 é aceito com caso de validação que passa e declara dados independentes do ajuste', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.PRP1, 'validacao: VC1', 'validacao: VC2');
      trocar(raiz, ARQ.CV4, 'relacao_com_o_ajuste: participou-do-ajuste', 'relacao_com_o_ajuste: independente-do-ajuste');
    });
    expect(com(r, 'vc2-sem-evidencia-independente')).toEqual([]);
    expect(errosDe(r)).toEqual([]);
  });

  it('VC3 exige confirmação nas condições de uso do app, além do critério de VC2', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.PRP1, 'validacao: VC1', 'validacao: VC3');
      trocar(raiz, ARQ.CV4, 'relacao_com_o_ajuste: participou-do-ajuste', 'relacao_com_o_ajuste: independente-do-ajuste');
    });
    expect(com(r, 'vc3-sem-condicoes-de-uso', 'PRP-0001')).toHaveLength(1);
    const r2 = compilarCopia((raiz) => {
      trocar(raiz, ARQ.PRP1, 'validacao: VC1', 'validacao: VC3');
      trocar(raiz, ARQ.CV4, 'condicoes_de_uso_do_app: false', 'condicoes_de_uso_do_app: true');
    });
    expect(com(r2, 'vc2-sem-evidencia-independente', 'PRP-0001')).toHaveLength(1);
    const r3 = compilarCopia((raiz) => {
      trocar(raiz, ARQ.PRP1, 'validacao: VC1', 'validacao: VC3');
      trocar(raiz, ARQ.CV4, 'relacao_com_o_ajuste: participou-do-ajuste', 'relacao_com_o_ajuste: independente-do-ajuste');
      trocar(raiz, ARQ.CV4, 'condicoes_de_uso_do_app: false', 'condicoes_de_uso_do_app: true');
    });
    expect(errosDe(r3)).toEqual([]);
  });

  it('validação proposta pelo autor sem revisão R2 fica como pendência visível, não como validação confirmada', () => {
    expect(com(real, 'vc-nao-confirmada', 'PRP-0001')).toMatchObject([{ nivel: 'aviso', camada: 'cientifica' }]);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-04

describe('K-AUD-04 · exceção não é recusa correta', () => {
  it('erro de programação (TypeError) num caso que esperava recusa não passa (antes, passava como “recusado”)', () => {
    const ex = comExecutor('iapws-sr1-86/saturacao', {
      funcao: () => {
        throw new TypeError("Cannot read properties of undefined (reading 'p')");
      },
    });
    const r = compilarCopia(() => {}, { executores: ex });
    for (const rot of ['abaixo-do-ponto-triplo', 'acima-do-ponto-critico']) expect(caso(r, 'CV-0003', rot)).toMatchObject({ situacao: 'falhou', classe: 'implementacao' });
  });

  it('erro genérico, valor lançado que não é Error e RangeError comum também não são recusa de domínio', () => {
    const lancar = (e: unknown) => comExecutor('iapws-sr1-86/saturacao', { funcao: () => { throw e; } });
    const esperado: [unknown, string][] = [
      [new Error('falha qualquer'), 'inesperada'],
      ['texto lançado', 'inesperada'],
      [new RangeError('Maximum call stack size exceeded'), 'computacional'],
    ];
    for (const [e, classe] of esperado) {
      const r = compilarCopia(() => {}, { executores: lancar(e) });
      expect(caso(r, 'CV-0003', 'abaixo-do-ponto-triplo')).toMatchObject({ situacao: 'falhou', classe });
    }
  });

  it('entrada inválida (não finita) é classificada à parte e não conta como recusa de domínio', () => {
    const ex = comExecutor('iapws-sr1-86/saturacao', { funcao: (T: number) => saturacao(T < 273.16 ? Number.NaN : T) });
    const r = compilarCopia(() => {}, { executores: ex });
    expect(caso(r, 'CV-0003', 'abaixo-do-ponto-triplo')).toMatchObject({ situacao: 'falhou', classe: 'entrada-invalida' });
    expect(caso(r, 'CV-0003', 'acima-do-ponto-critico')).toMatchObject({ situacao: 'passou', classe: 'dominio' });
  });

  it('recusa por domínio quando o caso esperava valor é falha, com a classe registrada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'T: {valor: "273.16", unidade: K}', 'T: {valor: "273.15", unidade: K}'));
    expect(caso(r, 'CV-0004', 'ponto-triplo')).toMatchObject({ situacao: 'falhou', classe: 'dominio' });
  });

  it('executor não registrado é erro de configuração, não resultado científico', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'executor: iapws-sr1-86/pressao', 'executor: iapws-sr1-86/nao-existe'));
    expect(caso(r, 'CV-0004', 'ponto-triplo')).toMatchObject({ situacao: 'falhou', classe: 'configuracao' });
  });

  it('no registro real, as recusas aceitas são todas violações de domínio declaradas pela implementação', () => {
    const recusas = real.casos.filter((c) => c.comparacoes.length === 0);
    expect(recusas.map((c) => `${c.id} ${c.classe}`)).toEqual(['CV-0003/abaixo-do-ponto-triplo dominio', 'CV-0003/acima-do-ponto-critico dominio']);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-05

describe('K-AUD-05 · evidência de verificação estruturada', () => {
  const titulo = (t: string) => ['i', 't(', `'${t}'`, ', () => {});'].join('');

  it('um ID no título de teste não basta para X1 (antes, bastava)', () => {
    const r = compilarCopia((raiz) => {
      escrever(raiz, 'src/core/exemplo.ts', '// BCCT: CPT-0001\nexport const x = 1;\n');
      escrever(raiz, 'tests/exemplo.test.ts', `${titulo('CPT-0001 confere o equilíbrio')}\n`);
    });
    expect(r.arestas.some((a) => a.de === 'CPT-0001' && a.tipo === 'testado_por')).toBe(true);
    expect(r.estados.find((s) => s.id === 'CPT-0001')!.execucao).toBe('X0');
    expect(com(r, 'implementado-sem-verificacao', 'CPT-0001')).toHaveLength(1);
  });

  it('caso de verificação que executa a implementação de referência não verifica o código do app (antes, dava X1)', () => {
    const r = compilarCopia((raiz) => escrever(raiz, 'src/core/exemplo.ts', '// BCCT: EQ-0002\nexport const x = 1;\n'));
    expect(r.estados.find((s) => s.id === 'EQ-0002')!.execucao).toBe('X0');
    expect(com(r, 'implementado-sem-verificacao', 'EQ-0002')).toHaveLength(1);
  });

  // Complementação final da K+ (KP-01): este teste afirmava X1 quando só o caminho declarado do executor apontava para o
  // arquivo do app, com a função de referência rodando (“caso de verificação que executa o módulo do app com o marcador
  // dá X1”). Era a fragilidade: a evidência ficava atribuída a um código que não rodou. Agora a procedência vem do motor
  // JavaScript; o controle positivo, com a função do app de fato executada, está em complementacao.test.ts.
  it('trocar só o caminho declarado do executor para o módulo do app não dá X1 (antes da complementação, dava)', () => {
    const ex = comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts' });
    const r = compilarCopia((raiz) => escrever(raiz, 'src/core/exemplo.ts', '// BCCT: PRP-0001\nexport const x = 1;\n'), { executores: ex });
    expect(r.estados.find((s) => s.id === 'PRP-0001')!.execucao).toBe('X0');
    expect(com(r, 'executor-modulo-divergente', 'CV-0003')).toHaveLength(1);
    expect(com(r, 'implementado-sem-verificacao', 'PRP-0001')).toHaveLength(1);
  });

  it('caso que verifica uma entrada sem marcador no módulo executado é erro (antes, bastava outra entrada estar marcada)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV3, 'relacoes:\n  - tipo: verifica\n    alvo: PRP-0001\n', 'relacoes:\n  - tipo: verifica\n    alvo: PRP-0001\n  - tipo: verifica\n    alvo: EQ-0001\n'));
    expect(com(r, 'evidencia-sem-implementacao', 'CV-0003')).toMatchObject([{ nivel: 'erro' }]);
  });

  it('no registro real, cada evidência liga entrada, versão, caso, módulo com hash, marcador, oráculo e comparações', () => {
    const ev = real.evidencias;
    expect(ev.length).toBeGreaterThan(0);
    for (const e of ev) {
      expect(e.sha256).toBe(createHash('sha256').update(readFileSync(join(RAIZ, e.modulo))).digest('hex'));
      expect(e.marcador).toMatch(new RegExp(`^${e.modulo.replace(/[.]/g, '\\.')}:\\d+$`));
      expect(e.versaoEntrada).toBeGreaterThanOrEqual(1);
      expect(e.versaoCV).toBeGreaterThanOrEqual(1);
      expect(e.oraculo.origem.length).toBeGreaterThan(0);
      expect(e.caso).toBe(`${e.cv}/${e.caso.split('/')[1]}`);
    }
    const p4 = ev.find((e) => e.entrada === 'PRP-0001' && e.caso === 'CV-0004/ponto-triplo')!;
    expect(p4).toMatchObject({ proposito: 'validacao', independencia: 'experimento', ambito: 'referencia', situacao: 'passou' });
    expect(p4.comparacoes.map((c) => c.id)).toEqual(['CV-0004/ponto-triplo/p']);
    // Toda entrada verificada ou validada por um caso aparece ligada a ele.
    const alvos = new Set(ev.map((e) => `${e.entrada}<${e.cv}`));
    for (const par of ['EQ-0001<CV-0001', 'EQ-0001<CV-0002', 'MOD-0001<CV-0002', 'EQ-0002<CV-0002', 'PRP-0001<CV-0003', 'PRP-0001<CV-0004']) expect(alvos).toContain(par);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-06

describe('K-AUD-06 · autorização e dependências', () => {
  it('A1 que depende diretamente de A0 é erro (antes, aviso)', () => {
    const r = compilarCopia((raiz) => autorizarSintetico(raiz, ARQ.EQ1));
    expect(nivelDe(r, 'autorizacao-dependencia', 'EQ-0001')).toEqual(['erro']);
  });

  it('A1 que depende de A0 por dependência transitiva é erro, com o caminho (antes, nada)', () => {
    const r = compilarCopia((raiz) => {
      for (const a of [ARQ.MOD1, ARQ.EQ1, ARQ.EQ2]) autorizarSintetico(raiz, a);
    });
    const d = com(r, 'autorizacao-dependencia', 'MOD-0001');
    expect(d.map((x) => x.nivel)).toEqual(['erro']);
    expect(d[0].mensagem).toContain('MOD-0001 → EQ-0001 → CPT-0001');
    expect(d[0].mensagem).toContain('MOD-0001 → EQ-0002 → CST-0001');
  });

  it('código do app que executa entrada autorizada cuja dependência computacional não é autorizada é erro', () => {
    const r = compilarCopia((raiz) => {
      autorizarSintetico(raiz, ARQ.EQ2);
      escrever(raiz, 'src/core/exemplo.ts', '// BCCT: EQ-0002\nexport const x = 1;\n');
    });
    expect(com(r, 'execucao-dependencia-sem-autorizacao', 'EQ-0002')).toMatchObject([{ nivel: 'erro', camada: 'autorizacao' }]);
  });

  it('referência conceitual (grandeza) e bibliográfica (fonte) a entradas A0 não bloqueiam a autorização', () => {
    const r = compilarCopia((raiz) => {
      autorizarSintetico(raiz, ARQ.EQ2);
      autorizarSintetico(raiz, ARQ.CST1);
    });
    expect(com(r, 'autorizacao-dependencia')).toEqual([]);
    expect(errosDe(r)).toEqual([]);
    // EQ-0002 usa grandezas em A0 e cita fontes: nada disso é dependência computacional.
    expect(r.arestas.some((a) => a.de === 'EQ-0002' && a.tipo === 'usa_grandeza')).toBe(true);
  });

  it('legado (AL) com dependência computacional em A0 é pendência visível (aviso), sem bloquear a documentação', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.EQ2, 'autorizacao: A0', 'autorizacao: AL');
      trocar(raiz, ARQ.EQ2, 'relacoes:\n', 'relacoes:\n  - tipo: usado_por\n    alvo: TER-001\n');
    });
    expect(nivelDe(r, 'autorizacao-dependencia-legado', 'EQ-0002')).toEqual(['aviso']);
  });

  it('a expansão documental não depende de autorização: o registro real (tudo em A0) não tem erro de autorização', () => {
    expect(real.diagnosticos.filter((d) => d.camada === 'autorizacao' && d.nivel === 'erro')).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-07

describe('K-AUD-07 · registro estruturado de revisão', () => {
  // Versão atual da grandeza usada nos casos sintéticos (lida do registro real: a complementação da K+ levou-a de 1 a 2).
  const V = Number(/^versao: (\d+)$/m.exec(readFileSync(join(RAIZ, ARQ.GRZ1), 'utf8'))![1]);

  it('R2 com um nome qualquer no histórico, sem registro de revisão, é erro (antes, aceito)', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R2');
      trocar(raiz, ARQ.GRZ1, 'por: Claude Code', 'por: Fulano de Tal');
    });
    expect(com(r, 'revisao-sem-registro', 'GRZ-0001')).toMatchObject([{ nivel: 'erro', camada: 'cientifica' }]);
  });

  it('registro de revisão R2 feito por IA é erro', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R2');
      revisarSintetico(raiz, ARQ.GRZ1, { versao: V, nome: 'Claude Code' });
    });
    expect(com(r, 'revisao-por-ia', 'GRZ-0001')).toHaveLength(1);
    expect(com(r, 'revisao-sem-registro', 'GRZ-0001')).toHaveLength(1);
  });

  it('registro de revisão de uma versão anterior não cobre a versão atual', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R2');
      trocar(raiz, ARQ.GRZ1, new RegExp(`^versao: ${V}$`, 'm'), `versao: ${V + 1}`);
      trocar(raiz, ARQ.GRZ1, /(\nhistorico:\n(?:[ ]+.*\n)+)/, `$1  - versao: ${V + 1}\n    data: "2026-12-13"\n    por: Claude Code\n    nota: "mudança sintética de teste"\n`);
      revisarSintetico(raiz, ARQ.GRZ1, { versao: V });
    });
    expect(com(r, 'revisao-sem-registro', 'GRZ-0001')[0]?.mensagem).toMatch(new RegExp(`versões anteriores \\(v${V}\\); a versão atual v${V + 1}`));
  });

  it('controle positivo: registro completo da versão atual, por pessoa identificada, é aceito', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R2');
      revisarSintetico(raiz, ARQ.GRZ1, { versao: V, extra: '    limitacoes: "nenhuma (sintético)"' });
    });
    expect(errosDe(r)).toEqual([]);
  });

  it('registro sem qualificação do revisor é recusado pelo esquema', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R2');
      revisarSintetico(raiz, ARQ.GRZ1, { versao: V });
      trocar(raiz, ARQ.GRZ1, ', qualificacao: "qualificação sintética de teste"', '');
    });
    expect(errosDe(r).some((e) => /qualificacao/.test(e))).toBe(true);
  });

  it('R3 exige revisor independente de quem escreveu a entrada', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R3');
      trocar(raiz, ARQ.GRZ1, 'por: Claude Code', 'por: Pessoa Sintética de Teste');
      revisarSintetico(raiz, ARQ.GRZ1, { versao: V, nivel: 'R3', extra: '    independente: true' });
    });
    expect(com(r, 'revisao-sem-registro', 'GRZ-0001')[0]?.mensagem).toMatch(/autor/);
  });

  it('o último registro da versão atual decide: revisão rejeitada derruba o R2', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.GRZ1, 'revisao: R0', 'revisao: R2');
      revisarSintetico(raiz, ARQ.GRZ1, { versao: V });
      escrever(raiz, ARQ.GRZ1, `${ler(raiz, ARQ.GRZ1).trimEnd()}\n  - nivel: R2\n    revisor: {nome: "Outra Pessoa Sintética", qualificacao: "qualificação sintética"}\n    data: "2026-12-11"\n    escopo: "sintético"\n    versao_revisada: ${V}\n    evidencias: [{ref: IAPWS-SR1-86-1992, local: "sintético"}]\n    decisao: rejeitada\n`);
    });
    expect(com(r, 'revisao-sem-registro', 'GRZ-0001')).toHaveLength(1);
  });

  it('no registro real, nenhuma entrada declara revisão humana: todas ficam em R0, sem registro inventado', () => {
    expect(real.estados.filter((s) => s.revisao !== undefined).every((s) => s.revisao === 'R0')).toBe(true);
    expect(real.diagnosticos.filter((d) => d.codigo.startsWith('revisao'))).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-08

describe('K-AUD-08 · tolerâncias estruturadas', () => {
  it('tolerância infinita aprova qualquer valor e é recusada (antes, o caso passava com saída errada)', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.CV1, /ponto-triplo: \{[^}]*\}/, 'ponto-triplo: {tipo: computacional, relativa: .inf}');
      trocar(raiz, ARQ.CV1, 'h_lv: {valor: "2500499.388214"', 'h_lv: {valor: "9999999.388214"');
    });
    expect(caso(r, 'CV-0001', 'ponto-triplo')?.situacao).not.toBe('passou');
    expect(com(r, 'tolerancia-invalida', 'CV-0001')).toHaveLength(1);
  });

  it('tolerância NaN, negativa ou faixa invertida é recusada', () => {
    for (const t of ['{tipo: computacional, relativa: .nan}', '{tipo: computacional, absoluta: -1, unidade: J/kg}', '{tipo: erro-de-modelo, desvio_relativo_entre: [0.1, -0.1]}']) {
      const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, /ponto-triplo: \{[^}]*\}/, `ponto-triplo: ${t}`));
      expect(com(r, 'tolerancia-invalida', 'CV-0001')).toHaveLength(1);
    }
  });

  it('só tolerância relativa com valor esperado zero não decide nada e é recusada (antes, exigia igualdade exata em silêncio)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, /ponto-critico: \{[^}]*\}/, 'ponto-critico: {tipo: computacional, relativa: 0.01}'));
    expect(com(r, 'tolerancia-indefinida-em-zero', 'CV-0001')).toHaveLength(1);
    expect(caso(r, 'CV-0001', 'ponto-critico')?.situacao).not.toBe('passou');
  });

  it('controle positivo: tolerância combinada (absoluta + relativa·|esperado|) é aceita e calculada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, /ponto-triplo: \{[^}]*\}/, 'ponto-triplo: {tipo: computacional, absoluta: 1, unidade: J/kg, relativa: 2.1e-5}'));
    expect(errosDe(r)).toEqual([]);
    const c = caso(r, 'CV-0001', 'ponto-triplo')!;
    expect(c.situacao).toBe('passou');
    expect(c.comparacoes[0].criterio).toContain('+');
    expect(c.comparacoes[0].limite).toBeCloseTo(1 + 2.1e-5 * 2500499.388214, 6);
  });

  it('tolerância sem tipo (computacional, erro de modelo ou incerteza experimental) é recusada', () => {
    const r = compilarCopia((raiz) => trocarTolerancia(raiz, ARQ.CV3, 'tolerancia:\n  padrao: {meio_ultimo_algarismo: true}\n  justificativa: "sem tipo"'));
    expect(com(r, 'tolerancia-sem-tipo', 'CV-0003').length).toBeGreaterThan(0);
    expect(r.casos.filter((c) => c.cv === 'CV-0003' && c.comparacoes.length).every((c) => c.situacao !== 'passou')).toBe(true);
  });

  it('validação com tolerância computacional, ou sem a incerteza da referência, é recusada', () => {
    const r = compilarCopia((raiz) => trocarTolerancia(raiz, ARQ.CV4, 'tolerancia:\n  padrao: {tipo: computacional, absoluta: 0.010, unidade: Pa}\n  justificativa: "teste"'));
    expect(com(r, 'tolerancia-incoerente', 'CV-0004')).toHaveLength(1);
    const r2 = compilarCopia((raiz) => trocarTolerancia(raiz, ARQ.CV4, 'tolerancia:\n  padrao: {tipo: incerteza-experimental, absoluta: 0.010, unidade: Pa}\n  justificativa: "teste"'));
    expect(com(r2, 'tolerancia-invalida', 'CV-0004')).toHaveLength(1);
  });

  it('unidade incompatível, unidade ausente e chave desconhecida são erro, não caso “não executado”', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'incerteza_da_referencia: {valor: "0.010", unidade: Pa', 'incerteza_da_referencia: {valor: "0.010", unidade: K'));
    expect(com(r, 'tolerancia-invalida', 'CV-0004')).toMatchObject([{ nivel: 'erro' }]);
    const r2 = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, /ponto-triplo: \{[^}]*\}/, 'ponto-triplo: {tipo: computacional, absoluta: 53}'));
    expect(com(r2, 'tolerancia-invalida', 'CV-0001')).toHaveLength(1);
    const r3 = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, /ponto-triplo: \{[^}]*\}/, 'ponto-triplo: {tipo: computacional, absolute: 53, unidade: J/kg}'));
    expect(com(r3, 'tolerancia-invalida', 'CV-0001')).toHaveLength(1);
  });

  it('tolerância abaixo da precisão do ponto flutuante é recusada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'incerteza_da_referencia: {valor: "0.010"', 'incerteza_da_referencia: {valor: "1e-20"'));
    expect(com(r, 'tolerancia-abaixo-da-precisao', 'CV-0004')).toHaveLength(1);
  });

  it('incerteza padrão exige o fator de abrangência; com k = 2 a tolerância é 2u', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'natureza: a-confirmar', 'natureza: padrao'));
    expect(com(r, 'tolerancia-invalida', 'CV-0004')).toHaveLength(1);
    const r2 = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'natureza: a-confirmar', 'natureza: padrao, k: 2'));
    expect(errosDe(r2)).toEqual([]);
    expect(caso(r2, 'CV-0004', 'ponto-triplo')!.comparacoes[0].limite).toBeCloseTo(0.02, 12);
  });

  it('no registro real, cada comparação declara o tipo de tolerância e a incerteza de natureza desconhecida fica como pendência', () => {
    const tipos = new Set(real.casos.flatMap((c) => c.comparacoes.map((x) => `${c.cv} ${x.tipoTolerancia}`)));
    expect([...tipos].sort()).toEqual(['CV-0001 computacional', 'CV-0002 erro-de-modelo', 'CV-0003 computacional', 'CV-0004 incerteza-experimental']);
    expect(com(real, 'incerteza-da-referencia-a-confirmar', 'CV-0004')).toMatchObject([{ nivel: 'aviso' }]);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-09

describe('K-AUD-09 · escopo da validação', () => {
  it('caso de validação formalizado sem escopo é recusado pelo esquema', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, /\nescopo:\n(?:[ ]+.*\n)+/, '\n'));
    expect(errosDe(r).some((e) => /escopo/.test(e))).toBe(true);
  });

  it('“regional” com um único ponto e “abrangente” sem cobertura de todo o domínio declarado são recusados', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'abrangencia: pontual', 'abrangencia: regional'));
    expect(com(r, 'escopo-abrangencia-incoerente', 'CV-0004')).toHaveLength(1);
    const r2 = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'abrangencia: pontual', 'abrangencia: abrangente'));
    expect(com(r2, 'escopo-abrangencia-incoerente', 'CV-0004')).toHaveLength(1);
  });

  it('grandeza declarada no escopo que o caso não compara é recusada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'grandezas: [GRZ-0001]', 'grandezas: [GRZ-0001, GRZ-0010]'));
    expect(com(r, 'escopo-grandeza-nao-comparada', 'CV-0004')).toHaveLength(1);
  });

  it('PRP-0001: o estado compilado mostra a validação pontual, só da pressão, no ponto triplo (não o domínio inteiro)', () => {
    const s = real.estados.find((x) => x.id === 'PRP-0001')!;
    // Complementação (KP-03): o escopo traz os pontos testados e as regiões de interpolação declarada; o campo “faixas”
    // (envoltória mínimo–máximo, aqui T de 273,16 K a 273,16 K) saiu.
    expect(s.escopoValidacao).toEqual({
      abrangencia: 'pontual',
      abrangenciaDemonstrada: 'pontual',
      grandezas: ['GRZ-0001'],
      cvs: ['CV-0004'],
      pontos: [{ coordenadas: { T: 273.16 }, categorias: { fluido: 'agua-ordinaria', regiao_de_fase: 'saturacao-liquido-vapor' }, cv: 'CV-0004', caso: 'CV-0004/ponto-triplo' }],
      regioes: [],
    });
    const parcial = com(real, 'vc-parcial', 'PRP-0001');
    expect(parcial).toMatchObject([{ nivel: 'info' }]);
    expect(parcial[0].mensagem).toContain('GRZ-0010');
  });

  // Complementação (KP-03): este teste afirmava que dois pontos (273,16 K e 300 K) davam escopo regional com a faixa de
  // 273,16 K a 300 K (“validação regional (sintética) com dois pontos: a faixa compilada é a dos pontos executados, sem
  // extrapolar”). Era a fragilidade: a envoltória dos pontos virava região validada. Agora os dois pontos são só pontos.
  it('validação (sintética) com dois pontos distantes: dois pontos, nenhuma região, e “regional” é recusado (antes, aceito)', () => {
    const p300 = pressaoSaturacao(300).toPrecision(12);
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.CV4, 'abrangencia: pontual', 'abrangencia: regional');
      trocar(raiz, ARQ.CV4, 'valores: ["273.16"]', 'valores: ["273.16", "300"]');
      trocar(raiz, ARQ.CV4, '      T: {valor: "273.16", unidade: K}\n', `      T: {valor: "273.16", unidade: K}\n    - rotulo: sintetico-300-k\n      T: {valor: "300", unidade: K}\n`);
      trocar(raiz, ARQ.CV4, '      p: {valor: "611.657", unidade: Pa}\n', `      p: {valor: "611.657", unidade: Pa}\n    - rotulo: sintetico-300-k\n      p: {valor: "${p300}", unidade: Pa}\n`);
    });
    expect(codigosDeErro(r)).toEqual(['escopo-abrangencia-incoerente']);
    const esc = r.estados.find((x) => x.id === 'PRP-0001')!.escopoValidacao!;
    expect(esc).toMatchObject({ abrangencia: 'pontual', regioes: [] });
    expect(esc.pontos.map((p) => p.coordenadas.T)).toEqual([273.16, 300]);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-10

describe('K-AUD-10 · associação entre modelo científico e implementação', () => {
  it('MOD-0001 não é declarado como usado por TER-002, que é interpolação em tabela, e fica em U0', () => {
    expect(real.arestas.some((a) => a.de === 'MOD-0001' && a.tipo === 'usado_por')).toBe(false);
    expect(real.arestas.some((a) => a.de === 'TER-002')).toBe(false);
    expect(real.estados.find((s) => s.id === 'MOD-0001')!.uso).toBe('U0');
  });

  it('TER-002 × MOD-0001 e PRP-0001: entre nós de 1 K, a interpolação ln P × 1/T acerta onde o modelo de Clausius-Clapeyron erra', () => {
    // Mesma conta de src/core/saturacao.ts (pressaoSaturacao, linhas 37 a 45), aqui sobre a água da IAPWS SR1-86.
    const R_esp = 8.31446261815324 / 0.018015268;
    const interpolar = (Ta: number, T: number) => {
      const [pa, pb] = [pressaoSaturacao(Ta), pressaoSaturacao(Ta + 1)];
      const x = (1 / T - 1 / Ta) / (1 / (Ta + 1) - 1 / Ta);
      return { p: Math.exp(Math.log(pa) + x * (Math.log(pb) - Math.log(pa))), inclinacao: (Math.log(pb) - Math.log(pa)) / (1 / (Ta + 1) - 1 / Ta) };
    };
    for (const Ta of [300, 600]) {
      const T = Ta + 0.5;
      const s = saturacao(T);
      const hlv = s.h_v - s.h_l;
      const i = interpolar(Ta, T);
      // A interpolação reproduz a tabela entre os nós ...
      expect(Math.abs(i.p / pressaoSaturacao(T) - 1)).toBeLessThan(1e-5);
      // ... com inclinação tirada dos nós, que não é −h_lv/R_esp: a razão é 1/(Z''·(1 − v'/v'')).
      const razao = i.inclinacao / (-hlv / R_esp);
      const Z = s.p / (s.rho_v * R_esp * T);
      expect(razao).toBeCloseTo(1 / (Z * (1 - s.rho_v / s.rho_l)), 2);
      if (Ta === 600) {
        expect(razao).toBeGreaterThan(1.8);
        // O modelo (h_lv físico, gás ideal) a partir do nó erra em ordem de grandeza maior que a interpolação.
        const pModelo = pressaoIntegrada(pressaoSaturacao(Ta), Ta, T, hlv, R_esp);
        expect(Math.abs(pModelo / pressaoSaturacao(T) - 1)).toBeGreaterThan(1e-3);
      }
    }
  });

  it('uso declarado sem marcador no código do app fica visível como associação não conferida', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.MOD1, 'relacoes:\n', 'relacoes:\n  - tipo: usado_por\n    alvo: TER-002\n'));
    expect(nivelDe(r, 'uso-sem-marcador', 'MOD-0001')).toEqual(['aviso']);
    expect(nivelDe(r, 'uso-sem-autorizacao', 'MOD-0001')).toEqual(['aviso']);
  });
});

// ------------------------------------------------------------------------------------------------ gerais

describe('K+ · outras tentativas de aprovação indevida', () => {
  it('caso formalizado sem saída esperada é recusado pelo esquema e não sustenta validação', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, /\nsaida_esperada:\n(?:[ ]+.*\n)+/, '\n'));
    expect(errosDe(r).some((e) => /saida_esperada/.test(e))).toBe(true);
    expect(com(r, 'vc-caso-falhou', 'PRP-0001').length + com(r, 'vc-sem-evidencia', 'PRP-0001').length).toBeGreaterThan(0);
  });

  it('caso que valida entrada inexistente é recusado', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'alvo: PRP-0001', 'alvo: PRP-0999'));
    expect(com(r, 'referencia-inexistente', 'CV-0004').length).toBeGreaterThan(0);
  });

  it('caso CV duplicado (mesmo ID em dois arquivos) não é executado duas vezes', () => {
    const r = compilarCopia((raiz) => escrever(raiz, 'bcct/validacao/casos/CV-0004-copia.yaml', ler(raiz, ARQ.CV4)));
    expect(com(r, 'id-duplicado')).toHaveLength(1);
    expect(r.casos.filter((c) => c.cv === 'CV-0004')).toHaveLength(1);
  });

  it('saída esperada em unidade de outra grandeza é recusada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'p: {valor: "611.657", unidade: Pa}', 'p: {valor: "611.657", unidade: K}'));
    expect(com(r, 'grandeza-incompativel', 'CV-0004')).toHaveLength(1);
    expect(caso(r, 'CV-0004', 'ponto-triplo')?.situacao).not.toBe('passou');
  });

  it('estado gerado (X, U) escrito à mão e “Validada” sem VC são recusados pelo esquema', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.EQ1, 'autorizacao: A0', 'autorizacao: A0\n  execucao: X1'));
    expect(errosDe(r).length).toBeGreaterThan(0);
    const r2 = compilarCopia((raiz) => trocar(raiz, ARQ.EQ1, 'situacao: Analisada', 'situacao: Validada'));
    expect(errosDe(r2).some((e) => /validacao/.test(e))).toBe(true);
  });

  it('controle: a cópia sem mudança compila sem erro', () => {
    expect(errosDe(compilarCopia(() => {}))).toEqual([]);
  });
});
