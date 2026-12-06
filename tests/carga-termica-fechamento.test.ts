import { describe, it, expect } from 'vitest';
import { calcularFechamento, type EntradaFechamento } from '../src/core/cargaTermica/fechamento';
import { lerDegelo, capacidadeMinimaEvaporador, type Degelo } from '../src/core/cargaTermica/degelo';
import { resolverPropriedades } from '../src/core/cargaTermica/catalogo';

const base = (extra: Partial<EntradaFechamento> = {}): EntradaFechamento => ({
  perfil: 'congelado', ti_C: -20, FS: 0.1, Q1_kJ_dia: 1_000_000, Q2_kJ_dia: 0,
  ventiladores: { modo: 'catalogo', P_total_W: 0, h_ligado: 24 },
  degelo: { abordagem: 'implicita', tOp_h: 18 },
  ...extra,
});
const explicito: Degelo = {
  abordagem: 'explicita', metodo: 'eletrico', potencia_kW: 6, tDegelo_h: 0.5, ciclosDia: 4, tGotejamento_h: 0.25, fRetido: 0.4,
};
const erros = (r: { avisos: { nivel: string; codigo: string }[] }) => r.avisos.filter((a) => a.nivel === 'erro').map((a) => a.codigo);

describe('fechamento implícito', () => {
  it('q_req = (1+FS)·Q_24h / (3.600·t_op)', () => {
    const r = calcularFechamento(base());
    expect(r.ok).toBe(true);
    expect(r.qReq_kW).toBeCloseTo((1.1 * 1e6) / (3600 * 18), 6);
    expect(r.parcelas.some((p) => p.id === 'degelo')).toBe(false);
  });

  it('ventilador estimado resolvido direto (caso de teste da ficha: 19,014 kW)', () => {
    const r = calcularFechamento(base({ ventiladores: { modo: 'estimado' } }));
    expect(r.qReq_kW).toBeCloseTo(19.014, 3);
    const vent = r.parcelas.find((p) => p.id === 'ventiladores')!;
    expect(vent.kJ_dia / (24 * 3600)).toBeCloseTo(1.39, 2);
    // Consistência: q_req·3.600·t_op = (1+FS)·Q_24h com os ventiladores incluídos
    expect(r.qReq_kW! * 3600 * 18).toBeCloseTo(1.1 * r.Q24h_kJ_dia, 3);
  });

  it('t_op fora de 8–24 h bloqueia; fora do perfil avisa', () => {
    expect(erros(calcularFechamento(base({ degelo: { abordagem: 'implicita', tOp_h: 6 } })))).toContain('top_invalido');
    const r = calcularFechamento(base({ degelo: { abordagem: 'implicita', tOp_h: 22 } }));
    expect(r.ok).toBe(true);
    expect(r.avisos.map((a) => a.codigo)).toContain('top_faixa');
  });
});

describe('fechamento explícito', () => {
  it('soma Q_5 e divide pelas horas líquidas', () => {
    const r = calcularFechamento(base({ degelo: explicito }));
    expect(r.ok).toBe(true);
    const q5 = 6 * 0.5 * 4 * 0.4 * 3600;
    const tLiq = 24 - 4 * 0.75;
    expect(r.parcelas.find((p) => p.id === 'degelo')!.kJ_dia).toBeCloseTo(q5, 6);
    expect(r.horasDivisor_h).toBeCloseTo(tLiq, 6);
    expect(r.qReq_kW).toBeCloseTo((1.1 * (1e6 + q5)) / (3600 * tLiq), 6);
  });

  it('off-cycle e ar não têm potência; elétrico precisa de potência', () => {
    expect(erros(calcularFechamento(base({ degelo: { ...explicito, metodo: 'off_cycle' } })))).toContain('degelo_p_sem_calor');
    expect(erros(calcularFechamento(base({ degelo: { ...explicito, potencia_kW: 0 } })))).toContain('degelo_p_zero');
    const r = calcularFechamento(base({ perfil: 'resfriado_natural', ti_C: 2, degelo: { ...explicito, metodo: 'off_cycle', potencia_kW: 0 } }));
    expect(r.ok).toBe(true);
    expect(r.parcelas.find((p) => p.id === 'degelo')!.kJ_dia).toBe(0);
  });

  it('degelo que ocupa mais de 12 h é bloqueado', () => {
    expect(erros(calcularFechamento(base({ degelo: { ...explicito, ciclosDia: 9, tDegelo_h: 1, tGotejamento_h: 0.5 } })))).toContain('degelo_tliq');
  });
});

describe('trava contra dupla contagem do degelo (T1–T3)', () => {
  it('campos da outra abordagem são erro, não são ignorados', () => {
    const a = lerDegelo({ abordagem: 'implicita', tOp_h: 18, potencia_kW: 6 });
    expect(a.degelo).toBeNull();
    expect(a.avisos.map((x) => x.codigo)).toContain('degelo_mistura');
    const b = lerDegelo({ ...explicito, tOp_h: 18 });
    expect(b.degelo).toBeNull();
    expect(b.avisos.map((x) => x.codigo)).toContain('degelo_mistura');
  });

  it('o fechamento recusa degelo misturado mesmo quando chega tipado à força', () => {
    const r = calcularFechamento(base({ degelo: { ...explicito, tOp_h: 18 } as unknown as Degelo }));
    expect(r.ok).toBe(false);
    expect(r.qReq_kW).toBeNull();
  });

  it('falta de campo e campo desconhecido', () => {
    expect(lerDegelo({ abordagem: 'implicita' }).avisos.map((x) => x.codigo)).toContain('degelo_falta');
    expect(lerDegelo({ abordagem: 'implicita', tOp_h: 18, foo: 1 }).avisos.map((x) => x.codigo)).toContain('degelo_campo');
    expect(lerDegelo(null).avisos.map((x) => x.codigo)).toContain('degelo_ausente');
  });

  it('redução do evaporador só na seleção (T4)', () => {
    expect(capacidadeMinimaEvaporador(19, 'eletrico')).toBeCloseTo(19 / 0.95, 6);
    expect(capacidadeMinimaEvaporador(19, 'off_cycle')).toBeCloseTo(19 / 0.9, 6);
  });
});

describe('fator de segurança e perfis', () => {
  it('adega: FS acima de 10% bloqueia', () => {
    const adega = base({ perfil: 'adega', ti_C: 14, degelo: { abordagem: 'implicita', tOp_h: 22 } });
    expect(erros(calcularFechamento({ ...adega, FS: 0.12 }))).toContain('fs_maximo');
    expect(calcularFechamento({ ...adega, FS: 0.1 }).ok).toBe(true);
  });

  it('FS fora do recomendado avisa; negativo ou acima de 50% bloqueia', () => {
    expect(calcularFechamento(base({ FS: 0.2 })).avisos.map((a) => a.codigo)).toContain('fs_faixa');
    expect(erros(calcularFechamento(base({ FS: -0.1 })))).toContain('fs_invalido');
    expect(erros(calcularFechamento(base({ FS: 0.6 })))).toContain('fs_maximo');
  });

  it('modelo de pessoas tem de bater com o perfil', () => {
    expect(erros(calcularFechamento(base({ internas: { pessoas: { modelo: 'adega', n: 1, h: 1, atividade: 'leve' } } })))).toContain('pessoas_modelo');
    const adega = base({ perfil: 'adega', ti_C: 14, FS: 0.05, degelo: { abordagem: 'implicita', tOp_h: 22 } });
    expect(erros(calcularFechamento({ ...adega, internas: { pessoas: { modelo: 'camara', n: 1, h: 1 } } }))).toContain('pessoas_modelo');
  });

  it('adega mostra a divisão sensível/latente', () => {
    const r = calcularFechamento(base({
      perfil: 'adega', ti_C: 14, FS: 0.05, Q1_kJ_dia: 50000, degelo: { abordagem: 'implicita', tOp_h: 22 },
      internas: { pessoas: { modelo: 'adega', n: 10, h: 2, atividade: 'leve' } },
    }));
    expect(r.ok).toBe(true);
    const L = 10 * 45 * 2 * 3.6;
    expect(r.divisaoSensivelLatente!.L_kW).toBeCloseTo((r.qReq_kW! * L) / r.Q24h_kJ_dia, 9);
    expect(r.divisaoSensivelLatente!.S_kW + r.divisaoSensivelLatente!.L_kW).toBeCloseTo(r.qReq_kW!, 9);
  });
});

describe('túnel em regime de lote', () => {
  const props = resolverPropriedades({ produtoId: 'carne_bovina_magra' }).props!;
  const tunel = (extra: Partial<EntradaFechamento> = {}) => base({
    perfil: 'tunel', ti_C: -35, FS: 0.2, Q1_kJ_dia: 86400, Q2_kJ_dia: 0,
    produtos: [{ nome: 'Bovina', props, m_kg: 1000, t1_C: 5, tFinal_C: -18, n_h: 6 }],
    regime: { tipo: 'lote', lotesDia: 3 },
    degelo: { ...explicito, ciclosDia: 3 },
    ...extra,
  });

  it('não divide por t_op: potência do lote mais as demais cargas médias', () => {
    const r = calcularFechamento(tunel());
    expect(r.ok).toBe(true);
    expect(r.abordagem).toBe('lote');
    const qProd = 292102.0 / (3600 * 6);
    expect(r.qReq_kW).toBeCloseTo(1.2 * (qProd + 1), 2);
  });

  it('degelo implícito não vale no lote; lotes e degelos têm de caber em 24 h', () => {
    expect(erros(calcularFechamento(tunel({ degelo: { abordagem: 'implicita', tOp_h: 18 } })))).toContain('lote_implicito');
    expect(erros(calcularFechamento(tunel({ regime: { tipo: 'lote', lotesDia: 4 } })))).toContain('lote_tempo');
  });
});
