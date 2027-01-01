import { describe, expect, it } from 'vitest';
import { calcular, estoqueMaximo } from '../src/camara-fria/carga';
import { MOTORES_BAIXA, MOTORES_MEDIA, SERIE_HP, capacidadeMotor, comprimentoEvap, escolherEvaporadora, escolherMotor, escolherValvula, temDistribuidor } from '../src/camara-fria/equipamentos';

const KCAL = 4186.8 / 3600;
const fora = { tbs: 32, tbu: 25, alt: 760 };
const camara = (c: number, l: number, a: number, ti: number, produto: string, te: number) => calcular({
  dim: { c, l, a }, ti, dt: 6, urDentro: 85, fora, painelMm: ti > 0 ? 100 : 150, horas: ti > 0 ? 16 : 18,
  itens: [{ id: produto, nome: produto, kg: estoqueMaximo(produto, c * l * a) * 0.1, te, parte: 1 }],
});
const ok = (r: ReturnType<typeof calcular>) => { if (!r.ok) throw new Error(r.erros.join()); return r; };

describe('motor da câmara fria', () => {
  it('as tabelas estão inteiras: uma linha por condensação, um valor por evaporação, subindo com a evaporação', () => {
    for (const [hp, , te, tc, cap] of [...MOTORES_MEDIA, ...MOTORES_BAIXA]) {
      expect(cap, `${hp} HP`).toHaveLength(tc.length);
      for (const l of cap) {
        expect(l, `${hp} HP`).toHaveLength(te.length);
        for (let i = 1; i < l.length; i++) if (l[i] && l[i - 1]) expect(l[i], `${hp} HP`).toBeGreaterThan(l[i - 1]);
      }
    }
    for (const t of [MOTORES_MEDIA, MOTORES_BAIXA]) expect(t.map((x) => x[0])).toEqual([...t.map((x) => x[0])].sort((a, b) => a - b));
  });
  it('no ponto da tabela dá o valor da tabela; no meio, interpola', () => {
    const m = MOTORES_MEDIA.find((x) => x[0] === 1.5)!;
    expect(capacidadeMotor(m, -10, 35)).toBeCloseTo(2698 * KCAL, 6);
    expect(capacidadeMotor(m, -10, 40)).toBeCloseTo(((2698 + 2132) / 2) * KCAL, 6);
  });
  it('pega o menor HP que atende', () => {
    for (const w of [500, 1500, 2500, 6000, 15000]) {
      const e = escolherMotor(w, -4, 43, false);
      expect(e.cap).toBeGreaterThanOrEqual(w); expect(e.qtd).toBe(1);
      for (const m of MOTORES_MEDIA) if (m[0] < e.hp) expect(capacidadeMotor(m, -4, 43)).toBeLessThan(w);
    }
    expect(escolherMotor(2500, -4, 43, false).hp).toBe(1.5);
  });
  it('acima do maior motor divide em unidades iguais e avisa quando nem quatro atendem', () => {
    const maior = escolherMotor(1e9, -4, 43, false);
    expect(maior).toMatchObject({ qtd: 4, falta: true });
    const dois = escolherMotor(maior.cap * 1.5, -4, 43, false);
    expect(dois.qtd).toBe(2); expect(dois.falta).toBe(false); expect(dois.cap * 2).toBeGreaterThanOrEqual(maior.cap * 1.5);
  });
  it('a lista do modo Livre não repete e vai subindo', () => {
    for (let i = 1; i < SERIE_HP.length; i++) expect(SERIE_HP[i]).toBeGreaterThan(SERIE_HP[i - 1]);
  });
});

describe('evaporadora da câmara fria', () => {
  it('atende a carga e cabe na parede', () => {
    for (const [w, parede] of [[1500, 3], [6000, 4], [18000, 7], [30000, 9]]) {
      const e = escolherEvaporadora(w, -4, 6, parede);
      expect(e.falta).toBe(false); expect(e.qtd * e.cap).toBeGreaterThanOrEqual(w);
      expect(e.qtd * comprimentoEvap(e.tipo) + (e.qtd - 1) * 0.35).toBeLessThanOrEqual(parede + 1e-6);
    }
  });
  it('só usa ventilador grande quando o pequeno não cabe, e avisa quando nada cabe', () => {
    expect(escolherEvaporadora(2000, -4, 6, 3).tipo[0]).toBe('v');
    const pequeno = escolherEvaporadora(1e9, -4, 6, 3);
    expect(pequeno.falta).toBe(true);
    expect(escolherEvaporadora(pequeno.cap * pequeno.qtd * 0.99, -4, 6, 3).tipo[0]).toBe('g');
  });
});

describe('válvula de expansão da câmara fria', () => {
  it('na condição nominal do catálogo dá a capacidade nominal', () => {
    expect(escolherValvula(3690, 4.4, 38)).toMatchObject({ orificio: '02', grande: false });
    expect(escolherValvula(3690, 4.4, 38).cap).toBeCloseTo(3700, 6);
    expect(escolherValvula(18000, 4.4, 38)).toMatchObject({ orificio: '02', grande: true });
  });
  it('pega o menor orifício que atende, e evaporação mais fria pede orifício maior', () => {
    for (const w of [500, 1300, 3200, 6000, 9000, 20000]) for (const te of [-4, -25]) {
      const v = escolherValvula(w, te, 43); expect(v.falta).toBe(false); expect(v.cap).toBeGreaterThanOrEqual(w * 0.97);
    }
    expect(escolherValvula(3200, -4, 43).orificio).toBe('02');
    expect(escolherValvula(3200, -25, 43).orificio).toBe('03');
    expect(escolherValvula(1e6, -4, 43).falta).toBe(true);
  });
  it('distribuidor: a escolha da pessoa vale; no automático só a de 1 ventilador parte sem', () => {
    expect([temDistribuidor('v1', 'auto'), temDistribuidor('v2', 'auto'), temDistribuidor('g1', 'auto')]).toEqual([false, true, true]);
    expect([temDistribuidor('v1', 'com'), temDistribuidor('v6', 'sem')]).toEqual([true, false]);
  });
});

describe('carga da câmara fria', () => {
  it('resfriada usa motor de média; congelada, de baixa', () => {
    const r = ok(camara(4, 3, 2.5, 2, 'agua', 25)), c = ok(camara(4, 3, 2.5, -18, 'sorvete', -10));
    expect(r.perfil).toBe('resfriado_natural'); expect(r.evap).toBeCloseTo(-4, 6);
    expect(c.perfil).toBe('congelado'); expect(c.evap).toBeCloseTo(-24, 6);
    for (const x of [r, c]) { expect(x.qW).toBeGreaterThan(0); expect(x.motor.cap * x.motor.qtd).toBeGreaterThanOrEqual(x.motorMin); expect(x.evaporadora).toBeGreaterThan(x.qW); }
  });
  it('câmara maior pede mais carga', () => {
    expect(ok(camara(8, 5, 3, 2, 'agua', 25)).qW).toBeGreaterThan(ok(camara(4, 3, 2.5, 2, 'agua', 25)).qW);
  });
});
