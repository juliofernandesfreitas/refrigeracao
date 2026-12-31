/**
 * Tema Manifold › Medir: as duas colunas (baixa e alta) a partir do que está nas leituras, mesmo incompletas.
 * Com as quatro leituras valem os números do Resultado; antes disso, cada lado já mostra o que dá para calcular.
 */
import { classificar, faixaSA, type Estado } from '../../core/diagnostico';
import type { Faixa, Perfil } from '../../core/perfis';
import { satDoCampo, type SatCampo } from '../../core/saturacao';
import type { Config } from '../config';
import { lerNumero } from '../campos';
import type { Campos, calcularResultado } from '../leituras';

export interface LadoMedido {
  /** Evaporação (baixa) ou condensação (alta) na pressão digitada. */
  sat: SatCampo;
  rotulo: string;
  /** Superaquecimento (baixa) ou sub-resfriamento (alta), em K. */
  delta: number | null;
  estado: Estado | null;
  faixa: Faixa | null;
  /** O técnico marcou a leitura como duvidosa: aparece, mas não entra na conta das hipóteses. */
  duvidosa: boolean;
}

type Resultado = ReturnType<typeof calcularResultado>;

export function ladosDaMedicao(cfg: Pick<Config, 'fluido' | 'unidade' | 'altitude'>, perfil: Perfil, c: Campos, r: Resultado): { baixa: LadoMedido; alta: LadoMedido } {
  const alt = lerNumero(cfg.altitude) ?? 0;
  const evap = satDoCampo(cfg.fluido, c.pBaixa ?? '', cfg.unidade, alt, 'orvalho');
  const cond = satDoCampo(cfg.fluido, c.pAlta ?? '', cfg.unidade, alt, 'bolha');
  if (r) {
    const k = r.d.calculos;
    const fsa = faixaSA(perfil, k);
    const fora = new Set(r.d.foraDaConta);
    return {
      baixa: { sat: evap, rotulo: fsa.origem === 'SA do evaporador' ? 'SA do evaporador' : 'Superaquecimento', delta: fsa.valor, estado: r.d.indicadores.sa, faixa: fsa.faixa, duvidosa: fora.has('sa') },
      alta: { sat: cond, rotulo: 'Sub-resfriamento', delta: k.sr, estado: r.d.indicadores.sr, faixa: perfil.sr, duvidosa: fora.has('sr') },
    };
  }
  const ts = lerNumero(c.tSuccao ?? ''), tl = lerNumero(c.tLiquido ?? '');
  const sa = evap.t !== undefined && ts !== undefined ? ts - evap.t : null;
  const sr = cond.t !== undefined && tl !== undefined ? cond.t - tl : null;
  return {
    baixa: { sat: evap, rotulo: 'Superaquecimento', delta: sa, estado: classificar(sa, perfil.saTotal), faixa: perfil.saTotal, duvidosa: false },
    alta: { sat: cond, rotulo: 'Sub-resfriamento', delta: sr, estado: classificar(sr, perfil.sr), faixa: perfil.sr, duvidosa: false },
  };
}
