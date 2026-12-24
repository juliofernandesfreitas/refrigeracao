/**
 * Estado imutável do desenho do circuito: o que existe, o que fica destacado e os números do topo.
 * É a única coisa que a tela do simulador (próximas etapas) vai precisar ler.
 */
import { fluido as dadosFluido, glide as glideFluido, type Lado } from '../../saturacao';
import type { UnidadePressao } from '../../unidades';
import type { Alerta } from '../../diagnostico';
import { detectarCombinacaoAtipica, detectarCombinacaoAtipicaCompressorExpansao, type Atipicidade, type CompressorConfig } from './compressor';
import { acessoriosExpansao, familiaExpansao, type AcessoriosExpansao, type ExpansionConfig } from './expansao';
import type { ComponenteCircuito, Destaque, DiagnosticScenario, EfeitoVisual } from './cenario';
import { circuitPathSampler, PIPE_SEGMENTS, type PipeSegment } from '../physics/CircuitPathSampler';

/* Contrato da seção 2.2 da especificação (nomes iguais aos do documento). */

/** Nível de alerta de cada peça no desenho. */
export type AlertLevel = 'NORMAL' | 'WARNING' | 'CRITICAL';
/** Como o fluido corre em cada trecho. */
export type FlowPattern = 'NORMAL' | 'FLASH_GAS' | 'STARVED' | 'FLOODED' | 'HUNTING';
/** Onde aparece geada. */
export type FrostZone = 'EVAP_INLET' | 'EVAP_FULL' | 'SUCTION_LINE' | 'FILTER_DRIER';
/** Peças e linhas que recebem nível de alerta (inclui linha de líquido e acumulador). */
export type CircuitComponent = ComponenteCircuito | 'linha_liquido' | 'acumulador_succao';

/** Chaves de exibição escolhidas na tela. */
export interface OpcoesExibicao {
  /** Pontos de sonda (SC antes do tanque, ΔT do filtro, SH, descarga). */
  mostrarSondas?: boolean;
  /** Acumulador de sucção, separador de óleo e pressostatos. */
  mostrarAcessoriosComerciais?: boolean;
  /** Modo "Explicar ao Cliente". */
  modoCliente?: boolean;
}

export interface Inflamabilidade {
  readonly classe: string;
  readonly texto: string;
}

export interface FluidoNoCircuito {
  readonly id: string;
  readonly rotulo: string;
  readonly classe: string;
  readonly mistura: boolean;
  /** Glide aproximado na temperatura de evaporação, ou a 0 °C sem leitura (K); 0 em fluido puro. */
  readonly glide: number;
  /** Lado da saturação usado em cada conta (misturas com glide: orvalho no SH, bolha no SC). */
  readonly ladoSH: Lado;
  readonly ladoSC: Lado;
  /** null quando o fluido não é inflamável (classe A1/B1). */
  readonly inflamabilidade: Inflamabilidade | null;
}

/** Números para o topo do simulador. null quando não foi medido ou ficou fora da tabela. */
export interface LeiturasCircuito {
  readonly unidade: UnidadePressao;
  readonly pBaixa: number;
  readonly pAlta: number;
  readonly tEvaporacao: number | null;
  readonly tCondensacaoBolha: number | null;
  readonly sh: number | null;
  readonly sc: number | null;
  readonly dtFiltro: number | null;
  readonly ctoa: number | null;
}

export interface CircuitDiagramState {
  readonly fluido: FluidoNoCircuito;
  readonly compressor: CompressorConfig;
  readonly compressorAtipico: Atipicidade;
  readonly expansao: ExpansionConfig;
  readonly acessorios: AcessoriosExpansao;
  /** Peças que aparecem no desenho (capilar e orifício fixo: circuito enxuto, sem tanque e solenoide). */
  readonly componentes: readonly ComponenteCircuito[];
  readonly cenario: DiagnosticScenario;
  /** true quando as leituras não se encaixam em nenhum dos 7 cenários (o desenho mostra o ciclo normal). */
  readonly semCenario: boolean;
  /** Qual regra de desempate escolheu o cenário, em palavras. */
  readonly regra: string;
  readonly destaques: readonly Destaque[];
  readonly efeitos: readonly EfeitoVisual[];
  readonly leituras: LeiturasCircuito | null;
  readonly alertas: readonly Alerta[];

  // Campos do contrato da seção 2.2 (derivados dos de cima; não mudam o que já existia).
  readonly showProbes: boolean;
  readonly showCommercialAccessories: boolean;
  readonly clientFriendlyMode: boolean;
  /** Orifício fixo liga o acumulador de sucção sozinho. */
  readonly acumuladorSuccao: boolean;
  /** Nível de alerta de cada peça desenhada (NORMAL quando não há destaque). */
  readonly componentAlerts: Readonly<Partial<Record<CircuitComponent, AlertLevel>>>;
  readonly pipeFlowStates: Readonly<Record<PipeSegment, FlowPattern>>;
  readonly frostZones: readonly FrostZone[];
  /** Texto do aviso de combinação rara (compressor ou compressor × expansão); null quando comum. */
  readonly atypicalComboWarning: string | null;
  /** Mesmo objeto de `leituras` (nome da especificação). */
  readonly liveReadings: LeiturasCircuito | null;
}

const COMPLETO: readonly ComponenteCircuito[] = [
  'compressor', 'linha_descarga', 'condensador', 'tanque_liquido', 'filtro_secador',
  'visor_liquido', 'solenoide', 'expansao', 'evaporador', 'linha_succao',
];

/** Peças desenhadas para cada dispositivo de expansão. */
export function componentesDoCircuito(e: ExpansionConfig): readonly ComponenteCircuito[] {
  const enxuto = familiaExpansao(e) === 'capilar';
  return Object.freeze(COMPLETO.filter((c) => !(enxuto && (c === 'tanque_liquido' || c === 'solenoide'))));
}

/** Inflamabilidade pela classe ASHRAE 34 (A2L, A3, B2L...). Sem classe publicada, só avisa se o fluido queima. */
export function inflamabilidade(classe: string): Inflamabilidade | null {
  if (classe.startsWith('sem classe'))
    return classe.includes('inflamável') ? Object.freeze({ classe: 'inflamável', texto: 'Inflamável: ventile o local e evite chama ou faísca.' }) : null;
  const n = classe.slice(1);
  if (n === '1') return null;
  const texto = n === '2L' ? 'Levemente inflamável (A2L): ventile o local e use ferramentas próprias para o fluido.'
    : n === '3' ? 'Altamente inflamável (A3): nada de chama ou faísca; ventile e use detector de gás.'
    : 'Inflamável: ventile o local e evite chama ou faísca.';
  return Object.freeze({ classe, texto: classe.startsWith('B') ? `${texto} Também tóxico (classe B).` : texto });
}

export function fluidoNoCircuito(id: string, tEvaporacao: number | null): FluidoNoCircuito {
  const f = dadosFluido(id);
  const mistura = f.tipo === 'mistura';
  const g = mistura ? glideFluido(id, tEvaporacao ?? 0) : 0;
  return Object.freeze({
    id: f.id, rotulo: f.rotulo, classe: f.classe, mistura,
    glide: Math.round(g * 100) / 100,
    ladoSH: 'orvalho', ladoSC: 'bolha',
    inflamabilidade: inflamabilidade(f.classe),
  });
}

export interface PartesEstado {
  fluido: FluidoNoCircuito;
  compressor: CompressorConfig;
  expansao: ExpansionConfig;
  cenario: DiagnosticScenario;
  semCenario: boolean;
  regra: string;
  leituras: LeiturasCircuito | null;
  alertas: readonly Alerta[];
  opcoes?: OpcoesExibicao;
}

const SEGMENTOS_EVAPORADOR = PIPE_SEGMENTS.filter((x) => x.startsWith('evaporador'));

/** Padrão de fluxo de cada trecho, tirado do perfil térmico do cenário. */
export function padroesDeFluxo(cenario: DiagnosticScenario): Readonly<Record<PipeSegment, FlowPattern>> {
  const p = cenario.perfil;
  const r = Object.fromEntries(PIPE_SEGMENTS.map((x) => [x, 'NORMAL'])) as Record<PipeSegment, FlowPattern>;
  if (p.flashLinhaLiquido === 'desde_condensador') r.linha_liquido = 'FLASH_GAS';
  if (p.flashLinhaLiquido !== 'nenhum') r.linha_liquido_apos_filtro = 'FLASH_GAS';
  const [a, b] = [circuitPathSampler.trecho('evaporador_passe_1').sInicio, circuitPathSampler.trecho('evaporador_passe_3').sFim];
  for (const seg of SEGMENTOS_EVAPORADOR) {
    const inicio = (circuitPathSampler.trecho(seg).sInicio - a) / (b - a);
    if (p.oscilacao) r[seg] = 'HUNTING';
    else if (p.fimEvaporacao > 1) r[seg] = 'FLOODED';
    else if (inicio >= p.fimEvaporacao - 1e-9 && p.fimEvaporacao < 0.5) r[seg] = 'STARVED';
  }
  if (p.tituloSuccao < 1) { r.succao = 'FLOODED'; r.compressor = 'FLOODED'; }
  return Object.freeze(r);
}

/** Zonas de geada a partir dos efeitos do cenário. */
export function zonasDeGeada(efeitos: readonly EfeitoVisual[]): readonly FrostZone[] {
  const z: FrostZone[] = [];
  if (efeitos.includes('geada_entrada_evaporador')) z.push('EVAP_INLET');
  if (efeitos.includes('liquido_na_succao')) z.push('EVAP_FULL');
  if (efeitos.includes('geada_succao')) z.push('SUCTION_LINE');
  if (efeitos.includes('geada_filtro')) z.push('FILTER_DRIER');
  return Object.freeze(z);
}

const NIVEL: Readonly<Record<Destaque['nivel'], AlertLevel>> = { critico: 'CRITICAL', atencao: 'WARNING' };

/** Monta o estado imutável; os destaques de peças que não existem no desenho são descartados. */
export function montarEstadoCircuito(p: PartesEstado): CircuitDiagramState {
  const componentes = componentesDoCircuito(p.expansao);
  const alertas: Alerta[] = [...p.alertas];
  if (p.fluido.inflamabilidade) alertas.push({ nivel: 'atencao', texto: p.fluido.inflamabilidade.texto });
  const atipico = detectarCombinacaoAtipica(p.compressor);
  if (atipico.atipica) alertas.push({ nivel: 'atencao', texto: `Compressor atípico: ${atipico.motivo}` });
  const atipicoExp = detectarCombinacaoAtipicaCompressorExpansao(p.compressor, p.expansao.tipo);
  if (atipicoExp.atipica) alertas.push({ nivel: 'atencao', texto: `Combinação atípica: ${atipicoExp.motivo}` });
  const avisoAtipico = [atipico.motivo, atipicoExp.motivo].filter((x) => x !== '').join(' ');

  const op = p.opcoes ?? {};
  const acumulador = p.expansao.tipo === 'orificio_fixo';
  const destaques = p.cenario.destaques.filter((x) => componentes.includes(x.componente));
  const alertasPecas: Partial<Record<CircuitComponent, AlertLevel>> = {};
  for (const c of componentes) alertasPecas[c] = 'NORMAL';
  alertasPecas.linha_liquido = p.cenario.id === 'FALTA_DE_GAS' ? 'WARNING' : 'NORMAL';
  if (acumulador) alertasPecas.acumulador_succao = 'NORMAL';
  for (const d of destaques) {
    const atual = alertasPecas[d.componente];
    if (atual !== 'CRITICAL') alertasPecas[d.componente] = NIVEL[d.nivel];
  }
  const leituras = p.leituras ? Object.freeze({ ...p.leituras }) : null;

  return Object.freeze({
    fluido: p.fluido,
    compressor: p.compressor,
    compressorAtipico: atipico,
    expansao: p.expansao,
    acessorios: acessoriosExpansao(p.expansao),
    componentes,
    cenario: p.cenario,
    semCenario: p.semCenario,
    regra: p.regra,
    destaques: Object.freeze(destaques),
    efeitos: p.cenario.efeitos,
    leituras,
    alertas: Object.freeze(alertas.map((a) => Object.freeze({ ...a }))),
    showProbes: op.mostrarSondas ?? false,
    showCommercialAccessories: op.mostrarAcessoriosComerciais ?? false,
    clientFriendlyMode: op.modoCliente ?? false,
    acumuladorSuccao: acumulador,
    componentAlerts: Object.freeze(alertasPecas),
    pipeFlowStates: padroesDeFluxo(p.cenario),
    frostZones: zonasDeGeada(p.cenario.efeitos),
    atypicalComboWarning: avisoAtipico === '' ? null : avisoAtipico,
    liveReadings: leituras,
  });
}
