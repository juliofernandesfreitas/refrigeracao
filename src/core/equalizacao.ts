/**
 * Equalização do sistema: casamento entre compressor, condensador, evaporador e expansão.
 *
 * Parte do mesmo ponto de trabalho do Diagnóstico (pressões, SA, SR, DTD, CTOA) e, quando o técnico
 * informa capacidades de catálogo, compara as capacidades entre si. Limiares marcados "a confirmar"
 * são regras práticas de campo, editáveis aqui num só lugar (LIMITES).
 */
import { calcular, classificar, faixaSA, type Calculos, type Estado, type Leituras } from './diagnostico';
import type { Perfil } from './perfis';

export type NivelAchado = 'critico' | 'atencao' | 'info';

export interface Achado {
  id: string;
  nivel: NivelAchado;
  titulo: string;
  evidencias: string[];
  acoes: string[];
}

/** Capacidade de catálogo de um trocador de calor, numa diferença de temperatura conhecida. */
export interface CapacidadeTrocador { kW: number; dtNominal: number }

export interface EntradaEqualizacao {
  leituras: Leituras;
  /** Capacidade frigorífica do compressor (kW) na condição de trabalho (Te/Tc), da tabela do fabricante. */
  capCompressor?: number;
  /** Potência elétrica absorvida pelo compressor (kW). Sem ela, estima-se pelo COP. */
  potenciaCompressor?: number;
  /** Evaporador: capacidade (kW) no DT = ar de retorno − evaporação. */
  capEvaporador?: CapacidadeTrocador;
  /** Condensador: calor rejeitado (kW) no DT = condensação − ar de entrada. */
  capCondensador?: CapacidadeTrocador;
  /** Capacidade da válvula/orifício (kW) nas condições de trabalho. */
  capExpansao?: number;
  /** Envelope de aplicação do compressor (catálogo), °C. */
  envelope?: { tEvapMin?: number; tEvapMax?: number; tCondMax?: number };
}

/** Limiares das regras (relações de capacidade e pressão). */
export const LIMITES = {
  /** Evaporador/compressor no DTD de projeto: abaixo disso é subdimensionado, acima superdimensionado. */
  evapMin: 0.85, evapMax: 1.3,
  /** Condensador/(compressor + calor do motor) no CTOA de projeto. */
  condMin: 0.95, condMax: 1.5,
  /** Expansão/compressor: abaixo não alimenta; muito acima oscila (hunting). A confirmar. */
  expMin: 1.0, expMax: 2.0,
  /** Capacidade real do trocador abaixo desta fração do necessário aponta sujeira ou leitura errada. */
  desvio: 0.85,
  /** Diferencial mínimo de pressão na válvula (kPa) para alimentar bem. A confirmar. */
  dpValvulaMin: 350,
  razaoAtencao: 8, razaoCritica: 10,
} as const;

export interface Capacidades {
  compressor: number | null;
  /** Calor a rejeitar no condensador (compressor + calor de compressão). */
  rejeicaoNecessaria: number | null;
  evaporadorProjeto: number | null;
  evaporadorMedido: number | null;
  condensadorProjeto: number | null;
  condensadorMedido: number | null;
  expansao: number | null;
  relEvap: number | null;
  relCond: number | null;
  relExp: number | null;
}

export interface ResultadoEqualizacao {
  calculos: Calculos;
  razaoCompressao: number | null;
  difPressao: number;
  capacidades: Capacidades;
  achados: Achado[];
  /** 'equilibrado' sem achados de atenção ou crítico; 'incompleto' quando faltam dados para concluir. */
  veredito: 'equilibrado' | 'desequilibrado' | 'incompleto';
  faltam: string[];
}

const def = (x: number | undefined | null): x is number => typeof x === 'number' && Number.isFinite(x);
const f1 = (v: number) => v.toFixed(1).replace('.', ',');
const pct = (v: number) => `${Math.round(v * 100)}%`;
const meio = (f: [number, number]) => (f[0] + f[1]) / 2;

/** COP estimado (55% do de Carnot, entre 1,2 e 6) para achar o calor de compressão sem a potência. */
export function copEstimado(tEvap: number, tCond: number): number {
  const carnot = (tEvap + 273.15) / Math.max(tCond - tEvap, 5);
  return Math.min(6, Math.max(1.2, 0.55 * carnot));
}

export function equalizar(perfil: Perfil, e: EntradaEqualizacao): ResultadoEqualizacao {
  const l = e.leituras;
  const c = calcular(l);
  const faltam: string[] = [];
  const achados: Achado[] = [];
  const exp = perfil.expansao;
  const tipoExp = exp === 'capilar' ? 'capilar/orifício' : exp === 'vet' ? 'válvula termostática' : 'válvula eletrônica';

  if (!def(l.tArRetorno)) faltam.push('ar de retorno (ou da câmara), para o DTD do evaporador');
  if (!def(l.tArCondensador)) faltam.push('ar de entrada do condensador, para o CTOA');
  if (exp !== 'capilar' && !def(l.tSaidaEvap)) faltam.push('saída do evaporador, para o SA do evaporador');

  const fsa = faixaSA(perfil, c);
  const sa: Estado | null = classificar(fsa.valor, fsa.faixa);
  const sr: Estado | null = classificar(c.sr, perfil.sr);
  const dtdEst: Estado | null = classificar(c.dtd, perfil.dtd);
  const ctoaEst: Estado | null = classificar(c.ctoa, perfil.ctoa);
  const difPressao = c.pAltaAbs - c.pBaixaAbs;
  const razao = c.pBaixaAbs > 0 ? c.pAltaAbs / c.pBaixaAbs : null;

  // ---- Capacidades ----
  const qComp = def(e.capCompressor) && e.capCompressor > 0 ? e.capCompressor : null;
  let potencia: number | null = def(e.potenciaCompressor) && e.potenciaCompressor > 0 ? e.potenciaCompressor : null;
  if (potencia === null && qComp !== null && c.tEvap !== null && c.tCondOrvalho !== null) potencia = qComp / copEstimado(c.tEvap, c.tCondOrvalho);
  const rejNec = qComp !== null && potencia !== null ? qComp + potencia : null;
  const dtdProj = perfil.dtd ? meio(perfil.dtd) : null;
  const ctoaProj = perfil.ctoa ? meio(perfil.ctoa) : null;
  const ev = e.capEvaporador && e.capEvaporador.kW > 0 && e.capEvaporador.dtNominal > 0 ? e.capEvaporador : null;
  const co = e.capCondensador && e.capCondensador.kW > 0 && e.capCondensador.dtNominal > 0 ? e.capCondensador : null;
  const qEvapProj = ev && dtdProj !== null ? ev.kW * dtdProj / ev.dtNominal : null;
  const qEvapMed = ev && c.dtd !== null ? ev.kW * c.dtd / ev.dtNominal : null;
  const qCondProj = co && ctoaProj !== null ? co.kW * ctoaProj / co.dtNominal : null;
  const qCondMed = co && c.ctoa !== null ? co.kW * c.ctoa / co.dtNominal : null;
  const qExp = def(e.capExpansao) && e.capExpansao > 0 ? e.capExpansao : null;
  const relEvap = qEvapProj !== null && qComp !== null ? qEvapProj / qComp : null;
  const relCond = qCondProj !== null && rejNec !== null ? qCondProj / rejNec : null;
  const relExp = qExp !== null && qComp !== null ? qExp / qComp : null;
  const capacidades: Capacidades = {
    compressor: qComp, rejeicaoNecessaria: rejNec, evaporadorProjeto: qEvapProj, evaporadorMedido: qEvapMed,
    condensadorProjeto: qCondProj, condensadorMedido: qCondMed, expansao: qExp, relEvap, relCond, relExp,
  };

  const dtdTxt = c.dtd !== null && perfil.dtd ? `DTD de ${f1(c.dtd)} K (faixa ${f1(perfil.dtd[0])} a ${f1(perfil.dtd[1])} K)` : '';
  const ctoaTxt = c.ctoa !== null && perfil.ctoa ? `CTOA de ${f1(c.ctoa)} K (faixa ${f1(perfil.ctoa[0])} a ${f1(perfil.ctoa[1])} K)` : '';
  const saTxt = fsa.valor !== null && fsa.faixa ? `SA de ${f1(fsa.valor)} K (${fsa.origem}; faixa ${f1(fsa.faixa[0])} a ${f1(fsa.faixa[1])} K)` : '';
  const limparAntes = 'Antes de concluir que a peça é pequena, descarte sujeira e pouco ar: filtros, serpentina, ventilador e recirculação.';

  // ---- Expansão: subalimentada x inundada ----
  // SA alto com líquido chegando (SR não baixo) = a expansão não passa o que o compressor puxa.
  const expSub = sa === 'alto' && sr !== 'baixo';
  const expInund = sa === 'baixo';
  if (expSub) {
    const acoes = exp === 'capilar'
      ? ['Capilar restritivo demais: confira filtro e tela e amassados; se estiver limpo, troque por um de diâmetro maior ou mais curto.',
        'Em capilar, a carga mexe no SA: confira a carga pela massa da placa antes de trocar o capilar.']
      : exp === 'vet'
        ? ['Gire o parafuso de ajuste da válvula ¼ de volta no sentido anti-horário (abre, baixa o SA), espere 10 a 15 minutos e releia.',
          'Confira posição, contato e isolamento do bulbo, equalização da válvula e se o orifício não está sujo.',
          'Se não baixar o SA, o orifício é pequeno para a capacidade: troque por um orifício maior da mesma válvula.']
        : ['Reduza o setpoint de SA do controlador e confira o sensor de saída do evaporador e o curso da válvula.',
          'Se a válvula já está toda aberta e o SA continua alto, ela é pequena para o compressor: troque por uma maior.'];
    const ev1 = [saTxt, `SR de ${c.sr !== null ? f1(c.sr) : '—'} K: chega líquido à expansão, então a falta não é de fluido.`];
    if (dtdEst === 'alto') ev1.push(`${dtdTxt}: parte do evaporador vira superaquecimento e a evaporação cai.`);
    achados.push({ id: 'exp_subalimentada', nivel: 'atencao', titulo: `Expansão subalimentada (${tipoExp})`,
      evidencias: ev1.filter(Boolean), acoes });
  }
  if (expInund) {
    const critico = c.saTotal !== null && c.saTotal < 3;
    const acoes = exp === 'capilar'
      ? ['Capilar curto ou grosso demais passa mais do que o evaporador evapora: confirme a massa de fluido (excesso de carga inunda o evaporador).',
        'Se a carga está certa, troque por capilar mais longo ou de menor diâmetro.']
      : exp === 'vet'
        ? ['Gire o parafuso de ajuste ¼ de volta no sentido horário (fecha, sobe o SA), espere 10 a 15 minutos e releia.',
          'Confira se o bulbo está bem preso, limpo e isolado, na posição correta e se a equalização está certa.',
          'Se a válvula oscila (hunting) mesmo ajustada, ela é grande demais: use orifício menor.']
        : ['Aumente o setpoint de SA, confira o sensor de saída do evaporador e a filtragem do sinal; reduza o ganho se o SA oscila.'];
    achados.push({ id: 'exp_inundada', nivel: critico ? 'critico' : 'atencao', titulo: `Expansão superalimentada ou evaporador inundado (${tipoExp})`,
      evidencias: [saTxt, critico ? 'SA no compressor abaixo de 3 K: risco de retorno de líquido (golpe).' : 'Chega mais líquido ao evaporador do que ele consegue evaporar.'].filter(Boolean),
      acoes });
  }
  if (sa === 'alto' && sr === 'baixo') {
    achados.push({ id: 'flash_gas', nivel: 'atencao', titulo: 'SA alto com SR baixo: falta líquido antes da expansão',
      evidencias: [saTxt, `SR de ${c.sr !== null ? f1(c.sr) : '—'} K, abaixo da faixa.`].filter(Boolean),
      acoes: ['Isso não é problema de dimensionamento da expansão: veja falta de fluido, restrição ou subida na linha de líquido (ficha Linha).',
        'Só depois de ter SR normal vale ajustar ou trocar a expansão.'] });
  }
  if (relExp !== null && relExp < LIMITES.expMin && !expSub) {
    achados.push({ id: 'exp_pequena', nivel: 'atencao', titulo: 'Expansão com capacidade menor que a do compressor',
      evidencias: [`Válvula/orifício de ${f1(qExp!)} kW contra ${f1(qComp!)} kW do compressor (${pct(relExp)}).`],
      acoes: ['Escolha uma válvula ou orifício com capacidade de pelo menos 100 a 120% do compressor nas condições de trabalho (Te, Tc e SR).'] });
  }
  if (relExp !== null && relExp > LIMITES.expMax) {
    achados.push({ id: 'exp_grande', nivel: 'info', titulo: 'Expansão muito maior que o compressor (risco de oscilação)',
      evidencias: [`Válvula/orifício de ${f1(qExp!)} kW contra ${f1(qComp!)} kW do compressor (${pct(relExp)}; a confirmar acima de ${pct(LIMITES.expMax)}).`],
      acoes: ['Válvula grande trabalha quase fechada e oscila (hunting): prefira orifício menor ou válvula de capacidade mais próxima.'] });
  }
  if (exp !== 'capilar' && difPressao < LIMITES.dpValvulaMin) {
    achados.push({ id: 'dp_baixo', nivel: 'atencao', titulo: 'Diferencial de pressão baixo na expansão',
      evidencias: [`Alta − baixa = ${Math.round(difPressao)} kPa (a confirmar abaixo de ${LIMITES.dpValvulaMin} kPa): a válvula passa menos que o catálogo e tende a subalimentar.`],
      acoes: ['Se for pressão de condensação baixa (tempo frio, condensador grande), instale controle de pressão de condensação.',
        'Reveja a capacidade da válvula na condição real de ΔP, não na do catálogo.'] });
  }

  // ---- Evaporador ----
  const evapPeqCap = relEvap !== null && relEvap < LIMITES.evapMin;
  const evapGraCap = relEvap !== null && relEvap > LIMITES.evapMax;
  if ((dtdEst === 'alto' && sa !== 'alto') || evapPeqCap) {
    const ev2: string[] = [];
    if (dtdEst === 'alto') ev2.push(dtdTxt, `Evaporação a ${f1(c.tEvap!)} °C: o compressor puxa mais do que o evaporador entrega com este DTD.`);
    if (evapPeqCap) ev2.push(`Evaporador no DTD de projeto rende ${f1(qEvapProj!)} kW, ${pct(relEvap!)} do compressor (${f1(qComp!)} kW).`);
    achados.push({ id: 'evap_sub', nivel: dtdEst === 'alto' ? 'atencao' : 'info', titulo: 'Evaporador pequeno para o compressor',
      evidencias: ev2,
      acoes: [limparAntes, 'Aumente a vazão de ar do evaporador (ventilador, velocidade, correia) ou a superfície (serpentina maior, mais circuitos).',
        'Ou reduza a capacidade do compressor: menor frequência (inverter), descarregamento, compressor menor.',
        'Aceite uma evaporação mais baixa só se o produto e o degelo permitirem: menos Te piora o COP e congela a serpentina.'] });
  }
  if ((dtdEst === 'baixo' && sa !== 'alto') || evapGraCap) {
    const ev2: string[] = [];
    if (dtdEst === 'baixo') ev2.push(dtdTxt, `Evaporação a ${f1(c.tEvap!)} °C, alta para o ar de retorno: o evaporador sobra.`);
    if (evapGraCap) ev2.push(`Evaporador no DTD de projeto rende ${f1(qEvapProj!)} kW, ${pct(relEvap!)} do compressor (${f1(qComp!)} kW).`);
    achados.push({ id: 'evap_super', nivel: dtdEst === 'baixo' ? 'atencao' : 'info', titulo: 'Evaporador grande para o compressor',
      evidencias: ev2,
      acoes: ['Com evaporação alta o ar sai pouco frio e desumidifica pouco; em ar-condicionado isso é sensação de "gelando pouco".',
        'Aumente a capacidade do compressor (mais frequência, mais cilindros) ou reduza a superfície ativa do evaporador.',
        'Em câmara de resfriados, DTD baixo mantém a umidade e é desejável: só mexa se o produto não está chegando à temperatura.',
        'Confira o SA: com evaporador grande e expansão generosa, o líquido pode passar sem evaporar.'] });
  }

  // ---- Condensador ----
  const condPeqCap = relCond !== null && relCond < LIMITES.condMin;
  const condGraCap = relCond !== null && relCond > LIMITES.condMax;
  if (ctoaEst === 'alto' || condPeqCap) {
    const ev3: string[] = [];
    if (ctoaEst === 'alto') ev3.push(ctoaTxt, `Condensação a ${f1(c.tCondOrvalho!)} °C: o condensador não rejeita o calor com o ar disponível.`);
    if (condPeqCap) ev3.push(`Condensador no CTOA de projeto rejeita ${f1(qCondProj!)} kW; o sistema precisa de ${f1(rejNec!)} kW (${pct(relCond!)}).`);
    if (sr === 'alto') ev3.push('SR alto junto: confira também excesso de fluido e não condensáveis (ficha Estática).');
    achados.push({ id: 'cond_insuf', nivel: c.ctoa !== null && c.ctoa > 19 ? 'critico' : ctoaEst === 'alto' ? 'atencao' : 'info',
      titulo: 'Condensador com rejeição insuficiente', evidencias: ev3,
      acoes: [limparAntes,
        'Se está limpo e o ar é bom, aumente a rejeição: ventilador maior ou mais rápido, mais superfície, condensador evaporativo ou adiabático.',
        'Ou reduza o calor a rejeitar: sub-resfriador, compressor mais eficiente, menor carga térmica.',
        'Alta pressão alta eleva a descarga e o consumo: confira a temperatura de descarga.'] });
  }
  if (ctoaEst === 'baixo' || condGraCap) {
    const ev3: string[] = [];
    if (ctoaEst === 'baixo') ev3.push(ctoaTxt, `Condensação a ${f1(c.tCondOrvalho!)} °C, muito perto do ar: pressão de alta baixa.`);
    if (condGraCap) ev3.push(`Condensador no CTOA de projeto rejeita ${f1(qCondProj!)} kW para ${f1(rejNec!)} kW necessários (${pct(relCond!)}).`);
    if (sr === 'alto') ev3.push('SR alto com CTOA baixo: pode haver excesso de fluido enchendo o condensador.');
    achados.push({ id: 'cond_excesso', nivel: ctoaEst === 'baixo' ? 'atencao' : 'info', titulo: 'Condensador com rejeição excessiva',
      evidencias: ev3,
      acoes: ['Pressão de condensação baixa tira o diferencial da expansão e subalimenta o evaporador, sobretudo em tempo frio.',
        'Instale controle de pressão de condensação: ventiladores por pressão ou velocidade variável, ou válvula de retenção de pressão.',
        'Desligue parte dos ventiladores se não houver controle, e confira se o fluido não está em excesso.'] });
  }

  // ---- Compressor: razão de compressão e envelope ----
  if (razao !== null && razao > LIMITES.razaoAtencao) {
    achados.push({ id: 'razao_compressao', nivel: razao > LIMITES.razaoCritica ? 'critico' : 'atencao', titulo: 'Razão de compressão alta',
      evidencias: [`Razão de ${f1(razao)} (pressões absolutas): perda de rendimento volumétrico e descarga quente.`],
      acoes: ['Ataque as causas no lado de baixa (evaporação) e no de alta (condensação) antes do compressor.',
        'Com razão persistentemente acima de 10, a aplicação pede dois estágios ou compressor de outra faixa.'] });
  }
  const env = e.envelope;
  if (env && c.tEvap !== null) {
    const fora: string[] = [];
    if (def(env.tEvapMin) && c.tEvap < env.tEvapMin) fora.push(`evaporação de ${f1(c.tEvap)} °C abaixo do mínimo de ${f1(env.tEvapMin)} °C`);
    if (def(env.tEvapMax) && c.tEvap > env.tEvapMax) fora.push(`evaporação de ${f1(c.tEvap)} °C acima do máximo de ${f1(env.tEvapMax)} °C`);
    if (def(env.tCondMax) && c.tCondOrvalho !== null && c.tCondOrvalho > env.tCondMax) fora.push(`condensação de ${f1(c.tCondOrvalho)} °C acima do máximo de ${f1(env.tCondMax)} °C`);
    if (fora.length) achados.push({ id: 'envelope', nivel: 'critico', titulo: 'Fora do envelope de aplicação do compressor',
      evidencias: fora, acoes: ['Corrija o desequilíbrio que levou o ponto de trabalho para fora, ou troque o compressor por um da faixa certa.'] });
  }

  // ---- Capacidade real x nominal (leitura coerente?) ----
  if (qCondMed !== null && rejNec !== null && qCondMed < rejNec * LIMITES.desvio) {
    achados.push({ id: 'cond_real_baixo', nivel: 'info', titulo: 'Condensador rende menos do que o sistema precisa no CTOA medido',
      evidencias: [`No CTOA de ${f1(c.ctoa!)} K o catálogo dá ${f1(qCondMed)} kW; o sistema rejeita ${f1(rejNec)} kW: o CTOA real tende a subir.`],
      acoes: ['Confira se as capacidades informadas são da mesma condição (fluido, Te, Tc) e se o ar do condensador está sendo medido à sombra.'] });
  }
  if (qEvapMed !== null && qComp !== null && qEvapMed < qComp * LIMITES.desvio) {
    achados.push({ id: 'evap_real_baixo', nivel: 'info', titulo: 'Evaporador rende menos do que o compressor no DTD medido',
      evidencias: [`No DTD de ${f1(c.dtd!)} K o catálogo dá ${f1(qEvapMed)} kW contra ${f1(qComp)} kW do compressor: o DTD tende a crescer e a evaporação a cair.`],
      acoes: ['Confira filtros, gelo na serpentina e vazão de ar, e se as capacidades são da mesma condição.'] });
  }

  const ordem: Record<NivelAchado, number> = { critico: 0, atencao: 1, info: 2 };
  achados.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
  const temProblema = achados.some((a) => a.nivel !== 'info');
  const semIndicadores = [sa, sr, dtdEst, ctoaEst].every((x) => x === null);
  const veredito = temProblema ? 'desequilibrado' : semIndicadores || (dtdEst === null && ctoaEst === null) ? 'incompleto' : 'equilibrado';
  return { calculos: c, razaoCompressao: razao, difPressao, capacidades, achados, veredito, faltam };
}
