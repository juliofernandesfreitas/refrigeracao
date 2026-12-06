/**
 * Os 7 cenários do simulador (ciclo normal + 6 falhas) e o que cada um muda no desenho
 * e no fluido. Só modelo: o desenho e a animação vêm nas próximas etapas.
 */

export const CENARIOS = [
  'NORMAL',
  'FALTA_DE_GAS',
  'FILTRO_SECADOR_OBSTRUIDO',
  'ORIFICIO_RESTRITO',
  'RETORNO_DE_LIQUIDO',
  'EFEITO_HUNTING',
  'CONDENSADOR_SUJO',
] as const;
export type DiagnosticScenarioId = (typeof CENARIOS)[number];

/** Peças e linhas do circuito que podem ser destacadas. */
export type ComponenteCircuito =
  | 'compressor' | 'linha_descarga' | 'condensador' | 'tanque_liquido' | 'filtro_secador'
  | 'visor_liquido' | 'solenoide' | 'expansao' | 'evaporador' | 'linha_succao';

/** Efeitos visíveis no circuito (o desenho decide como mostrar). */
export type EfeitoVisual =
  | 'bolhas_visor' // flash gas aparecendo no visor de líquido
  | 'geada_filtro' // filtro gelado pela queda de pressão
  | 'flash_gas_apos_filtro' // bolhas logo depois do filtro
  | 'evaporacao_termina_cedo' // o fluido termina de evaporar no 1º passe
  | 'geada_entrada_evaporador'
  | 'geada_succao' // linha de sucção gelada ou suando
  | 'liquido_na_succao' // líquido chegando ao compressor
  | 'frente_evaporacao_oscilando' // a frente avança e recua com o SH
  | 'alta_pressao'
  | 'descarga_quente';

export type NivelDestaque = 'critico' | 'atencao';

export interface Destaque {
  readonly componente: ComponenteCircuito;
  readonly nivel: NivelDestaque;
  /** true para o alerta secundário (ex.: descarga no compressor quando o condensador está sujo). */
  readonly secundario: boolean;
}

/** Onde o fluido muda de fase, em fração do comprimento de cada trocador (0 = entrada, 1 = saída). */
export interface PerfilTermico {
  /** Fim do desuperaquecimento no condensador: dali em diante o vapor condensa. */
  readonly inicioCondensacao: number;
  /** Fim da condensação: dali em diante líquido sub-resfriado. 1 = sem sub-resfriamento. */
  readonly fimCondensacao: number;
  /** Onde a linha de líquido passa a ter bolhas (flash gas). */
  readonly flashLinhaLiquido: 'nenhum' | 'desde_condensador' | 'apos_filtro';
  /** Título (fração de vapor) logo depois da expansão. */
  readonly tituloEntradaEvaporador: number;
  /** Fim da evaporação no evaporador; acima de 1 o fluido sai ainda com líquido. */
  readonly fimEvaporacao: number;
  /** Título na sucção quando sai líquido do evaporador (retorno de líquido); 1 nos demais. */
  readonly tituloSuccao: number;
  /** Oscilação da frente de evaporação (hunting): amplitude em fração e período em segundos. */
  readonly oscilacao: { readonly amplitude: number; readonly periodoS: number } | null;
}

export interface DiagnosticScenario {
  readonly id: DiagnosticScenarioId;
  readonly nome: string;
  /** Uma frase simples do que se vê no circuito. */
  readonly descricao: string;
  readonly destaques: readonly Destaque[];
  readonly efeitos: readonly EfeitoVisual[];
  readonly perfil: PerfilTermico;
}

const d = (componente: ComponenteCircuito, nivel: NivelDestaque, secundario = false): Destaque =>
  Object.freeze({ componente, nivel, secundario });

const PERFIL_NORMAL: PerfilTermico = {
  inicioCondensacao: 0.12, fimCondensacao: 0.82, flashLinhaLiquido: 'nenhum',
  tituloEntradaEvaporador: 0.2, fimEvaporacao: 0.82, tituloSuccao: 1, oscilacao: null,
};

function cenario(id: DiagnosticScenarioId, nome: string, descricao: string, destaques: Destaque[],
  efeitos: EfeitoVisual[], perfil: Partial<PerfilTermico>): DiagnosticScenario {
  return Object.freeze({
    id, nome, descricao,
    destaques: Object.freeze(destaques),
    efeitos: Object.freeze(efeitos),
    perfil: Object.freeze({ ...PERFIL_NORMAL, ...perfil }),
  });
}

export const DIAGNOSTIC_SCENARIOS: Readonly<Record<DiagnosticScenarioId, DiagnosticScenario>> = Object.freeze({
  NORMAL: cenario('NORMAL', 'Ciclo normal',
    'Gás condensando nos 3 passes do condensador e evaporando nos 3 passes do evaporador.', [], [], {}),
  FALTA_DE_GAS: cenario('FALTA_DE_GAS', 'Falta de gás (carga baixa)',
    'Bolhas saem do condensador e aparecem no visor; o evaporador fica seco no fim.',
    [d('tanque_liquido', 'atencao'), d('visor_liquido', 'atencao'), d('evaporador', 'atencao')],
    ['bolhas_visor', 'evaporacao_termina_cedo', 'geada_entrada_evaporador'],
    { fimCondensacao: 1, flashLinhaLiquido: 'desde_condensador', tituloEntradaEvaporador: 0.35, fimEvaporacao: 0.33 }),
  FILTRO_SECADOR_OBSTRUIDO: cenario('FILTRO_SECADOR_OBSTRUIDO', 'Filtro secador obstruído',
    'Líquido chega denso ao filtro; depois dele aparece flash gas e o filtro gela.',
    [d('filtro_secador', 'critico'), d('visor_liquido', 'atencao')],
    ['geada_filtro', 'flash_gas_apos_filtro', 'bolhas_visor', 'evaporacao_termina_cedo', 'geada_entrada_evaporador'],
    { flashLinhaLiquido: 'apos_filtro', tituloEntradaEvaporador: 0.35, fimEvaporacao: 0.33 }),
  ORIFICIO_RESTRITO: cenario('ORIFICIO_RESTRITO', 'Orifício ou expansão restrita',
    'A evaporação termina cedo, no 1º passe; geada na entrada do evaporador e SH alto.',
    [d('expansao', 'critico')],
    ['evaporacao_termina_cedo', 'geada_entrada_evaporador'],
    { fimEvaporacao: 0.33 }),
  RETORNO_DE_LIQUIDO: cenario('RETORNO_DE_LIQUIDO', 'Retorno de líquido (SH abaixo de 3 K)',
    'Líquido atravessa os 3 passes do evaporador e sobe pela sucção até o compressor.',
    [d('compressor', 'critico'), d('linha_succao', 'critico'), d('expansao', 'critico')],
    ['liquido_na_succao', 'geada_succao'],
    { fimEvaporacao: 1.2, tituloSuccao: 0.85 }),
  EFEITO_HUNTING: cenario('EFEITO_HUNTING', 'Efeito hunting (orifício com menos de 70% de carga)',
    'A frente de evaporação avança e recua em ondas junto com o SH.',
    [d('expansao', 'atencao'), d('evaporador', 'atencao')],
    ['frente_evaporacao_oscilando'],
    { fimEvaporacao: 0.7, oscilacao: { amplitude: 0.25, periodoS: 6 } }),
  CONDENSADOR_SUJO: cenario('CONDENSADOR_SUJO', 'Condensador sujo ou ventilador parado',
    'A condensação se espalha pelo condensador e a pressão de alta dispara; descarga quente no compressor.',
    [d('condensador', 'critico'), d('compressor', 'atencao', true)],
    ['alta_pressao', 'descarga_quente'],
    { inicioCondensacao: 0.2, fimCondensacao: 0.92 }),
});

export function cenarioPorId(id: DiagnosticScenarioId): DiagnosticScenario {
  return DIAGNOSTIC_SCENARIOS[id];
}
