/**
 * Cópia dos dados do app (configuração, faixas, preferências, tema): tudo o que fica guardado
 * no celular com chave "refrigeracao.". Só lê e grava as mesmas chaves, sem mudar o formato delas.
 */
import { CHAVE_ANDAMENTO, CHAVE_LISTA, lerLista, mesclar } from './atendimentos';
import { CHAVE_AGENDA, lerAgenda, mesclarAgenda } from './agenda';
import { CHAVE_CADASTRO, lerCadastro, mesclarCadastro } from './cadastro';
import { CHAVE_RELATOS, lerRelatos, mesclarRelatos } from './relatos';
import { CHAVE_PRESETS, lerPresets, mesclarPresets } from './presets';

const PREFIXO = 'refrigeracao.';
const MARCA = 'refrigeracao-backup';

export interface Backup {
  tipo: typeof MARCA;
  criado: string;
  dados: Record<string, string>;
}

interface Armazenamento {
  readonly length: number;
  key(i: number): string | null;
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export function montarBackup(arm: Armazenamento, agora = new Date()): Backup {
  const dados: Record<string, string> = {};
  for (let i = 0; i < arm.length; i++) {
    const k = arm.key(i);
    if (!k?.startsWith(PREFIXO)) continue;
    const v = arm.getItem(k);
    if (v !== null) dados[k] = v;
  }
  return { tipo: MARCA, criado: agora.toISOString(), dados };
}

/** Lê o texto de um backup; devolve null se não for um backup deste app. */
export function lerBackup(texto: string): Backup | null {
  let x: unknown;
  try { x = JSON.parse(texto); } catch { return null; }
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Record<string, unknown>;
  if (o.tipo !== MARCA || typeof o.dados !== 'object' || o.dados === null) return null;
  const dados: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.dados as Record<string, unknown>)) {
    if (!k.startsWith(PREFIXO) || typeof v !== 'string') continue;
    dados[k] = v;
  }
  if (Object.keys(dados).length === 0) return null;
  return { tipo: MARCA, criado: typeof o.criado === 'string' ? o.criado : '', dados };
}

/**
 * Grava a cópia no celular. Os atendimentos salvos, o cadastro de clientes e equipamentos, os presets de parâmetros e as visitas da agenda se JUNTAM aos que já existem (para passar de um celular
 * para outro sem perder nada), e o atendimento em andamento deste celular não é trocado.
 */
export function restaurarBackup(arm: Armazenamento, b: Backup): number {
  const chaves = Object.keys(b.dados).filter((k) => k !== CHAVE_ANDAMENTO);
  for (const k of chaves) {
    if (k === CHAVE_LISTA) arm.setItem(k, JSON.stringify(mesclar(lerLista(arm.getItem(k)), lerLista(b.dados[k]))));
    else if (k === CHAVE_CADASTRO) arm.setItem(k, JSON.stringify(mesclarCadastro(lerCadastro(arm.getItem(k)), lerCadastro(b.dados[k]))));
    else if (k === CHAVE_RELATOS) arm.setItem(k, JSON.stringify(mesclarRelatos(lerRelatos(arm.getItem(k)), lerRelatos(b.dados[k]))));
    else if (k === CHAVE_PRESETS) arm.setItem(k, JSON.stringify(mesclarPresets(lerPresets(arm.getItem(k)), lerPresets(b.dados[k]))));
    else if (k === CHAVE_AGENDA) arm.setItem(k, JSON.stringify(mesclarAgenda(lerAgenda(arm.getItem(k)), lerAgenda(b.dados[k]))));
    else arm.setItem(k, b.dados[k]);
  }
  return chaves.length;
}

export function nomeDoArquivo(agora = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `refrigeracao-dados-${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}.json`;
}
