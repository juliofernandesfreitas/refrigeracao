/**
 * Histórico de versões (Mais › Histórico de versões), do mais novo para o mais antigo.
 * A cada mudança que chega ao app, acrescente uma entrada NO TOPO, em linguagem de campo
 * (o que o técnico vê ou ganha), sem nomes de código. O número da versão é o do APK que leva a mudança
 * (0.1.N, onde N é o número da montagem no GitHub Actions): confira o N depois que o APK sair.
 */
export interface Novidade {
  /** Identificador único e crescente (data e hora de Brasília, AAAA-MM-DD HH:MM). */
  id: string;
  /** Número da versão: o mesmo do nome do APK (Refrigeracao-0.1.N.apk). 0.1.1 é a primeira versão, só web. */
  versao: string;
  titulo: string;
  itens: string[];
}

export const NOVIDADES: readonly Novidade[] = [
  {
    id: '2027-01-02 13:00',
    versao: '0.1.236',
    titulo: 'A leitura já vai para o cliente certo',
    itens: [
      'Ao começar a gravar, o app usa o GPS para achar o cliente e liga a leitura a ele. Na primeira visita ele pergunta quem é e guarda o lugar.',
    ],
  },
  {
    id: '2027-01-02 12:00',
    versao: '0.1.235',
    titulo: 'Relatórios salvos em Documentos',
    itens: [
      'No app instalado, o PDF do relatório da visita e o da carga térmica são salvos em Documentos › Relatórios.',
      'Precisa instalar este APK uma vez.',
    ],
  },
  {
    id: '2027-01-02 11:00',
    versao: '0.1.234',
    titulo: 'Umidade da adega por dia e Câmara fria fora da tabela',
    itens: [
      'O balanço de umidade da adega agora é por dia: quanta água entra, quanta o equipamento tira e se há excesso ou déficit de remoção.',
      'Você pode informar o SHR do seu equipamento, ou as capacidades sensível e latente. Sem isso, os valores de climatizador e de split aparecem como estimativa típica.',
      'O balanço vai também para a conta copiada e para o relatório em PDF. O app não calcula a umidade final.',
      'Na Câmara fria 3D, fora da tabela de altitude (acima de 2.134 m), evaporadora, válvula e condensador mandam consultar o fabricante.',
    ],
  },
  {
    id: '2027-01-02 10:00',
    versao: '0.1.233',
    titulo: 'Relatório técnico da visita em PDF',
    itens: [
      'Na visita salva, o botão “Relatório em PDF” gera o relatório para mandar ao cliente, com o logo, as medições, o que foi feito e linhas para assinar.',
      'Você marca o que vai no relatório, escolhe entre dois modelos (faixas azul e laranja ou ficha em tabelas) e entre três marcas d’água.',
      'Os gráficos de vácuo, pressões, temperaturas, corrente e temperatura interna vêm sozinhos do que os instrumentos gravaram na visita.',
      'A corrente do alicate agora é gravada junto com o manifold e o vacuômetro.',
      'Ao salvar a visita há campos para serviços executados, peças trocadas e recomendações, e dá para salvar só com o que os instrumentos gravaram.',
      'A temperatura interna pode ser anotada à mão mesmo sem instrumento conectado.',
    ],
  },
  {
    id: '2027-01-02 09:00',
    versao: '0.1.232',
    titulo: 'Adegas: números, umidade e relatório mais claros',
    itens: [
      'Nas quantidades da adega (garrafas, pessoas, portas e aberturas), o ponto separa o milhar: 1.000, 2.500 e 12.500 são lidos certo, também na Adega 3D.',
      'Quantidade que não dá para entender, como 2,5 garrafas, mostra um aviso no campo e segura o resultado, em vez de ser arredondada ou ignorada.',
      'No ditado, “mil e duzentas garrafas”, “doze mil e quinhentas” e de seiscentas a novecentas passaram a ser entendidas, e “garrafas por dia” não entra mais também no total guardado.',
      'Medidas, temperaturas, pressões e potências continuam com o ponto decimal. Em potência e altitude, um valor como 1.500 mostra como foi lido.',
      'Número grande demais é recusado com aviso, e “Portas iguais” aceita até 100. Quando a infiltração não é por aberturas, esse campo não conta.',
      'Fora das tabelas do app (como acima de 2.134 m de altitude), evaporador e condensador mandam consultar o fabricante, na tela, na conta copiada e no PDF.',
      'A frase sobre split e umidade compara a água que entra com a que cada equipamento tira, sem prometer a umidade final.',
      'O relatório em PDF ganhou uma segunda página, com todos os avisos e as premissas dos ventiladores e da escolha dos equipamentos.',
    ],
  },
  {
    id: '2027-01-01 23:00',
    versao: '0.1.231',
    titulo: 'Simuladores 3D: dois cliques com a caneta',
    itens: [
      'Na Câmara fria 3D e na Adega 3D, dê dois cliques com a caneta e você vai até aquele ponto, na altura dos olhos. No chão, para em cima do ponto; numa parede ou peça, para na frente dela.',
      'Com a caneta perto da tela, sem encostar, um círculo laranja no chão mostra onde você vai parar.',
    ],
  },
  {
    id: '2027-01-01 22:00',
    versao: '0.1.230',
    titulo: 'Adega: compressor sugerido com a capacidade da faixa certa',
    itens: [
      'Em Consulta › Carga térmica, um compressor que trabalha em duas faixas não aparece mais com a capacidade de uma faixa como se fosse da outra.',
      'Quando o app só tem a capacidade dele em outra faixa, ele aparece numa lista à parte, sem comparação com a carga: confira na curva do fabricante.',
      'A lista diz que o número é o de catálogo e em que condição ele foi medido, ao lado da evaporação e da condensação do seu caso.',
    ],
  },
  {
    id: '2027-01-01 21:00',
    versao: '0.1.229',
    titulo: 'Simuladores 3D: joystick, setas e caneta',
    itens: [
      'Na Câmara fria 3D e na Adega 3D, toque em Controle e escolha como navegar: joystick, dois joysticks, setas, joystick com setas ou joystick que aparece onde o dedo encosta. O dedo continua valendo.',
      'Agora dá para andar na altura dos olhos e entrar na câmara ou na adega.',
      'Caneta S Pen: arraste para olhar e segure parada para andar; mais força, mais rápido. Com o botão da caneta apertado, ela dá zoom. Perto da tela, sem encostar, mostra o nome da peça.',
      'No celular, os textos não saem mais cortados, e Abrir porta, Fechar parede e Ver tudo ficam logo abaixo do desenho.',
    ],
  },
  {
    id: '2027-01-01 20:00',
    versao: '0.1.228',
    titulo: 'Câmara fria 3D e Adega 3D',
    itens: [
      'A Câmara fria 3D, que só estava nas versões de teste, agora é de todos: Consulta › Câmara fria 3D.',
      'Em Consulta › Adega 3D, escolha entre dez modelos: clássica, de vidro, divisória, embaixo da escada, embutida, porão, industrial, canto da sala, despensa e espaço gourmet.',
      'Mude comprimento, largura e altura e o desenho acompanha na hora.',
      'No modo Carga térmica, a conta sugere e monta a evaporadora preta de teto (Serraff FD 250), a condensadora, o motor e a válvula de expansão.',
      'No modo Livre, você escolhe cada peça. Dá para trocar também o tipo de vidro.',
      'Tem tela cheia, e cada peça tocada explica o que faz.',
    ],
  },
  {
    id: '2027-01-01 09:00',
    versao: '0.1.226',
    titulo: 'Carga térmica de adega: modo rápido e conferência',
    itens: [
      'Em Consulta › Carga térmica, o Modo rápido pede só as medidas, o uso, os vidros e o sol. O resto aparece marcado como assumido.',
      'O GPS, ou a cidade, preenche o clima de verão e a altitude. Há modelos prontos, e dá para salvar os seus, ditar os dados ou tirar foto da placa.',
      'O resultado mostra uma faixa e o que mais pesa nela, para saber o que vale medir melhor.',
      'Adega com menos de 5,7 m³ não trava mais: o app calcula pelas aberturas da porta.',
      'Nova Conferência: com o alicate e o manifold, o app mede o tempo ligado do compressor e compara a carga medida com a calculada. As conferências ficam guardadas.',
      'Relatório em PDF para o cliente, com o logo da JF Refrigera, o que foi informado e o que foi assumido.',
      'O sol que atravessa o vidro agora entra na carga, quando você escolhe a cidade ou usa o GPS.',
    ],
  },
  {
    id: '2027-01-01 05:00',
    versao: '0.1.225',
    titulo: 'Simulador de câmara fria em 3D',
    itens: [
      'Consulta (ou Ferramentas): a tela Câmara fria 3D mostra a câmara por dentro, com porta, evaporadora, condensadora, motor e tubulação. Gire, aproxime e toque na peça para ver o que ela faz.',
      'Escolha as medidas e misture os produtos: carnes, frango, peixe, leite, maçã, cerveja, refrigerante, suco, água, sorvete e congelados.',
      'Modo Carga térmica: o app calcula a carga, sugere o motor em HP, a condensadora e a evaporadora pelo número de ventiladores, e já monta tudo no desenho.',
      'Válvula de expansão: o app indica o orifício para a evaporadora e se a equalização é interna ou externa. O desenho mostra o tubo de equalização e o distribuidor.',
      'Válvula de expansão redesenhada com detalhes de perto: corpo de latão, cabeça, capilar enrolado, bulbo preso na sucção, porcas, ajuste e solenoide.',
      'Distribuidor de líquido redesenhado: um tubo fino do mesmo comprimento para cada circuito e o coletor de sucção. Com várias evaporadoras, cada uma mostra a sua válvula.',
      'Tela cheia: o 3D ocupa a tela toda, para girar e aproximar com espaço. Toque na peça para ver o que ela faz.',
      'Modo Livre: você escolhe a porta, a evaporadora, a condensadora e o HP que quiser.',
      'É uma estimativa para orçamento. Confira a escolha final pela capacidade em kW no catálogo do fabricante.',
    ],
  },
  {
    id: '2027-01-01 03:30',
    versao: '0.1.220',
    titulo: 'Modo Foco e câmara fria em 3D',
    itens: [
      'Tema Modos: o modo Foco mostra uma medida por vez, bem grande, para ler de longe. Tem duas versões: Grande e Mínimo.',
      'Supervisório: a versão 3D mostra a câmara fria e a unidade externa com as leituras no lugar de cada peça. Arraste para girar e toque na peça para ver os valores. O modelo é ilustrativo.',
      'As duas têm o próprio visual em todas as telas, com tema claro e escuro.',
      'Se o 3D não abrir no celular, a tela avisa e oferece a versão Avançado.',
    ],
  },
  {
    id: '2026-12-31 21:00',
    versao: '0.1.219',
    titulo: 'Cada modo com o visual próprio no aplicativo inteiro',
    itens: [
      'Quem escolhe Instrumentação, Supervisório, Atendimento ou Engenharia vê esse visual em todas as telas: Medir, Ajustes, Ferramentas, Serviços, Resultado, Vácuo, Gráfico, formulários, avisos e janelas. Nada do tema antigo aparece.',
      'A navegação do modo continua embaixo em todas as telas, e o Voltar do alto devolve à tela inicial dele.',
      'Com o celular deitado, o alto rola junto com a página e sobra mais espaço para as leituras.',
      'Na Engenharia, foram corrigidos os cartões Desvios e Tabela completa da tela inicial.',
      'Os 11 temas anteriores não mudaram.',
    ],
  },
  {
    id: '2026-12-31 20:00',
    versao: '0.1.218',
    titulo: 'Transmissão de até 12 horas e diário',
    itens: [
      'Em Transmitir leituras, o tempo agora é de 1, 4 ou 12 horas. Acima de 4 horas, deixe o celular no carregador.',
      'Novo Diário da transmissão, na mesma tela: se ela parar, ele diz a hora e se quem parou foi o Bluetooth, o app ou a internet. Dá para copiar e mandar.',
    ],
  },
  {
    id: '2026-12-31 18:00',
    versao: '0.1.217',
    titulo: 'Transmissão continua com a tela bloqueada',
    itens: [
      'Com a tela apagada ou em outro app, bastava a internet falhar um segundo para a transmissão parar. Agora o app religa sozinho em poucos segundos.',
      'A transmissão também não se encerra mais sozinha quando a internet volta depois de uma falha.',
      'Cada medição nova sai na hora, para chegar mais rápido ao outro celular. Gasta um pouco mais de internet.',
      'Instale o APK novo no celular que transmite: parte da correção só vem nele. Não feche o app pela lista de recentes durante a transmissão.',
    ],
  },
  {
    id: '2026-12-31 16:00',
    versao: '0.1.216',
    titulo: 'Transmissão entre celulares com menos atraso',
    itens: [
      'As leituras chegam ao outro celular a cada segundo, e não a cada dois. Com internet lenta, o app não espera mais a resposta de uma leitura para mandar a seguinte.',
      'Quem precisa atualizar é o celular que transmite. Vale também para quem acompanha pelo navegador.',
    ],
  },
  {
    id: '2026-12-31 14:00',
    versao: '0.1.215',
    titulo: 'Leituras de outro celular dentro do app',
    itens: [
      'Recebeu um link de leituras? Em Aparelhos › Transmitir, cole o link ou fotografe o QR code em Acompanhar outro celular. O painel, o gráfico, o diagnóstico e a gravação passam a usar as leituras de lá, como se os instrumentos estivessem aqui.',
      'Uma faixa roxa mostra que as leituras são de outro celular. Se atrasarem, ela fica amarela, e o valor sai da tela depois de 15 segundos.',
      'O gás e a altitude das contas são os do local da medição. As gravações ficam marcadas como "de outro celular".',
      'É só para acompanhar: as teclas do alicate ficam com quem está com ele. Se você ligar os seus instrumentos, o app pergunta qual usar.',
      'Os dois celulares precisam desta versão. Quem não tem o app continua abrindo o link no navegador.',
    ],
  },
  {
    id: '2026-12-31 12:00',
    versao: '0.1.214',
    titulo: 'Cada modo com o próprio botão na lista de temas',
    itens: [
      'Em Ajustes › Aparência, no lugar de um botão só (Modos), aparece o grupo Modos de medir, com quatro: Instrumentação, Supervisório, Atendimento e Engenharia. Um toque já abre o modo escolhido.',
      'A troca pelo nome do modo, no alto da tela, continua. Identidade e animação ficam logo abaixo da lista. Os outros 11 temas não mudaram.',
    ],
  },
  {
    id: '2026-12-31 11:00',
    versao: '0.1.213',
    titulo: 'Transmitir as leituras para outro celular',
    itens: [
      'Em Aparelhos › Transmitir (ou Ajustes › Transmitir leituras, nos temas de Ajustes em lista): escolha 1, 2 ou 4 horas e mande o link. Quem abrir vê o manifold, o vacuômetro e o alicate no navegador, sem instalar nada.',
      'Quem acompanha só olha: não muda nada no seu celular nem nos instrumentos.',
      'Leitura atrasada aparece em amarelo, com o tempo. Passou de 15 segundos sem medir, o valor some.',
      'Uma faixa mostra que você está transmitindo. Ao encerrar, o link para de abrir. Sem internet, o app avisa que falta confirmar e continua tentando.',
      'Em teste: só funciona nos celulares autorizados.',
    ],
  },
  {
    id: '2026-12-31 10:00',
    versao: '0.1.212',
    titulo: 'Relógio recebe as leituras longe do celular',
    itens: [
      'Com internet no relógio (4G ou Wi-Fi) e no celular, as leituras chegam ao pulso mesmo fora do alcance do Bluetooth, por um servidor próprio. O caminho do Google fica de reserva.',
      'Para preparar, abra o app no celular e no relógio, um perto do outro e com internet. Só precisa uma vez.',
      'Em Aparelhos › Relógio aparece "Longe do celular: pronto" quando der certo.',
      'Atualize também o app do relógio.',
    ],
  },
  {
    id: '2026-12-31 09:00',
    versao: '0.1.211',
    titulo: 'Tema Modos: quatro jeitos de medir na tela inicial',
    itens: [
      'Em Ajustes › Aparência, o tema Modos troca a tela inicial por quatro modos: Instrumentação, Supervisório, Atendimento e Engenharia. A troca é na hora, pelo nome do modo no alto da tela. Os outros 11 temas continuam iguais.',
      'Instrumentação: mostrador de ponteiros ou digital, com a faixa verde de onde a pressão deveria estar. Segurar o dedo no mostrador para a leitura.',
      'Supervisório: cada medida no lugar dela, no desenho da instalação. Tem a versão avançada, ilustrada, e a clássica, em esquema.',
      'Atendimento: a visita em cinco passos, de Chegar a Registrar. Engenharia: todos os indicadores na mesma mesa, com gráficos.',
      'Os quatro usam as mesmas leituras, a mesma gravação e o mesmo resultado das outras telas. Sem leitura, aparece um traço, e a tela diz se o número é ao vivo, digitado ou parado.',
      'Duas identidades para escolher: unificada, com uma cor viva por modo, ou de cada modo, com cores e letra próprias. No claro e no escuro.',
      'A animação econômica descansa ventiladores e bolhas 6 segundos depois do último toque, para poupar bateria. A leitura não para.',
    ],
  },
  {
    id: '2026-12-30 00:10',
    versao: '0.1.210',
    titulo: 'Ajustes com cor e ícone nos temas da Central',
    itens: [
      'Em Circuito, Telemetria e Cabine, cada assunto dos Ajustes tem a sua cor, no título e em todos os itens: Medição em verde, Quando o app sugere a causa em ocre, Aparelhos em azul-acinzentado e App em marrom.',
      'As letras dos títulos e dos nomes dos itens têm uma cor diferente da do fundo, e cada item ganhou um ícone, para achar de relance. A ordem dos itens é a mesma.',
      'Vale no claro e no escuro.',
    ],
  },
  {
    id: '2026-12-29 21:00',
    versao: '0.1.209',
    titulo: 'Três temas novos com o visual da Central do PC',
    itens: [
      'Em Ajustes › Aparência: Circuito, Telemetria e Cabine. Fundo quadriculado, cartões com cantoneiras e uma cor para cada assunto. Os outros temas continuam iguais.',
      'Circuito: a tela inicial mostra o desenho do ciclo com as temperaturas no lugar, e embaixo as pressões, a corrente, o SA e o SR. A peça da falha mais provável fica marcada com !.',
      'Telemetria: o SA e o SR em mostradores e a curva dos últimos 15 minutos já na tela inicial.',
      'Cabine: as pressões grandes, os instrumentos e os atalhos na tela inicial.',
      'São cinco abas: Painel, Medir, Ferramentas, Serviços e Ajustes. O botão no topo mostra se o manifold está ao vivo e abre os instrumentos.',
      'Nascem no escuro e têm a versão clara para o sol forte. O desenho e o movimento do ciclo são ilustrativos: o manifold não mede vazão.',
    ],
  },
  {
    id: '2026-12-28 22:00',
    versao: '0.1.208',
    titulo: 'Mostradores do manifold com números do mesmo tamanho',
    itens: [
      'Nos mostradores ao vivo, a baixa e a alta usam o mesmo tamanho de número, e o título e o psig ficam alinhados nos dois lados.',
    ],
  },
  {
    id: '2026-12-28 21:00',
    versao: '0.1.207',
    titulo: 'Pressão com uma casa decimal no celular e no relógio',
    itens: [
      'No celular, as pressões em psig aparecem com uma casa decimal, como 38,0 e 250,0.',
      'No relógio, os temas que mostravam a pressão inteira passam a mostrar a casa decimal.',
      'No relógio, em Ajustes (Sistema), a opção Casa decimal escolhe entre 250,0 e 250. Vem ligada.',
    ],
  },
  {
    id: '2026-12-28 17:00',
    versao: '0.1.206',
    titulo: 'Simulador em Vulkan ao vivo com o manifold',
    itens: [
      'Em Consulta › Simulador › Ao vivo (manifold), com Vulkan escolhido em Ajustes, o desenho em Vulkan acompanha as leituras do manifold.',
      'As pressões, temperaturas, SH e SC mudam a cada leitura. O desenho só troca de cenário depois de 5 segundos na condição nova, para não ficar piscando no limite.',
      'Se o Bluetooth cair, o desenho para, os números somem e aparece desde que horas está sem sinal.',
      'Vale para câmara fria e refrigeração com VET e tanque de líquido, compressor alternativo e R-134a, R-404A, R-448A, R-449A ou R-452A. Nas outras máquinas continua o Canvas 2D, com o motivo escrito.',
      'O giro do compressor e o movimento do fluido são ilustrativos: o manifold não mede rotação nem vazão.',
    ],
  },
  {
    id: '2026-12-27 21:00',
    versao: '0.1.205',
    titulo: 'Simulador: desenho em Vulkan dentro da página',
    itens: [
      'Em Ajustes dá para escolher o desenho do simulador: Canvas 2D ou Vulkan. A escolha vale para a página e para a tela cheia, no lugar dos botões que ficavam no Simulador.',
      'Com Vulkan, o desenho em pé aparece no próprio quadro do Laboratório (câmara fria): tocar, aproximar, arrastar, pausar e câmera lenta.',
      'Os botões Pausar, Câmera lenta e Normal ficaram bem menores.',
      'Precisa do APK novo. Nas montagens sem desenho em escala o quadro continua em Canvas 2D, com o motivo escrito.',
    ],
  },
  {
    id: '2026-12-27 18:00',
    versao: '0.1.204',
    titulo: 'Simulador em Vulkan: tela cheia com o celular em pé',
    itens: [
      'No desenho "Fora de escala", a tela segue o giro: em pé, o circuito é rearranjado na altura; deitado, continua como era.',
      'Em pé, a ficha da peça abre embaixo, na largura toda, e o desenho fica à vista em cima. Os ajustes também sobem de baixo.',
      'A barra de peças ganhou uma fila só para os botões, e as peças ficam com a largura toda.',
      'Nas opções Real, 80%, 60% e 50% a tela continua deitada. Precisa do APK novo.',
    ],
  },
  {
    id: '2026-12-27 12:00',
    versao: '0.1.203',
    titulo: 'Simulador em Vulkan: pressostatos de alta KP5 e ACB',
    itens: [
      'No desenho "Fora de escala", o KP5 entra no lugar da caixa "A" e o ACB (tipo cebolinha) fica na descarga, perto do compressor.',
      'De perto, abrem em corte: fole, molas, braço e contatos do KP5; diafragma, eixo e contato do ACB.',
      'Toque num deles para regular a pressão de alta e ver o contato abrir e fechar. No KP5 dá para mudar o desarme e o diferencial.',
      'Quando um abre, o compressor, o fluido e o ventilador do condensador param. Baixe a pressão até o rearme, ou toque no aviso, para religar.',
      'A pressão é a do regulador, não a do cenário. Precisa do APK novo.',
    ],
  },
  {
    id: '2026-12-27 01:00',
    versao: '0.1.202',
    titulo: 'Simulador em Vulkan: jato na válvula, óleo circulando e desenho "Fora de escala"',
    itens: [
      'Válvula de expansão, de perto: o líquido chega, acelera e sai em jato, que se rasga em névoa e gotas. Com falta de gás, as bolhas aparecem na chegada.',
      'Óleo: gotinhas saem do compressor com o gás, ficam no separador e voltam ao cárter, agora com a linha ligada nele.',
      'A válvula faz pequenos ajustes o tempo todo, e o jato engrossa ou afina com a abertura.',
      'Separador de óleo refeito por dentro: a malha segura as gotinhas, o óleo desce pelos furos, e a boia sobe, salta, abre a agulha e desce até fechar.',
      'Retorno de líquido: chega em golpes no acumulador, e parte vai para o tubo em U. Falta de gás: a ponta do pescador descobre e sobem bolsões de vapor.',
      'Acumulador e tanque de líquido refeitos por dentro: aço e cobre à vista, líquido transparente com superfície e ondas. O óleo pinga e escorre, e o furo do tubo em U puxa o óleo de volta.',
      'Tanque de líquido: o líquido entra, espalha e sobe pelo tubo pescador. Na falta de gás, cai em arco no fundo e o pescador puxa bolhas.',
      'No "Fora de escala", os tubos têm a mesma grossura das conexões das peças, sem aquelas reduções.',
      'Em Ajustes, "Escala do desenho" ganhou a opção "Fora de escala": peças menores e mais espaçadas.',
      'As opções Real, 80%, 60% e 50% continuam iguais.',
    ],
  },
  {
    id: '2026-12-27 00:00',
    versao: '0.1.201',
    titulo: 'Simulador em Vulkan: corrigida a causa que o diagnóstico mostrou',
    itens: [
      'A placa de vídeo do celular recusava o desenho porque todas as peças iam num programa só, grande demais. Agora cada tipo de peça tem o seu.',
      'O desenho não muda. Precisa do APK novo.',
    ],
  },
  {
    id: '2026-12-26 23:00',
    versao: '0.1.200',
    titulo: 'O app instala a própria atualização, e o simulador diz por que não abriu',
    itens: [
      'Quando houver APK novo de verdade, aparece "Instalar" no topo e em Ajustes: o app baixa, confere e instala. Na primeira vez o Android pede para liberar.',
      'Este APK ainda se instala à mão. Do próximo em diante, é pelo app.',
      'O app agora sabe sozinho quando falta o APK novo. Antes dizia que estava em dia sem estar.',
      'Simulador em Vulkan: se ele não abrir ou o app fechar, toque em "Copiar diagnóstico" e mande o texto. Ele mostra em que passo parou.',
    ],
  },
  {
    id: '2026-12-26 22:00',
    versao: '0.1.199',
    titulo: 'Simulador em Vulkan: mais memória e mais tempo para abrir',
    itens: [
      'As imagens do simulador agora são carregadas uma de cada vez e gastam menos da memória que o Android reserva para o app.',
      'Na primeira vez depois de atualizar, aparece "Preparando o simulador" e o app espera até 30 segundos, no lugar de 6.',
      'O desenho não muda. Precisa do APK novo.',
    ],
  },
  {
    id: '2026-12-26 20:00',
    versao: '0.1.198',
    titulo: 'Simulador em Vulkan: válvula solenoide por dentro',
    itens: [
      'Na câmara fria em tela cheia, a solenoide foi redesenhada. De longe ela aparece fechada, com a bobina para o lado; ao aproximar, abre em corte.',
      'Dá para ver a bobina, o núcleo, a mola, o furo piloto e o diafragma levantado, com o líquido passando. Na falta de gás aparece o vapor.',
      'Toque nela para ver o tamanho real, como funciona e o que é ilustrativo.',
      'O Canvas 2D não muda. Precisa do APK novo para ver o desenho completo.',
    ],
  },
  {
    id: '2026-12-26 19:00',
    versao: '0.1.197',
    titulo: 'Simulador em Vulkan: tanque de líquido vertical',
    itens: [
      'Na câmara fria em tela cheia, o tanque de líquido agora é o vertical, como o das unidades condensadoras: válvula de serviço e plugue fusível em cima, entrada de líquido na lateral, embaixo.',
      'Ele fica entre a saída do condensador e o filtro secador. Em corte, dá para ver o nível e o tubo pescador. Na falta de gás o nível cai e passa vapor para a linha.',
      'Toque no tanque para ver o tamanho real e o que é ilustrativo.',
      'O Canvas 2D não muda. Precisa do APK novo para ver o desenho completo.',
    ],
  },
  {
    id: '2026-12-26 18:30',
    versao: '0.1.196',
    titulo: 'Simulador em Vulkan: seguir o refrigerante e mapa pequeno',
    itens: [
      'Na tela cheia em Vulkan, o botão azul "Seguir" acompanha o refrigerante pelo circuito e conta o que acontece com ele. Com uma peça escolhida, começa na saída dela.',
      'De perto, um mapa pequeno mostra que parte do circuito está na tela e onde o refrigerante está. Toque no mapa para ir a outro lugar.',
      'O Canvas 2D não muda. Precisa do APK 0.1.196.',
    ],
  },
  {
    id: '2026-12-26 16:45',
    versao: '0.1.195',
    titulo: 'Simulador em Vulkan: separador, acumulador e reservatório em corte, barra de peças e ajustes novos',
    itens: [
      'Na câmara fria em tela cheia, o menu Peças agora muda o desenho: acumulador e separador, só um deles ou nenhum. O reservatório fica sempre.',
      'As três peças aparecem em corte, funcionando no circuito: a boia do separador devolve o óleo ao compressor, o acumulador segura o líquido e o reservatório mostra o nível e o tubo pescador.',
      'No retorno de líquido o acumulador aparece cheio; na falta de gás o nível do reservatório cai e passa vapor para a linha.',
      'Toque em cada peça para ver o tamanho real e o que é ilustrativo.',
      'Na tela cheia em Vulkan, a barra de baixo mostra as peças na ordem do refrigerante, com a cor dele entre uma e outra. Toque numa peça para ir até ela. A peça com problema ganha um "!".',
      'A setinha no canto esconde a barra e traz de volta. O app lembra a sua escolha.',
      'Em Ajustes, a evaporadora e o condensador podem aparecer com 100%, 80%, 60% ou 50% do tamanho. As medidas escritas continuam as reais.',
      'O cartão da peça ficou curto: como o refrigerante entra, como sai e uma frase. "Ver detalhes" abre a ficha completa.',
      'Dois toques na peça aproximam. Dois toques no fundo voltam ao circuito inteiro.',
      'O botão de pausa fica sempre à vista, e o do olho esconde todos os botões.',
      'O Canvas 2D não muda. Pede o APK 0.1.195: baixe em Mais › Atualizações e instale.',
    ],
  },
  {
    id: '2026-12-26 15:05',
    versao: '0.1.194',
    titulo: 'Simulador em Vulkan: menu Peças',
    itens: [
      'Na tela cheia em Vulkan da câmara fria, o menu Peças escolhe: acumulador e separador, só acumulador, só separador ou nenhum. A escolha fica guardada.',
      'Por enquanto o desenho não muda: o acumulador de sucção e o separador de óleo chegam em outra atualização.',
      'O Canvas 2D não muda. Não pede APK novo para quem já tem o 0.1.193.',
    ],
  },
  {
    id: '2026-12-26 15:00',
    versao: '0.1.193',
    titulo: 'Simulador em Vulkan: válvula de expansão e bulbo novos',
    itens: [
      'Na tela cheia em Vulkan, a válvula de expansão recebe o líquido por baixo. Ao aproximar, ela abre em corte: diafragma, haste, agulha e mola se movem juntos, e o líquido vira mistura na sede.',
      'As setas mostram quem abre e quem fecha a válvula. O movimento e as forças são ilustrativos.',
      'O bulbo fica no trecho deitado da sucção, com a carga dele em cor própria. A linha de equalização só leva pressão, sem refrigerante passando.',
      'As peças estão 1,8 vez maiores que o resto. A ficha de cada uma traz o tamanho real.',
      'Em Mais > Atualizações, o app avisa quando as telas são novas e o APK ainda é o antigo.',
      'O Canvas 2D não muda. Precisa do APK 0.1.193.',
    ],
  },
  {
    id: '2026-12-26 05:00',
    versao: '0.1.192',
    titulo: 'Simulador em Vulkan: filtro secador e visor de líquido novos',
    itens: [
      'Na tela cheia em Vulkan, a linha de líquido sai de dentro do tanque e passa deitada pelo filtro secador e pelo visor.',
      'Toque no filtro ou no visor para aproximar: a carcaça fica transparente e o corte aparece embaixo, com o refrigerante passando.',
      'O filtro obstruído mostra a geada, a sujeira na entrada e o vapor que surge depois dele. No visor, a cor indica umidade e as bolhas indicam vapor.',
      'As duas peças estão 1,8 vez maiores que o resto. A ficha de cada uma traz o tamanho real.',
      'O Canvas 2D não muda. Precisa do APK 0.1.192.',
    ],
  },
  {
    id: '2026-12-26 02:40',
    versao: '0.1.191',
    titulo: 'Simulador em Vulkan: esconder o menu e tocar no tubo',
    itens: [
      'Na tela cheia em Vulkan, o botão "Esconder" tira o menu e deixa o circuito limpo. "Menu" traz de volta.',
      'Toque em qualquer ponto de um tubo: a faixa embaixo mostra o trecho, quanto é líquido e quanto é vapor em massa e se é alta ou baixa pressão.',
      'Os valores vêm do modelo do app.',
      'Precisa do APK 0.1.191.',
    ],
  },
  {
    id: '2026-12-26 02:00',
    versao: '0.1.190',
    titulo: 'Simulador em Vulkan: o refrigerante mudando de estado',
    itens: [
      'Na tela cheia em Vulkan, líquido e vapor aparecem separados dentro do tubo: película no condensador, líquido cheio, jato na saída da válvula, fervura no evaporador e as últimas gotas.',
      'Botão "Estados": siga o refrigerante pelo circuito ou vá direto a uma etapa. A legenda explica o que acontece e mostra quanto é líquido e quanto é vapor.',
      'Botão "Tubos": deixe os tubos até 2,4 vezes mais grossos para ver melhor o fluido. Os equipamentos continuam em escala.',
      'Fase e parcela de líquido vêm do modelo do app. Ondas, bolhas, gotas e setas de calor são ilustrativas.',
      'Precisa do APK 0.1.190.',
    ],
  },
  {
    id: '2026-12-26 01:10',
    versao: '0.1.189',
    titulo: 'Atualizações: volta o número da versão e some o "APK instalado" em dia',
    itens: [
      'A primeira linha volta a dizer "Telas do app: versão 0.1.N", com a data embaixo.',
      'Com o APK em dia, a tela não mostra mais o número do APK. Ele só aparece quando falta instalar um APK novo.',
      'Não precisa instalar APK novo para receber esta versão.',
    ],
  },
  {
    id: '2026-12-26 01:00',
    versao: '0.1.188',
    titulo: 'Simulador em escala com qualquer montagem',
    itens: [
      'Com uma montagem sem medidas, "Abrir em tela cheia" abre a câmara fria em escala, em vez do desenho antigo. Sua montagem não muda, e dá para escolher "Minha montagem".',
      'O Simulador explica que Canvas 2D ou Vulkan vale para a tela cheia, não para o desenho da página.',
      'Atualizações mostra sempre o número do APK instalado e dá a mesma resposta que o Simulador. As telas do app aparecem pela data, para não confundir com o APK.',
      'Corrigido o botão "Baixar o APK", que aparecia grande demais no Simulador.',
      'Tela cheia em Vulkan, na câmara fria em escala: deslize para o lado para passar de peça em peça, no caminho do refrigerante, e para baixo para voltar ao circuito inteiro. De perto, dois toques também voltam. O botão "Gestos" mostra a lista.',
      'Os gestos novos pedem o APK 0.1.188. O resto chega com a atualização das telas.',
    ],
  },
  {
    id: '2026-12-25 23:59',
    versao: '0.1.187',
    titulo: 'Atualizações: menos avisos de APK antigo',
    itens: [
      'Com o APK em dia, Atualizações mostra só a versão das telas e "Você está na versão mais nova".',
      'O número do APK instalado só aparece quando há um APK novo para instalar.',
      'O aviso verde "O APK deste celular é antigo" no Diagnóstico não aparece mais a cada recurso novo: só quando a atualização das telas exige mesmo um APK novo. O simulador Vulkan e o visualizador de projetos avisam dentro da própria tela.',
      'Ao tocar no X do aviso, ele fica fechado para aquele APK e não volta ao abrir o app.',
      'Não precisa instalar APK novo para receber esta versão.',
    ],
  },
  {
    id: '2026-12-25 23:48',
    versao: '0.1.186',
    titulo: 'Simulador em tela cheia, com os equipamentos em escala',
    itens: [
      'Consulta › Simulador › Laboratório: escolha entre Canvas 2D e Vulkan e toque em "Abrir em tela cheia".',
      'Na câmara fria, evaporadora, condensador, tanque e compressor aparecem no tamanho certo um em relação ao outro. As outras montagens ainda abrem sem escala.',
      'O compressor hermético já abre funcionando no circuito. Toque numa peça para aproximar, sem parar a animação.',
      'Controles de velocidade e pausa, com refrigerante, óleo e medidas que ligam e desligam. O compressor semi-hermético continua na lista.',
      'No Vulkan, corrigido o desenho que às vezes ficava esticado ao girar o celular.',
      'O Vulkan pede o APK novo; o Canvas 2D funciona só com a atualização das telas.',
    ],
  },
  {
    id: '2026-12-25 13:40',
    versao: '0.1.184',
    titulo: 'Atualizações diz quando o APK está em dia',
    itens: [
      'Ao lado do APK instalado aparece "em dia" quando não há nada a instalar, mesmo com o número das telas maior.',
      'Não precisa instalar APK novo para receber esta versão.',
    ],
  },
  {
    id: '2026-12-25 13:20',
    versao: '0.1.183',
    titulo: 'Simulador em Vulkan: fica claro qual APK está no celular',
    itens: [
      'Ajustes › Atualizações separa os dois números: o das telas do app, que o botão "Atualizar" troca, e o do APK instalado.',
      'Com o APK antigo, um aviso no alto do app traz o botão "Baixar".',
      'O aviso do Simulador mostra o passo a passo para instalar.',
      'Corrigido: com o APK certo já instalado, o Simulador não manda mais baixar o mesmo número; mostra o motivo.',
    ],
  },
  {
    id: '2026-12-25 12:45',
    versao: '0.1.182',
    titulo: 'Aviso quando falta o APK novo para o simulador em Vulkan',
    itens: [
      'No Simulador, se o APK instalado for antigo, aparece o botão "Baixar o APK" no lugar do "Abrir simulador em Vulkan". Baixe o arquivo e instale por cima.',
      'Se o celular não puder abrir o Vulkan, o Simulador diz o motivo.',
      'Atualizações mostra o número do APK instalado, que é diferente da versão do app quando ele se atualiza sozinho.',
    ],
  },
  {
    id: '2026-12-25 06:10',
    versao: '0.1.181',
    titulo: 'Tema novo: Manifold, com quatro abas',
    itens: [
      'O app fica em quatro abas embaixo: Início, Medir, Ferramentas e Serviços. Os Ajustes ficam na engrenagem do Início.',
      'Medir junta Leituras e Ao vivo: baixa à esquerda, alta à direita, e o SA e o SR logo embaixo, digitando ou com o manifold ligado.',
      'O botão amarelo mostra a causa mais provável. Toque nele para ver como confirmar.',
      'Ferramentas tem busca: digite a ferramenta, o gás ou o modelo do compressor ou do controlador.',
      'Serviços › Histórico junta os atendimentos e as gravações numa lista só.',
      'A gravação e o botão Encerrar ficam numa faixa só, em cima das abas.',
      'Tem claro, escuro e automático. Para usar: Ajustes › Aparência › Manifold. Os outros temas continuam iguais.',
    ],
  },
  {
    id: '2026-12-25 06:00',
    versao: '0.1.180',
    titulo: 'Relógio: quatro temas novos de letra grande',
    itens: [
      'Aro: a borda da tela é o manômetro, azul na baixa e vermelho na alta.',
      'Cor cheia: metade azul, metade vermelha, com os maiores números que cabem.',
      'Ciclo: a borda é o circuito do gás, e cada número fica perto da peça dele.',
      'Manômetro: mostrador claro de ponteiros, com a temperatura do fluido por dentro.',
      'Neles, a pressão de alta acima do limite toma a tela inteira até você fechar.',
      'Para escolher: no relógio, Sistema › Tema. Os temas antigos continuam lá.',
      'Precisa da versão nova no relógio.',
    ],
  },
  {
    id: '2026-12-25 05:18',
    versao: '0.1.178',
    titulo: 'Simulador em Vulkan (Laboratório)',
    itens: [
      'No simulador, o botão "Abrir simulador em Vulkan (Lab)" mostra a montagem em tela cheia, desenhada pela placa de vídeo, com arrastar e aproximar pelos dedos.',
      'Com o celular deitado, a tubulação fica mais longa e as peças e os textos, maiores.',
      'Condensador e evaporador com desenhos diferentes; compressor alternativo semi-hermético em corte, com os pistões em movimento.',
      'O simulador de sempre continua igual.',
      'Precisa do APK novo no celular.',
    ],
  },
  {
    id: '2026-12-25 04:15',
    versao: '0.1.173',
    titulo: 'Relógio: o teste não para quando o sinal cai',
    itens: [
      'Estanqueidade e vácuo agora rodam no celular. O relógio comanda e mostra: se ele perder o sinal, o teste continua.',
      'Se faltar leitura demais, o resultado é "Faltou leitura", e não aprovado.',
      'O relógio vibra e avisa o alarme ou o fim do teste mesmo com a tela apagada.',
      'Aparelhos › Relógio mostra as quedas de sinal das últimas 24 horas, com botão para compartilhar.',
      'Página nova no relógio: Alicate, com corrente, tensão e resistência em letra grande, mínimo e máximo.',
      'Sem sinal, os números do relógio viram "--" em vez de ficar parados na tela.',
      'Corrigido: o vácuo não é mais aprovado com pressão velha do vacuômetro.',
      'O teste de elevação do vácuo saiu do relógio.',
      'Precisa do APK novo no celular e da versão nova no relógio.',
    ],
  },
  {
    id: '2026-12-24 15:10',
    versao: '0.1.169',
    titulo: 'Alicate: capacitância só no automático',
    itens: ['Em capacitância o alicate escolhe a faixa sozinho e não aceita trocar pelo app. A tecla Faixa agora fica apagada ali, com o aviso "Só auto".'],
  },
  {
    id: '2026-12-24 14:58',
    versao: '0.1.168',
    titulo: 'Alicate: escala direta em capacitor e frequência',
    itens: [
      'Capacitor: toque em Faixa e escolha de 2 nF a 20 mF. O app leva o alicate até a escala.',
      'Frequência: de 200 Hz a 20 MHz, do mesmo jeito.',
    ],
  },
  {
    id: '2026-12-24 14:36',
    versao: '0.1.167',
    titulo: 'Alicate: escolha a escala direto',
    itens: [
      'Toque em Faixa e as escalas aparecem: 20, 200 ou 600 A, de 2 a 1000 V, 20 e 200 mV DC, de 200 Ω a 100 MΩ. Toque numa e o app leva o alicate até ela.',
      'Escala menor que o valor de agora fica apagada, porque só mostraria OL. Em capacitor e frequência, use Próxima faixa.',
      'As funções por onde o alicate só passa durante uma troca não entram mais no gráfico, na tabela nem no mínimo e máximo.',
      'Se o alicate não trocar porque está em Segurar, o app avisa e diz o que fazer.',
    ],
  },
  {
    id: '2026-12-24 13:58',
    versao: '0.1.166',
    titulo: 'Alicate: troca de função mais limpa',
    itens: [
      'Ao trocar de função, só a que você tocou fica piscando até o alicate chegar nela. As do caminho não acendem mais.',
      'O visor mostra para onde o alicate está indo, sem números soltos no meio da troca.',
    ],
  },
  {
    id: '2026-12-24 13:46',
    versao: '0.1.165',
    titulo: 'Ajustes: cor da opção marcada',
    itens: [
      'No tema New, a cor da opção marcada em Preferências › Diagnóstico agora preenche a linha toda, até as bordas do cartão.',
      'Em Estilo da barra de baixo, os quadrinhos não ficam mais colados nas bordas do cartão.',
    ],
  },
  {
    id: '2026-12-24 13:36',
    versao: '0.1.164',
    titulo: 'Alicate: funções nas teclas F1 a F4',
    itens: [
      'F1 corrente, F2 tensão, F3 resistência e F4 capacitor viraram fichas: toque numa e as funções dela abrem logo embaixo, com o símbolo de cada uma. A tecla em uso no alicate fica amarela.',
      'Toque na função que você quer: se for da tecla em uso, o app troca direto. Se for de outra, ele mostra no desenho do alicate qual tecla apertar uma vez e depois vai sozinho até a função.',
      'O número, as funções e as teclas do alicate cabem juntos na tela do tema New, sem rolar. Desconectar e Registro do Bluetooth ficam logo abaixo.',
      'Mínimo, média e máximo ficam recolhidos: toque em Mín e máx para abrir ou fechar. O app lembra como você deixou.',
      'Ao chegar na tensão, o app espera a leitura firmar antes de passar pelos mV. Com tensão nas pontas, ele para e pede para tirá-las.',
    ],
  },
  {
    id: '2026-12-24 13:05',
    versao: '0.1.163',
    titulo: 'Alicate: botão Auto',
    itens: [
      'Botão Auto, ao lado de Faixa: tira a escala do MANUAL e volta para a automática. O app dá a volta pelas funções do bloco e confere se o AUTO acendeu. Com tensão nas pontas, pede para tirá-las antes.',
      'A tela do alicate mostra as funções de cada tecla do aparelho: F1 corrente; F2 tensão em V e mV; F3 resistência, continuidade e diodo; F4 capacitância, frequência e NCV. A tecla em uso fica destacada.',
    ],
  },
  {
    id: '2026-12-24 12:51',
    versao: '0.1.162',
    titulo: 'Alicate: troca de função com um toque',
    itens: [
      'As funções do bloco em que o alicate está viraram botões: A DC e A AC; V e mV, DC e AC; Resistência, Continuidade e Diodo; Capacitância, Frequência e NCV.',
      'O app aperta a tecla Função quantas vezes precisar e confere a leitura a cada passo. Com tensão nas pontas, ele não passa pelos mV: pede para tirar as pontas antes.',
      'Para mudar de bloco, continue usando F1 a F4 no alicate: os botões mudam junto.',
    ],
  },
  {
    id: '2026-12-24 12:28',
    versao: '0.1.161',
    titulo: 'Alicate: tecla Função e registro do Bluetooth',
    itens: [
      'A tecla AC / DC agora se chama Função: ela passa para a próxima função do bloco em que o alicate está, como de AC para DC ou de capacitância para frequência.',
      'Hz / % só alterna com o alicate já em Frequência. Fora dela, o app agora avisa em vez de parecer que não funcionou.',
      '"Registro do Bluetooth" mostra o sinal que o alicate manda a cada tecla apertada nele. O app só escuta.',
    ],
  },
  {
    id: '2026-12-24 12:10',
    versao: '0.1.160',
    titulo: 'Alicate: tecla Brilho pelo app',
    itens: [
      'Nova tecla Brilho junto das outras: muda o brilho da tela do alicate pelo celular.',
      '"Descobrir teclas" agora testa o toque demorado, para procurar um jeito de trocar de função pelo app.',
    ],
  },
  {
    id: '2026-12-24 12:02',
    versao: '0.1.159',
    titulo: 'Alicate 3D mais realista',
    itens: [
      'O alicate ganhou luz de estúdio: brilho no plástico, vidro no visor, sombra e reflexo no chão, e o fio agora é cobre trançado.',
      'Com corrente passando, uma luz corre pelo fio até a garra. É só enfeite: os valores e o gráfico não mudam.',
      'Os outros gráficos 3D ganharam fundo e chão iluminados.',
    ],
  },
  {
    id: '2026-12-24 11:53',
    versao: '0.1.158',
    titulo: 'Gráficos 3D: cadeado e desenho mais liso',
    itens: [
      'Cadeado ao lado da engrenagem: trava a posição do gráfico 3D. Travado, o dedo não gira nem aproxima, a página rola normal e o toque na linha continua mostrando o valor e a hora.',
      'Curvas e bordas mais lisas em todos os gráficos do alicate, sem serrilhado nem listras. Os picos e os valores continuam os mesmos.',
    ],
  },
  {
    id: '2026-12-24 11:37',
    versao: '0.1.157',
    titulo: 'Alicate 3D mais nítido',
    itens: [
      'O desenho do alicate ficou com mais resolução: dá para ler o visor, a régua, as teclas e a marca.',
      'Os outros gráficos 3D também ficaram mais nítidos. Se o celular não acompanhar, a nitidez baixa sozinha para não travar.',
    ],
  },
  {
    id: '2026-12-24 06:30',
    versao: '0.1.156',
    titulo: 'Gráfico 3D com o desenho do alicate de verdade',
    itens: [
      'O modelo Alicate agora tem o desenho do aparelho, com a marca JF Refrigera. O visor dele mostra o valor de agora, a faixa e a régua, e muda quando você troca a faixa.',
      'Corrente: o fio passa na garra. Tensão: entram as pontas de prova nos dois fios e o gráfico fica azul.',
      'Resistência, continuidade, diodo e capacitor: as pontas de prova encostam na peça e o gráfico fica verde.',
    ],
  },
  {
    id: '2026-12-24 06:15',
    versao: '0.1.155',
    titulo: 'Fluido escolhido à mão com o manifold conectado',
    itens: [
      'O sistema tem um gás que o manifold não tem na lista, como o R-402B? Toque no fluido do painel ao vivo e escolha o certo. Ele passa a valer no painel, no gráfico, no Diagnóstico, na gravação, nos avisos e no relógio.',
      'A escolha à mão fica valendo mesmo se o manifold cair e reconectar, até você voltar para "Do manifold".',
      'Se o manifold estiver em outro gás, um aviso amarelo mostra os dois e deixa trocar com um toque. O X fecha o aviso, e ele só volta quando você escolher o fluido de novo.',
      'Do manifold o app usa só as pressões e as pinças: saturação, SA e SR são sempre calculados aqui.',
      'A gravação guarda o gás usado nas contas e o resumo mostra quando ele foi escolhido à mão.',
    ],
  },
  {
    id: '2026-12-24 06:00',
    versao: '0.1.154',
    titulo: 'Endereço pela localização',
    itens: [
      'Em Nova visita e em Novo equipamento, o botão "Usar minha localização" preenche rua, número, bairro, cidade e CEP. Confira o número: o GPS e o mapa erram.',
      'O que você já digitou não é trocado sem perguntar. Sem internet, o app guarda as coordenadas, que abrem no Maps e no Waze, para buscar o endereço depois.',
      'A posição só é enviada quando você toca no botão, e vai para o OpenStreetMap (serviço Nominatim).',
      'Correção: cadastrar outro aparelho do mesmo cliente com o endereço em branco não apaga mais o endereço e o telefone dele.',
    ],
  },
  {
    id: '2026-12-24 05:30',
    versao: '0.1.153',
    titulo: 'Alicate: mais três gráficos 3D e a engrenagem',
    itens: [
      'Partidas: cada partida do compressor vira uma onda, a mais nova na frente, com o pico da última, a média e o pico mais alto. O app acha as partidas sozinho.',
      'Alicate: a corrente sai do desenho do alicate no fio, com o valor de agora no visor dele.',
      '3 canais: a corrente do alicate com a alta e a baixa do manifold na mesma hora. Toque na linha para ver os três valores juntos.',
      'As configurações do gráfico ficaram na engrenagem: modelo, tempo, zoom, posição, planilha e apagar. Na tela ficam só Tabela e Pausar.',
    ],
  },
  {
    id: '2026-12-24 04:20',
    versao: '0.1.152',
    titulo: 'Botijas no formato de verdade',
    itens: [
      'O desenho das botijas na escolha de fluido agora segue a descartável de 13,6 kg: mais alta, com as duas alças abertas, válvula com borboleta, solda na cintura e fundo arredondado.',
      'As cores da norma e a faixa vermelha dos inflamáveis continuam iguais.',
    ],
  },
  {
    id: '2026-12-24 04:10',
    versao: '0.1.151',
    titulo: 'Fluidos com a botija na cor da norma',
    itens: [
      'Trocar o fluido ficou como na lista de controladoras: campo de pesquisa, grupos em botões e uma botija para cada um dos 240 fluidos, com o nome escrito nela.',
      'As cores são as tradicionais da norma AHRI Guideline N: R-22 verde-claro, R-134a azul-claro, R-404A laranja, R-410A rosa. Cinza é fluido sem cor na norma; faixa vermelha é inflamável.',
      'Confirme sempre o gás pelo rótulo: desde 2020 a norma recomenda botija nova toda cinza.',
      'Os últimos fluidos usados aparecem primeiro. Vale no Equipamento e local, no cadastro do equipamento e no simulador.',
    ],
  },
  {
    id: '2026-12-24 04:00',
    versao: '0.1.150',
    titulo: 'Alicate: gráfico ao vivo, com tela 3D',
    itens: [
      'Toque no número grande do alicate para abrir o gráfico. A tecla Voltar (ou o voltar do celular) traz de volta só os números.',
      'Dois modelos, trocados pela miniatura: Linha, com preenchimento, e Tela 3D, que gira com o dedo e aproxima com dois dedos. "Ver de frente" endireita para ler.',
      'Toque na linha para ver o valor e a hora. Dá para mudar o tempo na tela (de 15 segundos a 1 hora), dar zoom, voltar ao normal em 1:1 e abrir em tela cheia, também com o celular deitado.',
      'Tabela com todas as leituras, Pausar, Apagar e Planilha (CSV). O app guarda a última hora de leituras enquanto estiver aberto.',
    ],
  },
  {
    id: '2026-12-24 03:40',
    versao: '0.1.149',
    titulo: 'Todos os fluidos, dos antigos aos mais novos',
    itens: [
      'A lista foi de 26 para 240 fluidos: antigos que não se fabricam mais (R-11, R-500, R-401A, R-409A), retrofits (R-417A, R-438A, R-453A), novos de baixo GWP (R-471A, R-515B, R-466A), naturais e de ultrabaixa temperatura.',
      'Valem na P×T, no Diagnóstico, no simulador e na ficha do fluido. Os 26 de antes continuam na frente e com os mesmos valores.',
      'A busca também acha pelo nome comercial: MP39, HP80, MO29, FX10.',
      '"Ver todos" mostra os fluidos em grupos; toque no nome do grupo para abrir.',
      'Quando não achei uma segunda tabela para conferir, ou ela difere do cálculo, a P×T avisa. Os que não têm dado confiável ficaram de fora, e a busca diz o motivo.',
    ],
  },
  {
    id: '2026-12-24 03:00',
    versao: '0.1.148',
    titulo: 'Alicate: zeros iguais aos do visor',
    itens: [
      'O número grande agora mostra os mesmos zeros do alicate em cada faixa: 0000 em 600 A, 000,0 em 200 A, 00,00 em 20 A, 0000,0 em 1000 V. Vale para todas as funções.',
    ],
  },
  {
    id: '2026-12-24 02:40',
    versao: '0.1.147',
    titulo: 'Alicate: escalas iguais às do visor',
    itens: [
      'Réguas conferidas com o alicate: 2 V, 2 nF e 2 kHz marcam 0, 1 e 2; 600 A vai de 150 em 150; 1000 V vai de 200 em 200.',
      'A faixa maior de resistência agora é 100 MΩ, e não mais 200 MΩ. As leituras não mudaram, só a escala.',
      'Símbolo do capacitor ao lado da unidade, e a faixa na mesma linha das etiquetas.',
      'O nome "Diagnóstico" não aparece mais cortado na barra de baixo quando a letra do celular está maior.',
    ],
  },
  {
    id: '2026-12-24 02:20',
    versao: '0.1.146',
    titulo: 'Alicate: tela igual ao visor',
    itens: [
      'Símbolos do alicate ao lado da unidade: continuidade, diodo, AC (~) e DC (⎓).',
      'Régua com risquinhos e setinha, como no visor. Continuidade (200 Ω) e diodo (3 V) agora mostram a faixa e a régua.',
      'Etiqueta MANUAL quando a faixa está travada, e mínimo, média e máximo sempre em uma linha só.',
    ],
  },
  {
    id: '2026-12-24 02:00',
    versao: '0.1.145',
    titulo: 'Alicate: conectar pelo endereço (MAC)',
    itens: [
      'Em Aparelhos › Alicate, digite o endereço que aparece no iMeter embaixo do nome do alicate. O app conecta direto, sem depender da procura, e guarda para as próximas vezes.',
    ],
  },
  {
    id: '2026-12-24 01:50',
    versao: '0.1.144',
    titulo: 'Alicate: o app diz por que não achou',
    itens: [
      'Com a Localização (GPS) do celular desligada, o Android não mostra os aparelhos Bluetooth ao app. Agora a tela do alicate avisa e traz o botão "Ligar a Localização".',
      'Se faltar permissão, o aviso diz qual liberar e abre as permissões do app. A procura do alicate também ficou mais rápida.',
    ],
  },
  {
    id: '2026-12-24 01:40',
    versao: '0.1.143',
    titulo: 'Baixar sempre o APK mais novo',
    itens: [
      'Para quem está com um APK antigo, o botão "Baixar o APK" agora traz o mais novo publicado, e não mais o 0.1.139.',
    ],
  },
  {
    id: '2026-12-24 01:30',
    versao: '0.1.142',
    titulo: 'Alicate com o nome trocado',
    itens: [
      'O app agora lê o nome que o alicate anuncia, e não só o que o celular guardou. Antes, quem trocou o nome podia receber "Alicate não encontrado" com ele ligado do lado.',
      'Se mesmo assim não reconhecer, Aparelhos › Alicate mostra os aparelhos Bluetooth por perto, com nome e endereço. Toque no seu: o app confere se é o CMS061 e guarda para as próximas vezes.',
    ],
  },
  {
    id: '2026-12-24 01:10',
    versao: '0.1.141',
    titulo: 'Aviso e botão para baixar o APK novo',
    itens: [
      'Com um APK antigo, Consulta › Projetos e Atualizações e versões agora dizem que falta instalar o APK e trazem o botão "Baixar o APK". Antes o botão "Abrir projetos" só ficava apagado.',
    ],
  },
  {
    id: '2026-12-24 01:00',
    versao: '0.1.140',
    titulo: 'Alicate amperímetro pelo Bluetooth',
    itens: [
      'Em Aparelhos › Alicate, o app lê o OWON CMS061 ao vivo: função, valor grande, escala, mínimo, média e máximo. Trocou a função no alicate, a tela acompanha.',
      'As sete teclas do iMeter funcionam pelo app: AC/DC, Faixa, Segurar, Zerar, Hz/%, Máx/Mín e Pico de partida.',
      'Em corrente AC, o valor entra sozinho em "Corrente do compressor" no Diagnóstico. Não entra com Segurar, Zerar, Máx/Mín ou Pico ligados, nem com a garra vazia. Digitar o valor desliga a entrada automática.',
      '"Descobrir teclas" procura os comandos das teclas F1 a F4, que o fabricante não documenta.',
    ],
  },
  {
    id: '2026-12-24 00:05',
    versao: '0.1.139',
    titulo: 'Visualizador de projetos da obra',
    itens: [
      'Em Consulta › Projetos, abra plantas em PDF ou imagem e modelos 3D em GLB ou glTF, também de uma pasta ou ZIP. Arquivo recebido em conversa ou e-mail: "Abrir com" › Visualizador de Projeto. Precisa instalar o APK novo e do Android 11 ou mais novo.',
      'Na planta: zoom, medição calibrada, marcações com a S Pen e fotos; ao medir, o botão da S Pen desfaz a última linha. No 3D: girar, deslocar, medir, cortar e isolar elementos, desenhando com Vulkan.',
      '"Disponibilizar para a obra" deixa o projeto para consultar sem internet. A tela pede 120 Hz e o "Teste 120 Hz" mostra os quadros por segundo e os engasgos.',
    ],
  },
  {
    id: '2026-12-23 21:10',
    versao: '0.1.133',
    titulo: 'Diagrama elétrico gráfico em mais 7 controladoras Full Gauge',
    itens: [
      'MT-530E Super, MT-543E Plus, RT-607E Plus, MT-512G, TIC-17RGTi, TC-900EL Power e Microsol II E Plus ganharam o diagrama gerado pelo app, com bornes e fios, no mesmo estilo das outras Full Gauge. A figura do manual continua logo abaixo.',
      'Nos modelos em que o manual não diz que equipamento cada saída comanda (MT-530E, MT-543E, Microsol), as cargas aparecem como genéricas e o app não oferece montagem de compressor. Onde o manual não desenha uma ligação (os comuns do MT-543E, por exemplo), o diagrama avisa "a confirmar".',
      'No TC-900EL Power, a alimentação de 12 ou 24 Vac/dc do controlador aparece separada da alimentação das cargas, como no manual. A sonda de 4 fios do MT-530E Super também é desenhada.',
      'PCT-410E Plus, VX-1025E Plus, RCK-862 Plus e D-Core seguem só com a figura do manual.',
    ],
  },
  {
    id: '2026-12-23 20:10',
    versao: '0.1.130',
    titulo: 'Diagrama elétrico gráfico de volta em 7 controladoras Full Gauge',
    itens: [
      'Em Consulta › Controladores, a aba Diagrama da MT-512E 2HP, MT-512E Faston, MT-512E Log, MT-516E, TC-900E Power, TC-900E 2HP e TC-900E Log volta a mostrar o desenho gerado pelo app, com bornes e fios: toque no borne para destacar o circuito, zoom, girar, tela cheia e exportar em PNG, PDF ou SVG. A figura do manual continua logo abaixo, para conferir.',
      'Cada circuito foi lido no desenho do manual do próprio modelo. Onde o manual não diz (qual fio é fase e qual é neutro, qual carga a saída 2 da MT-516E comanda), o desenho avisa "a confirmar" em vez de supor.',
      'Escolha 115 ou 230 Vac conforme o modelo (MT-512E 2HP e Log: bornes 9 e 10 ou 11; Faston: 7 e 8 ou 9; TC-900E: 9 e 10 ou 11). Nova montagem "Carga direta no relé (como no manual)": o compressor ligado direto no relé do controlador, como no desenho do fabricante.',
      'As outras controladoras Full Gauge seguem com a figura do manual.',
    ],
  },
  {
    id: '2026-12-23 19:50',
    versao: '0.1.128',
    titulo: 'Botões novos na ficha das controladoras',
    itens: [
      'Em Consulta › Controladores, Parâmetros, Diagrama, Manual e Gerar viraram botões separados, com ícone e do mesmo tamanho, em uma linha só. Gerar não sai mais da tela, mesmo com letra grande.',
      'Os blocos da ficha ganharam espaço entre si: os botões não ficam mais colados no texto de cima nem no cartão de baixo.',
    ],
  },
  {
    id: '2026-12-23 19:35',
    versao: '0.1.126',
    titulo: 'Tabela de ligação das controladoras cabe na tela do celular',
    itens: [
      'Em Consulta › Controladores › Diagrama elétrico, cada borne ocupa uma linha: o número colorido à esquerda e, ao lado, a função e a ligação em toda a largura. Nada mais fica cortado na borda, mesmo com letra grande.',
      'Quando a função e a ligação diziam a mesma coisa, o texto aparece uma vez só.',
      'Na aba Manual, a lista de alarmes e códigos de erro também cabe na tela.',
    ],
  },
  {
    id: '2026-12-17 08:06',
    versao: '0.1.125',
    titulo: 'Cartão Montagem alinhado ao simulador no celular',
    itens: [
      'Em Consulta › Simulador › Laboratório, as duas bordas laterais do cartão Montagem acompanham as do cartão do circuito logo acima. Os dois têm a mesma largura e o mesmo arredondamento nos cantos.',
    ],
  },
  {
    id: '2026-12-17 08:01',
    versao: '0.1.124',
    titulo: 'Histórico atualizado com as melhorias do simulador',
    itens: [
      'Em Mais › Histórico de versões, você pode consultar o que mudou no tamanho do circuito nas versões 0.1.122 e 0.1.123.',
    ],
  },
  {
    id: '2026-12-17 07:58',
    versao: '0.1.123',
    titulo: 'Simulador com bordas mais finas e circuito mais alto',
    itens: [
      'Em Consulta › Simulador › Laboratório, as bordas laterais ficaram mais finas. Com o celular em pé, o circuito aparece inteiro, 8% mais alto que largo.',
    ],
  },
  {
    id: '2026-12-17 07:55',
    versao: '0.1.122',
    titulo: 'Circuito do simulador mais largo no celular',
    itens: [
      'Em Consulta › Simulador › Laboratório, o desenho aproveita melhor a largura da tela. Dá para ver o circuito maior logo ao abrir e usar dois dedos para aproximar uma peça.',
    ],
  },
  {
    id: '2026-12-17 07:50',
    versao: '0.1.121',
    titulo: 'As 17 controladoras Full Gauge conferidas pelos manuais, com o desenho de ligação do fabricante',
    itens: [
      'Fotos novas das 17 Full Gauge, escolhidas pelo Júlio. TC-900E 2HP, TC-900EL Power, MT-512E Faston, MT-512G, PCT-410E Plus, TIC-17RGTi e VX-1025E Plus ganharam foto.',
      'Parâmetros conferidos com o manual de cada modelo. Quando o fabricante não informa o padrão, a ficha diz isso, em vez de mostrar um valor inventado. O RCK-862 Plus passou de 42 para 121 funções (a ficha avisa o que ainda falta).',
      'A aba Diagrama elétrico dessas 17 mostra o desenho dos bornes tirado do próprio manual, com revisão e página. Toque no desenho para abrir em tela cheia e ampliar com dois dedos.',
      'Bornes corrigidos no TC-900E 2HP, TC-900EL Power, MT-512E Faston, MT-512E Log, MT-512G, RT-607E Plus e MT-543E Plus.',
    ],
  },
  {
    id: '2026-12-17 04:10',
    versao: '0.1.120',
    titulo: 'Controladoras: ao escolher, só a escolhida aparece',
    itens: [
      'Em Consulta › Controladores, ao tocar numa controladora a biblioteca some e a tela mostra só ela, com imagem, identificação e as abas (Parâmetros, Diagrama elétrico, Manual…) logo abaixo, já no começo do conteúdo, sem rolar.',
      'O botão "Trocar controladora" no topo da ficha volta à biblioteca com a busca como estava. Ao escolher outro modelo, tudo é atualizado do zero.',
    ],
  },
  {
    id: '2026-12-17 03:50',
    versao: '0.1.119',
    titulo: 'Três controladoras refeitas pelos manuais, com diagrama elétrico interativo',
    itens: [
      'COEL E34B Wi-Fi (novo), Full Gauge MT-512E 2HP e TC-900E Power agora vêm direto dos manuais oficiais: todos os parâmetros com código, faixa, padrão e unidade, mais especificações técnicas, alarmes e códigos de erro e os procedimentos de configuração, na nova aba Manual. Com isso, os códigos do TC-900E Power e do MT-512E 2HP mudaram (por exemplo, o setpoint do TC-900E Power é o F26); as variantes sem manual próprio continuam marcadas a conferir.',
      'O diagrama elétrico dessas três tem desenho em vetor com toque no borne para destacar o circuito, zoom com dois dedos ou duplo toque, giro de 90°, tela cheia e atalhos para comando, bornes, sensores e potência. Você escolhe a tensão de comando, monofásico ou trifásico e a montagem: pump down (sugerida), solenoide, direto com pressostatos ou direto simples. Exporta em PNG, PDF e SVG.',
      'Bornes corrigidos pelos manuais: no TC-900E Power o degelo é um relé reversível (12 comum, 13 NF, 14 NA), e na COEL E34B o 1 é o comum das saídas e os bornes 6 e 7 são a alimentação. O diagrama só mostra "bornes conferidos" quando bate com a ficha do manual; senão aparece "NÃO VALIDADO". Os componentes externos são uma montagem típica sugerida, e as pendências ficam listadas.',
    ],
  },
  {
    id: '2026-12-17 03:30',
    versao: '0.1.118',
    titulo: 'Campos de pressão e temperatura da régua P×T sem corte',
    itens: [
      'Ao editar o cartão de Pressão ou de Temperatura da régua, o número ganha a largura toda do cartão e o ± e a unidade ficam numa linha abaixo, sem sobrepor nem cortar, também com fonte grande.',
      'O valor atual continua ali ao abrir a edição (o cursor vai para o fim, nada é apagado), a borda amarela saiu e o foco usa o azul do tema. O cartão rola para ficar visível com o teclado aberto.',
    ],
  },
  {
    id: '2026-12-17 03:10',
    versao: '0.1.117',
    titulo: 'Escolha do modo do diagnóstico em lista, sem texto cortado',
    itens: [
      'Em Mais › Diagnóstico, os três modos (Instrumentação, Diagnóstico manual e Diagnóstico automático) agora aparecem um embaixo do outro, na largura toda, cada um com ícone, nome, explicação curta e a marca de qual está escolhido. Os textos quebram de linha em vez de vazar, também com fonte grande.',
      'O funcionamento dos modos não mudou.',
    ],
  },
  {
    id: '2026-12-17 02:30',
    versao: '0.1.116',
    titulo: 'Digitar pressão ou temperatura direto na régua P×T',
    itens: [
      'Na régua P×T, toque no cartão de Pressão ou de Temperatura (tem um lápis no canto) e digite o valor, com vírgula ou ponto e sinal de menos pelo botão ±. Ao confirmar, o outro cartão, a régua e o controle deslizante acompanham.',
      'A conversão respeita a unidade, manométrica ou absoluta, a atmosfera local e bolha ou orvalho. Valores fora da faixa do fluido não são aceitos: aparece a faixa válida.',
    ],
  },
  {
    id: '2026-12-17 02:00',
    versao: '0.1.112',
    titulo: 'Pressão manométrica ou absoluta na tela P×T',
    itens: [
      'Em Consulta › P×T há um seletor Manométrica | Absoluta. Ao trocar, os cartões de pressão, a régua, o conversor e a tabela mudam de unidade na hora (psig/psia, barg/bara, kPa(g)/kPa(a)) e a temperatura de saturação continua a mesma, inclusive bolha e orvalho dos fluidos zeotrópicos.',
      'A pressão manométrica usa a atmosfera local: estimada pela altitude (como já era) ou, se você tiver barômetro, a pressão atmosférica medida que digitar ali. A medida substitui a estimada, nunca se somam.',
      'A escolha fica salva no celular e vale para todos os fluidos.',
    ],
  },
  {
    id: '2026-12-17 01:30',
    versao: '0.1.111',
    titulo: 'Busca na lista de controladoras e abas logo abaixo do modelo',
    itens: [
      'Em Consulta › Controladores há um campo "Buscar controladora": digite parte do fabricante, do modelo ou do código (full gauge, tc900, mt-512) e a lista se refina enquanto você digita, sem diferenciar maiúsculas de minúsculas.',
      'Ao tocar numa controladora, a ficha com nome, imagem e dados aparece com as abas Parâmetros e Diagrama elétrico logo abaixo, na mesma tela. Trocar de controladora atualiza as duas abas.',
    ],
  },
  {
    id: '2026-12-17 01:20',
    versao: '0.1.110',
    titulo: 'Bluetooth mais firme e relógio sem dados velhos',
    itens: [
      'Com o manifold ou o vacuômetro conectados, o app agora segue vivo com a tela bloqueada, em outro app ou na câmera: aparece o aviso "Instrumentos conectados" e as leituras não congelam mais. Precisa deste APK instalado uma vez.',
      'Se a conexão ficar "viva" mas parar de mandar leituras, o app percebe em poucos segundos, solta a conexão travada e reconecta sozinho. A reconexão automática agora insiste por até 10 minutos (antes desistia em cerca de 1) e conta o tempo de verdade.',
      'Relógio: o celular só manda o que acabou de chegar do aparelho, um envio de cada vez (sem fila de leituras atrasadas), e o relógio ignora mensagem atrasada ou fora de ordem. Número velho nunca aparece como ao vivo.',
      'Pela internet, o celular também tenta os relógios ligados quando a lista do app do relógio demora a voltar, e cada leitura nova dispara o envio na hora (o temporizador do app é adiado com a tela apagada).',
    ],
  },
  {
    id: '2026-12-17 00:50',
    versao: '0.1.109',
    titulo: 'Ligar e desligar o diagnóstico: Instrumentação, manual ou automático',
    itens: [
      'Em Mais › Diagnóstico (e num seletor no topo das leituras e em Aparelhos) você escolhe como o app trabalha: Instrumentação (só medir, sem sugestão de falha), Diagnóstico manual (só roda quando você toca em Diagnosticar no Resultado) ou Diagnóstico automático (como era antes, e continua sendo o padrão).',
      'Fora do automático o diagnóstico não é só escondido: ele nem roda. Isso vale para as leituras, para o simulador ao vivo e para as verificações de 5 minutos da gravação, o que poupa processamento e bateria.',
      'Medição, Bluetooth, gravação, gráficos, SA, SR, saturação, faixas e alarmes (golpe de líquido, descarga quente, vácuo, conexão) funcionam igual nos três modos. Trocar o modo não desconecta nada nem apaga leituras, e a escolha fica guardada ao fechar o app.',
      'Nos avisos de 5 minutos, o que o diagnóstico sugere aparece num bloco à parte ("Sugestão do diagnóstico"), separado dos alarmes e limites, e só os alarmes fazem o celular vibrar. Atendimentos e diagnósticos já salvos ficam como estavam.',
    ],
  },
  {
    id: '2026-12-13 15:30',
    versao: '0.1.108',
    titulo: 'Novo tema New: modo campo com manômetros em arco',
    itens: [
      'Em Mais › Aparência há o tema New: fundo quase preto (economiza bateria na tela OLED), manômetros de baixa e alta em arco, as seis leituras (evaporação, condensação, pinças, SA e SR) em cartões e a tendência dos últimos 15 minutos, tudo com os instrumentos reais.',
      'Aparelhos ganha as fichas Ao vivo, Gráfico e Vácuo. No Gráfico: pressões ou SA e SR de 3, 6 ou 15 minutos, cursor para ler qualquer instante, últimas leituras e exportação CSV. No Vácuo: arco do testo 552, meta editável, variação em 1 minuto e curva de vácuo com a linha da meta.',
      'Pausar congela a tela para anotar (a gravação continua); Salvar leva as leituras do manifold para o Diagnóstico. Sem sinal, a curva para e aparece a hora da última leitura, sem inventar valores.',
      'Consulta › P×T ganha a régua de saturação com bolha e orvalho, e a Estática mostra a comparação com orvalho e bolha do gás escolhido. Mais ganha "Trabalho": atalhos para os instrumentos, sensores e medições salvas.',
      'Os outros temas continuam iguais; o New é só mais uma opção.',
    ],
  },
  {
    id: '2026-12-09 03:30',
    versao: '0.1.107',
    titulo: 'Debater com IA as falhas sugeridas no Diagnóstico',
    itens: [
      'No Contestar de cada falha há o botão Debater com IA: você escreve seu argumento (ex.: "não é falta de gás, a carga foi pesada") e a IA escolhida em Configurações (Claude, ChatGPT ou Gemini) responde com base nas leituras, nas contas, nas hipóteses e no que você já conferiu.',
      'A IA diz o que medir para decidir e, quando o que você falou bate com uma conferência da lista, mostra o botão "Marcar". Ela só sugere: a lista só muda quando você toca.',
      'A conversa fica guardada no atendimento em andamento, até limpar as leituras. O "outro motivo" que você escreveu vai junto. Precisa de internet; sem ela, as conferências do Contestar continuam funcionando.',
    ],
  },
  {
    id: '2026-12-09 00:30',
    versao: '0.1.106',
    titulo: 'Datalog completo, gráficos e temperatura da câmara na gravação',
    itens: [
      'A gravação agora guarda uma leitura por segundo, do segundo 0 até o Encerrar, sem pular nada. Antes era uma a cada 5 segundos e rareava nas gravações longas.',
      'Na gravação salva (Aparelhos › Gravações) há o datalog completo em tabela: tempo, hora, baixa, alta, as duas pinças, vácuo, evaporação da água, ar do vacuômetro e a câmara, uma linha por segundo, de 60 em 60 linhas. Copiar datalog e Mandar datalog levam todas as linhas para uma planilha.',
      'Gráficos no mesmo eixo de tempo: um das pressões de alta e de baixa, um das temperaturas (pinça de alta, pinça de baixa e a câmara) e o do vácuo. Tudo isso também aparece ao vivo, em Gravando agora.',
      'Campo para anotar à mão a temperatura de dentro da câmara: toque em "Gravando" na barra de baixo (em qualquer tela) ou use o campo em Gravações. Cada anotação entra no datalog, na tabela e no gráfico de temperaturas.',
      'As gravações ficam guardadas num banco do celular sem o limite pequeno de antes, e as antigas passam para lá sozinhas. Elas não entram na cópia de dados porque são grandes: mande a tabela ou o resumo.',
    ],
  },
  {
    id: '2026-12-08 20:50',
    versao: '0.1.105',
    titulo: 'Fotos reais nos controladores Full Gauge',
    itens: [
      'Em Consulta › Controladores, oito modelos agora aparecem com a foto do produto: TC-900E Log, MT-512E Log, MT-543E Plus, MT-516E, MT-530E Super, Microsol II E Plus, RT-607E Plus e RCK-862 Plus.',
      'Os modelos que ainda não têm foto continuam com o desenho.',
    ],
  },
  {
    id: '2026-12-08 20:45',
    versao: '0.1.104',
    titulo: 'Botão Encerrar atendimento em todas as telas',
    itens: [
      'Enquanto o app grava o manifold ou o vacuômetro, aparece uma barra acima da barra de baixo, em todas as telas, com "Gravando" e o tempo e o botão Encerrar atendimento.',
      'Encerrar atendimento para a coleta de dados, salva a gravação e desconecta os instrumentos. Se quiser continuar vendo as leituras ao vivo, escolha "Só parar de gravar".',
      'Depois de encerrar, dá para abrir a gravação na hora e, se o Diagnóstico tiver leituras na tela, salvar também o atendimento.',
    ],
  },
  {
    id: '2026-12-08 20:30',
    versao: '0.1.103',
    titulo: 'Contestar as falhas sugeridas no Diagnóstico',
    itens: [
      'Cada falha do Resultado ganhou o botão Contestar: mostra por que o app sugeriu (as leituras que combinam e as que não combinam) e deixa marcar o que você conferiu em campo, como carga feita na balança, condensador limpo ou teste do bulbo.',
      'O que você marca descarta, enfraquece, reforça ou confirma a falha, e a lista se refaz na hora. As descartadas ficam em "Descartadas por você", com o motivo e o botão Rever.',
      'Dá para marcar uma leitura como duvidosa (pinça mal presa, ar externo estimado, gás errado no manifold): ela sai da conta e aparece riscada.',
      'O app rebate: quando o que você marcou briga com uma leitura, ou quando a primeira falha sai, ele diz o que mais explica as leituras.',
      'Vale até limpar as leituras, entra nos avisos de 5 em 5 minutos da gravação e vai junto ao salvar e compartilhar o atendimento. Funciona sem internet.',
    ],
  },
  {
    id: '2026-12-08 19:45',
    versao: '0.1.102',
    titulo: 'Correção: orifício da VET voltava para 02',
    itens: [
      'O orifício e a equalização escolhidos no simulador do Diagnóstico não ficavam guardados: ao trocar de tela e voltar, voltava para 02. Agora ficam.',
    ],
  },
  {
    id: '2026-12-08 19:30',
    versao: '0.1.101',
    titulo: 'Orifício da VET no simulador do Diagnóstico',
    itens: [
      'No simulador do Resultado e no simulador ao vivo, equipamento com VET agora deixa escolher o orifício (0X a 06) e a equalização (interna ou externa). Antes ficava preso no 02 com equalização externa.',
      'A escolha fica guardada e não mexe na montagem do Laboratório.',
    ],
  },
  {
    id: '2026-12-08 19:00',
    versao: '0.1.100',
    titulo: 'Relógio também pela internet (4G ou Wi-Fi)',
    itens: [
      'Longe do Bluetooth, as leituras vão ao relógio pela internet (4G ou Wi-Fi do relógio). Precisa da "Conexão remota" ligada no app Galaxy Wearable.',
      'Pela internet o celular manda a cada 2 segundos, o relógio espera mais antes de mostrar "sem sinal" e indica "Pela internet".',
      'O app do relógio procura e baixa as próprias atualizações pela internet dele, sem precisar do celular por perto. Na tela de atualização do relógio há o botão Procurar.',
      'Precisa do APK novo do celular e da versão nova do app do relógio.',
    ],
  },
  {
    id: '2026-12-08 18:30',
    versao: '0.1.99',
    titulo: 'Aviso de possíveis problemas a cada 5 minutos e botão Encerrar',
    itens: [
      'Com o manifold ou o vacuômetro conectado, a cada 5 minutos o app olha as leituras e mostra na tela, em qualquer aba, um cartão com os possíveis problemas: ! vermelho para possível problema, ! amarelo para atenção. Tudo certo aparece em verde e some sozinho.',
      'Manifold: superaquecimento e sub-resfriamento com a falha mais provável (pelo tipo de sistema escolhido), risco de golpe de líquido, baixa oscilando, sistema parado com a pressão caindo (vazamento), pinça sem leitura e gás do manifold diferente do app.',
      'Vacuômetro: vácuo que não passa de 20.000 mícrons, vácuo parado (umidade ou vazamento), vácuo subindo, vácuo abaixo de 500 (hora do teste de decaimento) e bateria fraca. A queda de conexão com cada instrumento também aparece.',
      'Ao lado de "Gravando" aparece quantos avisos a última verificação teve; tocar abre a lista. Todas as verificações ficam guardadas na gravação e vão junto no resumo do WhatsApp.',
      'Novo botão "Encerrar e salvar": para de gravar sem desconectar os instrumentos. Para gravar de novo, toque em "Gravar de novo" ou desconecte e conecte.',
    ],
  },
  {
    id: '2026-12-08 18:00',
    versao: '0.1.98',
    titulo: 'Gravação automática do manifold e do vacuômetro',
    itens: [
      'Conectou o manifold ou o vacuômetro (um ou os dois), o app começa a gravar as leituras sozinho, com qualquer tela aberta. Ao desconectar, a gravação fica salva.',
      'Se a conexão cair e voltar em até 2 minutos, a gravação continua a mesma, sem partir em pedaços. Tocar em Desconectar salva na hora.',
      'Nova ficha Aparelhos › Gravações: cada gravação com o gráfico das pressões de alta e de baixa e a curva do vácuo, o menor, o maior e o último valor de cada leitura, e um campo para anotar o local.',
      'Dá para mandar o resumo pelo WhatsApp ou copiar a tabela com todas as leituras para uma planilha. Embaixo das luzes dos instrumentos aparece "Gravando" com o tempo.',
      'Para separar um serviço do outro sem desconectar, toque em "Salvar agora e começar outra". A gravação automática pode ser desligada na mesma tela.',
    ],
  },
  {
    id: '2026-12-08 17:30',
    versao: '0.1.97',
    titulo: 'Carga térmica de adega e escolha dos equipamentos',
    itens: [
      'Nova ficha Consulta › Carga térmica: adega climatizada pelo método ASHRAE (sem NBR 16401). Entram as paredes, o teto e o piso (painel, alvenaria ou laje com isolante, ou o U do fabricante), o vidro, o sol, o ar que entra pela porta, as garrafas que chegam, as pessoas, a luz, os equipamentos e os ventiladores.',
      'Em Resultado: a carga em W, BTU/h e kcal/h, cada parcela com a conta feita, o calor sensível e a umidade (SHR), se o vidro vai suar por fora e quanto tempo a adega aguenta sem energia. O botão copia a memória de cálculo.',
      'Em Equipamentos: a evaporação e a capacidade de catálogo do evaporador, a faixa do compressor no ponto de projeto (com os modelos do catálogo do app para começar a busca) e a capacidade do condensador corrigida pela altitude e pelo ar na condensadora.',
      'Em Premissas estão todas as fórmulas, os valores e o que ainda falta você confirmar. Os dados ficam gravados no celular.',
    ],
  },
  {
    id: '2026-12-08 15:30',
    versao: '0.1.96',
    titulo: 'Catálogo de controladores Full Gauge completo, com desenhos',
    itens: [
      'Entraram os modelos do catálogo Full Gauge: MT-516E, MT-530E Super, MT-543E Plus, RT-607E Plus, TIC-17RGTi, Microsol II E Plus, D-Core, VX-1025E Plus, PCT-410E Plus e RCK-862 Plus, cada um com parâmetros e ligação lidos do manual oficial. O TC-900E Log agora também vem do manual dele, com as funções e a ligação do próprio modelo.',
      'RCK-862 Plus: ficha parcial. Tem a ligação completa e os parâmetros principais (grupos, sucção e descarga); o resto está no manual do aparelho, e a ficha avisa isso.',
      'D-Core: o manual não traz o esquema de ligação, então a ficha mostra só a capacidade dos relés e manda ligar pela etiqueta.',
      'A aba Gerar só aparece nos modelos de refrigeração com degelo; nos de pressão, válvula e umidade ela fica de fora.',
      'Cada controlador e cada compressor ganhou um desenho no catálogo (a frente do aparelho e a forma do compressor), para achar o modelo mais rápido. São desenhos representativos, não fotos.',
    ],
  },
  {
    id: '2026-12-08 14:00',
    versao: '0.1.94',
    titulo: 'Mais modelos Full Gauge em Controladores',
    itens: [
      'Entraram as variantes das famílias TC-900E (TC-900E Log, TC-900E 2HP e TC-900EL Power) e MT-512E (MT-512E Log, MT-512E Faston e MT-512G), também no Gerador de parâmetros.',
      'Essas variantes ainda não foram conferidas com o manual de cada uma: as funções e a ligação são as do modelo-base da família (TC-900E Power ou MT-512E 2HP). Funções a mais das versões Log (relógio, registro, Sitrad) ficaram de fora. Confira no manual do aparelho antes de programar.',
    ],
  },
  {
    id: '2026-12-08 12:00',
    versao: '0.1.93',
    titulo: 'Gerador de parâmetros do controlador',
    itens: [
      'Nova aba Consulta › Controladores › Gerar: escreva o que precisa (ex.: "câmara de congelados a −18 °C, degelo elétrico 4 vezes ao dia, 2 sensores, proteção de 3 min no compressor") ou toque nos atalhos (Congelados, Resfriados, Cervejeira, Adega, Balcão frigorífico) e receba a tabela pronta com os códigos do modelo escolhido (SP, F02, r.d…).',
      'Cada valor vem com a justificativa e a marca de onde veio: Informado, Calculado ou Assumido automaticamente (o que você não disse entra como padrão técnico seguro para você revisar).',
      'Regras de segurança aplicadas: compressor parado no mínimo 3 min, diferencial entre 1 e 6 °C, drenagem depois do degelo, travas do setpoint e nenhum valor fora da faixa do controlador. Quando o modelo não faz o que foi pedido (ex.: degelo elétrico sem relé de degelo), aparece um aviso.',
      'Vá marcando cada função conforme programa no painel e salve o preset na ficha do equipamento (Serviço › Equipamentos › Parâmetros do controlador). Funciona sem internet.',
    ],
  },
  {
    id: '2026-12-08 10:00',
    versao: '0.1.88',
    titulo: 'Parear o relógio ficou mais fácil',
    itens: [
      'O campo do endereço do relógio abre o teclado com ponto e dois-pontos. Também aceita vírgula no lugar do ponto e espaço no lugar dos dois-pontos.',
      'Ao parear aparece "Pareando…" e, se o relógio não responder em 25 segundos, uma mensagem dizendo o que conferir, em vez de ficar girando.',
      'Com o próximo APK do celular, o pareamento não espera mais a procura do relógio pelo Bluetooth.',
    ],
  },
  {
    id: '2026-12-08 09:30',
    versao: '0.1.86',
    titulo: 'Correção: tela do relógio parada em "Procurando o relógio…"',
    itens: [
      'Aparelhos › Relógio ficava para sempre em "Procurando o relógio…" e o cartão de parear não aparecia. Corrigido; as leituras também não estavam indo para o relógio por causa disso.',
      'O cartão "Depuração sem fio" aparece logo, mesmo enquanto o celular procura o relógio.',
      'A escolha da taxa da tela (120 Hz) em Aparência tinha o mesmo defeito e também foi corrigida.',
      'Com o próximo APK do celular, o relógio ligado aparece mesmo antes de ter o app, com a indicação "(sem o app)".',
    ],
  },
  {
    id: '2026-12-08 09:00',
    versao: '0.1.84',
    titulo: 'Parâmetros e ligação de controladores',
    itens: [
      'Nova ficha Consulta › Controladores: escolha a marca e o modelo (Full Gauge TC-900E Power e MT-512E 2HP, Coel TLZ11) e veja cada função com código em destaque, descrição, faixa de ajuste, unidade, padrão de fábrica e categoria.',
      'Busca pelo código (F01, f1, r.d, SP) ou por palavra (degelo, diferencial, retardo, sensor), com filtro por categoria e opção de buscar em todos os modelos.',
      'Aba Ligação elétrica: régua de bornes colorida por função, tabela de ligação, corrente máxima de cada relé e os avisos de segurança (quando usar contatora).',
      'Os valores ainda estão marcados "a conferir com o manual": a numeração das funções muda entre versões do mesmo modelo. Confira a etiqueta do controlador antes de ajustar ou ligar.',
      'Funciona sem internet.',
    ],
  },
  {
    id: '2026-12-08 00:00',
    versao: '0.1.83',
    titulo: 'Leituras no relógio (Galaxy Watch)',
    itens: [
      'Nova tela Aparelhos › Relógio: mostra o relógio pareado, se as leituras estão indo para ele e a versão do app do relógio.',
      'Com o manifold ou o vacuômetro ligados, o celular manda ao relógio a cada segundo as pressões, as pinças, a saturação, o SA, o SR e o vácuo.',
      'Botão "Atualizar relógio": o celular baixa a versão nova do app do relógio e manda pelo Bluetooth; no relógio é só tocar em Atualizar.',
      'Depuração sem fio: pareie uma vez com o código do relógio e o celular instala ou atualiza o app do relógio pelo Wi-Fi, sem PC e sem tocar no relógio (serve para a primeira instalação).',
      'Precisa do APK novo do celular (a ligação com o relógio é uma parte nativa).',
    ],
  },
  {
    id: '2026-12-07 20:00',
    versao: '0.1.71',
    titulo: 'Dicas de uso em cada tela',
    itens: [
      'Na primeira visita a cada tela aparece um cartão curto de dica no topo, sem janela e sem travar o que você está fazendo. "Entendi" dispensa só aquela dica, e a seta minimiza o cartão.',
      'O botão ? no topo das telas com dicas mostra a orientação da tela quando você quiser.',
      'Em Ajustes › Dicas de uso: chave para ligar ou desligar as dicas automáticas e o botão "Reexibir todas as dicas".',
      'Em Ajustes, a nova seção "Ajuda e dicas" tem a Central de ajuda, com todas as dicas do app agrupadas por aba.',
      'Tudo fica guardado no celular e funciona sem internet.',
    ],
  },
  {
    id: '2026-12-07 18:00',
    versao: '0.1.70',
    titulo: 'Relatar problema ou ideia de dentro do app',
    itens: [
      'Em Ajustes, o novo item "Relatar problema ou ideia" abre uma folha para escolher Erro ou Ideia, escrever e, se quiser, anexar uma captura de tela.',
      'O app anexa sozinho a versão (e o número da montagem do APK), o modelo do celular e do Android, e a última tela em que você estava antes de abrir Ajustes.',
      'Funciona sem internet: "Guardar para depois" deixa o relato numa fila em Ajustes › Relatos. "Enviar" compartilha o texto pronto para o desenvolvimento, e dá para abrir o chamado já preenchido no GitHub.',
      'Os relatos entram na cópia de dados.',
    ],
  },
  {
    id: '2026-12-07 16:00',
    versao: '0.1.69',
    titulo: 'Ficha por equipamento',
    itens: [
      'Em Serviço › Equipamentos, "Novo equipamento" abre a ficha cadastral completa: cliente (telefone e endereço), local, marca, modelo, série, tag ou QR Code, tipo de sistema, fluido, carga nominal (g ou kg), tensão, capacidade (BTU/h ou kcal/h) e observações técnicas.',
      'A ficha do aparelho reúne os dados de placa, os alertas de tendência, a linha do tempo das visitas e o comparativo entre duas visitas. Dá para editar ou apagar o aparelho.',
      'O botão "Nova leitura" abre o Diagnóstico já com o fluido e o tipo de sistema do aparelho, e o que você salvar entra no histórico dele.',
      'Se o celular tiver leitor de código, o botão QR preenche o número de série pela foto da etiqueta.',
    ],
  },
  {
    id: '2026-12-07 14:00',
    versao: '0.1.68',
    titulo: 'Histórico de equipamento: compare as visitas',
    itens: [
      'No fim do Resultado, o botão "Salvar no histórico" guarda a leitura ligada a um aparelho. Escolha um aparelho que já existe ou cadastre na hora (cliente, local, marca, modelo e série ou tag).',
      'Com um aparelho escolhido, o Resultado já compara as leituras de agora com a última visita dele: mudança de pressão, superaquecimento, sub-resfriamento, temperaturas e corrente.',
      'Nova ficha Serviço › Equipamentos: lista dos aparelhos, linha do tempo das visitas e comparativo lado a lado entre duas visitas (marque "Comparar" em duas).',
      'Alertas de tendência: o app avisa quando o superaquecimento só sobe, o sub-resfriamento só cai, a pressão de baixa vai caindo ou a corrente vai subindo visita após visita (a partir de 3 visitas).',
      'Os aparelhos e clientes também entram na cópia de dados.',
    ],
  },
  {
    id: '2026-12-07 12:00',
    versao: '0.1.67',
    titulo: 'Contorno em laranja papaya',
    itens: [
      'Em Ajustes › Aparência, o contorno das caixas agora tem 3 opções: Verde e amarelo (como antes), Laranja papaya e Nenhum.',
    ],
  },
  {
    id: '2026-12-07 00:40',
    versao: '0.1.66',
    titulo: 'Novo layout: barra com 5 abas e fichas no topo',
    itens: [
      'A barra de baixo agora tem 5 abas fixas: Diagnóstico, Consulta, Aparelhos, Serviço e Ajustes. O "Mais" virou "Ajustes".',
      'Estática ficou dentro do Diagnóstico (fichas Leituras e Estática). Em Consulta: P×T, Linha, VET, Faixas, Vinhos e Simulador. Em Aparelhos: Ao vivo, Vacuômetro, Foto (IA) e Captura Bluetooth. Em Serviço: Agenda e Atendimentos.',
      'O topo mostra o contexto em uma linha (fluido, sistema, unidade e altitude). Toque nela para trocar em "Equipamento e local".',
      'O "Relato do cliente" virou uma linha (opcional), logo abaixo de Alta pressão. Toque para escolher o relato.',
      'Ajustes é uma lista só, sem grupos que abrem e fecham. A tela Medição saiu: use "Equipamento e local" e "Unidade do manômetro".',
      'A versão do app aparece só em "Atualizações e versões". A aba Ajustes também mostra o ponto vermelho quando há atualização esperando.',
      'Em Aparência, tema e cabeçalho vêm primeiro; contorno e taxa da tela ficam no fim. A barra de baixo não é mais personalizável: só o estilo da animação.',
    ],
  },
  {
    id: '2026-12-07 00:10',
    versao: '0.1.65',
    titulo: 'Baixa e Alta pressão, Aparelhos e Atualizações e versões',
    itens: [
      'No Diagnóstico, os cartões agora se chamam "Baixa pressão" e "Alta pressão". O "?" de cada um explica a linha de sucção e a linha de líquido.',
      '"Ler do manifold digital" vem fechado. Toque nele para abrir Tirar foto, Galeria e Bluetooth.',
      'A aba "Manifold" passou a se chamar "Aparelhos".',
      'Em Mais › App, "Atualizações" e "Histórico de versões" viraram um item só: "Atualizações e versões".',
    ],
  },
  {
    id: '2026-12-06 22:35',
    versao: '0.1.63',
    titulo: 'Voltar em Atendimentos salvos leva ao Diagnóstico',
    itens: [
      'Em Atendimentos salvos, o 1º Voltar leva ao menu Mais. Voltando mais uma vez, o app abre o Diagnóstico.',
      'Depois de "Atualizar agora", o Voltar não cai mais em Atualizações nem prende você na tela.',
    ],
  },
  {
    id: '2026-12-06 22:20',
    versao: '0.1.60',
    titulo: 'Conexão mais firme com o manifold e o vacuômetro',
    itens: [
      'Se a conexão cair no meio do serviço, o app tenta voltar sozinho por até 1 minuto, sem perder o mínimo e o máximo. Só para se você tocar em Desconectar.',
      'Ao abrir o app, ele já conecta sozinho no manifold e no vacuômetro que funcionaram antes neste celular. Se estiverem desligados, fica quieto, sem mensagem de erro.',
      'Enquanto um instrumento estiver lendo ao vivo, a tela não apaga (com a tela apagada o Android pode derrubar o Bluetooth).',
      'No Diagnóstico, no painel do manifold e no vacuômetro: uma luz para cada instrumento (verde ao vivo, amarela conectando, vermelha sem conexão) e o botão "Conectar instrumentos", que liga os dois.',
    ],
  },
  {
    id: '2026-12-06 19:10',
    versao: '0.1.59',
    titulo: 'Vacuômetro testo 552 ao vivo pelo Bluetooth',
    itens: [
      'Nova tela em Mais › Manifold › Vacuômetro ao vivo (testo 552): toque em Conectar e o app mostra as mesmas 4 leituras do testo Smart, a cada meio segundo.',
      'Pressão de vácuo em mícrons num mostrador, com a menor pressão desde que conectou e a meta de 500 mícrons marcada.',
      'Temperatura do ar, temperatura de evaporação da água nessa pressão e o ΔT (água − ar): quando o ΔT fica negativo, a umidade do sistema ferve e sai.',
      'Mostra também a bateria do vacuômetro. Feche o app testo Smart antes de conectar.',
    ],
  },
  {
    id: '2026-12-06 18:10',
    versao: '0.1.58',
    titulo: 'Mais fluido em tela de 120 Hz e escolha 60, 90 ou 120 Hz',
    itens: [
      'Nova escolha em Mais › Configurações › Aparência › Taxa da tela: 60, 90 ou 120 Hz, para o app todo. 120 é o mais fluido; 60 gasta menos bateria. Se o celular não tiver a taxa escolhida, o app mostra qual ficou valendo. Precisa do APK novo.',
      'No tema Futuro Neon a rolagem ficou bem mais leve: o vidro fosco agora fica só nas barras de cima e de baixo, onde aparece. Em telas grandes, como 3120 × 1440, o celular consegue manter os 120 Hz.',
      'Mais › Sobre mostra a resolução da tela e quantos quadros por segundo o app está recebendo, para conferir se está em 120.',
    ],
  },
  {
    id: '2026-12-06 17:40',
    versao: '0.1.55',
    titulo: 'Menu Mais maior e mais arredondado',
    itens: [
      'Os cartões Manifold, Consulta técnica, Configurações e App ficaram maiores, com cantos mais redondos, e mais perto um do outro.',
      'Os quatro atalhos do topo (Agenda, Atendimentos, Painel ao vivo e Simulador) ganharam destaque: maiores, ícone grande e cada um com sua cor.',
      'Cada cartão tem um degradê leve da sua cor: Manifold azul, Consulta técnica verde, Configurações laranja e App ciano.',
    ],
  },
  {
    id: '2026-12-06 17:30',
    versao: '0.1.54',
    titulo: 'Tema Futuro Neon e menu Mais em cartões',
    itens: [
      'Tema novo em Mais › Configurações › Aparência: Futuro Neon, fundo azul-noite, caixas de vidro e brilho ciano e verde-água. Os outros cinco temas continuam iguais.',
      'O menu Mais ficou mais curto: no topo, quatro atalhos (Agenda, Atendimentos, Painel ao vivo e Simulador).',
      'Manifold, Consulta técnica, Configurações e App viraram cartões fechados. Toque no cartão para abrir; toque de novo para fechar. Só um fica aberto por vez.',
      'Medição (unidade, altitude, automações, equipamento padrão) e Aparência (tema, contorno, barra de atalhos, cabeçalho) agora têm tela própria dentro de Configurações.',
    ],
  },
  {
    id: '2026-12-06 14:40',
    versao: '0.1.52',
    titulo: 'Temperatura dos vinhos e da adega',
    itens: [
      'Em Mais › Temperatura dos vinhos, a tabela com a temperatura ideal de cada tipo: champanhe a 6 °C, branco leve a 8 °C, rosé a 9 °C, tinto leve a 13 °C, tinto encorpado a 17 °C e outros.',
      'Toque nos vinhos que o cliente quer servir e o app diz a temperatura da adega. Se não cabem numa temperatura só (champanhe e tinto encorpado, por exemplo), mostra cada zona e o que fazer numa adega de zona única.',
      'O botão "Usar na adega" grava a faixa no tipo de sistema Adega climatizada. A mesma escolha aparece ao escolher Adega no tipo de sistema.',
      'Para guardar (envelhecer), qualquer vinho fica a 12 a 14 °C, com 60 a 65% de umidade.',
    ],
  },
  {
    id: '2026-12-06 13:55',
    versao: '0.1.51',
    titulo: 'Nome da leitura numa linha só',
    itens: [
      'Nos lados de baixa e de alta, "Temp. sucção" e "Temp. líquido" não quebram mais de linha por causa da bolinha "?". Em tela estreita ou fonte grande, quem desce é a unidade (°C, psig).',
    ],
  },
  {
    id: '2026-12-06 13:45',
    versao: '0.1.50',
    titulo: 'Buscar o fluido e trocar pelo cabeçalho',
    itens: [
      'No topo do Diagnóstico, P×T e Estática, tocar numa caixa abre só a escolha dela: Fluido, Sistema, Unidade ou Altitude. Fluido e unidade fecham sozinhos assim que você escolhe.',
      'O fluido agora tem um campo de busca: digite 404, R410, 290 ou até propano e toque no resultado, sem rolar a lista.',
      'Vale com ou sem o R, com ou sem traço, maiúscula ou minúscula. O Enter escolhe o primeiro da lista.',
      'Os quatro fluidos mais usados continuam como botões no alto, e "Ver todos os fluidos" abre a lista inteira. O simulador do ciclo ganhou a mesma busca.',
    ],
  },
  {
    id: '2026-12-06 13:30',
    versao: '0.1.49',
    titulo: 'Como tirar cada leitura',
    itens: [
      'Cada leitura do Diagnóstico tem uma bolinha "?" ao lado do nome: as quatro do manifold (lados de baixa e de alta) e as de "Leituras que ajudam" e Outras leituras.',
      'Toque nela para ver o que é a leitura, onde medir no sistema, com que instrumento e o passo a passo, com os cuidados para não errar.',
    ],
  },
  {
    id: '2026-12-06 03:45',
    versao: '0.1.48',
    titulo: 'Painel ao vivo do manifold',
    itens: [
      'Conectado ao manifold pelo Bluetooth, o Diagnóstico mostra um painel com as duas pressões em mostradores, com o mínimo e o máximo desde que conectou.',
      'Também mostra a saturação de evaporação e de condensação, as temperaturas das pinças, o superaquecimento e o sub-resfriamento, com a faixa do tipo de sistema.',
      'O mesmo painel fica em tela cheia em Mais › Manifold › Painel ao vivo do manifold. O botão Zerar recomeça o mínimo e o máximo.',
    ],
  },
  {
    id: '2026-12-06 03:40',
    versao: '0.1.47',
    titulo: 'Simulador frigorífico ao vivo com o manifold',
    itens: [
      'Em Mais › Simulador frigorífico, escolha "Ao vivo (manifold)" e toque em Conectar: o circuito acompanha as pressões e temperaturas do manifold Elitech a cada segundo.',
      'O cenário (normal, falta de gás, filtro obstruído…) muda sozinho conforme as leituras, com o equipamento do tipo de sistema escolhido.',
      'O que o manifold não mede (pinça desligada, leituras extras) vem do que você digitou no Diagnóstico.',
      'O modo Laboratório continua igual, para montar e explicar à vontade.',
    ],
  },
  {
    id: '2026-12-06 03:10',
    versao: '0.1.46',
    titulo: 'Bluetooth: preenche sozinho e atualiza ao vivo',
    itens: [
      'Conectou no manifold Elitech, as pressões e temperaturas já entram no Diagnóstico, sem tocar em Preencher.',
      'Enquanto estiver conectado, os números se atualizam a cada segundo, e o Resultado acompanha.',
      'A janela do Bluetooth fecha sozinha quando as leituras começam (só fica aberta se o gás do manifold for outro, para você escolher).',
      'Corrigido "Manifold não encontrado": o app agora conecta direto no seu manifold pelo endereço, mesmo quando ele não aparece na procura (por exemplo, com o AI Tools aberto em segundo plano).',
      'Se conectar e as leituras não vierem, o app pede de novo sozinho antes de avisar.',
    ],
  },
  {
    id: '2026-12-06 03:00',
    versao: '0.1.45',
    titulo: 'Leitura ao vivo do manifold Elitech pelo Bluetooth',
    itens: [
      'No Diagnóstico, em "Ler do manifold digital", toque em "Ler pelo Bluetooth (Elitech)": o app conecta no LMG-10W e mostra pressão e temperatura da baixa e da alta, atualizando a cada segundo.',
      'Toque em Preencher e as quatro leituras entram no Diagnóstico, já na unidade do app. Se o gás do manifold for outro, o app oferece trocar.',
      'A conexão continua com a janela fechada: abra de novo para preencher com a leitura do momento.',
      'Feche o app AI Tools antes, porque o manifold só conversa com um aplicativo por vez.',
    ],
  },
  {
    id: '2026-12-06 01:40',
    versao: '0.1.44',
    titulo: 'Começar pelo que o cliente relata',
    itens: [
      'No topo do Diagnóstico, toque no que o cliente contou: não gela, congela o evaporador, pinga água, desarma o disjuntor ou barulho.',
      'Abre a lista das causas mais comuns, em ordem, para o tipo de sistema escolhido (ar-condicionado ou câmara e adega), com o que medir primeiro e como confirmar cada uma.',
      'As leituras que ajudam naquele relato sobem para o topo, e no Resultado as hipóteses que combinam com o relato ficam marcadas.',
      'O relato vai junto quando você salva o atendimento e aparece no texto do WhatsApp.',
    ],
  },
  {
    id: '2026-12-05 21:35',
    versao: '0.1.43',
    titulo: 'Simulador: ajustes conforme a especificação',
    itens: [
      'No retorno de líquido, a válvula de expansão também fica marcada como crítica, junto com o compressor.',
      'Na falta de gás, a linha de líquido fica destacada junto com o tanque e o visor, e a entrada do evaporador aparece com geada (também no filtro obstruído).',
      'Com orifício fixo, o acumulador de sucção entra sozinho no desenho.',
      'Novo aviso de combinação rara entre compressor e expansão, como centrífugo ou parafuso com capilar.',
    ],
  },
  {
    id: '2026-12-05 21:30',
    versao: '0.1.42',
    titulo: 'Simulador frigorífico: compressores em corte e zoom',
    itens: [
      'No Resultado do Diagnóstico entrou o cartão Simulador do circuito: o app escolhe sozinho o cenário pelas leituras e mostra o gás circulando, com as pressões na sua unidade, o lado orvalho (Dew) e bolha (Bubble) nos fluidos com glide e o selo A2L ou A3 nos inflamáveis.',
      'O compressor aparece em corte transparente e se mexe: pistão, rotativo, palhetas, scroll, parafuso, centrífugo ou linear, em carcaça hermética soldada, semi-hermética parafusada ou aberta com polias, correia e motor de fora. No retorno de líquido o óleo espuma e pisca LÍQUIDO!; com o condensador sujo a descarga pisca QUENTE.',
      'Toque numa peça para aproximar com zoom suave: aparece um cartão embaixo com o resumo, e Ver tudo abre onde medir, faixas e sintomas de falha. Com zoom, arraste com um dedo ou use dois dedos; o botão 100% volta ao circuito inteiro. Sem zoom, o dedo rola a tela normalmente.',
      'Em Estados do fluido, toque num estado (líquido sub-resfriado, flash gas...) para destacar o trecho no desenho. Explicar ao cliente troca tudo por palavras simples, sem siglas.',
      'Nova tela Mais › Simulador frigorífico (laboratório): escolha o equipamento pronto, o cenário e monte à vontade (compressor, expansão, orifício e equalização interna ou externa da VET, fluido). Combinações raras de compressor ganham um aviso discreto.',
    ],
  },
  {
    id: '2026-12-05 20:20',
    versao: '0.1.40',
    titulo: 'Captura Bluetooth do manifold',
    itens: [
      'Nova tela Mais › Captura Bluetooth do manifold: procura o manifold, conecta e grava tudo o que ele manda pelo Bluetooth. É o primeiro passo para o app ler o Elitech LMG-10W direto, sem foto nem print.',
      'Durante a gravação, anote o que o visor mostra (ex. "LP 36.5 HP 198.5") e toque em Marcar. No fim, Compartilhar ou Copiar manda a captura para o Claude descobrir o formato.',
      'Precisa deste APK novo: o Bluetooth não chega pela atualização automática.',
    ],
  },
  {
    id: '2026-12-05 20:10',
    versao: '0.1.39',
    titulo: 'Agenda do dia com rota e tempo de serviço',
    itens: [
      'Nova tela Mais › Agenda do dia: ponha os clientes do dia na ordem da rota, com endereço, serviço e hora combinada. Dá para planejar amanhã ou ver um dia que passou com as setas.',
      'Cada visita tem os botões Maps e Waze, que abrem a rota até o endereço. A próxima da rota fica destacada.',
      'Ao chegar, toque em Cheguei; ao ir embora, em Saí. O tempo no local conta sozinho, mesmo com a tela apagada. Esqueceu de marcar? Corrija a hora em Editar.',
      'No topo, o resumo do dia: visitas feitas, tempo em serviço e tempo entre uma visita e outra. Em Enviar o dia sai a lista com chegada, saída e tempo de cada cliente, para cobrar pelo WhatsApp ou guardar.',
      'Também pode virar atalho na barra (Mais › Barra de atalhos), e a cópia de dados leva a agenda junto.',
    ],
  },
  {
    id: '2026-12-05 19:30',
    versao: '0.1.37',
    titulo: 'Atualizações pelo GitHub',
    itens: [
      'O app agora também baixa as versões novas direto do GitHub, que não tem limite de publicações. Os outros endereços continuam como reserva.',
    ],
  },
  {
    id: '2026-12-05 17:50',
    versao: '0.1.36',
    titulo: 'Foto do manifold não sai mais cortada',
    itens: [
      'Depois de preencher uma vez, a segunda foto ou print abria a folha mais larga que a tela: o botão Fechar, a coluna da Alta e o Preencher ficavam cortados à direita. Agora a folha cabe inteira.',
      'No topo do Diagnóstico, quando aparece o botão Limpar (ou com a fonte do celular grande), os botões descem para a linha de baixo em vez de empurrar a tela para o lado.',
    ],
  },
  {
    id: '2026-12-05 15:20',
    versao: '0.1.35',
    titulo: 'Temperatura da câmara ajustável',
    itens: [
      'Cada tipo de sistema agora tem a sua temperatura de câmara, e você pode mudar. Congelados já vem de −40 a −18 °C, então câmara a −30 °C entra sem problema.',
      'Mude em Equipamento e local, logo abaixo do tipo de sistema, ou em Mais › Faixas de referência. A tecla ± troca o sinal quando o teclado não tem o menos.',
      'Se o ar da câmara medido sair dessa faixa, o diagnóstico avisa para conferir o tipo escolhido.',
    ],
  },
  {
    id: '2026-12-05 12:50',
    versao: '0.1.34',
    titulo: 'Atualização automática de volta',
    itens: [
      'O app voltou a receber as versões novas sozinho. O site de onde ele baixava tinha parado de publicar porque o plano grátis da Netlify tem limite de publicações por mês.',
      'Agora as atualizações vêm de um endereço que não gasta esse limite. Instale este APK uma vez; as próximas chegam sozinhas.',
    ],
  },
  {
    id: '2026-12-05 12:45',
    versao: '0.1.33',
    titulo: 'Salvar atendimentos e continuar depois',
    itens: [
      'As leituras do Diagnóstico e da Estática ficam guardadas mesmo se o app fechar. O botão Limpar apaga quando você quiser começar outro.',
      'No fim do Resultado e na Estática há o botão Salvar atendimento: põe o local ou cliente e uma observação, e o app guarda data, fluido, sistema, altitude, todas as leituras e o resultado daquela hora.',
      'Em Mais › Atendimentos salvos fica a lista, do mais novo para o mais antigo. Tocando num deles você pode continuar o atendimento (as leituras voltam e o equipamento também), enviar pelo WhatsApp, copiar o texto ou apagar.',
      'A cópia de dados (Mais › Dados e exportação) leva os atendimentos. Restaurar no outro celular junta com os que já estão lá, sem apagar nenhum.',
    ],
  },
  {
    id: '2026-12-05 12:15',
    versao: '0.1.32',
    titulo: 'Contorno verde e amarelo nas caixas',
    itens: [
      'As caixas do app ganharam uma linha em volta nas cores da bandeira do Brasil: verde, amarelo, azul e branco (no tema claro termina no azul).',
      'Vale em todos os temas. Para tirar, use Mais › Tema › Contorno verde e amarelo.',
    ],
  },
  {
    id: '2026-12-05 12:10',
    versao: '0.1.31',
    titulo: 'Campos lado a lado sempre alinhados',
    itens: [
      'Na Pressão estática, no Diagnóstico e na Linha de líquido, quando um rótulo quebra em duas linhas (fonte grande no celular), as caixas vizinhas ficam na mesma altura.',
      'Nas leituras em linha (Leituras que ajudam), a caixa encolhe um pouco em tela estreita para o nome da leitura não ficar cortado.',
    ],
  },
  {
    id: '2026-12-05 03:30',
    versao: '0.1.30',
    titulo: 'Simulador: modelos de equipamento, textos e desenho animado do circuito (ainda sem tela)',
    itens: [
      'Seis equipamentos prontos para o simulador: split inverter, câmara fria de resfriados, túnel de congelamento, chiller de grande porte, transporte/industrial e geladeira doméstica, cada um com compressor, expansão, fluido e acessórios coerentes.',
      'Explicação de cada peça do circuito, em linguagem de campo (função, onde medir, faixas, sintomas de falha) e em linguagem simples para mostrar ao cliente. Lembra de medir o SC antes do tanque de líquido.',
      'Textos prontos para os 7 casos de diagnóstico e para o resumo dos estados físicos do gás.',
      'Desenho animado do circuito pronto: condensador e evaporador em corte com os 3 passes e o ventilador girando, gás mudando de cor de vapor para líquido ao longo das serpentinas, geada onde a falha gela o tubo, visor com bolhas, VET com orifício, bulbo e equalizador, e os pontos de medição (o SC antes do tanque de líquido). Nada muda nas telas por enquanto.',
    ],
  },
  {
    id: '2026-12-05 02:55',
    versao: '0.1.29',
    titulo: 'Base do simulador do ciclo frigorífico (ainda sem tela)',
    itens: [
      'Primeira parte do simulador: o app já sabe, a partir das leituras do Diagnóstico, qual destes casos mostrar no desenho do ciclo: normal, falta de gás, filtro secador obstruído, orifício restrito, retorno de líquido, efeito hunting ou condensador sujo.',
      'Já conhece os 7 tipos de compressor (alternativo, scroll, parafuso, centrífugo, rotativo, linear e palhetas) e a expansão por capilar, orifício fixo, VET com orifício 0X a 06 (equalização interna ou externa) e VEE.',
      'Nada muda nas telas por enquanto. O desenho animado vem na próxima etapa.',
    ],
  },
  {
    id: '2026-12-05 02:50',
    versao: '0.1.28',
    titulo: 'Duplo Voltar exige o APK novo',
    itens: [
      'O aviso "Pressione voltar novamente para sair" e a janela "Sair do aplicativo?" dependem de uma peça nativa que só vem dentro do APK (0.1.25 ou mais novo). Quem só recebeu a atualização automática por cima de um APK mais antigo continua saindo com um toque.',
      'Agora, quem está num APK antigo vê em Mais > Atualizações o aviso para instalar o APK novo, em vez de receber pacotes que não funcionam direito.',
    ],
  },
  {
    id: '2026-12-05 02:20',
    versao: '0.1.27',
    titulo: 'Câmara fria de resfriados e de congelados',
    itens: [
      'Dois tipos novos de equipamento: "Câmara fria de resfriados (0 a +10 °C)" e "Câmara fria de congelados (−18 a −25 °C)", ambos com VET e tanque de líquido.',
      'Resfriados usa as mesmas faixas da refrigeração média temperatura e congelados as da baixa temperatura. Os dois avisam para não carregar pelo SR.',
      'As faixas dos dois podem ser ajustadas em Mais > Faixas, como as dos outros tipos. Os tipos antigos continuam iguais.',
    ],
  },
  {
    id: '2026-12-05 02:10',
    versao: '0.1.26',
    titulo: 'Ler o print do app do manifold e número da versão',
    itens: [
      'Além da foto do visor, agora dá para escolher na galeria o print da tela do app do manifold (tela Dashboard). O app lê baixa, alta, TLOW e THIGH e preenche o diagnóstico.',
      'A leitura é feita no próprio celular, sem internet, e é conferida pelas linhas EV/CO e SH/SC do print usando a tabela P×T.',
      'O fluido escrito no topo do print (ex. R22) também é lido: se for diferente do escolhido no app, aparece o botão para trocar.',
      'Em Mais > Atualizações, a versão aparece pelo número (0.1.N), igual ao do arquivo do app.',
    ],
  },
  {
    id: '2026-12-05 02:00',
    versao: '0.1.25',
    titulo: 'Saída segura e cabeçalho ajustável',
    itens: [
      'O botão Voltar do celular fecha primeiro a janela aberta, depois o resultado ou a tela do Mais. Na tela principal, o primeiro toque só avisa "Pressione voltar novamente para sair"; o segundo, em até 2 segundos, pergunta "Sair do aplicativo?" com Cancelar e Sair.',
      'Novo alfinete no topo do Diagnóstico, P×T e Estática: fixo, o cabeçalho fica travado em cima; solto, ele rola junto com a tela e sobra mais espaço.',
      'Novo botão de ajuste no topo: escolha quais informações aparecem (fluido, sistema, unidade e altitude). O título da tela sempre fica.',
      'As duas opções também estão em Mais > Cabeçalho e ficam guardadas no celular.',
    ],
  },
  {
    id: '2026-12-05 01:40',
    versao: '0.1.24',
    titulo: 'Barra de atalhos animada',
    itens: [
      'A barra de baixo agora é flutuante: fica solta da borda, cada atalho tem a sua cor e o escolhido acende com um brilho da mesma cor.',
      'Em Mais > Barra de atalhos dá para trocar o estilo: Flutuante, Lâmpada (uma luz desliza até o atalho), Bolha (o atalho sobe numa bolinha), Preencher (o ícone se enche de cor) ou Simples, sem animação.',
      'Na mesma tela você escolhe quais atalhos ficam na barra (até 4) e a ordem deles: Diagnóstico, P×T, Estática, SR na linha, VET e Faixas.',
      'O Mais fica sempre no fim da barra.',
    ],
  },
  {
    id: '2026-12-05 01:30',
    versao: '0.1.23',
    titulo: 'Atualização automática voltou a funcionar',
    itens: [
      'O app agora baixa e instala a versão nova sozinho. Antes ele achava a versão nova, mas o download era recusado.',
      'A chave passou a se chamar "Ativar atualizações automáticas".',
      'Se o download falhar, o app avisa isso, em vez de dizer que está sem internet.',
    ],
  },
  {
    id: '2026-12-05 00:28',
    versao: '0.1.22',
    titulo: 'Escolher a IA que lê a foto',
    itens: [
      'Em Mais > Configurações dá para escolher qual IA lê a foto do manifold: Claude, ChatGPT ou Gemini.',
      'Só aparecem as IAs que já estão ligadas no site do app.',
      'O botão da foto mostra o nome da IA escolhida, como "Ler com Gemini".',
    ],
  },
  {
    id: '2026-12-04 23:58',
    versao: '0.1.21',
    titulo: 'Válvula de expansão: alertas, testes e consulta',
    itens: [
      'Capilar: se o SA alvo der abaixo de 2,8 K, o app avisa que o sistema está fora da janela de carga e que não é para adicionar fluido.',
      'Válvula travada fechada agora combina com pressão de alta normal ou baixa, como na prática.',
      '"Como confirmar" de cada falha ganhou os testes de campo: teste do bulbo no gelo e na água morna, carcaça suando, gelo depois do filtro e o SR que separa falta de fluido de válvula fechada.',
      'Nova consulta em Mais: SR na entrada da válvula, que calcula quanto SR a subida da linha de líquido e o filtro consomem e avisa se forma flash gas antes da válvula.',
      'Nova consulta em Mais: Válvula de expansão, com teste do bulbo, sentido do ajuste, posição do bulbo e equalização externa.',
    ],
  },
  {
    id: '2026-12-04 22:00',
    versao: '0.1.18',
    titulo: 'Mesmo número no app e no arquivo',
    itens: [
      'O número da versão mostrado no app (Mais e Histórico de versões) agora é o mesmo do nome do arquivo do APK, como 0.1.18.',
      'Cada versão do histórico leva o número do APK em que chegou.',
    ],
  },
  {
    id: '2026-12-04 20:40',
    versao: '0.1.17',
    titulo: 'Menu Mais, temas e histórico de versões',
    itens: [
      'A barra de baixo ficou com 4 abas: Diagnóstico, P×T, Estática e Mais.',
      'Em Mais: tema (automático, claro, escuro AMOLED, clean e clean escuro), unidade do manômetro, altitude e preferências.',
      'O tema clean esconde textos de ajuda e sombras e deixa só o essencial na tela.',
      'Histórico de versões com o número de cada versão e o que mudou nela.',
      'Cópia dos dados do app (configuração e faixas) para guardar ou passar para outro celular.',
    ],
  },
  {
    id: '2026-12-04 19:50',
    versao: '0.1.16',
    titulo: 'Aba Novidades',
    itens: [
      'Nova aba com o histórico de versões e o que entrou em cada uma.',
      'Um ponto na aba avisa quando chegou novidade que você ainda não viu.',
    ],
  },
  {
    id: '2026-12-04 19:32',
    versao: '0.1.14',
    titulo: 'Site do app protegido',
    itens: [
      'O endereço de onde o app baixa as atualizações só responde ao próprio app: aberto no navegador, não mostra nada.',
      'A leitura do visor com IA também só atende o app.',
    ],
  },
  {
    id: '2026-12-04 19:23',
    versao: '0.1.13',
    titulo: 'Teclado sem atrapalhar',
    itens: [
      'Com o teclado aberto, o topo encolhe e o campo que você está preenchendo vai para o meio da tela.',
    ],
  },
  {
    id: '2026-12-04 18:42',
    versao: '0.1.11',
    titulo: 'Topo em grade e tela de Resultado',
    itens: [
      'Fluido, sistema, unidade e altitude aparecem em grade no topo; toque em qualquer um para trocar.',
      'O resultado do diagnóstico abre numa tela própria, e o botão Voltar do celular volta às leituras.',
      'Modo escuro em preto puro, que gasta menos bateria em tela AMOLED.',
      'No APK, a tela usa a maior taxa de atualização do celular (até 120 Hz).',
    ],
  },
  {
    id: '2026-12-04 15:35',
    versao: '0.1.7',
    titulo: 'Ficha do gás e ciclo frigorífico',
    itens: [
      'Botão "i" com a ficha do fluido: composição, propriedades, glide, classe de segurança, óleo e aplicação.',
      'No resultado, desenho do ciclo frigorífico com a peça suspeita marcada em vermelho.',
    ],
  },
  {
    id: '2026-12-04 14:42',
    versao: '0.1.5',
    titulo: 'Foto do manifold',
    itens: [
      'Tire foto do visor do manifold digital e o app preenche baixa, alta e temperaturas.',
      'A leitura é feita no próprio celular, sem internet. Se não der, há a opção "Ler com IA".',
    ],
  },
  {
    id: '2026-12-04 14:04',
    versao: '0.1.4',
    titulo: 'Atualizar sozinho ou na mão',
    itens: [
      'Em Ajustes, chave "Atualizar sozinho" (vem ligada).',
      'Botão "Procurar atualização" para atualizar quando você quiser.',
    ],
  },
  {
    id: '2026-12-04 12:35',
    versao: '0.1.3',
    titulo: 'Visual novo e preenchimento automático',
    itens: [
      'Visual novo, com letra fácil de ler no sol e botões ao alcance do polegar.',
      'Leituras separadas por lado do manifold e mostradores de ponteiro para SA e SR.',
      'Altitude pelo GPS ao abrir o app e temperatura do ar externo pela previsão do tempo (marcada como estimada).',
      'Só aparecem os campos que fazem sentido para o tipo de sistema escolhido.',
      'O app se atualiza sozinho quando sai versão nova.',
    ],
  },
  {
    id: '2026-12-04 10:51',
    versao: '0.1.2',
    titulo: 'App Android (APK)',
    itens: [
      'O app pode ser instalado como APK e funciona sem internet.',
      'Ícone e tela de abertura próprios.',
    ],
  },
  {
    id: '2026-12-04 09:58',
    versao: '0.1.1',
    titulo: 'Primeira versão: diagnóstico',
    itens: [
      'Superaquecimento, sub-resfriamento, CTOA, DTD e ΔT do ar, com pontos de orvalho e de bolha para gases com glide.',
      'Tabela P×T com 26 fluidos, de R-22 e R-410A a R-290, R-717 e R-744.',
      'Correção da pressão pela altitude do local (GPS ou cidade).',
      'Hipóteses de falha (falta ou excesso de gás, restrição, ar no evaporador ou no condensador, incondensáveis e outras) com alertas de segurança.',
      'Teste de pressão estática para achar incondensáveis.',
      'Faixas de SA, SR e demais valores editáveis para cada tipo de sistema.',
    ],
  },
];

const CHAVE = 'refrigeracao.novidades.v1';

/** Id da novidade mais nova que a pessoa já viu (null se nunca abriu o histórico). */
export function ultimaVista(): string | null {
  try { return localStorage.getItem(CHAVE); } catch { return null; }
}

export function marcarVistas(): void {
  try { localStorage.setItem(CHAVE, NOVIDADES[0].id); } catch { /* sem armazenamento: o ponto volta a aparecer */ }
}

/** Há novidade que a pessoa ainda não viu? */
export function temNaoVista(vista: string | null = ultimaVista()): boolean {
  return vista === null || vista < NOVIDADES[0].id;
}

/** "4 de dezembro de 2026, 19:30" a partir do id. */
export function dataDaNovidade(id: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})$/.exec(id);
  if (!m) return id;
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return `${Number(m[3])} de ${meses[Number(m[2]) - 1]} de ${m[1]}, ${m[4]}`;
}

/** Versão mais nova do histórico (a que está no app). */
export const VERSAO_ATUAL = NOVIDADES[0].versao;

/** Compara "0.1.17" com "0.1.9" pelos números: positivo se a for mais nova. */
export function compararVersoes(a: string, b: string): number {
  const na = a.replace(/^v/, '').split('.').map(Number);
  const nb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((na[i] ?? 0) !== (nb[i] ?? 0)) return (na[i] ?? 0) - (nb[i] ?? 0);
  return 0;
}
