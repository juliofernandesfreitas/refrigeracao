import { describe, expect, it } from 'vitest';
import { FORM_PADRAO, aplicarCidade, informar, lerFormAdega, metodoDoAr, paraProjeto, responderArSala, type FormAdega } from '../src/ui/cargaAdega';
import { MODELOS, aplicarModelo, criarModelo, lerModelos } from '../src/ui/adega/modelos';
import { premissas, variacoes } from '../src/ui/adega/premissas';
import { interpretarAdega, numerosFalados } from '../src/ui/adega/ditadoAdega';
import { calcularAdega } from '../src/core/adega/cargaAdega';
import { calcularFaixa } from '../src/core/adega/faixa';
import { CIDADES, cidadeMaisProxima } from '../src/core/adega/clima';
import { analisarCiclos, type Amostra } from '../src/core/adega/ciclos';
import { capacidadeNoPonto } from '../src/core/adega/capacidadePonto';
import { calculadaNasCondicoes, tendencia, type Conferencia } from '../src/core/adega/conferencia';
import { radiacaoDia, solNoVidro } from '../src/core/adega/solVidro';
import { CATALOGO_COMPRESSORES } from '../src/core/compressores';

const base: FormAdega = informar(FORM_PADRAO, { c: '3', l: '2', a: '2,4' });
const carga = (f: FormAdega, alt = 800) => calcularAdega(paraProjeto(f, alt));

describe('informado × assumido', () => {
  it('marca só o que o técnico mudou', () => {
    expect(base.informados.sort()).toEqual(['a', 'c', 'l']);
    const f = informar(base, { superficies: base.superficies.map((s) => (s.id === 'fundo' ? { ...s, espessura: '100' } : s)) });
    expect(f.informados).toContain('sup.fundo.espessura');
    expect(premissas(f, 0).find((p) => p.nome === 'Parede do fundo')!.origem).toBe('parte'); // falta confirmar o lado
  });
  it('formulário gravado por versão anterior mantém os valores e a mesma carga', () => {
    const { informados, modo, local, altitude, latitude, arSala, nome, ...velho } = { ...FORM_PADRAO, metodo: 'trocas' as const, c: '3', l: '2', a: '2,4', salaT: '28' };
    const f = lerFormAdega(JSON.stringify(velho));
    expect(f.modo).toBe('completo');
    expect(f.informados.sort()).toEqual(['a', 'c', 'l', 'salaT']);
    expect(carga(f).qReq_W).toBeCloseTo(carga({ ...base, metodo: 'trocas', salaT: '28' }).qReq_W, 6);
  });
});

describe('ar da porta automático', () => {
  it('pelo volume, até o técnico dizer as aberturas', () => {
    expect(metodoDoAr(base)).toBe('trocas');
    expect(metodoDoAr(informar(base, { portas: { ...base.portas, passagens: '12' } }))).toBe('portas');
  });
  it('abaixo de 5,7 m³ calcula por aberturas em vez de travar', () => {
    const p = informar(FORM_PADRAO, { c: '1,5', l: '1,5', a: '2,2' });
    expect(metodoDoAr(p)).toBe('portas');
    expect(carga(p).ok).toBe(true);
  });
  it('a escolha manual vale', () => expect(metodoDoAr({ ...base, metodo: 'portas' })).toBe('portas'));
});

describe('local e sala', () => {
  it('GPS em Niterói acha o Rio; a altitude é a do ponto', () => {
    const { cidade, km } = cidadeMaisProxima(-22.88, -43.1);
    expect(cidade.nome).toBe('Rio de Janeiro');
    const f = aplicarCidade(base, cidade, { lat: -22.88, altitudeM: 40, km });
    expect(paraProjeto(f, 900).altitudeM).toBe(40);
    expect(premissas(f, 0).find((p) => p.nome === 'Rua')!.origem).toBe('local');
  });
  it('cidade escolhida leva a própria altitude', () => expect(paraProjeto(aplicarCidade(base, CIDADES[3]), 0).altitudeM).toBe(1061));
  it('sem ar o dia todo, a sala segue a rua até ser informada', () => {
    let f = responderArSala(aplicarCidade(base, CIDADES[0]), 'desligado');
    expect(f.salaT).toBe('33,0');
    f = aplicarCidade(f, CIDADES[6]);
    expect(f.salaT).toBe('38,0');
    f = aplicarCidade(informar(f, { salaT: '29' }), CIDADES[0]);
    expect(f.salaT).toBe('29');
    expect(responderArSala(f, 'ligado').salaT).toBe('25');
  });
});

describe('modelos', () => {
  it.each(MODELOS)('$nome calcula e não marca nada como informado', (m) => {
    const f = aplicarModelo(base, m);
    expect(f.c).toBe('3');
    expect(f.informados.sort()).toEqual(['a', 'c', 'l']);
    expect(carga(f).ok).toBe(true);
  });
  it('modelo do técnico vai e volta sem levar a obra', () => {
    const f = informar(base, { nome: 'Cliente', superficies: base.superficies.map((s) => ({ ...s, area: '9', vidro: 'laminado' as const })) });
    const [m] = lerModelos(JSON.stringify([criarModelo(f, ' Meu ', 'x')]));
    const g = aplicarModelo(FORM_PADRAO, m);
    expect([m.nome, g.nome, g.c, g.superficies[0].area, g.superficies[0].vidro]).toEqual(['Meu', '', '', '', 'laminado']);
    expect(lerModelos('{x')).toEqual([]);
  });
});

describe('faixa', () => {
  const faixa = (f: FormAdega) => calcularFaixa(carga(f).qReq_W, variacoes(f, 800));
  it('contém o resultado, ordena pelos que mais pesam e encolhe quando o dado é informado', () => {
    const f = aplicarModelo(base, MODELOS[0]);
    const a = faixa(f), q = carga(f).qReq_W;
    expect(a.min_W).toBeLessThan(q);
    expect(a.max_W).toBeGreaterThan(q);
    expect(a.pesos.map((p) => p.amplitude_W)).toEqual([...a.pesos.map((p) => p.amplitude_W)].sort((x, y) => y - x));
    const b = faixa(informar(f, {}, ['salaT', 'salaUr', 'sup.frente.vidro']));
    expect(b.max_W - b.min_W).toBeLessThan(a.max_W - a.min_W);
    expect(b.pesos.some((p) => p.id === 'salaT' || p.id === 'vidro')).toBe(false);
  });
});

describe('ditado', () => {
  it.each([['três por dois', '3 por 2'], ['dois e quarenta', '2.4'], ['vinte e sete graus', '27 graus'], ['dois metros e meio', '2.5'], ['2 metros e 40', '2.4'],
    ['cento e vinte e cinco', '125'], ['dois vírgula quatro', '2.4'], ['3x2,5', '3 por 2.5'], ['2,40 m', '2.4 m']])('%s → %s', (a, b) => expect(numerosFalados(a)).toBe(b));

  it('a frase de exemplo', () => {
    const d = interpretarAdega('três por dois, dois e quarenta de altura, frente de vidro duplo, sala a vinte e sete graus', FORM_PADRAO);
    expect(d.mudanca).toMatchObject({ c: '3', l: '2', a: '2,4', salaT: '27' });
    expect(d.mudanca.superficies![0]).toMatchObject({ vidroTodo: true, vidro: 'duplo_ar' });
    expect(d.mudanca.superficies!.slice(1).some((s) => s.vidroTodo)).toBe(false);
  });
  it('sem vírgulas, como o celular escreve', () => {
    const d = interpretarAdega('adega 3 por 2 por 2,40 vidro low-e com argônio na frente fundo pega sol oeste a porta abre 15 vezes 300 garrafas sem ar condicionado', FORM_PADRAO);
    expect(d.mudanca).toMatchObject({ c: '3', l: '2', a: '2,4', estoque: '300' });
    expect(d.mudanca.ti).toBeUndefined();
    expect(d.mudanca.superficies![0]).toMatchObject({ vidroTodo: true, vidro: 'lowe_argonio', lado: 'sala' });
    expect(d.mudanca.superficies![1]).toMatchObject({ vidroTodo: false, lado: 'rua-sol', orientacao: 'O' });
    expect(d.mudanca.portas!.passagens).toBe('15');
    expect(d.arSala).toBe('desligado');
  });
  it('adega a 13 graus é temperatura; não pega sol não vira sol', () => {
    const d = interpretarAdega('adega a treze graus, lado direito não pega sol', FORM_PADRAO);
    expect(d.mudanca).toEqual({ ti: '13' });
  });
  it('frase sem dados não inventa', () => expect(interpretarAdega('bom dia tudo bem', FORM_PADRAO)).toEqual({ mudanca: {}, itens: [] }));
});

/** Compressor de 3 A com ventilador de 0,4 A sempre ligado. */
function ciclar(n: number, on: number, off: number, passo = 5): Amostra[] {
  const r: Amostra[] = [];
  for (let t = 0; t < n * (on + off); t += passo) { const l = (t % (on + off)) >= off; r.push([t, l ? 3.4 : 0.4, l ? 40 : 90, l ? 150 : 90, 35]); }
  return r;
}

describe('ciclos do compressor', () => {
  it('10 min ligado e 20 parado = 33%', () => {
    const r = analisarCiclos(ciclar(5, 600, 1200));
    expect(r.situacao).toBe('ok');
    expect(r.ciclos).toBe(4);
    expect(r.fracao).toBeCloseTo(1 / 3, 2);
    expect(r.ligado!.corrente_A).toBeCloseTo(3.4);
    expect(r.ligado!.baixa).toBeCloseTo(40);
  });
  it('falha longa de leitura descarta o ciclo em que caiu, sem contar o buraco', () => {
    const a = ciclar(6, 600, 1200).filter(([t]) => t < 4000 || t > 6000);
    const r = analisarCiclos(a);
    expect(r.ciclos).toBeLessThan(5);
    expect(r.fracao).toBeCloseTo(1 / 3, 2);
  });
  it('sempre a mesma corrente: só decide com a corrente de etiqueta', () => {
    const fixa: Amostra[] = Array.from({ length: 500 }, (_, i) => [i * 5, 3, null, null, null]);
    expect(analisarCiclos(fixa).situacao).toBe('sem-ciclo');
    expect(analisarCiclos(fixa, 3.5)).toMatchObject({ situacao: 'sempre-ligado', fracao: 1 });
    expect(analisarCiclos(fixa.map(([t]) => [t, 0.3, null, null, null] as Amostra), 3.5)).toMatchObject({ situacao: 'sempre-desligado', fracao: 0 });
  });
  it('sem leitura', () => expect(analisarCiclos([]).situacao).toBe('sem-dados'));
});

describe('capacidade no ponto', () => {
  const c = CATALOGO_COMPRESSORES.compressores.find((x) => x.modelo === 'AE4430Y')!;
  it('na condição do catálogo devolve o catálogo', () => expect(capacidadeNoPonto(c, 7.2, 32.2)!.W).toBeCloseTo(c.capacidade_W, 6));
  it('cai com evaporação mais baixa e com líquido mais quente', () => {
    expect(capacidadeNoPonto(c, 0, 32.2)!.W).toBeLessThan(c.capacidade_W);
    expect(capacidadeNoPonto(c, 7.2, 45)!.W).toBeLessThan(c.capacidade_W);
  });
  it('fora da tabela não extrapola', () => expect(capacidadeNoPonto(c, 30, 32)).toBeNull());
});

describe('conferência', () => {
  it('a calculada é a média de 24 h, sem segurança nem horas de funcionamento', () => {
    const p = paraProjeto(base, 800);
    const r = calcularAdega(p);
    const m = calculadaNasCondicoes(p, { ti_C: p.ti_C, sala_C: p.sala.tC })!;
    expect(m).toBeCloseTo((r.qReq_W * 20) / 24 / 1.1, 6);
    expect(calculadaNasCondicoes(p, { ti_C: p.ti_C, sala_C: 30 })!).toBeGreaterThan(m);
  });
  it('só fala em tendência a partir de 5', () => {
    const c = (k: number) => ({ medida_W: 100, calculada_W: 100 * k }) as Conferencia;
    expect(tendencia([])).toBeNull();
    expect(tendencia([c(1.3), c(1.3)])!.texto).toContain('ainda é pouco');
    expect(tendencia([c(2), c(0.5), c(1), c(1), c(1)])!.razaoMedia).toBeCloseTo(1);
    expect(tendencia(Array(5).fill(c(1.3)))!.texto).toContain('30% para mais');
  });
});

describe('sol pelo vidro', () => {
  const sol = aplicarCidade(informar(base, { superficies: base.superficies.map((s) => (s.id === 'frente' ? { ...s, vidroTodo: true, lado: 'rua-sol' as const, orientacao: 'O' as const } : s)) }), CIDADES[0]);
  it('entra na carga quando há local; sem local, avisa', () => {
    const r = carga(sol);
    expect(r.sol!.total_kJ_dia).toBeGreaterThan(0);
    expect(r.fechamento!.parcelas.find((p) => p.id === 'solar')!.kJ_dia).toBeCloseTo(r.sol!.total_kJ_dia, 6);
    const sem = calcularAdega({ ...paraProjeto(sol, 0), latitude: undefined });
    expect(r.qReq_W).toBeGreaterThan(sem.qReq_W);
    expect(r.avisos.some((a) => a.codigo === 'vidro_sol')).toBe(false);
    expect(sem.sol).toBeNull();
    expect(sem.avisos.some((a) => a.codigo === 'vidro_sol')).toBe(true);
    // Conferência em dia nublado compara com a conta sem o sol.
    const dia = { ti_C: 13, sala_C: 25 };
    const p = paraProjeto(sol, 0);
    expect(calculadaNasCondicoes(p, dia)! - calculadaNasCondicoes(p, { ...dia, semSol: true })!).toBeGreaterThanOrEqual(r.sol!.total_kJ_dia / 86.4 - 1e-6);
    expect(variacoes(sol, 0).some((v) => v.id === 'fatorSolar')).toBe(true);
    const erra = informar(sol, { superficies: sol.superficies.map((x) => (x.id === 'frente' ? { ...x, fatorSolar: '70' } : x)) });
    expect(carga(erra).ok).toBe(false);
  });
  it('bate com o Open-Meteo (dia mais limpo de dezembro de 2026) dentro de 15%', () => {
    for (const [lat, alt, face, ref] of [[-19.92, 785, 'O', 4397], [-19.92, 785, 'S', 3164], [-8.05, 19, 'O', 3943], [-25.43, 908, 'L', 4008], [-15.6, 187, 'N', 1470]] as const)
      expect(Math.abs(radiacaoDia(lat, alt, 355, face) / ref - 1)).toBeLessThan(0.15);
  });
  it('leste = oeste, e o fator do fabricante vale', () => {
    expect(radiacaoDia(-20, 800, 355, 'L')).toBeCloseTo(radiacaoDia(-20, 800, 355, 'O'), 4);
    const e = { areaM2: 2, vidro: 'lowe_argonio' as const, latitude: -20, altitudeM: 800, face: 'O' as const };
    expect(solNoVidro({ ...e, fsManual: 0.35 }).kJ_dia).toBeCloseTo(solNoVidro(e).kJ_dia / 2, 4);
  });
});
