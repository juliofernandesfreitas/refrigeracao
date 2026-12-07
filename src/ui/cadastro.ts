/**
 * Cadastro de clientes e equipamentos (aparelhos). Cada atendimento salvo aponta para um equipamento (`equipamentoId`),
 * e cada equipamento aponta para um cliente (`clienteId`): é o histórico do aparelho. Chave nova; nenhuma chave antiga muda de formato.
 */
import { useEffect, useState } from 'preact/hooks';

export const CHAVE_CADASTRO = 'refrigeracao.cadastro.v1';

export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  endereco: string;
  criado: string;
  atualizado: string;
}

export interface Equipamento {
  id: string;
  /** Cliente dono do aparelho; null quando o aparelho foi cadastrado sem cliente. */
  clienteId: string | null;
  /** Local ou ambiente (ex.: Sala 2, Câmara de congelados). */
  local: string;
  marca: string;
  modelo: string;
  /** Número de série, tag de patrimônio ou o texto do QR Code da etiqueta. */
  serie: string;
  /** Tipo de sistema (id do perfil). */
  perfil: string;
  /** Fluido refrigerante (id). */
  fluido: string;
  criado: string;
  atualizado: string;
}

export interface Cadastro {
  clientes: Cliente[];
  equipamentos: Equipamento[];
}

export const CADASTRO_VAZIO: Cadastro = { clientes: [], equipamentos: [] };

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');

function cliente(x: unknown): Cliente | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id) return null;
  const criado = texto(x.criado);
  return { id: x.id, nome: texto(x.nome), telefone: texto(x.telefone), endereco: texto(x.endereco), criado, atualizado: texto(x.atualizado) || criado };
}

function equipamento(x: unknown): Equipamento | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id) return null;
  const criado = texto(x.criado);
  return {
    id: x.id,
    clienteId: typeof x.clienteId === 'string' && x.clienteId ? x.clienteId : null,
    local: texto(x.local), marca: texto(x.marca), modelo: texto(x.modelo), serie: texto(x.serie),
    perfil: texto(x.perfil), fluido: texto(x.fluido),
    criado, atualizado: texto(x.atualizado) || criado,
  };
}

/** Lê o cadastro guardado; ignora o que não for cliente ou equipamento. */
export function lerCadastro(s: string | null): Cadastro {
  let x: unknown = null;
  try { x = s ? JSON.parse(s) : null; } catch { x = null; }
  if (!objeto(x)) return CADASTRO_VAZIO;
  const lista = <T,>(v: unknown, f: (e: unknown) => T | null): T[] => (Array.isArray(v) ? v.map(f).filter((e): e is T => e !== null) : []);
  return { clientes: lista(x.clientes, cliente), equipamentos: lista(x.equipamentos, equipamento) };
}

function mesclarPorId<T extends { id: string; atualizado: string }>(atual: readonly T[], vindos: readonly T[]): T[] {
  const m = new Map(atual.map((a) => [a.id, a]));
  for (const v of vindos) {
    const a = m.get(v.id);
    if (!a || v.atualizado > a.atualizado) m.set(v.id, v);
  }
  return [...m.values()];
}

/** Junta dois cadastros (ex.: a cópia de dados de outro celular): em cada registro fica a versão mais nova. */
export function mesclarCadastro(atual: Cadastro, vindo: Cadastro): Cadastro {
  return { clientes: mesclarPorId(atual.clientes, vindo.clientes), equipamentos: mesclarPorId(atual.equipamentos, vindo.equipamentos) };
}

const norm = (s: string) => s.trim().toLocaleLowerCase('pt-BR');

export function acharCliente(c: Cadastro, id: string | null | undefined): Cliente | undefined {
  return id ? c.clientes.find((x) => x.id === id) : undefined;
}

export function acharEquipamento(c: Cadastro, id: string | null | undefined): Equipamento | undefined {
  return id ? c.equipamentos.find((x) => x.id === id) : undefined;
}

/** Procura um cliente pelo nome (sem diferenciar maiúsculas), para não duplicar. */
export function clientePeloNome(c: Cadastro, nome: string): Cliente | undefined {
  const n = norm(nome);
  return n ? c.clientes.find((x) => norm(x.nome) === n) : undefined;
}

/** Marca e modelo juntos; cai para a série ou para "Equipamento sem identificação". */
export function nomeEquipamento(e: Pick<Equipamento, 'marca' | 'modelo' | 'serie'>): string {
  const mm = [e.marca.trim(), e.modelo.trim()].filter(Boolean).join(' ');
  return mm || e.serie.trim() || 'Equipamento sem identificação';
}

/** "Cliente · local": como o aparelho aparece nas listas e no campo "local" do atendimento. */
export function etiquetaEquipamento(c: Cadastro, e: Equipamento): string {
  const cli = acharCliente(c, e.clienteId)?.nome.trim();
  return [cli, e.local.trim()].filter(Boolean).join(' · ') || nomeEquipamento(e);
}

/** Dados para criar um aparelho (e o cliente, se for novo) na hora de salvar. */
export interface NovoEquipamento {
  cliente: string;
  local: string;
  marca: string;
  modelo: string;
  serie: string;
  perfil: string;
  fluido: string;
}

/** Cria o equipamento (e o cliente, se o nome ainda não existir). Devolve o cadastro novo e o equipamento criado. */
export function adicionarEquipamento(c: Cadastro, d: NovoEquipamento, id: string, agora: string, idCliente: string): { cadastro: Cadastro; equipamento: Equipamento } {
  const nome = d.cliente.trim();
  let clientes = c.clientes;
  let existente = clientePeloNome(c, nome);
  if (nome && !existente) {
    existente = { id: idCliente, nome, telefone: '', endereco: '', criado: agora, atualizado: agora };
    clientes = [...clientes, existente];
  }
  const e: Equipamento = {
    id, clienteId: existente?.id ?? null, local: d.local.trim(), marca: d.marca.trim(), modelo: d.modelo.trim(), serie: d.serie.trim(),
    perfil: d.perfil, fluido: d.fluido, criado: agora, atualizado: agora,
  };
  return { cadastro: { clientes, equipamentos: [...c.equipamentos, e] }, equipamento: e };
}

/** Equipamentos ordenados por cliente e local, para as listas. */
export function ordenarEquipamentos(c: Cadastro): Equipamento[] {
  return [...c.equipamentos].sort((a, b) => etiquetaEquipamento(c, a).localeCompare(etiquetaEquipamento(c, b), 'pt-BR'));
}

/** Texto de busca de um aparelho: cliente, local, marca, modelo e série. */
export function correspondeBusca(c: Cadastro, e: Equipamento, busca: string): boolean {
  const termos = norm(busca).split(/\s+/).filter(Boolean);
  if (termos.length === 0) return true;
  const alvo = norm([etiquetaEquipamento(c, e), e.marca, e.modelo, e.serie].join(' '));
  return termos.every((t) => alvo.includes(t));
}

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}

/** Cadastro guardado no celular. */
export function useCadastro(): [Cadastro, (f: (c: Cadastro) => Cadastro) => void] {
  const [c, setC] = useState<Cadastro>(() => lerCadastro(ler(CHAVE_CADASTRO)));
  const [mudou, setMudou] = useState(false);
  useEffect(() => {
    if (!mudou) return;
    try { localStorage.setItem(CHAVE_CADASTRO, JSON.stringify(c)); } catch { /* sem armazenamento: vale só até fechar */ }
  }, [c]);
  return [c, (f) => { setMudou(true); setC(f); }];
}
