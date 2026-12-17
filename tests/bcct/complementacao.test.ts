/**
 * BCCT · complementação final da etapa K+ · testes das fragilidades KP-01, KP-02, KP-03, K-AUD-09 e da harmonização
 * dos níveis de validação (BCCT-14 §5).
 *
 * Cada fragilidade foi confirmada ou refutada antes da correção: a versão “antes” destes testes rodou contra o
 * compilador da K+ sem mudança (19 de 20 falharam; o registro da execução está no pacote da etapa, em resultados/).
 * Esta é a versão “depois”: os mesmos testes, ajustados só à forma nova dos executores (função e portas com grandeza) e
 * às grandezas sintéticas com espécie, mais os controles positivos e os testes de unidade dos domínios.
 *
 * Tudo roda em cópias temporárias do registro; grandezas, casos, módulos do app e valores marcados como sintéticos só
 * existem nessas cópias e não são dado de ninguém. Os títulos não citam IDs do registro (convenção da etapa K).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CLASSE_DE_COMPARACAO, compilar, type ResultadoCompilacao } from '../../tools/bcct/compilador';
import { EXECUTORES, type Executor } from '../../tools/bcct/referencia/executores';
import { pressaoSaturacao } from '../../tools/bcct/referencia/iapws-sr1-86';
import { abrangenciaDe, contemODominio, noDominio, pertence, regioesCobertas, type Dominio, type Intervalo, type Ponto, type Regiao } from '../../tools/bcct/dominios';
import { ARQ, codigosDeErro, com, compilarCopia, compilarCopiaAssincrona, errosDe, escrever, trocar } from './ajudantes';
import { PASTA_REGISTRO, RAIZ } from './amostras';

const comExecutor = (nome: string, mudar: Partial<Executor>): Record<string, Executor> => ({ ...EXECUTORES, [nome]: { ...EXECUTORES[nome], ...mudar } });
const estado = (r: ResultadoCompilacao, id: string) => r.estados.find((s) => s.id === id)!;

/** Grandeza sintética (só na cópia), com a mesma estrutura das reais. */
function grz(raiz: string, id: string, titulo: string, dimensao: string, unidadeSi: string, especie: string, extra = '') {
  escrever(
    raiz,
    `bcct/grandezas/${id}-sintetica.yaml`,
    [
      `id: ${id}`,
      'tipo: grandeza',
      `titulo: "${titulo} (sintética, só na cópia de teste)"`,
      'versao: 1',
      'situacao: Analisada',
      'natureza: consolidado',
      'revisao: R0',
      'estado: {conteudo: E2, validacao: VC0, autorizacao: A0}',
      'no_principal: TX-27.1',
      'simbolo: X',
      `especie: ${especie}`,
      `dimensao: ${dimensao}`,
      `unidade_si: "${unidadeSi}"`,
      extra,
      'fontes:',
      '  - ref: BIPM-SI-2019',
      '    local: "teste sintético"',
      'historico:',
      '  - {versao: 1, data: "2026-12-13", por: teste, nota: "sintética"}',
      '',
    ]
      .filter((l) => l !== '')
      .join('\n'),
  );
}

/**
 * Módulo do app escrito na cópia (sintético): uma função declarada, com o bloco de comentário dado, que chama a
 * implementação de referência do repositório real (o mesmo módulo que o compilador conhece, para a classe de erro de
 * domínio ser a mesma). Devolve a função, importada de fato da cópia.
 */
async function moduloDoApp(raiz: string, comentario: string, separar = false): Promise<(T: number) => unknown> {
  const ref = join(RAIZ, 'tools/bcct/referencia/iapws-sr1-86.ts').split('\\').join('/');
  escrever(raiz, 'src/core/exemplo.ts', [`import { saturacao } from '${ref}';`, '', comentario, ...(separar ? [''] : []), 'export function saturacaoDoApp(T: number) {', '  return saturacao(T);', '}', ''].join('\n'));
  const m = (await import(pathToFileURL(join(raiz, 'src/core/exemplo.ts')).href)) as { saturacaoDoApp: (T: number) => unknown };
  return m.saturacaoDoApp;
}

let real: ResultadoCompilacao;
beforeAll(() => {
  real = compilar({ raizRegistro: PASTA_REGISTRO, raizRepositorio: RAIZ });
});

// ------------------------------------------------------------------------------------------------ KP-01

describe('KP-01 · integridade da implementação verificada', () => {
  it('trocar só o caminho declarado do módulo por um arquivo do app com marcador não dá X1', () => {
    const ex = comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts' });
    const r = compilarCopia((raiz) => escrever(raiz, 'src/core/exemplo.ts', '// BCCT: PRP-0001\nexport const x = 1;\n'), { executores: ex });
    expect(estado(r, 'PRP-0001').execucao).toBe('X0');
    expect(com(r, 'executor-modulo-divergente').length).toBeGreaterThan(0);
    expect(r.evidencias.filter((e) => e.ambito === 'app')).toEqual([]);
  });

  it('arquivo do app que só reexporta a função de referência não dá X1', () => {
    const ex = comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts' });
    const r = compilarCopia((raiz) => escrever(raiz, 'src/core/exemplo.ts', "// BCCT: PRP-0001\nexport { saturacao } from '../../tools/bcct/referencia/iapws-sr1-86';\n"), { executores: ex });
    expect(estado(r, 'PRP-0001').execucao).toBe('X0');
    expect(com(r, 'executor-modulo-divergente').length).toBeGreaterThan(0);
  });

  it('função que não é a implementação declarada (constante) não sustenta evidência nem validação', () => {
    const ex = comExecutor('iapws-sr1-86/pressao', { funcao: () => 611.657 });
    const r = compilarCopia(() => {}, { executores: ex });
    expect(com(r, 'executor-modulo-divergente').length).toBeGreaterThan(0);
    expect(r.evidencias.filter((e) => e.cv === 'CV-0004')).toEqual([]);
    expect(com(r, 'vc-caso-falhou', 'PRP-0001')).toHaveLength(1);
  });

  it('função sem procedência (ligada por bind) roda, mas não produz evidência', () => {
    const ex = comExecutor('iapws-sr1-86/pressao', { funcao: pressaoSaturacao.bind(null) });
    const r = compilarCopia(() => {}, { executores: ex });
    expect(com(r, 'executor-sem-procedencia', 'CV-0004')).toHaveLength(1);
    expect(r.casos.find((c) => c.id === 'CV-0004/ponto-triplo')).toMatchObject({ situacao: 'passou', integro: false });
    expect(r.evidencias.filter((e) => e.cv === 'CV-0004')).toEqual([]);
    expect(com(r, 'vc-caso-falhou', 'PRP-0001')).toHaveLength(1);
  });

  it('marcador de outra entrada no mesmo arquivo não liga a função executada a essa entrada', () => {
    // CV-0002: os casos “diferencial-*” executam a forma diferencial (EQ-0001 com EQ-0002), não o modelo integrado.
    const indevidas = real.evidencias.filter((e) => e.entrada === 'MOD-0001' && /\/diferencial-/.test(e.caso));
    expect(indevidas).toEqual([]);
    expect(real.evidencias.filter((e) => e.entrada === 'MOD-0001').every((e) => e.funcao === 'pressaoIntegrada')).toBe(true);
  });

  it('a evidência registra a função executada, o módulo real, a declaração, o marcador e o hash do arquivo executado', () => {
    const p4 = real.evidencias.find((e) => e.entrada === 'PRP-0001' && e.caso === 'CV-0004/ponto-triplo')!;
    expect(p4.funcao).toBe('pressaoSaturacao');
    expect(p4.modulo).toBe('tools/bcct/referencia/iapws-sr1-86.ts');
    expect(p4.moduloDeclarado).toBe(p4.modulo);
    const fonte = readFileSync(join(RAIZ, p4.modulo), 'utf8').split('\n');
    const [, linhaDecl] = p4.declaracao.split(':');
    const [, linhaMarc] = p4.marcador.split(':');
    expect(fonte[Number(linhaDecl) - 1]).toMatch(/function pressaoSaturacao\(/);
    expect(fonte[Number(linhaMarc) - 1]).toMatch(/BCCT: PRP-0001/);
    expect(Number(linhaMarc)).toBeLessThan(Number(linhaDecl));
    expect(p4.sha256).toBe(createHash('sha256').update(readFileSync(join(RAIZ, p4.modulo))).digest('hex'));
  });

  it('controle positivo: a função do app, declarada com o marcador e de fato executada, dá X1 (e a falta de autorização continua erro)', async () => {
    const r = await compilarCopiaAssincrona(async (raiz) => {
      const fn = await moduloDoApp(raiz, '// BCCT: PRP-0001\n/** Saturação da água (sintético, só na cópia de teste). */');
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn }) };
    });
    expect(estado(r, 'PRP-0001').execucao).toBe('X1');
    const ev = r.evidencias.filter((e) => e.cv === 'CV-0003');
    expect(ev.length).toBeGreaterThan(0);
    expect(ev.every((e) => e.ambito === 'app' && e.funcao === 'saturacaoDoApp' && e.modulo === 'src/core/exemplo.ts')).toBe(true);
    expect(codigosDeErro(r)).toEqual(['execucao-sem-autorizacao']);
  });

  it('marcador no topo do arquivo, fora do bloco de comentário da declaração, não liga a função executada', async () => {
    const r = await compilarCopiaAssincrona(async (raiz) => {
      const fn = await moduloDoApp(raiz, '// BCCT: PRP-0001', true);
      return { executores: comExecutor('iapws-sr1-86/saturacao', { modulo: 'src/core/exemplo.ts', funcao: fn }) };
    });
    expect(estado(r, 'PRP-0001').execucao).toBe('X0');
    expect(com(r, 'evidencia-sem-implementacao', 'CV-0003')).toHaveLength(1);
  });
});

// ------------------------------------------------------------------------------------------------ KP-02

describe('KP-02 · identidade semântica das grandezas', () => {
  it('pressão esperada em J/m³ (unidade de densidade volumétrica de energia, mesma dimensão) é recusada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'p: {valor: "611.657", unidade: Pa}', 'p: {valor: "611.657", unidade: J/m3}'));
    expect(com(r, 'unidade-nao-aceita', 'CV-0004')).toHaveLength(1);
  });

  it('saída do executor declarada em J/m³ para a pressão é recusada', () => {
    const ex = comExecutor('iapws-sr1-86/pressao', { saidas: { p: { grandeza: 'GRZ-0001', unidade: 'J/m3' } } });
    const r = compilarCopia(() => {}, { executores: ex });
    expect(com(r, 'unidade-nao-aceita').length).toBeGreaterThan(0);
  });

  it('tolerância de pressão em J/m³ é recusada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'incerteza_da_referencia: {valor: "0.010", unidade: Pa,', 'incerteza_da_referencia: {valor: "0.010", unidade: J/m3,'));
    expect(com(r, 'unidade-nao-aceita', 'CV-0004')).toHaveLength(1);
  });

  it('porta de executor com grandeza de classe dimensional (sem identidade) é recusada', () => {
    const ex = comExecutor('iapws-sr1-86/pressao', { saidas: { p: { grandeza: 'GRZ-0004', unidade: 'J/(mol*K)' } } });
    const r = compilarCopia(() => {}, { executores: ex });
    expect(com(r, 'executor-porta-invalida', 'CV-0004')).toHaveLength(1);
  });

  it('escopo que declara outra grandeza de mesma dimensão (densidade volumétrica de energia) é recusado', () => {
    const r = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0900', 'Densidade volumétrica de energia', '{massa: 1, comprimento: -1, tempo: -2}', 'J/m3', 'densidade-volumetrica-de-energia');
      trocar(raiz, ARQ.CV4, 'grandezas: [GRZ-0001]', 'grandezas: [GRZ-0900]');
    });
    expect(com(r, 'escopo-grandeza-nao-comparada', 'CV-0004')).toHaveLength(1);
  });

  it('entropia específica comparada não valida calor específico nem constante específica do gás', () => {
    const r = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0901', 'Capacidade térmica específica', '{comprimento: 2, tempo: -2, temperatura_termodinamica: -1}', 'J/(kg*K)', 'capacidade-termica-especifica');
      trocar(raiz, ARQ.CV4, 'executor: iapws-sr1-86/pressao', 'executor: iapws-sr1-86/saturacao');
      trocar(raiz, ARQ.CV4, 'p: {valor: "611.657", unidade: Pa}', 's_v: {valor: "9.154e3", unidade: J/(kg*K)}');
      trocar(raiz, ARQ.CV4, 'incerteza_da_referencia: {valor: "0.010", unidade: Pa, natureza: a-confirmar}', 'incerteza_da_referencia: {valor: "1", unidade: J/(kg*K), natureza: a-confirmar}');
      trocar(raiz, ARQ.CV4, 'grandezas: [GRZ-0001]', 'grandezas: [GRZ-0901, GRZ-0012]');
    });
    expect(com(r, 'escopo-grandeza-nao-comparada', 'CV-0004')).toHaveLength(2);
  });

  it('identidade por e_um tem direção: a grandeza geral é demonstrada pela específica, não o contrário', () => {
    const dim = '{massa: 1, comprimento: -1, tempo: -2}';
    const geral = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0905', 'Pressão em geral', dim, 'Pa', 'pressao');
      trocar(raiz, ARQ.GRZ1, '\nfontes:\n', '\nrelacoes:\n  - {tipo: e_um, alvo: GRZ-0905}\nfontes:\n');
      trocar(raiz, ARQ.CV4, 'grandezas: [GRZ-0001]', 'grandezas: [GRZ-0905]');
    });
    expect(com(geral, 'escopo-grandeza-nao-comparada', 'CV-0004')).toEqual([]);
    const especifica = compilarCopia((raiz) => {
      grz(raiz, 'GRZ-0906', 'Pressão de vapor no ponto triplo', dim, 'Pa', 'pressao', 'relacoes:\n  - {tipo: e_um, alvo: GRZ-0001}');
      trocar(raiz, ARQ.CV4, 'grandezas: [GRZ-0001]', 'grandezas: [GRZ-0906]');
    });
    expect(com(especifica, 'escopo-grandeza-nao-comparada', 'CV-0004')).toHaveLength(1);
  });

  it('joule numa grandeza de torque é recusado (BIPM-SI-2019, p. 136)', () => {
    const r = compilarCopia((raiz) => grz(raiz, 'GRZ-0902', 'Momento de força (torque)', '{massa: 1, comprimento: 2, tempo: -2}', 'J', 'momento-de-forca'));
    expect(com(r, 'unidade-reservada', 'GRZ-0902')).toHaveLength(1);
  });

  it('hertz numa grandeza de atividade é recusado, e becquerel numa frequência também (Tabela 4, nota (d), p. 134)', () => {
    const r = compilarCopia((raiz) => grz(raiz, 'GRZ-0903', 'Atividade de um radionuclídeo', '{tempo: -1}', 'Hz', 'atividade'));
    expect(com(r, 'unidade-reservada', 'GRZ-0903')).toHaveLength(1);
    const r2 = compilarCopia((raiz) => grz(raiz, 'GRZ-0907', 'Frequência', '{tempo: -1}', 'Bq', 'frequencia'));
    expect(com(r2, 'unidade-reservada', 'GRZ-0907')).toHaveLength(1);
    const ok = compilarCopia((raiz) => grz(raiz, 'GRZ-0908', 'Frequência', '{tempo: -1}', 'Hz', 'frequencia'));
    expect(com(ok, 'unidade-reservada')).toEqual([]);
  });

  it('diferença de temperatura não aceita °C com deslocamento (BIPM-SI-2019, p. 136)', () => {
    const r = compilarCopia((raiz) => grz(raiz, 'GRZ-0904', 'Diferença de temperatura', '{temperatura_termodinamica: 1}', 'K', 'diferenca-de-temperatura', 'unidades_aceitas:\n  - {unidade: "°C", fator: 1, deslocamento: 273.15}'));
    expect(com(r, 'unidade-afim-indevida', 'GRZ-0904')).toHaveLength(1);
  });

  it('a grandeza de classe dimensional fica visível como aviso onde é usada (não é apagada)', () => {
    expect(com(real, 'grandeza-classe-dimensional').map((d) => d.id).sort()).toEqual(['CST-0001', 'EQ-0002']);
    expect(com(real, 'grandeza-classe-dimensional').every((d) => d.nivel === 'aviso')).toBe(true);
  });
});

// ------------------------------------------------------------------------------------------------ KP-03

/**
 * CV-0004 sintético com casos a mais (temperaturas em K); os valores esperados saem da implementação de referência e
 * o domínio investigado passa a ser o intervalo inteiro da fonte (só na cópia).
 */
function cv4ComPontos(raiz: string, temperaturas: string[], abrangencia = 'regional') {
  if (abrangencia !== 'pontual') trocar(raiz, ARQ.CV4, 'abrangencia: pontual', `abrangencia: ${abrangencia}`);
  trocar(raiz, ARQ.CV4, 'valores: ["273.16"]', 'intervalos:\n        - {min: "273.16", min_incluso: true, max: "647.096", max_incluso: true}');
  const ent = temperaturas.map((t) => `    - rotulo: sintetico-${t.replace('.', '-')}-k\n      T: {valor: "${t}", unidade: K}\n`).join('');
  const sai = temperaturas.map((t) => `    - rotulo: sintetico-${t.replace('.', '-')}-k\n      p: {valor: "${pressaoSaturacao(Number(t)).toPrecision(12)}", unidade: Pa}\n`).join('');
  trocar(raiz, ARQ.CV4, '      T: {valor: "273.16", unidade: K}\n', `      T: {valor: "273.16", unidade: K}\n${ent}`);
  trocar(raiz, ARQ.CV4, '      p: {valor: "611.657", unidade: Pa}\n', `      p: {valor: "611.657", unidade: Pa}\n${sai}`);
}
/**
 * Espaçamento máximo justificado e autorrevisão (R1) do caso, só na cópia: desde a etapa L (AF-06) a interpolação só
 * conta com revisão R1 ou acima (BCCT-06 §3.7; R1 não pede registro).
 */
const espacamento = (raiz: string, k: string) => {
  trocar(raiz, ARQ.CV4, 'escopo:\n', `cobertura:\n  espacamento_maximo:\n    T: {valor: "${k}", unidade: K, justificativa: "sintética, só na cópia de teste"}\nescopo:\n`);
  trocar(raiz, ARQ.CV4, 'revisao: R0', 'revisao: R1');
};

describe('KP-03 · cobertura efetiva da validação', () => {
  it('dois pontos distantes não validam a região entre eles (antes: “regional” de 273,16 K a 300 K)', () => {
    const r = compilarCopia((raiz) => cv4ComPontos(raiz, ['300']));
    expect(com(r, 'escopo-abrangencia-incoerente', 'CV-0004')).toHaveLength(1);
    const esc = estado(r, 'PRP-0001').escopoValidacao!;
    expect(esc.abrangencia).toBe('pontual');
    expect(esc.regioes).toEqual([]);
    expect(esc.pontos.map((p) => p.coordenadas.T)).toEqual([273.16, 300]);
  });

  it('controle positivo: com espaçamento máximo justificado, conta só a região entre pontos vizinhos testados, sem extrapolar', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['290', '300']);
      espacamento(raiz, '20');
    });
    expect(errosDe(r)).toEqual([]);
    const esc = estado(r, 'PRP-0001').escopoValidacao!;
    expect(esc.abrangencia).toBe('regional');
    expect(esc.regioes.map((g) => [g.intervalos.T.min, g.intervalos.T.max])).toEqual([[273.16, 300]]);
  });

  it('lacuna maior que o espaçamento fica sem cobertura, mesmo entre pontos testados', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['290', '350']);
      espacamento(raiz, '20');
    });
    const esc = estado(r, 'PRP-0001').escopoValidacao!;
    expect(esc.regioes.map((g) => [g.intervalos.T.min, g.intervalos.T.max])).toEqual([[273.16, 290]]);
    expect(esc.regioes.some((g) => pertence(320, g.intervalos.T))).toBe(false);
  });

  it('ponto executado fora do domínio investigado pelo caso é erro', () => {
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['300']);
      trocar(raiz, ARQ.CV4, 'intervalos:\n        - {min: "273.16", min_incluso: true, max: "647.096", max_incluso: true}', 'valores: ["273.16"]');
    });
    expect(com(r, 'ponto-fora-do-dominio-investigado', 'CV-0004')).toHaveLength(1);
  });

  it('ponto de outra categoria (outro fluido) não valida a entrada: fica fora do domínio declarado e não conta', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'fluido: [agua-ordinaria]', 'fluido: [agua-pesada]'));
    expect(com(r, 'cobertura-fora-do-dominio-declarado', 'CV-0004')).toMatchObject([{ nivel: 'aviso' }]);
    expect(com(r, 'vc-fora-do-dominio-declarado', 'PRP-0001')).toMatchObject([{ nivel: 'erro' }]);
    expect(estado(r, 'PRP-0001').dominios!.validado.vc1.pontos).toEqual([]);
  });

  it('ponto fora do intervalo declarado (extrapolação) não conta como cobertura', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, ARQ.PRP1, 'max: "647.096", max_incluso: true', 'max: "273.16", max_incluso: true');
      cv4ComPontos(raiz, ['300'], 'pontual');
    });
    const v = estado(r, 'PRP-0001').dominios!.validado.vc1;
    expect(v.pontos.map((p) => p.coordenadas.T)).toEqual([273.16]);
    expect(v.foraDoDeclarado.map((p) => p.coordenadas.T)).toEqual([300]);
  });

  it('entrada do caso que não é eixo do domínio não é projetada (a cobertura ignoraria essa variável)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.PRP1, '    - nome: T\n      grandeza: GRZ-0002', '    - nome: Tx\n      grandeza: GRZ-0002'));
    expect(com(r, 'dominio-entrada-sem-eixo').length).toBeGreaterThan(0);
    expect(estado(r, 'PRP-0001').dominios!.validado.vc1.pontos).toEqual([]);
  });
});

// ------------------------------------------------------------------------------------------------ K-AUD-09

describe('K-AUD-09 · domínios declarado, investigado, verificado e validado', () => {
  it('a entrada declara o domínio de validade estruturado e o estado compilado separa os quatro domínios', () => {
    const d = estado(real, 'PRP-0001').dominios!;
    expect(Object.keys(d).sort()).toEqual(['declarado', 'investigado', 'validado', 'verificado']);
    expect(d.declarado!.eixos[0]).toMatchObject({ nome: 'T', grandeza: 'GRZ-0002', unidade: 'K', conjunto: [{ min: 273.16, max: 647.096, minIncluso: true, maxIncluso: true }] });
    expect(d.investigado.map((i) => i.cv)).toEqual(['CV-0004']);
    expect(d.verificado.cvs).toEqual(['CV-0003']);
    expect(d.validado.vc1).toMatchObject({ abrangencia: 'pontual', cvs: ['CV-0004'], regioes: [] });
    expect(d.validado.vc2).toMatchObject({ abrangencia: 'nenhuma', pontos: [] });
  });

  it('controle positivo: “abrangente” é representável quando a cobertura demonstrada contém todo o domínio declarado', () => {
    const ts = ['300', '330', '360', '390', '420', '450', '480', '510', '540', '570', '600', '630', '647.096'];
    const r = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ts, 'abrangente');
      espacamento(raiz, '30');
    });
    expect(errosDe(r)).toEqual([]);
    expect(estado(r, 'PRP-0001').escopoValidacao!.abrangencia).toBe('abrangente');
  });

  it('“abrangente” com uma lacuna, ou sem chegar ao limite superior (extrapolação), é recusado', () => {
    const lacuna = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['300', '330', '360', '390', '420', '450', '480', '510', '600', '630', '647.096'], 'abrangente');
      espacamento(raiz, '30');
    });
    expect(com(lacuna, 'escopo-abrangencia-incoerente', 'CV-0004')).toHaveLength(1);
    expect(estado(lacuna, 'PRP-0001').escopoValidacao!.abrangencia).toBe('regional');
    const curto = compilarCopia((raiz) => {
      cv4ComPontos(raiz, ['300', '330', '360', '390', '420', '450', '480', '510', '540', '570', '600', '630'], 'abrangente');
      espacamento(raiz, '30');
    });
    expect(com(curto, 'escopo-abrangencia-incoerente', 'CV-0004')).toHaveLength(1);
  });

  it('a capacidade de representar “abrangente” não promove nada: tudo continua em R0 e A0, a VC1 continua pontual', () => {
    const conhecimento = real.estados.filter((s) => s.autorizacao !== undefined);
    expect(conhecimento.length).toBeGreaterThan(0);
    expect(conhecimento.every((s) => s.autorizacao === 'A0')).toBe(true);
    expect(real.estados.filter((s) => s.revisao !== undefined).every((s) => s.revisao === 'R0')).toBe(true);
    expect(real.estados.filter((s) => s.validacao && s.validacao !== 'VC0').map((s) => `${s.id} ${s.validacao}`)).toEqual(['PRP-0001 VC1']);
    expect(estado(real, 'PRP-0001').escopoValidacao!.abrangencia).toBe('pontual');
    expect(real.estados.every((s) => s.execucao === 'X0')).toBe(true);
  });
});

// ------------------------------------------------------------------------------------------------ dominios.ts

const iv = (min: number, max: number, minIncluso = true, maxIncluso = true): Intervalo => ({ min, max, minIncluso, maxIncluso });
const dom = (conjunto: Intervalo[], extra: Partial<Dominio> = {}): Dominio => ({
  eixos: [{ nome: 'x', grandeza: 'GRZ-0002', unidade: 'K', conjunto, discreto: false }],
  categorias: {},
  excluidas: [],
  restricoes: [],
  condicoesDeContorno: [],
  hipoteses: [],
  ...extra,
});
const pts = (xs: number[], cats: Record<string, string> = {}): Ponto[] => xs.map((x, i) => ({ coordenadas: { x }, categorias: cats, cv: 'sintetico', caso: `sintetico/${i}` }));
const regs = (xs: number[], d: number, cats: Record<string, string> = {}): Regiao[] =>
  regioesCobertas(
    xs.map((x) => ({ x })),
    ['x'],
    { x: d },
  ).regioes.map((intervalos) => ({ intervalos, categorias: cats, cv: 'sintetico' }));

describe('Domínios e cobertura (tools/bcct/dominios.ts)', () => {
  it('sem espaçamento declarado, pontos não formam região: o mínimo e o máximo não bastam', () => {
    expect(regioesCobertas([{ x: 0 }, { x: 10 }], ['x'], {}).regioes).toEqual([]);
    expect(abrangenciaDe(pts([0, 10]), [], dom([iv(0, 10)])).abrangencia).toBe('pontual');
  });

  it('grade 2D: sem um dos cantos, a célula não é coberta', () => {
    const tres = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ];
    const dentro = (rs: Record<string, Intervalo>[]) => rs.some((r) => pertence(0.5, r.x) && pertence(0.5, r.y));
    expect(dentro(regioesCobertas(tres, ['x', 'y'], { x: 1, y: 1 }).regioes)).toBe(false);
    expect(dentro(regioesCobertas([...tres, { x: 1, y: 1 }], ['x', 'y'], { x: 1, y: 1 }).regioes)).toBe(true);
  });

  it('extrapolação nunca é coberta: o domínio até 4 não é contido por pontos até 3', () => {
    const p = pts([0, 1, 2, 3]);
    expect(contemODominio(dom([iv(0, 4)]), p, regs([0, 1, 2, 3], 1)).contem).toBe(false);
    expect(contemODominio(dom([iv(0, 3)]), p, regs([0, 1, 2, 3], 1)).contem).toBe(true);
  });

  it('limites abertos e fechados são conferidos de forma exata', () => {
    const aberta: Regiao = { intervalos: { x: iv(0, 1, false, false) }, categorias: {}, cv: 'sintetico' };
    expect(contemODominio(dom([iv(0, 1, false, false)]), pts([0.5]), [aberta]).contem).toBe(true);
    expect(contemODominio(dom([iv(0, 1)]), pts([0.5]), [aberta]).contem).toBe(false);
    expect(contemODominio(dom([iv(0, 1)]), pts([0.5, 0, 1]), [aberta]).contem).toBe(true);
    expect(noDominio(dom([iv(0, 1, false, true)]), { x: 0 }, {}).dentro).toBe(false);
    expect(noDominio(dom([iv(0, 1, false, true)]), { x: 1 }, {}).dentro).toBe(true);
  });

  it('regiões excluídas saem do que precisa ser coberto, e um ponto nelas está fora do domínio', () => {
    const xs = [0, 1, 2, 3.5, 4];
    const semExclusao = dom([iv(0, 4)]);
    const comExclusao = dom([iv(0, 4)], { excluidas: [{ eixos: { x: [iv(2, 3.5, false, false)] }, motivo: 'sintético' }] });
    expect(contemODominio(semExclusao, pts(xs), regs(xs, 1)).contem).toBe(false);
    expect(contemODominio(comExclusao, pts(xs), regs(xs, 1)).contem).toBe(true);
    expect(noDominio(comExclusao, { x: 3 }, {}).dentro).toBe(false);
  });

  it('domínio discreto é coberto pelos próprios valores testados; faltando um, não', () => {
    const discreto = dom([iv(1, 1), iv(2, 2), iv(3, 3)]);
    expect(contemODominio(discreto, pts([1, 2, 3]), []).contem).toBe(true);
    expect(contemODominio(discreto, pts([1, 3]), []).contem).toBe(false);
  });

  it('cada combinação de categorias precisa da própria cobertura', () => {
    const d = dom([iv(0, 1)], { categorias: { fluido: ['a', 'b'] } });
    const soA = [...pts([0, 1], { fluido: 'a' })];
    expect(contemODominio(d, soA, regs([0, 1], 1, { fluido: 'a' })).contem).toBe(false);
    expect(contemODominio(d, [...soA, ...pts([0, 1], { fluido: 'b' })], [...regs([0, 1], 1, { fluido: 'a' }), ...regs([0, 1], 1, { fluido: 'b' })]).contem).toBe(true);
  });
});

// ------------------------------------------------------------------------------------------------ harmonização

describe('Harmonização · classes de comparação e níveis de validação', () => {
  it('as quatro classes de comparação: matemática, computacional, cruzada e empírica', () => {
    expect(CLASSE_DE_COMPARACAO).toEqual({
      matematica: 'verificacao-matematica',
      implementacao: 'verificacao-computacional',
      dados: 'verificacao-cruzada',
      modelo: 'verificacao-cruzada',
      experimento: 'validacao-empirica',
      campo: 'validacao-empirica',
      revisor: null,
    });
    expect(real.casos.map((c) => `${c.cv} ${c.comparacao}`).filter((x, i, a) => a.indexOf(x) === i)).toEqual([
      'CV-0001 verificacao-computacional',
      'CV-0002 verificacao-cruzada',
      'CV-0003 verificacao-computacional',
      'CV-0004 validacao-empirica',
    ]);
  });

  it('BCCT-10 §1.3: o critério de VC2 não aceita concordância com outra formulação', () => {
    const doc = readFileSync(join(RAIZ, 'docs/bcct/BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md'), 'utf8');
    const vc2 = doc.split('\n').find((l) => l.startsWith('| **VC2** |'))!;
    expect(vc2).not.toMatch(/outra formulação concordam/);
  });

  it('BCCT-12 §7.9: a tabela dos graus de independência tem a comparação matemática', () => {
    const doc = readFileSync(join(RAIZ, 'docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md'), 'utf8');
    const linha = doc.split('\n').find((l) => l.startsWith('| **Matemática**'));
    expect(linha).toMatch(/verificação matemática/);
  });

  it('caso de verificação com independência experimento é recusado: comparação com medição é validação', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV3, 'independencia: implementacao', 'independencia: experimento'));
    expect(com(r, 'classe-de-comparacao-incoerente', 'CV-0003')).toHaveLength(1);
  });

  it('caso de validação com independência entre modelos é recusado e não sobe a VC', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV4, 'independencia: experimento', 'independencia: modelo'));
    expect(com(r, 'classe-de-comparacao-incoerente', 'CV-0004')).toHaveLength(1);
    expect(com(r, 'vc-sem-evidencia', 'PRP-0001')).toHaveLength(1);
  });

  it('controle positivo: independência “matematica” é aceita e classificada como verificação matemática', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CV1, 'independencia: implementacao', 'independencia: matematica'));
    expect(errosDe(r)).toEqual([]);
    expect(r.casos.find((c) => c.cv === 'CV-0001')!.comparacao).toBe('verificacao-matematica');
  });

  it('concordância entre formulações (verificação cruzada) não sustenta VC1', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.MOD1, 'validacao: VC0', 'validacao: VC1'));
    expect(com(r, 'vc-sem-evidencia', 'MOD-0001')).toHaveLength(1);
  });
});
