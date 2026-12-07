/** Tabelas de saturação (bolha e orvalho) geradas pelo CoolProp. */
import dados from '../data/saturacao.json';
import { manometricaParaAbsoluta, type UnidadePressao } from './unidades';

export type Lado = 'bolha' | 'orvalho';

export interface Fluido {
  id: string;
  rotulo: string;
  classe: string;
  tipo: 'puro' | 'mistura';
  tcrit: number | null;
  estimados: number[];
  bolha: (number | null)[];
  orvalho: (number | null)[];
}

const TMIN: number = dados.tmin;
export const FLUIDOS: Fluido[] = dados.fluidos as Fluido[];
export const FONTE_TABELAS: string = dados.fonte;

export function fluido(id: string): Fluido {
  const f = FLUIDOS.find((x) => x.id === id);
  if (!f) throw new Error(`Fluido desconhecido: ${id}`);
  return f;
}

/** Glide aproximado (K) a uma temperatura. */
export function glide(id: string, tC: number): number {
  const pb = pressaoSaturacao(id, tC, 'bolha');
  if (pb === null) return 0;
  const to = temperaturaSaturacao(id, pb, 'orvalho');
  return to === null ? 0 : Math.max(0, to - tC);
}

/** Pressão de saturação absoluta (kPa) na temperatura tC, interpolando ln(P) contra 1/T. */
export function pressaoSaturacao(id: string, tC: number, lado: Lado): number | null {
  const tab = fluido(id)[lado];
  const i = Math.floor(tC - TMIN);
  if (i < 0 || i + 1 >= tab.length) return null;
  const a = tab[i], b = tab[i + 1];
  if (a == null || b == null) return null;
  const x = (1 / (tC + 273.15) - 1 / (TMIN + i + 273.15)) / (1 / (TMIN + i + 1 + 273.15) - 1 / (TMIN + i + 273.15));
  return Math.exp(Math.log(a) + x * (Math.log(b) - Math.log(a)));
}

export interface ResultadoTsat {
  t: number | null;
  /** 'abaixo' ou 'acima' quando a pressão está fora da tabela. */
  fora?: 'abaixo' | 'acima';
}

/** Temperatura de saturação (°C) para pressão absoluta pKPa. */
export function temperaturaSaturacao(id: string, pKPa: number, lado: Lado): number | null {
  return temperaturaSaturacaoDetalhada(id, pKPa, lado).t;
}

export function temperaturaSaturacaoDetalhada(id: string, pKPa: number, lado: Lado): ResultadoTsat {
  const tab = fluido(id)[lado];
  if (!(pKPa > 0)) return { t: null, fora: 'abaixo' };
  let ultimo: number | null = null, iUltimo = 0;
  for (let i = 0; i + 1 < tab.length; i++) {
    const a = tab[i], b = tab[i + 1];
    if (a == null || b == null) continue;
    ultimo = b; iUltimo = i + 1;
    if (i === 0 && pKPa < a) return { t: null, fora: 'abaixo' };
    if (pKPa >= a && pKPa <= b) {
      const x = (Math.log(pKPa) - Math.log(a)) / (Math.log(b) - Math.log(a));
      const invT = 1 / (TMIN + i + 273.15) + x * (1 / (TMIN + i + 1 + 273.15) - 1 / (TMIN + i + 273.15));
      return { t: 1 / invT - 273.15 };
    }
  }
  // Tolerância de 0,2% no topo da tabela (arredondamento perto do ponto crítico).
  if (ultimo !== null && pKPa <= ultimo * 1.002) return { t: TMIN + iUltimo };
  if (ultimo !== null && pKPa > ultimo) return { t: null, fora: 'acima' };
  return { t: null, fora: 'abaixo' };
}

/** Limites de temperatura válidos da tabela do fluido. */
export function faixaTabela(id: string): { tmin: number; tmax: number } {
  const tab = fluido(id).bolha;
  let tmax = TMIN;
  tab.forEach((v, i) => { if (v != null) tmax = TMIN + i; });
  return { tmin: TMIN, tmax };
}

export interface SatCampo {
  /** vazio/inválido/fora: a tela não mostra temperatura (e não mostra erro enquanto o técnico digita). */
  estado: 'vazio' | 'invalido' | 'fora' | 'ok';
  t?: number;
  fora?: 'abaixo' | 'acima';
}

/**
 * Temperatura de saturação (°C) para o texto digitado no campo de pressão do manômetro.
 * Mesma conta do Diagnóstico e da aba P×T: converte para absoluta (unidade + altitude) e usa a tabela do fluido.
 * Nunca lança erro: texto incompleto, fluido desconhecido e pressão fora da tabela viram um estado.
 */
export function satDoCampo(fluidoId: string, texto: string, unidade: UnidadePressao, altitudeM: number, lado: Lado): SatCampo {
  const s = texto.trim().replace(',', '.');
  if (s === '' || s === '-' || s === '.') return { estado: 'vazio' };
  const n = Number(s);
  if (!Number.isFinite(n)) return { estado: 'invalido' };
  if (!FLUIDOS.some((f) => f.id === fluidoId)) return { estado: 'vazio' };
  const r = temperaturaSaturacaoDetalhada(fluidoId, manometricaParaAbsoluta(n, unidade, altitudeM), lado);
  if (r.t === null) return { estado: 'fora', fora: r.fora };
  return { estado: 'ok', t: r.t };
}
