/**
 * Amostras sintéticas para os testes dos esquemas da BCCT (etapa J).
 * Não são conhecimento: títulos, valores e fontes são inventados de propósito, com IDs da faixa 9000,
 * para nunca serem confundidos com entradas reais do registro (que nascem na etapa K).
 */
import { join } from 'node:path';

export const RAIZ = join(__dirname, '../..');
export const PASTA_ESQUEMAS = join(RAIZ, 'bcct/esquemas');
export const PASTA_REGISTRO = join(RAIZ, 'bcct');
export const PASTA_FIXTURES = join(RAIZ, 'tests/fixtures/bcct');
export const BCCT_12 = join(RAIZ, 'docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md');

export type Objeto = Record<string, unknown>;

export const historico = () => [{ versao: 1, data: '2026-12-09', por: 'Claude Code', nota: 'amostra sintética de teste' }];

/** Cabeçalho comum de uma entrada de conhecimento, no estado mínimo (E0, VC0, A0). */
export function cabecalho(id: string, extra: Objeto = {}): Objeto {
  return {
    id,
    titulo: `Entrada sintética ${id}`,
    versao: 1,
    situacao: 'Proposta',
    natureza: 'nao-validado',
    revisao: 'R0',
    estado: { conteudo: 'E0', validacao: 'VC0', autorizacao: 'A0' },
    historico: historico(),
    ...extra,
  };
}

/** Uma amostra mínima válida de cada tipo, indexada pelo nome do esquema. */
export function amostras(): Record<string, Objeto> {
  return {
    cpt: cabecalho('CPT-9001', { no_principal: 'TX-07.5' }),
    eq: cabecalho('EQ-9001', { no_principal: 'TX-07.5' }),
    mod: cabecalho('MOD-9001', { no_principal: 'TX-12.1' }),
    prp: cabecalho('PRP-9001', {
      no_principal: 'TX-11.1',
      origem_dos_dados: ['coolprop'],
      licenca_dos_dados: { situacao: 'nao-se-aplica' },
    }),
    grz: cabecalho('GRZ-9001', { no_principal: 'TX-27.1' }),
    cst: cabecalho('CST-9001', { no_principal: 'TX-27.1' }),
    rin: cabecalho('RIN-9001', { no_principal: 'TX-46.2', motor: 'diagnostico' }),
    cau: cabecalho('CAU-9001', {
      no_principal: 'TX-46.2',
      causa: 'falha-sintetica-a',
      efeito: 'sintoma-sintetico-b',
      sentido: 'aumenta',
      evidencias_a_favor: [],
      evidencias_contra: [],
      forca_da_evidencia: 'fraca',
    }),
    cv: cabecalho('CV-9001', {
      proposito: 'verificacao',
      independencia: 'implementacao',
      entrada: { x: 1 },
      saida_esperada: { y: 2 },
      tolerancia: { y: 0.01 },
      oraculo: { origem: 'cálculo sintético de teste', versao: '1' },
      conjunto: 'aberto',
      relacoes: [{ tipo: 'verifica', alvo: 'EQ-9001' }],
    }),
    exp: cabecalho('EXP-9001', {
      equipamento: 'equipamento sintético',
      leituras: [{ grandeza: 'GRZ-9001', valor: 1, unidade: 'kPa' }],
      causa_confirmada: 'causa sintética',
      consentimento: true,
    }),
    fun: {
      id: 'FUN-9001',
      titulo: 'Funcionalidade sintética',
      versao: 1,
      situacao: 'Em uso',
      historico: historico(),
      descricao: 'Funcionalidade inventada para teste.',
    },
    opo: {
      id: 'OPO-9001',
      titulo: 'Oportunidade sintética',
      versao: 1,
      situacao: 'registrada',
      historico: historico(),
      origem: ['EQ-9001'],
    },
    tx: {
      id: 'TX-99',
      titulo: 'Disciplina sintética',
      versao: 1,
      situacao: 'aprovada',
      grau: 'D3',
      historico: historico(),
      nos: [{ id: 'TX-99.1', titulo: 'Subdisciplina sintética', nos: [{ id: 'TX-99.1.1', titulo: 'Capítulo sintético' }] }],
    },
    fonte: {
      id: 'TESTE-SINTETICO-2026',
      tipo: 'livro',
      titulo: 'Fonte sintética de teste',
      acesso: 'alvo',
      licenca: 'a conferir',
      situacao: 'vigente',
    },
  };
}

/** Cópia profunda, para cada teste mexer na sua. */
export const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
