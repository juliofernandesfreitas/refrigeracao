/**
 * PET-AD-003: "1.000" numa quantidade é mil; numa grandeza física o ponto continua sendo decimal.
 * O que não dá para entender num campo de quantidade é recusado, nunca arredondado nem zerado em silêncio.
 */
import { describe, expect, it, vi } from 'vitest';
import { lerAjuste } from '../src/adega-3d/carga';
import * as nucleo from '../src/core/adega/cargaAdega';
import { calcularAdega } from '../src/core/adega/cargaAdega';
import { interpretarAdega, numerosFalados } from '../src/ui/adega/ditadoAdega';
import { premissas, variacoes } from '../src/ui/adega/premissas';
import { FORM_PADRAO, MAX_PORTAS, calcularFormulario, errosDeQuantidade, informar, paraProjeto, type FormAdega } from '../src/ui/cargaAdega';
import { lerNumero } from '../src/ui/campos';
import { avisoDeInteiro, avisoDeMilhar, lerContagem, lerInteiro } from '../src/ui/numeros';

const base: FormAdega = informar(FORM_PADRAO, { c: '3', l: '2', a: '2,4' });
const com = (m: Partial<FormAdega>) => informar(base, m);

describe('quantidade inteira digitada', () => {
  it.each([['1000', 1000], ['1.000', 1000], ['2.500', 2500], ['12.500', 12500], ['1.000.000', 1000000], [' 12 ', 12], ['0', 0], ['300,0', 300], ['300.00', 300]])('%s → %d', (t, n) => {
    expect(lerInteiro(t)).toBe(n);
    expect(avisoDeInteiro(t)).toBeUndefined();
  });
  it.each(['2,5', '1.5', '1,500', '12.50', '1.00.000', '1..000', '01.000', '0.500', '1 000', '1.000,5', '-5', '1e3', 'abc', '.', '-'])('%s é recusado, com aviso', (t) => {
    expect(lerInteiro(t)).toBeUndefined();
    expect(avisoDeInteiro(t)).toMatch(/inteiro/);
  });
  it('vazio não é erro', () => { expect(lerInteiro('')).toBeUndefined(); expect(avisoDeInteiro('  ')).toBeUndefined(); });
  it('aberturas por dia aceitam média com vírgula, e o milhar continua milhar', () => {
    expect(lerContagem('1.500')).toBe(1500);
    expect(lerContagem('7,5')).toBe(7.5);
    expect(lerContagem('20')).toBe(20);
  });
});

describe('grandezas físicas: nada muda', () => {
  it.each([['1.500', 1.5], ['2,5', 2.5], ['2.5', 2.5], ['-18', -18], ['1.013', 1.013], ['12.500', 12.5]])('lerNumero(%s) = %d', (t, n) => expect(lerNumero(t)).toBe(n));
  it('potência e altitude com cara de milhar avisam, sem trocar o valor', () => {
    expect(avisoDeMilhar('1.500', 'W')).toBe('Lido como 1,5 W. Se é 1.500 W, digite 1500.');
    expect(avisoDeMilhar('12.500', 'W')).toContain('digite 12500');
    for (const t of ['1500', '1,500', '2.5', '0.500', '']) expect(avisoDeMilhar(t, 'W')).toBeUndefined();
    expect(paraProjeto(com({ equipW: '1.500' }), 800).equipamentos.W).toBe(1.5);
    expect(paraProjeto(com({ c: '2.500', ti: '12.500' }), 800).dim.c).toBe(2.5);
  });
});

describe('formulário da adega', () => {
  it('lê o milhar nas quantidades', () => {
    const p = paraProjeto(com({ estoque: '12.500', repDia: '1.000', pessoasN: '2', antiSuor: true, antiSuorPortas: '1.000', portas: { ...FORM_PADRAO.portas, qtd: '2', passagens: '1.500' } }), 800);
    expect(p.garrafas.estoque).toBe(12500);
    expect(p.garrafas.reposicaoDia).toBe(1000);
    expect(p.antiSuor!.nPortas).toBe(1000);
    expect(p.infiltracao.metodo === 'portas' && p.infiltracao.portas.map((x) => x.passagensDia)).toEqual([1500, 1500]);
  });
  it('mesma carga escrevendo 1000 ou 1.000', () => {
    const a = calcularFormulario(com({ estoque: '1000', repDia: '24' }), 800), b = calcularFormulario(com({ estoque: '1.000', repDia: '24' }), 800);
    expect(a.ok).toBe(true);
    expect(b.qReq_W).toBe(a.qReq_W);
    expect(b.inercia).toEqual(a.inercia);
    expect(a).toEqual(calcularAdega(paraProjeto(com({ estoque: '1000', repDia: '24' }), 800)));
  });
  it.each([
    ['Total guardado', { estoque: '2,5' }], ['Entram por dia', { repDia: '1.5' }], ['Pessoas', { pessoasN: '1,5' }],
    ['Portas iguais', { metodo: 'portas', portas: { ...FORM_PADRAO.portas, qtd: '1,5' } }], ['Portas com anti-suor', { antiSuor: true, antiSuorPortas: '-1' }],
  ] as [string, Partial<FormAdega>][])('%s que não é inteiro bloqueia o resultado e diz qual é', (nome, m) => {
    const r = calcularFormulario(com(m), 800);
    expect(r.ok).toBe(false);
    expect(r.fechamento).toBeNull();
    expect(r.selecao).toBeNull();
    expect(r.avisos[0]).toMatchObject({ nivel: 'erro' });
    expect(r.avisos[0].texto).toContain(nome);
  });
  it('campo que não está em uso não trava a conta', () => {
    expect(errosDeQuantidade(com({ antiSuor: false, antiSuorPortas: 'x' }))).toEqual([]);
    expect(errosDeQuantidade(com({ metodo: 'trocas', portas: { ...FORM_PADRAO.portas, qtd: 'x' } }))).toEqual([]);
  });
  it('premissas e faixa partem do milhar lido', () => {
    const f = com({ estoque: '1.000', portas: { ...FORM_PADRAO.portas, passagens: '1.500' } });
    const ar = variacoes({ ...f, informados: ['c', 'l', 'a'], metodo: 'portas' }, 800).find((v) => v.id === 'ar')!;
    expect(ar.texto).toBe('750 a 3000 por dia');
    const g = variacoes({ ...f, repDia: '1.000', informados: ['c', 'l', 'a'] }, 800).find((v) => v.id === 'garrafas')!;
    expect(g.mais.garrafas.reposicaoDia).toBe(2000);
    expect(premissas(f, 800).length).toBeGreaterThan(0);
  });
});

describe('quantidade falada', () => {
  it.each([
    ['mil', '1000'], ['mil e duzentas', '1200'], ['mil duzentas', '1200'], ['duas mil e quinhentas', '2500'], ['doze mil e quinhentas', '12500'],
    ['mil e cinquenta', '1050'], ['mil e duzentas e cinquenta e cinco', '1255'], ['seiscentas', '600'], ['setecentos', '700'], ['oitocentas', '800'], ['novecentas e noventa', '990'],
    ['mil e meia', '1500'], ['2 mil', '2000'], ['2,5 mil', '2500'], ['dois e meio mil', '2500'], ['cento e vinte e cinco mil', '125000'], ['1.200', '1.200'], ['12.500', '12.500'],
  ])('%s → %s', (a, b) => expect(numerosFalados(a)).toBe(b));

  it.each([
    ['mil e duzentas garrafas', '1200'], ['duas mil garrafas', '2000'], ['1.000 garrafas', '1000'], ['2.500 garrafas', '2500'], ['12.500 garrafas', '12500'], ['1200 garrafas', '1200'], ['2,5 mil garrafas', '2500'],
  ])('“%s” → estoque %s', (fala, n) => expect(interpretarAdega(fala, FORM_PADRAO).mudanca.estoque).toBe(n));

  it('reposição e aberturas no milhar', () => {
    const d = interpretarAdega('entram mil e duzentas garrafas por dia e a porta abre 1.500 vezes', FORM_PADRAO);
    expect(d.mudanca.repDia).toBe('1200');
    expect(d.mudanca.portas!.passagens).toBe('1500');
    expect(d.mudanca.estoque).toBeUndefined();
  });
  it('quantidade quebrada não entra, e o aplicativo diz', () => {
    for (const fala of ['2,5 garrafas', '2,500 garrafas', '1.5 garrafas']) {
      const d = interpretarAdega(fala, FORM_PADRAO);
      expect(d.mudanca.estoque).toBeUndefined();
      expect(d.itens.join(' ')).toMatch(/Garrafas.*confira/i);
    }
  });
  it('medidas continuam decimais', () => {
    const d = interpretarAdega('2.400 por 2,50 por dois e quarenta', FORM_PADRAO);
    expect([d.mudanca.c, d.mudanca.l, d.mudanca.a].map((x) => lerNumero(x!))).toEqual([2.4, 2.5, 2.4]);
  });
});

describe('Adega 3D', () => {
  it('garrafas por dia: milhar lido; quebrado recusado', () => {
    expect(lerAjuste('garrafas', '1.000')).toBe(1000);
    expect(lerAjuste('garrafas', '24')).toBe(24);
    expect(lerAjuste('garrafas', '2,5')).toBeNaN();
  });
  it('temperaturas e horas seguem decimais', () => {
    expect(lerAjuste('ti', '12,5')).toBe(12.5);
    expect(lerAjuste('sala', '−2.5')).toBe(-2.5);
    expect(lerAjuste('horas', '18.5')).toBe(18.5);
  });
});

const GIGANTE = '9'.repeat(400);
const SEGURO = String(Number.MAX_SAFE_INTEGER), INSEGURO = '9007199254740992';
const portas = (qtd: string, metodo: 'portas' | 'trocas' = 'portas') => com({ metodo, portas: { ...FORM_PADRAO.portas, qtd } });
const doProjeto = (f: FormAdega) => { const i = paraProjeto(f, 800).infiltracao; return i.metodo === 'portas' ? i.portas : null; };

describe('limites numéricos', () => {
  it('o maior inteiro seguro passa; o seguinte não', () => {
    expect(lerInteiro(SEGURO)).toBe(Number.MAX_SAFE_INTEGER);
    expect(lerInteiro('9.007.199.254.740.991')).toBe(Number.MAX_SAFE_INTEGER);
    expect(lerContagem(SEGURO)).toBe(Number.MAX_SAFE_INTEGER);
    for (const t of [INSEGURO, '9.007.199.254.740.992', '9999999999999999999', GIGANTE, `1${'.000'.repeat(120)}`]) {
      expect(lerInteiro(t)).toBeUndefined();
      expect(lerContagem(t)).toBeUndefined();
      expect(avisoDeInteiro(t)).toMatch(/grande demais/);
    }
    for (const t of [`${GIGANTE},5`, 'Infinity', 'NaN', '1e999']) expect(lerContagem(t)).toBeUndefined();
    expect(lerNumero(GIGANTE)).toBeUndefined();
  });

  it('portas: no limite cria a lista; acima não cria e avisa, sem cortar', () => {
    expect(MAX_PORTAS).toBe(100);
    expect(doProjeto(portas('100'))).toHaveLength(100);
    expect(calcularFormulario(portas('100'), 800).avisos.some((a) => a.codigo === 'quantidade')).toBe(false);
    for (const qtd of ['101', '1.000.000', '4294967296', SEGURO, INSEGURO, GIGANTE, '2,5', '-1']) {
      expect(doProjeto(portas(qtd))!.length).toBeLessThanOrEqual(1);
      expect(calcularAdega(paraProjeto(portas(qtd), 800)).ok).toBe(false);
      const r = calcularFormulario(portas(qtd), 800);
      expect(r.ok).toBe(false);
      expect(r.avisos).toHaveLength(1);
      expect(r.avisos[0].texto).toContain('Portas iguais');
    }
    expect(calcularFormulario(portas('101'), 800).avisos[0].texto).toContain('limite do aplicativo é 100');
    expect(portas('101').portas.qtd).toBe('101');
  });

  it('campo de portas fora de uso: nenhuma lista, nenhum erro', () => {
    const certo = calcularFormulario(portas('1', 'trocas'), 800);
    for (const qtd of ['101', '4294967296', GIGANTE, 'abc']) {
      expect(doProjeto(portas(qtd, 'trocas'))).toBeNull();
      expect(errosDeQuantidade(portas(qtd, 'trocas'))).toEqual([]);
      expect(calcularFormulario(portas(qtd, 'trocas'), 800)).toEqual(certo);
    }
  });

  it('com quantidade inválida a conta nem é chamada', () => {
    const espia = vi.spyOn(nucleo, 'calcularAdega');
    calcularFormulario(com({ estoque: GIGANTE }), 800);
    expect(espia).not.toHaveBeenCalled();
    espia.mockRestore();
  });

  it('valores extremos nas outras quantidades avisam e não viram resultado', () => {
    for (const m of [{ estoque: INSEGURO }, { repDia: GIGANTE }, { pessoasN: INSEGURO }, { antiSuor: true, antiSuorPortas: GIGANTE }, { portas: { ...FORM_PADRAO.portas, passagens: GIGANTE }, metodo: 'portas' as const }]) {
      const r = calcularFormulario(com(m), 800);
      expect(r.ok).toBe(false);
      expect(r.avisos[0].texto).toMatch(/grande demais/);
    }
  });

  it('ditado com número enorme não vira outro número', () => {
    for (const fala of [`${'9'.repeat(23)} garrafas`, `${GIGANTE} garrafas`, '9999999999999999 mil garrafas', '9007199254741 mil e duzentas garrafas']) {
      const d = interpretarAdega(fala, FORM_PADRAO);
      expect(d.mudanca.estoque).toBeUndefined();
      expect(d.itens.join(' ')).toMatch(/Garrafas.*confira/i);
    }
  });

  it('Adega 3D: garrafas fora do inteiro seguro é recusado', () => {
    expect(lerAjuste('garrafas', INSEGURO)).toBeNaN();
    expect(lerAjuste('garrafas', GIGANTE)).toBeNaN();
  });
});
