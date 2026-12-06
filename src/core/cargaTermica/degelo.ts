/**
 * Degelo (Q_5), perfis de câmara (FS e t_op) e a trava contra dupla contagem do degelo.
 * Ficha F-002, seções 3.1 a 3.4 e 3.7.
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';

export type PerfilCamara = 'resfriado_natural' | 'resfriado_eletrico_gas' | 'congelado' | 'tunel' | 'adega';

export interface FaixasPerfil {
  nome: string;
  /** FS recomendado (fração). Fora dele: aviso. */
  fs: [number, number];
  /** FS acima disto bloqueia. */
  fsMax: number;
  /** Horas de operação recomendadas (h). Fora delas: aviso. */
  tOp: [number, number];
}

export const PERFIS_CAMARA: Record<PerfilCamara, FaixasPerfil> = {
  resfriado_natural: { nome: 'Resfriados (> 0 °C, degelo natural)', fs: [0.1, 0.15], fsMax: 0.5, tOp: [16, 18] },
  resfriado_eletrico_gas: { nome: 'Resfriados (degelo elétrico ou gás quente)', fs: [0.1, 0.15], fsMax: 0.5, tOp: [18, 22] },
  congelado: { nome: 'Congelados (−18 a −25 °C)', fs: [0.1, 0.15], fsMax: 0.5, tOp: [16, 20] },
  tunel: { nome: 'Túnel (−30 a −40 °C)', fs: [0.1, 0.5], fsMax: 0.5, tOp: [16, 20] },
  adega: { nome: 'Adega (+10 a +18 °C)', fs: [0, 0.1], fsMax: 0.1, tOp: [20, 24] },
};

export type MetodoDegelo = 'eletrico' | 'gas_quente' | 'ar' | 'off_cycle';

/**
 * Trava T1–T3: a abordagem implícita não tem onde receber Q_5 e a explícita não tem onde receber t_op.
 */
export type Degelo =
  | { abordagem: 'implicita'; tOp_h: number }
  | {
      abordagem: 'explicita';
      metodo: MetodoDegelo;
      /** Elétrico: resistências; gás quente: potência equivalente; ar e off-cycle: 0. */
      potencia_kW: number;
      tDegelo_h: number;
      ciclosDia: number;
      tGotejamento_h: number;
      /** Fração do calor do degelo que fica na câmara (0 a 1). */
      fRetido: number;
    };

const CHAVES_IMPLICITA = ['abordagem', 'tOp_h'] as const;
const CHAVES_EXPLICITA = ['abordagem', 'metodo', 'potencia_kW', 'tDegelo_h', 'ciclosDia', 'tGotejamento_h', 'fRetido'] as const;
const METODOS: MetodoDegelo[] = ['eletrico', 'gas_quente', 'ar', 'off_cycle'];

/**
 * Lê o degelo vindo da tela, de um JSON salvo ou de uma importação, com as chaves exatas.
 * Misturar campos das duas abordagens é erro, nunca é ignorado em silêncio.
 */
export function lerDegelo(raw: unknown): { degelo: Degelo | null; avisos: Aviso[] } {
  const avisos: Aviso[] = [];
  if (typeof raw !== 'object' || raw === null) return { degelo: null, avisos: [erro('degelo_ausente', 'Escolha a abordagem do degelo.')] };
  const o = raw as Record<string, unknown>;
  const ab = o.abordagem;
  if (ab !== 'implicita' && ab !== 'explicita')
    return { degelo: null, avisos: [erro('degelo_abordagem', 'Abordagem do degelo deve ser implícita ou explícita.')] };
  const permitidas: readonly string[] = ab === 'implicita' ? CHAVES_IMPLICITA : CHAVES_EXPLICITA;
  const outra: readonly string[] = ab === 'implicita' ? CHAVES_EXPLICITA : CHAVES_IMPLICITA;
  for (const k of Object.keys(o)) {
    if (permitidas.includes(k)) continue;
    if (outra.includes(k))
      avisos.push(erro('degelo_mistura', ab === 'implicita'
        ? `Degelo implícito não soma carga de degelo: o campo "${k}" é da abordagem explícita (dupla contagem).`
        : `Degelo explícito calcula as horas líquidas: o campo "${k}" (t_op) é da abordagem implícita (dupla contagem).`));
    else avisos.push(erro('degelo_campo', `Campo desconhecido no degelo: "${k}".`));
  }
  for (const k of permitidas) if (k !== 'abordagem' && !(k in o)) avisos.push(erro('degelo_falta', `Falta o campo "${k}" do degelo.`));
  if (ab === 'explicita' && 'metodo' in o && !METODOS.includes(o.metodo as MetodoDegelo))
    avisos.push(erro('degelo_metodo', 'Método de degelo deve ser elétrico, gás quente, ar ou off-cycle.'));
  for (const k of permitidas) if (k !== 'abordagem' && k !== 'metodo' && k in o && !finito(o[k]))
    avisos.push(erro('degelo_numero', `O campo "${k}" do degelo deve ser um número.`));
  if (temErro(avisos)) return { degelo: null, avisos };
  const degelo: Degelo = ab === 'implicita'
    ? { abordagem: 'implicita', tOp_h: o.tOp_h as number }
    : {
        abordagem: 'explicita', metodo: o.metodo as MetodoDegelo, potencia_kW: o.potencia_kW as number,
        tDegelo_h: o.tDegelo_h as number, ciclosDia: o.ciclosDia as number,
        tGotejamento_h: o.tGotejamento_h as number, fRetido: o.fRetido as number,
      };
  return { degelo, avisos };
}

export type DegeloExplicito = Extract<Degelo, { abordagem: 'explicita' }>;

/** Valida a abordagem explícita, calcula Q_5 e as horas líquidas de refrigeração. */
export function calcularDegeloExplicito(d: DegeloExplicito, perfil: PerfilCamara): { parcela: ResultadoParcela; tLiq_h: number } {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const comCalor = d.metodo === 'eletrico' || d.metodo === 'gas_quente';
  if (comCalor && !(d.potencia_kW > 0))
    avisos.push(erro('degelo_p_zero', 'Degelo elétrico ou a gás quente precisa da potência (kW).'));
  if (!comCalor && d.potencia_kW !== 0)
    avisos.push(erro('degelo_p_sem_calor', 'Degelo por ar ou off-cycle não tem potência de degelo: informe 0 (só conta o tempo).'));
  if (d.potencia_kW < 0) avisos.push(erro('degelo_p_neg', 'Potência de degelo não pode ser negativa.'));
  if (d.fRetido < 0 || d.fRetido > 1) avisos.push(erro('degelo_f', 'Fração retida deve ficar entre 0 e 1.'));
  else if (comCalor && (d.fRetido < 0.3 || d.fRetido > 0.8))
    avisos.push(aviso('degelo_f_faixa', `Fração retida de ${fmt(d.fRetido)} fora do típico (0,30 a 0,50; até 0,80 em freezer sem contenção).`));
  if (!Number.isInteger(d.ciclosDia) || d.ciclosDia < 1 || d.ciclosDia > 12)
    avisos.push(erro('degelo_ciclos', 'Ciclos de degelo por dia: inteiro de 1 a 12.'));
  if (d.tDegelo_h < 0.1 || d.tDegelo_h > 2) avisos.push(erro('degelo_t', 'Duração do degelo: de 0,1 a 2 h.'));
  else if (d.tDegelo_h < 0.25 || d.tDegelo_h > 1)
    avisos.push(aviso('degelo_t_faixa', `Degelo de ${fmt(d.tDegelo_h)} h fora do típico (0,25 a 1 h).`));
  if (d.tGotejamento_h < 0 || d.tGotejamento_h > 1) avisos.push(erro('degelo_got', 'Tempo de gotejamento: de 0 a 1 h.'));

  const tLiq = 24 - d.ciclosDia * (d.tDegelo_h + d.tGotejamento_h);
  if (!temErro(avisos)) {
    if (tLiq < 12) avisos.push(erro('degelo_tliq', `O degelo ocupa ${fmt(24 - tLiq, 1)} h por dia: sobram ${fmt(tLiq, 1)} h de refrigeração (mínimo 12 h).`));
    else {
      const [a, b] = PERFIS_CAMARA[perfil].tOp;
      if (tLiq < a || tLiq > b)
        avisos.push(aviso('degelo_tliq_faixa', `Horas líquidas de ${fmt(tLiq, 1)} h fora do típico do perfil (${a} a ${b} h).`));
    }
  }
  const kJ = d.potencia_kW * d.tDegelo_h * d.ciclosDia * d.fRetido * 3600;
  if (!temErro(avisos)) {
    memoria.push(`Q_5 = ${fmt(d.potencia_kW)} kW × ${fmt(d.tDegelo_h)} h × ${d.ciclosDia} × ${fmt(d.fRetido)} × 3.600 = ${fmt(kJ, 0)} kJ/dia`);
    memoria.push(`Horas líquidas: 24 − ${d.ciclosDia} × (${fmt(d.tDegelo_h)} + ${fmt(d.tGotejamento_h)}) = ${fmt(tLiq, 2)} h`);
  }
  return {
    parcela: { id: 'degelo', nome: 'Degelo (explícito)', kJ_dia: temErro(avisos) ? NaN : kJ, memoria, avisos },
    tLiq_h: tLiq,
  };
}

/** Redução de capacidade do evaporador pelo método de degelo. Trava T4: só na seleção, nunca em Q_req. */
export const REDUCAO_EVAPORADOR: Record<MetodoDegelo, number> = {
  gas_quente: 0.03, eletrico: 0.05, ar: 0.08, off_cycle: 0.1,
};

/** Capacidade mínima de catálogo do evaporador para atender q_req (kW). */
export function capacidadeMinimaEvaporador(qReq_kW: number, metodo: MetodoDegelo): number {
  return qReq_kW / (1 - REDUCAO_EVAPORADOR[metodo]);
}
