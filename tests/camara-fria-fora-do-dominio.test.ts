/**
 * PET-AD-004, frente 2: na Câmara fria 3D, fora da tabela de altitude (acima de 2.134 m) nada aparece como número
 * inválido, nem vira escolha de equipamento.
 */
import { describe, expect, it } from 'vitest';
import { calcular, estoqueMaximo } from '../src/camara-fria/carga';
import { textosDeCapacidade } from '../src/camara-fria/resultado';

const camara = (alt: number, ti = 2) => calcular({
  dim: { c: 4, l: 3, a: 2.5 }, ti, dt: 6, urDentro: 85, fora: { tbs: 32, tbu: 22, alt }, painelMm: 100, horas: 16,
  itens: [{ id: 'carne_suina', nome: 'carne', kg: estoqueMaximo('carne_suina', 30) * 0.1, te: 10, parte: 1 }],
});
const ok = (r: ReturnType<typeof camara>) => { if (!r.ok) throw new Error(r.erros.join()); return r; };

describe('câmara fria fora da tabela de altitude', () => {
  it('até 2.134 m sai como sempre', () => {
    const r = ok(camara(2134));
    expect(r.evaporadora).toBeGreaterThan(0);
    expect(r.rejeicao).toBeGreaterThan(0);
    expect(r.evaporadoraDesenho).toBe(r.evaporadora);
  });

  it('acima disso não há capacidade de evaporadora, e nada é NaN', () => {
    const r = ok(camara(2500));
    expect(r.evaporadora).toBeNull();
    for (const [k, v] of Object.entries(r)) if (typeof v === 'number') expect(Number.isFinite(v), k).toBe(true);
    // O desenho usa a capacidade sem a correção de altitude, só para ter o que mostrar.
    const nivel = ok(camara(0)); // fator de altitude 1
    expect(r.evaporadoraDesenho / r.qW).toBeCloseTo(nivel.evaporadora! / nivel.qW, 9);
    expect(r.avisos.join()).toContain('2.134 m');
  });

  it('o calor a rejeitar no condensador não depende da altitude e continua saindo', () => {
    const alta = ok(camara(2500)), nivel = ok(camara(0));
    expect(alta.rejeicao! / alta.qW).toBeCloseTo(nivel.rejeicao! / nivel.qW, 9);
  });

  it('a carga térmica continua a mesma conta: só a escolha dos trocadores para', () => {
    expect(ok(camara(2500)).qW).toBeGreaterThan(0);
    expect(ok(camara(2500)).motorMin).toBeGreaterThan(0);
  });

  it('fora da faixa da psicrometria (acima de 3.000 m) diz o motivo em vez de quebrar a tela', () => {
    const r = camara(3500);
    expect(r.ok).toBe(false);
    expect(r.erros.join()).toContain('3.000 m');
  });

  it('o texto manda consultar o fabricante, sem NaN', () => {
    const fora = textosDeCapacidade(ok(camara(2500)));
    expect(fora.evaporadora).toBe('consultar o fabricante');
    expect(fora.rejeicao).toMatch(/^\d+,\d kW$/);
    expect(textosDeCapacidade({ evaporadora: null, rejeicao: null }).rejeicao).toBe('consultar o fabricante');
    const dentro = textosDeCapacidade(ok(camara(800)));
    expect(dentro.evaporadora).toMatch(/^A partir de \d+,\d kW · [\d.]+ kcal\/h$/);
    expect(dentro.rejeicao).toMatch(/^\d+,\d kW$/);
  });
});
