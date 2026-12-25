/** BCCT · etapa R, Fase 2 · contrato C8, a máquina sem falha (RSV-0092). Só exemplos fictícios e cópias temporárias. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { DONOS, PASTA_CONTRATOS, PASTA_ORACULOS } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';
import { copia, ler, limpar, regras, unicas, type Doc } from './ajudantes';

const NOME = 'maquina-sem-falha';
const muda = (mudar: (d: Doc) => void) => regras(NOME, mudar);
/** Troca o ponto de operação do exemplo por uma medida com esta grandeza e esta escrita na fonte. */
const medida = (grz: string | null, valor: string, unidade: string, na_fonte: Doc) => muda((d) => {
  const m = d.ponto_de_operacao[0];
  Object.assign(m, { grz, valor, unidade, na_fonte });
  if (grz === null) m.grz_justificativa = 'teste';
});
const FONTE = { ref: 'FONTE-FICTICIA', local: 'p. 1' };

afterAll(limpar);

describe('C8 · forma', () => {
  it('o exemplo passa', () => expect(muda(() => {})).toEqual([]));
  it('as condições são as da C3, menos severidade e falhas simultâneas', () => {
    const esquema = (n: string) => JSON.parse(readFileSync(join(RAIZ, PASTA_CONTRATOS, `${n}.schema.json`), 'utf8'));
    const c3: string[] = esquema('tabela-de-sentidos').properties.linhas.items.properties.condicoes.required;
    const c8 = esquema(NOME).properties.condicoes;
    const esperadas = c3.filter((k) => !['severidade', 'falhas_simultaneas'].includes(k)).sort();
    expect([...c8.required].sort()).toEqual(esperadas);
    expect(Object.keys(c8.properties).sort()).toEqual(esperadas);
  });
  it.each<[string, (d: Doc) => void]>([
    ['condição fora da lista da C3', (d) => { d.condicoes.expansao = 'inventada'; }],
    ['severidade numa máquina sem falha', (d) => { d.condicoes.severidade = 'leve'; }],
    ['valor sem fonte', (d) => { d.indicadores[0].fontes = []; }],
    ['“sem falha” sem fonte que o mostre', (d) => { d.sem_falha.fontes = []; }],
    ['sem ponto de operação', (d) => { d.ponto_de_operacao = []; }],
    ['sem a escrita da fonte', (d) => { delete d.indicadores[0].na_fonte; }],
    ['incerteza calada: null precisa ser escrito', (d) => { delete d.indicadores[0].incerteza_declarada; }],
  ])('%s é recusado pelo esquema', (_n, mudar) => expect(muda(mudar)).toEqual(['esquema']));
  it('“outra” exige a descrição em extras', () => expect(muda((d) => { d.condicoes.expansao = 'outra'; })).toEqual(['condicao-sem-descricao']));
  it('a mesma medida duas vezes é recusada, também entre as duas listas', () => {
    expect(muda((d) => { d.indicadores.push(d.indicadores[0]); })).toEqual(['indicador-repetido']);
    expect(muda((d) => { d.ponto_de_operacao.push(d.indicadores[1]); })).toEqual(['indicador-repetido']);
  });
});

describe('C8 · o valor sai da fonte por uma conta que o validador refaz', () => {
  it.each<[string, string | null, string, string, Doc]>([
    ['temperatura em °C', 'GRZ-0002', '300.15', 'K', { valor: '27.0', unidade: '°C' }],
    ['diferença escrita em °C: o passo é o mesmo, sem somar 273,15', 'GRZ-0013', '5.0', 'K', { valor: '5.0', unidade: '°C' }],
    ['pressão em bar', 'GRZ-0001', '1200', 'kPa', { valor: '12.0', unidade: 'bar' }],
    ['umidade em porcentagem', 'GRZ-0022', '0.55', '1', { valor: '55', unidade: '%' }],
    ['unidade que o leitor não conhece, com o fator e a fonte dele', 'GRZ-0013', '5.56', 'K', { valor: '10', unidade: '°F', conversao: { fator: '0.55556', deslocamento: '0', fonte: FONTE } }],
  ])('%s', (_n, grz, valor, unidade, naFonte) => expect(medida(grz, valor, unidade, naFonte)).toEqual([]));
  it.each<[string, string | null, string, string, Doc, string]>([
    ['273 no lugar de 273,15', 'GRZ-0002', '300', 'K', { valor: '27.0', unidade: '°C' }, 'conversao-errada'],
    ['diferença tratada como temperatura', 'GRZ-0013', '278.15', 'K', { valor: '5.0', unidade: '°C' }, 'conversao-errada'],
    ['temperatura tratada como diferença', 'GRZ-0002', '27.0', 'K', { valor: '27.0', unidade: '°C' }, 'conversao-errada'],
    ['fração escrita como porcentagem', 'GRZ-0022', '55', '1', { valor: '55', unidade: '%' }, 'conversao-errada'],
    ['arredondamento que perde o que a fonte mostra', 'GRZ-0001', '1200', 'kPa', { valor: '12.04', unidade: 'bar' }, 'conversao-errada'],
    ['outra grandeza', 'GRZ-0001', '12', 'kPa', { valor: '12', unidade: 'A' }, 'conversao-errada'],
    ['°C sem GRZ: temperatura ou diferença?', null, '300.15', 'K', { valor: '27.0', unidade: '°C' }, 'temperatura-ambigua'],
    ['unidade desconhecida sem o fator', 'GRZ-0013', '5.56', 'K', { valor: '10', unidade: '°F' }, 'conversao-sem-fator'],
    ['fator declarado para unidade que o leitor já conhece', 'GRZ-0001', '1200', 'kPa', { valor: '12.0', unidade: 'bar', conversao: { fator: '100', deslocamento: '0', fonte: FONTE } }, 'conversao-indevida'],
    ['diferença com deslocamento', 'GRZ-0013', '260.93', 'K', { valor: '10', unidade: '°F', conversao: { fator: '0.55556', deslocamento: '255.372', fonte: FONTE } }, 'conversao-errada'],
    ['abaixo do zero absoluto', 'GRZ-0002', '-1', 'K', { valor: '-1', unidade: 'K' }, 'valor-impossivel'],
  ])('%s é recusado', (_n, grz, valor, unidade, naFonte, regra) => expect(medida(grz, valor, unidade, naFonte)).toEqual([regra]));
  it('°C como unidade do valor é recusado: o gerador soma variações em K', () => expect(medida('GRZ-0002', '27.0', '°C', { valor: '27.0', unidade: '°C' })).toEqual(['unidade-invalida']));
});

describe('C8 · documento real', () => {
  const real = (mudar: (d: Doc) => void = () => {}) => {
    const d = ler(NOME);
    d.ficticio = false;
    const fontes = [{ ref: 'NIST-IR-7350-2006', local: 'p. 44' }];
    for (const m of [d.sem_falha, ...d.ponto_de_operacao, ...d.indicadores]) m.fontes = structuredClone(fontes);
    mudar(d);
    return unicas(copia().raiz, d, `${PASTA_ORACULOS}/m-v1.yaml`);
  };
  it('enquanto o contrato é proposta, nenhum documento real passa', () => expect(real()).toEqual(['contrato-nao-aceito']));
  it('é escrito pela R-B, que não lê o diagnóstico', () => {
    expect(DONOS.C8).toEqual(['R-B']);
    expect(real((d) => { d.autor.frente = 'R-A'; })).toContain('autoria-fora-da-frente');
  });
  it('fonte que não está no registro é recusada em cada lugar que a cita', () => {
    const nova = [{ ref: 'NAO-EXISTE-2000', local: 'p. 1' }];
    expect(real((d) => { d.sem_falha.fontes = nova; })).toContain('fonte-inexistente');
    expect(real((d) => { d.ponto_de_operacao[0].fontes = nova; })).toContain('fonte-inexistente');
    expect(real((d) => { d.indicadores[0].fontes = nova; })).toContain('fonte-inexistente');
    expect(real((d) => { Object.assign(d.indicadores[0], { valor: '5', na_fonte: { valor: '9', unidade: 'unidade-x', conversao: { fator: '0.555556', deslocamento: '0', fonte: nova[0] } } }); })).toContain('fonte-inexistente');
  });
  it('congelado não tem página a confirmar', () => expect(real((d) => { d.situacao = 'congelado'; d.indicadores[0].fontes[0].local = 'p. ?'; })).toContain('fonte-a-confirmar'));
});
