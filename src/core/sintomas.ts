/**
 * Diagnóstico por sintoma: o técnico começa pelo que o cliente relata e o app mostra as causas mais comuns,
 * em ordem, com o que olhar e o que medir primeiro. Cada causa pode apontar uma falha da matriz
 * (para o Resultado marcar a hipótese que combina com o relato) e as leituras que ajudam a confirmá-la.
 * A ordem é a de campo: do mais comum e mais barato de conferir para o menos comum.
 */
import type { Perfil } from './perfis';

export type IdSintoma = 'nao_gela' | 'congela' | 'pinga' | 'disjuntor' | 'barulho';

/** Família do equipamento: ar-condicionado ou refrigeração (câmara, balcão, adega). */
export type Familia = 'ac' | 'frio';

export interface Causa {
  id: string;
  nome: string;
  /** O que olhar ou medir para confirmar ou descartar, em linguagem de campo. */
  verificar: string;
  /** Falha da matriz de falhas (core/diagnostico.ts) que esta causa representa. */
  falha?: string;
  /** Leituras do Diagnóstico que ajudam a confirmar (chaves de OBRIGATORIOS ou EXTRAS). */
  campos?: string[];
  /** Só vale para uma família. */
  familia?: Familia;
  /** Só vale com válvula de expansão (VET ou eletrônica). */
  valvula?: boolean;
  /** Mexe em parte elétrica energizada ou em risco ao equipamento. */
  cuidado?: boolean;
}

export interface Sintoma {
  id: IdSintoma;
  /** Como o cliente fala. */
  rotulo: string;
  /** Rótulo curto para o botão. */
  curto: string;
  /** O que medir antes de tudo, em ordem (uma frase cada). */
  medirPrimeiro: { ac: string[]; frio: string[] };
  /** Aviso de segurança mostrado no topo das causas. */
  seguranca?: string;
  causas: Causa[];
}

const MANIFOLD = ['pBaixa', 'tSuccao', 'pAlta', 'tLiquido'];

export const SINTOMAS: readonly Sintoma[] = [
  {
    id: 'nao_gela', rotulo: 'Não gela ou gela pouco', curto: 'Não gela',
    medirPrimeiro: {
      ac: [
        'Ar de retorno e de insuflamento: a queda de temperatura do ar mostra se o problema é de ar ou de fluido.',
        'Se o ventilador da condensadora gira e se o compressor está ligado (corrente).',
        'Manifold: pressões, sucção e linha de líquido para o SA e o SR.',
      ],
      frio: [
        'Temperatura real da câmara com um termômetro seu, comparada com o que o controlador mostra.',
        'Se o evaporador está limpo ou tomado de gelo e se os ventiladores giram.',
        'Manifold: pressões, sucção e linha de líquido para o SA e o SR.',
      ],
    },
    causas: [
      { id: 'filtro_ar', familia: 'ac', nome: 'Filtro de ar ou serpentina do evaporador sujos', falha: 'ar_evap', campos: ['tArRetorno', 'tArInsuflamento'],
        verificar: 'Abra a evaporadora: filtro, serpentina e turbina. Queda de temperatura do ar acima da faixa com pressão de baixa baixa é falta de ar, não de gás. Limpe antes de mexer na carga.' },
      { id: 'gelo_evap', familia: 'frio', nome: 'Evaporador tomado de gelo (degelo falhando)', falha: 'ar_evap', campos: ['tArRetorno'],
        verificar: 'Gelo fechando as aletas tira o ar do evaporador. Confira a resistência de degelo (ohms), o relógio ou a programação do controlador e o sensor de fim de degelo.' },
      { id: 'porta', familia: 'frio', nome: 'Porta, borracha de vedação ou produto quente', falha: 'carga_termica', campos: ['tArRetorno'],
        verificar: 'Teste da folha de papel na borracha, cortina de PVC, porta fechando sozinha, luz interna desligando. Produto entrando quente e câmara cheia demais atrapalham a circulação.' },
      { id: 'controle', familia: 'frio', nome: 'Controlador com ajuste errado ou sensor fora', campos: ['tArRetorno'],
        verificar: 'Compare o termômetro seu com a leitura do controlador. Confira o setpoint, o diferencial e se o sensor está no lugar certo (não encostado no evaporador nem na porta).' },
      { id: 'condensador', nome: 'Condensador sujo ou ventilador da condensadora parado', falha: 'ar_cond', campos: ['tArCondensador', 'pAlta', 'tLiquido'],
        verificar: 'Ventilador girando, hélice inteira, serpentina limpa e sem recirculação de ar quente. CTOA alto confirma: pressão de alta acima do normal para o ar de entrada.' },
      { id: 'falta', nome: 'Falta de fluido (vazamento)', falha: 'falta', campos: MANIFOLD,
        verificar: 'SA alto com SR baixo. Procure mancha de óleo nas conexões, flanges e na serpentina. Ache e conserte o vazamento antes de completar a carga.' },
      { id: 'partida', nome: 'Compressor desligando no protetor térmico ou capacitor fraco', campos: ['corrente', 'correnteNominal'], cuidado: true,
        verificar: 'Compressor parado com o ventilador ligado, ou ligando e desligando. Meça a corrente e o capacitor (µF contra o valor da etiqueta) com a máquina desenergizada e o capacitor descarregado.' },
      { id: 'restricao', nome: 'Restrição no filtro secador ou no capilar', falha: 'restricao', campos: ['tFiltroEntrada', 'tFiltroSaida'],
        verificar: 'Queda de temperatura entre a entrada e a saída do filtro secador acima de 1 a 2 K, ou suor e gelo logo depois do ponto da restrição.' },
      { id: 'valvula', valvula: true, nome: 'Válvula de expansão fechando demais', falha: 'vet_fechada', campos: ['tSaidaEvap'],
        verificar: 'SA do evaporador alto com SR normal. Confira bulbo, isolamento e equalização; faça o teste do bulbo na mão e em água com gelo.' },
      { id: 'compressor', nome: 'Compressor ineficiente', falha: 'compressor', campos: ['corrente', 'correnteNominal', 'tDescarga'],
        verificar: 'Pressões próximas uma da outra com o compressor ligado e corrente baixa. Ao desligar, as pressões equalizam rápido.' },
      { id: 'carga_ac', familia: 'ac', nome: 'Aparelho pequeno para o ambiente', falha: 'carga_termica', campos: ['tArRetorno'],
        verificar: 'Leituras normais mas o ambiente não chega na temperatura: sol forte, muita gente, porta aberta ou BTU abaixo do necessário.' },
    ],
  },
  {
    id: 'congela', rotulo: 'Congela o evaporador', curto: 'Congela evaporador',
    seguranca: 'Não quebre o gelo com chave de fenda ou faca: fura a serpentina. Degele com o sistema desligado ou com ar quente.',
    medirPrimeiro: {
      ac: [
        'Fluxo de ar: filtro, turbina e velocidade do ventilador da evaporadora.',
        'Depois de degelar, ar de retorno e de insuflamento.',
        'Manifold: evaporação abaixo de 0 °C com SA alto indica falta de fluido ou restrição.',
      ],
      frio: [
        'Se o degelo acontece: resistência de degelo, programação e sensor de fim de degelo.',
        'Se os ventiladores do evaporador giram.',
        'Vedação da porta: umidade entrando vira gelo no evaporador.',
      ],
    },
    causas: [
      { id: 'pouco_ar', nome: 'Pouco ar no evaporador (filtro, turbina, ventilador)', falha: 'ar_evap', campos: ['tArRetorno', 'tArInsuflamento'],
        verificar: 'Filtro sujo, turbina suja, motor do ventilador fraco ou em velocidade baixa. A evaporação cai abaixo de 0 °C e a umidade do ar vira gelo.' },
      { id: 'degelo', familia: 'frio', nome: 'Degelo não funciona', falha: 'ar_evap', campos: ['tArRetorno'],
        verificar: 'Meça a resistência de degelo (ohms), confira o relógio ou a programação do controlador (intervalo e duração) e o termostato ou sensor de fim de degelo.', cuidado: true },
      { id: 'porta', familia: 'frio', nome: 'Porta mal vedada ou aberta demais', falha: 'carga_termica',
        verificar: 'Ar úmido de fora congela no evaporador. Confira borracha, dobradiças, cortina e o tempo de porta aberta no uso do cliente.' },
      { id: 'falta', nome: 'Falta de fluido', falha: 'falta', campos: MANIFOLD,
        verificar: 'Gelo só no começo da serpentina, SA alto e SR baixo. Procure o vazamento.' },
      { id: 'restricao', nome: 'Restrição no filtro secador ou no capilar', falha: 'restricao', campos: ['tFiltroEntrada', 'tFiltroSaida'],
        verificar: 'Queda de temperatura no filtro secador, ou gelo logo depois do ponto restrito.' },
      { id: 'valvula', valvula: true, nome: 'Válvula de expansão desregulada', falha: 'vet_fechada', campos: ['tSaidaEvap'],
        verificar: 'Confira o SA do evaporador e o bulbo. Com bulbo solto ou mal isolado a válvula erra a abertura.' },
      { id: 'dreno_frio', familia: 'frio', nome: 'Dreno congelado',
        verificar: 'Em câmara de congelados, a resistência do dreno queimada deixa a água congelar na bandeja e o gelo cresce para o evaporador.' },
      { id: 'uso_ac', familia: 'ac', nome: 'Uso com temperatura muito baixa ou ambiente frio',
        verificar: 'Controle no mínimo por horas, ou ar-condicionado ligado com ar de fora frio, faz a evaporação cair demais.' },
    ],
  },
  {
    id: 'pinga', rotulo: 'Pinga água', curto: 'Pinga água',
    medirPrimeiro: {
      ac: [
        'Jogue água na bandeja da evaporadora e veja se ela escoa até o fim da mangueira.',
        'Nível da evaporadora e caimento da mangueira de dreno.',
        'Se a serpentina está gelando (ver "Congela o evaporador").',
      ],
      frio: [
        'Escoamento do dreno e da bandeja do evaporador.',
        'Resistência do dreno, em câmara de congelados.',
        'Gelo acumulado que derrete no degelo e transborda.',
      ],
    },
    causas: [
      { id: 'dreno', nome: 'Dreno entupido ou mangueira dobrada',
        verificar: 'Limo e sujeira na bandeja e na mangueira. Desentupa com nitrogênio ou água e confira a saída.' },
      { id: 'caimento', familia: 'ac', nome: 'Evaporadora fora de nível ou mangueira sem caimento',
        verificar: 'Nível na evaporadora: ela tem que cair para o lado do dreno. Mangueira subindo em algum trecho, ou com a ponta dentro d’água, segura a água.' },
      { id: 'bomba', familia: 'ac', nome: 'Bomba de dreno parada',
        verificar: 'Se o aparelho usa bomba de dreno, confira a alimentação, a boia e o filtro da bomba.' },
      { id: 'gelo', nome: 'Evaporador congelando e derretendo', falha: 'ar_evap', campos: ['tArRetorno', 'tArInsuflamento'],
        verificar: 'O gelo derrete fora da bandeja. Resolva a causa do gelo antes (filtro, ventilador, fluido).' },
      { id: 'isolamento', nome: 'Tubos ou bandeja suando (isolamento)',
        verificar: 'Linha de sucção ou conexões sem isolamento suam e pingam fora da bandeja. Refaça o isolamento.' },
      { id: 'resist_dreno', familia: 'frio', nome: 'Resistência do dreno queimada (congelados)', cuidado: true,
        verificar: 'A água do degelo congela no dreno e transborda na próxima vez. Meça a resistência (ohms) e veja se o dreno está aquecido.' },
      { id: 'bandeja', nome: 'Bandeja trincada ou mal encaixada',
        verificar: 'Seque a bandeja e jogue água: procure o ponto do vazamento.' },
    ],
  },
  {
    id: 'disjuntor', rotulo: 'Desarma o disjuntor', curto: 'Desarma disjuntor',
    seguranca: 'Desligue o disjuntor e confirme a ausência de tensão antes de mexer. Descarregue o capacitor antes de medir.',
    medirPrimeiro: {
      ac: [
        'Tensão da rede na partida do compressor.',
        'Capacitor (µF) e resistência das bobinas do compressor, com a máquina desenergizada.',
        'Isolamento do compressor para a carcaça (megôhmetro ou escala alta do multímetro).',
      ],
      frio: [
        'Tensão da rede na partida do compressor.',
        'Resistência de degelo e das bobinas do compressor, com a máquina desenergizada.',
        'Isolamento do compressor e das resistências para a carcaça.',
      ],
    },
    causas: [
      { id: 'instalacao', nome: 'Disjuntor, cabo ou conexão inadequados', cuidado: true,
        verificar: 'Disjuntor fraco ou abaixo da corrente do aparelho, cabo fino e borne frouxo esquentando. Confira a bitola, o aperto e a curva do disjuntor (motor pede curva C).' },
      { id: 'capacitor', nome: 'Capacitor estufado ou fraco', campos: ['corrente', 'correnteNominal'], cuidado: true,
        verificar: 'Sem o capacitor bom o compressor não parte e puxa corrente de rotor travado até o disjuntor ou o protetor cair. Meça os µF e compare com a etiqueta.' },
      { id: 'curto', nome: 'Compressor em curto para a massa ou bobina aberta', cuidado: true,
        verificar: 'Meça C-R, C-S e S-R (a maior é a soma das outras duas) e o isolamento de cada terminal para a carcaça. Curto para a massa derruba o disjuntor ou o DR na hora.' },
      { id: 'resist_degelo', familia: 'frio', nome: 'Resistência de degelo em curto', cuidado: true,
        verificar: 'Disjuntor cai na entrada do degelo: meça a resistência e o isolamento para a carcaça.' },
      { id: 'equalizar', nome: 'Religando sem dar tempo de equalizar',
        verificar: 'Desligou e religou logo: com as pressões ainda separadas o compressor não parte. Espere 3 minutos; confira o retardo do controlador ou da placa.' },
      { id: 'alta', nome: 'Pressão de alta muito alta', falha: 'ar_cond', campos: ['tArCondensador', 'pAlta', 'tLiquido', 'corrente', 'correnteNominal'],
        verificar: 'Condensador sujo, ventilador parado ou excesso de fluido fazem a corrente subir até desarmar. Meça a corrente e o CTOA.' },
      { id: 'travado', nome: 'Compressor travado mecanicamente', campos: ['corrente', 'correnteNominal'], cuidado: true,
        verificar: 'Corrente de partida alta (perto da LRA da placa) mesmo com capacitor bom e tensão certa. Pode ser travamento por falta de óleo ou fim de vida.' },
    ],
  },
  {
    id: 'barulho', rotulo: 'Barulho', curto: 'Barulho',
    medirPrimeiro: {
      ac: [
        'De onde vem: evaporadora, condensadora, compressor ou tubulação.',
        'Com o compressor ligado: SA na sucção (golpe de líquido faz barulho de batida).',
        'Folga e sujeira nas hélices e na turbina.',
      ],
      frio: [
        'De onde vem: ventiladores, compressor, tubulação ou contator.',
        'Com o compressor ligado: SA na sucção (golpe de líquido faz barulho de batida).',
        'Hélice do evaporador batendo no gelo.',
      ],
    },
    causas: [
      { id: 'helice', nome: 'Hélice ou turbina batendo, solta ou suja',
        verificar: 'Hélice trincada, solta no eixo ou batendo no gelo ou na carenagem. Turbina suja desbalanceia e vibra.' },
      { id: 'rolamento', nome: 'Rolamento ou bucha do motor do ventilador',
        verificar: 'Gire o eixo com a mão desligado: folga, ruído ou eixo pesado indicam rolamento ou bucha gastos.' },
      { id: 'vibracao', nome: 'Tubulação encostando ou coxim gasto',
        verificar: 'Tubo encostando na carenagem ou na parede, parafuso solto, coxim do compressor endurecido ou quebrado.' },
      { id: 'golpe', nome: 'Golpe de líquido no compressor', falha: 'vet_aberta', campos: ['tSuccao', 'pBaixa', 'tSaidaEvap'],
        verificar: 'Batida forte no compressor com carcaça suando ou gelada e SA baixo. Excesso de fluido, válvula de expansão aberta demais ou evaporador sem ar.' },
      { id: 'contator', nome: 'Contator chiando', cuidado: true,
        verificar: 'Tensão baixa na bobina ou contatos gastos. Meça a tensão na bobina e veja se os contatos estão pretos ou picotados.' },
      { id: 'fluido', nome: 'Assobio ou borbulhar no evaporador', falha: 'falta', campos: MANIFOLD,
        verificar: 'Barulho de gás passando na expansão é comum com falta de fluido: confira SA e SR.' },
      { id: 'interno', nome: 'Ruído metálico dentro do compressor', falha: 'compressor', campos: ['corrente', 'correnteNominal', 'tDescarga'],
        verificar: 'Barulho de metal que não some com o sistema estável indica desgaste interno ou peça solta. Compare a corrente com a placa.' },
    ],
  },
];

/** Família do tipo de sistema: os de ar-condicionado têm queda de temperatura do ar no evaporador. */
export function familia(perfil: Pick<Perfil, 'id' | 'dtAr'>): Familia {
  return perfil.id.startsWith('ac_') || perfil.dtAr !== null ? 'ac' : 'frio';
}

export function sintoma(id: string | null | undefined): Sintoma | undefined {
  return SINTOMAS.find((s) => s.id === id);
}

/** Causas do sintoma que valem para o tipo de sistema, na ordem de campo. */
export function causasDoSintoma(s: Sintoma, perfil: Pick<Perfil, 'id' | 'dtAr' | 'expansao'>): Causa[] {
  const f = familia(perfil);
  return s.causas.filter((c) => (!c.familia || c.familia === f) && !(c.valvula && perfil.expansao === 'capilar'));
}

export function medirPrimeiro(s: Sintoma, perfil: Pick<Perfil, 'id' | 'dtAr'>): string[] {
  return s.medirPrimeiro[familia(perfil)];
}

/** Falhas da matriz que combinam com o relato (para marcar no Resultado). */
export function falhasDoSintoma(s: Sintoma, perfil: Pick<Perfil, 'id' | 'dtAr' | 'expansao'>): Set<string> {
  return new Set(causasDoSintoma(s, perfil).map((c) => c.falha).filter((x): x is string => !!x));
}

/** Leituras extras que ajudam neste relato, na ordem em que aparecem nas causas, sem repetir. */
export function camposDoSintoma(s: Sintoma, perfil: Pick<Perfil, 'id' | 'dtAr' | 'expansao'>): string[] {
  const vistos: string[] = [];
  for (const c of causasDoSintoma(s, perfil)) for (const k of c.campos ?? []) if (!vistos.includes(k)) vistos.push(k);
  return vistos;
}
