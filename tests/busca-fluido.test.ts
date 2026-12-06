import { describe, it, expect } from 'vitest';
import { buscarFluidos, normalizar } from '../src/ui/buscaFluido';
import { FLUIDOS } from '../src/core/saturacao';

const ids = (texto: string) => buscarFluidos(texto).map((f) => f.id);
const primeiro = (texto: string) => ids(texto)[0];

describe('busca de fluido', () => {
  it('acha pelo número, com ou sem R, traço, espaço ou maiúscula', () => {
    for (const t of ['404', 'R404', 'r404a', 'R-404A', 'r 404 a', ' 404A ']) expect(primeiro(t)).toBe('R404A');
    expect(primeiro('410')).toBe('R410A');
    expect(primeiro('R410')).toBe('R410A');
    expect(primeiro('290')).toBe('R290');
    expect(primeiro('134')).toBe('R134a');
    expect(primeiro('600')).toBe('R600a');
  });

  it('código exato vem antes de quem só contém o número', () => {
    const r = ids('22');
    expect(r[0]).toBe('R22');
    expect(r).toContain('R422D');
  });

  it('código que começa com o texto vem antes de quem só contém', () => {
    const r = ids('4');
    expect(r.indexOf('R404A')).toBeLessThan(r.indexOf('R134a'));
  });

  it('acha os HFO pelo final e pelo número', () => {
    expect(ids('1234')).toEqual(['R1234yf', 'R1234ze']);
    expect(primeiro('yf')).toBe('R1234yf');
    expect(primeiro('1234ze')).toBe('R1234ze');
  });

  it('acha pelo nome comum, com ou sem acento', () => {
    expect(primeiro('propano')).toBe('R290');
    expect(primeiro('isobutano')).toBe('R600a');
    expect(primeiro('amonia')).toBe('R717');
    expect(primeiro('Amônia')).toBe('R717');
    expect(primeiro('co2')).toBe('R744');
    expect(primeiro('CO₂')).toBe('R744');
  });

  it('vazio não lista nada e só "R" lista todos', () => {
    expect(ids('')).toEqual([]);
    expect(ids('  -  ')).toEqual([]);
    expect(ids('r')).toHaveLength(FLUIDOS.length);
  });

  it('texto sem fluido não acha nada', () => {
    expect(ids('999')).toEqual([]);
    expect(ids('gasolina')).toEqual([]);
  });

  it('normaliza acento, traço e índice', () => {
    expect(normalizar('R-744 (CO₂)')).toBe('r744co2');
    expect(normalizar('Amônia')).toBe('amonia');
  });
});
