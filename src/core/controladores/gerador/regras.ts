/**
 * Motor de regras: transforma o pedido do técnico em valores de engenharia (°C, minutos, escolhas),
 * aplicando as regras de segurança da refrigeração comercial. Não sabe nada de códigos de controlador:
 * isso é com mapear.ts.
 */
import type { Aplicacao, Aviso, Origem, Pedido, Receita, TipoDegelo, ModoVentilador, ValorReceita } from './tipos';
import { nomeAplicacao, nomeDegelo } from './tipos';

/** Perfil técnico de cada aplicação: os padrões seguros usados quando o técnico não informa. */
export interface PerfilAplicacao {
  setpoint: number;
  /** Faixa usual do setpoint: vira a trava mínima e máxima para o cliente não desregular. */
  faixa: readonly [number, number];
  diferencial: number;
  degelo: TipoDegelo;
  degelosPorDia: number;
  duracaoMin: number;
  fimDegeloC: number;
  gotejamentoMin: number;
  ventilador: ModoVentilador;
  /** Temperatura do evaporador para o ventilador voltar depois do degelo. */
  retornoVentC: number;
  /** Margem dos alarmes em relação ao setpoint (alta acima de SP + diferencial; baixa abaixo do SP). */
  margemAlta: number;
  margemBaixa: number;
  /** Por que esses padrões, em uma frase. */
  motivo: string;
}

export const PERFIS: Readonly<Record<Aplicacao, PerfilAplicacao>> = {
  congelados: {
    setpoint: -18, faixa: [-25, -12], diferencial: 2, degelo: 'eletrico', degelosPorDia: 4, duracaoMin: 30, fimDegeloC: 12,
    gotejamentoMin: 5, ventilador: 'com_compressor', retornoVentC: -5, margemAlta: 6, margemBaixa: 7,
    motivo: 'Congelados trabalham a −18 °C; o evaporador forma gelo rápido e precisa de degelo por resistência.',
  },
  resfriados: {
    setpoint: 2, faixa: [-2, 10], diferencial: 2, degelo: 'natural', degelosPorDia: 4, duracaoMin: 20, fimDegeloC: 8,
    gotejamentoMin: 2, ventilador: 'continuo', retornoVentC: 3, margemAlta: 4, margemBaixa: 3,
    motivo: 'Resfriados (carnes, laticínios, hortifruti) ficam entre 0 e 8 °C; o ar da câmara já derrete o gelo com o compressor parado.',
  },
  cervejeira: {
    setpoint: -4, faixa: [-8, 2], diferencial: 2, degelo: 'eletrico', degelosPorDia: 3, duracaoMin: 20, fimDegeloC: 10,
    gotejamentoMin: 3, ventilador: 'com_compressor', retornoVentC: -2, margemAlta: 4, margemBaixa: 3,
    motivo: 'Cervejeira trabalha abaixo de 0 °C: o evaporador congela e o ar da cabine não basta para degelar.',
  },
  adega: {
    setpoint: 14, faixa: [10, 18], diferencial: 2, degelo: 'natural', degelosPorDia: 3, duracaoMin: 15, fimDegeloC: 8,
    gotejamentoMin: 2, ventilador: 'continuo', retornoVentC: 10, margemAlta: 2, margemBaixa: 4,
    motivo: 'Vinho é guardado entre 12 e 16 °C, sem variações bruscas; ventilação contínua mantém a temperatura uniforme.',
  },
  balcao: {
    setpoint: 3, faixa: [0, 7], diferencial: 2, degelo: 'natural', degelosPorDia: 4, duracaoMin: 20, fimDegeloC: 8,
    gotejamentoMin: 2, ventilador: 'continuo', retornoVentC: 5, margemAlta: 4, margemBaixa: 3,
    motivo: 'Balcão frigorífico expõe produto resfriado (0 a 7 °C) e abre muito; degelo natural com ventilação contínua.',
  },
};

/** Limites de segurança que valem para qualquer aplicação. */
export const LIMITES = {
  setpoint: [-40, 25] as const,
  /** Abaixo de 1 °C o compressor parte demais; acima de 6 °C o produto oscila demais. */
  diferencial: [1, 6] as const,
  /** Tempo mínimo de compressor desligado para equalizar as pressões antes de partir de novo. */
  compressorDesligadoMin: [3, 10] as const,
  degelosPorDia: [1, 8] as const,
  duracaoMin: { natural: [10, 60], eletrico: [10, 45], gas_quente: [5, 20] } as Record<TipoDegelo, readonly [number, number]>,
  fimDegeloC: [4, 20] as const,
  /** Drenagem depois do degelo: a água precisa sair do evaporador e da bandeja antes de voltar a gelar. */
  gotejamentoMin: [2, 15] as const,
  /** No máximo 10 partidas por hora. */
  entrePartidasMin: 6,
  alarmeRetardoMin: 60,
  alarmeRetardoEnergizarMin: 60,
  alarmeRetardoDegeloMin: 30,
  retardoPartidaMin: 1,
};

/** Aplicação pela faixa do setpoint, quando o técnico só diz a temperatura. */
export function aplicacaoPeloSetpoint(sp: number): Aplicacao {
  if (sp <= -10) return 'congelados';
  if (sp < 0) return 'cervejeira';
  if (sp < 10) return 'resfriados';
  return 'adega';
}

const arred = (v: number, casas = 1) => Math.round(v * 10 ** casas) / 10 ** casas;
const grau = (v: number) => `${v < 0 ? '−' : ''}${String(Math.abs(arred(v))).replace('.', ',')} °C`;

/** Origem de um valor que depende de outros: só é "calculado" se tudo de que depende foi informado ou calculado. */
const derivada = (...fontes: (Origem | undefined)[]): Origem => (fontes.every((f) => f === 'informado' || f === 'calculado') ? 'calculado' : 'assumido');

function limitar(v: number, [min, max]: readonly [number, number]): number { return Math.min(max, Math.max(min, v)); }

export interface ResultadoRegras {
  aplicacao: Aplicacao;
  aplicacaoOrigem: Origem;
  degelo: TipoDegelo;
  sensores: 1 | 2;
  receita: Receita;
  avisos: Aviso[];
}

/** Aplica as regras de engenharia ao pedido. Tudo que faltar vira padrão do perfil, marcado "assumido". */
export function aplicarRegras(p: Pedido): ResultadoRegras {
  const avisos: Aviso[] = [];
  const r: Receita = {};
  const por = (papel: keyof Receita, v: ValorReceita) => { r[papel] = v; };

  // Aplicação
  let aplicacao: Aplicacao;
  let aplicacaoOrigem: Origem;
  if (p.aplicacao) { aplicacao = p.aplicacao; aplicacaoOrigem = 'informado'; }
  else if (p.setpoint !== undefined) { aplicacao = aplicacaoPeloSetpoint(p.setpoint); aplicacaoOrigem = 'calculado'; }
  else { aplicacao = 'resfriados'; aplicacaoOrigem = 'assumido'; }
  const perfil = PERFIS[aplicacao];
  const nomeApl = nomeAplicacao(aplicacao);

  // Setpoint
  let sp: number;
  let spOrigem: Origem;
  if (p.setpoint !== undefined) {
    sp = limitar(p.setpoint, LIMITES.setpoint);
    spOrigem = 'informado';
    por('setpoint', {
      valor: sp, origem: 'informado', justificativa: `Temperatura pedida para ${nomeApl.toLowerCase()}.`,
      ajuste: sp !== p.setpoint ? `Pedido ${grau(p.setpoint)}: fora do limite seguro (${grau(LIMITES.setpoint[0])} a ${grau(LIMITES.setpoint[1])}).` : undefined,
    });
    if (aplicacaoOrigem === 'informado' && (sp < perfil.faixa[0] || sp > perfil.faixa[1])) {
      avisos.push({ nivel: 'atencao', texto: `Setpoint ${grau(sp)} fora da faixa usual de ${nomeApl} (${grau(perfil.faixa[0])} a ${grau(perfil.faixa[1])}). Confira com o cliente.` });
    }
  } else {
    sp = perfil.setpoint;
    spOrigem = 'assumido';
    por('setpoint', { valor: sp, origem: 'assumido', justificativa: `Temperatura usual de ${nomeApl.toLowerCase()}. ${perfil.motivo}` });
  }

  // Diferencial
  let dif: number;
  if (p.diferencial !== undefined) {
    dif = arred(limitar(p.diferencial, LIMITES.diferencial));
    por('diferencial', {
      valor: dif, origem: 'informado', justificativa: 'Diferencial pedido.',
      ajuste: dif !== p.diferencial
        ? (p.diferencial < LIMITES.diferencial[0]
          ? `Pedido ${grau(p.diferencial)}: abaixo de ${grau(LIMITES.diferencial[0])} o compressor liga e desliga demais.`
          : `Pedido ${grau(p.diferencial)}: acima de ${grau(LIMITES.diferencial[1])} o produto oscila demais.`)
        : undefined,
    });
  } else {
    dif = perfil.diferencial;
    por('diferencial', { valor: dif, origem: 'assumido', justificativa: `O compressor religa em ${grau(sp + dif)}: poucas partidas por hora sem deixar o produto oscilar.` });
  }
  const difOrigem = r.diferencial!.origem;

  // Travas do setpoint: o cliente só consegue mexer dentro da faixa da aplicação (que sempre inclui o setpoint escolhido).
  const travaOrigem = derivada(aplicacaoOrigem === 'assumido' ? spOrigem : aplicacaoOrigem);
  const tmin = Math.min(perfil.faixa[0], sp);
  const tmax = Math.max(perfil.faixa[1], sp);
  por('setpoint_min', { valor: tmin, origem: travaOrigem, justificativa: `Trava: o cliente não consegue baixar o setpoint além de ${grau(tmin)} (faixa de ${nomeApl}).` });
  por('setpoint_max', { valor: tmax, origem: travaOrigem, justificativa: `Trava: o cliente não consegue subir o setpoint além de ${grau(tmax)}.` });
  por('modo_operacao', { valor: 'refrigeracao', origem: 'calculado', justificativa: 'Controle de refrigeração: o compressor liga quando a temperatura sobe.' });

  // Compressor
  if (p.retardoCompressorMin !== undefined) {
    const v = Math.round(limitar(p.retardoCompressorMin, LIMITES.compressorDesligadoMin));
    por('compressor_desligado_min', {
      valor: v, origem: 'informado', justificativa: 'Proteção pedida: tempo mínimo com o compressor parado antes de religar.',
      ajuste: v !== p.retardoCompressorMin
        ? (p.retardoCompressorMin < LIMITES.compressorDesligadoMin[0]
          ? `Pedido ${arred(p.retardoCompressorMin)} min: o mínimo seguro é ${LIMITES.compressorDesligadoMin[0]} min para as pressões equalizarem (o compressor não parte carregado).`
          : `Pedido ${arred(p.retardoCompressorMin)} min: acima de ${LIMITES.compressorDesligadoMin[1]} min a câmara esquenta demais esperando.`)
        : undefined,
    });
  } else {
    por('compressor_desligado_min', { valor: LIMITES.compressorDesligadoMin[0], origem: 'assumido', justificativa: 'Mínimo de 3 min parado para equalizar as pressões: o compressor não parte carregado.' });
  }
  const desligado = r.compressor_desligado_min!.valor as number;
  por('compressor_entre_partidas', { valor: Math.max(LIMITES.entrePartidasMin, desligado), origem: 'assumido', justificativa: 'No máximo 10 partidas por hora, para não aquecer o motor do compressor.' });
  por('retardo_compressor', { valor: 0, origem: 'assumido', justificativa: 'Sem espera extra ao pedir frio: a proteção do compressor fica no tempo mínimo desligado.' });
  por('retardo_partida', { valor: LIMITES.retardoPartidaMin, origem: 'assumido', justificativa: 'Espera ao voltar a energia: evita vários equipamentos partindo juntos e derrubando o disjuntor.' });

  // Degelo
  const degelo: TipoDegelo = p.degelo ?? perfil.degelo;
  const degeloOrigem: Origem = p.degelo ? 'informado' : 'assumido';
  if (degelo === 'natural' && sp < 0) {
    avisos.push({ nivel: 'critico', texto: `Degelo natural com setpoint ${grau(sp)}: o ar abaixo de 0 °C não derrete o gelo do evaporador. Use degelo elétrico ou gás quente.` });
  }
  por('degelo_tipo', {
    valor: degelo, origem: degeloOrigem,
    justificativa: degelo === 'natural' ? 'Degelo por parada do compressor: o ar da câmara derrete o gelo.'
      : degelo === 'eletrico' ? 'Resistência no evaporador; o compressor fica parado durante o degelo.'
      : 'Gás quente da descarga passa pelo evaporador; o compressor fica ligado no degelo.',
  });

  let porDia: number;
  let intervaloOrigem: Origem;
  if (p.intervaloDegeloH !== undefined) { porDia = 24 / p.intervaloDegeloH; intervaloOrigem = 'informado'; }
  else if (p.degelosPorDia !== undefined) { porDia = p.degelosPorDia; intervaloOrigem = 'calculado'; }
  else { porDia = perfil.degelosPorDia; intervaloOrigem = 'assumido'; }
  const porDiaSeguro = limitar(porDia, LIMITES.degelosPorDia);
  const intervaloMin = Math.round((24 * 60) / porDiaSeguro);
  const ajusteIntervalo = porDiaSeguro !== porDia
    ? (porDia > LIMITES.degelosPorDia[1]
      ? `Pedido ${arred(porDia)} degelos por dia: mais de ${LIMITES.degelosPorDia[1]} aquece a câmara sem necessidade.`
      : 'Pedido menos de 1 degelo por dia: o evaporador acumula gelo e perde capacidade.')
    : undefined;
  por('degelo_intervalo', {
    valor: intervaloMin, origem: intervaloOrigem, ajuste: ajusteIntervalo,
    justificativa: intervaloOrigem === 'calculado'
      ? `${arred(porDiaSeguro)} degelos por dia = um a cada ${arred(intervaloMin / 60)} h.`
      : `${arred(porDiaSeguro)} degelos por dia (um a cada ${arred(intervaloMin / 60)} h).`,
  });
  por('degelo_primeiro', { valor: intervaloMin, origem: derivada(intervaloOrigem), justificativa: 'Primeiro degelo depois de um intervalo inteiro, para não degelar logo que o equipamento liga.' });

  const faixaDur = LIMITES.duracaoMin[degelo];
  const durPedida = p.duracaoDegeloMin;
  const duracao = Math.round(limitar(durPedida ?? Math.min(perfil.duracaoMin, faixaDur[1]), faixaDur));
  por('degelo_duracao', {
    valor: duracao, origem: durPedida !== undefined ? 'informado' : 'assumido',
    justificativa: `Tempo máximo de degelo (segurança caso o fim por temperatura não aconteça). Para ${nomeDegelo(degelo).toLowerCase()}: ${faixaDur[0]} a ${faixaDur[1]} min.`,
    ajuste: durPedida !== undefined && duracao !== Math.round(durPedida) ? `Pedido ${arred(durPedida)} min: fora da faixa segura de ${faixaDur[0]} a ${faixaDur[1]} min para ${nomeDegelo(degelo).toLowerCase()}.` : undefined,
  });

  const sensores: 1 | 2 = p.sensores ?? (degelo === 'natural' ? 1 : 2);
  const sensoresOrigem: Origem = p.sensores ? 'informado' : 'assumido';
  por('sensor_evaporador', {
    valor: sensores === 2 ? 'sim' : 'nao', origem: sensoresOrigem,
    justificativa: sensores === 2 ? 'Sensor no evaporador: o degelo termina pela temperatura, sem gastar tempo à toa.' : 'Só o sensor ambiente: o degelo termina pelo tempo máximo.',
  });
  if (sensores === 1 && degelo !== 'natural') {
    avisos.push({ nivel: 'atencao', texto: 'Degelo forçado sem sensor no evaporador termina só pelo tempo: confira se sobra gelo no fim e ajuste a duração.' });
  }

  const fimPedido = p.fimDegeloC;
  const fim = arred(limitar(fimPedido ?? perfil.fimDegeloC, LIMITES.fimDegeloC));
  por('degelo_fim_temp', {
    valor: fim, origem: fimPedido !== undefined ? 'informado' : 'assumido',
    justificativa: sensores === 2 ? 'Quando o evaporador chega a esta temperatura, todo o gelo já derreteu.' : 'Sem sensor no evaporador este valor não tem efeito, mas fica num valor seguro.',
    ajuste: fimPedido !== undefined && fim !== fimPedido ? `Pedido ${grau(fimPedido)}: fora da faixa segura de ${grau(LIMITES.fimDegeloC[0])} a ${grau(LIMITES.fimDegeloC[1])}.` : undefined,
  });

  const gotPedido = p.gotejamentoMin;
  const gotejamento = Math.round(limitar(gotPedido ?? perfil.gotejamentoMin, LIMITES.gotejamentoMin));
  por('degelo_gotejamento', {
    valor: gotejamento, origem: gotPedido !== undefined ? 'informado' : 'assumido',
    justificativa: 'Drenagem depois do degelo: a água escorre do evaporador antes de voltar a gelar, senão vira gelo de novo na bandeja.',
    ajuste: gotPedido !== undefined && gotejamento !== Math.round(gotPedido) ? `Pedido ${arred(gotPedido)} min: a drenagem segura fica entre ${LIMITES.gotejamentoMin[0]} e ${LIMITES.gotejamentoMin[1]} min.` : undefined,
  });
  por('degelo_na_partida', { valor: 'nao', origem: 'assumido', justificativa: 'Sem degelo a cada volta de energia: evita degelos seguidos em queda de luz.' });
  por('degelo_visor', { valor: 'travado', origem: 'assumido', justificativa: 'Visor mostra a última temperatura antes do degelo, para o cliente não estranhar a subida.' });

  // Ventilador
  const vent: ModoVentilador = p.ventilador ?? perfil.ventilador;
  por('ventilador_modo', {
    valor: vent, origem: p.ventilador ? 'informado' : 'assumido',
    justificativa: vent === 'continuo' ? 'Ventilador sempre ligado (fora do degelo): temperatura e umidade uniformes.' : 'Ventilador junto com o compressor: menos ressecamento do produto e menos calor do motor.',
  });
  const forcado = degelo !== 'natural';
  let noDegelo = p.ventiladorNoDegelo ?? (!forcado && sp > 0);
  let ajusteVent: string | undefined;
  if (forcado && noDegelo) {
    noDegelo = false;
    ajusteVent = 'Pedido ventilador ligado no degelo: com degelo forçado ele joga calor e água no produto.';
  }
  por('ventilador_no_degelo', {
    valor: noDegelo ? 'sim' : 'nao', origem: p.ventiladorNoDegelo !== undefined ? 'informado' : derivada(degeloOrigem, spOrigem), ajuste: ajusteVent,
    justificativa: noDegelo ? 'No degelo natural o ar da câmara passando pelo evaporador acelera o degelo.' : 'Desligado no degelo: o calor fica no evaporador e não vai para o produto.',
  });
  const retorno = arred(Math.min(sp >= 0 ? Math.max(perfil.retornoVentC, sp) : perfil.retornoVentC, fim - 2));
  por('ventilador_retorno_temp', {
    valor: retorno, origem: derivada(spOrigem),
    justificativa: 'Depois do degelo o ventilador só volta quando o evaporador esfria, para não jogar ar quente e gotas no produto.',
  });

  // Alarmes: fora da faixa de trabalho (SP até SP + diferencial), com folga.
  const alta = p.alarmeAltaC ?? arred(sp + dif + perfil.margemAlta);
  const baixa = p.alarmeBaixaC ?? arred(sp - perfil.margemBaixa);
  const alarmeOrigem = derivada(spOrigem, difOrigem);
  por('alarme_alta', {
    valor: alta, origem: p.alarmeAltaC !== undefined ? 'informado' : alarmeOrigem,
    justificativa: `Avisa quando passa de ${grau(alta)}: acima do ponto de religar (${grau(sp + dif)}) com folga para porta aberta.`,
  });
  por('alarme_baixa', {
    valor: baixa, origem: p.alarmeBaixaC !== undefined ? 'informado' : alarmeOrigem,
    justificativa: `Avisa quando cai abaixo de ${grau(baixa)}: sensor ou contator com defeito deixando o compressor ligado.`,
  });
  if (alta <= sp + dif) avisos.push({ nivel: 'atencao', texto: `Alarme de alta (${grau(alta)}) não passa do ponto de religar (${grau(sp + dif)}): vai alarmar em todo ciclo.` });
  if (baixa >= sp) avisos.push({ nivel: 'atencao', texto: `Alarme de baixa (${grau(baixa)}) não fica abaixo do setpoint (${grau(sp)}): vai alarmar em todo ciclo.` });
  por('alarme_diferencial', { valor: 1, origem: 'assumido', justificativa: 'O alarme só sai depois que a temperatura volta 1 °C para dentro da faixa.' });
  por('alarme_retardo', { valor: LIMITES.alarmeRetardoMin, origem: 'assumido', justificativa: 'Espera antes de alarmar: porta aberta e degelo não disparam alarme falso.' });
  por('alarme_retardo_energizar', { valor: LIMITES.alarmeRetardoEnergizarMin, origem: 'assumido', justificativa: 'Tempo para a câmara chegar na temperatura depois de ligar, sem alarme.' });
  por('alarme_retardo_degelo', { valor: LIMITES.alarmeRetardoDegeloMin, origem: 'assumido', justificativa: 'Tempo para a temperatura baixar depois do degelo, sem alarme.' });

  return { aplicacao, aplicacaoOrigem, degelo, sensores, receita: r, avisos };
}
