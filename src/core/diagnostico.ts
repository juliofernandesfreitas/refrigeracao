/** Cálculos do diagnóstico (SA, SR, CTOA...) e matriz de falhas. */
import { temperaturaSaturacaoDetalhada } from './saturacao';
import { manometricaParaAbsoluta, type UnidadePressao } from './unidades';
import { type Perfil, type Faixa, type TipoCompressor, limiteDescarga, saDescargaMinimo, textoTempAmbiente, faixaTempAmbiente } from './perfis';

export interface Leituras {
  fluido: string;
  unidade: UnidadePressao;
  altitude: number;
  pBaixa: number;
  pAlta: number;
  tSuccao: number;
  tLiquido: number;
  tSaidaEvap?: number;
  tDescarga?: number;
  tArRetorno?: number;
  tbuRetorno?: number;
  tArInsuflamento?: number;
  tArCondensador?: number;
  corrente?: number;
  correnteNominal?: number;
  /** Temperatura antes e depois do filtro secador. */
  tFiltroEntrada?: number;
  tFiltroSaida?: number;
  compressor: TipoCompressor;
}

export type Estado = 'baixo' | 'normal' | 'alto';

export interface Calculos {
  pBaixaAbs: number;
  pAltaAbs: number;
  tEvap: number | null;
  tCondOrvalho: number | null;
  tCondBolha: number | null;
  saTotal: number | null;
  saEvap: number | null;
  saLinha: number | null;
  sr: number | null;
  ctoa: number | null;
  approach: number | null;
  saDescarga: number | null;
  dtd: number | null;
  dtAr: number | null;
  quedaFiltro: number | null;
  saAlvo: number | null;
  /** SA alvo calculado quando deu abaixo de 2,8 K (fora da janela de carga pelo SA). */
  saAlvoForaJanela: number | null;
  correnteRel: number | null;
  avisosLeitura: string[];
}

const def = (x: number | undefined): x is number => typeof x === 'number' && Number.isFinite(x);

/** SA alvo (K) para capilar/orifício sem o limite: (3·TBU − TBS − 8,89)/2. */
export function saAlvoCalculado(tbuRetorno: number, tbsExterno: number): number {
  return (3 * tbuRetorno - tbsExterno - 8.89) / 2;
}

/** Abaixo deste SA alvo (K) o sistema está fora da janela de carga pelo SA: não adicionar fluido. */
export const SA_ALVO_MINIMO = 2.8;

/** SA alvo (K) para capilar/orifício: (3·TBU − TBS − 8,89)/2. null quando < 2,8 K. */
export function saAlvo(tbuRetorno: number, tbsExterno: number): number | null {
  const v = saAlvoCalculado(tbuRetorno, tbsExterno);
  return v < SA_ALVO_MINIMO ? null : v;
}

export function calcular(l: Leituras): Calculos {
  const avisos: string[] = [];
  const pB = manometricaParaAbsoluta(l.pBaixa, l.unidade, l.altitude);
  const pA = manometricaParaAbsoluta(l.pAlta, l.unidade, l.altitude);
  const ev = temperaturaSaturacaoDetalhada(l.fluido, pB, 'orvalho');
  const co = temperaturaSaturacaoDetalhada(l.fluido, pA, 'orvalho');
  const cb = temperaturaSaturacaoDetalhada(l.fluido, pA, 'bolha');
  if (ev.fora) avisos.push(`Pressão de baixa fora da tabela do fluido (${ev.fora === 'acima' ? 'alta demais' : 'baixa demais'}). Confira o fluido e a unidade.`);
  if (cb.fora) avisos.push(`Pressão de alta fora da tabela do fluido (${cb.fora === 'acima' ? 'acima do ponto crítico ou de 70 °C' : 'baixa demais'}). Confira o fluido e a unidade.`);
  if (pA <= pB) avisos.push('A pressão de alta está menor ou igual à de baixa. Confira as mangueiras.');

  const tEvap = ev.t, tCO = co.t, tCB = cb.t;
  const saTotal = tEvap !== null ? l.tSuccao - tEvap : null;
  const saEvap = tEvap !== null && def(l.tSaidaEvap) ? l.tSaidaEvap - tEvap : null;
  const sr = tCB !== null ? tCB - l.tLiquido : null;
  // CTOA usa a temperatura de condensação média entre bolha e orvalho para misturas.
  const tCondMedia = tCB !== null && tCO !== null ? (tCB + tCO) / 2 : tCB;
  const ctoa = tCondMedia !== null && def(l.tArCondensador) ? tCondMedia - l.tArCondensador : null;
  const approach = def(l.tArCondensador) ? l.tLiquido - l.tArCondensador : null;
  const saDescarga = tCO !== null && def(l.tDescarga) ? l.tDescarga - tCO : null;
  const dtd = tEvap !== null && def(l.tArRetorno) ? l.tArRetorno - tEvap : null;
  const dtAr = def(l.tArRetorno) && def(l.tArInsuflamento) ? l.tArRetorno - l.tArInsuflamento : null;
  const quedaFiltro = def(l.tFiltroEntrada) && def(l.tFiltroSaida) ? l.tFiltroEntrada - l.tFiltroSaida : null;
  const alvoBruto = def(l.tbuRetorno) && def(l.tArCondensador) ? saAlvoCalculado(l.tbuRetorno, l.tArCondensador) : null;
  const alvo = alvoBruto !== null && alvoBruto >= SA_ALVO_MINIMO ? alvoBruto : null;
  const alvoFora = alvoBruto !== null && alvoBruto < SA_ALVO_MINIMO ? alvoBruto : null;
  const correnteRel = def(l.corrente) && def(l.correnteNominal) && l.correnteNominal > 0 ? l.corrente / l.correnteNominal : null;

  if (sr !== null && sr < -1) avisos.push('Sub-resfriamento negativo: a temperatura do líquido está acima da saturação. Confira o sensor e a pressão de alta.');
  if (saTotal !== null && saTotal < -1) avisos.push('Superaquecimento negativo: confira o sensor da sucção e a pressão de baixa.');

  return {
    pBaixaAbs: pB, pAltaAbs: pA, tEvap, tCondOrvalho: tCO, tCondBolha: tCB,
    saTotal, saEvap, saLinha: saTotal !== null && saEvap !== null ? saTotal - saEvap : null,
    sr, ctoa, approach, saDescarga, dtd, dtAr, quedaFiltro, saAlvo: alvo, saAlvoForaJanela: alvoFora, correnteRel, avisosLeitura: avisos,
  };
}

export function classificar(v: number | null, f: Faixa | null): Estado | null {
  if (v === null || f === null) return null;
  if (v < f[0]) return 'baixo';
  if (v > f[1]) return 'alto';
  return 'normal';
}

/** Faixa de SA usada no diagnóstico: alvo ± 3 K (a confirmar) em capilar, senão a do perfil. */
export function faixaSA(perfil: Perfil, c: Calculos): { faixa: Faixa | null; origem: string; valor: number | null } {
  if (perfil.expansao === 'capilar') {
    if (c.saAlvo !== null) return { faixa: [c.saAlvo - 3, c.saAlvo + 3], origem: `SA alvo ${c.saAlvo.toFixed(1)} K ± 3 K`, valor: c.saTotal };
    return { faixa: perfil.saTotal, origem: 'faixa do perfil (sem SA alvo)', valor: c.saTotal };
  }
  if (c.saEvap !== null && perfil.saEvap) return { faixa: perfil.saEvap, origem: 'SA do evaporador', valor: c.saEvap };
  return { faixa: perfil.saTotal, origem: 'SA total no compressor', valor: c.saTotal };
}

export interface Indicadores {
  pBaixa: Estado | null;
  pAlta: Estado | null;
  sa: Estado | null;
  sr: Estado | null;
  corrente: Estado | null;
  dtAr: Estado | null;
}

export function indicadores(perfil: Perfil, c: Calculos): Indicadores {
  // DTD alto = evaporação baixa demais = pressão de baixa baixa.
  const dtd = classificar(c.dtd, perfil.dtd);
  const pBaixa: Estado | null = dtd === null ? null : dtd === 'alto' ? 'baixo' : dtd === 'baixo' ? 'alto' : 'normal';
  const pAlta = classificar(c.ctoa, perfil.ctoa);
  const fsa = faixaSA(perfil, c);
  const corrente: Estado | null = c.correnteRel === null ? null : c.correnteRel < 0.6 ? 'baixo' : c.correnteRel > 1.0 ? 'alto' : 'normal';
  return {
    pBaixa, pAlta,
    sa: classificar(fsa.valor, fsa.faixa),
    sr: classificar(c.sr, perfil.sr),
    corrente,
    dtAr: classificar(c.dtAr, perfil.dtAr),
  };
}

type Esperado = Partial<Record<keyof Indicadores, Estado[]>>;

export interface Falha {
  id: string;
  nome: string;
  /** Padrão esperado; pode depender da expansão. */
  padrao: (e: 'capilar' | 'valvula') => Esperado;
  somenteValvula?: boolean;
  confirmar: string;
}

const B: Estado[] = ['baixo'], N: Estado[] = ['normal'], A: Estado[] = ['alto'];
const BN: Estado[] = ['baixo', 'normal'], NA: Estado[] = ['normal', 'alto'];

export const FALHAS: Falha[] = [
  { id: 'falta', nome: 'Falta de fluido (vazamento)', padrao: () => ({ pBaixa: B, pAlta: B, sa: A, sr: B, corrente: BN, dtAr: BN }),
    confirmar: 'Visor com bolhas, SR perto de 0 e SA alto. O SR baixo separa a falta de fluido da válvula travada fechada, onde o SR fica normal ou alto. Ache e conserte o vazamento antes de completar a carga.' },
  { id: 'excesso', nome: 'Excesso de fluido', padrao: (e) => ({ pBaixa: NA, pAlta: A, sa: e === 'capilar' ? B : BN, sr: A, corrente: NA, dtAr: BN }),
    confirmar: 'CTOA e SR altos juntos, depois de descartar condensador sujo e restrição. Com válvula de expansão o SA pode ficar normal, porque a válvula segura o SA enquanto SR e CTOA sobem.' },
  { id: 'restricao', nome: 'Restrição na linha de líquido (filtro, tela, tubo amassado)', padrao: () => ({ pBaixa: B, pAlta: BN, sa: A, sr: A, corrente: BN, dtAr: BN }),
    confirmar: 'Queda de temperatura no filtro secador ou na entrada da válvula acima de 1 a 2 K (pode chegar a 8 a 11 K), ou gelo logo depois da restrição. Confira também a tela do orifício.' },
  { id: 'ar_evap', nome: 'Pouco ar no evaporador (filtro, serpentina suja, gelo, ventilador)', padrao: (e) => ({ pBaixa: B, pAlta: BN, sa: e === 'capilar' ? B : BN, sr: BN, corrente: BN, dtAr: A }),
    confirmar: 'Limpe filtros e confira turbina, correia e serpentina antes de mexer na carga ou na válvula. Se a serpentina fechar de gelo, o SA despenca e volta líquido para o compressor.' },
  { id: 'ar_cond', nome: 'Pouco ar no condensador (sujeira, ventilador, recirculação)', padrao: (e) => ({ pBaixa: NA, pAlta: A, sa: e === 'capilar' ? NA : N, corrente: A, dtAr: BN }),
    confirmar: 'CTOA acima de 19 a 22 K; ar na face da serpentina 2 a 3 K mais quente que à sombra indica recirculação.' },
  { id: 'gnc', nome: 'Gases não condensáveis (ar ou nitrogênio)', padrao: () => ({ pBaixa: NA, pAlta: A, sa: N, sr: A, corrente: NA, dtAr: BN }),
    confirmar: 'Faça o teste de pressão estática: com a máquina parada e equalizada, a pressão passa da saturação em mais de 1,7 K.' },
  { id: 'vet_fechada', nome: 'Válvula de expansão travada fechada ou bulbo sem carga', somenteValvula: true, padrao: () => ({ pBaixa: B, pAlta: BN, sa: A, sr: NA, corrente: B, dtAr: B }),
    confirmar: 'SA muito alto (14 a 25 K ou mais) com SR normal ou alto: o líquido chega à válvula. Teste do bulbo: solte o bulbo e aqueça na mão ou em água morna; a baixa tem que subir rápido. Se não subir, o elemento termostático está com defeito. Se a válvula responde no teste mas falha montada, confira posição, contato e isolamento do bulbo, equalização entupida, orifício sujo ou errado e falta de SR na entrada.' },
  { id: 'vet_aberta', nome: 'Válvula de expansão travada aberta ou bulbo solto', somenteValvula: true, padrao: () => ({ pBaixa: A, pAlta: BN, sa: B, sr: BN, corrente: NA, dtAr: BN }),
    confirmar: 'Carcaça do compressor suando ou congelando (risco de golpe). Teste do bulbo: solte o bulbo e mergulhe em água com gelo picado (0 °C); a baixa tem que cair e o SA subir. Se não fechar, a válvula está com defeito. Confira também se o orifício não é grande demais para o sistema.' },
  { id: 'compressor', nome: 'Compressor ineficiente (válvulas, anéis, bypass interno)', padrao: () => ({ pBaixa: A, pAlta: B, sa: NA, corrente: B, dtAr: B }),
    confirmar: 'Descarga muito quente com corrente baixa; as pressões equalizam rápido ao desligar.' },
  { id: 'carga_termica', nome: 'Carga térmica alta (porta aberta, ambiente quente)', padrao: () => ({ pBaixa: A, pAlta: A, sa: A, sr: N, corrente: A }),
    confirmar: 'Ar de retorno acima do projeto. Confira portas, vedação e produto quente entrando. (Regra a confirmar.)' },
];

export interface Hipotese {
  falha: Falha;
  pontuacao: number;
  combinam: (keyof Indicadores)[];
  contrariam: (keyof Indicadores)[];
}

/** Ordena as falhas pelo quanto o padrão medido combina com o esperado. */
export function hipoteses(perfil: Perfil, ind: Indicadores, c: Calculos): Hipotese[] {
  const exp = perfil.expansao === 'capilar' ? 'capilar' : 'valvula';
  const lista: Hipotese[] = [];
  for (const f of FALHAS) {
    if (f.somenteValvula && exp === 'capilar') continue;
    const esperado = f.padrao(exp);
    const combinam: (keyof Indicadores)[] = [], contrariam: (keyof Indicadores)[] = [];
    let pontos = 0, peso = 0;
    for (const k of Object.keys(esperado) as (keyof Indicadores)[]) {
      const medido = ind[k];
      if (medido === null) continue;
      // Indicadores fora do normal pesam mais que os normais.
      const w = medido === 'normal' ? 1 : 2;
      peso += w;
      if (esperado[k]!.includes(medido)) { pontos += w; combinam.push(k); } else { pontos -= w; contrariam.push(k); }
    }
    if (f.id === 'restricao' && c.quedaFiltro !== null && c.quedaFiltro > 2) { pontos += 3; peso += 3; }
    if (peso === 0) continue;
    lista.push({ falha: f, pontuacao: pontos / peso, combinam, contrariam });
  }
  return lista.sort((a, b) => b.pontuacao - a.pontuacao);
}

export interface Alerta { nivel: 'critico' | 'atencao'; texto: string }

export function alertas(perfil: Perfil, l: Leituras, c: Calculos): Alerta[] {
  const a: Alerta[] = [];
  if (perfil.expansao === 'capilar' && c.saAlvoForaJanela !== null) a.push({ nivel: 'atencao', texto: `SA alvo de ${c.saAlvoForaJanela.toFixed(1)} K, abaixo de 2,8 K: com estas temperaturas o sistema está fora da janela de carga pelo SA. Não adicione fluido por este método; use a massa da placa na balança.` });
  if (c.saTotal !== null && c.saTotal < 3) a.push({ nivel: 'critico', texto: `SA no compressor de ${c.saTotal.toFixed(1)} K: risco de retorno de líquido (golpe).` });
  if (c.saTotal !== null && c.saTotal > 30) a.push({ nivel: 'atencao', texto: `SA no compressor de ${c.saTotal.toFixed(1)} K, acima de cerca de 30 K: o motor do compressor esfria pouco.` });
  if (def(l.tDescarga)) {
    const lim = limiteDescarga(l.compressor, l.fluido);
    if (l.tDescarga > lim) a.push({ nivel: 'critico', texto: `Descarga a ${l.tDescarga.toFixed(0)} °C, acima do limite de ${lim} °C: o óleo degrada.` });
  }
  if (c.saDescarga !== null) {
    const min = saDescargaMinimo(l.fluido);
    if (c.saDescarga < min) a.push({ nivel: 'atencao', texto: `Superaquecimento de descarga de ${c.saDescarga.toFixed(1)} K, abaixo de ${min} K: óleo diluído por refrigerante.` });
  }
  if (c.ctoa !== null && c.ctoa > 19) a.push({ nivel: 'critico', texto: `CTOA de ${c.ctoa.toFixed(1)} K: problema sério no lado de alta (acima de 19 a 22 K).` });
  if (c.quedaFiltro !== null && c.quedaFiltro > 2) a.push({ nivel: 'atencao', texto: `Queda de ${c.quedaFiltro.toFixed(1)} K no filtro secador: sinal de restrição.` });
  if (perfil.inverter) a.push({ nivel: 'atencao', texto: 'Inverter: as leituras só valem em modo de resfriamento forçado (frequência fixa).' });
  if (perfil.comReservatorio) a.push({ nivel: 'atencao', texto: 'Sistema com reservatório: não carregue pelo SR. Bolha no visor sozinha não prova falta de gás.' });
  if (perfil.tAmbiente && def(l.tArRetorno)) {
    const [fria, quente] = faixaTempAmbiente(perfil.tAmbiente);
    if (l.tArRetorno < fria - 2 || l.tArRetorno > quente + 2) a.push({ nivel: 'atencao', texto: `Ar da câmara (ou de retorno) a ${l.tArRetorno.toFixed(1).replace('.', ',')} °C, fora da faixa de ${textoTempAmbiente(perfil)} deste tipo de sistema. Confira o tipo escolhido ou mude a faixa em Mais › Faixas de referência. Se a câmara ainda está baixando, espere estabilizar.` });
  }
  if (perfil.id === 'adega' && c.dtd !== null && c.dtd < 5) a.push({ nivel: 'atencao', texto: 'DTD abaixo de 5 K na adega: umidade alta, risco de mofo.' });
  return a;
}

export interface Diagnostico {
  calculos: Calculos;
  indicadores: Indicadores;
  hipoteses: Hipotese[];
  alertas: Alerta[];
  normal: boolean;
}

export function diagnosticar(perfil: Perfil, l: Leituras): Diagnostico {
  const c = calcular(l);
  const ind = indicadores(perfil, c);
  const hs = hipoteses(perfil, ind, c).filter((h) => h.pontuacao >= 0.4).slice(0, 3);
  const conhecidos = Object.values(ind).filter((x) => x !== null);
  const normal = conhecidos.length > 0 && conhecidos.every((x) => x === 'normal');
  return { calculos: c, indicadores: ind, hipoteses: normal ? [] : hs, alertas: alertas(perfil, l, c), normal };
}

/** Teste de pressão estática: diferença entre a saturação lida e a temperatura do ponto mais frio. */
export function testePressaoEstatica(fluidoId: string, leitura: number, unidade: UnidadePressao, altitude: number,
  tPontoFrio: number): { tSat: number | null; diferenca: number | null; suspeita: boolean } {
  const p = manometricaParaAbsoluta(leitura, unidade, altitude);
  const tSat = temperaturaSaturacaoDetalhada(fluidoId, p, 'bolha').t;
  const diferenca = tSat === null ? null : tSat - tPontoFrio;
  return { tSat, diferenca, suspeita: diferenca !== null && diferenca > 1.7 };
}
