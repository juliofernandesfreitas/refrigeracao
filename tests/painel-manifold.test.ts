import { describe, expect, it } from 'vitest';
import { contasDoPainel, fundoEscalaPsi, psiPara, somarExtremos, SEM_EXTREMOS } from '../src/bluetooth/painel';
import { CASAS_MOSTRADOR, fmtN } from '../src/ui/new/AoVivo';

describe('painel ao vivo do manifold', () => {
  it('bate com o painel do AI Tools (R1234ze, 49 e 377 psi)', () => {
    // Print do AI Tools: VSAT 20,8 °C, LSAT 94,2 °C, pinças 20,0 e 21,7 °C, SH −0,8 K, SC 72,5 K.
    const c = contasDoPainel({ pBaixa: 49, pAlta: 377, tBaixa: 20, tAlta: 21.7, fluido: 'R1234ZE' }, { fluido: 'R404A' }, 'psig', 0);
    expect(c.fluido).toBe('R1234ze');
    expect(c.tEvap!).toBeCloseTo(20.8, 0);
    expect(c.sa!).toBeCloseTo(-0.8, 0);
    // LSAT 94,2 °C passa do fim da nossa tabela (70 °C): fica vazio, sem inventar número.
    expect(c.tCond).toBeNull();
    expect(c.sr).toBeNull();
    expect(c.pBaixa).toBe(49);
  });

  it('sem pinça e sem fluido conhecido usa o do app e deixa SA/SR vazios', () => {
    const c = contasDoPainel({ pBaixa: 30, pAlta: null, tBaixa: null, tAlta: 30, fluido: null }, { fluido: 'R404A' }, 'bar', 0);
    expect(c.fluido).toBe('R404A');
    expect(c.tEvap).not.toBeNull();
    expect(c.sa).toBeNull();
    expect(c.tCond).toBeNull();
    expect(c.sr).toBeNull();
    expect(c.pBaixa!).toBeCloseTo(2.068, 2);
  });

  it('guarda mínimo e máximo', () => {
    let e = SEM_EXTREMOS;
    for (const p of [199, 196, 195, 201]) e = somarExtremos(e, { pBaixa: p / 4, pAlta: p, tBaixa: null, tAlta: null, fluido: null });
    e = somarExtremos(e, { pBaixa: null, pAlta: null, tBaixa: null, tAlta: null, fluido: null });
    expect(e.pAlta).toEqual([195, 201]);
    expect(e.pBaixa).toEqual([195 / 4, 201 / 4]);
  });

  it('escala do mostrador e conversão', () => {
    expect(fundoEscalaPsi('baixa', 49)).toBe(250);
    expect(fundoEscalaPsi('alta', 377)).toBe(600);
    expect(fundoEscalaPsi('alta', 650)).toBe(800);
    expect(psiPara(100, 'kPa')).toBeCloseTo(689.48, 1);
  });
});

describe('casas da pressão no celular', () => {
  it('psig aparece com uma casa: "38,0" e "250,0"', () => {
    expect(fmtN(38, CASAS_MOSTRADOR.psig)).toBe('38,0');
    expect(fmtN(250, CASAS_MOSTRADOR.psig)).toBe('250,0');
  });
});
