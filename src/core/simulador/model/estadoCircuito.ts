/**
 * Estado imutável do desenho do circuito: o que existe, o que fica destacado e os números do topo.
 * É a única coisa que a tela do simulador (próximas etapas) vai precisar ler.
 */
import { fluido as dadosFluido, glide as glideFluido, type Lado } from '../../saturacao';
import type { UnidadePressao } from '../../unidades';
import type { Alerta } from '../../diagnostico';
import { detectarCombinacaoAtipica, type Atipicidade, type CompressorConfig } from './compressor';
import { acessoriosExpansao, familiaExpansao, type AcessoriosExpansao, type ExpansionConfig } from './expansao';
import type { ComponenteCircuito, Destaque, DiagnosticScenario, EfeitoVisual } from './cenario';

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

/** Inflamabilidade pela classe ASHRAE 34 (A2L, A3, B2L...). */
export function inflamabilidade(classe: string): Inflamabilidade | null {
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
}

/** Monta o estado imutável; os destaques de peças que não existem no desenho são descartados. */
export function montarEstadoCircuito(p: PartesEstado): CircuitDiagramState {
  const componentes = componentesDoCircuito(p.expansao);
  const alertas: Alerta[] = [...p.alertas];
  if (p.fluido.inflamabilidade) alertas.push({ nivel: 'atencao', texto: p.fluido.inflamabilidade.texto });
  const atipico = detectarCombinacaoAtipica(p.compressor);
  if (atipico.atipica) alertas.push({ nivel: 'atencao', texto: `Compressor atípico: ${atipico.motivo}` });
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
    destaques: Object.freeze(p.cenario.destaques.filter((x) => componentes.includes(x.componente))),
    efeitos: p.cenario.efeitos,
    leituras: p.leituras ? Object.freeze({ ...p.leituras }) : null,
    alertas: Object.freeze(alertas.map((a) => Object.freeze({ ...a }))),
  });
}
