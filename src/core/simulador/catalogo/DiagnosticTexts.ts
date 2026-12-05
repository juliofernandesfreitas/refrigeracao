/**
 * Textos dos banners de diagnóstico (7 cenários, técnico e cliente) e descrições do
 * Sumário Visual de Estados Físicos. Só texto. Os limites citados são os do mapeador
 * (DiagnosticToCircuitMapper): SH < 3 K, ΔT do filtro > 2 K, carga do orifício < 70%.
 * Texto do cliente não usa siglas.
 */
import type { DiagnosticScenarioId } from '../model/cenario';

export interface BannerDiagnostico {
  readonly titulo: string;
  /** Linguagem de campo: o que as leituras mostram e o que conferir. */
  readonly tecnico: string;
  /** Modo "Explicar ao Cliente": o que está acontecendo e o que será feito, sem siglas. */
  readonly cliente: string;
}

const b = (titulo: string, tecnico: string, cliente: string): BannerDiagnostico =>
  Object.freeze({ titulo, tecnico, cliente });

export const BANNERS_DIAGNOSTICO: Readonly<Record<DiagnosticScenarioId, BannerDiagnostico>> = Object.freeze({
  NORMAL: b('Ciclo normal',
    'SH, SC, ΔT do filtro e CTOA dentro das faixas do perfil. O vapor desuperaquece e condensa nos 3 passes do condensador, sai sub-resfriado, evapora nos 3 passes do evaporador e chega ao compressor superaquecido. Nada a corrigir; registre as leituras como referência.',
    'O aparelho está funcionando como deve. O gás circula, tira o calor de dentro e o joga para fora sem nenhum problema.'),
  FALTA_DE_GAS: b('Falta de gás (carga baixa)',
    'SH alto e SC baixo ou zero. O condensador não forma coluna de líquido, o visor mostra bolhas e o evaporador termina de evaporar cedo (seco no fim). Em capilar e orifício fixo, SH alto já indica carga baixa. Procure o vazamento com detector, repare, faça vácuo e carregue pela massa (ou pelo SH alvo).',
    'Está faltando gás no aparelho, quase sempre por um pequeno vazamento. Por isso ele gela pouco. O técnico vai achar o ponto de vazamento, consertar e recolocar a quantidade certa de gás.'),
  FILTRO_SECADOR_OBSTRUIDO: b('Filtro secador obstruído',
    'SH alto, SC alto e ΔT entre entrada e saída do filtro acima de 2 K. O filtro gela, aparece geada ou orvalho na saída e há flash gas (bolhas) depois dele. Recolha o gás, troque o filtro, faça vácuo e carregue de novo; investigue a origem da sujeira ou da umidade.',
    'Uma peça de limpeza do circuito, o filtro, entupiu e atrapalha a passagem do gás. É como um filtro de café entupido. O técnico vai trocar o filtro e conferir o motivo da sujeira.'),
  ORIFICIO_RESTRITO: b('Orifício ou expansão restrita',
    'SH alto e SC alto com ΔT do filtro até 2 K (ou não medido). A evaporação termina cedo, no 1º passe, com geada na entrada do evaporador. Verifique capilar entupido, orifício ou pistão obstruído, VET com orifício pequeno ou bulbo/equalizador com problema, e a VEE com abertura travada.',
    'A passagem que dosa o gás para a parte gelada está entupida ou pequena demais. O gás não chega direito ao evaporador e o aparelho gela pouco. O técnico vai limpar ou trocar essa peça.'),
  RETORNO_DE_LIQUIDO: b('Retorno de líquido (SH abaixo de 3 K)',
    'SH total abaixo de 3 K: o líquido atravessa os 3 passes do evaporador e sobe pela sucção até o compressor, com geada na linha. Risco de golpe de líquido: compressor com carcaça gelada e barulho de batida. Cheque excesso de gás, VET aberta demais ou bulbo solto, VEE sem controle, ventilador do evaporador parado ou gelo na serpentina.',
    'Gás ainda líquido está chegando ao compressor, que só deve receber vapor. Isso pode quebrar o motor. O técnico vai corrigir a causa agora, por exemplo o excesso de gás ou a regulagem da válvula.'),
  EFEITO_HUNTING: b('Efeito hunting (orifício com menos de 70% de carga)',
    'VET com carga do evaporador abaixo de 70% da capacidade do orifício: a válvula abre e fecha em ondas e o SH oscila, avançando e recuando a frente de evaporação. Troque por um orifício menor, ajuste o superaquecimento e confirme o bulbo isolado e bem fixado.',
    'A válvula que dosa o gás está grande demais para a carga e fica abrindo e fechando sem parar. O aparelho oscila e gasta mais. O técnico vai trocar a peça por uma menor e regular.'),
  CONDENSADOR_SUJO: b('Condensador sujo ou ventilador parado',
    'CTOA acima da faixa, alta pressão alta e descarga quente no compressor (alerta secundário), com o condensador espalhando a condensação por quase todo o trocador. Limpe a serpentina, confira o ventilador e o capacitor, o fluxo de ar e a recirculação; excluídos esses, suspeite de excesso de gás ou ar no sistema.',
    'A parte de fora do aparelho está suja ou o ventilador não está girando, e o calor não sai. O aparelho esquenta, gasta mais energia e corre risco de queimar o compressor. O técnico vai limpar e consertar o ventilador.'),
});

// ── Sumário Visual de Estados Físicos ───────────────────────────────────────

export const ESTADOS_FISICOS = [
  'vapor_superaquecido_descarga',
  'mistura_condensando',
  'liquido_subresfriado',
  'mistura_apos_expansao',
  'vapor_superaquecido_succao',
  'flash_gas',
  'liquido_na_succao',
] as const;
export type EstadoFisicoId = (typeof ESTADOS_FISICOS)[number];

export interface ItemEstadoFisico {
  readonly id: EstadoFisicoId;
  readonly nome: string;
  /** Onde o estado aparece no circuito (trecho, em palavras). */
  readonly onde: string;
  readonly tecnico: string;
  readonly cliente: string;
}

const e = (id: EstadoFisicoId, nome: string, onde: string, tecnico: string, cliente: string): ItemEstadoFisico =>
  Object.freeze({ id, nome, onde, tecnico, cliente });

export const SUMARIO_ESTADOS_FISICOS: Readonly<Record<EstadoFisicoId, ItemEstadoFisico>> = Object.freeze({
  vapor_superaquecido_descarga: e('vapor_superaquecido_descarga', 'Vapor superaquecido de alta pressão',
    'Descarga do compressor e primeiro trecho do condensador',
    'Vapor acima da temperatura de saturação da alta pressão. Cede calor sensível até chegar à saturação (desuperaquecimento) e só depois começa a condensar. Temperatura de descarga limitada a 107 a 135 °C conforme o compressor.',
    'Gás muito quente e comprimido que sai do compressor. Ainda não virou líquido.'),
  mistura_condensando: e('mistura_condensando', 'Mistura de líquido e vapor condensando',
    'Trecho central do condensador',
    'Região bifásica: a pressão de alta é constante e a temperatura é a de condensação (bolha, em misturas com glide). O calor retirado é latente e a fração de vapor cai de 1 a 0 até a saída.',
    'No meio da parte de fora, o gás vai virando líquido aos poucos, como o vapor que vira gotas num espelho frio.'),
  liquido_subresfriado: e('liquido_subresfriado', 'Líquido sub-resfriado',
    'Último trecho do condensador, tanque, filtro, visor e válvula',
    'Líquido abaixo da temperatura de saturação da alta pressão; o SC mede esse excesso de frio (3 a 8 K sem reservatório, 0 a 3 K com tanque). Garante líquido puro até a expansão. Meça o SC antes do tanque.',
    'Líquido já frio, sem nenhuma bolha, pronto para ir ao evaporador. É o que se quer ver na linha.'),
  mistura_apos_expansao: e('mistura_apos_expansao', 'Mistura de líquido e vapor de baixa pressão',
    'Saída da válvula de expansão e evaporador',
    'Depois da expansão a pressão cai e parte do líquido evapora de imediato (título de entrada de cerca de 0,2). No evaporador o resto ferve absorvendo calor latente, a temperatura constante, até o título 1.',
    'Ao passar pela válvula o gás perde pressão, fica muito frio e vira uma mistura de líquido e vapor. É aqui que o frio aparece.'),
  vapor_superaquecido_succao: e('vapor_superaquecido_succao', 'Vapor superaquecido de baixa pressão',
    'Fim do evaporador, linha de sucção e entrada do compressor',
    'Vapor depois da evaporação completa, acima da saturação da baixa; o SH mede esse excesso (3 a 6 K na saída do evaporador, 8 a 17 K total na sucção com VET). Abaixo de 3 K há risco de líquido no compressor.',
    'Gás já inteiramente em vapor, um pouco mais quente que o necessário, voltando seguro ao compressor.'),
  flash_gas: e('flash_gas', 'Flash gas (bolhas na linha de líquido)',
    'Visor e linha de líquido, quando há falha',
    'Vapor formado na linha de líquido por perda de pressão (filtro obstruído, linha restrita) ou por SC insuficiente (falta de gás, condensador sujo). Reduz a vazão da válvula e a capacidade do evaporador.',
    'Bolhas aparecendo onde só deveria haver líquido. É sinal de falta de gás ou de entupimento. Prejudica o desempenho.'),
  liquido_na_succao: e('liquido_na_succao', 'Líquido na sucção (retorno de líquido)',
    'Linha de sucção e entrada do compressor, quando há falha',
    'Líquido que não evaporou chega ao compressor (SH abaixo de 3 K). Lava o óleo e pode causar golpe de líquido nas válvulas e nos pistões. Sinais: geada ou suor na sucção e carcaça gelada.',
    'Gás ainda líquido chegando ao compressor, o que pode quebrá-lo. Precisa de correção imediata.'),
});

export const LISTA_ESTADOS_FISICOS: readonly ItemEstadoFisico[] = Object.freeze(ESTADOS_FISICOS.map((id) => SUMARIO_ESTADOS_FISICOS[id]));
