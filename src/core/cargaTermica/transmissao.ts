/**
 * Transmissão pelas paredes, teto, piso e vidros (Q_1). Ficha F-002, Bloco 4, seção 5.
 * U = f_pt / (R_si + Σ x/λ + R_se); q = U·A·(t_e − t_i + Δt_solar); Q [kJ/24 h] = 86,4·q.
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';

export type MaterialId =
  | 'PIR' | 'PUR' | 'XPS' | 'EPS' | 'LA_ROCHA'
  | 'CONCRETO' | 'ARGAMASSA' | 'TIJOLO_CERAMICO' | 'DRYWALL' | 'MADEIRA' | 'VIDRO';

/** λ de projeto (W/(m·K)), Bloco 4. Tijolo cerâmico 0,80 = meio da faixa 0,70–0,90 (P11, a confirmar). */
export const MATERIAIS: Record<MaterialId, { nome: string; lambda: number; isolante: boolean }> = {
  PIR: { nome: 'PIR', lambda: 0.021, isolante: true },
  PUR: { nome: 'PUR (poliuretano)', lambda: 0.023, isolante: true },
  XPS: { nome: 'XPS (poliestireno extrudado)', lambda: 0.032, isolante: true },
  EPS: { nome: 'EPS (isopor)', lambda: 0.036, isolante: true },
  LA_ROCHA: { nome: 'Lã de rocha', lambda: 0.04, isolante: true },
  CONCRETO: { nome: 'Concreto', lambda: 1.75, isolante: false },
  ARGAMASSA: { nome: 'Argamassa', lambda: 1.15, isolante: false },
  TIJOLO_CERAMICO: { nome: 'Tijolo cerâmico', lambda: 0.8, isolante: false },
  DRYWALL: { nome: 'Drywall', lambda: 0.35, isolante: false },
  MADEIRA: { nome: 'Madeira', lambda: 0.15, isolante: false },
  VIDRO: { nome: 'Vidro comum', lambda: 1.0, isolante: false },
};

export interface Camada { materialId: MaterialId; espessuraM: number; lambdaWmK?: number }

/**
 * Resistências superficiais (m²·K/W), NBR 15220-2. As três primeiras e o piso vêm do Bloco 4
 * (piso com R_se 0 proposto, P10). Teto com ambiente interno em cima (0,17 + 0,17) segue a mesma
 * norma (as duas faces são internas, fluxo descendente), assim como o piso com ambiente embaixo
 * (0,10 + 0,10, fluxo ascendente): a conferir.
 */
export const RESISTENCIAS: Record<ResistenciaSuperficial, { rsi: number; rse: number; nome: string }> = {
  'parede-externa': { rsi: 0.13, rse: 0.04, nome: 'parede externa' },
  'divisoria-interna': { rsi: 0.13, rse: 0.13, nome: 'divisória interna' },
  'teto-descendente': { rsi: 0.17, rse: 0.04, nome: 'teto com a rua em cima' },
  'teto-interno': { rsi: 0.17, rse: 0.17, nome: 'teto com ambiente em cima' },
  'piso-ascendente': { rsi: 0.1, rse: 0, nome: 'piso sobre o solo' },
  'piso-interno': { rsi: 0.1, rse: 0.1, nome: 'piso com ambiente embaixo' },
};
export type ResistenciaSuperficial = 'parede-externa' | 'divisoria-interna' | 'teto-descendente' | 'teto-interno' | 'piso-ascendente' | 'piso-interno';

export type CorSuperficie = 'clara' | 'media' | 'escura';
export type Orientacao = 'N' | 'L' | 'O' | 'S' | 'telhado';

/** Δt solar (K), Hemisfério Sul. Onde há faixa, o lado seguro (P12): clara L/O 3, N 2; telhado média 9. */
export const DELTA_SOLAR: Record<CorSuperficie, Record<Orientacao, number>> = {
  clara: { L: 3, N: 2, O: 3, S: 0, telhado: 5 },
  media: { L: 4, N: 3, O: 4, S: 0, telhado: 9 },
  escura: { L: 5, N: 3, O: 5, S: 0, telhado: 11 },
};

export type TipoVidro = 'monolitico' | 'laminado' | 'duplo_ar' | 'duplo_argonio' | 'lowe_ar' | 'lowe_argonio' | 'triplo_lowe_argonio';

/** U de centro de vidro (W/(m²·K)), F-007 seção 1.5. Do mais fraco ao melhor. */
export const VIDROS: { id: TipoVidro; nome: string; u: number }[] = [
  { id: 'monolitico', nome: 'Monolítico (comum)', u: 5.7 },
  { id: 'laminado', nome: 'Laminado', u: 5.5 },
  { id: 'duplo_ar', nome: 'Duplo claro, ar', u: 2.8 },
  { id: 'duplo_argonio', nome: 'Duplo claro, argônio', u: 2.6 },
  { id: 'lowe_ar', nome: 'Duplo Low-E, ar', u: 1.7 },
  { id: 'lowe_argonio', nome: 'Duplo Low-E, argônio', u: 1.2 },
  { id: 'triplo_lowe_argonio', nome: 'Triplo Low-E, argônio', u: 0.7 },
];
export const vidro = (id: TipoVidro) => VIDROS.find((v) => v.id === id)!;

export const F_PONTES_TERMICAS = 1.15;

export type Construcao =
  | { tipo: 'camadas'; camadas: Camada[]; resistencia: ResistenciaSuperficial; pontesTermicas: boolean }
  | { tipo: 'u-manual'; uWm2K: number }
  | { tipo: 'vidro'; vidro: TipoVidro };

export interface Superficie {
  id: string;
  nome: string;
  areaM2: number;
  construcao: Construcao;
  /** Temperatura do ar (ou do solo) do outro lado (°C). */
  teC: number;
  deltaSolarK: number;
}

export interface ResultadoSuperficie {
  id: string;
  nome: string;
  uWm2K: number;
  areaM2: number;
  teC: number;
  deltaSolarK: number;
  /** W, já sem valor negativo (ver aviso). */
  qW: number;
  /** W antes de zerar o negativo. */
  qBrutoW: number;
  memoria: string[];
  avisos: Aviso[];
}

export function uDaConstrucao(c: Construcao): { u: number; memoria: string; avisos: Aviso[] } {
  if (c.tipo === 'u-manual') {
    if (!finito(c.uWm2K) || c.uWm2K <= 0) return { u: NaN, memoria: '', avisos: [erro('u_manual', 'U informado deve ser maior que 0.')] };
    return { u: c.uWm2K, memoria: `U informado ${fmt(c.uWm2K, 3)} W/(m²·K)`, avisos: [] };
  }
  if (c.tipo === 'vidro') {
    const v = vidro(c.vidro);
    return { u: v.u, memoria: `Vidro ${v.nome.toLowerCase()}: U ${fmt(v.u, 1)} W/(m²·K) (centro do vidro)`, avisos: [] };
  }
  const avisos: Aviso[] = [];
  const r = RESISTENCIAS[c.resistencia];
  let soma = 0;
  const partes: string[] = [];
  for (const k of c.camadas) {
    const lam = k.lambdaWmK ?? MATERIAIS[k.materialId].lambda;
    if (!finito(k.espessuraM) || k.espessuraM < 0) avisos.push(erro('camada_x', `${MATERIAIS[k.materialId].nome}: espessura deve ser ≥ 0.`));
    if (!finito(lam) || lam <= 0) avisos.push(erro('camada_lambda', `${MATERIAIS[k.materialId].nome}: λ deve ser maior que 0.`));
    soma += k.espessuraM / lam;
    partes.push(`${fmt(k.espessuraM, 3)}/${fmt(lam, 3)}`);
  }
  if (temErro(avisos)) return { u: NaN, memoria: '', avisos };
  const f = c.pontesTermicas ? F_PONTES_TERMICAS : 1;
  const rt = r.rsi + soma + r.rse;
  const u = f / rt;
  const memoria = `U = ${fmt(f)} / (${fmt(r.rsi, 2)} + ${partes.join(' + ') || '0'} + ${fmt(r.rse, 2)}) = ${fmt(u, 3)} W/(m²·K)`;
  return { u, memoria, avisos };
}

export function calcularSuperficie(s: Superficie, tiC: number): ResultadoSuperficie {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  if (!finito(s.areaM2) || s.areaM2 < 0) avisos.push(erro('sup_area', `${s.nome}: área deve ser ≥ 0.`));
  if (!finito(s.teC)) avisos.push(erro('sup_te', `${s.nome}: falta a temperatura do outro lado.`));
  if (!finito(s.deltaSolarK) || s.deltaSolarK < 0) avisos.push(erro('sup_solar', `${s.nome}: Δt solar deve ser ≥ 0.`));
  const u = uDaConstrucao(s.construcao);
  avisos.push(...u.avisos);
  const base = { id: s.id, nome: s.nome, uWm2K: u.u, areaM2: s.areaM2, teC: s.teC, deltaSolarK: s.deltaSolarK };
  if (temErro(avisos)) return { ...base, qW: NaN, qBrutoW: NaN, memoria, avisos };
  memoria.push(u.memoria);
  const dt = s.teC - tiC + s.deltaSolarK;
  const q = u.u * s.areaM2 * dt;
  memoria.push(`q = ${fmt(u.u, 3)} × ${fmt(s.areaM2, 2)} m² × (${fmt(s.teC, 1)} − ${fmt(tiC, 1)}${s.deltaSolarK ? ` + ${fmt(s.deltaSolarK, 1)}` : ''}) = ${fmt(q, 1)} W`);
  let qW = q;
  if (q < 0) {
    qW = 0;
    avisos.push(aviso('sup_negativa', `${s.nome}: o outro lado está mais frio que a adega (${fmt(q, 0)} W saindo). Considerado 0 (lado seguro).`));
  }
  return { ...base, qW, qBrutoW: q, memoria, avisos };
}

export interface ResultadoTransmissao {
  parcela: ResultadoParcela;
  superficies: ResultadoSuperficie[];
  /** Σ U·A (W/K), para a inércia. */
  uaWK: number;
}

export function calcularTransmissao(sups: Superficie[], tiC: number): ResultadoTransmissao {
  const r = sups.map((s) => calcularSuperficie(s, tiC));
  const avisos = r.flatMap((x) => x.avisos);
  const qW = r.reduce((a, x) => a + x.qW, 0);
  const ua = r.reduce((a, x) => a + x.uWm2K * x.areaM2, 0);
  const memoria = r.filter((x) => x.areaM2 > 0).map((x) => `${x.nome}: ${fmt(x.qW, 1)} W`);
  memoria.push(`Q₁ = 86,4 × ${fmt(qW, 1)} W = ${fmt(qW * 86.4, 0)} kJ/dia`);
  return {
    parcela: { id: 'transmissao', nome: 'Transmissão (paredes, teto, piso e vidros)', kJ_dia: temErro(avisos) ? NaN : qW * 86.4, memoria, avisos },
    superficies: r,
    uaWK: ua,
  };
}
