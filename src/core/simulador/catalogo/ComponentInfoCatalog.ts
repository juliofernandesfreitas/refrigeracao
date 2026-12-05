/**
 * Catálogo auditável de componentes do simulador: para cada peça, o texto técnico de campo
 * (função, onde medir, faixas típicas, sintomas de falha) e o texto simplificado do modo
 * "Explicar ao Cliente". Só texto; as faixas citadas seguem src/core/perfis.ts e as regras de
 * docs/teoria/regras-em-uso.md. Texto do cliente não usa siglas (SH, SC, ΔT...).
 */
import { CONSTRUCOES_COMPRESSOR, PRINCIPIOS_COMPRESSOR, type ConstrucaoCompressor, type PrincipioCompressor } from '../model/compressor';
import { ORIFICIOS_VET, type OrificioVET } from '../model/expansao';

/** Lembrete obrigatório onde o SC é lido: sempre ANTES do tanque de líquido. */
export const NOTA_SC_ANTES_DO_TANQUE =
  'Meça o SC (sub-resfriamento) na saída do condensador, ANTES do tanque de líquido. Depois do tanque o líquido fica saturado e o SC deixa de ser confiável.';

export interface TextoTecnico {
  readonly funcao: string;
  readonly ondeMedir: string;
  /** Faixas típicas de SH, SC e ΔT que dizem respeito à peça. */
  readonly faixasTipicas: string;
  readonly sintomasFalha: string;
  /** Só nas peças onde o SC é lido ou perdido (condensador e tanque de líquido). */
  readonly notaSC?: string;
}

export interface ComponentInfo {
  readonly id: string;
  readonly nome: string;
  readonly tecnico: TextoTecnico;
  readonly cliente: string;
}

const item = (id: string, nome: string, tecnico: TextoTecnico, cliente: string): ComponentInfo =>
  Object.freeze({ id, nome, tecnico: Object.freeze(tecnico), cliente });

const FAIXA_SH_SUCCAO = 'SH total na sucção de 8 a 17 K em sistemas com VET; abaixo de 3 K é risco de retorno de líquido.';

// ── Compressor por princípio ────────────────────────────────────────────────

export const INFO_PRINCIPIO: Readonly<Record<PrincipioCompressor, ComponentInfo>> = Object.freeze({
  alternativo: item('compressor_alternativo', 'Compressor alternativo (pistão)', {
    funcao: 'Pistão e biela aspiram o vapor na sucção e o comprimem contra as válvulas de descarga. Cobre da geladeira à câmara fria; é o mais tolerante a variação de carga.',
    ondeMedir: 'Pressão na válvula de serviço de sucção e de descarga; temperatura na linha de sucção a cerca de 15 cm do compressor e na descarga; corrente (A) de cada fase contra a placa.',
    faixasTipicas: `${FAIXA_SH_SUCCAO} Temperatura de descarga abaixo de 107 °C (hermético de refrigeração) ou 130 °C (alternativo padrão).`,
    sintomasFalha: 'Válvula de descarga ou palheta quebrada: baixa pressão alta, alta pressão baixa e corrente baixa. Retorno de líquido: carcaça gelada e suando, barulho de batida. Descarga acima do limite: óleo carbonizado.',
  }, 'Funciona como uma bomba de bicicleta: um pistão sobe e desce e empurra o gás. É o tipo mais comum em geladeiras e câmaras frias e aguenta bem o uso do dia a dia.'),
  scroll: item('compressor_scroll', 'Compressor scroll', {
    funcao: 'Duas espirais, uma fixa e outra orbital, aprisionam e comprimem o vapor em bolsas cada vez menores. Compressão contínua, silenciosa e com poucas peças móveis; muito usado em ar-condicionado e câmaras.',
    ondeMedir: 'Pressões de sucção e descarga nas válvulas de serviço; temperatura de descarga na linha, a 15 cm da saída; corrente e sentido de rotação (scroll trifásico gira só para um lado).',
    faixasTipicas: `${FAIXA_SH_SUCCAO} Descarga abaixo de 130 °C (scroll padrão) ou 135 °C (Copeland).`,
    sintomasFalha: 'Rotação invertida: barulho, não bombeia e a baixa não cai. Espirais gastas ou com vazamento interno: pressões se igualam com o compressor ligado. Retorno de líquido repetido arranha as espirais.',
  }, 'Duas peças em espiral giram uma contra a outra e espremem o gás aos poucos. É mais silencioso e suave que o de pistão, por isso aparece muito em ar-condicionado.'),
  parafuso: item('compressor_parafuso', 'Compressor parafuso', {
    funcao: 'Dois rotores helicoidais engrenados comprimem o vapor ao longo do comprimento. Capacidade grande e contínua, com óleo injetado que veda, lubrifica e refrigera; exige separador de óleo eficiente.',
    ondeMedir: 'Pressão de sucção, de descarga e do óleo; temperatura de descarga e do óleo; corrente; posição do controle de capacidade (válvula de deslizamento).',
    faixasTipicas: 'SH na sucção de 5 a 10 K e SC de 3 a 8 K na saída do condensador. Temperatura de descarga em geral entre 70 e 95 °C, com o óleo bem separado.',
    sintomasFalha: 'Pressão de óleo baixa ou óleo escuro: filtro de óleo entupido ou separador saturado. Descarga muito alta: falta de injeção de óleo. Ruído metálico: rotor ou mancal gasto.',
  }, 'Dois parafusos gigantes giram juntos e empurram o gás para frente sem parar. Usado em equipamentos grandes, como câmaras industriais e chillers.'),
  centrifugo: item('compressor_centrifugo', 'Compressor centrífugo (turbo)', {
    funcao: 'Um impelidor em altíssima rotação acelera o vapor, e o difusor transforma velocidade em pressão. Só compensa em grande capacidade (chillers de centenas de TR) e trabalha com baixa relação de compressão.',
    ondeMedir: 'Pressões de evaporador e condensador no painel; temperatura de saída e de entrada da água; abertura das palhetas-guia; corrente e vibração do mancal.',
    faixasTipicas: 'SH no evaporador de 0,5 a 2 K (evaporador alagado) e SC de 3 a 6 K. A diferença de pressão entre condensador e evaporador não pode cair abaixo do mínimo do fabricante, senão ocorre surge.',
    sintomasFalha: 'Surge (pulsação de ruído e corrente): carga baixa demais ou condensador sujo. Vibração alta: mancal ou impelidor. Alta pressão no condensador: tubos sujos ou ar no sistema.',
  }, 'Uma hélice muito rápida joga o gás para fora e o pressiona. Só é usada em máquinas muito grandes, de prédios e fábricas.'),
  rotativo: item('compressor_rotativo', 'Compressor rotativo (pistão rolante)', {
    funcao: 'Um rolo excêntrico gira dentro do cilindro e uma palheta fixa separa sucção e descarga. Pequeno e leve; é o compressor típico de splits e minisplits, em geral com rotação variável (inverter).',
    ondeMedir: 'Pressões na válvula de serviço (split: tomada de manutenção); temperatura de sucção e de descarga; corrente do compressor e frequência no modo teste.',
    faixasTipicas: 'SH de 3 a 6 K na saída do evaporador (split inverter); SH total de 5 a 30 K na sucção do compressor. SC de 3 a 8 K na saída do condensador. CTOA de 8,3 a 12,2 K.',
    sintomasFalha: 'Compressor liga e desarma no térmico: capacitor de partida, falta de gás ou condensador sujo. Baixa muito baixa e corrente baixa: falta de gás. Barulho e líquido na sucção: acumulador cheio.',
  }, 'Um rolo gira dentro de um cilindro e empurra o gás. É pequeno e leve, ideal para ar-condicionado de parede, e ajusta a velocidade para economizar energia.'),
  linear: item('compressor_linear', 'Compressor linear', {
    funcao: 'O pistão é movido direto por um campo eletromagnético, sem biela nem virabrequim. Poucas peças de atrito, rendimento alto e capacidade ajustável pela amplitude do movimento; usado em geladeiras de alta eficiência.',
    ondeMedir: 'Tensão e corrente na entrada do compressor (placa de comando); pressão de baixa pelo registro de serviço soldado; temperatura de evaporação na saída do evaporador.',
    faixasTipicas: 'Capilar: pelo SH alvo de 5 a 12 K na sucção. Carga de massa mínima (dezenas de gramas): meça na balança de precisão.',
    sintomasFalha: 'Não parte e a placa de comando pisca código: bobina, sensor de posição ou placa. Estala batendo: amplitude alta demais ou carga errada. Não gela: perda de capacidade por vazamento no sistema.',
  }, 'Um ímã empurra o pistão de um lado para outro direto, sem peças girando. Quase não faz barulho e gasta pouco. Aparece em geladeiras mais modernas.'),
  palhetas: item('compressor_palhetas', 'Compressor rotativo de palhetas', {
    funcao: 'Um rotor excêntrico com palhetas deslizantes cria câmaras que diminuem de volume. Compacto e equilibrado; aparece em ar-condicionado automotivo, transporte e pequenos sistemas.',
    ondeMedir: 'Pressões na sucção e descarga; temperatura de descarga; corrente e rotação; aperto e estado da correia quando acionado por polia.',
    faixasTipicas: `${FAIXA_SH_SUCCAO} Descarga abaixo de 130 °C.`,
    sintomasFalha: 'Palheta travada ou gasta: capacidade baixa, pressões que quase não se afastam. Falta de óleo: barulho e superaquecimento. Retorno de líquido: palhetas quebram.',
  }, 'Um rotor com lâminas deslizantes gira e vai apertando o gás aos poucos. É compacto e comum em ar-condicionado de carro.'),
});

// ── Compressor por construção ───────────────────────────────────────────────

export const INFO_CONSTRUCAO: Readonly<Record<ConstrucaoCompressor, ComponentInfo>> = Object.freeze({
  hermetico: item('construcao_hermetico', 'Construção hermética (carcaça soldada)', {
    funcao: 'Motor e compressor dentro de uma carcaça de aço soldada, resfriados pelo próprio vapor de sucção. Sem selo no eixo, logo sem vazamento por ali; não é reparável em campo.',
    ondeMedir: 'Pressões nas tomadas de serviço; temperatura da carcaça e da linha de sucção; resistência e isolamento do motor com megôhmetro (terminais C, S e R).',
    faixasTipicas: 'O vapor de sucção resfria o motor: mantenha SH total na sucção em 8 a 17 K (VET) e descarga abaixo de 107 °C. Abaixo de 3 K de SH o líquido lava o óleo.',
    sintomasFalha: 'Motor queimado: cheiro de queimado, ácido no óleo, isolamento baixo. Travado: disjuntor desarma na partida. Defeito interno mecânico: pressões se igualam.',
  }, 'O motor e o compressor ficam juntos, fechados dentro de uma carcaça de aço. Dura muitos anos e quase não vaza, mas quando estraga é trocado inteiro.'),
  semi_hermetico: item('construcao_semi_hermetico', 'Construção semi-hermética (carcaça parafusada)', {
    funcao: 'Motor e compressor numa carcaça fechada por tampas parafusadas, com vedações de junta. Pode ser aberto para trocar válvulas, pistões ou o motor.',
    ondeMedir: 'Pressões nas válvulas de serviço; nível de óleo no visor do cárter; temperatura da carcaça e da descarga; resistência do motor; vazamentos nas juntas.',
    faixasTipicas: 'SH total na sucção de 8 a 17 K, descarga abaixo de 130 °C. Nível do óleo no visor entre ¼ e ¾ com o compressor em regime.',
    sintomasFalha: 'Óleo escuro ou sem nível: retorno de óleo ruim ou carter diluído. Vazamento nas juntas: manchas de óleo nas tampas. Motor queimado: ácido no óleo; lavar o sistema antes de trocar.',
  }, 'Parecido com o selado, mas a tampa é parafusada: o técnico pode abrir e consertar por dentro sem trocar o compressor todo. É comum em câmaras frias e supermercados.'),
  aberto: item('construcao_aberto', 'Construção aberta (motor externo)', {
    funcao: 'O compressor fica separado do motor, ligado por eixo, correia ou acoplamento. Selo mecânico no eixo veda o gás. Permite usar motor elétrico ou a gasolina e é o mais fácil de reparar.',
    ondeMedir: 'Selo do eixo e juntas (detector de vazamento); alinhamento e tensão da correia; pressões nas válvulas; temperatura do cárter e da descarga.',
    faixasTipicas: 'SH total na sucção de 8 a 17 K. Sem resfriamento da sucção sobre o motor: a descarga fica mais alta, mantenha abaixo de 130 °C.',
    sintomasFalha: 'Vazamento de óleo e gás pelo selo, principalmente depois de parado muito tempo. Correia solta ou desalinhada: capacidade baixa e ruído. Acoplamento gasto: vibração.',
  }, 'O motor fica de fora e o compressor aciona por uma correia ou um eixo. É o mais fácil de consertar e é usado em caminhão frigorífico e indústria. Precisa vigiar o vedador do eixo.'),
});

// ── Orifícios da VET ────────────────────────────────────────────────────────

const ORDEM_ORIFICIO: Readonly<Record<OrificioVET, string>> = {
  '0X': 'o menor da série', '00': 'o 2º menor', '01': 'o 3º menor', '02': 'de tamanho médio-pequeno (ponto de partida mais comum)',
  '03': 'de tamanho médio', '04': 'de tamanho médio-grande', '05': 'grande', '06': 'o maior da série',
};

function infoOrificio(o: OrificioVET): ComponentInfo {
  const nome = ORDEM_ORIFICIO[o];
  return item(`orificio_vet_${o}`, `Orifício da VET ${o}`, {
    funcao: `O orifício ${o} é ${nome} entre os orifícios intercambiáveis 0X, 00, 01, 02, 03, 04, 05 e 06. A capacidade nominal cresce a cada número; o valor exato (kW ou TR) depende do fluido e da faixa de temperatura e vem na tabela do fabricante.`,
    ondeMedir: 'Gravado no corpo do orifício e no código da válvula. Confirme com a placa da unidade e com a carga real do evaporador: é o orifício que dimensiona a vazão, não a válvula.',
    faixasTipicas: 'Carga do evaporador entre 70% e 100% da capacidade do orifício: SH estável (3 a 6 K em câmara de resfriados). Abaixo de 70% o orifício fica folgado e a válvula oscila (efeito hunting).',
    sintomasFalha: 'Orifício pequeno demais: SH alto, evaporador faminto e geada só na entrada. Orifício grande demais: SH oscila (hunting) e pode haver retorno de líquido nas partidas.',
  }, `Pequena peça que decide quanto gás passa para o evaporador. Existem oito tamanhos, do menor ao maior, e o técnico escolhe o certo para o tamanho da câmara ou do aparelho. Esta é a de número ${o}.`);
}

export const INFO_ORIFICIO_VET: Readonly<Record<OrificioVET, ComponentInfo>> = Object.freeze(
  Object.fromEntries(ORIFICIOS_VET.map((o) => [o, infoOrificio(o)])) as Record<OrificioVET, ComponentInfo>);

// ── Demais componentes do circuito ──────────────────────────────────────────

export const IDS_COMPONENTES = [
  'condensador', 'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'capilar', 'orificio_fixo',
  'vet_interna', 'vet_externa', 'vee', 'evaporador', 'acumulador', 'separador_oleo', 'pressostato_alta', 'pressostato_baixa',
] as const;
export type IdComponente = (typeof IDS_COMPONENTES)[number];

export const INFO_COMPONENTES: Readonly<Record<IdComponente, ComponentInfo>> = Object.freeze({
  condensador: item('condensador', 'Condensador', {
    funcao: 'Troca calor com o ar (ou a água), tira o superaquecimento do vapor de descarga, condensa e sub-resfria o líquido. O primeiro trecho desuperaquece, o do meio condensa, o último sub-resfria.',
    ondeMedir: 'Pressão de alta na válvula de serviço ou na linha de líquido; temperatura do tubo na saída (SC) e do ar de entrada para o CTOA; corrente do ventilador.',
    faixasTipicas: 'SC de 3 a 8 K em sistemas sem reservatório (AC); 0 a 3 K em sistemas com tanque. CTOA (condensação menos ar de entrada) de 8,3 a 16,7 K em AC e 8,3 a 11,1 K em refrigeração; 5,6 a 8,3 K em baixa temperatura.',
    sintomasFalha: 'Sujo ou ventilador parado: alta pressão alta, CTOA acima da faixa, descarga quente e corrente alta. Falta de gás: SC zero e bolhas no visor. Excesso de gás: SC muito alto e alta pressão alta.',
    notaSC: NOTA_SC_ANTES_DO_TANQUE,
  }, 'É o radiador de fora do aparelho. Ele joga para o ar o calor que foi tirado de dentro e faz o gás virar líquido de novo. Se estiver sujo ou o ventilador parar, o sistema esquenta, gasta mais e gela menos.'),
  tanque_liquido: item('tanque_liquido', 'Tanque de líquido', {
    funcao: 'Guarda o líquido que o sistema não está usando e garante líquido puro na válvula de expansão quando a carga varia (degelo, ligar e desligar de ventiladores). Também recolhe o gás no pump-down.',
    ondeMedir: 'Visor ou nível na lateral do tanque; temperatura do tubo antes (saída do condensador) e depois dele; válvula de saída de líquido.',
    faixasTipicas: 'SC de 0 a 3 K em sistemas com tanque. Depois do tanque o líquido está saturado: não use essa leitura para o SC.',
    sintomasFalha: 'Nível baixo ou vazio: falta de gás, bolhas no visor. Tanque cheio demais: líquido volta ao condensador, alta pressão alta. Válvula de saída semiaberta: queda de pressão e flash gas.',
    notaSC: NOTA_SC_ANTES_DO_TANQUE,
  }, 'Um reservatório que guarda um pouco de gás líquido para o sistema usar quando precisar. Funciona como a caixa-d’água de casa.'),
  filtro_secador: item('filtro_secador', 'Filtro secador', {
    funcao: 'Retém sujeira e partículas com a malha e absorve umidade e ácido com o dessecante (peneira molecular ou sílica). Instalado na linha de líquido, antes do visor e da válvula de expansão.',
    ondeMedir: 'Temperatura do tubo na entrada e na saída do filtro, com termômetro de contato; ΔT entre os dois lados; cor do indicador de umidade no visor.',
    faixasTipicas: 'ΔT entre entrada e saída de até 2 K. Acima de 2 K o filtro está obstruído e deve ser trocado. Troque sempre que abrir o sistema.',
    sintomasFalha: 'Obstruído: ΔT maior que 2 K, geada ou orvalho na saída, flash gas (bolhas) depois dele e SH alto com SC alto. Saturado de umidade: indicador muda de cor e a válvula pode congelar.',
  }, 'Peneira que segura sujeira e retém a umidade do gás, como o filtro de uma máquina de café. Se entupir, o aparelho gela pouco. Deve ser trocado a cada manutenção.'),
  visor_liquido: item('visor_liquido', 'Visor de líquido', {
    funcao: 'Janela de vidro na linha de líquido que mostra se está passando líquido puro ou líquido com bolhas (flash gas). Muitos modelos trazem indicador de umidade que muda de cor.',
    ondeMedir: 'Linha de líquido logo depois do filtro secador e antes da válvula de expansão; olhe com o sistema em regime e a ventilação do condensador ligada.',
    faixasTipicas: 'Visor limpo a plena carga é sinal de carga correta em sistemas com reservatório. Bolhas contínuas indicam falta de gás ou queda de pressão antes do visor; espuma na partida é normal por alguns segundos.',
    sintomasFalha: 'Bolhas contínuas: falta de gás, filtro obstruído ou linha de líquido restrita. Indicador de umidade mudou de cor: filtro saturado, troque. Vidro embaçado ou com óleo: leitura enganosa.',
  }, 'Uma janelinha que mostra se o gás está passando bem líquido ou cheio de bolhas. Com bolhas, normalmente falta gás ou há algo entupido.'),
  solenoide: item('solenoide', 'Válvula solenoide', {
    funcao: 'Abre e fecha a linha de líquido por comando elétrico. Fecha ao desligar o termostato para fazer o pump-down e evitar migração de líquido ao compressor; abre para liberar o líquido ao evaporador.',
    ondeMedir: 'Bobina: tensão e continuidade; corpo: calor do fluxo (sem passagem quando fechada); temperatura antes e depois da válvula.',
    faixasTipicas: 'Queda de temperatura entre antes e depois da solenoide aberta: até 1 K. Maior que isso indica restrição na passagem ou impurezas.',
    sintomasFalha: 'Não abre: evaporador sem líquido, SH alto e baixa pressão muito baixa. Não fecha bem: líquido passa com o compressor parado e volta na partida, com risco de golpe de líquido. Bobina queimada: sem campo magnético.',
  }, 'É uma torneira elétrica: fecha quando o equipamento desliga e abre quando liga. Protege o compressor.'),
  capilar: item('capilar', 'Tubo capilar', {
    funcao: 'Tubo de cobre de diâmetro muito pequeno e comprimento fixo que causa a queda de pressão entre o condensador e o evaporador. Sem partes móveis; a vazão depende só das pressões, por isso a carga de gás é crítica.',
    ondeMedir: 'Entrada e saída do capilar (temperatura do tubo); SH na sucção; massa de gás na balança e SH alvo pelo bulbo úmido do retorno e bulbo seco externo.',
    faixasTipicas: 'SH total na sucção de 5 a 12 K; SC de 3 a 8 K na saída do condensador (AC com capilar). Sem reservatório: pouco gás a mais já perde desempenho.',
    sintomasFalha: 'Obstruído (parcial ou total): geada antes do ponto de obstrução, baixa pressão muito baixa, SH alto. Capilar curto demais: SH baixo e retorno de líquido. Umidade pode congelar na saída.',
  }, 'Um tubinho fino que reduz a pressão do gás de forma fixa. Não tem peça móvel. Se entupir, o aparelho para de gelar.'),
  orificio_fixo: item('orificio_fixo', 'Orifício fixo (pistão)', {
    funcao: 'Pistão com um furo calibrado, preso ao corpo do conector na entrada do evaporador. Mesma ideia do capilar: abertura fixa, sem ajuste. Dosa melhor em splits e bombas de calor.',
    ondeMedir: 'Tamanho do furo gravado no pistão (confira a placa); SH na sucção; SC na saída do condensador; temperatura na entrada do evaporador.',
    faixasTipicas: 'SH total de 5 a 12 K na sucção; SC de 3 a 8 K em AC com orifício. Usa o SH alvo (bulbo úmido do retorno e bulbo seco externo) para fechar a carga.',
    sintomasFalha: 'Pistão preso ou furo obstruído: geada na entrada, SH alto e baixa pressão muito baixa. Pistão errado para o fluido: SH ou SC fora da faixa em qualquer condição. Fluido passando por fora do pistão: SH baixo.',
  }, 'Uma peça com um furinho de tamanho fixo na entrada do evaporador. Também não muda a abertura. Se suja, o aparelho para de gelar.'),
  vet_interna: item('vet_interna', 'VET com equalização interna', {
    funcao: 'Válvula termostática: o bulbo na saída do evaporador sente a temperatura da sucção e a mola e o diafragma ajustam a abertura para manter o SH. Equalização interna: a pressão do evaporador chega ao diafragma por dentro do corpo, sem tubo externo.',
    ondeMedir: 'Bulbo preso na linha de sucção, na saída do evaporador, às 10 ou 2 horas, bem isolado; leia a temperatura no bulbo e a pressão na sucção para calcular o SH.',
    faixasTipicas: 'Indicada só para evaporadores com baixa perda de carga (uma só entrada). SH de 5 a 7 K no AC com VET (faixa útil 4 a 14 K); 3 a 6 K em média temperatura; 1 a 3 K em baixa temperatura.',
    sintomasFalha: 'Perda de carga alta no evaporador (distribuidor ou serpentina longa): SH alto e queda de capacidade. Bulbo solto ou mal isolado: SH baixo e retorno de líquido. Perda de carga da válvula: SH alto.',
  }, 'Válvula automática que dosa o gás conforme o frio da saída do evaporador. Esta versão lê a pressão por dentro, e é usada em evaporadores pequenos e simples.'),
  vet_externa: item('vet_externa', 'VET com equalização externa', {
    funcao: 'Mesma válvula termostática, mas um tubo fino (equalizador) leva a pressão da saída do evaporador direto ao diafragma. Compensa a perda de carga do distribuidor e da serpentina e mantém o SH correto.',
    ondeMedir: 'Bulbo na sucção na saída do evaporador; equalizador ligado na sucção depois do bulbo, a jusante; pressão na sucção para calcular o SH.',
    faixasTipicas: 'Usada em câmaras e evaporadores com distribuidor. SH de 3 a 6 K em câmara de resfriados e média temperatura; 1 a 3 K em baixa temperatura; 5 a 7 K em AC.',
    sintomasFalha: 'Equalizador entupido ou dobrado: a válvula age como interna e o SH fica alto. Equalizador ligado antes do bulbo: leitura errada. Bulbo mal fixado: oscilação do SH ou retorno de líquido.',
  }, 'Também dosa o gás automaticamente, mas lê a pressão por um tubinho extra, mais exato. É a usada em câmaras frias e evaporadores grandes.'),
  vee: item('vee', 'Válvula de expansão eletrônica (VEE)', {
    funcao: 'Motor de passo abre e fecha a válvula em centenas de posições, comandado pela placa a partir de sensores de temperatura e pressão (S1/S2). Controla o SH com precisão em inverter, VRF e chillers.',
    ondeMedir: 'Sensor S2 na saída do evaporador (SH) e sensor de pressão ou de temperatura na sucção; leia a abertura em passos pela placa ou pelo controlador; tensão nas bobinas.',
    faixasTipicas: 'SH de 3 a 6 K na saída do evaporador (inverter); SH total de 5 a 30 K na sucção. Teste em modo de resfriamento forçado por cerca de 20 minutos.',
    sintomasFalha: 'Motor de passo preso: abertura fixa, SH alto ou baixo sem resposta. Sensor desajustado ou desligado: placa trabalha às cegas. Sem comunicação com a placa: erro no controlador.',
  }, 'Válvula comandada por computador. Um motorzinho abre e fecha com muita precisão, de acordo com os sensores. É a usada em ar-condicionado inverter e em sistemas grandes.'),
  evaporador: item('evaporador', 'Evaporador', {
    funcao: 'O líquido entra em baixa pressão, ferve e absorve o calor do ar ou da água; no fim do trocador o vapor ainda recebe calor e sai superaquecido. É onde o frio é produzido.',
    ondeMedir: 'Pressão de baixa; temperatura do tubo na saída (SH) e do ar de retorno e de insuflamento; ΔT do ar entre entrada e saída; gelo na serpentina.',
    faixasTipicas: 'ΔT do ar entre retorno e saída de 9,4 a 11,7 K em AC. DTD (ar de retorno menos temperatura de evaporação) de 16,6 a 22,2 K em AC e de 3,9 a 7,3 K em câmaras. SH de 3 a 6 K (câmara) e 5 a 7 K (AC com VET).',
    sintomasFalha: 'Serpentina suja ou gelo: ΔT do ar baixo e baixa pressão baixa. Evaporador faminto: SH alto e geada só na entrada. Inundado: SH abaixo de 3 K, retorno de líquido. Ventilador parado: congela e perde capacidade.',
  }, 'É a parte de dentro que fica gelada e esfria o ar do ambiente. O gás ferve ali e absorve o calor. Se estiver sujo ou congelado, o frio fica fraco.'),
  acumulador: item('acumulador', 'Acumulador de sucção', {
    funcao: 'Reservatório na linha de sucção, antes do compressor, que retém o líquido que sai do evaporador e deixa só o vapor passar. Devolve óleo e líquido aos poucos, por um orifício calibrado, para proteger o compressor.',
    ondeMedir: 'Corpo do acumulador (temperatura: gelado e suando indica líquido preso); sucção na entrada e na saída; orifício de retorno de óleo.',
    faixasTipicas: 'SH total na saída do acumulador de 8 a 17 K (VET) e nunca abaixo de 3 K. O corpo frio e com gelo, com SH alto, indica líquido retido.',
    sintomasFalha: 'Cheio de líquido: corpo gelado, retorno de óleo ruim ou líquido ao compressor. Orifício de óleo entupido: óleo preso e compressor sem lubrificação. Furo no tubo interno: líquido passa direto.',
  }, 'Um copo de segurança antes do compressor que segura qualquer gás ainda líquido. O compressor só deve receber vapor, pois líquido o quebra.'),
  separador_oleo: item('separador_oleo', 'Separador de óleo', {
    funcao: 'Fica na linha de descarga e separa o óleo arrastado pelo vapor quente, devolvendo-o ao cárter do compressor. Evita que óleo se acumule no evaporador, o que é crítico em baixa temperatura e em parafusos.',
    ondeMedir: 'Corpo do separador e linha de retorno de óleo (temperatura: quente na descarga, retorno morno e intermitente); nível de óleo no visor do cárter do compressor.',
    faixasTipicas: 'Temperatura do separador próxima à da descarga (70 a 130 °C conforme o compressor). Linha de retorno de óleo abre e fecha em ciclos: sem passagem de óleo por muito tempo indica defeito.',
    sintomasFalha: 'Boia presa fechada: cárter sem óleo e compressor trava por falta de lubrificação. Boia aberta ou sem separação: gás quente passa pelo retorno e desperdiça capacidade. Corpo frio na descarga: sem fluxo.',
  }, 'Um filtro que retira o óleo do gás quente e devolve ao motor. Mantém o compressor sempre lubrificado.'),
  pressostato_alta: item('pressostato_alta', 'Pressostato de alta', {
    funcao: 'Interruptor que desliga o compressor quando a pressão de descarga passa do limite seguro. Protege contra alta pressão por condensador sujo, ventilador parado, excesso de gás ou ar no sistema.',
    ondeMedir: 'Ligado à linha de descarga, entre o compressor e a primeira válvula de bloqueio; pressão de corte e de religa lidas com o manifold e um multímetro nos contatos.',
    faixasTipicas: 'Corte alguns bar abaixo da válvula de segurança e conforme a placa do fluido (R-404A, R-134a e R-32 têm pressões diferentes). CTOA acima de 16,7 K (AC) ou 11,1 K (refrigeração) leva o sistema ao desarme.',
    sintomasFalha: 'Desarma com frequência: condensador sujo, ventilador parado, excesso de gás ou não condensáveis. Contatos presos: não protege. Tubo capilar de captação entupido: não lê a pressão.',
  }, 'Chave de segurança que desliga o aparelho se a pressão ficar alta demais, como a panela de pressão, evitando quebra e vazamento.'),
  pressostato_baixa: item('pressostato_baixa', 'Pressostato de baixa', {
    funcao: 'Interruptor que desliga o compressor quando a pressão de sucção cai demais (falta de gás, evaporador sem líquido, filtro entupido). Também é usado para controlar o pump-down.',
    ondeMedir: 'Ligado à linha de sucção, entre o evaporador e o compressor; pressão de corte e de religa lidas com o manifold e um multímetro nos contatos.',
    faixasTipicas: 'Corte abaixo da menor pressão de trabalho normal (o equivalente a −5 K da temperatura de evaporação, conforme o fluido) e diferencial de 0,5 a 1,5 bar. Disparo repetido com SH alto indica evaporador faminto.',
    sintomasFalha: 'Desarma e religa (ciclo curto): falta de gás, filtro obstruído, VET travada ou ventilador do evaporador parado. Contatos presos: o compressor roda em vácuo. Diferencial pequeno demais: liga e desliga em intervalos curtos.',
  }, 'Chave de segurança que desliga o aparelho se a pressão ficar baixa demais, o que acontece quando falta gás ou algo entope.'),
});

// ── Acesso ──────────────────────────────────────────────────────────────────

/** Todos os itens do catálogo: 7 princípios, 3 construções, 8 orifícios e 15 componentes (33). */
export const CATALOGO_COMPONENTES: readonly ComponentInfo[] = Object.freeze([
  ...PRINCIPIOS_COMPRESSOR.map((p) => INFO_PRINCIPIO[p]),
  ...CONSTRUCOES_COMPRESSOR.map((c) => INFO_CONSTRUCAO[c]),
  ...ORIFICIOS_VET.map((o) => INFO_ORIFICIO_VET[o]),
  ...IDS_COMPONENTES.map((id) => INFO_COMPONENTES[id]),
]);

export const infoPrincipio = (p: PrincipioCompressor): ComponentInfo => INFO_PRINCIPIO[p];
export const infoConstrucao = (c: ConstrucaoCompressor): ComponentInfo => INFO_CONSTRUCAO[c];
export const infoOrificioVET = (o: OrificioVET): ComponentInfo => INFO_ORIFICIO_VET[o];
export const infoComponente = (id: IdComponente): ComponentInfo => INFO_COMPONENTES[id];

/** Texto técnico do componente em uma única string, na ordem de leitura de campo. */
export function textoTecnicoCompleto(info: ComponentInfo): string {
  const t = info.tecnico;
  return [
    `Função: ${t.funcao}`, `Onde medir: ${t.ondeMedir}`, `Faixas típicas: ${t.faixasTipicas}`,
    ...(t.notaSC ? [`Atenção: ${t.notaSC}`] : []), `Sintomas de falha: ${t.sintomasFalha}`,
  ].join('\n');
}
