/**
 * BCCT · etapa R, Fase 1 · testes adversariais da frente R-B sobre os contratos v0.2.
 *
 * Referência: docs/bcct/coordenacao/revisoes/F1-contratos-v0.2-por-r-b.md
 * Commit revisado da R-A: 6d7729d (bcct/r-a-bancada, PR #155).
 *
 * - Bloco 1 (P1–P8): probes da primeira revisão (v0.1), promovidos a `it` no formato 0.2,
 *   exigindo sempre a regra específica (recusa por `esquema` não prova a regra).
 * - Bloco 2 (N1–N7): novas lacunas encontradas na v0.2, registradas com `it.fails` com a
 *   asserção do comportamento correto esperado.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { PASTA_EXEMPLOS, validarContrato } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';
import { aberto, cenarioReal, cenarioReservado, experimental, lacrado, ler, limpar, regras, validacao } from '../bancada/ajudantes';

afterAll(limpar);

describe('R-B · probes da v0.1 promovidos para v0.2 (P1–P8)', () => {
  it('P1 (C2 · B1): script e saida nao podem apontar para o mesmo arquivo', () => {
    expect(regras('oraculo', (d) => { d.saida = { ...d.script, formato: 'csv' }; })).toContain('saida-igual-ao-script');
  });

  it('P2 (C2 · B10): documento congelado recusa local "a-confirmar" com hifen pela regra fonte-a-confirmar', () => {
    expect(regras('oraculo', (d) => { d.fontes[0].local = 'a-confirmar'; })).toEqual(['fonte-a-confirmar']);
  });

  it('P3 (C3 · B8): sentido "sem-mudanca" recusa magnitude alta (50.0 K) pela regra sem-mudanca-incoerente', () => {
    expect(regras('tabela-de-sentidos', (d) => {
      d.linhas[0].sentido = 'sem-mudanca';
      d.linhas[0].magnitude.valor = '50.0';
    })).toEqual(['sem-mudanca-incoerente']);
  });

  it('P4 (C4 · B7): avaliacao Tipo A recusa graus_de_liberdade "infinito" pela regra graus-de-liberdade', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      d.entradas[0].avaliacao = 'A';
      d.entradas[0].graus_de_liberdade = 'infinito';
    })).toEqual(['graus-de-liberdade']);
  });

  it('P5 (C4 · B7): incerteza expandida com k=2 em distribuicao retangular e recusada por k-incoerente', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      d.entradas[2].distribuicao = 'retangular';
    })).toEqual(['k-incoerente']);
  });

  it('P6a (C4 · B7/B11): F (farad) e C (coulomb) sao aceitos em grandeza compativel e recusados em pressao', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      d.entradas[3].grandeza = 'capacitância de exemplo';
      d.entradas[3].unidade = 'F';
      d.entradas[3].unidade_da_leitura = 'F';
    })).toEqual([]);
    expect(regras('incerteza-de-entrada', (d) => {
      d.entradas[3].grandeza = 'carga elétrica de exemplo';
      d.entradas[3].unidade = 'C';
      d.entradas[3].unidade_da_leitura = 'C';
    })).toEqual([]);
    expect(regras('incerteza-de-entrada', (d) => {
      d.entradas[2].unidade = 'F';
    })).toEqual(['unidade-da-incerteza']);
  });

  it('P6b (C4 · B7): unidade nao-SI "degC" e recusada por unidade-da-incerteza', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      d.entradas[2].unidade = 'degC';
    })).toEqual(['unidade-da-incerteza']);
  });

  it('P7 (C6 · B4): independencia "experimento" recusa amostragem "sorteio-simulado" por empirico-com-simulado', () => {
    const c = cenarioReal(experimental);
    expect(c.validar((d) => {
      validacao(d);
      d.amostragem = 'sorteio-simulado';
      d.semente = 42;
    })).toEqual(['empirico-com-simulado']);
  });

  it('P8 (C6 · B9): conjunto "reservado" sem lacre ou com lacre nao aberto e recusado pelas regras de lacre', () => {
    expect(regras('resultado', (d) => { d.conjunto = 'reservado'; })).toEqual(['lacre-ausente']);
    expect(cenarioReservado(lacrado).validar()).toEqual(['lacre-nao-aberto']);
  });
});

describe('R-B · novos ataques adversariais contra a v0.2 (N1–N7)', () => {
  it.fails('N1 (C6 · B2/B9): resultado "superado" nao deve pular verificacao de lacre nem de integridade do vinculo', () => {
    expect(regras('resultado', (d) => {
      d.situacao = 'superado';
      d.conjunto = 'reservado';
      d.lacre = null;
      d.versoes.oraculos[0].sha256_manifesto = '0'.repeat(64);
    })).toContain('lacre-ausente');
  });

  it.fails('N2 (C6 · B6): metrica "rmse-diferenca-ar-evaporacao" nao pode perder o limite >= 0 por conter "-diferenca-"', () => {
    expect(regras('resultado', (d) => {
      d.metrica = 'rmse-diferenca-ar-evaporacao';
      d.tipo_de_metrica = 'continua';
      d.natureza_do_escore = 'grandeza-fisica';
      d.numerador = null;
      d.valor = -5;
      d.unidade = 'K';
      d.grz = 'GRZ-0002';
      d.intervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };
    })).toEqual(['metrica-fora-do-limite']);
  });

  it.fails('N3 (C6 · B6): metrica de calibracao com prefixo ("indice-brier") nao pode aceitar valor 5.0', () => {
    expect(regras('resultado', (d) => {
      d.metrica = 'indice-brier';
      d.tipo_de_metrica = 'calibracao';
      d.natureza_do_escore = 'probabilidade-em-avaliacao';
      d.numerador = null;
      d.valor = 5.0;
      d.intervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };
    })).toEqual(['metrica-fora-do-limite']);
  });

  it.fails('N4 (C7 · B9): lacre em estado "lacrado" nao deve aceitar acesso_aos_casos vazio', () => {
    const d = ler('lacre');
    d.versao = 2;
    d.substitui = { versao: 1, motivo: 'lacre inicial' };
    d.estado = 'lacrado';
    d.quantidade = 5;
    d.sha256 = 'a'.repeat(64);
    d.data_do_lacre = '2026-12-25';
    d.acesso_aos_casos = [];
    d.oraculos = [{ id: 'orc-1', versao: 1, independencia: 'experimento', casos: 5 }];
    const erros = validarContrato(RAIZ, d, `${PASTA_EXEMPLOS}/lacre.yaml`);
    expect(erros.length).toBeGreaterThan(0);
  });

  it.fails('N5 (C2 · B5): resposta em escala deslocada (°C) nao deve aceitar tolerancia relativa', () => {
    expect(regras('oraculo', (d) => {
      d.grandezas[1].grz = 'GRZ-0002';
      d.grandezas[1].unidade = '°C';
      d.grandezas[1].tolerancia = { forma: 'relativa', valor: '0.01', natureza: 'computacional', justificativa: 'teste' };
    })).toEqual(['tolerancia-invalida']);
  });

  it.fails('N6 (C4 · B7): modelo combinado com unidade (Pa) e unidade_da_leitura (kPa) de fatores distintos nao deve passar sem ajuste', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      const e = d.entradas[2];
      e.unidade = 'Pa';
      e.unidade_da_leitura = 'kPa';
      e.declarado = { tipo: 'padrao', modelo: 'combinada', absoluto: '10', relativo_a_leitura: '0.01', k: null };
      e.incerteza_padrao = { absoluta: '10', relativa: '0.01' };
    })).toEqual(['unidade-da-incerteza']);
  });

  it.fails('N7 (C6 · C7 · B9): regressao sobre conjunto reservado nao deve aceitar total_de_casos maior que a quantidade do lacre', () => {
    const c = cenarioReservado(aberto);
    expect(c.validar((d) => {
      d.classe = 'regressao';
      d.independencia = null;
      d.versoes.referencia = 'diagnostico.ts v0';
      d.versoes.oraculos = [];
      d.total_de_casos = 9999;
      d.denominador = 9999;
      d.excluidos = [];
      d.numerador = 5000;
      d.valor = 5000 / 9999;
      d.intervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };
    })).toEqual(['contagem']);
  });
});
