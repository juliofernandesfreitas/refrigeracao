/**
 * BCCT · etapa R, Fase 1 · as seis brechas que a sessão integradora achou no commit 151d201.
 *
 * Como nos probes da R-B, cada teste exige a regra específica, e o caso legítimo parecido continua aceito ao lado.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { foraDoDominio } from '../../../tools/bcct/bancada/medidas';
import { pertenceAUniao, type Dominio, type Intervalo } from '../../../tools/bcct/dominios';
import { aberto, cenarioReal, cenarioReservado, lacrado, ler, limpar, medida, regras, validacao, type Doc } from './ajudantes';

afterAll(limpar);

const semIntervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };
const fechado = { min_incluso: true, max_incluso: true };
const aberta = { min_incluso: false, max_incluso: false };
const x = (min: string, max: string, bordas: object = fechado) => ({ min, max, ...bordas });

describe('1 · categorias do domínio avaliado × as do oráculo', () => {
  const oraculo = (categorias: Doc) => cenarioReal((d) => { d.dominio.categorias = categorias; });
  const avaliar = (c: Doc, categorias: Doc) => c.validar((d: Doc) => { d.dominio_avaliado.categorias = categorias; });

  it('oráculo de água não serve para r410a, nem para água e r410a juntos', () => {
    const agua = oraculo({ fluido: ['agua'] });
    expect(avaliar(agua, { fluido: ['r410a'] })).toEqual(['dominio-fora-do-oraculo']);
    expect(avaliar(agua, { fluido: ['agua', 'r410a'] })).toEqual(['dominio-fora-do-oraculo']);
    expect(avaliar(agua, { fluido: ['agua'] })).toEqual([]);
    expect(avaliar(oraculo({ fluido: ['agua', 'r410a'] }), { fluido: ['r410a'] })).toEqual([]);
  });
  it('domínio avaliado só com categorias também é comparado', () => {
    const so = (categorias: Doc) => cenarioReal((d) => {
      d.dominio = { categorias: { fluido: ['agua'] } };
      Object.assign(d.grandezas[0], { papel: 'rotulo', grz: null, unidade: null });
    }).validar((d) => { d.dominio_avaliado = { categorias }; });
    expect(so({ fluido: ['r410a'] })).toEqual(['dominio-fora-do-oraculo']);
    expect(so({ fluido: ['agua'] })).toEqual([]);
  });
  it('calar a categoria ou o eixo, ou trocar o nome, não escapa: cada lado declara o mesmo', () => {
    const agua = oraculo({ fluido: ['agua'] });
    expect(agua.validar()).toEqual(['dominio-fora-do-oraculo']);
    expect(avaliar(agua, { refrigerante: ['r410a'] })).toEqual(['dominio-fora-do-oraculo']);
    expect(avaliar(cenarioReal(), { fluido: ['r410a'] })).toEqual(['dominio-fora-do-oraculo']);
    expect(agua.validar((d: Doc) => { d.dominio_avaliado = { categorias: { fluido: ['agua'] } }; })).toEqual(['dominio-fora-do-oraculo']);
    // O eixo que o resultado registra como pendência não foi calado (e já impede congelar).
    expect(agua.validar((d: Doc) => {
      d.dominio_avaliado = { categorias: { fluido: ['agua'] } };
      d.dominio_pendencias = [{ nome: 'x', grandeza: 'teste', unidade: 'K', faixa: '1 a 2', motivo: 'teste' }];
    })).toEqual([]);
  });
});

describe('2 · conjunto reservado: o grau é o que o lacre declara', () => {
  const doLacre = (f: (o: Doc) => void) => (d: Doc) => { aberto(d); f(d.oraculos); };

  it('validação experimental só com oráculo experimental no lacre', () => {
    expect(cenarioReservado(aberto).validar(validacao)).toEqual(['independencia-do-oraculo']);
    expect(cenarioReservado(doLacre((o) => { o[0].independencia = 'experimento'; })).validar(validacao)).toEqual([]);
    expect(cenarioReservado(aberto).validar()).toEqual([]);
  });
  it('oráculo que o lacre não tem, na identidade ou na versão', () => {
    const c = cenarioReservado(aberto);
    expect(c.validar((d) => { d.versoes.oraculos[0].id = 'outro'; })).toEqual(['oraculo-fora-do-lacre']);
    expect(c.validar((d) => { d.versoes.oraculos[0].versao = 2; })).toEqual(['oraculo-fora-do-lacre']);
  });
  it('oráculo público não substitui o lacrado', () => {
    const { resultado } = cenarioReal();
    expect(cenarioReservado(aberto).validar((d) => { d.versoes.oraculos = resultado.versoes.oraculos; })).toEqual(['oraculo-fora-do-lacre']);
  });
  it('lacre com graus diferentes: cada resultado conta só os casos do seu grau', () => {
    const c = cenarioReservado(doLacre((o) => {
      o[0].casos = 5;
      o.push({ id: 'oraculo-medido', versao: 1, independencia: 'experimento', casos: 15 });
    }));
    const medido = (d: Doc) => { validacao(d); d.versoes.oraculos[0].id = 'oraculo-medido'; };
    expect(c.validar(medido)).toEqual([]);
    expect(c.validar()).toEqual(['contagem']);
    // Citar o mesmo oráculo duas vezes não dobra os casos.
    expect(c.validar((d) => { d.versoes.oraculos.push(structuredClone(d.versoes.oraculos[0])); })).toEqual(['contagem']);
    expect(c.validar((d) => { medido(d); d.versoes.oraculos.push({ ...d.versoes.oraculos[0], id: 'oraculo-reservado' }); })).toEqual(['independencia-do-oraculo']);
  });
  it('o lacre declara oráculo, grau e quantidade, sem caso e sem hash', () => {
    const l = (f: (d: Doc) => void) => regras('lacre', f);
    expect(l(lacrado)).toEqual([]);
    expect(l((d) => { lacrado(d); d.oraculos = []; })).toEqual(['oraculos-do-lacre']);
    expect(l((d) => { lacrado(d); d.oraculos[0].casos = 19; })).toEqual(['oraculos-do-lacre']);
    expect(l((d) => { lacrado(d); d.oraculos = [{ ...d.oraculos[0], casos: 10 }, { ...d.oraculos[0], casos: 10, independencia: 'campo' }]; })).toEqual(['oraculos-do-lacre']);
    expect(l((d) => { d.oraculos = [{ id: 'o', versao: 1, independencia: 'campo', casos: 1 }]; })).toEqual(['lacre-incoerente']);
    for (const campo of ['sha256', 'sha256_saida', 'manifesto', 'respostas']) expect(l((d) => { lacrado(d); d.oraculos[0][campo] = 'a'.repeat(64); }), campo).toEqual(['esquema']);
  });
});

describe('3 · região excluída do oráculo', () => {
  const com = (excluidas: Doc[], avaliado: Doc) => cenarioReal((d) => { d.dominio.excluidas = excluidas; }).validar((d) => { Object.assign(d.dominio_avaliado, avaliado); });
  const eixo = (e: object) => ({ variaveis: [{ nome: 'x', grandeza: 'GRZ-0002', unidade: 'K', ...e }] });
  const meio = [{ variaveis: { x: [x('1.2', '1.8')] }, motivo: 'teste' }];

  it('o domínio avaliado não pode entrar nela, nem por um ponto', () => {
    expect(com(meio, {})).toEqual(['dominio-fora-do-oraculo']);
    expect(com(meio, eixo({ intervalos: [x('1', '1.2')] }))).toEqual(['dominio-fora-do-oraculo']);
    expect(com(meio, eixo({ valores: ['1', '1.5'] }))).toEqual(['dominio-fora-do-oraculo']);
  });
  it('encostar na borda aberta, contorná-la ou excluí-la também é legítimo', () => {
    expect(com(meio, eixo({ intervalos: [x('1', '1.2', { min_incluso: true, max_incluso: false })] }))).toEqual([]);
    expect(com([{ variaveis: { x: [x('1.2', '1.8', aberta)] }, motivo: 'teste' }], eixo({ intervalos: [x('1', '1.2')] }))).toEqual([]);
    expect(com(meio, eixo({ valores: ['1', '2'] }))).toEqual([]);
    expect(com(meio, { excluidas: [{ variaveis: { x: [x('1.1', '1.9')] }, motivo: 'teste' }] })).toEqual([]);
    expect(com(meio, { excluidas: [{ variaveis: { x: [x('1.3', '1.8')] }, motivo: 'teste' }] })).toEqual(['dominio-fora-do-oraculo']);
  });
  it('em dois eixos, só a combinação excluída é proibida', () => {
    const p = (min: string, max: string) => ({ nome: 'p', grandeza: 'GRZ-0001', unidade: 'Pa', intervalos: [x(min, max)] });
    const c = cenarioReal((d) => {
      d.grandezas.push({ nome: 'pressao', coluna: 'p', papel: 'entrada', grz: 'GRZ-0001', unidade: 'Pa' });
      d.dominio.variaveis.push(p('1', '9'));
      d.dominio.excluidas = [{ variaveis: { x: [x('1', '2')], p: [x('5', '9')] }, motivo: 'teste' }];
    }, 'x,y,p\n1,2,1\n3,6,9\n');
    expect(c.validarOraculo()).toEqual([]);
    expect(c.validar((d) => { d.dominio_avaliado.variaveis.push(p('1', '6')); })).toEqual(['dominio-fora-do-oraculo']);
    expect(c.validar((d) => { d.dominio_avaliado.variaveis.push(p('1', '4')); })).toEqual([]);
  });
});

describe('1 e 3 · a comparação de domínios em si', () => {
  const dominio = (eixos: Record<string, Intervalo[]>, excluidas: Record<string, Intervalo[]>[] = []): Dominio => ({
    eixos: Object.entries(eixos).map(([nome, conjunto]) => ({ nome, grandeza: 'GRZ-0001', unidade: 'Pa', conjunto, discreto: false })),
    excluidas: excluidas.map((e) => ({ eixos: e, motivo: 'teste' })), categorias: {}, restricoes: [], condicoesDeContorno: [], hipoteses: [],
  });

  it('concorda com a força bruta em 1000 pares de domínios sorteados', () => {
    let s = 12345;
    const sorteio = (n: number) => (s = (s * 1103515245 + 12345) % 2147483648) % n;
    const intervalo = (): Intervalo => {
      const [a, b] = [sorteio(5), sorteio(5)];
      return a === b ? { min: a, max: a, minIncluso: true, maxIncluso: true } : { min: Math.min(a, b), max: Math.max(a, b), minIncluso: sorteio(2) === 1, maxIncluso: sorteio(2) === 1 };
    };
    const uniao = () => Array.from({ length: 1 + sorteio(2) }, intervalo);
    const excluidas = () => Array.from({ length: sorteio(2) }, (): Record<string, Intervalo[]> => (sorteio(2) ? { a: uniao() } : { a: uniao(), b: uniao() }));
    const largo = (min: number): Intervalo => ({ min, max: min + 3, minIncluso: true, maxIncluso: true });
    // Extremos inteiros de 0 a 4: os inteiros e os meios entre eles representam todos os pontos.
    const pontos = Array.from({ length: 11 }, (_, i) => i / 2 - 0.5);
    const tem = (d: Dominio, p: Record<string, number>) => d.eixos.every((e) => pertenceAUniao(p[e.nome], e.conjunto)) && !d.excluidas.some((x) => Object.entries(x.eixos).every(([n, u]) => pertenceAUniao(p[n], u)));
    let cabem = 0;
    for (let n = 0; n < 1000; n++) {
      const avaliado = dominio({ a: uniao(), b: uniao() }, excluidas());
      const oraculo = dominio({ a: [largo(0), intervalo()], b: [largo(1), intervalo()] }, excluidas());
      const cabe = pontos.every((a) => pontos.every((b) => !tem(avaliado, { a, b }) || tem(oraculo, { a, b })));
      if (cabe) cabem++;
      expect(foraDoDominio(avaliado, oraculo, new Set()).length === 0, JSON.stringify({ avaliado, oraculo })).toBe(cabe);
    }
    expect(cabem).toBeGreaterThan(200);
    expect(cabem).toBeLessThan(800);
  });
  it('grade densa em três eixos não é recusada pelo tamanho', () => {
    const valores = Array.from({ length: 40 }, (_, i): Intervalo => ({ min: i, max: i, minIncluso: true, maxIncluso: true }));
    const grade = dominio({ a: valores, b: valores, c: valores });
    expect(foraDoDominio(grade, grade, new Set())).toEqual([]);
    expect(foraDoDominio(grade, dominio({ a: valores, b: valores, c: valores.slice(1) }), new Set())).toHaveLength(1);
  });
});

describe('4 · estimativa fora do próprio intervalo', () => {
  const r = (f: (d: Doc) => void) => regras('resultado', f);
  const intervalo = (metodo: string, inferior: number, superior: number, mais: object = {}) => ({ metodo, nivel: 0.95, inferior, superior, semente: metodo.startsWith('bootstrap') ? 1 : null, justificativa: 'teste', ...mais });
  const motivo = { estimativa_fora_justificativa: 'Percentil com viés: a estatística reamostrada fica acima da calculada na amostra.' };

  it('recusa sem explicação; dentro ou na borda, aceita', () => {
    expect(r((d) => { d.intervalo = intervalo('bootstrap', 0.1, 0.2); })).toEqual(['estimativa-fora-do-intervalo']);
    expect(r((d) => { d.intervalo = intervalo('outro', 0.81, 0.9); })).toEqual(['estimativa-fora-do-intervalo']);
    expect(r((d) => { d.intervalo = intervalo('bootstrap', 0.5, 0.9); })).toEqual([]);
    expect(r((d) => { d.intervalo = intervalo('bootstrap', 0.8, 0.9); })).toEqual([]);
  });
  it('com a justificativa, aceita onde o método permite; em Wilson, nunca', () => {
    for (const metodo of ['bootstrap', 'estratificado', 'outro']) expect(r((d) => { d.intervalo = intervalo(metodo, 0.81, 0.9, motivo); }), metodo).toEqual([]);
    expect(r((d) => { Object.assign(d.intervalo, { inferior: 0.81 }, motivo); })).toContain('estimativa-fora-do-intervalo');
    expect(r((d) => { d.intervalo = intervalo('bootstrap', 0.5, 0.9, motivo); })).toEqual(['estimativa-fora-do-intervalo']);
    expect(r((d) => { d.intervalo = { ...semIntervalo, ...motivo }; })).toEqual(['estimativa-fora-do-intervalo']);
  });
  it('por que não se proíbe: percentil do bootstrap do ECE exclui a própria estimativa', () => {
    // 10 faixas com 10 casos, previsão 0,5 e 5 acertos em cada: ECE = 0. Reamostrando dentro de cada faixa, ECE* = 0 só
    // quando todas repetem 5 acertos, C(10,5)/2¹⁰ cada. ECE* nunca é negativo: se essa chance é menor que 2,5 %, o
    // percentil inferior de um intervalo de 95 % é maior que zero, e a estimativa fica fora.
    const chance = (252 / 1024) ** 10;
    expect(chance).toBeLessThan(0.025);
    expect(r((d) => { Object.assign(d, { ...medida('ece', 'ece'), tipo_de_metrica: 'calibracao', natureza_do_escore: 'probabilidade-em-avaliacao', numerador: null, valor: 0, intervalo: intervalo('bootstrap', 0.07, 0.17, motivo) }); })).toEqual([]);
  });
});

describe('5 · limites das métricas conhecidas', () => {
  const calibracao = (metrica: string, valor: number, intervalo: object = semIntervalo, familia = /^(?:brier|ece|log-loss)/.exec(metrica)![0], conta = 'nenhuma') => regras('resultado', (d) => { Object.assign(d, { ...medida(metrica, familia, conta), tipo_de_metrica: 'calibracao', natureza_do_escore: 'probabilidade-em-avaliacao', numerador: null, valor, intervalo }); });
  const continua = (metrica: string, valor: number, familia = metrica.split('-')[0], conta = 'nenhuma') => regras('resultado', (d) => { Object.assign(d, { ...medida(metrica, familia, conta), tipo_de_metrica: 'continua', numerador: null, valor, grz: 'GRZ-0001', unidade: 'kPa', intervalo: semIntervalo }); });

  it.each([['brier', 1.5], ['brier', -0.1], ['brier-por-falha', 1.01], ['ece', 1.2], ['ece', -0.01], ['log-loss', -0.1]])('calibração: %s = %f é impossível', (m, v) => {
    expect(calibracao(m, v)).toEqual(['metrica-fora-do-limite']);
  });
  it.each([['rmse', -1], ['rmse-pressao', -0.1], ['mse', -1], ['mae', -0.5]])('contínua: %s = %f é impossível', (m, v) => {
    expect(continua(m, v)).toEqual(['metrica-fora-do-limite']);
  });
  it('os extremos valem, e log-loss passa de 1', () => {
    for (const [m, v] of [['brier', 0], ['brier', 1], ['ece', 1], ['log-loss', 2.3]] as const) expect(calibracao(m, v), `${m} ${v}`).toEqual([]);
    for (const [m, v] of [['rmse', 0], ['rmse', 250]] as const) expect(continua(m, v), `${m} ${v}`).toEqual([]);
  });
  it('viés, métrica desconhecida e diferença entre métricas podem ser negativos', () => {
    for (const m of ['vies', 'erro-medio']) expect(continua(m, -3, 'outra'), m).toEqual([]);
    for (const m of ['diferenca-de-rmse', 'rmse-variacao', 'rmse-reducao']) expect(continua(m, -3, 'rmse', 'diferenca'), m).toEqual([]);
    // Brier skill score compara com uma referência e pode ser negativo; o Brier somado nas classes vai até 2.
    expect(calibracao('brier-skill-score', -0.4, semIntervalo, 'brier', 'reducao-relativa')).toEqual([]);
    expect(calibracao('brier-multiclasse', 1.5, semIntervalo, 'brier-multiclasse')).toEqual([]);
  });
  it('o intervalo também não passa do limite', () => {
    const i = (inferior: number, superior: number) => ({ metodo: 'outro', nivel: 0.95, inferior, superior, semente: null, justificativa: 'teste' });
    expect(calibracao('brier', 0.05, i(-0.02, 0.12))).toEqual(['metrica-fora-do-limite']);
    expect(calibracao('brier', 0.05, i(0, 0.12))).toEqual([]);
  });
});

describe('6 · só o Júlio abre o lacre', () => {
  const l = (f: (d: Doc) => void) => regras('lacre', f);
  it('pessoa da frente integracao não abre', () => {
    expect(l((d) => { aberto(d); d.autor.frente = 'integracao'; })).toEqual(['abertura-so-do-julio']);
    expect(l((d) => { aberto(d); d.autor.frente = 'R-A'; })).toEqual(['abertura-so-do-julio']);
    expect(l(aberto)).toEqual([]);
  });
  it('a integração continua podendo gravar o lacre vazio e o fechado', () => {
    expect(ler('lacre').autor.frente).toBe('integracao');
    expect(l(() => {})).toEqual([]);
    expect(l(lacrado)).toEqual([]);
  });
  it('resultado reservado não se apoia em lacre aberto por outra frente', () => {
    expect(cenarioReservado((d) => { aberto(d); d.autor = { ...d.autor, frente: 'integracao' }; }).validar()).toEqual(['lacre-ausente']);
  });
});
