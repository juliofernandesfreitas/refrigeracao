/**
 * Infiltração de ar (Q_2). Ficha F-002, Bloco 4, seção 6.
 * Método 1: trocas de ar por volume (Heatcraft/ASHRAE). Método 2: portas (Gosney & Olama 1975; ASHRAE Refrigeration cap. 24).
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';
import type { EstadoAr } from './psicrometria';

/** V (m³) × N (trocas por 24 h) acima de 0 °C e abaixo de 0 °C. */
export const TROCAS_AR: { v: number; acima: number; abaixo: number }[] = [
  { v: 5.7, acima: 44.0, abaixo: 33.5 }, { v: 8.5, acima: 34.5, abaixo: 26.2 }, { v: 14.2, acima: 26.0, abaixo: 20.0 },
  { v: 22.7, acima: 20.0, abaixo: 15.3 }, { v: 28.3, acima: 17.5, abaixo: 13.5 }, { v: 42.5, acima: 14.0, abaixo: 11.0 },
  { v: 56.6, acima: 12.0, abaixo: 9.3 }, { v: 85.0, acima: 9.5, abaixo: 7.4 }, { v: 141.6, acima: 7.2, abaixo: 5.6 },
  { v: 283.2, acima: 4.9, abaixo: 3.8 }, { v: 566.3, acima: 3.5, abaixo: 2.6 }, { v: 1415.8, acima: 2.0, abaixo: 1.6 },
  { v: 2831.7, acima: 1.4, abaixo: 1.1 }, { v: 8495.0, acima: 1.0, abaixo: 0.85 },
];

export type UsoCamara = 'normal' | 'intenso' | 'longa-estocagem';
export const F_USO: Record<UsoCamara, { f: number; nome: string }> = {
  normal: { f: 1.0, nome: 'Normal' },
  intenso: { f: 2.0, nome: 'Uso intenso' },
  'longa-estocagem': { f: 0.6, nome: 'Pouca abertura (longa estocagem)' },
};

/** N pela tabela, interpolado em log-log. null abaixo de 5,7 m³ (não extrapola). */
export function trocasPorVolume(vM3: number, abaixoDeZero: boolean): { n: number; acimaTabela: boolean } | null {
  const col = (i: number) => (abaixoDeZero ? TROCAS_AR[i].abaixo : TROCAS_AR[i].acima);
  if (!(vM3 >= TROCAS_AR[0].v)) return null;
  const ult = TROCAS_AR.length - 1;
  if (vM3 >= TROCAS_AR[ult].v) return { n: col(ult), acimaTabela: vM3 > TROCAS_AR[ult].v };
  let i = 0;
  while (TROCAS_AR[i + 1].v < vM3) i++;
  const a = TROCAS_AR[i], b = TROCAS_AR[i + 1];
  const x = (Math.log(vM3) - Math.log(a.v)) / (Math.log(b.v) - Math.log(a.v));
  return { n: Math.exp(Math.log(col(i)) + x * (Math.log(col(i + 1)) - Math.log(col(i)))), acimaTabela: false };
}

export type ProtecaoPorta = 'nenhuma' | 'cortina-pvc' | 'cortina-ar' | 'cortina-ar-aquecida' | 'porta-rapida' | 'antecamara-cortina';
/** Fator residual (1 − E_f), lado seguro da faixa (P12). */
export const PROTECAO_PORTA: Record<ProtecaoPorta, { fator: number; nome: string }> = {
  nenhuma: { fator: 1.0, nome: 'Nenhuma' },
  'cortina-pvc': { fator: 0.6, nome: 'Cortina de tiras de PVC' },
  'cortina-ar': { fator: 0.5, nome: 'Cortina de ar' },
  'cortina-ar-aquecida': { fator: 0.3, nome: 'Cortina de ar aquecida' },
  'porta-rapida': { fator: 0.2, nome: 'Porta rápida' },
  'antecamara-cortina': { fator: 0.15, nome: 'Antecâmara com cortina' },
};

export interface Porta {
  nome: string;
  larguraM: number;
  alturaM: number;
  passagensDia: number;
  tempoPassagemS: number;
  minutosAbertaDia: number;
  protecao: ProtecaoPorta;
}

export interface ResultadoInfiltracao {
  parcela: ResultadoParcela;
  /** W médios. */
  qMediaW: number;
  /** Parte sensível média (W), para a inércia e o SHR. */
  qSensivelW: number;
  /** Ar seco trocado por dia (kg), para o balanço de água. Vale também quando a carga de calor dá 0. */
  arSeco_kg_dia: number;
}

const G = 9.81;

/**
 * Parte latente de um fluxo de ar: m_ar · (W_e − W_r) · (2.501 + 1,86·t_e).
 * O resto do Δh é sensível. Retorna fração latente de Δh (0 a 1).
 */
function fracaoLatente(fora: EstadoAr, dentro: EstadoAr): number {
  const dh = fora.hKJkg - dentro.hKJkg;
  if (!(dh > 0)) return 0;
  const lat = (fora.wKgKg - dentro.wKgKg) * (2501 + 1.86 * fora.tbsC);
  return Math.min(1, Math.max(0, lat / dh));
}

/** Método 1. Abaixo de 5,7 m³ só calcula com N informado. */
export function infiltracaoTrocas(e: { volumeM3: number; uso: UsoCamara; nManual?: number; fora: EstadoAr; dentro: EstadoAr }): ResultadoInfiltracao {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const abaixo = e.dentro.tbsC < 0;
  let n = NaN;
  if (e.nManual !== undefined) {
    if (!finito(e.nManual) || e.nManual < 0) avisos.push(erro('inf_n', 'Trocas de ar por dia devem ser ≥ 0.'));
    else { n = e.nManual; memoria.push(`N informado: ${fmt(n, 1)} trocas por dia`); }
  } else {
    const t = trocasPorVolume(e.volumeM3, abaixo);
    if (!t) avisos.push(erro('VOLUME_ABAIXO_TABELA', `Volume de ${fmt(e.volumeM3, 1)} m³ abaixo da tabela (5,7 m³): informe as trocas por dia ou use o cálculo pelas portas.`));
    else {
      n = t.n;
      memoria.push(`N da tabela para ${fmt(e.volumeM3, 1)} m³ (interpolação log-log): ${fmt(n, 1)} trocas por dia`);
      if (t.acimaTabela) avisos.push(aviso('VOLUME_ACIMA_TABELA', 'Volume acima de 8.495 m³: usado o último N da tabela.'));
    }
  }
  if (temErro(avisos)) return { parcela: { id: 'infiltracao', nome: 'Infiltração de ar', kJ_dia: NaN, memoria, avisos }, qMediaW: NaN, qSensivelW: NaN, arSeco_kg_dia: NaN };
  const f = F_USO[e.uso].f;
  let dh = e.fora.hKJkg - e.dentro.hKJkg;
  if (abaixo) dh += 334 * (e.fora.wKgKg - e.dentro.wKgKg);
  memoria.push(`Δh = ${fmt(e.fora.hKJkg, 2)} − ${fmt(e.dentro.hKJkg, 2)} = ${fmt(dh, 2)} kJ/kg`);
  if (dh < 0) {
    avisos.push(aviso('inf_negativa', 'O ar de fora tem menos energia que o da adega: infiltração considerada 0.'));
    dh = 0;
  }
  const kJ = e.volumeM3 * n * f * e.dentro.rhoKgM3 * dh;
  const qW = kJ / 86.4;
  memoria.push(`Q₂ = ${fmt(e.volumeM3, 2)} m³ × ${fmt(n, 1)} × ${fmt(f, 1)} (uso) × ${fmt(e.dentro.rhoKgM3, 3)} kg/m³ × ${fmt(dh, 2)} = ${fmt(kJ, 0)} kJ/dia (${fmt(qW, 1)} W)`);
  const fl = fracaoLatente(e.fora, e.dentro);
  memoria.push(`Parte latente (umidade): ${fmt(fl * 100, 0)}%`);
  return {
    parcela: { id: 'infiltracao', nome: 'Infiltração de ar', kJ_dia: kJ, latente_kJ_dia: kJ * fl, memoria, avisos },
    qMediaW: qW, qSensivelW: qW * (1 - fl), arSeco_kg_dia: (e.volumeM3 * n * f) / e.dentro.vM3kg,
  };
}

/** F_m de Gosney & Olama. */
export const fatorDensidade = (rhoR: number, rhoI: number) => (2 / (1 + (rhoR / rhoI) ** (1 / 3))) ** 1.5;

/** Vazão de ar pela porta aberta (m³/s), da fórmula de Gosney & Olama. 0 se o ar de fora não é mais leve. */
export function vazaoPortaAberta(e: { larguraM: number; alturaM: number; rhoI: number; rhoR: number }): number {
  const razao = 1 - e.rhoI / e.rhoR;
  if (razao <= 0) return 0;
  return 0.221 * e.larguraM * e.alturaM * Math.sqrt(razao) * Math.sqrt(G * e.alturaM) * fatorDensidade(e.rhoR, e.rhoI);
}

/** Potência com a porta aberta (kW). */
export function qPortaAberta(e: { larguraM: number; alturaM: number; hI: number; hR: number; rhoI: number; rhoR: number }): number {
  const A = e.larguraM * e.alturaM;
  const fm = fatorDensidade(e.rhoR, e.rhoI);
  const razao = 1 - e.rhoI / e.rhoR;
  if (razao <= 0) return 0;
  return 0.221 * A * (e.hI - e.hR) * e.rhoR * Math.sqrt(razao) * Math.sqrt(G * e.alturaM) * fm;
}

/** Método 2 (Gosney & Olama), θd = 24 h. */
export function infiltracaoPortas(e: { portas: Porta[]; fora: EstadoAr; dentro: EstadoAr }): ResultadoInfiltracao {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  let soma = 0, vazao = 0;
  for (const p of e.portas) {
    const nums = [p.larguraM, p.alturaM, p.passagensDia, p.tempoPassagemS, p.minutosAbertaDia];
    if (!nums.every((x) => finito(x) && x >= 0)) { avisos.push(erro('porta_dados', `${p.nome}: medidas e tempos devem ser ≥ 0.`)); continue; }
    const fm = fatorDensidade(e.dentro.rhoKgM3, e.fora.rhoKgM3);
    const qa = qPortaAberta({ larguraM: p.larguraM, alturaM: p.alturaM, hI: e.fora.hKJkg, hR: e.dentro.hKJkg, rhoI: e.fora.rhoKgM3, rhoR: e.dentro.rhoKgM3 });
    const dt = (p.passagensDia * p.tempoPassagemS + 60 * p.minutosAbertaDia) / (3600 * 24);
    const df = Math.abs(e.fora.tbsC - e.dentro.tbsC) > 11 ? 0.8 : 1.1;
    const fr = PROTECAO_PORTA[p.protecao].fator;
    const q = Math.max(0, qa * dt * df * fr);
    soma += q;
    vazao += vazaoPortaAberta({ larguraM: p.larguraM, alturaM: p.alturaM, rhoI: e.fora.rhoKgM3, rhoR: e.dentro.rhoKgM3 }) * dt * df * fr;
    memoria.push(`${p.nome}: F_m ${fmt(fm, 4)}; aberta ${fmt(qa, 3)} kW × D_t ${fmt(dt, 5)} × D_f ${fmt(df, 1)} × ${fmt(fr, 2)} (proteção) = ${fmt(q * 1000, 1)} W`);
  }
  if (e.portas.length === 0) avisos.push(erro('portas_vazio', 'Inclua ao menos uma porta.'));
  const qW = soma * 1000;
  const kJ = soma * 86400;
  memoria.push(`Q₂ = 86.400 × ${fmt(soma, 4)} kW = ${fmt(kJ, 0)} kJ/dia`);
  const fl = fracaoLatente(e.fora, e.dentro);
  memoria.push(`Parte latente (umidade): ${fmt(fl * 100, 0)}%`);
  const ok = !temErro(avisos);
  return {
    parcela: { id: 'infiltracao', nome: 'Infiltração de ar (portas)', kJ_dia: ok ? kJ : NaN, latente_kJ_dia: ok ? kJ * fl : undefined, memoria, avisos },
    qMediaW: ok ? qW : NaN, qSensivelW: ok ? qW * (1 - fl) : NaN, arSeco_kg_dia: ok ? (vazao * 86400) / e.dentro.vM3kg : NaN,
  };
}
