/**
 * Atendimentos salvos no celular: as leituras de um serviço (Diagnóstico e Estática), o local e o resultado daquela hora.
 * Também guarda o atendimento em andamento, para as leituras não sumirem quando o app fecha.
 * Chaves novas; nenhuma chave antiga muda de formato.
 */
import { useEffect, useState } from 'preact/hooks';
import { fluido } from '../core/saturacao';
import { UNIDADES } from '../core/unidades';
import { fmt, lerNumero } from './campos';
import { sintoma as acharSintoma } from '../core/sintomas';
import { EXTRAS, OBRIGATORIOS, type Campos, type Contexto } from './leituras';
import type { RetratoVisita } from '../core/historico';
import { conferencia, leituraDuvidosa, lerContestacao, type Contestacao } from '../core/contestacao';

export const CHAVE_LISTA = 'refrigeracao.atendimentos.v1';
export const CHAVE_ANDAMENTO = 'refrigeracao.andamento.v1';

export interface Estatica { pressao: string; temperatura: string }

export interface ResumoDiagnostico {
  sa: number | null;
  rotuloSA: string;
  sr: number | null;
  /** Falha mais provável; null quando está normal ou não deu para apontar. */
  falha: string | null;
  normal: boolean;
}

export interface ResumoEstatica { tSat: number | null; diferenca: number | null; suspeita: boolean }

export interface Atendimento {
  id: string;
  criado: string;
  atualizado: string;
  local: string;
  obs: string;
  contexto: Contexto;
  /** Exatamente o que foi digitado no Diagnóstico. */
  leituras: Campos;
  estatica: Estatica;
  resumo: ResumoDiagnostico | null;
  resumoEstatica: ResumoEstatica | null;
  /** O que o cliente relatou (id do sintoma), quando o técnico começou por ele. */
  sintoma?: string;
  /** Equipamento do cadastro (src/ui/cadastro.ts) a que este atendimento pertence: forma o histórico do aparelho. */
  equipamentoId?: string;
  /** O que o técnico contestou nas hipóteses (conferências de campo e leituras duvidosas). */
  contestacao?: Contestacao;
  /** Cliente da visita quando não há aparelho. */
  clienteId?: string;
  /** Texto do relatório da visita. */
  servicos?: string;
  pecas?: string;
  recomendacoes?: string;
  /** Gravações dos instrumentos feitas nesta visita. */
  gravacoes?: string[];
  /** Temperatura interna anotada à mão sem gravação: [hora (ms), °C]. */
  temperaturas?: [number, number][];
  /** O que o técnico marcou ou desmarcou para o relatório (o que não está aqui segue o padrão). */
  relatorio?: { marcados: Record<string, boolean> };
}

/** O que está na tela agora; `atendimentoId` diz qual atendimento salvo está sendo continuado. */
export interface Andamento {
  leituras: Campos;
  estatica: Estatica;
  atendimentoId: string | null;
  /** O que o cliente relatou (id do sintoma), escolhido no topo do Diagnóstico. */
  sintoma?: string;
  /** Equipamento do cadastro em que o técnico está trabalhando; o que for salvo entra no histórico dele. */
  equipamentoId?: string;
  /** O que o técnico contestou nas hipóteses do Diagnóstico; vale até limpar as leituras. */
  contestacao?: Contestacao;
}

export const ESTATICA_VAZIA: Estatica = { pressao: '', temperatura: '' };
export const ANDAMENTO_VAZIO: Andamento = { leituras: {}, estatica: ESTATICA_VAZIA, atendimentoId: null };

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');

function campos(x: unknown): Campos {
  const c: Campos = {};
  if (objeto(x)) for (const [k, v] of Object.entries(x)) if (typeof v === 'string') c[k] = v;
  return c;
}

function estatica(x: unknown): Estatica {
  return objeto(x) ? { pressao: texto(x.pressao), temperatura: texto(x.temperatura) } : ESTATICA_VAZIA;
}

function json(s: string | null): unknown {
  if (!s) return null;
  try { return JSON.parse(s); } catch { return null; }
}

function atendimento(x: unknown): Atendimento | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id || !objeto(x.contexto)) return null;
  const c = x.contexto;
  return {
    id: x.id,
    criado: texto(x.criado),
    atualizado: texto(x.atualizado) || texto(x.criado),
    local: texto(x.local),
    obs: texto(x.obs),
    contexto: {
      fluido: texto(c.fluido), perfil: texto(c.perfil), compressor: texto(c.compressor) as Contexto['compressor'],
      unidade: (texto(c.unidade) || 'psig') as Contexto['unidade'], altitude: texto(c.altitude),
    },
    leituras: campos(x.leituras),
    estatica: estatica(x.estatica),
    resumo: objeto(x.resumo) ? (x.resumo as unknown as ResumoDiagnostico) : null,
    resumoEstatica: objeto(x.resumoEstatica) ? (x.resumoEstatica as unknown as ResumoEstatica) : null,
    ...(acharSintoma(texto(x.sintoma)) ? { sintoma: texto(x.sintoma) } : {}),
    ...(texto(x.equipamentoId) ? { equipamentoId: texto(x.equipamentoId) } : {}),
    ...contestacaoDe(x.contestacao),
    ...doRelatorio(x),
  };
}

function doRelatorio(x: Record<string, unknown>): Partial<Atendimento> {
  const r: Partial<Atendimento> = {};
  if (texto(x.clienteId)) r.clienteId = texto(x.clienteId);
  for (const k of ['servicos', 'pecas', 'recomendacoes'] as const) if (texto(x[k])) r[k] = texto(x[k]);
  if (Array.isArray(x.gravacoes)) r.gravacoes = x.gravacoes.filter((i): i is string => typeof i === 'string');
  if (Array.isArray(x.temperaturas)) r.temperaturas = x.temperaturas.filter((p): p is [number, number] => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number');
  if (objeto(x.relatorio) && objeto(x.relatorio.marcados)) {
    r.relatorio = { marcados: Object.fromEntries(Object.entries(x.relatorio.marcados).filter((e): e is [string, boolean] => typeof e[1] === 'boolean')) };
  }
  return r;
}

function contestacaoDe(x: unknown): { contestacao?: Contestacao } {
  const c = lerContestacao(x);
  return c ? { contestacao: c } : {};
}

const maisNovoPrimeiro = (a: Atendimento, b: Atendimento) => (a.atualizado < b.atualizado ? 1 : a.atualizado > b.atualizado ? -1 : 0);

/** Lê a lista guardada; ignora o que não for um atendimento. */
export function lerLista(s: string | null): Atendimento[] {
  const x = json(s);
  if (!Array.isArray(x)) return [];
  return x.map(atendimento).filter((a): a is Atendimento => a !== null).sort(maisNovoPrimeiro);
}

export function lerAndamento(s: string | null): Andamento {
  const x = json(s);
  if (!objeto(x)) return ANDAMENTO_VAZIO;
  return {
    leituras: campos(x.leituras), estatica: estatica(x.estatica), atendimentoId: typeof x.atendimentoId === 'string' ? x.atendimentoId : null,
    ...(acharSintoma(texto(x.sintoma)) ? { sintoma: texto(x.sintoma) } : {}),
    ...(texto(x.equipamentoId) ? { equipamentoId: texto(x.equipamentoId) } : {}),
    ...contestacaoDe(x.contestacao),
  };
}

export function andamentoVazio(a: Andamento): boolean {
  return Object.values(a.leituras).every((v) => v === '') && !a.estatica.pressao && !a.estatica.temperatura && !a.sintoma;
}

/** Acrescenta ou troca (pelo id) um atendimento; a lista fica do mais novo para o mais antigo. */
export function guardar(lista: readonly Atendimento[], a: Atendimento): Atendimento[] {
  return [a, ...lista.filter((x) => x.id !== a.id)].sort(maisNovoPrimeiro);
}

export function apagar(lista: readonly Atendimento[], id: string): Atendimento[] {
  return lista.filter((x) => x.id !== id);
}

/** Junta duas listas (ex.: a cópia de dados vinda de outro celular): no mesmo atendimento, fica a versão mais nova. */
export function mesclar(atual: readonly Atendimento[], vindos: readonly Atendimento[]): Atendimento[] {
  const m = new Map(atual.map((a) => [a.id, a]));
  for (const v of vindos) {
    const a = m.get(v.id);
    if (!a || v.atualizado > a.atualizado) m.set(v.id, v);
  }
  return [...m.values()].sort(maisNovoPrimeiro);
}

/** Os atendimentos de um aparelho, do mais antigo para o mais novo (a ordem da linha do tempo). */
export function atendimentosDoEquipamento(lista: readonly Atendimento[], equipamentoId: string): Atendimento[] {
  return lista.filter((a) => a.equipamentoId === equipamentoId).sort((a, b) => (a.criado < b.criado ? -1 : a.criado > b.criado ? 1 : 0));
}

/**
 * Retrato de uma visita para comparar (deltas e tendências). Serve para um atendimento salvo e também para as leituras
 * que ainda estão na tela (`resumo` = o resultado delas, se já deu para calcular).
 */
export function retratoDaVisita(data: string, ctx: Contexto, leituras: Campos, resumo: ResumoDiagnostico | null): RetratoVisita {
  const num = (k: string) => lerNumero(leituras[k] ?? '') ?? null;
  return {
    data, unidade: ctx.unidade, fluido: nomeFluido(ctx.fluido),
    pBaixa: num('pBaixa'), pAlta: num('pAlta'), tSuccao: num('tSuccao'), tLiquido: num('tLiquido'), corrente: num('corrente'),
    sa: resumo?.sa ?? null, sr: resumo?.sr ?? null, falha: resumo?.falha ?? null, normal: resumo ? resumo.normal : null,
  };
}

export const retratoDoAtendimento = (a: Atendimento): RetratoVisita => retratoDaVisita(a.criado, a.contexto, a.leituras, a.resumo);

export function novoId(agora = new Date()): string {
  return `${agora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function dataHora(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function nomeFluido(id: string): string {
  try { return fluido(id).rotulo; } catch { return id; }
}

function rotuloUnidade(u: string): string {
  return UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
}

/** Quantas leituras foram preenchidas (Diagnóstico + Estática). */
export function contarLeituras(a: Pick<Atendimento, 'leituras' | 'estatica'>): number {
  return Object.values(a.leituras).filter((v) => v !== '').length + (a.estatica.pressao ? 1 : 0) + (a.estatica.temperatura ? 1 : 0);
}

/** Texto para mandar por WhatsApp ou guardar numa nota. `nomeSistema` é o nome do tipo de sistema (perfil). */
export function textoDoAtendimento(a: Atendimento, nomeSistema: string): string {
  const uni = rotuloUnidade(a.contexto.unidade);
  const linhas: string[] = [];
  linhas.push(`*Atendimento${a.local ? `: ${a.local}` : ''}*`);
  linhas.push(dataHora(a.atualizado || a.criado));
  linhas.push(`${nomeFluido(a.contexto.fluido)} · ${nomeSistema} · altitude ${a.contexto.altitude || '0'} m`);
  const relato = acharSintoma(a.sintoma);
  if (relato) linhas.push(`Relato do cliente: ${relato.rotulo.toLowerCase()}`);
  if (a.resumo) {
    linhas.push('', '*Resultado*');
    linhas.push(`${a.resumo.rotuloSA}: ${fmt(a.resumo.sa)} K`);
    linhas.push(`Sub-resfriamento: ${fmt(a.resumo.sr)} K`);
    linhas.push(a.resumo.normal ? 'Tudo dentro das faixas' : `Falha provável: ${a.resumo.falha ?? 'não deu para apontar'}`);
  }
  const ct = a.contestacao;
  if (ct) {
    const conferidas = ct.conferencias.map((id) => conferencia(id)?.texto).filter(Boolean);
    const duvidosas = Object.entries(ct.duvidosas).map(([id, motivo]) => `${leituraDuvidosa(id)?.nome ?? id} (${motivo})`);
    if (conferidas.length || duvidosas.length || ct.outro?.trim()) linhas.push('', '*Conferido em campo*');
    for (const t of conferidas) linhas.push(`- ${t}`);
    if (duvidosas.length) linhas.push(`Leituras fora da conta: ${duvidosas.join('; ')}`);
    if (ct.outro?.trim()) linhas.push(`Outro motivo: ${ct.outro.trim()}`);
  }
  const lidas = [
    ...OBRIGATORIOS.map((o) => ({ k: o.k, rotulo: o.rotulo, unidade: o.tipo === 'p' ? uni : '°C' })),
    ...EXTRAS,
  ].filter((e) => (a.leituras[e.k] ?? '') !== '');
  if (lidas.length > 0) {
    linhas.push('', '*Leituras*');
    for (const e of lidas) linhas.push(`${e.rotulo}: ${a.leituras[e.k]} ${e.unidade}`);
  }
  if (a.estatica.pressao || a.estatica.temperatura) {
    linhas.push('', '*Pressão estática*');
    if (a.estatica.pressao) linhas.push(`Pressão parada: ${a.estatica.pressao} ${uni}`);
    if (a.estatica.temperatura) linhas.push(`Ponto mais frio: ${a.estatica.temperatura} °C`);
    const r = a.resumoEstatica;
    if (r && r.diferenca !== null) {
      linhas.push(`Saturação ${fmt(r.tSat)} °C, diferença ${fmt(r.diferenca)} K${r.suspeita ? ' (suspeita de não condensáveis ou fluido errado)' : ''}`);
    }
  }
  for (const [titulo, t] of [['Serviços executados', a.servicos], ['Peças trocadas', a.pecas], ['Recomendações', a.recomendacoes]]) {
    if (t?.trim()) linhas.push('', `*${titulo}*`, t.trim());
  }
  if (a.obs.trim()) linhas.push('', '*Observação*', a.obs.trim());
  return linhas.join('\n');
}

/* ---------- Guardar no celular ---------- */

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}
function gravar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); } catch { /* sem armazenamento: vale só até fechar */ }
}

/** O que está na tela agora (leituras do Diagnóstico e da Estática); continua depois de fechar o app. */
export function useAndamento(): [Andamento, (f: (a: Andamento) => Andamento) => void] {
  const [a, setA] = useState<Andamento>(() => lerAndamento(ler(CHAVE_ANDAMENTO)));
  useEffect(() => { gravar(CHAVE_ANDAMENTO, JSON.stringify(a)); }, [a]);
  return [a, setA];
}

export function useListaAtendimentos(): [Atendimento[], (f: (l: Atendimento[]) => Atendimento[]) => void] {
  const [l, setL] = useState<Atendimento[]>(() => lerLista(ler(CHAVE_LISTA)));
  const [mudou, setMudou] = useState(false);
  useEffect(() => { if (mudou) gravar(CHAVE_LISTA, JSON.stringify(l)); }, [l]);
  return [l, (f) => { setMudou(true); setL(f); }];
}
