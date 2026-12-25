/**
 * BCCT · etapa R, Fase 1 · testes adversariais da frente R-B contra os contratos v0.1.
 *
 * Referência: docs/bcct/coordenacao/revisoes/F1-contratos-por-r-b.md
 * Commit revisado da R-A: 7d1c106750ba37b8024080cf53394c111736fdf1 (bcct/r-a-bancada, PR #155).
 *
 * Cada teste usa `it.fails` com a asserção do comportamento CORRETO esperado do contrato.
 * Enquanto a lacuna existir na v0.1, o corpo falha e o Vitest marca o achado como falha esperada;
 * quando a R-A corrigir o contrato na v0.2, o teste passará inesperadamente e deverá ser promovido a `it`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lerYaml } from '../../../tools/bcct/validador';
import { PASTA_EXEMPLOS, validarContrato } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';

type Doc = Record<string, any>;
const caminho = (nome: string) => `${PASTA_EXEMPLOS}/${nome}.yaml`;
const ler = (nome: string): Doc => lerYaml(readFileSync(join(RAIZ, caminho(nome)), 'utf8')) as Doc;
const validarExemplo = (nome: string, mudar: (d: Doc) => void) => {
  const d = ler(nome);
  mudar(d);
  return validarContrato(RAIZ, d, caminho(nome));
};

describe('R-B · testes adversariais dos contratos v0.1 (P1–P8)', () => {
  it.fails('P1 (C2 · B1): script e saida nao podem apontar para o mesmo arquivo', () => {
    const erros = validarExemplo('oraculo', (d) => {
      d.saida = { ...d.script };
    });
    expect(erros.length).toBeGreaterThan(0);
  });

  it.fails('P2 (C2 · B10): documento congelado nao pode aceitar local "a-confirmar" com hifen', () => {
    const erros = validarExemplo('oraculo', (d) => {
      d.situacao = 'congelado';
      d.fontes[0].local = 'a-confirmar';
    });
    expect(erros.map((e) => e.regra)).toContain('fonte-a-confirmar');
  });

  it.fails('P3 (C3 · B8): sentido "sem-mudanca" nao pode aceitar magnitude alta (50.0 K)', () => {
    const erros = validarExemplo('tabela-de-sentidos', (d) => {
      d.linhas[0].sentido = 'sem-mudanca';
      d.linhas[0].magnitude.valor = '50.0';
    });
    expect(erros.length).toBeGreaterThan(0);
  });

  it.fails('P4 (C4 · B7): avaliacao Tipo A nao pode aceitar graus_de_liberdade "infinito"', () => {
    const erros = validarExemplo('incerteza-de-entrada', (d) => {
      d.entradas[0].avaliacao = 'A';
      d.entradas[0].graus_de_liberdade = 'infinito';
    });
    expect(erros.length).toBeGreaterThan(0);
  });

  it.fails('P5 (C4 · B7): incerteza expandida com k=2 nao pode aceitar distribuicao retangular sem justificativa de abrangencia', () => {
    const erros = validarExemplo('incerteza-de-entrada', (d) => {
      d.entradas[2].distribuicao = 'retangular';
    });
    expect(erros.length).toBeGreaterThan(0);
  });

  it.fails('P6a (C4 · B7/B11): unidade SI legitima "F" (farad) nao deve ser recusada como temperatura', () => {
    const erros = validarExemplo('incerteza-de-entrada', (d) => {
      d.entradas[2].unidade = 'F';
    });
    expect(erros).toEqual([]);
  });

  it.fails('P6b (C4 · B7): unidade nao-SI "degC" nao deve ser aceita para incerteza de temperatura', () => {
    const erros = validarExemplo('incerteza-de-entrada', (d) => {
      d.entradas[2].unidade = 'degC';
    });
    expect(erros.map((e) => e.regra)).toContain('unidade-da-incerteza');
  });

  it.fails('P7 (C6 · B4): independencia "experimento" nao pode aceitar amostragem "sorteio-simulado"', () => {
    const erros = validarExemplo('resultado', (d) => {
      d.classe = 'verificacao';
      d.independencia = 'experimento';
      d.amostragem = 'sorteio-simulado';
      d.semente = 42;
    });
    expect(erros.length).toBeGreaterThan(0);
  });

  it.fails('P8 (C6 · B9): conjunto "reservado" nao pode ser aceito sem referencia a lacre valido', () => {
    const erros = validarExemplo('resultado', (d) => {
      d.conjunto = 'reservado';
    });
    expect(erros.length).toBeGreaterThan(0);
  });
});
