/**
 * BCCT · etapa R, Fase 2 · testes adversariais da frente R-B sobre o contrato C8 proposto (RSV-0092).
 *
 * Referência: docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md (item 10)
 * Commit conferido da R-A: a7c7701 (PR #171).
 *
 * - Bloco 1: verificações positivas e negativas que o C8 já garante.
 * - Bloco 2 (C8-1 a C8-6): brechas dos dois lados (documento errado que passa e correto que é recusado),
 *   marcadas com `it.fails` como propostas de ajuste/ressalva para a versão 0.4.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { PASTA_ORACULOS, validarContrato } from '../../../tools/bcct/bancada/contratos';
import { copia, ler, limpar, regras, unicas, type Doc } from '../bancada/ajudantes';

afterAll(limpar);

const FONTE = { ref: 'FONTE-FICTICIA', local: 'p. 1' };
const muda = (mudar: (d: Doc) => void) => regras('maquina-sem-falha', mudar);

describe('R-B · C8 (item 10) · conferências que passam na proposta atual', () => {
  it('documento real com fontes abertas e conversões NIST SP 811 é barrado apenas por contrato-nao-aceito', () => {
    const d = ler('maquina-sem-falha');
    d.ficticio = false;
    const f = [{ ref: 'NIST-IR-7350-2006', local: 'Tabela D.1, p. 94' }];
    for (const m of [d.sem_falha, ...d.ponto_de_operacao, ...d.indicadores]) m.fontes = structuredClone(f);
    expect(unicas(copia().raiz, d, `${PASTA_ORACULOS}/maquina-teste-v1.yaml`)).toEqual(['contrato-nao-aceito']);
  });

  it('recusa fonte de conversão inexistente no registro em documento real', () => {
    const d = ler('maquina-sem-falha');
    d.ficticio = false;
    const f = [{ ref: 'NIST-IR-7350-2006', local: 'Tabela D.1, p. 94' }];
    for (const m of [d.sem_falha, ...d.ponto_de_operacao, ...d.indicadores]) m.fontes = structuredClone(f);
    d.indicadores[0].grz = 'GRZ-0001';
    d.indicadores[0].valor = '689475.7';
    d.indicadores[0].unidade = 'Pa';
    d.indicadores[0].na_fonte = {
      valor: '100',
      unidade: 'psia',
      conversao: { fator: '6894.757', deslocamento: '0', fonte: { ref: 'INEXISTENTE-1999', local: 'p. 1' } },
    };
    expect(validarContrato(copia().raiz, d, `${PASTA_ORACULOS}/maquina-teste-v1.yaml`).map((e) => e.regra)).toContain('fonte-inexistente');
  });
});

describe('R-B · C8 (item 10) · brechas e casos de borda achados na auditoria (C8-1 a C8-6)', () => {
  it.fails('C8-1 (errado que passa): pressão absoluta (GRZ-0001) negativa ou nula deve ser recusada por valor-impossivel', () => {
    expect(muda((d) => {
      Object.assign(d.indicadores[0], { grz: 'GRZ-0001', valor: '-50000', unidade: 'Pa', na_fonte: { valor: '-50000', unidade: 'Pa' } });
    })).toContain('valor-impossivel');
  });

  it.fails('C8-2 (errado que passa): umidade relativa (GRZ-0022) acima de 1 (150 %) ou negativa deve ser recusada por valor-impossivel', () => {
    expect(muda((d) => {
      Object.assign(d.ponto_de_operacao[0], { id: 'umidade-relativa', grz: 'GRZ-0022', valor: '1.5', unidade: '1', na_fonte: { valor: '150', unidade: '%' } });
    })).toContain('valor-impossivel');
  });

  it.fails('C8-3 (errado que passa): unidade não-SI desconhecida (SCFM/psi) não deve passar em valor/unidade sem conversão quando grz é null', () => {
    expect(muda((d) => {
      Object.assign(d.ponto_de_operacao[0], {
        id: 'vazao-ar',
        grz: null,
        grz_justificativa: 'vazão volumétrica sem GRZ',
        valor: '1000',
        unidade: 'SCFM',
        na_fonte: { valor: '1000', unidade: 'SCFM' },
      });
    })).toContain('unidade-invalida');
  });

  it.fails('C8-4 (correto recusado): 80.0 °F convertido e arredondado a 299.82 K (0,01 K, mais fino que 0,1 °F = 0,056 K) não deveria ser recusado', () => {
    expect(muda((d) => {
      Object.assign(d.ponto_de_operacao[0], {
        grz: 'GRZ-0002',
        valor: '299.82',
        unidade: 'K',
        na_fonte: {
          valor: '80.0',
          unidade: '°F',
          conversao: { fator: '0.5555555555555556', deslocamento: '255.37222222222223', fonte: FONTE },
        },
      });
    })).toEqual([]);
  });

  it.fails('C8-5 (errado que passa): 1e3 °C (1273,15 K) escrito como 1320 K (erro de 46,85 K) deve ser recusado por conversao-errada', () => {
    expect(muda((d) => {
      Object.assign(d.ponto_de_operacao[0], {
        grz: 'GRZ-0002',
        valor: '1320',
        unidade: 'K',
        na_fonte: { valor: '1e3', unidade: '°C' },
      });
    })).toEqual(['conversao-errada']);
  });

  it.fails('C8-6 (errado que passa): 1000 bar (100000000 Pa exatos) escrito como 100004999 Pa (erro de 4999 Pa) deve ser recusado por conversao-errada', () => {
    expect(muda((d) => {
      Object.assign(d.indicadores[0], {
        grz: 'GRZ-0001',
        valor: '100004999',
        unidade: 'Pa',
        na_fonte: { valor: '1000', unidade: 'bar' },
      });
    })).toEqual(['conversao-errada']);
  });
});
