/**
 * Presets de equipamento do simulador: 6 montagens reais de campo, com compressor, construção,
 * expansão, fluido e acessórios comerciais coerentes entre si. Só dados (sem desenho).
 * Escolhas de fluido e orifício padrão a CONFIRMAR com o Júlio.
 */
import { compressor, type CompressorConfig } from './compressor';
import { EqualizationType, capilar, vee, vet, type ExpansionConfig } from './expansao';

/** Acessórios comerciais que existem (ou não) na montagem. */
export interface AcessoriosComerciais {
  readonly tanqueLiquido: boolean;
  readonly filtroSecador: boolean;
  readonly visorLiquido: boolean;
  readonly solenoide: boolean;
  readonly acumuladorSuccao: boolean;
  readonly separadorOleo: boolean;
  readonly pressostatos: boolean;
}

export const PRESET_IDS = [
  'split_inverter',
  'camara_fria_resfriados',
  'tunel_congelamento',
  'chiller_grande_porte',
  'transporte_industrial',
  'geladeira_domestica',
] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export interface EquipmentPreset {
  readonly id: PresetId;
  readonly nome: string;
  readonly compressor: CompressorConfig;
  readonly expansao: ExpansionConfig;
  /** Id do fluido em src/data/saturacao.json. */
  readonly fluidoId: string;
  readonly acessorios: AcessoriosComerciais;
  /** Id do perfil de faixas do diagnóstico (src/core/perfis.ts); null quando o app ainda não tem perfil próprio. */
  readonly perfilId: string | null;
  /** Texto de campo: o que é a montagem e por que foi montada assim. */
  readonly tecnico: string;
  /** Texto simplificado para o modo "Explicar ao Cliente". */
  readonly cliente: string;
}

const acess = (a: Partial<AcessoriosComerciais>): AcessoriosComerciais => Object.freeze({
  tanqueLiquido: false, filtroSecador: false, visorLiquido: false, solenoide: false,
  acumuladorSuccao: false, separadorOleo: false, pressostatos: false, ...a,
});

const preset = (p: EquipmentPreset): EquipmentPreset => Object.freeze(p);

export const EQUIPMENT_PRESETS: Readonly<Record<PresetId, EquipmentPreset>> = Object.freeze({
  split_inverter: preset({
    id: 'split_inverter', nome: 'Split Inverter',
    compressor: compressor('rotativo', 'hermetico'),
    expansao: vee(),
    fluidoId: 'R32',
    acessorios: acess({ filtroSecador: true, acumuladorSuccao: true, pressostatos: true }),
    perfilId: 'ac_inverter',
    tecnico: 'Split residencial com compressor rotativo hermético de rotação variável, válvula de expansão eletrônica (VEE) comandada pelos sensores de temperatura da placa e R-32 (A2L). Sem tanque de líquido, visor e solenoide: a carga é pequena e fechada pela massa. O acumulador protege o rotativo contra líquido na partida. Meça em modo de resfriamento forçado, com frequência fixa, por cerca de 20 minutos.',
    cliente: 'Ar-condicionado de parede moderno. O motor ajusta a força sozinho, sem ligar e desligar toda hora, e uma válvula comandada pela placa eletrônica dosa o gás com precisão. Gasta menos energia e mantém a temperatura mais estável.',
  }),
  camara_fria_resfriados: preset({
    id: 'camara_fria_resfriados', nome: 'Câmara Fria de Resfriados',
    compressor: compressor('alternativo', 'semi_hermetico'),
    expansao: vet('03', EqualizationType.EXTERNAL),
    fluidoId: 'R404A',
    acessorios: acess({ tanqueLiquido: true, filtroSecador: true, visorLiquido: true, solenoide: true, pressostatos: true }),
    perfilId: 'camara_resfriados',
    tecnico: 'Câmara de 0 a +10 °C com unidade condensadora de compressor alternativo semi-hermético, VET com equalização externa (orifício 03 como ponto de partida), R-404A, tanque de líquido, filtro secador, visor e solenoide de linha de líquido para pump-down. Pressostatos de alta e de baixa protegem o conjunto. Carga fechada pela massa ou pelo visor limpo, nunca pelo SR.',
    cliente: 'Câmara de frios para carnes, laticínios e hortifrúti. Uma unidade de refrigeração externa tira o calor de dentro e joga para fora. Mantém a câmara entre 0 e 10 graus, sem congelar os produtos.',
  }),
  tunel_congelamento: preset({
    id: 'tunel_congelamento', nome: 'Túnel de Congelamento',
    compressor: compressor('alternativo', 'semi_hermetico'),
    expansao: vet('04', EqualizationType.EXTERNAL),
    fluidoId: 'R507A',
    acessorios: acess({ tanqueLiquido: true, filtroSecador: true, visorLiquido: true, solenoide: true, acumuladorSuccao: true, separadorOleo: true, pressostatos: true }),
    perfilId: 'ref_baixa',
    tecnico: 'Túnel de congelamento rápido (ar a −30 a −40 °C) com compressor alternativo semi-hermético, VET externa (orifício 04 como ponto de partida), R-507A, tanque, filtro, visor e solenoide. Em baixa temperatura o retorno de óleo é difícil: separador de óleo na descarga e acumulador na sucção. SH baixo no compressor é o risco principal.',
    cliente: 'Equipamento que congela alimentos bem depressa com ar muito frio. Como trabalha em temperaturas muito baixas, leva peças extras para cuidar do óleo do motor e impedir que gás líquido chegue a ele.',
  }),
  chiller_grande_porte: preset({
    id: 'chiller_grande_porte', nome: 'Chiller de Grande Porte',
    compressor: compressor('parafuso', 'semi_hermetico'),
    expansao: vee(),
    fluidoId: 'R134a',
    acessorios: acess({ tanqueLiquido: true, filtroSecador: true, visorLiquido: true, solenoide: true, separadorOleo: true, pressostatos: true }),
    perfilId: 'ac_inverter',
    tecnico: 'Resfriador de líquido (água gelada) com compressor parafuso semi-hermético, válvula de expansão eletrônica, R-134a, separador de óleo com retorno ao compressor, tanque, filtro, visor e solenoide. O app ainda não tem perfil próprio de chiller: as faixas vêm do perfil de válvula eletrônica (ac_inverter) e devem ser ajustadas pela tabela do fabricante.',
    cliente: 'Máquina grande que gela a água usada para climatizar prédios inteiros, como shoppings e hospitais. Tem um compressor robusto e peças que separam o óleo do gás para trabalhar o dia todo.',
  }),
  transporte_industrial: preset({
    id: 'transporte_industrial', nome: 'Transporte / Industrial',
    compressor: compressor('alternativo', 'aberto'),
    expansao: vet('03', EqualizationType.EXTERNAL),
    fluidoId: 'R404A',
    acessorios: acess({ tanqueLiquido: true, filtroSecador: true, visorLiquido: true, solenoide: true, acumuladorSuccao: true, separadorOleo: true, pressostatos: true }),
    perfilId: 'ref_media',
    tecnico: 'Baú refrigerado ou câmara industrial com compressor alternativo aberto (acionado por correia ou motor externo, com selo no eixo), VET externa (orifício 03 como ponto de partida), R-404A, tanque, filtro, visor, solenoide, separador de óleo e acumulador. A vibração do veículo pede abraçadeiras e suportes firmes; vazamento pelo selo é o ponto de atenção do aberto.',
    cliente: 'Refrigeração de caminhão baú ou de fábrica. O compressor fica fora do motor elétrico, preso por correia, e aguenta trabalho pesado, vibração e calor. Precisa de revisão regular do selo e da correia.',
  }),
  geladeira_domestica: preset({
    id: 'geladeira_domestica', nome: 'Geladeira Doméstica',
    compressor: compressor('alternativo', 'hermetico'),
    expansao: capilar(),
    fluidoId: 'R600a',
    acessorios: acess({ filtroSecador: true }),
    perfilId: null,
    tecnico: 'Geladeira ou freezer doméstico: compressor alternativo hermético, tubo capilar, filtro secador pequeno e R-600a (A3, inflamável: sem chama, ventile e use ferramentas próprias). Sem tanque, visor e solenoide: carga mínima, fechada por massa na balança. O app ainda não tem perfil de faixas próprio para geladeira doméstica.',
    cliente: 'Geladeira de casa. Um motor selado empurra o gás por tubos finos, que tiram o calor de dentro e o joga para fora pela grade de trás. O gás usado queima com facilidade, por isso só um técnico deve mexer no sistema.',
  }),
});

export function presetPorId(id: PresetId): EquipmentPreset {
  return EQUIPMENT_PRESETS[id];
}

export const LISTA_PRESETS: readonly EquipmentPreset[] = Object.freeze(PRESET_IDS.map((id) => EQUIPMENT_PRESETS[id]));
