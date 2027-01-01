/** Carga térmica do simulador da câmara fria. Só monta a entrada: todas as contas são de src/core, sem mudança. */
import { estadoAr, type EstadoAr } from '../core/cargaTermica/psicrometria';
import { calcularTransmissao, type Superficie, type ResistenciaSuperficial } from '../core/cargaTermica/transmissao';
import { infiltracaoTrocas } from '../core/cargaTermica/infiltracao';
import { calcularFechamento } from '../core/cargaTermica/fechamento';
import { PERFIS_CAMARA, capacidadeMinimaEvaporador } from '../core/cargaTermica/degelo';
import { siebel } from '../core/cargaTermica/produto';
import { produtoPorId, resolverPropriedades, CATALOGO } from '../core/cargaTermica/catalogo';
import { selecionar } from '../core/selecao';
import { escolherMotor } from './equipamentos';

export interface Item { id: string; nome: string; kg: number; te: number; parte: number }
export interface Entrada {
  dim: { c: number; l: number; a: number }; itens: Item[]; dt: number;
  ti: number; urDentro: number; fora: { tbs: number; tbu: number; alt: number }; painelMm: number; horas: number;
}
/** Água, refrigerante e suco não estão no catálogo: entram como água pura, que pede mais frio por kg que os outros dois (lado seguro). */
const COMO_AGUA = { ...siebel(1), tf_C: 0, podeCongelar: false };
const categoria = (id: string) => (id === 'agua' ? 'bebidas' : produtoPorId(id)!.categoria);
/** Quanto cabe (kg) num volume. */
export const estoqueMaximo = (id: string, volume: number) => (volume / CATALOGO.volumeBrutoPorCategoria_m3_t[categoria(id)]!) * 1000;
export const LED_W_M2 = 6, LED_H = 8, PESSOAS = 1, PESSOAS_H = 2, FS = 0.1, CTOA = (ti: number) => (ti > 0 ? 11 : 8);
export function calcular(e: Entrada) {
  const { c, l, a } = e.dim, V = c * l * a;
  let dentro: EstadoAr, fora: EstadoAr;
  try {
    dentro = estadoAr({ tbsC: e.ti, umidade: { tipo: 'UR', urPct: e.urDentro }, altitudeM: e.fora.alt });
    fora = estadoAr({ tbsC: e.fora.tbs, umidade: { tipo: 'TBU', tbuC: e.fora.tbu }, altitudeM: e.fora.alt });
  } catch (x) {
    return { ok: false as const, erros: [(x as Error).message], avisos: [] as string[], V };
  }
  const sup = (id: string, nome: string, areaM2: number, resistencia: ResistenciaSuperficial, teC: number): Superficie =>
    ({ id, nome, areaM2, teC, deltaSolarK: 0, construcao: { tipo: 'camadas', camadas: [{ materialId: 'PUR', espessuraM: e.painelMm / 1000 }], resistencia, pontesTermicas: true } });
  const tr = calcularTransmissao([
    sup('paredes', 'Paredes', 2 * (c + l) * a, 'parede-externa', e.fora.tbs), sup('teto', 'Teto', c * l, 'teto-descendente', e.fora.tbs), sup('piso', 'Piso', c * l, 'piso-ascendente', e.fora.tbu),
  ], e.ti);
  const inf = infiltracaoTrocas({ volumeM3: V, uso: 'normal', fora, dentro });
  const perfil = e.ti > 0 ? 'resfriado_natural' as const : 'congelado' as const;
  const pr = e.itens.map((i) => ({ i, ...(i.id === 'agua' ? { props: COMO_AGUA, avisos: [] } : resolverPropriedades({ produtoId: i.id })) })), avisos = pr.flatMap((x) => x.avisos);
  const f = calcularFechamento({
    perfil, ti_C: e.ti, FS, Q1_kJ_dia: tr.parcela, Q2_kJ_dia: inf.parcela,
    produtos: pr.filter((x) => x.props).map(({ i, props }) => ({ nome: i.nome, props: props!, m_kg: i.kg, t1_C: i.te, tFinal_C: e.ti, n_h: 24 })),
    respiracao: e.ti > 0 ? e.itens.filter((i) => i.id !== 'agua' && produtoPorId(i.id)!.respiracao).map((i) => ({ nome: i.nome, mEstoque_kg: estoqueMaximo(i.id, V * i.parte), pontos: produtoPorId(i.id)!.respiracao!.pontos })) : [],
    internas: { pessoas: { modelo: 'camara', n: PESSOAS, h: PESSOAS_H }, iluminacao: { tipo: 'led', W_m2: LED_W_M2, area_m2: c * l, h: LED_H } },
    ventiladores: { modo: 'estimado' }, degelo: { abordagem: 'implicita', tOp_h: e.horas },
  });
  const erros = [...avisos, ...f.avisos].filter((x) => x.nivel === 'erro').map((x) => x.texto);
  if (!f.ok || f.qReq_kW === null || erros.length) return { ok: false as const, erros: erros.length ? erros : ['Confira os números.'], avisos: [] as string[], V };
  const s = selecionar({ qReq_kW: f.qReq_kW, perfil, ti_C: e.ti, dtProjetoK: e.dt, dtCatalogoK: e.dt, altitudeM: e.fora.alt, tAmbCondC: e.fora.tbs, ctoaK: CTOA(e.ti), fluido: 'R-404A' }, []);
  // Acima de 2.134 m não há fator de altitude (NaN): sem capacidade de evaporadora nem calor a rejeitar.
  const semAltitude = capacidadeMinimaEvaporador(f.qReq_kW, perfil === 'congelado' ? 'eletrico' : 'off_cycle') * 1000;
  const existe = (w: number) => (Number.isFinite(w) ? w : null);
  return {
    motor: escolherMotor(s.compressor.min_kW * 1000, s.tEvap_C, s.tCond_C, perfil === 'congelado'),
    ok: true as const, erros: [] as string[], V, perfil, tOp: PERFIS_CAMARA[perfil].tOp, qW: f.qReq_kW * 1000, totalKJ: f.Q24h_kJ_dia,
    parcelas: f.parcelas.map((x) => ({ id: x.id, nome: x.nome, kJ: x.kJ_dia })), evap: s.tEvap_C, cond: s.tCond_C, aplicacao: s.compressor.aplicacao,
    motorMin: s.compressor.min_kW * 1000, motorMax: s.compressor.max_kW * 1000,
    rejeicao: Number.isFinite(s.fAlt) ? existe(s.condensador.thr_kW * 1000) : null,
    evaporadora: existe(semAltitude * s.fAlt),
    // Só para ter o que desenhar quando não há capacidade: sem a correção de altitude, é menor que a necessária.
    evaporadoraDesenho: existe(semAltitude * s.fAlt) ?? semAltitude,
    selOk: s.ok, avisos: [...f.avisos, ...s.avisos].map((x) => x.codigo + ': ' + x.texto),
  };
}
