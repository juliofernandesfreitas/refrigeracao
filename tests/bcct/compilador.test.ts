/**
 * BCCT · etapa K · testes de conformidade do compilador (tools/bcct/compilador.ts) e do piloto científico.
 *
 * Duas partes:
 *   1. o registro real (bcct/) compila sem erro, os casos CV rodam e passam, e os estados não sobem sozinhos;
 *   2. casos inválidos, cada um numa cópia temporária do registro com uma única mudança.
 *
 * Os títulos só citam um ID quando o teste roda de fato a implementação daquela entrada (geram testado_por,
 * BCCT-12 §5.4). Os testes de comportamento do compilador usam cópias alteradas e não citam IDs no título.
 * Os IDs da série 9000 são sintéticos (como na etapa J) e só existem dentro das cópias temporárias.
 *
 * Com BCCT_RELATORIO=<arquivo>, o relatório do registro real é gravado nesse arquivo (para o pacote da etapa).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { compilar, formaNormal, meioUltimoAlgarismo, relatorioMarkdown, type Camada, type ResultadoCompilacao } from '../../tools/bcct/compilador';
import { lerCatalogo } from '../../tools/bcct/catalogo';
import { lerUnidade, paraSIExato } from '../../tools/bcct/unidades';
import { PASTA_REGISTRO, RAIZ } from './amostras';

const CATALOGO = lerCatalogo(RAIZ);
const EQ1 = 'bcct/disciplinas/TX-07/equacoes/EQ-0001-clausius-clapeyron.yaml';
const CPT1 = 'bcct/disciplinas/TX-07/conceitos/CPT-0001-equilibrio-liquido-vapor.yaml';
const CV1 = 'bcct/validacao/casos/CV-0001-clapeyron-tabela-iapws.yaml';
const CV3 = 'bcct/validacao/casos/CV-0003-implementacao-iapws-sr1-86.yaml';
const CV4 = 'bcct/validacao/casos/CV-0004-ponto-triplo-medido.yaml';
const CAU2 = 'bcct/causais/CAU-0002-nao-condensaveis-subresfriamento.yaml';
const CAU5 = 'bcct/causais/CAU-0005-baixa-vazao-de-ar-subresfriamento.yaml';
const GRZ1 = 'bcct/grandezas/GRZ-0001-pressao-absoluta.yaml';
const GRZ12 = 'bcct/grandezas/GRZ-0012-constante-especifica-do-gas.yaml';
const CST1 = 'bcct/grandezas/CST-0001-constante-molar-dos-gases.yaml';
const ORACULO = 'tools/bcct/oraculos/clapeyron_iapws.py';

/** Copia o registro e as ferramentas para uma raiz temporária, aplica a mudança e compila. */
function compilarCopia(mudar: (raiz: string) => void): ResultadoCompilacao {
  const raiz = mkdtempSync(join(tmpdir(), 'bcct-k-'));
  try {
    cpSync(PASTA_REGISTRO, join(raiz, 'bcct'), { recursive: true });
    cpSync(join(RAIZ, 'tools/bcct'), join(raiz, 'tools/bcct'), { recursive: true });
    mudar(raiz);
    return compilar({ raizRegistro: join(raiz, 'bcct'), raizRepositorio: raiz, catalogo: CATALOGO, pastasApp: ['src'], pastasTestes: ['tests'] });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}
function trocar(raiz: string, rel: string, de: string | RegExp, para: string) {
  const c = join(raiz, rel);
  const antes = readFileSync(c, 'utf8');
  const depois = antes.replace(de, para);
  if (depois === antes) throw new Error(`trecho não encontrado em ${rel}: ${String(de)}`);
  writeFileSync(c, depois);
}
function escrever(raiz: string, rel: string, texto: string) {
  mkdirSync(dirname(join(raiz, rel)), { recursive: true });
  writeFileSync(join(raiz, rel), texto);
}
const com = (r: ResultadoCompilacao, codigo: string, id?: string) => r.diagnosticos.filter((d) => d.codigo === codigo && (id === undefined || d.id === id));
const camadaDe = (r: ResultadoCompilacao, codigo: string): Camada | undefined => r.diagnosticos.find((d) => d.codigo === codigo)?.camada;
const errosDe = (r: ResultadoCompilacao) => r.diagnosticos.filter((d) => d.nivel === 'erro').map((d) => `${d.codigo} ${d.id ?? d.arquivo ?? ''}: ${d.mensagem}`);

// ------------------------------------------------------------------------------------------- registro real

describe('BCCT · compilador · registro real do piloto', () => {
  let r: ResultadoCompilacao;
  beforeAll(() => {
    r = compilar({ raizRegistro: PASTA_REGISTRO, raizRepositorio: RAIZ });
    if (process.env.BCCT_RELATORIO) writeFileSync(process.env.BCCT_RELATORIO, relatorioMarkdown(r));
  });

  it('compila sem erro, com as entradas reais esperadas por tipo', () => {
    expect(errosDe(r)).toEqual([]);
    expect(r.porTipo).toEqual({ cau: 5, cpt: 1, eq: 2, mod: 1, fonte: 15, cst: 1, grz: 8, opo: 1, prp: 1, rin: 1, cv: 4 });
  });

  it('os avisos são exatamente as pendências conhecidas do piloto', () => {
    const avisos = r.diagnosticos.filter((d) => d.nivel === 'aviso').map((d) => `${d.codigo} ${d.id}`).sort();
    expect(avisos).toEqual([
      'cau-sem-evidencia-contra CAU-0003',
      'cau-sem-evidencia-contra CAU-0004',
      'cau-sem-evidencia-contra CAU-0005',
      'rin-nao-discrimina RIN-0001',
      'uso-sem-autorizacao MOD-0001',
    ]);
  });

  it('EQ-0001 e MOD-0001: a forma geral de Clapeyron reproduz h_lv da Tabela 1 (CV-0001), inclusive no ponto crítico', () => {
    const casos = r.casos.filter((c) => c.cv === 'CV-0001');
    expect(casos.map((c) => `${c.rotulo} ${c.situacao}`)).toEqual(['ponto-triplo passou', 'ebulicao-normal passou', 'ponto-critico passou']);
    expect(casos.find((c) => c.rotulo === 'ponto-critico')!.comparacoes[0].obtido).toBe(0);
  });

  it('EQ-0001, MOD-0001 e EQ-0002: as aproximações de Clausius-Clapeyron erram com o sinal e o tamanho previstos (CV-0002)', () => {
    const casos = r.casos.filter((c) => c.cv === 'CV-0002');
    expect(casos).toHaveLength(5);
    expect(casos.every((c) => c.situacao === 'passou')).toBe(true);
    const desvio = (rotulo: string) => casos.find((c) => c.rotulo === rotulo)!.comparacoes[0].desvioRelativo!;
    expect(desvio('diferencial-ponto-triplo')).toBeLessThan(0);
    expect(desvio('diferencial-ebulicao-normal')).toBeCloseTo(-0.0159, 4);
    expect(desvio('integrada-hlv-em-T1')).toBeCloseTo(0.226, 3);
    expect(desvio('integrada-hlv-em-T2')).toBeCloseTo(-0.27, 2);
    expect(desvio('integrada-hlv-medio')).toBeCloseTo(-0.0537, 4);
  });

  it('PRP-0001: a implementação de referência reproduz a Tabela 1 e recusa fora do domínio (CV-0003); a medição do ponto triplo confere (CV-0004)', () => {
    const c3 = r.casos.filter((c) => c.cv === 'CV-0003');
    expect(c3.every((c) => c.situacao === 'passou')).toBe(true);
    expect(c3.filter((c) => c.comparacoes.length).flatMap((c) => c.comparacoes)).toHaveLength(30);
    expect(c3.filter((c) => c.motivo?.startsWith('recusado')).map((c) => c.rotulo)).toEqual(['abaixo-do-ponto-triplo', 'acima-do-ponto-critico']);
    const c4 = r.casos.filter((c) => c.cv === 'CV-0004');
    expect(c4.map((c) => c.situacao)).toEqual(['passou']);
    expect(c4[0].independencia).toBe('experimento');
  });

  it('os cinco níveis ficam separados: E3 não implica validação, verificação não sobe VC, nada é autorizado', () => {
    const est = new Map(r.estados.map((s) => [s.id, s]));
    expect(est.get('EQ-0001')).toMatchObject({ conteudo: 'E3', validacao: 'VC0', autorizacao: 'A0', execucao: 'X0', uso: 'U0' });
    expect(est.get('MOD-0001')).toMatchObject({ conteudo: 'E3', validacao: 'VC0', autorizacao: 'A0', execucao: 'X0', uso: 'U1' });
    expect(est.get('PRP-0001')).toMatchObject({ validacao: 'VC1', autorizacao: 'A0', execucao: 'X0' });
    // A oportunidade não tem os eixos de estado (o esquema de OPO usa a situação própria do BCCT-11 §15).
    const conhecimento = r.estados.filter((s) => s.tipo !== 'opo');
    expect(r.estados.find((s) => s.tipo === 'opo')).toMatchObject({ autorizacao: undefined, execucao: 'X0', uso: 'U0' });
    expect(conhecimento.every((s) => s.autorizacao === 'A0')).toBe(true);
    expect(r.estados.every((s) => s.execucao === 'X0')).toBe(true);
    expect(conhecimento.filter((s) => s.validacao !== 'VC0').map((s) => s.id)).toEqual(['PRP-0001']);
    expect(conhecimento.every((s) => s.revisao === 'R0')).toBe(true);
  });

  it('gera implementado_em só no código de referência (nenhum marcador no app) e testado_por pelos títulos', () => {
    const geradas = r.arestas.filter((a) => a.origem === 'gerada');
    const impl = geradas.filter((a) => a.tipo === 'implementado_em');
    expect(new Set(impl.map((a) => a.de))).toEqual(new Set(['EQ-0001', 'MOD-0001', 'PRP-0001']));
    expect(impl.every((a) => a.nota === 'referencia' && a.para.startsWith('tools/bcct/referencia/'))).toBe(true);
    expect(r.marcadores.filter((m) => m.ambito === 'app')).toEqual([]);
    const testados = new Set(geradas.filter((a) => a.tipo === 'testado_por').map((a) => a.de));
    for (const id of ['EQ-0001', 'MOD-0001', 'EQ-0002', 'PRP-0001', 'CV-0001', 'CV-0002', 'CV-0003', 'CV-0004']) expect(testados).toContain(id);
  });

  it('gera as inversas e as arestas implícitas (fontes, grandezas das variáveis, equações do modelo)', () => {
    const tem = (de: string, tipo: string, para: string) => r.arestas.some((a) => a.de === de && a.tipo === tipo && a.para === para);
    expect(tem('CPT-0001', 'base_de', 'EQ-0001')).toBe(true);
    expect(tem('EQ-0001', 'aproximada_por', 'MOD-0001')).toBe(true);
    expect(tem('PRP-0001', 'validada_por', 'CV-0004')).toBe(true);
    expect(tem('EQ-0001', 'usa_grandeza', 'GRZ-0010')).toBe(true);
    expect(tem('GRZ-0010', 'usada_em', 'EQ-0001')).toBe(true);
    expect(tem('MOD-0001', 'depende_de', 'EQ-0002')).toBe(true);
    expect(tem('EQ-0001', 'cita', 'IAPWS-SR1-86-1992')).toBe(true);
    expect(tem('TER-002', 'usa', 'MOD-0001')).toBe(true);
  });

  it('o índice de hipóteses concorrentes da regra de não condensáveis separa a baixa vazão de ar e não a sobrecarga, sem pesos', () => {
    const h = r.hipoteses.find((x) => x.regra === 'RIN-0001')!;
    expect(h.hipotese).toBe('gases-nao-condensaveis');
    expect(h.forca).toBe('fraca');
    const por = new Map(h.concorrentes.map((c) => [c.causa, c]));
    expect(por.get('baixa-vazao-de-ar-no-condensador')).toMatchObject({ discriminada: true });
    expect(por.get('baixa-vazao-de-ar-no-condensador')!.contrarias[0]).toMatch(/^subresfriamento acima/);
    expect(por.get('sobrecarga-de-fluido')).toMatchObject({ discriminada: false, desconhecidas: ['pressao-de-condensacao acima'] });
    expect(JSON.stringify(h)).not.toMatch(/probabilidade|peso/);
  });

  it('o relatório separa as cinco camadas e é determinístico', () => {
    const md = relatorioMarkdown(r);
    for (const t of ['1. Validação estrutural', '2. Verificação matemática', '3. Verificação computacional', '4. Validação científica', '5. Autorização operacional']) expect(md).toContain(t);
    expect(md).not.toMatch(/\/home\/|\/tmp\//);
    expect(relatorioMarkdown(compilar({ raizRegistro: PASTA_REGISTRO, raizRepositorio: RAIZ }))).toBe(md);
  });
});

// ------------------------------------------------------------------------------------------- utilidades

describe('BCCT · compilador · utilidades', () => {
  it('forma normal de ID: a largura do número não conta', () => {
    expect(formaNormal('EQ-0001')).toBe(formaNormal('EQ-00001'));
    expect(formaNormal('TX-07.5')).toBe('TX-7.5');
    expect(formaNormal('EQ-10000')).not.toBe(formaNormal('EQ-1000'));
  });
  it('meio algarismo do último dígito impresso', () => {
    expect(meioUltimoAlgarismo('2500.5e3')).toBeCloseTo(50, 12);
    expect(meioUltimoAlgarismo('0.611786')).toBeCloseTo(5e-7, 18);
    expect(meioUltimoAlgarismo('322')).toBe(0.5);
    expect(meioUltimoAlgarismo('22.064e6')).toBeCloseTo(500, 9);
  });
});

// ------------------------------------------------------------------------------------------- casos inválidos

describe('BCCT · compilador · casos inválidos (cópias alteradas do registro)', () => {
  it('a cópia sem mudança compila sem erro (controle dos casos abaixo)', () => {
    expect(errosDe(compilarCopia(() => {}))).toEqual([]);
  });

  it('ID duplicado em dois arquivos', () => {
    const r = compilarCopia((raiz) => cpSync(join(raiz, GRZ1), join(raiz, 'bcct/grandezas/GRZ-0001-copia.yaml')));
    expect(com(r, 'id-duplicado', 'GRZ-0001')).toHaveLength(1);
    expect(camadaDe(r, 'id-duplicado')).toBe('estrutural');
  });

  it('colisão de forma (o mesmo número com outra largura) é recusada pelo esquema e pelo compilador', () => {
    const r = compilarCopia((raiz) => {
      const t = readFileSync(join(raiz, GRZ12), 'utf8').replace('id: GRZ-0012', 'id: GRZ-00012');
      escrever(raiz, 'bcct/grandezas/GRZ-00012-colisao.yaml', t);
    });
    expect(com(r, 'id-colisao')).toHaveLength(1);
    expect(com(r, 'pattern').length).toBeGreaterThan(0);
  });

  it('referência inexistente: relação, fonte e campo estruturado', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, EQ1, 'alvo: CPT-0001', 'alvo: CPT-0999');
      trocar(raiz, EQ1, 'ref: CALLEN-1985', 'ref: CALLEN-1986');
      trocar(raiz, CAU2, 'no_principal: TX-30.13', 'no_principal: TX-30.999');
    });
    const msgs = com(r, 'referencia-inexistente').map((d) => d.mensagem).join('\n');
    expect(msgs).toContain('CPT-0999');
    expect(msgs).toContain('CALLEN-1986');
    expect(msgs).toContain('TX-30.999');
  });

  it('equação dimensionalmente inconsistente (camada matemática, sem dizer que a física está provada)', () => {
    const r = compilarCopia((raiz) => trocar(raiz, EQ1, 'expressao: "dP/dT = h_lv / (T * (v_v - v_l))"', 'expressao: "dP/dT = h_lv / (v_v - v_l)"'));
    const d = com(r, 'dimensao-inconsistente', 'EQ-0001');
    expect(d).toHaveLength(1);
    expect(d[0].camada).toBe('matematica');
    expect(d[0].mensagem).toContain('não prova validade física');
  });

  it('grandeza incompatível: unidade da variável, da constante e do caso', () => {
    const r = compilarCopia((raiz) => {
      trocar(raiz, EQ1, 'P:     {grandeza: GRZ-0001, unidade: Pa,', 'P:     {grandeza: GRZ-0001, unidade: K,');
      trocar(raiz, CST1, 'unidade: "J/(mol*K)"', 'unidade: "J/(kg*K)"');
      trocar(raiz, CV4, 'T: {valor: "273.16", unidade: K}', 'T: {valor: "273.16", unidade: Pa}');
    });
    expect(com(r, 'grandeza-incompativel', 'EQ-0001')).toHaveLength(1);
    expect(com(r, 'grandeza-incompativel', 'CST-0001')).toHaveLength(1);
    expect(com(r, 'grandeza-incompativel', 'CV-0004')).toHaveLength(1);
  });

  it('fator de conversão declarado errado numa unidade aceita', () => {
    const r = compilarCopia((raiz) => trocar(raiz, GRZ1, /fator: 1000\b/, 'fator: 100'));
    expect(com(r, 'fator-incoerente', 'GRZ-0001')).toHaveLength(1);
  });

  it('relação causal formalizada (E3) sem evidência contrária é erro; em E1 é aviso', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CAU2, /evidencias_contra:\n(  - .*\n)+/, 'evidencias_contra: []\n'));
    const d = com(r, 'cau-sem-evidencia-contra');
    expect(d.find((x) => x.id === 'CAU-0002')).toMatchObject({ nivel: 'erro', camada: 'cientifica' });
    expect(d.filter((x) => x.nivel === 'aviso').map((x) => x.id).sort()).toEqual(['CAU-0003', 'CAU-0004', 'CAU-0005']);
  });

  it('conhecimento sem autorização operacional: código do app marcado com entrada em A0 é erro; AL sem uso é erro', () => {
    const r = compilarCopia((raiz) => {
      escrever(raiz, 'src/core/exemplo.ts', '// BCCT: EQ-0002\nexport const x = 1;\n');
      trocar(raiz, CST1, 'autorizacao: A0', 'autorizacao: AL');
    });
    expect(com(r, 'execucao-sem-autorizacao', 'EQ-0002')).toMatchObject([{ nivel: 'erro', camada: 'autorizacao' }]);
    expect(r.estados.find((s) => s.id === 'EQ-0002')!.execucao).toBe('X1');
    expect(com(r, 'al-sem-uso', 'CST-0001')).toHaveLength(1);
  });

  it('marcador no app sem teste nem caso de verificação: implementado sem verificação', () => {
    const r = compilarCopia((raiz) => escrever(raiz, 'src/core/exemplo.ts', '// BCCT: CPT-0001\n'));
    expect(com(r, 'implementado-sem-verificacao', 'CPT-0001')).toHaveLength(1);
    expect(r.estados.find((s) => s.id === 'CPT-0001')!.execucao).toBe('X0');
  });

  it('marcador e título de teste que apontam para ID inexistente', () => {
    const r = compilarCopia((raiz) => {
      escrever(raiz, 'src/core/exemplo.ts', '// BCCT: EQ-0999\n');
      // Montado por partes para que o próprio compilador, ao ler este arquivo, não veja aqui um título de teste.
      const titulo = (t: string) => ['i', 't(', `'${t}'`, ', () => {});'].join('');
      escrever(raiz, 'tests/exemplo.test.ts', `${titulo('CV-0999 roda')}\n${titulo('EQ-0002 existe')}\n`);
    });
    expect(com(r, 'marcador-inexistente')).toHaveLength(1);
    expect(com(r, 'teste-id-inexistente')).toHaveLength(1);
    expect(r.arestas.some((a) => a.de === 'EQ-0002' && a.tipo === 'testado_por' && a.para === 'tests/exemplo.test.ts:2')).toBe(true);
  });

  it('valor fora do domínio: o caso que esperava recusa falha quando o executor devolve valor', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CV3, 'T: {valor: "273.15", unidade: K}', 'T: {valor: "273.17", unidade: K}'));
    expect(com(r, 'caso-falhou', 'CV-0003').map((d) => d.mensagem).join()).toContain('esperava recusa');
  });

  it('caso particular de unidade: temperatura em °C é convertida para kelvin antes de executar', () => {
    const r = compilarCopia((raiz) => {
      const t = readFileSync(join(raiz, CV4), 'utf8').replace('id: CV-0004', 'id: CV-9001').replace('T: {valor: "273.16", unidade: K}', 'T: {valor: "0.01", unidade: "°C"}');
      escrever(raiz, 'bcct/validacao/casos/CV-9001-ponto-triplo-em-celsius.yaml', t);
    });
    expect(errosDe(r)).toEqual([]);
    expect(r.casos.find((c) => c.cv === 'CV-9001')).toMatchObject({ situacao: 'passou' });
    // Contorno: a soma em ponto flutuante cairia abaixo do ponto triplo e o executor recusaria.
    expect(0.01 + 273.15).toBeLessThan(273.16);
    expect(paraSIExato('0.01', lerUnidade('°C'))).toBe(273.16);
  });

  it('comparação numérica com referência independente: saída esperada alterada faz o caso falhar', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CV1, 'h_lv: {valor: "2500499.388214"', 'h_lv: {valor: "2500599.388214"'));
    expect(com(r, 'caso-falhou', 'CV-0001')).toHaveLength(1);
    expect(r.casos.filter((c) => c.cv === 'CV-0001' && c.situacao === 'falhou').map((c) => c.rotulo)).toEqual(['ponto-triplo']);
  });

  it('oráculo dependente do módulo testado e oráculo circular', () => {
    const r = compilarCopia((raiz) => {
      writeFileSync(join(raiz, ORACULO), `${readFileSync(join(raiz, ORACULO), 'utf8')}\nfrom referencia import clapeyron\n`);
    });
    expect(com(r, 'oraculo-dependente').map((d) => d.id).sort()).toEqual(['CV-0001', 'CV-0002']);
    const r2 = compilarCopia((raiz) => trocar(raiz, CV1, 'versao: "SR1-86(1992); diferenças', 'versao: "tools/bcct/referencia/clapeyron.ts; diferenças'));
    expect(com(r2, 'oraculo-circular', 'CV-0001')).toHaveLength(1);
  });

  it('validação científica sem caso de validação, e com o caso de validação falhando', () => {
    const r = compilarCopia((raiz) => trocar(raiz, EQ1, 'validacao: VC0', 'validacao: VC1'));
    expect(com(r, 'vc-sem-evidencia', 'EQ-0001')).toMatchObject([{ nivel: 'erro', camada: 'cientifica' }]);
    const r2 = compilarCopia((raiz) => trocar(raiz, CV4, 'p: {valor: "611.657"', 'p: {valor: "611.700"'));
    expect(com(r2, 'caso-falhou', 'CV-0004')).toHaveLength(1);
    expect(com(r2, 'vc-caso-falhou', 'PRP-0001')).toHaveLength(1);
  });

  it('tolerância em prosa: o caso não é executado e não sustenta a validação', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CV4, 'padrao: {absoluta: 0.010, unidade: Pa}', 'padrao: "o mesmo valor, com folga razoável"'));
    expect(com(r, 'tolerancia-nao-executavel', 'CV-0004')).toHaveLength(1);
    expect(r.casos.find((c) => c.cv === 'CV-0004')!.situacao).toBe('nao-executado');
    expect(com(r, 'vc-caso-falhou', 'PRP-0001')).toHaveLength(1);
  });

  it('executor que não está registrado, inclusive nome de propriedade herdada', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CV3, 'executor: iapws-sr1-86/saturacao', 'executor: iapws-sr1-86/inexistente'));
    expect(com(r, 'executor-inexistente', 'CV-0003').length).toBeGreaterThan(0);
    const r2 = compilarCopia((raiz) => trocar(raiz, CV3, 'executor: iapws-sr1-86/saturacao', 'executor: constructor'));
    expect(com(r2, 'executor-inexistente', 'CV-0003').length).toBeGreaterThan(0);
  });

  it('entrada com nome de propriedade herdada não passa por entrada do executor', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CV4, 'T: {valor: "273.16", unidade: K}', 'T: {valor: "273.16", unidade: K}\n      toString: {valor: "1", unidade: K}'));
    expect(com(r, 'entrada-desconhecida', 'CV-0004')).toHaveLength(1);
  });

  it('revisão R2 sem revisor humano no histórico', () => {
    const r = compilarCopia((raiz) => trocar(raiz, GRZ1, 'revisao: R0', 'revisao: R2'));
    expect(com(r, 'revisao-sem-revisor', 'GRZ-0001')).toHaveLength(1);
  });

  it('ciclo de dependência é erro; ciclo causal (realimentação) é só informado', () => {
    const r = compilarCopia((raiz) => trocar(raiz, CPT1, '\nrelacoes:\n', '\nrelacoes:\n  - tipo: depende_de\n    alvo: EQ-0001\n'));
    expect(com(r, 'ciclo-invalido').map((d) => d.mensagem).join()).toMatch(/CPT-0001 → EQ-0001 → CPT-0001|EQ-0001 → CPT-0001 → EQ-0001/);

    // Dois registros sintéticos (série 9000) que fecham um laço causal entre dois fenômenos.
    const r2 = compilarCopia((raiz) => {
      const base = readFileSync(join(raiz, CAU5), 'utf8');
      const laco = (id: string, causa: string, efeito: string) =>
        base.replace('id: CAU-0005', `id: ${id}`).replace('causa: baixa-vazao-de-ar-no-condensador', `causa: ${causa}`).replace('efeito: subresfriamento', `efeito: ${efeito}`);
      escrever(raiz, 'bcct/causais/CAU-9001-laco-a.yaml', laco('CAU-9001', 'fenomeno-sintetico-a', 'fenomeno-sintetico-b'));
      escrever(raiz, 'bcct/causais/CAU-9002-laco-b.yaml', laco('CAU-9002', 'fenomeno-sintetico-b', 'fenomeno-sintetico-a'));
    });
    expect(com(r2, 'ciclo-invalido')).toEqual([]);
    expect(com(r2, 'ciclo-causal')).toMatchObject([{ nivel: 'info' }]);
  });

  it('regra que não corresponde à relação causal de que deriva', () => {
    const r = compilarCopia((raiz) => trocar(raiz, 'bcct/regras/diagnostico/RIN-0001-nao-condensaveis.yaml', /condicao: acima/, 'condicao: abaixo'));
    expect(com(r, 'rin-evidencia-sem-causa', 'RIN-0001')).toHaveLength(1);
  });

  it('entrada com conteúdo além de E0 apoiada só em fonte não consultada', () => {
    const r = compilarCopia((raiz) => {
      const p = join(raiz, GRZ1);
      const t = readFileSync(p, 'utf8').replace(/fontes:\n(  - .*\n|    .*\n)+/, 'fontes:\n  - ref: CALLEN-1985\n    local: "a confirmar"\n');
      writeFileSync(p, t);
    });
    expect(com(r, 'sem-fonte-conferida', 'GRZ-0001')).toHaveLength(1);
  });
});
