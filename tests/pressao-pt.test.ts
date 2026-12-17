import { describe, it, expect } from 'vitest';
import { fluido, pressaoSaturacao, temperaturaSaturacao, faixaTabela } from '../src/core/saturacao';
import {
  UNIDADES, absolutaParaLeitura, atmosferaLocal, leituraParaAbsoluta, pressaoAtmosferica, rotuloPressao,
  type TipoPressao, type UnidadePressao,
} from '../src/core/unidades';
import { pressaoNaRegua } from '../src/ui/new/Regua';
import { referenciaPressao } from '../src/ui/pressaoPT';

const IDS = ['R410A', 'R32', 'R22', 'R404A', 'R134a', 'R600a', 'R290', 'R407C', 'R717'];

describe('P×T: pressão manométrica e absoluta', () => {
  it('nomes das unidades por referência', () => {
    expect(rotuloPressao('psig', 'manometrica')).toBe('psig');
    expect(rotuloPressao('psig', 'absoluta')).toBe('psia');
    expect(rotuloPressao('bar', 'manometrica')).toBe('barg');
    expect(rotuloPressao('bar', 'absoluta')).toBe('bara');
    expect(rotuloPressao('kPa', 'manometrica')).toBe('kPa(g)');
    expect(rotuloPressao('kPa', 'absoluta')).toBe('kPa(a)');
  });

  it('ida e volta mantém a pressão absoluta (e a temperatura de saturação) em todas as unidades, tipos e altitudes', () => {
    for (const un of UNIDADES.map((u) => u.id) as UnidadePressao[]) {
      for (const alt of [0, 760, 1172, 3000]) {
        const patm = atmosferaLocal(alt).kPa;
        for (const pAbs of [60, 150, 420, 1800]) {
          const g = absolutaParaLeitura(pAbs, un, 'manometrica', patm);
          const a = absolutaParaLeitura(pAbs, un, 'absoluta', patm);
          expect(leituraParaAbsoluta(g, un, 'manometrica', patm)).toBeCloseTo(pAbs, 9);
          expect(leituraParaAbsoluta(a, un, 'absoluta', patm)).toBeCloseTo(pAbs, 9);
          // g → absoluta digitada → mesma pressão
          const aDeG = absolutaParaLeitura(leituraParaAbsoluta(g, un, 'manometrica', patm), un, 'absoluta', patm);
          expect(aDeG).toBeCloseTo(a, 9);
        }
      }
    }
  });

  it('absoluta − manométrica = pressão atmosférica local (na unidade)', () => {
    const patm = pressaoAtmosferica(850);
    const dif = absolutaParaLeitura(500, 'bar', 'absoluta', patm) - absolutaParaLeitura(500, 'bar', 'manometrica', patm);
    expect(dif * 100).toBeCloseTo(patm, 9);
  });

  it('temperatura de saturação não muda ao alternar o tipo (todos os fluidos, bolha e orvalho)', () => {
    for (const id of IDS) {
      const f = fluido(id);
      const { tmin, tmax } = faixaTabela(id);
      const fim = f.tcrit !== null ? Math.min(tmax, f.tcrit - 2) : tmax;
      for (const alt of [0, 850]) {
        for (const tipo of ['manometrica', 'absoluta'] as TipoPressao[]) {
          const ref = referenciaPressao({ tipo, patmMedidaKPa: null }, alt);
          for (const lado of ['bolha', 'orvalho'] as const) {
            for (const t of [tmin + 1, (tmin + fim) / 2, fim - 1]) {
              const leitura = pressaoNaRegua(id, t, lado, 'bar', alt, ref);
              if (leitura === null) continue;
              const pAbs = leituraParaAbsoluta(leitura, 'bar', tipo, ref.patmKPa);
              expect(pAbs).toBeCloseTo(pressaoSaturacao(id, t, lado)!, 6);
              expect(temperaturaSaturacao(id, pAbs, lado)!).toBeCloseTo(t, 1);
            }
          }
        }
      }
    }
  });

  it('zeotrópicos mantêm bolha < orvalho em pressão absoluta e manométrica', () => {
    for (const id of ['R407C', 'R404A']) {
      for (const tipo of ['manometrica', 'absoluta'] as TipoPressao[]) {
        const ref = referenciaPressao({ tipo, patmMedidaKPa: null }, 0);
        const bol = pressaoNaRegua(id, 0, 'bolha', 'kPa', 0, ref)!;
        const orv = pressaoNaRegua(id, 0, 'orvalho', 'kPa', 0, ref)!;
        expect(orv).toBeLessThanOrEqual(bol);
      }
    }
    const f = pressaoNaRegua('R407C', 0, 'bolha', 'kPa', 0)!;
    expect(f).toBeGreaterThan(pressaoNaRegua('R407C', 0, 'orvalho', 'kPa', 0)!);
  });

  it('padrão da régua continua manométrico pela altitude (sem correção dupla)', () => {
    const padrao = pressaoNaRegua('R410A', 5, 'bolha', 'psig', 760)!;
    const abs = pressaoSaturacao('R410A', 5, 'bolha')!;
    expect(padrao).toBeCloseTo((abs - pressaoAtmosferica(760)) / 6.894757, 9);
    const man = pressaoNaRegua('R410A', 5, 'bolha', 'psig', 760, referenciaPressao({ tipo: 'manometrica', patmMedidaKPa: null }, 760))!;
    expect(man).toBeCloseTo(padrao, 12);
    const absolutaPsi = pressaoNaRegua('R410A', 5, 'bolha', 'psig', 760, referenciaPressao({ tipo: 'absoluta', patmMedidaKPa: null }, 760))!;
    expect(absolutaPsi).toBeCloseTo(abs / 6.894757, 9); // absoluta não depende da altitude
  });

  it('pressão atmosférica medida substitui a estimada (não soma) e valores absurdos são ignorados', () => {
    expect(atmosferaLocal(760, 95.2)).toEqual({ kPa: 95.2, origem: 'medida' });
    expect(atmosferaLocal(760, null).origem).toBe('estimada');
    expect(atmosferaLocal(760, 5).origem).toBe('estimada');
    expect(atmosferaLocal(760, Number.NaN).kPa).toBeCloseTo(pressaoAtmosferica(760), 9);
    const ref = referenciaPressao({ tipo: 'manometrica', patmMedidaKPa: 95.2 }, 760);
    expect(ref.origem).toBe('medida');
    const abs = pressaoSaturacao('R32', 10, 'bolha')!;
    expect(pressaoNaRegua('R32', 10, 'bolha', 'kPa', 760, ref)!).toBeCloseTo(abs - 95.2, 9);
  });
});
