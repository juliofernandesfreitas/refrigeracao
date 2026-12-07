import { describe, expect, it } from 'vitest';
import { alertasDaComparacao, alertasDeTendencia, compararVisitas, converterPressao, type RetratoVisita } from '../src/core/historico';

function visita(data: string, extra: Partial<RetratoVisita> = {}): RetratoVisita {
  return {
    data, unidade: 'psig', fluido: 'R410A', pBaixa: 118, pAlta: 330, tSuccao: 12, tLiquido: 38, corrente: 8,
    sa: 6, sr: 6, falha: null, normal: true, ...extra,
  };
}

describe('comparar visitas', () => {
  it('calcula os deltas (depois − antes) e a variação percentual das pressões', () => {
    const ds = compararVisitas(visita('2026-01-01'), visita('2026-02-01', { pBaixa: 100, sa: 10, corrente: 9 }));
    const por = (c: string) => ds.find((d) => d.campo === c)!;
    expect(por('pBaixa').delta).toBe(-18);
    expect(por('pBaixa').percentual).toBeLessThan(-0.1);
    expect(por('sa').delta).toBe(4);
    expect(por('corrente').percentual).toBe(0.125);
    expect(por('pAlta').delta).toBe(0);
  });

  it('leitura faltando dá delta nulo, sem quebrar', () => {
    const ds = compararVisitas(visita('a', { corrente: null }), visita('b'));
    expect(ds.find((d) => d.campo === 'corrente')!.delta).toBeNull();
  });

  it('converte as pressões quando as visitas foram gravadas em unidades diferentes', () => {
    expect(converterPressao(100, 'psig', 'kPa')).toBeCloseTo(689.4757, 3);
    const antes = visita('a', { unidade: 'bar', pBaixa: 8.1, pAlta: 22.7 });
    const depois = visita('b', { unidade: 'psig', pBaixa: 117.5, pAlta: 329 });
    const ds = compararVisitas(antes, depois);
    expect(ds.find((d) => d.campo === 'pBaixa')!.unidade).toBe('psig');
    expect(Math.abs(ds.find((d) => d.campo === 'pBaixa')!.delta!)).toBeLessThan(1);
  });
});

describe('alertas entre duas visitas', () => {
  it('visitas parecidas não geram alerta', () => {
    expect(alertasDaComparacao(visita('a'), visita('b', { pBaixa: 119, sa: 6.5 }))).toEqual([]);
  });

  it('baixa caindo + SA subindo + SR caindo = padrão de perda de fluido', () => {
    const a = alertasDaComparacao(visita('a'), visita('b', { pBaixa: 95, sa: 11, sr: 2 }));
    expect(a.map((x) => x.id)).toContain('falta-fluido');
    expect(a.map((x) => x.id)).not.toContain('sa-sobe');
  });

  it('alta e SR subindo juntos apontam condensação ruim ou excesso de carga', () => {
    const a = alertasDaComparacao(visita('a'), visita('b', { pAlta: 380, sr: 11 }));
    expect(a.map((x) => x.id)).toContain('alta-sr-sobem');
  });

  it('corrente 10% maior avisa', () => {
    expect(alertasDaComparacao(visita('a'), visita('b', { corrente: 9 })).map((x) => x.id)).toContain('corrente-sobe');
  });

  it('saiu das faixas, voltou às faixas e mesma falha repetida', () => {
    expect(alertasDaComparacao(visita('a'), visita('b', { normal: false, falha: 'Falta de fluido' })).map((x) => x.id)).toContain('degradou');
    expect(alertasDaComparacao(visita('a', { normal: false, falha: 'X' }), visita('b')).map((x) => x.id)).toContain('melhorou');
    expect(alertasDaComparacao(visita('a', { normal: false, falha: 'X' }), visita('b', { normal: false, falha: 'X' })).map((x) => x.id)).toContain('falha-repete');
  });

  it('fluido diferente entre visitas vira aviso informativo', () => {
    const a = alertasDaComparacao(visita('a'), visita('b', { fluido: 'R32' }));
    expect(a[0]).toMatchObject({ id: 'fluido', nivel: 'info' });
  });
});

describe('tendência ao longo das visitas', () => {
  it('precisa de pelo menos três visitas', () => {
    expect(alertasDeTendencia([visita('2026-01-01'), visita('2026-02-01', { sa: 12 })])).toEqual([]);
  });

  it('SA que só sobe e passa de 3 K no total alerta; o SR que só cai também', () => {
    const l = [
      visita('2026-01-01', { sa: 6, sr: 8 }),
      visita('2026-02-01', { sa: 8, sr: 6 }),
      visita('2026-03-01', { sa: 10, sr: 4 }),
    ];
    const ids = alertasDeTendencia(l).map((x) => x.id);
    expect(ids).toContain('tend-sa-sobe');
    expect(ids).toContain('tend-sr-desce');
  });

  it('oscilação não é tendência, e a ordem de entrada não importa', () => {
    const l = [visita('2026-03-01', { sa: 10 }), visita('2026-01-01', { sa: 6 }), visita('2026-02-01', { sa: 12 })];
    expect(alertasDeTendencia(l).map((x) => x.id)).not.toContain('tend-sa-sobe');
    const l2 = [visita('2026-03-01', { sa: 10 }), visita('2026-01-01', { sa: 6 }), visita('2026-02-01', { sa: 8 })];
    expect(alertasDeTendencia(l2).map((x) => x.id)).toContain('tend-sa-sobe');
  });

  it('pressão de baixa caindo e corrente subindo sustentadas', () => {
    const l = [
      visita('2026-01-01', { pBaixa: 120, corrente: 8 }),
      visita('2026-02-01', { pBaixa: 110, corrente: 8.5 }),
      visita('2026-03-01', { pBaixa: 98, corrente: 9.2 }),
    ];
    const ids = alertasDeTendencia(l).map((x) => x.id);
    expect(ids).toContain('tend-pb-desce');
    expect(ids).toContain('tend-corrente-sobe');
  });
});
