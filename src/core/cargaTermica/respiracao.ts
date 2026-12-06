/**
 * Calor de respiração de frutas, hortaliças e flores (trava T8: incide sobre o estoque).
 * 1 mW/kg = 1 W/t = 0,0864 kJ/(kg·dia). Ficha F-002, seção 1.6.
 */
import { type Aviso, type ResultadoParcela, aviso, erro, fmt, finito, temErro } from './tipos';

export interface PontoRespiracao {
  t_C: number;
  Rmin_mW_kg: number;
  Rmax_mW_kg: number;
}

export const KJ_DIA_POR_MW = 0.0864;

/**
 * Taxa de respiração na temperatura t (mW/kg), pelo valor máximo de cada ponto (lado conservador).
 * Interpolação log-linear entre pontos; fora da tabela usa o ponto mais próximo e avisa.
 */
export function respiracaoEm(pontos: PontoRespiracao[], t_C: number): { R_mW_kg: number; avisos: Aviso[] } {
  const avisos: Aviso[] = [];
  const ps = [...pontos].sort((a, b) => a.t_C - b.t_C);
  if (ps.length === 0) return { R_mW_kg: NaN, avisos: [erro('resp_sem_pontos', 'Sem dados de respiração.')] };
  const R = (p: PontoRespiracao) => p.Rmax_mW_kg;
  const primeiro = ps[0], ultimo = ps[ps.length - 1];
  if (t_C <= primeiro.t_C) {
    if (t_C < primeiro.t_C - 2)
      avisos.push(aviso('resp_abaixo_tabela', `Respiração a ${fmt(t_C, 1)} °C estimada pelo valor de ${fmt(primeiro.t_C, 1)} °C: fica acima do real.`));
    return { R_mW_kg: R(primeiro), avisos };
  }
  if (t_C >= ultimo.t_C) {
    if (t_C > ultimo.t_C + 2)
      avisos.push(aviso('resp_acima_tabela', `Respiração a ${fmt(t_C, 1)} °C estimada pelo valor de ${fmt(ultimo.t_C, 1)} °C: fica abaixo do real (a respiração sobe muito com a temperatura).`));
    return { R_mW_kg: R(ultimo), avisos };
  }
  for (let i = 0; i < ps.length - 1; i++) {
    const a = ps[i], b = ps[i + 1];
    if (t_C >= a.t_C && t_C <= b.t_C) {
      const f = (t_C - a.t_C) / (b.t_C - a.t_C);
      const ra = R(a), rb = R(b);
      const r = ra > 0 && rb > 0 ? Math.exp(Math.log(ra) + f * (Math.log(rb) - Math.log(ra))) : ra + f * (rb - ra);
      return { R_mW_kg: r, avisos };
    }
  }
  return { R_mW_kg: R(ultimo), avisos };
}

export interface EntradaRespiracao {
  nome: string;
  /** Estoque total na câmara (kg), não a entrada do dia. */
  mEstoque_kg: number;
  pontos: PontoRespiracao[];
  /** Entrada diária do mesmo produto, só para conferir o estoque. */
  mDia_kg?: number;
}

export function calcularRespiracao(e: EntradaRespiracao, ti_C: number): ResultadoParcela {
  const avisos: Aviso[] = [];
  const memoria: string[] = [];
  const nome = `Respiração: ${e.nome}`;
  if (!finito(e.mEstoque_kg) || e.mEstoque_kg < 0) avisos.push(erro('resp_massa', `${e.nome}: estoque deve ser ≥ 0.`));
  if (finito(e.mDia_kg) && finito(e.mEstoque_kg) && e.mEstoque_kg < e.mDia_kg)
    avisos.push(aviso('resp_estoque_menor', `${e.nome}: o estoque (${fmt(e.mEstoque_kg)} kg) é menor que a entrada do dia. A respiração vale para todo o estoque.`));
  const r = respiracaoEm(e.pontos, ti_C);
  avisos.push(...r.avisos);
  if (temErro(avisos)) return { id: 'respiracao', nome, kJ_dia: NaN, memoria, avisos };
  const kJ_dia = e.mEstoque_kg * r.R_mW_kg * KJ_DIA_POR_MW;
  memoria.push(`${fmt(e.mEstoque_kg)} kg × ${fmt(r.R_mW_kg, 1)} mW/kg × 0,0864 = ${fmt(kJ_dia, 0)} kJ/dia (${fmt(e.mEstoque_kg * r.R_mW_kg / 1e6, 3)} kW)`);
  return { id: 'respiracao', nome, kJ_dia, memoria, avisos };
}
