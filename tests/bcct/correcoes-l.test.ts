/**
 * BCCT · etapa L · correções dos achados da auditoria final da K+ (AF-01 a AF-09) antes do Observatório.
 *
 * Cada achado foi reproduzido antes da correção: a versão “antes” destes testes rodou contra o compilador do commit
 * 1530c7c sem mudança, e as falhas ficaram registradas no pacote da etapa (evidencias/antes-das-correcoes.json). Esta é a
 * versão “depois”. As sondas da auditoria (S01, S02, S10, S12, S13, S20, S21) viraram testes daqui.
 *
 * Tudo roda em cópias temporárias do registro; grandezas, casos, módulos do app e valores marcados como sintéticos só
 * existem nessas cópias e não são dado de ninguém. “Controle positivo” no título marca o teste que confirma que a
 * correção não recusa o caso legítimo.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { relatorioMarkdown, type ResultadoCompilacao } from '../../tools/bcct/compilador';
import { EXECUTORES, type Executor } from '../../tools/bcct/referencia/executores';
import { pressaoSaturacao } from '../../tools/bcct/referencia/iapws-sr1-86';
import { LIMITE_GRADE, regioesCobertas } from '../../tools/bcct/dominios';
import { ARQ, codigosDeErro, com, compilarCopia, compilarCopiaAssincrona, errosDe, escrever, trocar } from './ajudantes';
import { RAIZ } from './amostras';

const comExecutor = (nome: string, mudar: Partial<Executor>): Record<string, Executor> => ({ ...EXECUTORES, [nome]: { ...EXECUTORES[nome], ...mudar } });
const estado = (r: ResultadoCompilacao, id: string) => r.estados.find((s) => s.id === id)!;

function cv4ComPontos(raiz: string, temperaturas: string[], abrangencia: string) {
  if (abrangencia !== 'pontual') trocar(raiz, ARQ.CV4, 'abrangencia: pontual', `abrangencia: ${abrangencia}`);
  trocar(raiz, ARQ.CV4, 'valores: ["273.16"]', 'intervalos:\n        - {min: "273.16", min_incluso: true, max: "647.096", max_incluso: true}');
  const ent = temperaturas.map((t) => `    - rotulo: s-${t.replace('.', '-')}-k\n      T: {valor: "${t}", unidade: K}\n`).join('');
  const sai = temperaturas.map((t) => `    - rotulo: s-${t.replace('.', '-')}-k\n      p: {valor: "${pressaoSaturacao(Number(t)).toPrecision(12)}", unidade: Pa}\n`).join('');
  trocar(raiz, ARQ.CV4, '      T: {valor: "273.16", unidade: K}\n', `      T: {valor: "273.16", unidade: K}\n${ent}`);
  trocar(raiz, ARQ.CV4, '      p: {valor: "611.657", unidade: Pa}\n', `      p: {valor: "611.657", unidade: Pa}\n${sai}`);
}
const espacamento = (raiz: string, valor: string) =>
  trocar(raiz, ARQ.CV4, 'escopo:\n', `cobertura:\n  espacamento_maximo:\n    T: {valor: "${valor}", unidade: K, justificativa: "sintética, só na cópia de teste"}\nescopo:\n`);
/** Autorrevisão (R1) do caso, só na cópia: R1 não pede registro (BCCT-06 §3.7). */
const revisado = (raiz: string) => trocar(raiz, ARQ.CV4, 'revisao: R0', 'revisao: R1');

function grz(raiz: string, id: string, dimensao: string, unidadeSi: string, especie: string | null, extra: string[] = []) {
  escrever(raiz, `bcct/grandezas/${id}-sintetica.yaml`, [
    `id: ${id}`, 'tipo: grandeza', `titulo: "${id} sintética"`, 'versao: 1', 'situacao: Analisada', 'natureza: consolidado', 'revisao: R0',
    'estado: {conteudo: E2, validacao: VC0, autorizacao: A0}', 'no_principal: TX-27.1', 'simbolo: X',
    ...(especie ? [`especie: ${especie}`] : []), `dimensao: ${dimensao}`, `unidade_si: "${unidadeSi}"`, ...extra,
    'fontes:', '  - ref: BIPM-SI-2019', '    local: "teste sintético"',
    'historico:', '  - {versao: 1, data: "2026-12-17", por: teste, nota: "sintética"}', '',
  ].join('\n'));
}
const DIM_P = '{massa: 1, comprimento: -1, tempo: -2}';
const DIM_E = '{massa: 1, comprimento: 2, tempo: -2}';
const DIM_F = '{tempo: -1}';
const TS = ['300', '330', '360', '390', '420', '450', '480', '510', '540', '570', '600', '630', '647.096'];

// ------------------------------------------------------------------------------------------------ AF-06

describe('AF-06 · espaçamento de interpolação que reproduz a envoltória', () => {
  it('S20: espaçamento maior que a largura do domínio é erro e não dá cobertura abrangente', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['647.096'], 'abrangente');
      espacamento(raiz, '1000');
      revisado(raiz);
    });
    expect(com(r, 'cobertura-espacamento-sem-resolucao', 'CV-0004')).toMatchObject([{ nivel: 'erro' }]);
    const esc = estado(r, 'PRP-0001').escopoValidacao!;
    expect(esc.abrangencia).not.toBe('abrangente');
    expect(esc.regioes).toEqual([]);
  });

  it('espaçamento igual à largura do domínio também é erro (a célula única seria o domínio inteiro)', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['647.096'], 'pontual');
      espacamento(raiz, String(647.096 - 273.16));
      revisado(raiz);
    });
    expect(com(r, 'cobertura-espacamento-sem-resolucao', 'CV-0004')).toHaveLength(1);
  });

  it('célula de interpolação que passa de metade da largura do domínio fica visível como aviso', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['470', '647.096'], 'pontual');
      espacamento(raiz, '200');
      revisado(raiz);
    });
    expect(com(r, 'cobertura-espacamento-sem-resolucao')).toEqual([]);
    expect(com(r, 'cobertura-celula-ampla', 'CV-0004')).toMatchObject([{ nivel: 'aviso' }]);
  });

  it('interpolação de caso em R0 não sustenta regional nem abrangente: a região fica listada, sem contar', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['290', '300'], 'regional');
      espacamento(raiz, '20');
    });
    expect(com(r, 'cobertura-interpolacao-nao-revisada', 'CV-0004')).toMatchObject([{ nivel: 'aviso' }]);
    expect(com(r, 'escopo-abrangencia-incoerente', 'CV-0004')).toHaveLength(1);
    const esc = estado(r, 'PRP-0001').escopoValidacao!;
    expect(esc.abrangencia).toBe('pontual');
    expect(esc.regioes).toEqual([]);
    expect(estado(r, 'PRP-0001').dominios!.validado.vc1.interpolacao).toEqual([{ cv: 'CV-0004', revisao: 'R0', conta: false, espacamento: { T: 20 } }]);
  });

  it('controle positivo: caso em R1 com espaçamento pequeno e justificado mantém a região, e o espaçamento aparece no estado', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['290', '300'], 'regional');
      espacamento(raiz, '20');
      revisado(raiz);
    });
    expect(errosDe(r)).toEqual([]);
    const v = estado(r, 'PRP-0001').dominios!.validado.vc1;
    expect(v.abrangencia).toBe('regional');
    expect(v.regioes.map((g) => [g.intervalos.T.min, g.intervalos.T.max])).toEqual([[273.16, 300]]);
    expect(v.interpolacao).toEqual([{ cv: 'CV-0004', revisao: 'R1', conta: true, espacamento: { T: 20 } }]);
    expect(relatorioMarkdown(r)).toContain('espaçamento máximo T = 20 K');
  });
});

// ------------------------------------------------------------------------------------------------ AF-05 e AF-04

describe('AF-05 e AF-04 · e_um entre grandezas', () => {
  it('S13: e_um entre grandezas de dimensão diferente é erro', () => {
    const r = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0913', DIM_F, 'Hz', 'frequencia');
      trocar(raiz, ARQ.GRZ1, 'fontes:', 'relacoes:\n  - {tipo: e_um, alvo: GRZ-0913}\nfontes:');
    });
    expect(com(r, 'e_um-dimensao-incompativel', 'GRZ-0001')).toMatchObject([{ nivel: 'erro' }]);
  });

  it('S12: e_um entre grandezas de mesma dimensão e espécie diferente é erro, e a herança não vale para o escopo', () => {
    const r = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0912', DIM_P, 'J/m3', 'densidade-volumetrica-de-energia');
      trocar(raiz, ARQ.GRZ1, 'fontes:', 'relacoes:\n  - {tipo: e_um, alvo: GRZ-0912}\nfontes:');
      trocar(raiz, ARQ.CV4, 'grandezas: [GRZ-0001]', 'grandezas: [GRZ-0912]');
    });
    expect(com(r, 'e_um-especie-incompativel', 'GRZ-0001')).toMatchObject([{ nivel: 'erro' }]);
    expect(com(r, 'escopo-grandeza-nao-comparada', 'CV-0004')).toHaveLength(1);
  });

  it('controle positivo: e_um entre grandezas de mesma dimensão e mesma espécie continua aceito', () => {
    const r = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0914', DIM_P, 'Pa', 'pressao');
      trocar(raiz, ARQ.GRZ1, 'fontes:', 'relacoes:\n  - {tipo: e_um, alvo: GRZ-0914}\nfontes:');
    });
    expect(codigosDeErro(r)).toEqual([]);
  });

  it('controle positivo: e_um para uma classe dimensional de mesma dimensão continua aceito', () => {
    const r = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0915', DIM_P, 'Pa', 'classe-dimensional');
      trocar(raiz, ARQ.GRZ1, 'fontes:', 'relacoes:\n  - {tipo: e_um, alvo: GRZ-0915}\nfontes:');
    });
    expect(codigosDeErro(r)).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------ AF-03

describe('AF-03 · vocabulário de espécies', () => {
  it('S10: sinônimo da espécie (“torque”) cai na mesma regra do momento de força: joule é recusado', () => {
    const r = compilarCopia((raiz) => grz(raiz, 'GRZ-0910', DIM_E, 'N*m', 'torque', ['unidades_aceitas:', '  - {unidade: J, fator: 1}']));
    expect(com(r, 'unidade-reservada', 'GRZ-0910')).toHaveLength(1);
  });

  it('espécie fora do vocabulário fica visível como aviso (o vocabulário cresce por decisão explícita)', () => {
    const r = compilarCopia((raiz) => grz(raiz, 'GRZ-0916', DIM_E, 'J', 'energia-de-qualquer-coisa'));
    expect(com(r, 'especie-fora-do-vocabulario', 'GRZ-0916')).toMatchObject([{ nivel: 'aviso' }]);
  });

  it('controle positivo: as espécies das grandezas reais estão no vocabulário', () => {
    const r = compilarCopia(() => {});
    expect(com(r, 'especie-fora-do-vocabulario')).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------ AF-07

describe('AF-07 · abrangência subdeclarada', () => {
  it('S21: com escopo abaixo do demonstrado, o estado mostra o declarado e guarda o demonstrado à parte', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, TS, 'regional');
      espacamento(raiz, '30');
      revisado(raiz);
    });
    expect(com(r, 'escopo-abrangencia-subdeclarada', 'CV-0004')).toHaveLength(1);
    const esc = estado(r, 'PRP-0001').escopoValidacao!;
    expect(esc.abrangencia).toBe('regional');
    expect(esc.abrangenciaDemonstrada).toBe('abrangente');
  });
});

// ------------------------------------------------------------------------------------------------ AF-09

describe('AF-09 · grade da interpolação', () => {
  it('grade 2D de 250 × 250 pontos testados é calculada (antes: (2n−1)² células contadas, acima do limite)', () => {
    const n = 250;
    const pts: Record<string, number>[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push({ x: i, y: j });
    expect((2 * n - 1) ** 2).toBeGreaterThan(LIMITE_GRADE);
    const rc = regioesCobertas(pts, ['x', 'y'], { x: 1, y: 1 });
    expect(rc.naoCalculada).toBeUndefined();
    expect(rc.regioes.length).toBeGreaterThan(0);
    // Toda célula 2D unitária coberta: o ponto (0,5; 0,5) está numa região.
    expect(rc.regioes.some((g) => g.x.min <= 0.5 && g.x.max >= 0.5 && g.y.min <= 0.5 && g.y.max >= 0.5)).toBe(true);
  });

  it('controle positivo: o resultado é o mesmo do método anterior numa grade pequena com lacunas', () => {
    const pts = [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 0 }, { x: 5, y: 0 },
    ];
    const rc = regioesCobertas(pts, ['x', 'y'], { x: 1, y: 1 });
    const txt = rc.regioes.map((g) => `${g.x.min}-${g.x.max}x${g.y.min}-${g.y.max}`).sort();
    expect(txt).toEqual(['0-1x0-1', '0-1x1-1', '0-2x0-0', '0-0x0-1', '1-1x0-1'].sort());
  });
});

// ------------------------------------------------------------------------------------------------ AF-01 e AF-02

async function moduloComCodigo(raiz: string, linhas: string[], exportado: (m: any) => unknown) {
  const ref = join(RAIZ, 'tools/bcct/referencia/iapws-sr1-86.ts').split('\\').join('/');
  escrever(raiz, 'src/core/exemplo.ts', [`import { saturacao } from '${ref}';`, '', ...linhas, ''].join('\n'));
  const m = await import(pathToFileURL(join(raiz, 'src/core/exemplo.ts')).href);
  return exportado(m);
}
const valoresFixos = '({ p: 611.657, dpdT: 44.436693, rho_l: 999.789, rho_v: 0.00485426, alfa: -11.529101, h_l: 0.611786, h_v: 2500.5e3, fi: -0.04, s_l: 0, s_v: 9.154e3 })';

describe('AF-01 · a função executada é a declarada (posição no código executado, não só arquivo e nome)', () => {
  it('S01: método de objeto com o mesmo nome da função declarada não recebe a declaração nem o marcador dela', async () => {
    const r = await compilarCopiaAssincrona(async (raiz) => {
      const fn = await moduloComCodigo(raiz, [
        '// BCCT: PRP-0001', 'export function saturacao3(T: number) {', '  return saturacao(T);', '}',
        `export const atalhos = { saturacao3: (_T: number) => ${valoresFixos} };`,
      ], (m) => m.atalhos.saturacao3);
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn as Executor['funcao'] }) };
    });
    expect(com(r, 'executor-declaracao-divergente').length).toBeGreaterThan(0);
    expect(r.evidencias.filter((x) => x.funcao === 'saturacao3' && x.declaracao !== null)).toEqual([]);
  });

  it('S02: função renomeada com Object.defineProperty não herda a declaração de mesmo nome', async () => {
    const r = await compilarCopiaAssincrona(async (raiz) => {
      const fn = await moduloComCodigo(raiz, [
        '// BCCT: PRP-0001', 'export function saturacao4(T: number) {', '  return saturacao(T);', '}', '',
        'const falsa = (T: number) => saturacao(T);', "export const disfarcada = Object.defineProperty(falsa, 'name', { value: 'saturacao4' });",
      ], (m) => m.disfarcada);
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn as Executor['funcao'] }) };
    });
    expect(com(r, 'executor-declaracao-divergente').length).toBeGreaterThan(0);
    expect(estado(r, 'PRP-0001').execucao).toBe('X0');
  });

  it('controle positivo: a função declarada com o marcador continua atribuída à declaração', async () => {
    const r = await compilarCopiaAssincrona(async (raiz) => {
      const fn = await moduloComCodigo(raiz, ['// BCCT: PRP-0001', 'export function saturacao5(T: number) {', '  return saturacao(T);', '}'], (m) => m.saturacao5);
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn as Executor['funcao'] }) };
    });
    expect(com(r, 'executor-declaracao-divergente')).toEqual([]);
    expect(r.evidencias.filter((x) => x.funcao === 'saturacao5').every((x) => x.declaracao === 'src/core/exemplo.ts:4')).toBe(true);
  });
});

describe('AF-02 · hash do fecho de importações locais', () => {
  it('a evidência registra o hash do módulo e o do fecho das importações locais (as dependências entram)', async () => {
    const r = await compilarCopiaAssincrona(async () => ({}));
    const ev = r.evidencias.find((x) => x.funcao === 'saturacao')!;
    expect(ev.fecho.arquivos).toContain('tools/bcct/referencia/iapws-sr1-86.ts');
    expect(ev.fecho.sha256).toMatch(/^[0-9a-f]{64}$/);
    const clap = r.evidencias.find((x) => x.funcao === 'entalpiaDeVaporizacao')!;
    expect(clap.fecho.arquivos.length).toBeGreaterThanOrEqual(1);
  });

  it('mudar uma dependência importada muda o hash do fecho, mesmo sem mudar o módulo da função', async () => {
    const r1 = await compilarCopiaAssincrona(async (raiz) => {
      escrever(raiz, 'src/core/dep.ts', 'export const K = 1;\n');
      const fn = await moduloComCodigo(raiz, ["import { K } from './dep';", '// BCCT: PRP-0001', 'export function saturacao6(T: number) {', '  return K === 1 ? saturacao(T) : saturacao(T);', '}'], (m) => m.saturacao6);
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn as Executor['funcao'] }) };
    });
    const r2 = await compilarCopiaAssincrona(async (raiz) => {
      escrever(raiz, 'src/core/dep.ts', 'export const K = 2;\n');
      const fn = await moduloComCodigo(raiz, ["import { K } from './dep';", '// BCCT: PRP-0001', 'export function saturacao6(T: number) {', '  return K === 1 ? saturacao(T) : saturacao(T);', '}'], (m) => m.saturacao6);
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn as Executor['funcao'] }) };
    });
    const a = r1.evidencias.find((x) => x.funcao === 'saturacao6')!;
    const b = r2.evidencias.find((x) => x.funcao === 'saturacao6')!;
    expect(a.fecho.arquivos).toContain('src/core/dep.ts');
    expect(a.sha256).toBe(b.sha256);
    expect(a.fecho.sha256).not.toBe(b.fecho.sha256);
  });
});
