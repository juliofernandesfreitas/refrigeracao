/**
 * Debate de uma hipótese com a IA: monta o contexto que vai junto da conversa (sistema, leituras, contas,
 * faixas, hipóteses, o que o técnico conferiu) e guarda a conversa dentro da contestação.
 * A IA só sugere; quem mexe na lista continua sendo as conferências (core/contestacao.ts).
 */
import type { Falha, Indicadores, Leituras } from './diagnostico';
import { COMPRESSORES, nomePerfil, type Faixa, type Perfil } from './perfis';
import { fluido as dadosFluido } from './saturacao';
import { UNIDADES } from './unidades';
import { CABECALHO_INDICE_IA, hipoteseParaIa } from './indiceHeuristico';
import {
  CONFERENCIAS, LIMITES_DEBATE, conferencia, leituraDuvidosa, type Contestacao, type DiagnosticoContestado, type MensagemDebate,
} from './contestacao';

export { LIMITES_DEBATE, type MensagemDebate };

const n1 = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v)
  ? v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '—');
const faixa = (f: Faixa | null | undefined) => (f ? `${n1(f[0])} a ${n1(f[1])}` : '—');

const NOME: Record<keyof Indicadores, string> = {
  pBaixa: 'pressão de baixa (pelo DTD)', pAlta: 'pressão de alta (pelo CTOA)', sa: 'superaquecimento', sr: 'sub-resfriamento',
  corrente: 'corrente', dtAr: 'queda de temperatura do ar',
};

const EXTRAS: [keyof Leituras, string, string][] = [
  ['tSaidaEvap', 'Saída do evaporador', '°C'], ['tDescarga', 'Descarga', '°C'], ['tArRetorno', 'Ar de retorno/câmara', '°C'],
  ['tbuRetorno', 'Ar de retorno, bulbo úmido', '°C'], ['tArInsuflamento', 'Ar de insuflamento', '°C'],
  ['tArCondensador', 'Ar de entrada do condensador', '°C'], ['corrente', 'Corrente do compressor', 'A'],
  ['correnteNominal', 'Corrente de placa', 'A'], ['tFiltroEntrada', 'Entrada do filtro secador', '°C'], ['tFiltroSaida', 'Saída do filtro secador', '°C'],
];

interface Entrada {
  perfil: Perfil;
  l: Leituras;
  d: DiagnosticoContestado;
  ct: Contestacao | null | undefined;
  falha: Falha;
  /** O que o cliente relatou, se o técnico começou por ele. */
  relato?: string;
  /** O ar externo veio da previsão do tempo, não de medição. */
  arEstimado?: boolean;
}

/** Texto com tudo que a IA precisa saber do atendimento. Só dados; as regras ficam no site. */
export function contextoDoDebate({ perfil, l, d, ct, falha, relato, arEstimado }: Entrada): string {
  const c = d.calculos;
  const uni = UNIDADES.find((u) => u.id === l.unidade)?.rotulo ?? l.unidade;
  let nomeFluido = l.fluido;
  try { nomeFluido = dadosFluido(l.fluido).rotulo; } catch { /* fica o id */ }
  const linhas: string[] = [];
  linhas.push(`Sistema: ${nomePerfil(perfil)}. Expansão: ${perfil.expansao === 'capilar' ? 'capilar ou orifício' : perfil.expansao === 'vet' ? 'VET' : 'válvula eletrônica'}.${perfil.comReservatorio ? ' Com reservatório de líquido.' : ''}${perfil.inverter ? ' Inverter.' : ''}`);
  linhas.push(`Fluido: ${nomeFluido}. Compressor: ${COMPRESSORES.find((x) => x.id === l.compressor)?.nome ?? l.compressor}. Altitude: ${Math.round(l.altitude)} m.`);
  if (relato) linhas.push(`Relato do cliente: ${relato}.`);

  linhas.push('', 'Leituras:');
  linhas.push(`- Pressão de baixa ${n1(l.pBaixa)} ${uni} (evaporação ${n1(c.tEvap)} °C), temperatura na sucção ${n1(l.tSuccao)} °C`);
  linhas.push(`- Pressão de alta ${n1(l.pAlta)} ${uni} (condensação ${n1(c.tCondBolha)} °C), temperatura da linha de líquido ${n1(l.tLiquido)} °C`);
  for (const [k, rotulo, u] of EXTRAS) {
    const v = l[k];
    if (typeof v === 'number' && Number.isFinite(v)) linhas.push(`- ${rotulo} ${n1(v)} ${u}${k === 'tArCondensador' && arEstimado ? ' (estimado pela previsão do tempo)' : ''}`);
  }

  linhas.push('', 'Calculado pelo app (K):');
  const calc: [string, number | null][] = [
    ['SA total', c.saTotal], ['SA do evaporador', c.saEvap], ['SR', c.sr], ['CTOA', c.ctoa], ['DTD', c.dtd],
    ['Queda do ar', c.dtAr], ['Queda no filtro', c.quedaFiltro], ['SA de descarga', c.saDescarga], ['SA alvo (capilar)', c.saAlvo],
  ];
  linhas.push(calc.filter(([, v]) => v !== null).map(([n, v]) => `${n} ${n1(v)}`).join('; ') + '.');
  if (c.correnteRel !== null) linhas.push(`Corrente: ${Math.round(c.correnteRel * 100)}% da placa.`);
  linhas.push(`Faixas do tipo de sistema: SA total ${faixa(perfil.saTotal)}, SA evaporador ${faixa(perfil.saEvap)}, SR ${faixa(perfil.sr)}, DTD ${faixa(perfil.dtd)}, CTOA ${faixa(perfil.ctoa)}, queda do ar ${faixa(perfil.dtAr)}.`);

  const ind = (Object.keys(d.indicadores) as (keyof Indicadores)[]).filter((k) => d.indicadores[k] !== null);
  if (ind.length) linhas.push(`Indicadores: ${ind.map((k) => `${NOME[k]} ${d.indicadores[k]}`).join('; ')}.`);
  if (d.alertas.length) linhas.push(`Alertas: ${d.alertas.map((a) => a.texto).join(' ')}`);

  linhas.push('', CABECALHO_INDICE_IA);
  if (d.hipoteses.length === 0) linhas.push(d.normal ? '- Leituras dentro das faixas.' : '- Nenhuma falha da matriz explica.');
  d.hipoteses.forEach((h, i) => {
    const partes = [hipoteseParaIa(i + 1, h.falha.nome, h.pontuacao, h.confirmada)];
    if (h.combinam.length) partes.push(`combina: ${h.combinam.map((k) => NOME[k]).join(', ')}`);
    if (h.contrariam.length) partes.push(`não combina: ${h.contrariam.map((k) => NOME[k]).join(', ')}`);
    linhas.push(`- ${partes.join('; ')}`);
  });
  if (d.descartadas.length) linhas.push(`Descartadas pelo técnico: ${d.descartadas.map((x) => `${x.falha.nome} (${x.motivos.map((m) => m.texto).join('; ')})`).join('. ')}.`);
  const marcadas = (ct?.conferencias ?? []).map((id) => conferencia(id)?.texto).filter(Boolean);
  if (marcadas.length) linhas.push(`O técnico já conferiu: ${marcadas.join('; ')}.`);
  const duvidosas = Object.entries(ct?.duvidosas ?? {}).map(([id, m]) => `${leituraDuvidosa(id)?.nome ?? id} (${m})`);
  if (duvidosas.length) linhas.push(`Leituras que o técnico acha duvidosas (fora da conta): ${duvidosas.join('; ')}.`);
  if (ct?.estabilizando) linhas.push('O sistema ainda está estabilizando (ligou há menos de 15 minutos ou o ambiente está baixando).');
  if (ct?.outro?.trim()) linhas.push(`Anotação do técnico: ${ct.outro.trim()}`);

  linhas.push('', `Hipótese em debate: ${falha.nome}.`, `Como o app manda confirmar: ${falha.confirmar}`);
  linhas.push('', 'Conferências do app (id: texto):');
  for (const x of CONFERENCIAS) if (!x.somenteValvula || perfil.expansao !== 'capilar') linhas.push(`- ${x.id}: ${x.texto}`);
  return linhas.join('\n');
}

/** Conferências que a IA disse que o técnico já afirmou e que ainda não estão marcadas. */
export function sugestoesValidas(ids: readonly string[] | undefined, ct: Contestacao | null | undefined, perfil: Perfil): string[] {
  const marcadas = new Set(ct?.conferencias ?? []);
  return [...new Set(ids ?? [])].filter((id) => {
    const c = conferencia(id);
    return c && !marcadas.has(id) && (!c.somenteValvula || perfil.expansao !== 'capilar');
  });
}

/** O que vai ao site: só papel e texto, alternando a partir do técnico (respostas com erro não entram). */
export function mensagensParaEnviar(conversa: readonly MensagemDebate[]): { papel: 'tecnico' | 'ia'; texto: string }[] {
  const r: { papel: 'tecnico' | 'ia'; texto: string }[] = [];
  for (const m of conversa) {
    const esperado = r.length % 2 === 0 ? 'tecnico' : 'ia';
    if (m.papel !== esperado) {
      // Duas falas seguidas do técnico (a resposta anterior falhou): junta numa só.
      if (m.papel === 'tecnico' && r.length) { r[r.length - 1].texto = `${r[r.length - 1].texto}\n${m.texto}`.slice(0, LIMITES_DEBATE.mensagem); }
      continue;
    }
    r.push({ papel: m.papel, texto: m.texto });
  }
  // Mantém as últimas falas dentro do limite, começando no técnico.
  let fim = r.slice(-LIMITES_DEBATE.mensagens);
  if (fim[0]?.papel === 'ia') fim = fim.slice(1);
  return fim;
}
