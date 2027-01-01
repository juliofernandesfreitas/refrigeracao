/**
 * Seleção de evaporador, compressor e condensador a partir do q_req. Ficha F-007, seção 2.
 * Trava T14: nada daqui volta para o q_req. Trava T13: FS só no fechamento, tempo de funcionamento
 * só no t_op, margem só no compressor.
 */
import { type Aviso, aviso, erro, fmt, finito } from '../cargaTermica/tipos';
import type { PerfilCamara } from '../cargaTermica/degelo';
import { type Aplicacao, type Compressor, CATALOGO_COMPRESSORES } from '../compressores';

// ---------- Evaporador ----------

export const CLASSES_EVAPORADOR: { classe: 1 | 2 | 3 | 4; dt: [number, number]; ur: string; aletas: string; uso: string }[] = [
  { classe: 1, dt: [4, 5], ur: '90 a 95%', aletas: '4 a 4,5 mm', uso: 'folhosos, flores, peixe fresco' },
  { classe: 2, dt: [6, 7], ur: '80 a 85%', aletas: '4 a 6 mm', uso: 'carnes frescas, laticínios, frutas' },
  { classe: 3, dt: [7, 9], ur: '65 a 80%', aletas: '3 a 4,5 mm', uso: 'cerveja, vinho e adega, batata, cebola' },
  { classe: 4, dt: [9, 12], ur: '50 a 65%', aletas: '4 mm', uso: 'salas de corte, doces' },
];

export function classeEvaporador(dtK: number) {
  return CLASSES_EVAPORADOR.find((c) => dtK >= c.dt[0] && dtK <= c.dt[1]) ?? null;
}

// ---------- Altitude e ambiente ----------

const ALTITUDE: [number, number][] = [[0, 1.0], [305, 1.02], [610, 1.05], [914, 1.07], [1219, 1.1], [1524, 1.12], [1829, 1.15], [2134, 1.17]];
const AMBIENTE: [number, number][] = [[27, 1.0], [32, 0.932], [38, 0.85], [43, 0.775]];

function interpolar(tab: [number, number][], x: number): number {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) {
      const [x0, y0] = tab[i - 1], [x1, y1] = tab[i];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return NaN;
}

/** Fator de altitude dos trocadores a ar (Heatcraft): 1,00 a 1,17. NaN acima de 2.134 m. */
export const fatorAltitude = (altitudeM: number) => interpolar(ALTITUDE, Math.max(0, altitudeM));
/** Fração da capacidade pela temperatura do ar na condensadora (referência R-404A, base 27 °C). NaN acima de 43 °C. */
export const fracaoAmbiente = (tAmbC: number) => interpolar(AMBIENTE, tAmbC);

// ---------- THR ----------

/** Fator THR por T de evaporação, compressor resfriado pela sucção, condensação a 43 °C (pontos de −30 a +50 °F). */
const THR: [number, number][] = [[-34.4, 1.47], [-28.9, 1.42], [-23.3, 1.37], [-17.8, 1.32], [-12.2, 1.28], [-6.7, 1.24], [-1.1, 1.2], [4.4, 1.17], [10.0, 1.14]];

export function fatorTHR(tEvapC: number): number {
  if (tEvapC < THR[0][0] || tEvapC > THR[THR.length - 1][0]) return NaN;
  for (let i = 1; i < THR.length; i++) {
    if (tEvapC <= THR[i][0]) {
      const [x0, y0] = THR[i - 1], [x1, y1] = THR[i];
      return y0 + ((tEvapC - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return NaN;
}

// ---------- Compressor ----------

/** Margem capacidade/q_req: 1,05 a 1,30; adega até 1,15 (P9, a confirmar). */
export function faixaMargem(perfil: PerfilCamara): [number, number] {
  return perfil === 'adega' ? [1.05, 1.15] : [1.05, 1.3];
}

export function conferirMargemCompressor(cap_kW: number, qReq_kW: number, perfil: PerfilCamara): Aviso[] {
  const r = cap_kW / qReq_kW;
  const [, max] = faixaMargem(perfil);
  if (r < 1) return [erro('comp_nao_atende', 'O compressor não atende a carga.')];
  if (r < 1.05) return [aviso('comp_sem_folga', 'Sem folga: qualquer sujeira no condensador derruba a capacidade.')];
  if (r > max) return [aviso('comp_super', perfil === 'adega'
    ? 'Superdimensionado: ciclo curto e perda de controle da umidade na adega.'
    : 'Superdimensionado: ciclo curto.')];
  return [];
}

// ---------- Seleção completa ----------

/** Fora da tabela de uma correlação o número não existe (NaN): a conta diz isso em vez de escrevê-lo. */
const calculada = (kW: number) => Number.isFinite(kW) && kW > 0;
const SEM_CAPACIDADE = 'Capacidade no catálogo: não calculada. Consulte o fabricante.';

export interface EntradaSelecao {
  qReq_kW: number;
  perfil: PerfilCamara;
  ti_C: number;
  /** DT de projeto (T câmara − T evaporação), K. */
  dtProjetoK: number;
  /** DT em que o catálogo do evaporador dá a capacidade, K. */
  dtCatalogoK: number;
  altitudeM: number;
  /** Ar que entra na condensadora (°C). */
  tAmbCondC: number;
  /** Condensação − ar de entrada (K). */
  ctoaK: number;
  fluido: string;
  /** Potência elétrica do compressor no ponto (kW), se souber. */
  wElet_kW?: number;
}

export interface CandidatoCompressor { c: Compressor; razao: number; condicao: string }
/** Trabalha na faixa pedida, mas o catálogo só tem a capacidade em outra: não se compara com a carga. */
export interface CompressorSemCapacidade { c: Compressor; faixa: Aplicacao; condicao: string }

export interface ResultadoSelecao {
  ok: boolean;
  tEvap_C: number;
  tCond_C: number;
  classe: ReturnType<typeof classeEvaporador>;
  fAlt: number;
  fAmb: number;
  evaporador: { capCatalogo_kW: number; memoria: string[] };
  compressor: {
    min_kW: number; max_kW: number; aplicacao: Aplicacao; candidatos: CandidatoCompressor[];
    semCapacidadeNaFaixa: CompressorSemCapacidade[]; memoria: string[];
  };
  condensador: { fator: number; thr_kW: number; capCatalogo_kW: number; memoria: string[] };
  avisos: Aviso[];
}

/** Aplicação do compressor pela T de evaporação: HBP acima de 0 °C, MBP de −15 a 0 °C, LBP abaixo. */
export const aplicacaoPorEvaporacao = (tEvap: number): Aplicacao => (tEvap >= 0 ? 'HBP' : tEvap >= -15 ? 'MBP' : 'LBP');

export function selecionar(e: EntradaSelecao, lista: readonly Compressor[] = CATALOGO_COMPRESSORES.compressores): ResultadoSelecao {
  const avisos: Aviso[] = [];
  const q = e.qReq_kW;
  const tEvap = e.ti_C - e.dtProjetoK;
  const tCond = e.tAmbCondC + e.ctoaK;
  const classe = classeEvaporador(e.dtProjetoK);
  const fAlt = fatorAltitude(e.altitudeM);
  const fAmb = fracaoAmbiente(e.tAmbCondC);

  if (!finito(e.dtProjetoK) || e.dtProjetoK <= 0) avisos.push(erro('dt_proj', 'DT de projeto deve ser maior que 0.'));
  if (!finito(e.dtCatalogoK) || e.dtCatalogoK <= 0) avisos.push(erro('dt_cat', 'DT do catálogo deve ser maior que 0.'));
  if (!Number.isFinite(fAlt)) avisos.push(erro('altitude', 'Acima de 2.134 m de altitude: consulte o fabricante.'));
  if (!Number.isFinite(fAmb)) avisos.push(erro('amb_cond', 'Ar na condensadora acima de 43 °C: fora do limite. Mude a condensadora de lugar.'));
  else if (e.tAmbCondC > 35) avisos.push(aviso('amb_cond_alto', `Ar na condensadora a ${fmt(e.tAmbCondC, 1)} °C: o ideal é até 35 °C.`));
  if (e.perfil === 'adega' && classe && classe.classe !== 3)
    avisos.push(aviso('dt_classe', `DT de ${fmt(e.dtProjetoK, 1)} K é classe ${classe.classe} (UR ${classe.ur}). Adega pede classe 3: DT de 7 a 9 K.`));

  const fThr = fatorTHR(tEvap);
  if (!Number.isFinite(fThr)) avisos.push(erro('thr_faixa', 'Evaporação fora de −34,4 a +10 °C: sem fator de rejeição de calor.'));

  // Evaporador: sem degelo na adega (off-cycle), redução 0.
  const capEvap = q * (e.dtCatalogoK / e.dtProjetoK) * fAlt;
  const memEvap = [
    `T evaporação = ${fmt(e.ti_C, 1)} − ${fmt(e.dtProjetoK, 1)} = ${fmt(tEvap, 1)} °C`,
    calculada(capEvap) ? `Capacidade no catálogo = ${fmt(q, 3)} kW × (${fmt(e.dtCatalogoK, 1)} / ${fmt(e.dtProjetoK, 1)}) × ${fmt(fAlt, 3)} (altitude) = ${fmt(capEvap, 3)} kW` : SEM_CAPACIDADE,
  ];

  // Compressor: capacidade no ponto (T_evap, T_cond).
  const [mMin, mMax] = faixaMargem(e.perfil);
  const aplic = aplicacaoPorEvaporacao(tEvap);
  const memComp = [
    `Capacidade no ponto (evaporação ${fmt(tEvap, 1)} °C, condensação ${fmt(tCond, 1)} °C): de ${fmt(q * mMin, 3)} a ${fmt(q * mMax, 3)} kW (q_req × ${fmt(mMin, 2)} a ${fmt(mMax, 2)})`,
    `Condensação = ${fmt(e.tAmbCondC, 1)} °C (ar) + ${fmt(e.ctoaK, 1)} K = ${fmt(tCond, 1)} °C`,
  ];
  // capacidade_W vale na condição da primeira aplicação do item; nas outras faixas o catálogo não tem o número.
  const { condicoesCapacidade } = CATALOGO_COMPRESSORES;
  const daFaixa = lista.filter((c) => c.fluido === e.fluido && c.aplicacao.includes(aplic));
  const semCapacidadeNaFaixa = daFaixa
    .filter((c) => c.aplicacao[0] !== aplic)
    .map((c) => ({ c, faixa: c.aplicacao[0], condicao: condicoesCapacidade[c.aplicacao[0]] }));
  const candidatos = daFaixa
    .filter((c) => c.aplicacao[0] === aplic)
    .map((c) => ({ c, razao: c.capacidade_W / 1000 / q, condicao: condicoesCapacidade[aplic] }))
    .filter((x) => x.razao >= 1)
    .sort((a, b) => a.razao - b.razao)
    .slice(0, 3);

  // Condensador.
  const thrFator = q * fThr;
  const thrElet = e.wElet_kW !== undefined && finito(e.wElet_kW) ? q + e.wElet_kW : NaN;
  const thr = Number.isFinite(thrElet) ? Math.max(thrFator, thrElet) : thrFator;
  const memCond = [calculada(thrFator) ? `THR = ${fmt(q, 3)} kW × ${fmt(fThr, 3)} (fator na evaporação de ${fmt(tEvap, 1)} °C) = ${fmt(thrFator, 3)} kW`
    : `THR pelo fator: não calculado (evaporação de ${fmt(tEvap, 1)} °C fora da tabela).`];
  if (Number.isFinite(thrElet)) {
    memCond.push(`Com a potência elétrica: ${fmt(q, 3)} + ${fmt(e.wElet_kW!, 3)} = ${fmt(thrElet, 3)} kW${calculada(thr) ? `; vale o maior: ${fmt(thr, 3)} kW` : ' (sem o fator, o app não fecha o condensador)'}`);
    if (Math.abs(thrElet - thrFator) / thrFator > 0.1) avisos.push(aviso('thr_diverge', 'O THR pelo fator e pela potência elétrica diferem mais de 10%: confira a potência do compressor.'));
  } else avisos.push(aviso('thr_fator', 'Fator de rejeição a conferir (pode subdimensionar o condensador). Informe a potência elétrica do compressor para conferir.'));
  if (Math.abs(tCond - 43) > 1) avisos.push(aviso('thr_43', `O fator de rejeição é de condensação a 43 °C; aqui a condensação fica em ${fmt(tCond, 1)} °C.`));
  const capCond = (thr * fAlt) / fAmb;
  memCond.push(calculada(capCond) ? `Capacidade no catálogo (ar a 27 °C) = ${fmt(thr, 3)} × ${fmt(fAlt, 3)} (altitude) / ${fmt(fAmb, 3)} (ar a ${fmt(e.tAmbCondC, 1)} °C) = ${fmt(capCond, 3)} kW` : SEM_CAPACIDADE);
  if (e.fluido !== 'R-404A') avisos.push(aviso('derating_ref', 'A perda pela temperatura do ar é de referência R-404A.'));

  const ok = !avisos.some((a) => a.nivel === 'erro');
  return {
    ok, tEvap_C: tEvap, tCond_C: tCond, classe, fAlt, fAmb,
    evaporador: { capCatalogo_kW: capEvap, memoria: memEvap },
    compressor: { min_kW: q * mMin, max_kW: q * mMax, aplicacao: aplic, candidatos, semCapacidadeNaFaixa, memoria: memComp },
    condensador: { fator: fThr, thr_kW: thr, capCatalogo_kW: capCond, memoria: memCond },
    avisos,
  };
}
