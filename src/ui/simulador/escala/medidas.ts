/**
 * Medidas reais dos equipamentos da tela cheia em escala (docs/simulador-vulkan/26 §13), em milímetros.
 * Cada medida diz de onde veio. Nada aqui entra em cálculo: é só tamanho de desenho.
 */
import {
  EQUIPMENT_PRESETS, type AcessoriosComerciais, type CompressorConfig, type ExpansionConfig, type PresetId,
} from '../../../core/simulador';

export type ClasseMedida = 'publicado' | 'estimado' | 'a_confirmar';

export interface Medida {
  readonly nome: string;
  readonly largura: number;
  readonly altura: number;
  readonly classe: ClasseMedida;
  readonly fonte: string;
}

const m = (x: Medida): Medida => Object.freeze(x);

export const MEDIDAS = Object.freeze({
  compressorHermetico: m({
    nome: 'Compressor hermético, referência MTZ80', largura: 288, altura: 413, classe: 'publicado',
    fonte: 'Desenho Danfoss 8502012 G (docs/simulador-vulkan/18 §4)',
  }),
  condensador: m({
    nome: 'Condensador', largura: 1199, altura: 671, classe: 'publicado',
    fonte: 'Frente da unidade Danfoss Optyma OP-HGZC0700UWJ300Q (114N3626); a serpentina em separado não é publicada',
  }),
  evaporador: m({
    nome: 'Evaporador', largura: 2420, altura: 635, classe: 'a_confirmar',
    fonte: 'Bohn BMA450: comprimento no manual do fabricante (2008); altura em anúncio de distribuidor, a confirmar',
  }),
  tanque: m({
    nome: 'Tanque de líquido', largura: 541, altura: 200, classe: 'estimado',
    fonte: 'Volume de 17 L publicado pela Danfoss (114N3626); formato proposto',
  }),
  compressorSemiHermetico: m({
    nome: 'Compressor semi-hermético', largura: 314, altura: 400, classe: 'a_confirmar',
    fonte: 'Sem medida de fabricante: desenhado no mesmo porte do hermético',
  }),
});

/** Quantas vezes o tubo é desenhado mais grosso que o real, para o fluido aparecer. */
export const TUBO_AMPLIADO = 2;

/** Refrigerantes da unidade de referência (Danfoss 114N3626) que o app conhece. */
export const FLUIDOS_DA_REFERENCIA: readonly string[] = Object.freeze(['R134a', 'R404A', 'R448A', 'R449A', 'R452A']);

export interface Montagem {
  readonly presetId: PresetId | null;
  readonly compressor: CompressorConfig;
  readonly expansao: ExpansionConfig;
  readonly fluido: string;
  readonly acessorios: AcessoriosComerciais;
}

/**
 * Há medida para esta montagem? Hoje só a câmara fria de resfriados tem, também quando a pessoa troca a
 * construção do compressor, o orifício, a equalização ou o fluido por outro da mesma referência.
 */
export function temEscala(x: Montagem): boolean {
  const camara = EQUIPMENT_PRESETS.camara_fria_resfriados;
  if (x.presetId !== null) return x.presetId === camara.id;
  const mesmos = (Object.keys(camara.acessorios) as (keyof AcessoriosComerciais)[]).every((k) => camara.acessorios[k] === x.acessorios[k]);
  return mesmos && x.compressor.principio === 'alternativo' && x.compressor.construcao !== 'aberto'
    && x.expansao.tipo === 'vet' && FLUIDOS_DA_REFERENCIA.includes(x.fluido);
}
