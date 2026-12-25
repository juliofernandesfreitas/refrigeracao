/**
 * BCCT · etapa R, Fase 2 · testes adversariais da frente R-B sobre os contratos v0.3.
 *
 * Referência: docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md
 * Commit conferido da R-A: 2ad5e96 (bcct/r-a-bancada, PR #160).
 *
 * - Bloco 1 (P1–P8): probes da primeira revisão (v0.1), promovidos a `it`.
 * - Bloco 2 (N1–N7): lacunas da segunda revisão (v0.2), atualizadas com `familia_da_metrica` na v0.3.
 * - Bloco 3 (A1–A7): casos de borda da checagem de 981cdfb, promovidos a `it` na v0.3.
 * - Bloco 4 (V1–V6): novos casos de borda achados na conferência da v0.3, registrados com `it.fails`
 *   (propostos como ressalvas no quadro; nenhum impede o aceite da v0.3).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { PASTA_EXEMPLOS, PASTA_ORACULOS, PASTA_RESULTADOS, validarContrato } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';
import { aberto, cenarioReal, cenarioReservado, experimental, lacrado, ler, limpar, regras, unicas, validacao } from '../bancada/ajudantes';

afterAll(limpar);

const semIntervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };

describe('R-B · probes da v0.1 promovidos (P1–P8)', () => {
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

describe('R-B · lacunas N1–N7 promovidas (atualizadas para v0.3)', () => {
  it('N1 (C6 · B2/B9): resultado "superado" continua sujeito a lacre-ausente e hash-diferente', () => {
    expect(regras('resultado', (d) => {
      d.situacao = 'superado';
      d.conjunto = 'reservado';
      d.lacre = null;
      d.versoes.oraculos[0].sha256_manifesto = '0'.repeat(64);
    })).toEqual(expect.arrayContaining(['lacre-ausente', 'hash-diferente']));
  });

  it('N2 (C6 · B6): metrica "rmse-diferenca-ar-evaporacao" mantem limite >= 0 por metrica-fora-do-limite', () => {
    expect(regras('resultado', (d) => {
      d.metrica = 'rmse-diferenca-ar-evaporacao';
      d.familia_da_metrica = 'rmse';
      d.tipo_de_metrica = 'continua';
      d.natureza_do_escore = 'grandeza-fisica';
      d.numerador = null;
      d.valor = -5;
      d.unidade = 'K';
      d.grz = 'GRZ-0002';
      d.intervalo = semIntervalo;
    })).toEqual(['metrica-fora-do-limite']);
  });

  it('N3 (C6 · B6): metrica de calibracao com prefixo ("indice-brier") recusa 5.0 por metrica-fora-do-limite', () => {
    expect(regras('resultado', (d) => {
      d.metrica = 'indice-brier';
      d.familia_da_metrica = 'brier';
      d.tipo_de_metrica = 'calibracao';
      d.natureza_do_escore = 'probabilidade-em-avaliacao';
      d.numerador = null;
      d.valor = 5.0;
      d.intervalo = semIntervalo;
    })).toEqual(['metrica-fora-do-limite']);
  });

  it('N4 (C7 · B9): lacre em estado "lacrado" recusa acesso_aos_casos vazio por acesso-nao-declarado', () => {
    const d = ler('lacre');
    d.versao = 2;
    d.substitui = { versao: 1, motivo: 'lacre inicial' };
    d.estado = 'lacrado';
    d.quantidade = 5;
    d.sha256 = 'a'.repeat(64);
    d.data_do_lacre = '2026-12-25';
    d.acesso_aos_casos = [];
    d.oraculos = [{ id: 'orc-1', versao: 1, independencia: 'experimento', casos: 5 }];
    const erros = validarContrato(RAIZ, d, `${PASTA_EXEMPLOS}/lacre.yaml`).map((e) => e.regra);
    expect(erros).toEqual(['acesso-nao-declarado']);
  });

  it('N5 (C2 · B5): resposta em escala deslocada (°C) recusa tolerancia relativa por tolerancia-invalida', () => {
    expect(regras('oraculo', (d) => {
      d.grandezas[1].grz = 'GRZ-0002';
      d.grandezas[1].unidade = '°C';
      d.grandezas[1].tolerancia = { forma: 'relativa', valor: '0.01', natureza: 'computacional', justificativa: 'teste' };
    })).toEqual(['tolerancia-invalida']);
  });

  it('N6 (C4 · B7): modelo combinado com unidade (Pa) e unidade_da_leitura (kPa) e recusado por unidade-da-incerteza', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      const e = d.entradas[2];
      e.unidade = 'Pa';
      e.unidade_da_leitura = 'kPa';
      e.declarado = { tipo: 'padrao', modelo: 'combinada', absoluto: '10', relativo_a_leitura: '0.01', k: null };
      e.incerteza_padrao = { absoluta: '10', relativa: '0.01' };
    })).toEqual(['unidade-da-incerteza']);
  });

  it('N7 (C6 · C7 · B9): regressao sobre conjunto reservado recusa total_de_casos acima do lacre por contagem', () => {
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
      d.intervalo = semIntervalo;
    })).toEqual(['contagem']);
  });
});

describe('R-B · casos de borda A1–A7 promovidos na v0.3', () => {
  it('A1 (C6 · N1): resultado superado com evidencia_de_calibracao congelada nao quebra quando a fonte do oraculo deixa de ser vigente', () => {
    const c = cenarioReal(experimental);
    const cal = structuredClone(c.resultado);
    Object.assign(cal, {
      id: 'calibracao-real',
      situacao: 'congelado',
      metrica: 'brier',
      familia_da_metrica: 'brier',
      tipo_de_metrica: 'calibracao',
      natureza_do_escore: 'probabilidade-em-avaliacao',
      classe: 'validacao-experimental',
      independencia: 'experimento',
      amostragem: 'casos-observados',
      semente: null,
      numerador: null,
      valor: 0.12,
      intervalo: semIntervalo,
    });
    const calRef = c.gravar(`${PASTA_RESULTADOS}/calibracao-real-v1.yaml`, cal);
    const res = structuredClone(c.resultado);
    Object.assign(res, {
      id: 'diagnostico-calibrado',
      situacao: 'superado',
      natureza_do_escore: 'probabilidade-calibrada',
      evidencia_de_calibracao: calRef,
      classe: 'validacao-experimental',
      independencia: 'experimento',
      amostragem: 'casos-observados',
      semente: null,
    });
    const resPath = `${PASTA_RESULTADOS}/diagnostico-calibrado-v1.yaml`;
    expect(unicas(c.raiz, res, resPath)).toEqual([]);

    const fonte = `bcct/fontes/${c.oraculo.fontes[0].ref}.yaml`;
    const texto = readFileSync(join(c.raiz, fonte), 'utf8');
    c.gravar(fonte, texto.replace(/^situacao: .*$/m, 'situacao: substituida'));
    expect(unicas(c.raiz, res, resPath)).toEqual([]);
  });

  it('A2 (Todos · N1): arquivo real sem nome-base ("-v1.yaml") e recusado por versao-fora-do-nome', () => {
    const c = cenarioReal((d) => { d.situacao = 'congelado'; });
    expect(unicas(c.raiz, c.oraculo, `${PASTA_ORACULOS}/-v1.yaml`)).toEqual(['versao-fora-do-nome']);
  });

  it('A3 (C6 · N1): resultado "superado" recusa dominio_avaliado nulo com dominio_pendencias por dominio-pendente', () => {
    const c = cenarioReal((d) => { d.situacao = 'congelado'; });
    expect(c.validar((d) => {
      d.situacao = 'superado';
      d.dominio_avaliado = null;
      d.dominio_pendencias = [{ nome: 'x', grandeza: 'teste', unidade: 'K', faixa: '999 a 1000', motivo: 'teste' }];
    })).toEqual(['dominio-pendente']);
  });

  it('A4 (C6 · N2/N3): metrica derivada com complemento ("brier-reducao-por-falha") declarada como diferenca aceita valor negativo', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'brier-reducao-por-falha',
        familia_da_metrica: 'brier',
        transformacao: 'diferenca',
        tipo_de_metrica: 'calibracao',
        natureza_do_escore: 'probabilidade-em-avaliacao',
        numerador: null,
        valor: -0.2,
        intervalo: semIntervalo,
      });
    })).toEqual([]);
  });

  it('A5 (C6 · N2/N3): metrica "rmse-razao" declarada como razao recusa valor negativo por metrica-fora-do-limite', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'rmse-razao',
        familia_da_metrica: 'rmse',
        transformacao: 'razao',
        tipo_de_metrica: 'continua',
        natureza_do_escore: 'grandeza-fisica',
        numerador: null,
        valor: -5,
        grz: 'GRZ-0001',
        unidade: 'kPa',
        intervalo: semIntervalo,
      });
    })).toEqual(['metrica-fora-do-limite']);
  });

  it('A6 (C4 · N6): unidades compostas equivalentes ("g/cm3" e "kg/L") sao aceitas como mesma escala', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      const e = d.entradas[3];
      e.grandeza = 'massa especifica de teste';
      e.unidade = 'g/cm3';
      e.unidade_da_leitura = 'kg/L';
    })).toEqual([]);
  });

  it('A7 (C4 · N6): entrada sem GRZ ("temperatura de bulbo umido") aceita unidade K com unidade_da_leitura °C', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      const e = d.entradas[3];
      e.grandeza = 'temperatura de bulbo umido';
      e.unidade = 'K';
      e.unidade_da_leitura = '°C';
    })).toEqual([]);
  });
});

describe('R-B · novos casos de borda na conferencia da v0.3 (V1–V6, ressalvas)', () => {
  it.fails('V1 (C6 · RSV-0085): nome "brier-por-falha-multiclasse" declarado como brier-multiclasse nao deve ser recusado por metrica-incoerente', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'brier-por-falha-multiclasse',
        familia_da_metrica: 'brier-multiclasse',
        transformacao: 'nenhuma',
        tipo_de_metrica: 'calibracao',
        natureza_do_escore: 'probabilidade-em-avaliacao',
        numerador: null,
        valor: 1.5,
        intervalo: semIntervalo,
      });
    })).toEqual([]);
  });

  it.fails('V2 (C6 · RSV-0085): tipo_de_metrica "proporcao" nao deve aceitar familia continua ("rmse")', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'rmse-de-acerto',
        familia_da_metrica: 'rmse',
        transformacao: 'nenhuma',
      });
    })).toContain('metrica-incoerente');
  });

  it.fails('V3 (C6 · RSV-0085): tipo_de_metrica "calibracao" nao deve aceitar familia continua ("rmse")', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'rmse-de-probabilidade',
        familia_da_metrica: 'rmse',
        transformacao: 'nenhuma',
        tipo_de_metrica: 'calibracao',
        natureza_do_escore: 'probabilidade-em-avaliacao',
        numerador: null,
        valor: 5.0,
        intervalo: semIntervalo,
      });
    })).toContain('metrica-incoerente');
  });

  it.fails('V4 (C6 · RSV-0085): logaritmo de brier (max 1 -> ln <= 0) nao deve aceitar valor +5.0', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'log-brier',
        familia_da_metrica: 'brier',
        transformacao: 'logaritmo',
        tipo_de_metrica: 'calibracao',
        natureza_do_escore: 'probabilidade-em-avaliacao',
        numerador: null,
        valor: 5.0,
        intervalo: semIntervalo,
      });
    })).toEqual(['metrica-fora-do-limite']);
  });

  it.fails('V5a (C4 · RSV-0086): "intervalo de temperatura" ou "desvio de temperatura" sem GRZ nao deve aceitar °C em unidade_da_leitura', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      Object.assign(d.entradas[3], { grandeza: 'intervalo de temperatura', unidade: 'K', unidade_da_leitura: '°C' });
    })).toEqual(['unidade-da-incerteza']);
  });

  it.fails('V5b (C4 · RSV-0086): valor legitimo "temperatura de descarga com aumento de carga" sem GRZ nao deve ter °C recusado', () => {
    expect(regras('incerteza-de-entrada', (d) => {
      Object.assign(d.entradas[3], { grandeza: 'temperatura de descarga com aumento de carga', unidade: 'K', unidade_da_leitura: '°C' });
    })).toEqual([]);
  });

  it.fails('V6 (C6 · RSV-0085): transformacao adimensional ("reducao-relativa") de rmse nao deve aceitar unidade dimensional "kPa"', () => {
    expect(regras('resultado', (d) => {
      Object.assign(d, {
        metrica: 'rmse-reducao-relativa',
        familia_da_metrica: 'rmse',
        transformacao: 'reducao-relativa',
        tipo_de_metrica: 'continua',
        numerador: null,
        valor: 0.5,
        grz: 'GRZ-0001',
        unidade: 'kPa',
        intervalo: semIntervalo,
      });
    })).toContain('unidade-invalida');
  });
});
