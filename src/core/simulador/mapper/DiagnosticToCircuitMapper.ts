/**
 * Liga o diagnóstico que o app já faz (src/core/diagnostico.ts, tabelas P×T do CoolProp)
 * ao desenho do simulador: escolhe um dos 7 cenários pelas regras de desempate e monta o
 * estado imutável do circuito. Não recalcula nada por conta própria: SH, SC, ΔT do filtro e
 * CTOA vêm de calcular(), e "alto/baixo" vem das faixas do perfil (editáveis no app).
 *
 * Misturas com glide (R-404A, R-407C...): calcular() já usa orvalho na baixa para o SH e
 * bolha na alta para o SC.
 */
import { alertas as alertasDiagnostico, calcular, faixaSA, indicadores, type Calculos, type Indicadores, type Leituras } from '../../diagnostico';
import type { Perfil } from '../../perfis';
import { compressor as criarCompressor, type CompressorConfig } from '../model/compressor';
import { expansaoDoPerfil, expansaoPadrao, familiaExpansao, type ExpansionConfig } from '../model/expansao';
import { DIAGNOSTIC_SCENARIOS, type DiagnosticScenarioId } from '../model/cenario';
import { fluidoNoCircuito, montarEstadoCircuito, type CircuitDiagramState, type OpcoesExibicao } from '../model/estadoCircuito';

/** SH no compressor abaixo disto = retorno de líquido (mesmo limite do alerta do diagnóstico). */
export const SH_RETORNO_LIQUIDO = 3;
/** ΔT no filtro secador acima disto = filtro obstruído (mesmo limite do alerta do diagnóstico). */
export const DT_FILTRO_OBSTRUIDO = 2;
/** Carga do orifício da VET abaixo desta fração = efeito hunting. */
export const CARGA_ORIFICIO_HUNTING = 0.7;

export interface EntradaSimulador {
  perfil: Perfil;
  leituras: Leituras;
  /** Padrão: o tipo de expansão do perfil (VET com orifício 02 e equalização externa). */
  expansao?: ExpansionConfig;
  /** Padrão: alternativo hermético. */
  compressor?: CompressorConfig;
  /** Carga do evaporador em fração da capacidade do orifício da VET (0,7 = 70%). */
  cargaOrificio?: number;
  /** Ventilador do condensador parado (visto no local). */
  ventiladorCondensadorParado?: boolean;
  /** Sondas, acessórios comerciais e modo cliente. */
  opcoes?: OpcoesExibicao;
}

export interface Escolha {
  id: DiagnosticScenarioId;
  semCenario: boolean;
  regra: string;
}

const fmt = (v: number) => v.toFixed(1).replace('.', ',');

/**
 * Regras de desempate, nesta ordem:
 * 1. SH < 3 K → retorno de líquido (risco ao compressor vem primeiro).
 * 2. Ventilador do condensador parado ou condensação alta (CTOA acima da faixa) → condensador sujo.
 * 3. SH alto + SC baixo (válvula) ou SH alto (capilar/orifício fixo) → falta de gás.
 * 4. SH alto + SC alto: ΔT do filtro > 2 K → filtro obstruído; senão → orifício/expansão restrita.
 * 5. VET com carga do orifício < 70% → efeito hunting.
 * 6. Tudo normal → ciclo normal. Fora disso: sem cenário (desenho do ciclo normal, sem destaque).
 */
export function escolherCenario(expansao: ExpansionConfig, c: Calculos, ind: Indicadores, sh: number | null,
  extras: Pick<EntradaSimulador, 'cargaOrificio' | 'ventiladorCondensadorParado'> = {}): Escolha {
  const { cargaOrificio, ventiladorCondensadorParado } = extras;
  if (cargaOrificio !== undefined && !(Number.isFinite(cargaOrificio) && cargaOrificio >= 0)) {
    throw new RangeError(`Carga do orifício inválida: ${cargaOrificio}. Use fração (0,7 = 70%).`);
  }
  const familia = familiaExpansao(expansao);
  const shAlto = ind.sa === 'alto';

  if (c.saTotal !== null && c.saTotal < SH_RETORNO_LIQUIDO) {
    return { id: 'RETORNO_DE_LIQUIDO', semCenario: false, regra: `SH de ${fmt(c.saTotal)} K no compressor, abaixo de ${SH_RETORNO_LIQUIDO} K.` };
  }
  if (ventiladorCondensadorParado) {
    return { id: 'CONDENSADOR_SUJO', semCenario: false, regra: 'Ventilador do condensador parado.' };
  }
  if (ind.pAlta === 'alto') {
    return { id: 'CONDENSADOR_SUJO', semCenario: false, regra: `Condensação alta (CTOA de ${fmt(c.ctoa!)} K, acima da faixa).` };
  }
  if (shAlto && familia === 'capilar') {
    return { id: 'FALTA_DE_GAS', semCenario: false, regra: 'SH alto em capilar ou orifício fixo.' };
  }
  if (shAlto && ind.sr === 'baixo') {
    return { id: 'FALTA_DE_GAS', semCenario: false, regra: 'SH alto com SC baixo na válvula de expansão.' };
  }
  if (shAlto && ind.sr === 'alto') {
    if (c.quedaFiltro !== null && c.quedaFiltro > DT_FILTRO_OBSTRUIDO) {
      return { id: 'FILTRO_SECADOR_OBSTRUIDO', semCenario: false, regra: `SH alto, SC alto e ΔT de ${fmt(c.quedaFiltro)} K no filtro (acima de ${DT_FILTRO_OBSTRUIDO} K).` };
    }
    const filtro = c.quedaFiltro === null ? ' ΔT do filtro não medido: meça para descartar filtro obstruído.' : ` ΔT de ${fmt(c.quedaFiltro)} K no filtro.`;
    return { id: 'ORIFICIO_RESTRITO', semCenario: false, regra: `SH alto e SC alto.${filtro}` };
  }
  if (expansao.tipo === 'vet' && cargaOrificio !== undefined && cargaOrificio < CARGA_ORIFICIO_HUNTING) {
    return { id: 'EFEITO_HUNTING', semCenario: false, regra: `Carga de ${Math.round(cargaOrificio * 100)}% do orifício ${expansao.orificio}, abaixo de 70%.` };
  }
  const conhecidos = Object.values(ind).filter((x) => x !== null);
  if (conhecidos.every((x) => x === 'normal')) {
    return { id: 'NORMAL', semCenario: false, regra: sh === null ? 'Sem leituras suficientes: mostrando o ciclo normal.' : 'Leituras dentro das faixas.' };
  }
  return { id: 'NORMAL', semCenario: true, regra: 'As leituras não se encaixam em nenhum dos 7 cenários. Use o Diagnóstico para ver as hipóteses.' };
}

/** Leituras de campo → estado do circuito. */
export function mapearDiagnosticoParaCircuito(e: EntradaSimulador): CircuitDiagramState {
  const expansao = e.expansao ?? expansaoPadrao(e.perfil.expansao);
  // O perfil segue o dispositivo escolhido, para as faixas de SH (SA alvo no capilar) baterem.
  const perfil: Perfil = { ...e.perfil, expansao: expansaoDoPerfil(expansao) };
  const c = calcular(e.leituras);
  const ind = indicadores(perfil, c);
  const sh = faixaSA(perfil, c).valor;
  const escolha = escolherCenario(expansao, c, ind, sh, e);
  return montarEstadoCircuito({
    fluido: fluidoNoCircuito(e.leituras.fluido, c.tEvap),
    compressor: e.compressor ?? criarCompressor('alternativo', 'hermetico'),
    expansao,
    cenario: DIAGNOSTIC_SCENARIOS[escolha.id],
    semCenario: escolha.semCenario,
    regra: escolha.regra,
    leituras: {
      unidade: e.leituras.unidade, pBaixa: e.leituras.pBaixa, pAlta: e.leituras.pAlta,
      tEvaporacao: c.tEvap, tCondensacaoBolha: c.tCondBolha,
      sh, sc: c.sr, dtFiltro: c.quedaFiltro, ctoa: c.ctoa,
    },
    alertas: [...c.avisosLeitura.map((texto) => ({ nivel: 'atencao' as const, texto })), ...alertasDiagnostico(perfil, e.leituras, c)],
    opcoes: e.opcoes,
  });
}

/** Estado de um cenário escolhido à mão (modo demonstração, sem leituras). */
export function estadoDoCenario(id: DiagnosticScenarioId, op: { fluido: string; expansao: ExpansionConfig; compressor?: CompressorConfig; opcoes?: OpcoesExibicao }): CircuitDiagramState {
  return montarEstadoCircuito({
    fluido: fluidoNoCircuito(op.fluido, null),
    compressor: op.compressor ?? criarCompressor('alternativo', 'hermetico'),
    expansao: op.expansao,
    cenario: DIAGNOSTIC_SCENARIOS[id],
    semCenario: false,
    regra: 'Cenário escolhido na demonstração.',
    leituras: null,
    alertas: [],
    opcoes: op.opcoes,
  });
}

/** Mesmo contrato com o nome do pedido (DiagnosticToCircuitMapper). */
export const DiagnosticToCircuitMapper = Object.freeze({
  mapear: mapearDiagnosticoParaCircuito,
  escolherCenario,
  estadoDoCenario,
});
