/**
 * Presets de parâmetros gerados (Consulta › Controladores › Gerar): ficam guardados no celular, ligados ou não a um
 * equipamento do cadastro, com o checklist de o que já foi programado. Chave nova; nenhuma chave antiga muda de formato.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Atalhos, Geracao, Origem } from '../core/controladores/gerador';
import { nomeAplicacao, textoValor } from '../core/controladores/gerador';
import type { Controlador } from '../core/controladores/tipos';

export const CHAVE_PRESETS = 'refrigeracao.presets.v1';

export interface LinhaPreset {
  codigo: string;
  nome: string;
  valor: number;
  /** Valor como aparece no painel (ex.: "−18 °C", "0 · Resistência elétrica"). */
  texto: string;
  origem: Origem;
  justificativa: string;
  ajuste?: string;
}

export interface PresetParametros {
  id: string;
  /** Equipamento do cadastro; null = preset solto (só no histórico de presets). */
  equipamentoId: string | null;
  controladorId: string;
  /** Marca e modelo, guardados para aparecer mesmo se o modelo sair do catálogo. */
  controlador: string;
  aplicacao: string;
  /** O que o técnico escreveu e os atalhos marcados, para gerar de novo. */
  texto: string;
  atalhos: Atalhos;
  linhas: LinhaPreset[];
  /** Códigos já programados no painel. */
  marcados: string[];
  avisos: string[];
  criado: string;
  atualizado: string;
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');
const textos = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);
const ORIGENS: readonly Origem[] = ['informado', 'calculado', 'assumido'];

function linha(x: unknown): LinhaPreset | null {
  if (!objeto(x) || typeof x.codigo !== 'string' || typeof x.valor !== 'number' || !Number.isFinite(x.valor)) return null;
  return {
    codigo: x.codigo, nome: texto(x.nome), valor: x.valor, texto: texto(x.texto) || String(x.valor),
    origem: ORIGENS.includes(x.origem as Origem) ? (x.origem as Origem) : 'assumido',
    justificativa: texto(x.justificativa), ...(typeof x.ajuste === 'string' && x.ajuste ? { ajuste: x.ajuste } : {}),
  };
}

function atalhos(x: unknown): Atalhos {
  if (!objeto(x)) return {};
  const a: Atalhos = {};
  if (typeof x.aplicacao === 'string') a.aplicacao = x.aplicacao as Atalhos['aplicacao'];
  if (typeof x.degelo === 'string') a.degelo = x.degelo as Atalhos['degelo'];
  if (x.sensores === 1 || x.sensores === 2) a.sensores = x.sensores;
  return a;
}

function preset(x: unknown): PresetParametros | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id || typeof x.controladorId !== 'string') return null;
  const linhas = Array.isArray(x.linhas) ? x.linhas.map(linha).filter((l): l is LinhaPreset => l !== null) : [];
  const criado = texto(x.criado);
  return {
    id: x.id, equipamentoId: typeof x.equipamentoId === 'string' && x.equipamentoId ? x.equipamentoId : null,
    controladorId: x.controladorId, controlador: texto(x.controlador), aplicacao: texto(x.aplicacao),
    texto: texto(x.texto), atalhos: atalhos(x.atalhos), linhas,
    marcados: textos(x.marcados).filter((c) => linhas.some((l) => l.codigo === c)),
    avisos: textos(x.avisos), criado, atualizado: texto(x.atualizado) || criado,
  };
}

/** Lê a lista guardada; ignora o que não for preset. */
export function lerPresets(s: string | null): PresetParametros[] {
  let x: unknown = null;
  try { x = s ? JSON.parse(s) : null; } catch { x = null; }
  return Array.isArray(x) ? x.map(preset).filter((p): p is PresetParametros => p !== null) : [];
}

/** Junta duas listas (ex.: cópia de outro celular): em cada preset fica a versão mais nova. */
export function mesclarPresets(atual: readonly PresetParametros[], vindos: readonly PresetParametros[]): PresetParametros[] {
  const m = new Map(atual.map((p) => [p.id, p]));
  for (const v of vindos) {
    const a = m.get(v.id);
    if (!a || v.atualizado > a.atualizado) m.set(v.id, v);
  }
  return [...m.values()].sort((a, b) => b.criado.localeCompare(a.criado));
}

/** Monta o preset a partir de uma geração. */
export function montarPreset(g: Geracao, c: Controlador, d: {
  id: string; equipamentoId: string | null; texto: string; atalhos: Atalhos; marcados: readonly string[]; agora: string;
}): PresetParametros {
  return {
    id: d.id, equipamentoId: d.equipamentoId, controladorId: c.id, controlador: `${c.marca} ${c.modelo}`,
    aplicacao: nomeAplicacao(g.aplicacao), texto: d.texto.trim(), atalhos: { ...d.atalhos },
    linhas: g.linhas.map((l) => ({
      codigo: l.codigo, nome: l.nome, valor: l.valor, texto: textoValor(l), origem: l.origem, justificativa: l.justificativa,
      ...(l.ajuste ? { ajuste: l.ajuste } : {}),
    })),
    marcados: d.marcados.filter((m) => g.linhas.some((l) => l.codigo === m)),
    avisos: g.avisos.map((a) => a.texto), criado: d.agora, atualizado: d.agora,
  };
}

/** Presets de um equipamento, do mais novo para o mais antigo. */
export function presetsDoEquipamento(lista: readonly PresetParametros[], equipamentoId: string): PresetParametros[] {
  return lista.filter((p) => p.equipamentoId === equipamentoId).sort((a, b) => b.criado.localeCompare(a.criado));
}

/** Marca ou desmarca um código programado. */
export function alternarMarcado(p: PresetParametros, codigo: string, agora: string): PresetParametros {
  const marcados = p.marcados.includes(codigo) ? p.marcados.filter((c) => c !== codigo) : [...p.marcados, codigo];
  return { ...p, marcados, atualizado: agora };
}

function ler(): string | null {
  try { return localStorage.getItem(CHAVE_PRESETS); } catch { return null; }
}

/** Presets guardados no celular. */
export function usePresets(): [PresetParametros[], (f: (l: PresetParametros[]) => PresetParametros[]) => void] {
  const [l, setL] = useState<PresetParametros[]>(() => lerPresets(ler()));
  const [mudou, setMudou] = useState(false);
  useEffect(() => {
    if (!mudou) return;
    try { localStorage.setItem(CHAVE_PRESETS, JSON.stringify(l)); } catch { /* sem armazenamento: vale só até fechar */ }
  }, [l]);
  return [l, (f) => { setMudou(true); setL(f); }];
}
