import { describe, it, expect } from 'vitest';
import { equalizar, copEstimado, type EntradaEqualizacao } from '../src/core/equalizacao';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

const perfil = PERFIS_PADRAO.find((p) => p.id === 'ref_media')!; // VET, DTD 3,9–7,3, CTOA 8,3–11,1, SA evap 3–6, SR 0–3
const kpag = (t: number, lado: 'bolha' | 'orvalho') => pressaoSaturacao('R404A', t, lado)! - P_ATM_NIVEL_MAR;

/** Ponto de trabalho a partir de temperaturas: evaporação, condensação, SA, SR, ar da câmara e do condensador. */
function ponto(o: { te: number; tc: number; sa: number; sr: number; arRet: number; arCond: number }, extra: Partial<EntradaEqualizacao> = {}): EntradaEqualizacao {
  return {
    leituras: {
      fluido: 'R404A', unidade: 'kPa', altitude: 0, compressor: 'alternativo_scroll',
      pBaixa: kpag(o.te, 'orvalho'), pAlta: kpag(o.tc, 'bolha'),
      tSuccao: o.te + o.sa + 3, tSaidaEvap: o.te + o.sa, tLiquido: o.tc - o.sr,
      tArRetorno: o.arRet, tArCondensador: o.arCond,
    },
    ...extra,
  };
}
const ids = (e: EntradaEqualizacao) => equalizar(perfil, e).achados.map((a) => a.id);
const bom = { te: -8, tc: 45, sa: 4.5, sr: 1.5, arRet: -3, arCond: 35 }; // DTD 5, CTOA 10

describe('equalização: sistema equilibrado', () => {
  it('leituras dentro das faixas não geram achados', () => {
    const r = equalizar(perfil, ponto(bom));
    expect(r.achados).toEqual([]);
    expect(r.veredito).toBe('equilibrado');
  });
  it('sem ar de retorno nem do condensador o veredito é incompleto e lista o que falta', () => {
    const e = ponto(bom);
    delete e.leituras.tArRetorno; delete e.leituras.tArCondensador;
    const r = equalizar(perfil, e);
    expect(r.veredito).toBe('incompleto');
    expect(r.faltam.length).toBeGreaterThanOrEqual(2);
  });
});

describe('equalização: evaporador', () => {
  it('DTD alto com SA normal: evaporador pequeno', () => {
    expect(ids(ponto({ ...bom, te: -14 }))).toContain('evap_sub'); // DTD 11
  });
  it('DTD alto com SA alto é expansão subalimentada, não evaporador pequeno', () => {
    const r = ids(ponto({ ...bom, te: -14, sa: 12 }));
    expect(r).toContain('exp_subalimentada');
    expect(r).not.toContain('evap_sub');
  });
  it('DTD baixo: evaporador grande', () => {
    expect(ids(ponto({ ...bom, te: -1 }))).toContain('evap_super'); // DTD 2
  });
  it('relação de capacidade fora de 85–130% aparece mesmo com DTD normal', () => {
    const peq = ids(ponto(bom, { capCompressor: 10, capEvaporador: { kW: 4, dtNominal: 5.6 } }));
    expect(peq).toContain('evap_sub');
    const gra = ids(ponto(bom, { capCompressor: 5, capEvaporador: { kW: 10, dtNominal: 5.6 } }));
    expect(gra).toContain('evap_super');
  });
});

describe('equalização: condensador', () => {
  it('CTOA alto: rejeição insuficiente; acima de 19 K é crítico', () => {
    const r = equalizar(perfil, ponto({ ...bom, tc: 56 })); // CTOA 21
    const a = r.achados.find((x) => x.id === 'cond_insuf')!;
    expect(a.nivel).toBe('critico');
    expect(a.acoes.length).toBeGreaterThan(0);
  });
  it('CTOA baixo: rejeição excessiva com sugestão de controle de pressão', () => {
    const a = equalizar(perfil, ponto({ ...bom, tc: 38 })).achados.find((x) => x.id === 'cond_excesso')!;
    expect(a).toBeTruthy();
    expect(a.acoes.join(' ')).toMatch(/controle de pressão/);
  });
  it('calor a rejeitar soma a potência informada; sem ela estima pelo COP', () => {
    const com = equalizar(perfil, ponto(bom, { capCompressor: 10, potenciaCompressor: 4 })).capacidades;
    expect(com.rejeicaoNecessaria).toBeCloseTo(14, 6);
    const sem = equalizar(perfil, ponto(bom, { capCompressor: 10 })).capacidades;
    expect(sem.rejeicaoNecessaria!).toBeGreaterThan(10);
    expect(copEstimado(-8, 45)).toBeGreaterThanOrEqual(1.2);
  });
  it('capacidade do condensador no CTOA de projeto contra o necessário', () => {
    const peq = ids(ponto(bom, { capCompressor: 10, potenciaCompressor: 4, capCondensador: { kW: 8, dtNominal: 10 } }));
    expect(peq).toContain('cond_insuf');
  });
});

describe('equalização: expansão', () => {
  it('SA alto com SR normal: subalimentada, com ajuste de ¼ de volta anti-horário em VET', () => {
    const a = equalizar(perfil, ponto({ ...bom, sa: 12 })).achados.find((x) => x.id === 'exp_subalimentada')!;
    expect(a.acoes.join(' ')).toMatch(/anti-horário/);
  });
  it('SA alto com SR baixo aponta falta de líquido, não a expansão', () => {
    const r = ids(ponto({ ...bom, sa: 12, sr: -0.5 }));
    expect(r).toContain('flash_gas');
    expect(r).not.toContain('exp_subalimentada');
  });
  it('SA baixo: superalimentada; abaixo de 3 K no compressor é crítico', () => {
    const a = equalizar(perfil, ponto({ ...bom, sa: -0.5 })).achados.find((x) => x.id === 'exp_inundada')!;
    expect(a.nivel).toBe('critico');
  });
  it('capilar sugere trocar o capilar, não girar parafuso', () => {
    const cap = PERFIS_PADRAO.find((p) => p.id === 'ac_capilar')!;
    const e = ponto({ ...bom, sa: 25, sr: 5 });
    const a = equalizar(cap, e).achados.find((x) => x.id === 'exp_subalimentada')!;
    expect(a.acoes.join(' ')).toMatch(/capilar/i);
    expect(a.acoes.join(' ')).not.toMatch(/anti-horário/);
  });
  it('capacidade da válvula menor que a do compressor, ou muito maior', () => {
    expect(ids(ponto(bom, { capCompressor: 10, capExpansao: 8 }))).toContain('exp_pequena');
    expect(ids(ponto(bom, { capCompressor: 10, capExpansao: 30 }))).toContain('exp_grande');
    expect(ids(ponto(bom, { capCompressor: 10, capExpansao: 13 }))).not.toContain('exp_grande');
  });
  it('diferencial de pressão baixo na válvula', () => {
    expect(ids(ponto({ ...bom, tc: 0 }))).toContain('dp_baixo');
  });
});

describe('equalização: compressor', () => {
  it('razão de compressão alta e envelope', () => {
    const r = equalizar(perfil, ponto({ ...bom, te: -35, tc: 55 }, { envelope: { tEvapMin: -30, tCondMax: 50 } }));
    expect(r.razaoCompressao!).toBeGreaterThan(8);
    expect(r.achados.map((a) => a.id)).toEqual(expect.arrayContaining(['razao_compressao', 'envelope']));
    expect(r.achados[0].nivel).toBe('critico');
  });
});
