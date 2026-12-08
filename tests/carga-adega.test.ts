import { describe, expect, it } from 'vitest';
import psi from './fixtures/carga-termica/psicrometria-estados.json';
import gosney from './fixtures/carga-termica/gosney-olama-porta.json';
import { estadoAr } from '../src/core/cargaTermica/psicrometria';
import { uDaConstrucao, calcularSuperficie } from '../src/core/cargaTermica/transmissao';
import { trocasPorVolume, qPortaAberta, fatorDensidade, infiltracaoTrocas } from '../src/core/cargaTermica/infiltracao';
import { calcularReposicao, capacidadeGarrafa, inercia, pontoCongelamentoVinho } from '../src/core/adega/garrafas';
import { aguaRemovida } from '../src/core/adega/microclima';
import { verificarCondensacao } from '../src/core/adega/vidros';
import { fatorAltitude, fatorTHR, fracaoAmbiente, selecionar, conferirMargemCompressor } from '../src/core/selecao';
import { calcularAdega, type ProjetoAdega } from '../src/core/adega/cargaAdega';
import { calcularFechamento } from '../src/core/cargaTermica/fechamento';

describe('psicrometria (Bloco 4, seção 4)', () => {
  const tol = psi.tolerancia;
  it.each(psi.internos)('estado interno $id', (c) => {
    const e = estadoAr({ tbsC: c.entrada.tbs, umidade: { tipo: 'UR', urPct: c.entrada.ur }, altitudeM: c.entrada.altitude });
    const esp = c.esperado as Record<string, number>;
    if (esp.w !== undefined) expect(Math.abs(e.wKgKg * 1000 - esp.w)).toBeLessThanOrEqual(tol.w);
    expect(Math.abs(e.hKJkg - esp.h)).toBeLessThanOrEqual(tol.h);
    expect(Math.abs(e.rhoKgM3 - esp.rho)).toBeLessThanOrEqual(tol.rho);
    expect(Math.abs(e.torvC - c.recalculado.torv)).toBeLessThanOrEqual(tol.torv);
  });
  it.each(psi.cidades)('cidade $id (TBS + TBU + altitude)', (c) => {
    const e = estadoAr({ tbsC: c.entrada.tbs, umidade: { tipo: 'TBU', tbuC: c.entrada.tbu }, altitudeM: c.entrada.altitude });
    expect(Math.abs(e.hKJkg - c.recalculado.h)).toBeLessThanOrEqual(tol.h);
    expect(Math.abs(e.urPct - c.recalculado.ur)).toBeLessThanOrEqual(tol.ur);
    expect(Math.abs(e.torvC - c.recalculado.torv)).toBeLessThanOrEqual(tol.torv);
    expect(Math.abs(e.rhoKgM3 - c.recalculado.rho)).toBeLessThanOrEqual(tol.rho);
  });
  it('UR → TBU → UR volta ao mesmo valor', () => {
    const a = estadoAr({ tbsC: 30, umidade: { tipo: 'UR', urPct: 55 }, altitudeM: 800 });
    const b = estadoAr({ tbsC: 30, umidade: { tipo: 'TBU', tbuC: a.tbuC }, altitudeM: 800 });
    expect(b.urPct).toBeCloseTo(55, 1);
  });
  it('entrada fora da faixa lança erro', () => {
    expect(() => estadoAr({ tbsC: 25, umidade: { tipo: 'UR', urPct: 120 } })).toThrow();
    expect(() => estadoAr({ tbsC: 25, umidade: { tipo: 'TBU', tbuC: 26 } })).toThrow();
  });
});

describe('transmissão (Bloco 4, seção 5)', () => {
  it('painel PIR 100 mm de parede externa: U 0,2028 e 0,2332 com pontes térmicas', () => {
    const sem = uDaConstrucao({ tipo: 'camadas', camadas: [{ materialId: 'PIR', espessuraM: 0.1 }], resistencia: 'parede-externa', pontesTermicas: false });
    const com = uDaConstrucao({ tipo: 'camadas', camadas: [{ materialId: 'PIR', espessuraM: 0.1 }], resistencia: 'parede-externa', pontesTermicas: true });
    expect(sem.u).toBeCloseTo(0.2028, 4);
    expect(com.u).toBeCloseTo(0.2332, 4);
  });
  it('lado mais frio que a adega vira 0 com aviso', () => {
    const r = calcularSuperficie({ id: 'p', nome: 'Piso', areaM2: 10, construcao: { tipo: 'u-manual', uWm2K: 0.5 }, teC: 12, deltaSolarK: 0 }, 16);
    expect(r.qBrutoW).toBeCloseTo(-20, 6);
    expect(r.qW).toBe(0);
    expect(r.avisos.map((a) => a.codigo)).toContain('sup_negativa');
  });
});

describe('infiltração (Bloco 4, seção 6)', () => {
  it('Gosney & Olama: caso da porta 1,2 × 2,2 m', () => {
    const e = gosney.entrada;
    const fm = fatorDensidade(e.camara.rho, e.ladoQuente.rho);
    expect(Math.abs(fm - gosney.esperado.fm.recalculado)).toBeLessThan(gosney.esperado.fm.toleranciaAbs);
    const qa = qPortaAberta({ larguraM: e.porta.largura, alturaM: e.porta.altura, hI: e.ladoQuente.h, hR: e.camara.h, rhoI: e.ladoQuente.rho, rhoR: e.camara.rho });
    expect(Math.abs(qa - gosney.esperado.qAberta.informado) / gosney.esperado.qAberta.informado).toBeLessThan(gosney.esperado.qAberta.toleranciaRel);
    const dt = (e.passagensDia * e.tempoPassagem + 60 * e.minutosAberta) / (3600 * e.horasPorDia);
    for (const m of gosney.esperado.qMedia) {
      const q = qa * dt * e.df * m.fatorResidual;
      expect(Math.abs(q - m.informado) / m.informado).toBeLessThan(m.toleranciaRel);
    }
  });
  it('trocas de ar: pontos da tabela, log-log entre eles e sem extrapolar abaixo de 5,7 m³', () => {
    expect(trocasPorVolume(14.2, false)!.n).toBeCloseTo(26, 6);
    const n = trocasPorVolume(10, false)!.n;
    expect(n).toBeLessThan(34.5);
    expect(n).toBeGreaterThan(26);
    expect(trocasPorVolume(4, false)).toBeNull();
  });
  it('abaixo de 5,7 m³ pede N ou o método das portas', () => {
    const d = estadoAr({ tbsC: 13, umidade: { tipo: 'UR', urPct: 65 } });
    const f = estadoAr({ tbsC: 30, umidade: { tipo: 'UR', urPct: 60 } });
    const r = infiltracaoTrocas({ volumeM3: 4, uso: 'normal', fora: f, dentro: d });
    expect(r.parcela.avisos[0].codigo).toBe('VOLUME_ABAIXO_TABELA');
    expect(infiltracaoTrocas({ volumeM3: 4, uso: 'normal', nManual: 40, fora: f, dentro: d }).parcela.kJ_dia).toBeGreaterThan(0);
  });
});

describe('garrafas e inércia (F-007, 1.3 e 1.4)', () => {
  it('garrafa padrão 3,27 kJ/K e congelamento a 12% vol.', () => {
    expect(capacidadeGarrafa(0.75, 0.5)).toBeCloseTo(3.27, 2);
    expect(pontoCongelamentoVinho(12).tf_C).toBeCloseTo(-5.0, 6);
  });
  it('reposição: 120 garrafas, 25 → 13 °C, 24 h = 4.709 kJ/dia (54,5 W)', () => {
    const r = calcularReposicao({ n: 120, formato: '750_padrao', tEnt_C: 25, ti_C: 13, pullDown_h: 24 });
    expect(r.kJ_dia).toBeCloseTo(4708.8, 1);
    expect(r.kJ_dia / 86.4).toBeCloseTo(54.5, 1);
  });
  it('inércia: 600 garrafas, τ 26,8 h, +2,2 K em 6 h e +4,0 K em 12 h', () => {
    const i = inercia({ cTotal_kJ_K: 600 * 3.27, ua_W_K: 20.3, t0_C: 13, tAmb_C: 24 });
    expect(i.tau_h).toBeCloseTo(26.8, 1);
    expect(i.tempAposHoras(6) - 13).toBeCloseTo(2.2, 1);
    expect(i.tempAposHoras(12) - 13).toBeCloseTo(4.0, 1);
  });
  it('SHR: 336,6 W a 0,75 tira 0,165 kg/h; a 0,92 tira 0,043 kg/h', () => {
    expect(aguaRemovida(336.6, 0.75).kg_h).toBeCloseTo(0.165, 3);
    expect(aguaRemovida(336.6, 0.92).kg_h).toBeCloseTo(0.043, 3);
  });
});

describe('vidros (F-007, 1.5)', () => {
  it('Low-E argônio a 32 °C/75%: T_s 29,0 °C, orvalho 27,0 °C, seco', () => {
    const r = verificarCondensacao({ vidro: 'lowe_argonio', tInt_C: 13, tExt_C: 32, urExtPct: 75, altitudeM: 0 });
    expect(r.tSup_C).toBeCloseTo(29.0, 1);
    expect(r.tOrv_C).toBeCloseTo(27.0, 0);
    expect(r.resultado).toBe('seco');
  });
  it('duplo ar a 30 °C/75%: T_s 23,8 °C, condensa', () => {
    const r = verificarCondensacao({ vidro: 'duplo_ar', tInt_C: 13, tExt_C: 30, urExtPct: 75, altitudeM: 0 });
    expect(r.tSup_C).toBeCloseTo(23.8, 1);
    expect(r.resultado).toBe('condensa');
    // Low-E com ar fica 1,2 K acima do orvalho: abaixo da margem de 2 K.
    expect(r.vidroMinimo).toBe('lowe_argonio');
  });
  it('monolítico a 24 °C/50% fica seco (não "sua sempre")', () => {
    expect(verificarCondensacao({ vidro: 'monolitico', tInt_C: 13, tExt_C: 24, urExtPct: 50, altitudeM: 0 }).resultado).not.toBe('condensa');
  });
});

describe('seleção (F-007, seção 2)', () => {
  it('fatores: THR −17,8 °C 1,32; altitude 762 m 1,06; ar a 35 °C 89,1%', () => {
    expect(fatorTHR(-17.8)).toBeCloseTo(1.32, 6);
    expect(fatorAltitude(762)).toBeCloseTo(1.06, 2);
    expect(fracaoAmbiente(35)).toBeCloseTo(0.891, 3);
    expect(fracaoAmbiente(44)).toBeNaN();
  });
  it('THR com potência elétrica: vale o maior', () => {
    const s = selecionar({ qReq_kW: 10, perfil: 'congelado', ti_C: -10, dtProjetoK: 7.8, dtCatalogoK: 8, altitudeM: 0, tAmbCondC: 32, ctoaK: 11, fluido: 'R-404A', wElet_kW: 5 }, []);
    expect(s.condensador.fator).toBeCloseTo(1.32, 6);
    expect(s.condensador.thr_kW).toBeCloseTo(15, 6);
  });
  it('margem do compressor na adega: até 1,15', () => {
    expect(conferirMargemCompressor(1.1, 1, 'adega')).toEqual([]);
    expect(conferirMargemCompressor(1.25, 1, 'adega')[0].codigo).toBe('comp_super');
    expect(conferirMargemCompressor(0.9, 1, 'adega')[0].nivel).toBe('erro');
  });
});

describe('fechamento aceita parcelas já calculadas', () => {
  it('Q_1 e Q_2 como parcela e extras entram na soma', () => {
    const r = calcularFechamento({
      perfil: 'adega', ti_C: 13, FS: 0.1, ventiladores: { modo: 'catalogo', P_total_W: 0, h_ligado: 24 },
      degelo: { abordagem: 'implicita', tOp_h: 20 },
      Q1_kJ_dia: { id: 'transmissao', nome: 'T', kJ_dia: 10000, memoria: [], avisos: [] },
      Q2_kJ_dia: { id: 'infiltracao', nome: 'I', kJ_dia: 5000, latente_kJ_dia: 2000, memoria: [], avisos: [] },
      extras: [{ id: 'garrafas', nome: 'G', kJ_dia: 3000, memoria: [], avisos: [] }],
    });
    expect(r.ok).toBe(true);
    expect(r.Q24h_kJ_dia).toBeCloseTo(18000, 6);
    expect(r.qReq_kW).toBeCloseTo((1.1 * 18000) / (3600 * 20), 9);
    expect(r.divisaoSensivelLatente!.L_kW).toBeCloseTo((r.qReq_kW! * 2000) / 18000, 9);
  });
});

export function projetoExemplo(): ProjetoAdega {
  const parede = (id: string, nome: string, area: number, extra: Partial<ProjetoAdega['superficies'][number]> = {}) => ({
    id, nome, elemento: 'parede' as const, areaM2: area, lado: 'sala' as const, orientacao: 'N' as const, cor: 'clara' as const, tOutroC: 25,
    construcao: 'painel' as const, isolante: 'PUR' as const, espessuraMm: 75, uManual: 0.3, vidroM2: 0, vidro: 'lowe_argonio' as const, ...extra,
  });
  return {
    uso: 'guarda', ti_C: 13, ur_pct: 65, altitudeM: 800,
    dim: { c: 3, l: 2, a: 2.6 },
    sala: { tC: 24, urPct: 60 }, rua: { tC: 32, urPct: 50 },
    superficies: [
      parede('frente', 'Parede da frente', 7.8, { vidroM2: 3 }),
      parede('fundo', 'Parede do fundo', 7.8, { lado: 'rua-sol', orientacao: 'O', construcao: 'alvenaria', isolante: 'EPS', espessuraMm: 100 }),
      parede('esq', 'Parede esquerda', 5.2),
      parede('dir', 'Parede direita', 5.2),
      { ...parede('teto', 'Teto', 6), elemento: 'teto' },
      { ...parede('piso', 'Piso', 6), elemento: 'piso', lado: 'solo', construcao: 'laje', isolante: 'XPS', espessuraMm: 50 },
    ],
    infiltracao: { metodo: 'trocas', uso: 'normal' },
    garrafas: { reposicaoDia: 12, formato: '750_padrao', tEnt_C: 24, pullDown_h: 24, estoque: 900 },
    pessoas: { n: 2, h: 1, atividade: 'em_pe' },
    iluminacao: { W_m2: 4, h: 4 },
    equipamentos: { W: 0, h: 0 },
    antiSuor: null,
    FS: 0.1, tOp_h: 20,
    ventiladores: { modo: 'estimado' },
    selecao: { dtProjetoK: 8, dtCatalogoK: 8, tAmbCondC: 32, ctoaK: 11, fluido: 'R-134a' },
  };
}

describe('adega de ponta a ponta', () => {
  it('calcula, soma as parcelas e indica a seleção', () => {
    const r = calcularAdega(projetoExemplo());
    expect(r.ok).toBe(true);
    const f = r.fechamento!;
    const ids = f.parcelas.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['transmissao', 'infiltracao', 'garrafas', 'pessoas', 'iluminacao', 'ventiladores']));
    expect(r.qReq_W).toBeGreaterThan(300);
    expect(r.qReq_W).toBeLessThan(2000);
    expect(r.shr).toBeGreaterThan(0.6);
    expect(r.shr).toBeLessThanOrEqual(1);
    expect(r.vidros).toHaveLength(1);
    expect(r.inercia!.tau_h).toBeGreaterThan(0);
    const s = r.selecao!;
    expect(s.tEvap_C).toBe(5);
    expect(s.compressor.aplicacao).toBe('HBP');
    expect(s.evaporador.capCatalogo_kW).toBeCloseTo((r.qReq_W / 1000) * fatorAltitude(800), 6);
    expect(s.condensador.thr_kW).toBeGreaterThan(r.qReq_W / 1000);
  });
  it('FS acima de 10% bloqueia na adega', () => {
    const p = projetoExemplo();
    p.FS = 0.2;
    expect(calcularAdega(p).ok).toBe(false);
  });
  it('vidro maior que a parede é erro', () => {
    const p = projetoExemplo();
    p.superficies[0].vidroM2 = 9;
    const r = calcularAdega(p);
    expect(r.ok).toBe(false);
    expect(r.avisos.some((a) => a.codigo === 'vidro_area')).toBe(true);
  });
});
