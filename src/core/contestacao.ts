/**
 * Contestar as hipóteses do diagnóstico: o técnico diz o que conferiu em campo (carga na balança, condensador limpo,
 * teste do bulbo...) ou marca uma leitura como duvidosa, e o app refaz a lista de falhas, explica o porquê
 * e rebate quando o que foi marcado briga com as leituras. Tudo por regras, sem internet.
 * Lista aprovada pelo Júlio em 2026-12-08 (documento "Contestar hipóteses do diagnóstico: conferências para validar").
 */
import {
  FALHAS, alertas, calcular, hipoteses, indicadores,
  type Calculos, type Diagnostico, type Falha, type Hipotese, type Indicadores, type Leituras,
} from './diagnostico';
import type { Perfil } from './perfis';

export type Efeito = 'descarta' | 'enfraquece' | 'reforca' | 'confirma';

/** Quanto "Enfraquece" tira e "Reforça" soma na nota da falha (0 a 1). Aprovado: 30 pontos de 100. */
export const PESO_AJUSTE = 0.3;

export interface Conferencia {
  id: string;
  texto: string;
  efeitos: Partial<Record<string, Efeito>>;
  /** Conferência que diz o contrário desta: marcar uma desmarca a outra. */
  oposta?: string;
  /** Só faz sentido com válvula de expansão. */
  somenteValvula?: boolean;
  /** Não vale em sistema com reservatório de líquido (visor). */
  semReservatorio?: boolean;
}

export const CONFERENCIAS: readonly Conferencia[] = [
  { id: 'carga_balanca', texto: 'Carga feita agora na balança, com a massa da placa', efeitos: { falta: 'descarta', excesso: 'descarta' } },
  { id: 'vazamento', texto: 'Achou vazamento (óleo, espuma, detector)', efeitos: { falta: 'confirma' } },
  { id: 'visor_cheio', texto: 'Visor de líquido cheio, sem bolhas, sistema estável', efeitos: { falta: 'enfraquece' }, oposta: 'visor_bolhas', semReservatorio: true },
  { id: 'visor_bolhas', texto: 'Visor com bolhas, sistema estável', efeitos: { falta: 'reforca', restricao: 'reforca' }, oposta: 'visor_cheio', semReservatorio: true },
  { id: 'cond_limpo', texto: 'Condensador limpo, ventilador na rotação certa, sem recirculação', efeitos: { ar_cond: 'descarta', excesso: 'reforca', gnc: 'reforca' }, oposta: 'cond_sujo' },
  { id: 'cond_sujo', texto: 'Condensador sujo, ventilador parado ou fraco, ou ar quente voltando para a face', efeitos: { ar_cond: 'confirma' }, oposta: 'cond_limpo' },
  { id: 'filtro_sem_queda', texto: 'Sem queda no filtro secador nem na entrada da válvula (menos de 1 K) e sem gelo depois deles', efeitos: { restricao: 'descarta' }, oposta: 'filtro_queda' },
  { id: 'filtro_queda', texto: 'Filtro secador gelado ou suado, ou queda acima de 2 K', efeitos: { restricao: 'confirma' }, oposta: 'filtro_sem_queda' },
  { id: 'evap_ok', texto: 'Filtros de ar limpos, serpentina limpa, sem gelo, ventilador girando', efeitos: { ar_evap: 'descarta' }, oposta: 'evap_ruim' },
  { id: 'evap_ruim', texto: 'Serpentina com gelo, suja ou filtro de ar entupido', efeitos: { ar_evap: 'confirma' }, oposta: 'evap_ok' },
  { id: 'estatica_ok', texto: 'Pressão estática bate com a saturação (diferença até 1,7 K)', efeitos: { gnc: 'descarta' }, oposta: 'estatica_ruim' },
  { id: 'estatica_ruim', texto: 'Pressão estática acima da saturação em mais de 1,7 K', efeitos: { gnc: 'confirma' }, oposta: 'estatica_ok' },
  { id: 'vacuo_ok', texto: 'Vácuo abaixo de 500 mícrons antes da carga, com decaimento aprovado', efeitos: { gnc: 'enfraquece' } },
  { id: 'bulbo_calor_sobe', texto: 'Bulbo aquecido na mão: a baixa sobe rápido', efeitos: { vet_fechada: 'enfraquece' }, oposta: 'bulbo_calor_nao', somenteValvula: true },
  { id: 'bulbo_calor_nao', texto: 'Bulbo aquecido: a baixa não sobe', efeitos: { vet_fechada: 'confirma' }, oposta: 'bulbo_calor_sobe', somenteValvula: true },
  { id: 'bulbo_gelo_cai', texto: 'Bulbo em água com gelo (0 °C): a baixa cai e o SA sobe', efeitos: { vet_aberta: 'enfraquece' }, oposta: 'bulbo_gelo_nao', somenteValvula: true },
  { id: 'bulbo_gelo_nao', texto: 'Bulbo em água com gelo: a baixa não cai', efeitos: { vet_aberta: 'confirma' }, oposta: 'bulbo_gelo_cai', somenteValvula: true },
  { id: 'bulbo_preso', texto: 'Bulbo bem preso, na posição certa e isolado', efeitos: { vet_aberta: 'enfraquece' }, somenteValvula: true },
  { id: 'equaliza_rapido', texto: 'Ao desligar, alta e baixa equalizam em poucos segundos (em sistema que normalmente demora)', efeitos: { compressor: 'reforca' } },
  { id: 'compressor_ok', texto: 'Compressor testado e bombeando bem', efeitos: { compressor: 'descarta' } },
  { id: 'ambiente_ok', texto: 'Ambiente já na temperatura de trabalho, portas fechadas, sem produto quente entrando', efeitos: { carga_termica: 'descarta' }, oposta: 'porta_aberta' },
  { id: 'porta_aberta', texto: 'Porta aberta, vedação ruim ou produto quente entrando', efeitos: { carga_termica: 'confirma' }, oposta: 'ambiente_ok' },
];

/** Nota mostrada junto da conferência quando o efeito precisa de explicação. */
export const NOTA_EFEITO: Partial<Record<string, string>> = {
  bulbo_calor_sobe: 'O elemento responde. Se a falha continua com a válvula montada, veja posição e contato do bulbo, equalização entupida e orifício sujo ou errado.',
  carga_balanca: 'Vale para carga feita agora. Se a carga é antiga, um vazamento pode ter baixado a massa depois.',
};

/** O que dá para marcar como duvidoso; "pressoes" tira as pressões e tudo que depende delas (SA e SR). */
export type IdDuvidosa = 'sa' | 'sr' | 'pressoes' | 'pBaixa' | 'pAlta' | 'corrente' | 'dtAr';

export interface LeituraDuvidosa {
  id: IdDuvidosa;
  nome: string;
  motivos: string[];
  /** Indicadores que saem da conta. */
  tira: (keyof Indicadores)[];
  /** Aviso mostrado ao marcar. */
  nota?: string;
}

export const LEITURAS_DUVIDOSAS: readonly LeituraDuvidosa[] = [
  { id: 'sa', nome: 'Superaquecimento', tira: ['sa'], motivos: ['Pinça de sucção mal presa', 'Pinça sem isolamento', 'Pinça longe do compressor'] },
  { id: 'sr', nome: 'Sub-resfriamento', tira: ['sr'], motivos: ['Pinça da linha de líquido mal presa', 'Pinça no sol', 'Pinça perto do condensador'] },
  { id: 'pressoes', nome: 'Pressão de baixa e de alta', tira: ['pBaixa', 'pAlta', 'sa', 'sr'],
    motivos: ['Gás do sistema diferente do escolhido', 'Mangueira com vazamento', 'Manifold sem zerar'],
    nota: 'Sem as pressões, o superaquecimento e o sub-resfriamento também saem da conta. Se o gás é outro, troque o fluido no topo da tela: a conta volta certa.' },
  { id: 'pBaixa', nome: 'Pressão de baixa (pelo DTD)', tira: ['pBaixa'], motivos: ['Ar de retorno medido no lugar errado'] },
  { id: 'pAlta', nome: 'Pressão de alta (pelo CTOA)', tira: ['pAlta'], motivos: ['Ar externo estimado pela previsão', 'Ar externo medido no sol'] },
  { id: 'corrente', nome: 'Corrente', tira: ['corrente'], motivos: ['Corrente de placa errada', 'Alicate pegando mais de um fio'] },
  { id: 'dtAr', nome: 'Queda de temperatura do ar', tira: ['dtAr'], motivos: ['Sensor no lugar errado', 'Ar ainda estabilizando'] },
];

/** Uma fala do debate com a IA (core/debate.ts). */
export interface MensagemDebate { papel: 'tecnico' | 'ia'; texto: string; conferencias?: string[]; medir?: string | null }

/** Limites iguais aos do site (netlify/ia/debate.ts). */
export const LIMITES_DEBATE = { mensagem: 2_000, mensagens: 20 } as const;

export interface Contestacao {
  /** Ids de CONFERENCIAS marcadas. */
  conferencias: string[];
  /** Leituras marcadas como duvidosas, com o motivo escolhido. */
  duvidosas: Partial<Record<IdDuvidosa, string>>;
  /** O sistema ligou há menos de 15 minutos ou o ambiente ainda está baixando. */
  estabilizando?: boolean;
  /** Outro motivo, em texto livre (vai junto no debate com a IA). */
  outro?: string;
  /** Conversa com a IA sobre cada falha (id da falha → falas). */
  debates?: Record<string, MensagemDebate[]>;
}

export const CONTESTACAO_VAZIA: Contestacao = { conferencias: [], duvidosas: {} };

export const conferencia = (id: string) => CONFERENCIAS.find((c) => c.id === id);
export const leituraDuvidosa = (id: string) => LEITURAS_DUVIDOSAS.find((d) => d.id === id);

export function contestacaoVazia(c: Contestacao | undefined | null): boolean {
  return !c || (c.conferencias.length === 0 && Object.keys(c.duvidosas).length === 0 && !c.estabilizando && !c.outro?.trim()
    && !Object.values(c.debates ?? {}).some((m) => m.length > 0));
}

/** Lê uma conversa guardada; ignora o que não reconhece e corta no limite. */
export function lerConversa(x: unknown): MensagemDebate[] {
  if (!Array.isArray(x)) return [];
  const r: MensagemDebate[] = [];
  for (const m of x) {
    if (typeof m !== 'object' || m === null) continue;
    const { papel, texto, conferencias, medir } = m as Record<string, unknown>;
    if ((papel !== 'tecnico' && papel !== 'ia') || typeof texto !== 'string' || !texto.trim()) continue;
    const msg: MensagemDebate = { papel, texto: texto.slice(0, LIMITES_DEBATE.mensagem) };
    if (Array.isArray(conferencias)) msg.conferencias = conferencias.filter((c): c is string => typeof c === 'string' && !!conferencia(c));
    if (typeof medir === 'string' && medir.trim()) msg.medir = medir;
    r.push(msg);
  }
  return r.slice(-LIMITES_DEBATE.mensagens);
}

/** Troca a conversa de uma falha (lista vazia apaga). */
export function comDebate(c: Contestacao, falhaId: string, conversa: MensagemDebate[]): Contestacao {
  const debates = { ...(c.debates ?? {}) };
  if (conversa.length) debates[falhaId] = conversa.slice(-LIMITES_DEBATE.mensagens); else delete debates[falhaId];
  const { debates: _, ...resto } = c;
  return Object.keys(debates).length ? { ...resto, debates } : resto;
}

/** Lê uma contestação guardada; ignora o que não reconhece. */
export function lerContestacao(x: unknown): Contestacao | undefined {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return undefined;
  const o = x as Record<string, unknown>;
  const conferencias = Array.isArray(o.conferencias) ? o.conferencias.filter((id): id is string => typeof id === 'string' && !!conferencia(id)) : [];
  const duvidosas: Contestacao['duvidosas'] = {};
  if (typeof o.duvidosas === 'object' && o.duvidosas !== null) {
    for (const [k, v] of Object.entries(o.duvidosas)) if (leituraDuvidosa(k) && typeof v === 'string') duvidosas[k as IdDuvidosa] = v;
  }
  const c: Contestacao = { conferencias: [...new Set(conferencias)], duvidosas };
  if (o.estabilizando === true) c.estabilizando = true;
  if (typeof o.outro === 'string' && o.outro.trim()) c.outro = o.outro;
  if (typeof o.debates === 'object' && o.debates !== null && !Array.isArray(o.debates)) {
    const debates: Record<string, MensagemDebate[]> = {};
    for (const [f, conversa] of Object.entries(o.debates)) {
      const m = lerConversa(conversa);
      if (FALHAS.some((x) => x.id === f) && m.length) debates[f] = m;
    }
    if (Object.keys(debates).length) c.debates = debates;
  }
  return contestacaoVazia(c) ? undefined : c;
}

/** Marca ou desmarca uma conferência; marcar uma desmarca a oposta. */
export function alternarConferencia(c: Contestacao, id: string): Contestacao {
  if (c.conferencias.includes(id)) return { ...c, conferencias: c.conferencias.filter((x) => x !== id) };
  const op = conferencia(id)?.oposta;
  return { ...c, conferencias: [...c.conferencias.filter((x) => x !== op), id] };
}

/** Marca uma leitura como duvidosa (com o motivo) ou tira a marca (motivo null). */
export function marcarDuvidosa(c: Contestacao, id: IdDuvidosa, motivo: string | null): Contestacao {
  const duvidosas = { ...c.duvidosas };
  if (motivo === null) delete duvidosas[id]; else duvidosas[id] = motivo;
  return { ...c, duvidosas };
}

/** Conferências que mexem numa falha, na ordem da lista. */
export function conferenciasDaFalha(falhaId: string, perfil: Perfil): Conferencia[] {
  const valvula = perfil.expansao !== 'capilar';
  return CONFERENCIAS.filter((c) => c.efeitos[falhaId] && (!c.somenteValvula || valvula));
}

export interface Motivo { conferencia: string; texto: string; efeito: Efeito }

export interface HipoteseContestada extends Hipotese {
  /** Nota antes das conferências (a da matriz de falhas). */
  pontuacaoOriginal: number;
  confirmada: boolean;
  /** Conferências marcadas que mexeram nesta falha. */
  motivos: Motivo[];
}

export interface Descartada { falha: Falha; motivos: Motivo[] }

export interface DiagnosticoContestado extends Omit<Diagnostico, 'hipoteses'> {
  hipoteses: HipoteseContestada[];
  descartadas: Descartada[];
  /** O app rebate: o que foi marcado e briga com as leituras, ou o que sobra depois de descartar. */
  rebates: string[];
  estabilizando: boolean;
  /** Indicadores tirados da conta pelas leituras duvidosas. */
  foraDaConta: (keyof Indicadores)[];
  /** Houve alguma contestação. */
  contestado: boolean;
  /** Só medição: o motor de hipóteses não rodou (modos Instrumentação e Manual, antes de pedir o diagnóstico). */
  semDiagnostico?: boolean;
}

const NOME_INDICADOR: Record<keyof Indicadores, string> = {
  pBaixa: 'pressão de baixa', pAlta: 'pressão de alta', sa: 'superaquecimento', sr: 'sub-resfriamento', corrente: 'corrente', dtAr: 'queda de temperatura do ar',
};

const n1 = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nomeCurto = (f: Falha) => f.nome.split(' (')[0].toLowerCase();
/** Pressão, corrente e queda são femininas: "pressão de baixa baixa", "superaquecimento alto". */
const FEMININO = new Set<keyof Indicadores>(['pBaixa', 'pAlta', 'corrente', 'dtAr']);
const estado = (k: keyof Indicadores, e: string) => (FEMININO.has(k) ? e.replace(/o$/, 'a') : e);

function juntar(itens: string[]): string {
  if (itens.length <= 1) return itens.join('');
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

/** Leituras que brigam com o que foi marcado em campo. */
function rebatesDasLeituras(marcadas: Set<string>, c: Calculos, perfil: Perfil, fora: Set<keyof Indicadores>): string[] {
  const r: string[] = [];
  // Leitura marcada como duvidosa não serve para rebater.
  const vale = (...ks: (keyof Indicadores)[]) => ks.every((k) => !fora.has(k));
  if (marcadas.has('filtro_sem_queda') && c.quedaFiltro !== null && c.quedaFiltro > 2) {
    r.push(`Você marcou sem queda no filtro, mas a queda medida no filtro secador é de ${n1(c.quedaFiltro)} K. Confira as duas pinças do filtro.`);
  }
  if (marcadas.has('cond_limpo') && vale('pAlta') && c.ctoa !== null && c.ctoa > 19) {
    r.push(`Condensador limpo, mas o CTOA está em ${n1(c.ctoa)} K, muito alto: olhe não condensáveis e excesso de fluido, e confira o ar externo.`);
  }
  if (marcadas.has('visor_cheio') && vale('sr') && c.sr !== null && c.sr < 1) {
    r.push(`Visor cheio com SR de ${n1(c.sr)} K: confira a pinça da linha de líquido, ou se o visor fica depois de uma restrição.`);
  }
  if (marcadas.has('carga_balanca') && vale('sa', 'sr') && c.sr !== null && c.saTotal !== null && c.sr < 2 && c.saTotal > 12) {
    r.push(`Com a carga certa, SR de ${n1(c.sr)} K e SA de ${n1(c.saTotal)} K apontam para ${perfil.expansao === 'capilar' ? 'restrição na linha de líquido' : 'restrição na linha de líquido ou válvula de expansão fechada'}.`);
  }
  if (marcadas.has('evap_ok') && vale('dtAr') && c.dtAr !== null && perfil.dtAr && c.dtAr > perfil.dtAr[1]) {
    r.push(`Evaporador e filtros ok, mas a queda de temperatura do ar é de ${n1(c.dtAr)} K, acima da faixa: confira onde os sensores de ar estão.`);
  }
  return r;
}

/**
 * Diagnóstico com a contestação do técnico. Sem contestação, dá o mesmo resultado de diagnosticar().
 * As leituras duvidosas saem da conta; as conferências descartam, enfraquecem, reforçam ou confirmam falhas.
 */
export function diagnosticarContestado(perfil: Perfil, l: Leituras, ct?: Contestacao | null): DiagnosticoContestado {
  const c = calcular(l);
  const indOriginal = indicadores(perfil, c);
  const contestado = !contestacaoVazia(ct);
  const marcadas = new Set(ct?.conferencias ?? []);

  // Leituras duvidosas: saem da conta.
  const foraDaConta = new Set<keyof Indicadores>();
  for (const id of Object.keys(ct?.duvidosas ?? {})) for (const k of leituraDuvidosa(id)?.tira ?? []) foraDaConta.add(k);
  const ind: Indicadores = { ...indOriginal };
  for (const k of foraDaConta) ind[k] = null;

  const valvula = perfil.expansao !== 'capilar';
  const conferenciasValidas = CONFERENCIAS.filter((x) => marcadas.has(x.id)
    && (!x.somenteValvula || valvula) && !(x.semReservatorio && perfil.comReservatorio));
  const rebates: string[] = [];
  if (perfil.comReservatorio && CONFERENCIAS.some((x) => x.semReservatorio && marcadas.has(x.id))) {
    rebates.push('Sistema com reservatório: o visor sozinho não prova falta nem sobra de fluido, então ele não mexeu na lista.');
  }

  const motivosDe = (falhaId: string): Motivo[] => conferenciasValidas
    .filter((x) => x.efeitos[falhaId])
    .map((x) => ({ conferencia: x.id, texto: x.texto, efeito: x.efeitos[falhaId]! }));

  // Nota de todas as falhas possíveis, também as que ficaram abaixo do corte.
  const base = hipoteses(perfil, ind, c);
  const porId = new Map(base.map((h) => [h.falha.id, h]));
  const conhecidos = Object.values(ind).filter((x) => x !== null);
  const normal = conhecidos.length > 0 && conhecidos.every((x) => x === 'normal');

  const lista: HipoteseContestada[] = [];
  const descartadas: Descartada[] = [];
  for (const f of FALHAS) {
    if (f.somenteValvula && !valvula) continue;
    const motivos = motivosDe(f.id);
    const h = porId.get(f.id);
    const confirma = motivos.some((m) => m.efeito === 'confirma');
    const descarta = motivos.some((m) => m.efeito === 'descarta');
    if (descarta && confirma) {
      rebates.push(`Para ${nomeCurto(f)}, você marcou uma conferência que confirma e outra que descarta: confira as duas.`);
    } else if (descarta) {
      descartadas.push({ falha: f, motivos: motivos.filter((m) => m.efeito === 'descarta') });
      continue;
    }
    if (!h && !confirma) continue;
    const ajuste = motivos.reduce((s, m) => s + (m.efeito === 'reforca' ? PESO_AJUSTE : m.efeito === 'enfraquece' ? -PESO_AJUSTE : 0), 0);
    const original = h?.pontuacao ?? 0;
    lista.push({
      falha: f, combinam: h?.combinam ?? [], contrariam: h?.contrariam ?? [],
      pontuacaoOriginal: original, pontuacao: Math.max(-1, Math.min(1, original + ajuste)), confirmada: confirma, motivos,
    });
  }
  lista.sort((a, b) => Number(b.confirmada) - Number(a.confirmada) || b.pontuacao - a.pontuacao);
  const confirmadas = lista.filter((h) => h.confirmada);
  const hs = normal ? confirmadas : lista.filter((h) => h.confirmada || h.pontuacao >= 0.4).slice(0, Math.max(3, confirmadas.length));

  // O app rebate: a falha que estava no topo saiu; o que mais explica as leituras.
  if (contestado) {
    const dasLeituras = rebatesDasLeituras(marcadas, c, perfil, foraDaConta);
    const semContestar = hipoteses(perfil, indOriginal, c).filter((h) => h.pontuacao >= 0.4);
    const topo = semContestar[0];
    const saiu = topo && descartadas.find((d) => d.falha.id === topo.falha.id);
    // A carga na balança já tem o próprio rebate, mais direto.
    const jaRebatido = dasLeituras.some((r) => r.startsWith('Com a carga certa'));
    if (topo && saiu && !normal && !jaRebatido) {
      const prox = hs.filter((h) => h.falha.id !== topo.falha.id)[0];
      // Só os sinais fora do normal que a próxima falha também explica.
      const fora = topo.combinam.filter((k) => indOriginal[k] !== 'normal' && (!prox || prox.combinam.includes(k)));
      const sinais = juntar(fora.map((k) => `${NOME_INDICADOR[k]} ${estado(k, indOriginal[k]!)}`));
      rebates.push(prox
        ? `Sem ${nomeCurto(topo.falha)}, o que mais explica ${sinais || 'estas leituras'} é ${nomeCurto(prox.falha)}.`
        : `Sem ${nomeCurto(topo.falha)}, nenhuma outra falha da tabela explica ${sinais || 'estas leituras'}. Confira as leituras; a causa pode estar fora do ciclo (elétrica, controle, uso).`);
    }
    rebates.push(...dasLeituras);
  }

  return {
    calculos: c, indicadores: ind, hipoteses: hs, alertas: alertas(perfil, l, c), normal,
    descartadas, rebates, estabilizando: !!ct?.estabilizando, foraDaConta: [...foraDaConta], contestado,
  };
}

/**
 * Só as medições: SA, SR, indicadores contra as faixas e alarmes operacionais, sem rodar o motor de hipóteses
 * de falha (nem a contestação). É a conta dos modos Instrumentação e Manual (antes de o técnico pedir o diagnóstico).
 * Os números e os alarmes são exatamente os de diagnosticarContestado().
 */
export function medirSemDiagnostico(perfil: Perfil, l: Leituras): DiagnosticoContestado {
  const c = calcular(l);
  const ind = indicadores(perfil, c);
  const conhecidos = Object.values(ind).filter((x) => x !== null);
  const normal = conhecidos.length > 0 && conhecidos.every((x) => x === 'normal');
  return {
    calculos: c, indicadores: ind, hipoteses: [], alertas: alertas(perfil, l, c), normal,
    descartadas: [], rebates: [], estabilizando: false, foraDaConta: [], contestado: false, semDiagnostico: true,
  };
}

/**
 * Modo manual, depois de o técnico pedir o diagnóstico: as medições e os alarmes são sempre os de agora
 * (nunca ficam velhos); só as hipóteses, o que foi descartado e os rebates ficam como no momento do pedido.
 * As leituras marcadas como duvidosas continuam fora da conta das medições.
 */
export function comMedicaoAtual(pedido: DiagnosticoContestado, vivo: DiagnosticoContestado): DiagnosticoContestado {
  const indicadores: Indicadores = { ...vivo.indicadores };
  for (const k of pedido.foraDaConta) indicadores[k] = null;
  const conhecidos = Object.values(indicadores).filter((x) => x !== null);
  const normal = conhecidos.length > 0 && conhecidos.every((x) => x === 'normal');
  return { ...pedido, calculos: vivo.calculos, indicadores, alertas: vivo.alertas, normal };
}
