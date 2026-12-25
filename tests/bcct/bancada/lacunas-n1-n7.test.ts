/**
 * BCCT · etapa R, Fase 1 · as sete lacunas da segunda revisão da R-B (N1 a N7), sobre o commit 6d7729d.
 *
 * Cada teste exige a regra específica, e o caso legítimo parecido continua aceito ao lado.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { PASTA_LACRES, PASTA_ORACULOS } from '../../../tools/bcct/bancada/contratos';
import { familiasNoNome, mesmaEscala } from '../../../tools/bcct/bancada/medidas';
import { aberto, cenarioReal, cenarioReservado, lacrado, ler, limpar, medida, regras, unicas, type Doc } from './ajudantes';

afterAll(limpar);

const semIntervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };
const congelar = (d: Doc) => { d.situacao = 'congelado'; };
const superar = (d: Doc) => { d.situacao = 'superado'; };

describe('N1 · resultado superado continua sujeito ao lacre e ao vínculo', () => {
  it('sem lacre, com lacre fechado ou com hash trocado, é recusado', () => {
    expect(cenarioReservado(aberto).validar((d) => { superar(d); d.lacre = null; })).toEqual(['lacre-ausente']);
    expect(cenarioReservado(lacrado).validar(superar)).toEqual(['lacre-nao-aberto']);
    expect(cenarioReal(congelar).validar((d) => { superar(d); d.versoes.oraculos[0].sha256_manifesto = '0'.repeat(64); })).toEqual(['hash-diferente']);
    expect(cenarioReservado((l) => { aberto(l); l.acesso_aos_casos = ['R-A']; }).validar((d) => { superar(d); d.versoes.autores_do_avaliado = ['R-A']; })).toEqual(['autor-viu-o-reservado']);
  });
  it('superado legítimo passa, aberto ou reservado', () => {
    expect(cenarioReal(congelar).validar(superar)).toEqual([]);
    expect(cenarioReservado(aberto).validar(superar)).toEqual([]);
  });
  it('oráculo com versão nova: arquivo novo, e o resultado antigo continua válido', () => {
    const c = cenarioReal(congelar);
    const v2 = { ...structuredClone(c.oraculo), versao: 2, substitui: { versao: 1, motivo: 'teste' }, saida: { ...c.gravar(`${PASTA_ORACULOS}/o-v2.csv`, 'x,y\n1,2.5\n3,6.5\n'), formato: 'csv' } };
    const m2 = c.gravar(`${PASTA_ORACULOS}/o-v2.yaml`, v2);
    expect(unicas(c.raiz, v2, m2.arquivo)).toEqual([]);
    expect(c.validar(superar)).toEqual([]);
    expect(c.validar((d) => { d.versoes.oraculos = [{ id: v2.id, versao: 2, manifesto: m2.arquivo, sha256_manifesto: m2.sha256, sha256_saida: v2.saida.sha256 }]; })).toEqual([]);
    // Gravar a versão nova por cima da antiga é o que quebra, e o validador diz onde.
    c.gravar(c.oraculo.saida.arquivo, 'x,y\n1,2.5\n3,6.5\n');
    expect(c.validar(superar)).toEqual(['oraculo-sem-vinculo']);
  });
  it('o nome do arquivo real traz a versão; o do exemplo, não', () => {
    const c = cenarioReal(congelar);
    expect(unicas(c.raiz, c.oraculo, `${PASTA_ORACULOS}/o-v1.yaml`)).toEqual([]);
    for (const nome of ['o.yaml', 'o-v2.yaml', 'o-v11.yaml', 'ov1.yaml']) expect(unicas(c.raiz, c.oraculo, `${PASTA_ORACULOS}/${nome}`), nome).toEqual(['versao-fora-do-nome']);
    const l = { ...ler('lacre'), ficticio: false };
    lacrado(l);
    expect(unicas(c.raiz, l, `${PASTA_LACRES}/reservado-v2.yaml`)).toEqual([]);
    expect(unicas(c.raiz, l, `${PASTA_LACRES}/reservado-v1.yaml`)).toEqual(['versao-fora-do-nome']);
  });
  it('fonte que deixou de ser vigente não desfaz o resultado superado, só o que ainda vale', () => {
    const c = cenarioReal(congelar);
    const fonte = `bcct/fontes/${c.oraculo.fontes[0].ref}.yaml`;
    const texto = readFileSync(join(c.raiz, fonte), 'utf8');
    const mudado = texto.replace(/^situacao: .*$/m, 'situacao: substituida');
    expect(mudado).not.toBe(texto);
    c.gravar(fonte, mudado);
    expect(c.validar(superar)).toEqual([]);
    expect(c.validar()).toEqual(['oraculo-sem-vinculo']);
  });
});

describe('N2 e N3 · limite da métrica (desde a 0.3, pela família e pela conta declaradas)', () => {
  const continua = (metrica: string, valor: number, conta = 'nenhuma') => regras('resultado', (d) => { Object.assign(d, { ...medida(metrica, 'rmse', conta), tipo_de_metrica: 'continua', numerador: null, valor, grz: 'GRZ-0001', unidade: 'kPa', intervalo: semIntervalo }); });
  const calibracao = (metrica: string, valor: number, conta = 'nenhuma') => regras('resultado', (d) => { Object.assign(d, { ...medida(metrica, 'brier', conta), tipo_de_metrica: 'calibracao', natureza_do_escore: 'probabilidade-em-avaliacao', numerador: null, valor, intervalo: semIntervalo }); });

  it('grandeza medida e prefixo não tiram o limite', () => {
    expect(continua('rmse-diferenca-ar-evaporacao', -5)).toEqual(['metrica-fora-do-limite']);
    expect(continua('rmse-variacao-da-pressao', -5)).toEqual(['metrica-fora-do-limite']);
    expect(calibracao('indice-brier', 5)).toEqual(['metrica-fora-do-limite']);
    expect(continua('rmse-diferenca-ar-evaporacao', 5)).toEqual([]);
    expect(calibracao('indice-brier', 0.2)).toEqual([]);
  });
  it('conta feita sobre a métrica pode ser negativa', () => {
    expect(calibracao('brier-skill-score', -0.4, 'reducao-relativa')).toEqual([]);
    expect(calibracao('delta-brier', -0.4, 'diferenca')).toEqual([]);
    for (const m of ['rmse-reducao', 'reducao-do-rmse', 'rmse-diferenca-ar-evaporacao-reducao']) expect(continua(m, -3, 'diferenca'), m).toEqual([]);
  });
  it.each([
    ['indice-brier', ['brier']], ['brier-por-falha', ['brier']], ['brier-multiclasse', ['brier-multiclasse']], ['diferenca-ar-evaporacao-rmse', ['rmse']],
    ['log-loss-medio', ['log-loss']], ['log-rmse', ['rmse']], ['razao-mae-rmse', ['rmse', 'mae']], ['vies', []], ['especerto', []],
  ])('%s cita %j', (m, familias) => { expect(familiasNoNome(m)).toEqual(familias); });
});

describe('N4 · quem viu os casos do lacre', () => {
  it('lacre fechado ou aberto declara ao menos um; o vazio, nenhum', () => {
    expect(regras('lacre', (d) => { lacrado(d); d.acesso_aos_casos = []; })).toEqual(['acesso-nao-declarado']);
    expect(regras('lacre', (d) => { aberto(d); d.acesso_aos_casos = []; })).toEqual(['acesso-nao-declarado']);
    expect(regras('lacre', (d) => { lacrado(d); d.acesso_aos_casos = ['julio']; })).toEqual([]);
    expect(regras('lacre', () => {})).toEqual([]);
  });
});

describe('N5 · tolerância relativa em escala de zero arbitrário', () => {
  const resposta = (unidade: string, forma: string, valor: string) => regras('oraculo', (d) => {
    const g = d.grandezas.find((y: Doc) => y.papel === 'resposta');
    Object.assign(g, { grz: 'GRZ-0002', unidade, tolerancia: { ...g.tolerancia, forma, valor } });
  });
  it('°C recusa a relativa e aceita a absoluta; K aceita as duas', () => {
    expect(resposta('°C', 'relativa', '0.01')).toEqual(['tolerancia-invalida']);
    expect(resposta('°C', 'absoluta', '0.1')).toEqual([]);
    expect(resposta('K', 'relativa', '0.01')).toEqual([]);
    expect(resposta('K', 'absoluta', '0.1')).toEqual([]);
  });
});

describe('N6 · incerteza e leitura na mesma escala', () => {
  const combinada = (i: number, unidade: string, leitura: string) => regras('incerteza-de-entrada', (d) => {
    Object.assign(d.entradas[i], { unidade, unidade_da_leitura: leitura, declarado: { tipo: 'padrao', modelo: 'combinada', absoluto: '0.1', relativo_a_leitura: '0.01', k: null }, incerteza_padrao: { absoluta: '0.1', relativa: '0.01' } });
  });
  it('Pa com kPa é recusado; kPa com kPa e K com °C passam', () => {
    expect(combinada(2, 'Pa', 'kPa')).toEqual(['unidade-da-incerteza']);
    expect(combinada(2, 'kPa', 'kPa')).toEqual([]);
    expect(combinada(0, 'K', '°C')).toEqual([]);
  });
  it('sem GRZ também: mA com A e V com A não se somam', () => {
    expect(combinada(3, 'mA', 'A')).toEqual(['unidade-da-incerteza']);
    expect(combinada(3, 'V', 'A')).toEqual(['unidade-da-incerteza']);
    expect(combinada(3, 'A', 'A')).toEqual([]);
  });
  it('a comparação em si', () => {
    for (const [a, b] of [['K', '°C'], ['kPa', 'kPa'], ['Pa', 'N/m2']]) expect(mesmaEscala(a, b), `${a} ${b}`).toBe(true);
    for (const [a, b] of [['Pa', 'kPa'], ['K', 'Pa'], ['ilegivel-1', 'ilegivel-2']]) expect(mesmaEscala(a, b), `${a} ${b}`).toBe(false);
  });
});

describe('N7 · o limite do lacre vale para toda classe', () => {
  const regressao = (casos: number) => cenarioReservado(aberto).validar((d) => {
    Object.assign(d, { classe: 'regressao', independencia: null, total_de_casos: casos, denominador: casos, excluidos: [], numerador: casos, valor: 1, intervalo: semIntervalo });
    d.versoes.referencia = 'versão de teste';
    d.versoes.oraculos = [];
  });
  it('regressão com mais casos que o lacre é recusada; até o limite, passa', () => {
    expect(regressao(9999)).toEqual(['contagem']);
    expect(regressao(21)).toEqual(['contagem']);
    expect(regressao(20)).toEqual([]);
  });
});
