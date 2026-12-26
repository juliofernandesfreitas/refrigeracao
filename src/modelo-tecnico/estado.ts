/**
 * Projeta o estado do circuito (já decidido pela BCCT e pelo cenário) sobre os identificadores do modelo.
 * Só copia e endereça: não calcula pressão, temperatura, título, abertura nem movimento.
 */
import type { CircuitDiagramState, CircuitComponent, FlowPattern, PipeSegment } from '../core/simulador';
import {
  ILUSTRATIVO, VERSAO_MODELO,
  type EstadoElemento, type EstadoTecnico, type Grandeza, type Ligacao, type ModeloTecnico, type NivelAlerta,
  type OrigemDado, type PadraoFluxo,
} from './contrato';

const NIVEL = { NORMAL: 'normal', WARNING: 'atencao', CRITICAL: 'critico' } as const;

export function montarEstadoTecnico(modelo: ModeloTecnico, estado: CircuitDiagramState): EstadoTecnico {
  const alerta = (c: string): NivelAlerta => NIVEL[estado.componentAlerts[c as CircuitComponent] ?? 'NORMAL'];
  const fluxo = (s: PipeSegment): FlowPattern => estado.pipeFlowStates[s];
  const geada = estado.frostZones;

  // No evaporador, o padrão é o do primeiro passe que foge do normal.
  const padraoEvaporador: PadraoFluxo = (['evaporador_passe_1', 'evaporador_passe_2', 'evaporador_passe_3'] as const)
    .map(fluxo).find((p) => p !== 'NORMAL') ?? 'NORMAL';
  const geadaEvaporador = geada.includes('EVAP_FULL') ? 'total' : geada.includes('EVAP_INLET') ? 'entrada' : 'nenhuma';

  // O que está depois do filtro (ou, sem filtro, o tubo que chega à expansão) recebe o padrão "após o filtro".
  const aposFiltro = new Set<string>();
  const liquido = modelo.ligacoes.filter((l) => l.linha === 'linha_liquido');
  const filtro = liquido.findIndex((l) => l.de.peca === 'filtro_secador');
  for (const l of liquido.slice(filtro >= 0 ? filtro : liquido.length - 1)) aposFiltro.add(l.id);

  const doTubo = (l: Ligacao): EstadoElemento => {
    const dentro = l.de.peca.split('.')[0] === l.para.peca.split('.')[0] ? l.de.peca.split('.')[0] : null;
    let padrao: PadraoFluxo = 'NORMAL';
    if (l.meio === 'refrigerante' && l.tipo === 'tubo') {
      if (l.linha === 'linha_descarga') padrao = fluxo('descarga');
      else if (l.linha === 'linha_liquido') padrao = fluxo(aposFiltro.has(l.id) ? 'linha_liquido_apos_filtro' : 'linha_liquido');
      else if (l.linha === 'linha_bifasica') padrao = fluxo('linha_bifasica');
      else if (l.linha === 'linha_succao') padrao = fluxo('succao');
      else if (dentro === 'evaporador') padrao = padraoEvaporador;
    }
    return {
      id: l.id,
      alerta: l.linha ? alerta(l.linha) : 'normal',
      geada: l.linha === 'linha_succao' && geada.includes('SUCTION_LINE') ? 'total' : 'nenhuma',
      padrao,
    };
  };

  const pecas: EstadoElemento[] = modelo.pecas.map((p) => ({
    id: p.id,
    alerta: alerta(p.id),
    geada: p.id === 'evaporador' ? geadaEvaporador
      : p.id === 'filtro_secador' && geada.includes('FILTER_DRIER') ? 'total' : 'nenhuma',
    padrao: p.id === 'evaporador' ? padraoEvaporador : p.id === 'compressor' ? fluxo('compressor') : 'NORMAL',
  }));

  return {
    versao: VERSAO_MODELO,
    cenario: { id: estado.cenario.id, semCenario: estado.semCenario },
    pecas,
    ligacoes: modelo.ligacoes.map(doTubo),
    grandezas: grandezas(modelo, estado),
    fidelidade: ILUSTRATIVO,
  };
}

function grandezas(modelo: ModeloTecnico, estado: CircuitDiagramState): Grandeza[] {
  const r = estado.leituras;
  if (!r) return [];
  const lista: [string, number | null, string, OrigemDado, string | null][] = [
    ['pressao_baixa', r.pBaixa, r.unidade, 'medido', 'pressao_baixa'],
    ['pressao_alta', r.pAlta, r.unidade, 'medido', 'pressao_alta'],
    ['temperatura_evaporacao', r.tEvaporacao, '°C', 'tabela_bcct', null],
    ['temperatura_condensacao_bolha', r.tCondensacaoBolha, '°C', 'tabela_bcct', null],
    ['sh', r.sh, 'K', 'calculado_bcct', 'sh'],
    ['sc', r.sc, 'K', 'calculado_bcct', 'sc'],
    ['dt_filtro', r.dtFiltro, 'K', 'calculado_bcct', 'dt_filtro'],
    ['ctoa', r.ctoa, 'K', 'calculado_bcct', null],
  ];
  return lista.flatMap(([id, valor, unidade, origem, ponto]) => {
    if (valor === null || !Number.isFinite(valor)) return [];
    const medicao = ponto && modelo.medicoes.some((m) => m.id === `medicao.${ponto}`) ? `medicao.${ponto}` : null;
    return [{ id, valor, unidade, origem, medicao }];
  });
}
