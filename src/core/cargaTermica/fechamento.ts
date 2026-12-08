/**
 * Fechamento da carga térmica: Q_24h → q_req, com FS aplicado uma vez só (T5),
 * a trava do degelo (T1–T3) e o calor dos ventiladores (T10). Ficha F-002, seção 3.
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';
import { type EntradaProduto, type ResultadoProduto, calcularProduto } from './produto';
import { type EntradaRespiracao, calcularRespiracao } from './respiracao';
import { type EntradaInternas, calcularInternas } from './internas';
import { type Degelo, type PerfilCamara, PERFIS_CAMARA, calcularDegeloExplicito, lerDegelo } from './degelo';

/** Estimativa preliminar do calor dos ventiladores do evaporador: 73,1 W por kW de capacidade. */
export const F_VENTILADOR_ESTIMADO = 0.0731;

/** Trava T10: calor dos ventiladores estimado ou de catálogo, nunca os dois. */
export type Ventiladores =
  | { modo: 'estimado'; h_ligado?: number }
  | { modo: 'catalogo'; P_total_W: number; h_ligado: number };

export type Regime = { tipo: 'diario' } | { tipo: 'lote'; lotesDia: number };

export interface EntradaFechamento {
  perfil: PerfilCamara;
  /** Temperatura interna da câmara (°C). */
  ti_C: number;
  /** Fator de segurança (fração: 0,10 = 10%). */
  FS: number;
  /** Transmissão, kJ por 24 h (valor informado) ou a parcela já calculada com a memória. */
  Q1_kJ_dia: number | ResultadoParcela;
  /** Infiltração, kJ por 24 h (valor informado) ou a parcela já calculada com a memória. */
  Q2_kJ_dia: number | ResultadoParcela;
  /** Outras parcelas já calculadas (ex.: garrafas da adega). Entram na soma como estão. */
  extras?: ResultadoParcela[];
  produtos?: EntradaProduto[];
  respiracao?: EntradaRespiracao[];
  internas?: EntradaInternas;
  ventiladores: Ventiladores;
  degelo: Degelo;
  regime?: Regime;
}

export interface ResultadoFechamento {
  ok: boolean;
  parcelas: ResultadoParcela[];
  Q24h_kJ_dia: number;
  abordagem: 'implicita' | 'explicita' | 'lote';
  /** t_op, horas líquidas ou duração do lote (h). */
  horasDivisor_h: number;
  FS: number;
  qReq_kW: number | null;
  divisaoSensivelLatente?: { S_kW: number; L_kW: number };
  memoria: string[];
  avisos: Aviso[];
}

const informada = (id: string, nome: string, kJ: number): ResultadoParcela => {
  const avisos: Aviso[] = [];
  if (!finito(kJ) || kJ < 0) avisos.push(erro(`${id}_invalida`, `${nome}: informe um valor ≥ 0 (kJ por 24 h).`));
  return { id, nome, kJ_dia: avisos.length ? NaN : kJ, memoria: [`Informada: ${fmt(kJ, 0)} kJ/dia`], avisos };
};

function validarFS(FS: number, perfil: PerfilCamara): Aviso[] {
  const p = PERFIS_CAMARA[perfil];
  if (!finito(FS) || FS < 0) return [erro('fs_invalido', 'Fator de segurança deve ser ≥ 0.')];
  if (FS > p.fsMax)
    return [erro('fs_maximo', perfil === 'adega'
      ? `Adega aceita no máximo ${fmt(p.fsMax * 100, 0)}% de fator de segurança: superdimensionar causa ciclo curto e descontrole de umidade.`
      : `Fator de segurança acima de ${fmt(p.fsMax * 100, 0)}% não é aceito.`)];
  if (FS < p.fs[0] || FS > p.fs[1])
    return [aviso('fs_faixa', `Fator de segurança de ${fmt(FS * 100, 0)}% fora do recomendado para ${p.nome} (${fmt(p.fs[0] * 100, 0)} a ${fmt(p.fs[1] * 100, 0)}%).`)];
  return [];
}

export function calcularFechamento(e: EntradaFechamento): ResultadoFechamento {
  const globais: Aviso[] = [];
  const memoria: string[] = [];
  const perfil = PERFIS_CAMARA[e.perfil];
  const regime: Regime = e.regime ?? { tipo: 'diario' };
  const FS = e.FS;

  if (!perfil) globais.push(erro('perfil', 'Escolha o tipo de câmara.'));
  if (!finito(e.ti_C)) globais.push(erro('ti', 'Informe a temperatura da câmara.'));
  if (perfil) globais.push(...validarFS(FS, e.perfil));

  // Trava T1–T3: lido com as chaves exatas, mesmo quando chega tipado.
  const lido = lerDegelo(e.degelo);
  globais.push(...lido.avisos);
  const degelo = lido.degelo;

  // Pessoas: o modelo tem de bater com o perfil.
  const pessoas = e.internas?.pessoas;
  if (pessoas && e.perfil === 'adega' && pessoas.modelo !== 'adega')
    globais.push(erro('pessoas_modelo', 'Na adega, use a tabela de atividade das pessoas (a fórmula 272 − 6·t vale para câmaras frias).'));
  if (pessoas && e.perfil !== 'adega' && pessoas.modelo === 'adega')
    globais.push(erro('pessoas_modelo', 'A tabela de atividade vale para adegas; em câmara fria use a fórmula 272 − 6·t.'));

  const v = e.ventiladores;
  if (v.modo === 'catalogo' && (!finito(v.P_total_W) || v.P_total_W < 0))
    globais.push(erro('vent_p', 'Potência dos ventiladores deve ser ≥ 0.'));
  if (v.h_ligado !== undefined && (!finito(v.h_ligado) || v.h_ligado < 0 || v.h_ligado > 24))
    globais.push(erro('vent_h', 'Horas de ventilador ligado: de 0 a 24 h.'));

  const ti = e.ti_C;
  const parcelas: ResultadoParcela[] = [
    typeof e.Q1_kJ_dia === 'number' ? informada('transmissao', 'Transmissão (Q_1)', e.Q1_kJ_dia) : e.Q1_kJ_dia,
    typeof e.Q2_kJ_dia === 'number' ? informada('infiltracao', 'Infiltração (Q_2)', e.Q2_kJ_dia) : e.Q2_kJ_dia,
    ...(e.extras ?? []),
  ];
  const produtos: ResultadoProduto[] = (e.produtos ?? []).map((p) => calcularProduto(p, ti));
  parcelas.push(...produtos);
  const resp = (e.respiracao ?? []).map((r) => calcularRespiracao(r, ti));
  parcelas.push(...resp);
  const internas = e.internas ? calcularInternas(e.internas, ti) : [];
  parcelas.push(...internas);

  let abordagem: ResultadoFechamento['abordagem'] = degelo?.abordagem ?? 'implicita';
  let divisor = NaN;
  let tDegeloTotal = 0;
  let q5: ResultadoParcela | null = null;

  if (degelo?.abordagem === 'implicita') {
    if (regime.tipo === 'lote')
      globais.push(erro('lote_implicito', 'No túnel por lote o degelo é programado entre lotes: informe ciclos e duração (abordagem explícita).'));
    else if (!finito(degelo.tOp_h) || degelo.tOp_h < 8 || degelo.tOp_h > 24)
      globais.push(erro('top_invalido', 'Horas de operação (t_op) devem ficar entre 8 e 24 h.'));
    else {
      divisor = degelo.tOp_h;
      const [a, b] = perfil?.tOp ?? [0, 24];
      if (divisor < a || divisor > b)
        globais.push(aviso('top_faixa', `t_op de ${fmt(divisor, 1)} h fora do recomendado para ${perfil.nome} (${a} a ${b} h).`));
    }
  } else if (degelo?.abordagem === 'explicita') {
    const r = calcularDegeloExplicito(degelo, e.perfil);
    q5 = r.parcela;
    parcelas.push(q5);
    divisor = r.tLiq_h;
    tDegeloTotal = degelo.ciclosDia * degelo.tDegelo_h;
  }

  let nLote = NaN;
  if (regime.tipo === 'lote') {
    abordagem = 'lote';
    if (e.perfil !== 'tunel') globais.push(aviso('lote_perfil', 'Regime por lote é próprio de túneis de congelamento.'));
    if (!Number.isInteger(regime.lotesDia) || regime.lotesDia < 1) globais.push(erro('lote_n', 'Lotes por dia: inteiro ≥ 1.'));
    if (produtos.length === 0) globais.push(erro('lote_sem_produto', 'O regime por lote precisa de pelo menos um produto.'));
    nLote = Math.max(...produtos.map((p) => p.n_h));
    if (degelo?.abordagem === 'explicita' && Number.isInteger(regime.lotesDia)) {
      const ocupado = regime.lotesDia * nLote + degelo.ciclosDia * (degelo.tDegelo_h + degelo.tGotejamento_h);
      if (ocupado > 24)
        globais.push(erro('lote_tempo', `Lotes (${regime.lotesDia} × ${fmt(nLote, 1)} h) mais degelos somam ${fmt(ocupado, 1)} h: não cabem em 24 h.`));
    }
    divisor = nLote;
  }

  const todos = (): Aviso[] => [...globais, ...parcelas.flatMap((p) => p.avisos)];
  const falha = (): ResultadoFechamento => ({
    ok: false, parcelas, Q24h_kJ_dia: NaN, abordagem, horasDivisor_h: divisor, FS, qReq_kW: null, memoria, avisos: todos(),
  });
  if (temErro(todos())) return falha();

  const f = v.modo === 'estimado' ? F_VENTILADOR_ESTIMADO : 0;
  const k = 1 + FS;
  let qReq: number;
  let ventParcela: ResultadoParcela;

  if (regime.tipo === 'lote') {
    // q_req = (1+FS)·[Σ Q3,dim/(3600·n) + (Q_1 + Q_2 + resp + Q_4)/86.400 + ventiladores]
    const lotes = regime.lotesDia;
    const qProd = produtos.reduce((s, p) => s + p.q_kW, 0);
    const outras = parcelas.filter((p) => p.id !== 'produto' && p.id !== 'degelo').reduce((s, p) => s + p.kJ_dia, 0);
    const qOutras = outras / 86400;
    const qVentCat = v.modo === 'catalogo' ? v.P_total_W / 1000 : 0;
    const base = qProd + qOutras + qVentCat;
    const den = 1 - k * f;
    qReq = (k * base) / den;
    const qVent = v.modo === 'estimado' ? f * qReq : qVentCat;
    for (const p of produtos) p.kJ_dia = p.dimensionamento_kJ * lotes;
    ventParcela = {
      id: 'ventiladores', nome: v.modo === 'estimado' ? 'Ventiladores (estimado, 73,1 W/kW)' : 'Ventiladores (catálogo)',
      kJ_dia: qVent * 3600 * lotes * nLote,
      memoria: [`${fmt(qVent, 3)} kW durante ${lotes} lote(s) de ${fmt(nLote, 1)} h`], avisos: [],
    };
    memoria.push(`Produto no lote: ${fmt(qProd, 3)} kW; demais cargas: ${fmt(outras, 0)} kJ/dia / 86.400 = ${fmt(qOutras, 3)} kW`);
    if (q5) memoria.push('Degelo entre lotes: Q_5 aparece no total do dia, mas não entra na potência do lote.');
    memoria.push(v.modo === 'estimado'
      ? `q_req = ${fmt(k)} × ${fmt(base, 3)} / (1 − ${fmt(k)} × ${F_VENTILADOR_ESTIMADO}) = ${fmt(qReq, 3)} kW`
      : `q_req = ${fmt(k)} × ${fmt(base, 3)} = ${fmt(qReq, 3)} kW`);
  } else {
    const hv = v.h_ligado ?? (v.modo === 'estimado' ? 24 - tDegeloTotal : 24);
    const vCat = v.modo === 'catalogo' ? (v.P_total_W * hv * 3.6) : 0;
    const E = parcelas.reduce((s, p) => s + p.kJ_dia, 0) + vCat;
    const den = divisor - k * f * hv;
    if (!(den > 0)) {
      globais.push(erro('vent_denominador', 'Calor estimado dos ventiladores maior que as horas de operação: revise t_op e as horas de ventilador.'));
      return falha();
    }
    qReq = (k * E) / (3600 * den);
    const ventKJ = v.modo === 'estimado' ? f * qReq * hv * 3600 : vCat;
    ventParcela = {
      id: 'ventiladores', nome: v.modo === 'estimado' ? 'Ventiladores (estimado, 73,1 W/kW)' : 'Ventiladores (catálogo)',
      kJ_dia: ventKJ,
      memoria: [v.modo === 'estimado'
        ? `0,0731 × ${fmt(qReq, 3)} kW × ${fmt(hv, 1)} h × 3.600 = ${fmt(ventKJ, 0)} kJ/dia (troque pelo valor de catálogo ao escolher o evaporador)`
        : `${fmt(v.P_total_W, 0)} W × ${fmt(hv, 1)} h × 3,6 = ${fmt(ventKJ, 0)} kJ/dia`],
      avisos: [],
    };
    const rot = abordagem === 'implicita' ? 't_op' : 't_líq';
    memoria.push(v.modo === 'estimado'
      ? `q_req = ${fmt(k)} × ${fmt(E, 0)} / [3.600 × (${fmt(divisor, 2)} − ${fmt(k)} × 0,0731 × ${fmt(hv, 1)})] = ${fmt(qReq, 3)} kW`
      : `q_req = ${fmt(k)} × ${fmt(E, 0)} / (3.600 × ${rot} ${fmt(divisor, 2)} h) = ${fmt(qReq, 3)} kW`);
  }
  parcelas.push(ventParcela);

  const Q24h = parcelas.reduce((s, p) => s + p.kJ_dia, 0);
  const L = parcelas.reduce((s, p) => s + (p.latente_kJ_dia ?? 0), 0);
  const res: ResultadoFechamento = {
    ok: true, parcelas, Q24h_kJ_dia: Q24h, abordagem, horasDivisor_h: divisor, FS, qReq_kW: qReq, memoria, avisos: todos(),
  };
  if (e.perfil === 'adega' || L > 0) {
    const L_kW = Q24h > 0 ? (qReq * L) / Q24h : 0;
    res.divisaoSensivelLatente = { S_kW: qReq - L_kW, L_kW };
  }
  return res;
}
