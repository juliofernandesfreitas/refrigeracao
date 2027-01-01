/**
 * PET-AD-004, frente 1: balanço de massa de vapor d'água da adega, por dia, e equipamento informado (SHR ou capacidades).
 * Referências: m_água = m_ar seco × (W_fora − W_dentro); água tirada = Q_sens × (1 − SHR)/SHR / h_fg.
 */
import { describe, expect, it } from 'vitest';
import { estadoAr } from '../src/core/cargaTermica/psicrometria';
import { infiltracaoPortas, infiltracaoTrocas, type Porta } from '../src/core/cargaTermica/infiltracao';
import { aguaTirada, horasLigado } from '../src/core/adega/umidade';
import { lerEquipamento } from '../src/ui/adega/umidade';
import { calcularFormulario, FORM_PADRAO, type FormAdega } from '../src/ui/cargaAdega';

const dentro = estadoAr({ tbsC: 13, umidade: { tipo: 'UR', urPct: 65 } });
const sala = estadoAr({ tbsC: 25, umidade: { tipo: 'UR', urPct: 60 } });
const porta: Porta = { nome: 'Porta', larguraM: 0.9, alturaM: 2.1, passagensDia: 20, tempoPassagemS: 15, minutosAbertaDia: 0, protecao: 'nenhuma' };
const base: FormAdega = { ...FORM_PADRAO, c: '3', l: '2', a: '2,4', ti: '13', ur: '65' };

describe('ar seco que entra por dia', () => {
  it('pelas trocas: volume × N × fator de uso ÷ volume específico do ar da adega', () => {
    const r = infiltracaoTrocas({ volumeM3: 14.4, uso: 'intenso', nManual: 10, fora: sala, dentro });
    expect(r.arSeco_kg_dia).toBeCloseTo((14.4 * 10 * 2) / dentro.vM3kg, 9);
  });

  it('confere com a parte latente da carga: a diferença é só a densidade úmida usada na fórmula de calor', () => {
    const r = infiltracaoTrocas({ volumeM3: 14.4, uso: 'normal', nManual: 10, fora: sala, dentro });
    const pelaCarga = r.parcela.latente_kJ_dia! / (2501 + 1.86 * sala.tbsC);
    const peloAr = r.arSeco_kg_dia * (sala.wKgKg - dentro.wKgKg);
    expect(pelaCarga / peloAr).toBeCloseTo(1 + dentro.wKgKg, 6);
  });

  it('pela porta: a mesma vazão de Gosney e Olama da carga', () => {
    const r = infiltracaoPortas({ portas: [porta], fora: sala, dentro });
    const kJ = r.parcela.kJ_dia;
    // Q = m_ar úmido × Δh, e o ar seco é a vazão ÷ v.
    expect(r.arSeco_kg_dia * (sala.hKJkg - dentro.hKJkg) * (1 + dentro.wKgKg)).toBeCloseTo(kJ, 6);
  });

  it('o ar de fora mais seco continua trocando, mesmo com a carga de infiltração zerada', () => {
    const seco = estadoAr({ tbsC: 14, umidade: { tipo: 'UR', urPct: 20 } });
    const r = infiltracaoTrocas({ volumeM3: 14.4, uso: 'normal', nManual: 10, fora: seco, dentro });
    expect(r.parcela.kJ_dia).toBe(0);
    expect(r.arSeco_kg_dia).toBeGreaterThan(0);
  });
});

describe('água da adega por dia', () => {
  it('vem do ar (com sinal) e das pessoas, sem a folga de segurança nem as horas de compressor', () => {
    const com = (m: Partial<FormAdega>) => calcularFormulario({ ...base, ...m }, 0);
    const u = com({}).umidade!;
    const L = com({}).fechamento!.parcelas.find((p) => p.id === 'pessoas')!.latente_kJ_dia!;
    expect(u.pessoas_kg_dia).toBeCloseTo(L / 2450, 9);
    expect(com({ fs: '0', tOp: '24' }).umidade!.ar_kg_dia).toBeCloseTo(u.ar_kg_dia, 9);
    expect(u.ar_kg_dia).toBeGreaterThan(0);
    expect(com({ salaT: '18', salaUr: '20' }).umidade!.ar_kg_dia).toBeLessThan(0);
  });

  it('o calor sensível do dia é o total menos o latente', () => {
    const r = calcularFormulario(base, 0);
    const fe = r.fechamento!;
    const latente = fe.parcelas.reduce((s, p) => s + (p.latente_kJ_dia ?? 0), 0);
    expect(r.umidade!.sensivel_kJ_dia).toBeCloseTo(fe.Q24h_kJ_dia - latente, 6);
  });
});

describe('água que o equipamento tira', () => {
  it('é o calor latente que acompanha o sensível do dia, pelo SHR', () => {
    expect(aguaTirada(33120, 0.92)).toBeCloseTo((33120 * (0.08 / 0.92)) / 2450, 9);
    expect(aguaTirada(33120, 1)).toBe(0);
  });

  it('as horas ligado saem da capacidade sensível', () => {
    expect(horasLigado(36000, 500)).toBeCloseTo(20, 9);
  });
});

describe('equipamento informado', () => {
  const ler = (shr = '', qS = '', qL = '') => lerEquipamento({ shr, qS, qL });
  const motivo = (r: ReturnType<typeof ler>) => (r.tipo === 'erro' ? r.motivo : r.tipo);

  it('sem nada informado, nada', () => {
    expect(ler().tipo).toBe('vazio');
  });

  it('só o SHR já basta', () => {
    expect(ler('0,85')).toEqual({ tipo: 'ok', shr: 0.85, fonte: 'shr' });
  });

  it('as duas capacidades dão o SHR', () => {
    expect(ler('', '900', '300')).toEqual({ tipo: 'ok', shr: 0.75, fonte: 'capacidades', qS_W: 900 });
  });

  it('SHR com uma capacidade completa a sensível', () => {
    expect(ler('0,8', '800')).toEqual({ tipo: 'ok', shr: 0.8, fonte: 'shr', qS_W: 800 });
    const r = ler('0,8', '', '200');
    expect(r.tipo === 'ok' && r.qS_W).toBeCloseTo(800, 9);
  });

  it('SHR que não bate com as capacidades é avisado, e valem as capacidades', () => {
    const r = ler('0,95', '900', '300');
    expect(r).toMatchObject({ tipo: 'ok', shr: 0.75, fonte: 'capacidades' });
    expect(r.tipo === 'ok' && r.aviso).toContain('0,95');
    expect(ler('0,75', '900', '300')).not.toHaveProperty('aviso');
  });

  it('fora do que existe, diz o motivo e não calcula', () => {
    expect(motivo(ler('85'))).toContain('de 0 a 1');
    expect(motivo(ler('0'))).toContain('de 0 a 1');
    expect(motivo(ler('', '900'))).toContain('Falta');
    expect(motivo(ler('', '', '300'))).toContain('Falta');
    expect(motivo(ler('', '0', '300'))).toContain('maior que zero');
    expect(motivo(ler('', '900', '-1'))).toContain('negativa');
    expect(motivo(ler('1', '', '200'))).toContain('SHR 1');
    expect(motivo(ler('abc'))).toContain('de 0 a 1');
  });
});
