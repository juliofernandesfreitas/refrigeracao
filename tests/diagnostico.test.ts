import { describe, it, expect } from 'vitest';
import { calcular, diagnosticar, saAlvo, testePressaoEstatica, type Leituras } from '../src/core/diagnostico';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
/** Leitura manométrica em bar(g) ao nível do mar para uma saturação. */
const barg = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 100;

const base = (over: Partial<Leituras>): Leituras => ({
  fluido: 'R410A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll',
  pBaixa: 0, pAlta: 0, tSuccao: 0, tLiquido: 0, ...over,
});

describe('SA alvo (capilar)', () => {
  it('bate com a tabela do material', () => {
    expect(saAlvo(19, 30)!).toBeCloseTo(9.1, 1);
    expect(saAlvo(21, 24)!).toBeCloseTo(15.1, 1);
    expect(saAlvo(16, 32)!).toBeCloseTo(3.6, 1);
    expect(saAlvo(15, 32)).toBeNull();
  });
});

describe('exemplo do material: R-134a, evaporação 0 °C e condensação 46,28 °C', () => {
  it('calcula SA de 10 K e SR de 5 K', () => {
    const c = calcular(base({ fluido: 'R134a', pBaixa: 1.91, pAlta: 10.99, tSuccao: 10, tLiquido: 41.28 }));
    expect(c.tEvap!).toBeCloseTo(0, 0);
    expect(c.tCondBolha!).toBeCloseTo(46.28, 0);
    expect(c.saTotal!).toBeCloseTo(10, 0);
    expect(c.sr!).toBeCloseTo(5, 0);
  });

  it('R-407C usa orvalho no SA e bolha no SR', () => {
    const c = calcular(base({ fluido: 'R407C', pBaixa: barg('R407C', 0, 'orvalho'), pAlta: barg('R407C', 45, 'bolha'), tSuccao: 8, tLiquido: 40 }));
    expect(c.saTotal!).toBeCloseTo(8, 1);
    expect(c.sr!).toBeCloseTo(5, 1);
  });
});

describe('matriz de falhas', () => {
  const ac = perfil('ac_capilar');
  it('falta de fluido em split com capilar', () => {
    // evaporação baixa (DTD alto), condensação baixa (CTOA baixo), SA alto, SR baixo
    const d = diagnosticar(ac, base({
      pBaixa: barg('R410A', -2, 'orvalho'), pAlta: barg('R410A', 38, 'bolha'), tSuccao: 22, tLiquido: 37,
      tArRetorno: 25, tArCondensador: 32, tArInsuflamento: 18, corrente: 6, correnteNominal: 10,
    }));
    expect(d.hipoteses[0].falha.id).toBe('falta');
  });

  it('pouco ar no evaporador em split com capilar', () => {
    const d = diagnosticar(ac, base({
      pBaixa: barg('R410A', -3, 'orvalho'), pAlta: barg('R410A', 42, 'bolha'), tSuccao: 0, tLiquido: 37,
      tArRetorno: 25, tArInsuflamento: 9, tArCondensador: 32, corrente: 8, correnteNominal: 10,
    }));
    expect(d.hipoteses[0].falha.id).toBe('ar_evap');
  });

  it('condensador sujo', () => {
    const d = diagnosticar(perfil('ac_vet'), base({
      pBaixa: barg('R410A', 9, 'orvalho'), pAlta: barg('R410A', 56, 'bolha'), tSuccao: 15, tSaidaEvap: 15, tLiquido: 52,
      tArRetorno: 25, tArInsuflamento: 16, tArCondensador: 35, corrente: 12, correnteNominal: 10,
    }));
    expect(d.hipoteses[0].falha.id).toBe('ar_cond');
    expect(d.alertas.some((a) => a.texto.includes('CTOA'))).toBe(true);
  });

  it('restrição com queda no filtro', () => {
    const d = diagnosticar(perfil('ac_vet'), base({
      pBaixa: barg('R410A', -2, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 20, tSaidaEvap: 18, tLiquido: 33,
      tArRetorno: 25, tArInsuflamento: 19, tArCondensador: 33, tFiltroEntrada: 33, tFiltroSaida: 24,
    }));
    expect(d.hipoteses[0].falha.id).toBe('restricao');
  });

  it('sistema dentro das faixas', () => {
    const d = diagnosticar(perfil('ac_vet'), base({
      pBaixa: barg('R410A', 6, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 18, tSaidaEvap: 12, tLiquido: 40,
      tArRetorno: 25, tArInsuflamento: 15, tArCondensador: 33, corrente: 9, correnteNominal: 10,
    }));
    expect(d.normal).toBe(true);
    expect(d.hipoteses).toHaveLength(0);
  });

  it('alerta de golpe de líquido', () => {
    const d = diagnosticar(perfil('ac_vet'), base({ pBaixa: barg('R410A', 6, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 7, tLiquido: 40 }));
    expect(d.alertas[0].nivel).toBe('critico');
  });
});

describe('teste de pressão estática', () => {
  it('detecta não condensáveis acima de 1,7 K', () => {
    const ok = testePressaoEstatica('R134a', barg('R134a', 25, 'bolha'), 'bar', 0, 25);
    expect(ok.suspeita).toBe(false);
    const ruim = testePressaoEstatica('R134a', barg('R134a', 28, 'bolha'), 'bar', 0, 25);
    expect(ruim.suspeita).toBe(true);
  });
});

describe('ficha F-001 (dispositivos de expansão)', () => {
  it('avisa quando o SA alvo do capilar fica abaixo de 2,8 K', () => {
    // TBU 15 °C e externo 32 °C: SA alvo = (45 − 32 − 8,89)/2 ≈ 2,1 K
    const d = diagnosticar(perfil('ac_capilar'), base({
      pBaixa: barg('R410A', 6, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 12, tLiquido: 40,
      tbuRetorno: 15, tArCondensador: 32,
    }));
    expect(d.calculos.saAlvo).toBeNull();
    expect(d.calculos.saAlvoForaJanela!).toBeCloseTo(2.06, 1);
    expect(d.alertas.some((a) => a.texto.includes('fora da janela de carga'))).toBe(true);
  });

  it('não avisa com SA alvo válido', () => {
    const d = diagnosticar(perfil('ac_capilar'), base({
      pBaixa: barg('R410A', 6, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 15, tLiquido: 40,
      tbuRetorno: 19, tArCondensador: 30,
    }));
    expect(d.calculos.saAlvoForaJanela).toBeNull();
    expect(d.alertas.some((a) => a.texto.includes('fora da janela de carga'))).toBe(false);
  });

  it('VET travada fechada: SA muito alto, SR normal, alta baixa e corrente baixa', () => {
    const d = diagnosticar(perfil('ref_media'), base({
      fluido: 'R404A', pBaixa: barg('R404A', -25, 'orvalho'), pAlta: barg('R404A', 38, 'bolha'),
      tSuccao: 0, tSaidaEvap: -5, tLiquido: 36, tArRetorno: -10, tArCondensador: 32, corrente: 4, correnteNominal: 10,
    }));
    expect(d.hipoteses[0].falha.id).toBe('vet_fechada');
  });
});

describe('câmaras frias', () => {
  it('resfriados e congelados usam as faixas de média e baixa temperatura', () => {
    const faixas = (p: ReturnType<typeof perfil>) => ({ saEvap: p.saEvap, saTotal: p.saTotal, sr: p.sr, dtd: p.dtd, ctoa: p.ctoa, dtAr: p.dtAr, expansao: p.expansao, comReservatorio: p.comReservatorio });
    expect(faixas(perfil('camara_resfriados'))).toEqual(faixas(perfil('ref_media')));
    expect(faixas(perfil('camara_congelados'))).toEqual(faixas(perfil('ref_baixa')));
  });

  it('avisa para não carregar pelo SR', () => {
    const d = diagnosticar(perfil('camara_congelados'), base({
      fluido: 'R404A', pBaixa: barg('R404A', -28, 'orvalho'), pAlta: barg('R404A', 38, 'bolha'),
      tSuccao: -15, tSaidaEvap: -26, tLiquido: 36, tArRetorno: -22, tArCondensador: 31,
    }));
    expect(d.alertas.some((a) => a.texto.includes('não carregue pelo SR'))).toBe(true);
  });
});
