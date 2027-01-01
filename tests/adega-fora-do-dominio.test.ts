import { describe, expect, it } from 'vitest';
import { calcularFaixa } from '../src/core/adega/faixa';
import { textoMemoria } from '../src/ui/CargaTermica';
import { capacidadeOuConsultar } from '../src/ui/adega/capacidade';
import { premissas, variacoes } from '../src/ui/adega/premissas';
import { relatorioSvg } from '../src/ui/adega/relatorio';
import { FORM_PADRAO, calcularFormulario, informar, type FormAdega } from '../src/ui/cargaAdega';

const base = informar(FORM_PADRAO, { c: '3', l: '2', a: '2,4' });
const montar = (m: Partial<FormAdega>) => {
  const f = { ...base, ...m }, r = calcularFormulario(f, 0);
  const pdf = () => relatorioSvg({ f, r, faixa: calcularFaixa(r.qReq_W, variacoes(f, 0)), premissas: premissas(f, 0), conferencia: null, data: new Date(2027, 0, 1), logos: { completo: '', simbolo: '' } });
  return { f, r, s: r.selecao!, pdf };
};
const contas = (s: ReturnType<typeof montar>['s']) => [...s.evaporador.memoria, ...s.compressor.memoria, ...s.condensador.memoria].join('\n');
const RUIM = /NaN|Infinity|∞|undefined/;

describe('seleção fora do domínio das correlações (A4)', () => {
  it.each([
    ['altitude de 2.135 m', { altitude: '2135' }],
    ['altitude de 3.000 m com potência elétrica', { altitude: '3000', wElet: '300' }],
    ['ar na condensadora a 44 °C', { tAmbCond: '44' }],
    ['evaporação acima de 10 °C', { ti: '18', dtProj: '4' }],
    ['evaporação acima de 10 °C com potência elétrica', { ti: '18', dtProj: '4', wElet: '300' }],
    ['evaporação abaixo de −34,4 °C', { dtProj: '60' }],
    ['DT de projeto zero', { dtProj: '0' }],
    ['DT de catálogo zero', { dtCat: '0' }],
  ])('%s: a carga sai, e nem a conta, nem a cópia, nem o PDF mostram número sem valor', (_, m) => {
    const { f, r, s, pdf } = montar(m);
    expect(r.ok).toBe(true);
    expect(s.ok).toBe(false);
    expect(contas(s)).not.toMatch(RUIM);
    expect(textoMemoria(r, f)).not.toMatch(RUIM);
    expect(textoMemoria(r, f)).toMatch(/consultar o fabricante/);
    expect(pdf()).not.toMatch(RUIM);
    expect(pdf()).toContain('consultar fabricante');
  });

  it('na fronteira (2.134 m e 43 °C) os números continuam saindo', () => {
    const { s, pdf } = montar({ altitude: '2134', tAmbCond: '43' });
    expect(s.ok).toBe(true);
    expect(pdf()).not.toContain('consultar fabricante');
    expect(pdf()).toContain(`≥ ${Math.round(s.evaporador.capCatalogo_kW * 1000).toLocaleString('pt-BR')} W`);
    const alta = montar({ altitude: '2134' });
    expect(textoMemoria(alta.r, alta.f)).not.toContain('consultar o fabricante');
  });

  it('acima da altitude o compressor (que não depende dela) continua, e evaporador e condensador mandam consultar', () => {
    const { s, pdf } = montar({ altitude: '2500' });
    expect(pdf()).toContain(`a ${Math.round(s.compressor.max_kW * 1000).toLocaleString('pt-BR')} W`);
    expect(pdf().match(/consultar fabricante/g)).toHaveLength(2);
    expect(contas(s)).toContain('Capacidade no catálogo: não calculada');
  });

  it('só formata capacidade que existe e é maior que zero', () => {
    const w = (kw: number) => `${kw} kW`;
    expect(capacidadeOuConsultar(1.5, w)).toBe('1.5 kW');
    for (const x of [NaN, Infinity, -Infinity, 0, -1]) expect(capacidadeOuConsultar(x, w)).toBe('consultar o fabricante');
  });
});
