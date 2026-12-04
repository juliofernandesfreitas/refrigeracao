/**
 * Leitura do visor do manifold digital (foto) → campos do diagnóstico.
 * Feito a partir do HULTER: em cima TL (pinça da baixa), fluido e TH (pinça da alta);
 * no meio Ev/Co (saturação) ou SH/SC; embaixo pressão de baixa e de alta.
 * A linha do meio não é copiada: serve para conferir se a foto foi lida certo.
 */
import { FLUIDOS, temperaturaSaturacao } from '../core/saturacao';
import { P_ATM_NIVEL_MAR, UNIDADES, type UnidadePressao } from '../core/unidades';

export type TipoMeio = 'ev_co' | 'sh_sc' | 'outro';

export interface LeituraVisor {
  /** Fluido como aparece no visor, ex. "R134a". */
  fluido: string | null;
  /** Unidade da pressão no visor (o Hulter usa psi relativo). */
  unidade: UnidadePressao | null;
  pBaixa: number | null;
  pAlta: number | null;
  /** Pinça da baixa (TL) e da alta (TH), em °C. */
  tl: number | null;
  th: number | null;
  meio: { tipo: TipoMeio; esquerda: number | null; direita: number | null };
}

/** Tolerância da conferência (K): o visor arredonda e pode usar outra pressão atmosférica. */
const TOLERANCIA = 1.5;

const limpar = (s: string) => s.toUpperCase().replace(/[\s\-_.]/g, '');

/** Acha o fluido do app pelo texto do visor ("R134a", "r-134A", "134a"). */
export function idDoFluido(texto: string | null | undefined): string | null {
  if (!texto) return null;
  let t = limpar(texto);
  if (!t.startsWith('R')) t = `R${t}`;
  const achar = (x: string) => FLUIDOS.find((f) => limpar(f.id) === x)?.id ?? null;
  // No visor de 7 segmentos o "a" minúsculo às vezes vira "8".
  return achar(t) ?? (t.endsWith('8') ? achar(`${t.slice(0, -1)}A`) : null);
}

function kPa(u: UnidadePressao): number {
  return UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;
}

/** Temperatura de saturação para a pressão do visor (atmosfera padrão, como o próprio manifold). */
function tsat(fluidoId: string, p: number, unidade: UnidadePressao, lado: 'orvalho' | 'bolha'): number | null {
  return temperaturaSaturacao(fluidoId, p * kPa(unidade) + P_ATM_NIVEL_MAR, lado);
}

export interface Conferencia {
  /** true quando os números do meio batem com as pressões e pinças lidas. */
  conferida: boolean;
  avisos: string[];
}

const f1 = (v: number) => v.toFixed(1).replace('.', ',');

/** Confere a leitura usando a linha do meio do visor (saturação ou SH/SC). */
export function conferir(l: LeituraVisor, fluidoId: string): Conferencia {
  const u = l.unidade ?? 'psig';
  const avisos: string[] = [];
  let conferidos = 0;
  const comparar = (nome: string, visor: number | null, calculado: number | null) => {
    if (visor === null || calculado === null) return;
    conferidos++;
    if (Math.abs(visor - calculado) > TOLERANCIA) {
      avisos.push(`${nome}: o visor mostra ${f1(visor)} °C, mas pelas pressões lidas daria ${f1(calculado)} °C. Confira os números.`);
    }
  };
  const evap = l.pBaixa === null ? null : tsat(fluidoId, l.pBaixa, u, 'orvalho');
  const cond = l.pAlta === null ? null : tsat(fluidoId, l.pAlta, u, 'bolha');
  if (l.meio.tipo === 'ev_co') {
    comparar('Evaporação (Ev)', l.meio.esquerda, evap);
    comparar('Condensação (Co)', l.meio.direita, cond);
  } else if (l.meio.tipo === 'sh_sc') {
    comparar('Superaquecimento (SH)', l.meio.esquerda, evap !== null && l.tl !== null ? l.tl - evap : null);
    comparar('Sub-resfriamento (SC)', l.meio.direita, cond !== null && l.th !== null ? cond - l.th : null);
  }
  if (l.pBaixa === null) avisos.push('Não deu para ler a pressão de baixa.');
  if (l.pAlta === null) avisos.push('Não deu para ler a pressão de alta.');
  return { conferida: conferidos > 0 && avisos.length === 0, avisos };
}

/** Número no formato dos campos do app (vírgula decimal). */
function texto(v: number, casas: number): string {
  return String(Number(v.toFixed(casas))).replace('.', ',');
}

/** Campos do diagnóstico a preencher, já na unidade de pressão do app. Campos sem leitura ficam de fora. */
export function camposDaLeitura(l: LeituraVisor, unidadeApp: UnidadePressao): Record<string, string> {
  const u = l.unidade ?? 'psig';
  const converter = (p: number) => texto((p * kPa(u)) / kPa(unidadeApp), unidadeApp === 'kPa' ? 0 : unidadeApp === 'psig' ? 1 : 2);
  const c: Record<string, string> = {};
  if (l.pBaixa !== null) c.pBaixa = converter(l.pBaixa);
  if (l.pAlta !== null) c.pAlta = converter(l.pAlta);
  if (l.tl !== null) c.tSuccao = texto(l.tl, 1);
  if (l.th !== null) c.tLiquido = texto(l.th, 1);
  return c;
}

const numeroOuNulo = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/** Confere o formato da resposta do leitor (servidor) antes de usar. */
export function lerResposta(x: unknown): LeituraVisor | null {
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Record<string, unknown>;
  const m = (typeof o.meio === 'object' && o.meio !== null ? o.meio : {}) as Record<string, unknown>;
  const unidades: UnidadePressao[] = ['psig', 'bar', 'kPa', 'kgfcm2'];
  const tipo: TipoMeio = m.tipo === 'ev_co' || m.tipo === 'sh_sc' ? m.tipo : 'outro';
  return {
    fluido: typeof o.fluido === 'string' && o.fluido ? o.fluido : null,
    unidade: unidades.includes(o.unidade as UnidadePressao) ? (o.unidade as UnidadePressao) : null,
    pBaixa: numeroOuNulo(o.pBaixa),
    pAlta: numeroOuNulo(o.pAlta),
    tl: numeroOuNulo(o.tl),
    th: numeroOuNulo(o.th),
    meio: { tipo, esquerda: numeroOuNulo(m.esquerda), direita: numeroOuNulo(m.direita) },
  };
}
