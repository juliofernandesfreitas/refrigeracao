/**
 * "Como tirar esta leitura": o que é, onde medir, com que instrumento e o passo a passo de cada
 * leitura do Diagnóstico (as 4 do manifold e as extras; o botão "?" ao lado do nome do campo abre este texto).
 * Linguagem de técnico de campo. Os números citados (60%/100% da corrente, 2 K no filtro, 15 cm)
 * são os mesmos que o app já usa (docs/teoria/regras-em-uso.md); mudar um deles exige o ok do Júlio.
 */
export interface ComoMedir {
  /** O que é a leitura e para que o app usa. */
  oQue: string;
  /** Ponto do sistema onde medir. */
  onde: string;
  /** Instrumento. */
  instrumento: string;
  /** Passo a passo. */
  passos: string[];
  /** Erros comuns e segurança. */
  cuidados?: string[];
}

const REGIME = 'Sistema ligado e em regime há 10 a 20 minutos, sem degelo e com a porta da câmara fechada.';

export const COMO_MEDIR: Record<string, ComoMedir> = {
  pBaixa: {
    oQue: 'Pressão do lado de baixa (sucção), no manômetro azul do manifold. O app converte essa pressão na temperatura de evaporação (orvalho, já corrigida pela altitude) e com ela calcula o superaquecimento e o DTD.',
    onde: 'Na válvula de serviço da linha de sucção: a tubulação mais grossa, que volta para o compressor. Split: válvula de serviço da linha grossa, na condensadora. Unidade condensadora e câmara: válvula de serviço de sucção do compressor (rotalock) ou tomada Schrader da sucção.',
    instrumento: 'Manifold analógico ou digital, mangueira azul (de preferência com registro na ponta, para perder pouco gás).',
    passos: [
      'Confira o fluido na etiqueta e escolha o mesmo no manifold e no app.',
      'Manifold digital: zere com as mangueiras abertas para o ar, antes de ligar no sistema.',
      'Com os registros do manifold fechados, rosqueie a mangueira azul na tomada de sucção. Em válvula rotalock, tire a tampa e dê meia volta na haste para abrir a porta de serviço.',
      'Purgue o ar da mangueira rapidamente.',
      REGIME,
      'Leia e anote junto com a temperatura da sucção, no mesmo momento.',
    ],
    cuidados: [
      'Em split, a linha grossa é a sucção; a fina é o líquido. Não troque as duas.',
      'Ao terminar, volte a haste da rotalock (assentar atrás) antes de tirar a mangueira e recoloque a tampa.',
    ],
  },
  tSuccao: {
    oQue: 'Temperatura do tubo de sucção perto do compressor. Menos a temperatura de evaporação dá o superaquecimento total, que mostra a carga de gás e se o evaporador está bem alimentado. Abaixo de 3 K é risco de retorno de líquido.',
    onde: 'Na linha de sucção, a cerca de 15 cm antes do compressor. Em split, na linha grossa perto da válvula de serviço da condensadora.',
    instrumento: 'Pinça de tubo do manifold digital ou termopar tipo K de contato.',
    passos: [
      'Tire o isolamento do tubo no ponto da medição e limpe o cobre (pano ou lixa fina).',
      'Prenda a pinça num trecho reto, longe de solda e de curva, bem encostada no tubo.',
      'Cubra a pinça com espuma ou fita isolante para o ar ambiente não falsear.',
      REGIME,
      'Leia junto com a pressão de baixa e anote.',
    ],
    cuidados: [
      'Tubo suado ou com gelo: seque antes de prender a pinça.',
      'Ao terminar, recoloque o isolamento do tubo.',
    ],
  },
  pAlta: {
    oQue: 'Pressão do lado de alta, no manômetro vermelho do manifold. O app converte essa pressão na temperatura de condensação (bolha, já corrigida pela altitude) e com ela calcula o sub-resfriamento e o CTOA.',
    onde: 'Na tomada de serviço da linha de líquido (saída do condensador ou do tanque de líquido) ou na tomada de descarga do compressor. Prefira a do líquido, que é a pressão que vale para o sub-resfriamento.',
    instrumento: 'Manifold analógico ou digital, mangueira vermelha com registro na ponta.',
    passos: [
      'Com os registros do manifold fechados, rosqueie a mangueira vermelha na tomada de alta.',
      'Purgue o ar da mangueira rapidamente.',
      REGIME,
      'Leia e anote junto com a temperatura da linha de líquido, no mesmo momento.',
    ],
    cuidados: [
      'Lado de alta tem pressão alta e líquido: use luva e óculos.',
      'R-410A e R-32 trabalham com quase o dobro da pressão do R-22: confira a escala do manômetro e das mangueiras.',
      'Split pequeno que só tem tomada na linha grossa não permite ler a alta pelo manifold.',
    ],
  },
  tLiquido: {
    oQue: 'Temperatura do tubo da linha de líquido na saída do condensador. A temperatura de condensação menos esta dá o sub-resfriamento, que mostra a carga de gás e se o condensador está trocando calor.',
    onde: 'Na saída do condensador, antes do tanque de líquido (quando houver) e antes do filtro secador. Em split, na linha fina perto da válvula de serviço da condensadora.',
    instrumento: 'Pinça de tubo do manifold digital ou termopar tipo K de contato.',
    passos: [
      'Limpe o tubo no ponto da medição (pano ou lixa fina).',
      'Prenda a pinça num trecho reto, bem encostada no tubo.',
      'Cubra a pinça com espuma ou fita isolante.',
      REGIME,
      'Leia junto com a pressão de alta e anote.',
    ],
    cuidados: [
      'Não meça depois do filtro secador nem perto da válvula de expansão: ali a temperatura já caiu.',
      'Sol direto no tubo ou o ar quente do ventilador batendo na pinça sobem a leitura.',
    ],
  },
  tArRetorno: {
    oQue: 'Temperatura do ar que volta para o evaporador, antes de passar na serpentina. Em câmara fria e adega é a temperatura do ambiente refrigerado. Menos a temperatura de evaporação dá o DTD, que mostra se a pressão de baixa está alta ou baixa para aquele ambiente.',
    onde: 'Split e self: na grelha de retorno, no ar que entra no filtro da evaporadora. Câmara e adega: na aspiração do evaporador (lado de trás do forçador, onde o ar é puxado), longe da porta e da lâmpada.',
    instrumento: 'Termômetro digital com sonda de ar (haste ou termopar tipo K solto no ar). Também serve a pinça do manifold, desde que fique no ar e não encostada em metal.',
    passos: [
      REGIME,
      'Coloque a ponta da sonda no fluxo de ar, a uns 5 cm do filtro ou da serpentina, sem encostar na aleta.',
      'Espere o número parar de mexer (30 segundos a 1 minuto).',
      'Anote junto com a pressão de baixa, no mesmo momento.',
    ],
    cuidados: [
      'Não segure a ponta da sonda com a mão: o calor da mão sobe a leitura.',
      'Em câmara, não meça logo depois de abrir a porta nem perto de produto recém-colocado.',
    ],
  },
  tbuRetorno: {
    oQue: 'Temperatura de bulbo úmido do ar que entra na evaporadora: junta calor e umidade num número só. Em sistema com capilar ou orifício fixo, o app usa ela com o ar externo para calcular o superaquecimento alvo e dizer se a carga de gás está certa.',
    onde: 'No mesmo ponto do ar de retorno: no ar que entra na grelha ou no filtro da evaporadora.',
    instrumento: 'Termo-higrômetro digital que mostre bulbo úmido (no visor aparece WB, TW ou "bulbo úmido") ou psicrômetro. Termômetro comum só de °C não serve.',
    passos: [
      REGIME,
      'Ligue o instrumento e deixe ele se acostumar ao ambiente por 2 a 3 minutos: a umidade demora mais que a temperatura para estabilizar.',
      'Coloque a sonda no ar que entra no retorno, sem encostar no filtro.',
      'Mude o visor para bulbo úmido (WB/TW) e espere parar.',
      'Anote. Meça também o ar de entrada do condensador, que o SA alvo precisa dos dois.',
    ],
    cuidados: [
      'O bulbo úmido é sempre menor ou igual ao bulbo seco. Se deu igual ao ar de retorno, o instrumento está mostrando bulbo seco.',
      'Psicrômetro de pano: pano limpo, molhado com água limpa, e ventile até a leitura parar de cair.',
    ],
  },
  tArInsuflamento: {
    oQue: 'Temperatura do ar que sai da evaporadora já resfriado. Ar de retorno menos insuflamento dá o ΔT do ar, que mostra se a serpentina está trocando calor como deveria.',
    onde: 'No meio do jato de ar, na aleta de saída da evaporadora. Em sistema dutado, no duto logo depois da máquina ou no difusor mais perto dela.',
    instrumento: 'Termômetro digital com sonda de ar (o mesmo usado no retorno, para não somar erro de dois instrumentos).',
    passos: [
      'No controle: modo refrigerar, temperatura mínima e ventilação alta, para o compressor não desligar durante a medição.',
      REGIME,
      'Coloque a sonda no centro da saída de ar, a 2 ou 3 cm da aleta, sem encostar.',
      'Espere estabilizar e anote. Meça o retorno logo antes ou logo depois, com o mesmo termômetro.',
    ],
    cuidados: [
      'Com a aleta fechada ou o filtro entupido o ΔT sobe e engana: confira o fluxo de ar antes.',
    ],
  },
  tArCondensador: {
    oQue: 'Temperatura do ar que entra na serpentina do condensador (o ar externo). Com a temperatura de condensação dá o CTOA, e com a linha de líquido dá o approach: os dois mostram se o lado de alta está trocando calor. Se ficar vazio, o app usa a previsão do tempo como estimativa.',
    onde: 'Na face de entrada de ar do condensador (o lado da serpentina por onde o ar é puxado), a uns 10 cm da aleta, à sombra. Não é o ar que sai do ventilador, que já está quente.',
    instrumento: 'Termômetro digital com sonda de ar.',
    passos: [
      'Com o compressor e o ventilador do condensador funcionando, ponha a sonda na face de entrada, à sombra.',
      'Meça em 2 ou 3 pontos da serpentina e use a média.',
      'Meça também o ar longe da máquina, à sombra. Se a face da serpentina estiver 2 a 3 K mais quente, há recirculação de ar quente.',
      'Anote junto com a pressão de alta.',
    ],
    cuidados: [
      'Sol direto na sonda ou no telhado quente perto da máquina dá leitura alta demais.',
    ],
  },
  tSaidaEvap: {
    oQue: 'Temperatura do tubo de sucção logo na saída do evaporador. Menos a temperatura de evaporação dá o superaquecimento do evaporador, que é o que a válvula de expansão controla.',
    onde: 'Na linha de sucção na saída do evaporador, junto ao bulbo da válvula de expansão (a uns 5 cm dele, no mesmo tubo, não em cima do bulbo). Com válvula eletrônica, junto ao sensor de sucção (S2).',
    instrumento: 'Termômetro de contato: pinça de tubo do manifold ou termopar tipo K preso no tubo.',
    passos: [
      REGIME,
      'Limpe o tubo no ponto da medição (pano ou lixa fina): sujeira e tinta isolam.',
      'Prenda a pinça num trecho reto do tubo de cobre, de preferência na horizontal, bem encostada.',
      'Cubra a sonda com espuma ou fita isolante para o ar frio do evaporador não falsear.',
      'Espere estabilizar e anote junto com a pressão de baixa.',
    ],
    cuidados: [
      'Não meça durante o degelo nem logo depois dele.',
      'Se o tubo estiver com gelo, tire o gelo antes de prender a pinça.',
    ],
  },
  tDescarga: {
    oQue: 'Temperatura do tubo de descarga logo depois do compressor. Mostra se o compressor está esquentando demais (o app compara com o limite do tipo de compressor) e, com a pressão de alta, o superaquecimento da descarga, que acusa óleo diluído por retorno de líquido.',
    onde: 'Na linha de descarga, a cerca de 15 cm da saída do compressor, antes de separador de óleo ou silenciador.',
    instrumento: 'Termopar tipo K de contato ou pinça que aguente mais de 120 °C.',
    passos: [
      'Compressor rodando há pelo menos 10 minutos.',
      'Use luva: esse tubo passa fácil de 90 °C.',
      'Prenda o sensor bem encostado no tubo limpo, a cerca de 15 cm do compressor.',
      'Isole o sensor com fita ou espuma para o ar não esfriar a leitura.',
      'Espere estabilizar e anote.',
    ],
    cuidados: [
      'Pinça de plástico comum pode derreter: confira a faixa do seu instrumento.',
    ],
  },
  corrente: {
    oQue: 'Amperagem que o compressor está puxando agora. O app compara com a corrente da placa (RLA): abaixo de 60% é baixa, acima de 100% é alta, e isso ajuda a separar as falhas.',
    onde: 'Num fio de alimentação do compressor, no contator ou nos bornes. Monofásico: no fio comum (C) do compressor. Trifásico: em cada uma das três fases.',
    instrumento: 'Alicate amperímetro, na escala de corrente alternada (A~).',
    passos: [
      'Compressor ligado e em regime (10 a 20 minutos).',
      'Abra a garra e abrace um fio só. Se pegar o cabo com dois fios juntos, a leitura zera.',
      'Feche a garra por completo, com o fio no centro dela.',
      'Leia e anote. No trifásico, meça as três fases e anote a maior; diferença grande entre elas é problema elétrico.',
    ],
    cuidados: [
      'Painel energizado: use EPI e não encoste em borne.',
      'No monofásico, não meça um fio que alimente o compressor e o ventilador juntos.',
    ],
  },
  correnteNominal: {
    oQue: 'Corrente de trabalho nominal do compressor (RLA, "Rated Load Amps"). Não se mede: lê-se na etiqueta. É a referência para o app saber se a corrente medida está baixa ou alta.',
    onde: 'Na etiqueta da carcaça do compressor. Se não der para ler, na etiqueta da condensadora ou da unidade, no campo do compressor.',
    instrumento: 'Nenhum: só lanterna e o celular para fotografar a etiqueta.',
    passos: [
      'Procure RLA ou "corrente nominal" na etiqueta.',
      'Se a etiqueta tiver duas tensões (220/380 V), use o valor da tensão da instalação.',
      'Digite o valor em ampères.',
    ],
    cuidados: [
      'Não use o LRA: é a corrente de partida com rotor travado, várias vezes maior.',
    ],
  },
  tFiltroEntrada: {
    oQue: 'Temperatura do tubo logo antes do filtro secador. Com a da saída dá a queda no filtro: mais de 2 K de diferença indica filtro restringindo.',
    onde: 'No tubo de cobre que chega ao filtro (lado que vem do condensador ou do tanque de líquido), a uns 5 cm da solda.',
    instrumento: 'Duas pinças de contato iguais, uma na entrada e outra na saída. Com uma pinça só, meça uma de cada vez.',
    passos: [
      REGIME,
      'Limpe o tubo e prenda a pinça antes do filtro, bem encostada.',
      'Isole a sonda com espuma ou fita.',
      'Leia ao mesmo tempo que a saída do filtro e anote as duas.',
    ],
    cuidados: [
      'Pinças diferentes podem ter 0,5 a 1 K de diferença entre si: troque as duas de lugar e veja se a queda se mantém.',
      'Filtro suando ou gelado na saída já é sinal de restrição.',
    ],
  },
  tFiltroSaida: {
    oQue: 'Temperatura do tubo logo depois do filtro secador. A entrada menos a saída dá a queda no filtro: mais de 2 K indica filtro restringindo.',
    onde: 'No tubo de cobre que sai do filtro (lado que vai para a válvula de expansão ou o capilar), a uns 5 cm da solda.',
    instrumento: 'Duas pinças de contato iguais, uma na entrada e outra na saída. Com uma pinça só, meça uma de cada vez.',
    passos: [
      REGIME,
      'Limpe o tubo e prenda a pinça depois do filtro, bem encostada.',
      'Isole a sonda com espuma ou fita.',
      'Leia ao mesmo tempo que a entrada do filtro e anote as duas.',
    ],
    cuidados: [
      'Pinças diferentes podem ter 0,5 a 1 K de diferença entre si: troque as duas de lugar e veja se a queda se mantém.',
      'Filtro suando ou gelado na saída já é sinal de restrição.',
    ],
  },
};
