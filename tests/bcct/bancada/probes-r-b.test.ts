/**
 * BCCT · etapa R, Fase 1 · probes P1 a P8 da revisão da R-B, no formato 0.2.
 *
 * Origem: tests/bcct/adversariais-r/contratos.test.ts e docs/bcct/coordenacao/revisoes/F1-contratos-por-r-b.md (PR #156).
 * Cada probe exige a regra específica, e nenhuma outra: recusa por “esquema” ou por campo antigo não prova nada. Ao lado,
 * o caso legítimo parecido continua aceito.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { PASTA_EXEMPLOS } from '../../../tools/bcct/bancada/contratos';
import { aberto, cenarioReal, cenarioReservado, copia, experimental, lacrado, ler, limpar, regras, unicas, validacao } from './ajudantes';

afterAll(limpar);

describe('P1 (C2 · B1) · saída igual ao script', () => {
  it('mesmo arquivo, ou cópia com outro nome', () => {
    expect(regras('oraculo', (d) => { d.saida = { ...d.script, formato: 'csv' }; })).toContain('saida-igual-ao-script');
    const c = copia();
    const d = ler('oraculo');
    const csv = 'x,y\n1,2\n';
    d.script = c.gravar(`${PASTA_EXEMPLOS}/a.py`, csv);
    d.saida = { ...c.gravar(`${PASTA_EXEMPLOS}/b.csv`, csv), formato: 'csv' };
    expect(unicas(c.raiz, d, `${PASTA_EXEMPLOS}/x.yaml`)).toEqual(['saida-igual-ao-script']);
  });
});

describe('P2 (C2 · B10) · local pendente em documento congelado', () => {
  it.each(['a-confirmar', 'a confirmar', 'A_CONFIRMAR', 'tabela 2, a  confirmar', 'pendente', 'TBD', '?', 'p. ?', 'p. 12?', 'tabela 3, pp. ?', '(?)', 'seção ?', 'Eq. (?)'])('recusa “%s”', (local) => {
    expect(regras('oraculo', (d) => { d.fontes[0].local = local; })).toEqual(['fonte-a-confirmar']);
    expect(regras('oraculo', (d) => { d.fontes[0].local = local; d.situacao = 'proposto'; })).toEqual([]);
  });
  it('interrogação de título ou de nota não é pendência', () => {
    expect(regras('oraculo', (d) => { d.fontes[0].local = 'capítulo 2, “O que é calor?”, p. 31'; d.fontes[0].nota = 'O autor pergunta: vale fora da faixa?'; })).toEqual([]);
  });
});

describe('P3 (C3 · B8) · sem-mudanca com magnitude alta', () => {
  const t = (f: (d: any) => void) => regras('tabela-de-sentidos', (d) => { d.linhas[0].sentido = 'sem-mudanca'; f(d.linhas[0].magnitude); });
  const tolerancia = { valor: '0.5', fontes: [{ ref: 'FONTE-FICTICIA', local: 'p. 2' }] };
  it('50 K não é ausência de mudança; nem valor pequeno sem tolerância, nem acima dela', () => {
    expect(t((m) => { m.valor = '50.0'; })).toEqual(['sem-mudanca-incoerente']);
    expect(t((m) => { m.valor = '0.1'; })).toEqual(['sem-mudanca-incoerente']);
    expect(t((m) => { m.valor = '-0.6'; m.tolerancia = tolerancia; })).toEqual(['sem-mudanca-incoerente']);
  });
  it('aceita magnitude nula, zero ou variação dentro da tolerância declarada com fonte', () => {
    expect(regras('tabela-de-sentidos', (d) => { d.linhas[0].sentido = 'sem-mudanca'; d.linhas[0].magnitude = null; })).toEqual([]);
    expect(t((m) => { m.valor = '0'; })).toEqual([]);
    expect(t((m) => { m.valor = '-0.4'; m.tolerancia = tolerancia; })).toEqual([]);
    expect(t((m) => { delete m.valor; m.min = '-0.3'; m.max = '0.5'; m.tolerancia = tolerancia; })).toEqual([]);
  });
});

describe('P4 e P5 (C4 · B7) · graus de liberdade e fator k', () => {
  const pressao = (f: (e: any) => void) => regras('incerteza-de-entrada', (d) => f(d.entradas[2]));
  it('P4: Tipo A com graus de liberdade infinitos', () => {
    expect(pressao((e) => { e.avaliacao = 'A'; })).toEqual(['graus-de-liberdade']);
    expect(pressao((e) => { e.avaliacao = 'A'; e.graus_de_liberdade = 9; })).toEqual([]);
  });
  it('P5: retangular com k = 2 é impossível, porque a distribuição acaba em √3·u', () => {
    expect(pressao((e) => { e.distribuicao = 'retangular'; })).toEqual(['k-incoerente']);
    expect(pressao((e) => { e.distribuicao = 'em-u'; e.declarado.k = '1.5'; e.incerteza_padrao.absoluta = '6.667'; })).toEqual(['k-incoerente']);
  });
  it('P5: retangular expandida é legítima com k até √3', () => {
    expect(pressao((e) => { e.distribuicao = 'retangular'; e.declarado.k = '1.65'; e.incerteza_padrao.absoluta = '6.061'; })).toEqual([]);
    expect(pressao((e) => { e.distribuicao = 'retangular'; e.declarado.k = '1.73'; e.declarado.abrangencia = '1'; e.incerteza_padrao.absoluta = '5.78'; })).toEqual([]);
  });
});

describe('P6 (C4 · B7 e B11) · farad, coulomb e degC', () => {
  const entrada = (i: number, f: (e: any) => void) => regras('incerteza-de-entrada', (d) => f(d.entradas[i]));
  it.each([['F', 'capacitância de exemplo'], ['C', 'carga elétrica de exemplo']])('P6a: %s é aceito em %s, com grz nulo e justificativa', (unidade, grandeza) => {
    const mudar = (e: any) => { e.grandeza = grandeza; e.unidade = e.unidade_da_leitura = unidade; };
    expect(entrada(3, mudar)).toEqual([]);
    expect(entrada(3, (e) => { mudar(e); delete e.grz_justificativa; })).toEqual(['grandeza-sem-identidade']);
  });
  it.each(['F', 'C'])('P6a: %s em entrada de pressão, ou chamado de temperatura, continua recusado', (unidade) => {
    expect(entrada(2, (e) => { e.unidade = unidade; })).toEqual(['unidade-da-incerteza']);
    expect(entrada(3, (e) => { e.grandeza = 'Temperatura do ar'; e.unidade = unidade; })).toEqual(['unidade-da-incerteza']);
  });
  it.each(['degC', '°C', 'ºC', '°F', 'degF', '% da leitura'])('P6b: %s não é unidade de incerteza, com GRZ ou sem ela', (unidade) => {
    for (const i of [0, 2, 3]) expect(entrada(i, (e) => { e.unidade = unidade; }), `entrada ${i}`).toEqual(['unidade-da-incerteza']);
  });
});

describe('P7 (C6 · B4) · experimento com sorteio simulado', () => {
  it('caso simulado não vira validação experimental, nem com oráculo experimental', () => {
    const c = cenarioReal(experimental);
    expect(c.validarOraculo()).toEqual([]);
    expect(c.validar((d) => { validacao(d); d.amostragem = 'sorteio-simulado'; d.semente = 42; })).toEqual(['empirico-com-simulado']);
    expect(c.validar((d) => { validacao(d); d.amostragem = 'grade-deterministica'; })).toContain('empirico-com-simulado');
    expect(c.validar(validacao)).toEqual([]);
  });
  it('nem o grau empírico cabe em classe de verificação', () => {
    expect(cenarioReal(experimental).validar((d) => { validacao(d); d.classe = 'verificacao-computacional'; })).toEqual(['classe-incoerente']);
  });
});

describe('P8 (C6 · B9) · conjunto reservado sem lacre aberto', () => {
  it('sem lacre, com lacre vazio e com lacre fechado', () => {
    expect(regras('resultado', (d) => { d.conjunto = 'reservado'; })).toEqual(['lacre-ausente']);
    expect(cenarioReservado(() => {}).validar()).toEqual(['lacre-nao-aberto']);
    expect(cenarioReservado(lacrado).validar()).toEqual(['lacre-nao-aberto']);
  });
  it('com lacre aberto passa, sem que o arquivo reservado seja público', () => {
    expect(cenarioReservado(aberto).validar()).toEqual([]);
  });
});
