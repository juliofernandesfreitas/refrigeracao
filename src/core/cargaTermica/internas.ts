/**
 * Cargas internas (Q_4): pessoas, iluminação, motores, empilhadeiras e resistências anti-suor.
 * Ficha F-002, seção 2. Os ventiladores do evaporador ficam no fechamento (dependem de q_req).
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';

const W_POR_HP = 746;

const horasOk = (h: number) => finito(h) && h >= 0 && h <= 24;

function parcela(id: string, nome: string, kJ_dia: number, memoria: string[], avisos: Aviso[], latente?: number): ResultadoParcela {
  const r: ResultadoParcela = { id, nome, kJ_dia: temErro(avisos) ? NaN : kJ_dia, memoria, avisos };
  if (latente !== undefined && !temErro(avisos)) r.latente_kJ_dia = latente;
  return r;
}

// ---------- Pessoas ----------

export type AtividadeAdega = 'sentado' | 'leve' | 'em_pe';

/** Adegas e salas de degustação (13 a 18 °C): sensível e latente por pessoa (W). Em pé usa o lado alto (145 W). */
export const PESSOA_ADEGA: Record<AtividadeAdega, { rotulo: string; S_W: number; L_W: number }> = {
  sentado: { rotulo: 'sentado em repouso', S_W: 66, L_W: 31 },
  leve: { rotulo: 'atividade leve', S_W: 72, L_W: 45 },
  em_pe: { rotulo: 'em pé ou caminhando', S_W: 75, L_W: 70 },
};

export type EntradaPessoas =
  | { modelo: 'camara'; n: number; h: number; entradaFrequente?: boolean }
  | { modelo: 'adega'; n: number; h: number; atividade: AtividadeAdega };

/** Calor por pessoa em câmara (W): 272 − 6·t_i (ASHRAE Ch. 24). */
export const calorPessoaCamara_W = (ti_C: number) => 272 - 6 * ti_C;

export function calcularPessoas(e: EntradaPessoas, ti_C: number): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  if (!finito(e.n) || e.n < 0 || !Number.isInteger(e.n)) avisos.push(erro('pessoas_n', 'Número de pessoas deve ser inteiro ≥ 0.'));
  if (!horasOk(e.h)) avisos.push(erro('pessoas_h', 'Horas de pessoas na câmara: de 0 a 24 h.'));
  if (temErro(avisos)) return parcela('pessoas', 'Pessoas', NaN, memoria, avisos);
  if (e.modelo === 'camara') {
    const f = e.entradaFrequente ? 1.25 : 1;
    const q = calorPessoaCamara_W(ti_C) * f;
    const kJ = e.n * q * e.h * 3.6;
    memoria.push(`(272 − 6 × ${fmt(ti_C, 1)}) × ${fmt(f)} = ${fmt(q, 1)} W/pessoa`);
    memoria.push(`${e.n} × ${fmt(q, 1)} W × ${fmt(e.h, 1)} h × 3,6 = ${fmt(kJ, 0)} kJ/dia`);
    return parcela('pessoas', 'Pessoas', kJ, memoria, avisos);
  }
  const a = PESSOA_ADEGA[e.atividade];
  const S = e.n * a.S_W * e.h * 3.6;
  const L = e.n * a.L_W * e.h * 3.6;
  memoria.push(`${e.n} × (${a.S_W} S + ${a.L_W} L) W (${a.rotulo}) × ${fmt(e.h, 1)} h × 3,6 = ${fmt(S + L, 0)} kJ/dia (latente ${fmt(L, 0)})`);
  return parcela('pessoas', 'Pessoas', S + L, memoria, avisos, L);
}

// ---------- Iluminação ----------

export type TipoIluminacao = 'led' | 'tradicional' | 'corte';
export const FAIXA_ILUMINACAO_W_M2: Record<TipoIluminacao, [number, number]> = {
  led: [2, 6], tradicional: [10, 16], corte: [20, 32],
};

export interface EntradaIluminacao {
  tipo: TipoIluminacao;
  W_m2: number;
  area_m2: number;
  h: number;
  /** Reator ferromagnético dentro da câmara: × 1,23. */
  reator?: boolean;
}

export function calcularIluminacao(e: EntradaIluminacao): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  if (!finito(e.W_m2) || e.W_m2 < 0) avisos.push(erro('ilum_w', 'Potência de iluminação deve ser ≥ 0.'));
  if (!finito(e.area_m2) || e.area_m2 < 0) avisos.push(erro('ilum_area', 'Área do piso deve ser ≥ 0.'));
  if (!horasOk(e.h)) avisos.push(erro('ilum_h', 'Horas de luz acesa: de 0 a 24 h.'));
  if (temErro(avisos)) return parcela('iluminacao', 'Iluminação', NaN, memoria, avisos);
  const [min, max] = FAIXA_ILUMINACAO_W_M2[e.tipo];
  if (e.W_m2 < min || e.W_m2 > max)
    avisos.push(aviso('ilum_faixa', `Iluminação de ${fmt(e.W_m2, 1)} W/m² fora da faixa típica (${min} a ${max} W/m²).`));
  const f = e.reator ? 1.23 : 1;
  const P = e.W_m2 * e.area_m2 * f;
  const kJ = P * e.h * 3.6;
  memoria.push(`${fmt(e.W_m2, 1)} W/m² × ${fmt(e.area_m2, 1)} m² × ${fmt(f)} = ${fmt(P, 0)} W; × ${fmt(e.h, 1)} h × 3,6 = ${fmt(kJ, 0)} kJ/dia`);
  return parcela('iluminacao', 'Iluminação', kJ, memoria, avisos);
}

// ---------- Motores ----------

/** A: motor e carga dentro (P/η). B: motor fora, carga dentro (P). C: motor dentro, carga fora (P(1−η)/η). */
export type Motor =
  | { caso: 'A'; nome: string; P_eixo_W: number; eta?: number; h: number; quantidade?: number }
  | { caso: 'B'; nome: string; P_eixo_W: number; h: number; quantidade?: number }
  | { caso: 'C'; nome: string; P_eixo_W: number; eta?: number; h: number; quantidade?: number };

/** Rendimento típico pela potência no eixo (tabela ASHRAE em W/HP: 1.246, 1.084 e 865). */
export function rendimentoTipico(P_eixo_W: number): { eta: number; foraTabela: boolean } {
  const hp = P_eixo_W / W_POR_HP;
  if (hp < 0.75) return { eta: W_POR_HP / 1246, foraTabela: hp < 0.125 };
  if (hp < 5) return { eta: W_POR_HP / 1084, foraTabela: false };
  return { eta: W_POR_HP / 865, foraTabela: hp > 20 };
}

export function calcularMotor(m: Motor): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const nome = `Motor: ${m.nome}`;
  const qtd = m.quantidade ?? 1;
  if (!finito(m.P_eixo_W) || m.P_eixo_W < 0) avisos.push(erro('motor_p', `${m.nome}: potência no eixo deve ser ≥ 0.`));
  if (!horasOk(m.h)) avisos.push(erro('motor_h', `${m.nome}: horas de funcionamento de 0 a 24 h.`));
  if (!Number.isInteger(qtd) || qtd < 0) avisos.push(erro('motor_qtd', `${m.nome}: quantidade deve ser inteira ≥ 0.`));
  let eta = 1;
  if (m.caso !== 'B') {
    if (m.eta === undefined) {
      if (finito(m.P_eixo_W)) {
        const t = rendimentoTipico(m.P_eixo_W);
        eta = t.eta;
        memoria.push(`η sugerido pela potência: ${fmt(eta, 3)}`);
        if (t.foraTabela) avisos.push(aviso('motor_fora_tabela', `${m.nome}: potência fora da tabela de rendimento (1/8 a 20 HP). Informe o η da placa.`));
      }
    } else if (!finito(m.eta) || m.eta < 0.3 || m.eta > 0.98) {
      avisos.push(erro('motor_eta', `${m.nome}: rendimento deve ficar entre 0,30 e 0,98.`));
    } else eta = m.eta;
  }
  if (temErro(avisos)) return parcela('motor', nome, NaN, memoria, avisos);
  const q = m.caso === 'A' ? m.P_eixo_W / eta : m.caso === 'B' ? m.P_eixo_W : (m.P_eixo_W * (1 - eta)) / eta;
  const formula = m.caso === 'A' ? 'P/η' : m.caso === 'B' ? 'P' : 'P(1−η)/η';
  const kJ = qtd * q * m.h * 3.6;
  memoria.push(`Caso ${m.caso} (${formula}): ${fmt(q, 0)} W × ${qtd} × ${fmt(m.h, 1)} h × 3,6 = ${fmt(kJ, 0)} kJ/dia`);
  return parcela('motor', nome, kJ, memoria, avisos);
}

// ---------- Empilhadeiras ----------

export interface EntradaEmpilhadeiras { n: number; P_kW: number; h: number }

export function calcularEmpilhadeiras(e: EntradaEmpilhadeiras): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  if (!finito(e.n) || e.n < 0 || !Number.isInteger(e.n)) avisos.push(erro('empil_n', 'Número de empilhadeiras deve ser inteiro ≥ 0.'));
  if (!finito(e.P_kW) || e.P_kW < 0) avisos.push(erro('empil_p', 'Potência da empilhadeira deve ser ≥ 0.'));
  if (!horasOk(e.h)) avisos.push(erro('empil_h', 'Horas da empilhadeira dentro da câmara: de 0 a 24 h.'));
  if (!temErro(avisos) && e.n > 0 && (e.P_kW < 3 || e.P_kW > 5))
    avisos.push(aviso('empil_faixa', `Empilhadeira elétrica costuma dar 3 a 5 kW; informado ${fmt(e.P_kW, 1)} kW.`));
  const kJ = e.n * e.P_kW * e.h * 3600;
  if (!temErro(avisos)) memoria.push(`${e.n} × ${fmt(e.P_kW, 1)} kW × ${fmt(e.h, 1)} h × 3.600 = ${fmt(kJ, 0)} kJ/dia`);
  return parcela('empilhadeiras', 'Empilhadeiras', kJ, memoria, avisos);
}

// ---------- Resistências anti-suor ----------

export interface EntradaAntiSuor { nPortas: number; W_porta: number; congelado: boolean; h?: number }

export function calcularAntiSuor(e: EntradaAntiSuor): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const h = e.h ?? 24;
  if (!finito(e.nPortas) || e.nPortas < 0 || !Number.isInteger(e.nPortas)) avisos.push(erro('antisuor_n', 'Número de portas deve ser inteiro ≥ 0.'));
  if (!finito(e.W_porta) || e.W_porta < 0) avisos.push(erro('antisuor_w', 'Potência por porta deve ser ≥ 0.'));
  if (!horasOk(h)) avisos.push(erro('antisuor_h', 'Horas ligadas: de 0 a 24 h.'));
  const [min, max] = e.congelado ? [100, 300] : [50, 100];
  if (!temErro(avisos) && e.nPortas > 0 && (e.W_porta < min || e.W_porta > max))
    avisos.push(aviso('antisuor_faixa', `Resistência anti-suor costuma ter ${min} a ${max} W por porta em ${e.congelado ? 'congelados' : 'resfriados'}.`));
  const kJ = e.nPortas * e.W_porta * h * 3.6;
  if (!temErro(avisos)) memoria.push(`${e.nPortas} × ${fmt(e.W_porta, 0)} W × ${fmt(h, 1)} h × 3,6 = ${fmt(kJ, 0)} kJ/dia`);
  return parcela('anti_suor', 'Resistência anti-suor', kJ, memoria, avisos);
}

// ---------- Conjunto ----------

export interface EntradaInternas {
  pessoas?: EntradaPessoas;
  iluminacao?: EntradaIluminacao;
  motores?: Motor[];
  empilhadeiras?: EntradaEmpilhadeiras;
  antiSuor?: EntradaAntiSuor;
}

export function calcularInternas(e: EntradaInternas, ti_C: number): ResultadoParcela[] {
  const r: ResultadoParcela[] = [];
  if (e.pessoas) r.push(calcularPessoas(e.pessoas, ti_C));
  if (e.iluminacao) r.push(calcularIluminacao(e.iluminacao));
  for (const m of e.motores ?? []) r.push(calcularMotor(m));
  if (e.empilhadeiras) r.push(calcularEmpilhadeiras(e.empilhadeiras));
  if (e.antiSuor) r.push(calcularAntiSuor(e.antiSuor));
  return r;
}
