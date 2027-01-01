/** O que o relatório de visita escreve, tirado do atendimento salvo. Não recalcula nada. */
import { fluido } from '../../core/saturacao';
import { sintoma as acharSintoma } from '../../core/sintomas';
import { conferencia, leituraDuvidosa } from '../../core/contestacao';
import { UNIDADES } from '../../core/unidades';
import type { Atendimento } from '../atendimentos';
import type { Cliente, Equipamento } from '../cadastro';
import { EXTRAS, OBRIGATORIOS } from '../leituras';

export interface ItemRelatorio { id: string; nome: string; grupo: 'parte' | 'grafico' }

export const ITENS: readonly ItemRelatorio[] = [
  ...([['cliente', 'Cliente e aparelho'], ['relato', 'Relato do cliente'], ['medicoes', 'Medições'], ['diagnostico', 'Diagnóstico'],
    ['conferido', 'Conferido em campo'], ['servicos', 'Serviços executados'], ['pecas', 'Peças trocadas'], ['recomendacoes', 'Recomendações'],
    ['obs', 'Observação'], ['assinaturas', 'Assinaturas']] as const).map(([id, nome]) => ({ id, nome, grupo: 'parte' as const })),
  ...([['g-vacuo', 'Vácuo'], ['g-pressoes', 'Pressões do manifold'], ['g-pincas', 'Temperaturas das pinças'], ['g-corrente', 'Corrente do compressor'],
    ['g-interna', 'Temperatura interna']] as const).map(([id, nome]) => ({ id, nome, grupo: 'grafico' as const })),
];

/** Sem escolha guardada, entra tudo menos a observação, que costuma ser anotação do técnico. */
export const marcado = (id: string, marcados: Record<string, boolean>): boolean => marcados[id] ?? id !== 'obs';

export interface DadosVisita {
  data: string;
  /** "08:10–10:05" das gravações incluídas; vazio sem gravação. */
  horario: string;
  cliente: [string, string][];
  relato: string;
  medicoes: [string, string][];
  diagnostico: { texto: string; normal: boolean } | null;
  conferido: string[];
  servicos: string[];
  pecas: string[];
  recomendacoes: string;
  observacao: string;
}

export interface ExtrasDados {
  cliente?: Cliente;
  equipamento?: Equipamento;
  nomeSistema: string;
  /** Último valor do vacuômetro nas gravações incluídas (µ). */
  vacuoFinal: number | null;
  horario: string;
}

const linhas = (t = '') => t.split('\n').map((l) => l.trim()).filter(Boolean);
const um = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function nomeFluido(id: string): string {
  try { return fluido(id).rotulo; } catch { return id; }
}

function dadosDoCliente(a: Atendimento, x: ExtrasDados): [string, string][] {
  const { cliente: c, equipamento: e } = x;
  const aparelho = [
    e?.local, e && [e.marca, e.modelo].filter(Boolean).join(' '), e?.serie && `série ${e.serie}`,
    e?.capacidade && `${e.capacidade.toLocaleString('pt-BR')} ${e.capacidadeUnidade === 'kcalh' ? 'kcal/h' : 'BTU/h'}`,
    e?.tensao, e?.cargaG && `carga ${e.cargaG.toLocaleString('pt-BR')} g`,
  ].filter(Boolean).join(' · ');
  const todas: [string, string][] = [
    ['Cliente', [c?.nome, c?.telefone].filter(Boolean).join(' · ')],
    ['Endereço', c?.endereco ?? ''],
    ['Local', e || a.local === c?.nome ? '' : a.local],
    ['Aparelho', aparelho],
    ['Sistema', [nomeFluido(a.contexto.fluido), x.nomeSistema].filter(Boolean).join(' · ')],
  ];
  return todas.filter(([, v]) => v !== '');
}

function medicoes(a: Atendimento, vacuoFinal: number | null): [string, string][] {
  const uni = UNIDADES.find((u) => u.id === a.contexto.unidade)?.rotulo ?? a.contexto.unidade;
  const curto = (r: string) => r.replace(/ \(.*?\)/g, '').replace(/, bulbo seco$/, '');
  const out: [string, string][] = [];
  for (const c of [...OBRIGATORIOS.map((o) => ({ k: o.k, rotulo: o.rotulo, unidade: o.tipo === 'p' ? uni : '°C' })), ...EXTRAS]) {
    const v = a.leituras[c.k] ?? '';
    if (v !== '') out.push([curto(c.rotulo), `${v} ${c.unidade}`]);
  }
  if (a.resumo?.sa != null) out.push([a.resumo.rotuloSA, `${um(a.resumo.sa)} K`]);
  if (a.resumo?.sr != null) out.push(['Sub-resfriamento', `${um(a.resumo.sr)} K`]);
  if (a.estatica.pressao) out.push(['Pressão parada', `${a.estatica.pressao} ${uni}`]);
  if (a.estatica.temperatura) out.push(['Ponto mais frio', `${a.estatica.temperatura} °C`]);
  if (vacuoFinal !== null) out.push(['Vácuo atingido', `${Math.round(vacuoFinal).toLocaleString('pt-BR')} µ`]);
  return out;
}

function conferido(a: Atendimento): string[] {
  const c = a.contestacao;
  if (!c) return [];
  return [
    ...c.conferencias.map((id) => conferencia(id)?.texto ?? '').filter(Boolean),
    ...Object.entries(c.duvidosas).map(([id, motivo]) => `Leitura fora da conta: ${leituraDuvidosa(id)?.nome ?? id} (${motivo})`),
    ...(c.outro?.trim() ? [c.outro.trim()] : []),
  ];
}

export function montarDados(a: Atendimento, x: ExtrasDados): DadosVisita {
  const r = a.resumo;
  return {
    data: new Date(a.criado).toLocaleDateString('pt-BR'),
    horario: x.horario,
    cliente: dadosDoCliente(a, x),
    relato: acharSintoma(a.sintoma)?.rotulo ?? '',
    medicoes: medicoes(a, x.vacuoFinal),
    diagnostico: r ? { normal: r.normal, texto: r.normal ? 'As leituras ficaram dentro das faixas.' : r.falha ? `Falha provável: ${r.falha}.` : 'Há leituras fora das faixas.' } : null,
    conferido: conferido(a),
    servicos: linhas(a.servicos),
    pecas: linhas(a.pecas),
    recomendacoes: (a.recomendacoes ?? '').trim(),
    observacao: a.obs.trim(),
  };
}

/** A visita tem o que escrever neste item? (Os gráficos vêm das séries.) */
export function temDado(id: string, d: DadosVisita): boolean {
  const tem: Record<string, boolean> = {
    cliente: d.cliente.length > 0, relato: !!d.relato, medicoes: d.medicoes.length > 0, diagnostico: !!d.diagnostico,
    conferido: d.conferido.length > 0, servicos: d.servicos.length > 0, pecas: d.pecas.length > 0,
    recomendacoes: !!d.recomendacoes, obs: !!d.observacao, assinaturas: true,
  };
  return tem[id] ?? false;
}
