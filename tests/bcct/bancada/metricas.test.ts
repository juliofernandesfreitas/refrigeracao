/**
 * BCCT · etapa R, Fase 2 · métricas da bancada. Casos e respostas inventados: nada aqui mede o diagnóstico do app.
 */
import { describe, expect, it } from 'vitest';
import { acertoEntreOsPrimeiros, alarmeFalso, type CasoMedido, type Resposta } from '../../../tools/bcct/bancada/metricas';
import { regras } from './ajudantes';

const caso = (id: string, falha: string | null, severidade: string | null = 'leve'): CasoMedido => ({ id, falha, severidade, referencia: 'm' });
const lista = (...pares: [string, number][]): Resposta => pares.map(([falha, indice]) => ({ falha, indice }));
const CONHECIDAS = ['a', 'b', 'c', 'd'];
const medir = (casos: CasoMedido[], respostas: Record<string, Resposta>, k = 3) => acertoEntreOsPrimeiros(casos, (c) => respostas[c.id], { k, conhecidas: CONHECIDAS });

describe('acerto entre os k primeiros', () => {
  it('conta a falha certa até a posição k', () => {
    const ordem = lista(['a', 4], ['b', 3], ['c', 2], ['d', 1]);
    const m = medir([caso('1', 'c'), caso('2', 'd')], { 1: ordem, 2: ordem });
    expect(m.campos).toMatchObject({ metrica: 'acerto-entre-os-3-primeiros', numerador: 1, denominador: 2, valor: 0.5, total_de_casos: 2, excluidos: [] });
    expect(m.erros).toEqual([{ caso: '2', falha: 'd', posicao: 4 }]);
  });
  it('a ordem da lista não conta, só o índice', () => expect(medir([caso('1', 'a')], { 1: lista(['d', 1], ['c', 2], ['b', 3], ['a', 4]) }, 1).campos.valor).toBe(1));
  it('empate conta contra: quem empata não ganha a posição, e o caso é listado', () => {
    const m = medir([caso('1', 'a')], { 1: lista(['a', 1], ['b', 1], ['c', 1], ['d', 1]) });
    expect(m.campos.valor).toBe(0);
    expect(m.erros).toEqual([{ caso: '1', falha: 'a', posicao: 4 }]);
    expect(m.decididos_por_empate).toEqual(['1']);
  });
  it('caso sem resposta é erro, não exclusão: tirá-lo aumentaria o acerto', () => {
    const m = medir([caso('1', 'a'), caso('2', 'b')], { 1: lista(['a', 1]), 2: null });
    expect(m.campos).toMatchObject({ numerador: 1, denominador: 2, excluidos: [] });
    expect(m.erros).toEqual([{ caso: '2', falha: 'b', posicao: null }]);
  });
  it('caso sem falha e falha que o avaliado não conhece saem da conta, com o motivo e a quantidade', () => {
    const m = medir([caso('1', 'a'), caso('2', null, null), caso('3', 'z')], { 1: lista(['a', 1]), 2: null, 3: null });
    expect(m.campos).toMatchObject({ numerador: 1, denominador: 1, total_de_casos: 3 });
    expect(m.campos.excluidos).toEqual([{ motivo: expect.stringContaining('sem falha'), quantidade: 1 }, { motivo: expect.stringContaining('z'), quantidade: 1 }]);
  });
  it('mostra cada falha com o seu denominador: a média esconde a que nunca acerta', () => {
    const m = medir([caso('1', 'a'), caso('2', 'a', 'grave'), caso('3', 'b')], { 1: lista(['a', 1]), 2: lista(['a', 1]), 3: lista(['a', 2]) });
    expect(m.por_falha).toEqual([{ falha: 'a', acertos: 2, casos: 2 }, { falha: 'b', acertos: 0, casos: 1 }]);
  });
  it('intervalo de Wilson só com casos independentes; repetições da mesma condição são um grupo', () => {
    const r = { 1: lista(['a', 1]), 2: lista(['b', 1]) };
    expect(medir([caso('1', 'a'), caso('2', 'b')], r).campos.intervalo).toMatchObject({ metodo: 'wilson', nivel: 0.95 });
    const m = medir([caso('1', 'a'), caso('2', 'a')], r);
    expect(m.campos.dependencia_entre_casos).toMatchObject({ independentes: false, grupos: 1 });
    expect(m.campos.intervalo).toMatchObject({ metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null });
  });
  it('sem caso avaliável não há valor', () => expect(medir([caso('1', null, null)], { 1: null }).campos).toMatchObject({ denominador: 0, valor: null, intervalo: null }));
  it.each([
    ['índice que não é número', lista(['a', NaN]), /índice/],
    ['falha repetida na resposta', lista(['a', 1], ['a', 2]), /repetida/],
    ['falha fora do vocabulário na resposta', lista(['z', 1]), /vocabulário/],
  ])('%s é erro do avaliado, não acerto nem falta', (_n, resposta, erro) => expect(() => medir([caso('1', 'a')], { 1: resposta })).toThrow(erro));
  it.each([0, 1.5, 4])('k = %s não mede nada com 4 falhas', (k) => expect(() => medir([caso('1', 'a')], { 1: null }, k)).toThrow(/k = /));
  it('id de caso repetido é recusado', () => expect(() => medir([caso('1', 'a'), caso('1', 'b')], {})).toThrow(/repetido/));
});

describe('alarme falso', () => {
  it('conta só os casos sem falha em que o avaliado acusou alguma', () => {
    const casos = [caso('1', null, null), { ...caso('2', null, null), referencia: 'n' }, caso('3', 'a')];
    const m = alarmeFalso(casos, (c) => c.id !== '2');
    expect(m.campos).toMatchObject({ metrica: 'alarme-falso', numerador: 1, denominador: 2, valor: 0.5, total_de_casos: 3 });
    expect(m.casos).toEqual(['1']);
  });
});

describe('a métrica cabe no contrato C6', () => {
  const ordem = lista(['a', 2], ['b', 1]);
  it.each([
    ['independentes', [caso('1', 'a'), caso('2', 'b')]],
    ['com repetições', [caso('1', 'a'), caso('2', 'a'), caso('3', 'b')]],
    ['com excluídos', [caso('1', 'a'), caso('2', null, null)]],
    ['sem caso avaliável', [caso('1', null, null)]],
  ])('%s', (_n, casos) => {
    const { campos } = acertoEntreOsPrimeiros(casos, () => ordem, { k: 1, conhecidas: CONHECIDAS });
    expect(regras('resultado', (d) => { Object.assign(d, campos, { natureza_do_escore: 'heuristica-nao-calibrada' }); })).toEqual([]);
  });
});
