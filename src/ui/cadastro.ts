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
  /** Onde o cliente fica (GPS), para ligar a leitura a ele. */
  posicao?: { lat: number; lon: number };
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
  /** Carga nominal de fluido da placa, em gramas; null se não informada. */
  cargaG: number | null;
  /** Tensão da placa (ex.: 220 V mono, 380 V tri). */
  tensao: string;
  /** Capacidade da placa na unidade de `capacidadeUnidade`; null se não informada. */
  capacidade: number | null;
  capacidadeUnidade: UnidadeCapacidade;
  /** Observações técnicas do aparelho (histórico de reparos, peculiaridades). */
  obs: string;
  criado: string;
  atualizado: string;
}

export type UnidadeCapacidade = 'btuh' | 'kcalh';

export const UNIDADES_CAPACIDADE: { id: UnidadeCapacidade; rotulo: string }[] = [
  { id: 'btuh', rotulo: 'BTU/h' },
  { id: 'kcalh', rotulo: 'kcal/h' },
];

/** 1 kcal/h = 3,9683 BTU/h. */
export const BTU_POR_KCAL = 3.9683;

export interface Cadastro {
  clientes: Cliente[];
  equipamentos: Equipamento[];
}

export const CADASTRO_VAZIO: Cadastro = { clientes: [], equipamentos: [] };

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');

const positivo = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : null);

function cliente(x: unknown): Cliente | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id) return null;
  const criado = texto(x.criado);
  return { id: x.id, nome: texto(x.nome), telefone: texto(x.telefone), endereco: texto(x.endereco), criado, atualizado: texto(x.atualizado) || criado,
    ...(objeto(x.posicao) && Number.isFinite(x.posicao.lat) && Number.isFinite(x.posicao.lon) ? { posicao: { lat: x.posicao.lat as number, lon: x.posicao.lon as number } } : {}) };
}

function equipamento(x: unknown): Equipamento | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id) return null;
  const criado = texto(x.criado);
  return {
    id: x.id,
    clienteId: typeof x.clienteId === 'string' && x.clienteId ? x.clienteId : null,
    local: texto(x.local), marca: texto(x.marca), modelo: texto(x.modelo), serie: texto(x.serie),
    perfil: texto(x.perfil), fluido: texto(x.fluido),
    cargaG: positivo(x.cargaG), tensao: texto(x.tensao), capacidade: positivo(x.capacidade),
    capacidadeUnidade: x.capacidadeUnidade === 'kcalh' ? 'kcalh' : 'btuh', obs: texto(x.obs),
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

/** Dados de um aparelho (e do cliente dele) vindos do formulário; os campos de placa são opcionais. */
export interface NovoEquipamento {
  cliente: string;
  local: string;
  marca: string;
  modelo: string;
  serie: string;
  perfil: string;
  fluido: string;
  telefone?: string;
  endereco?: string;
  cargaG?: number | null;
  tensao?: string;
  capacidade?: number | null;
  capacidadeUnidade?: UnidadeCapacidade;
  obs?: string;
}

/**
 * Cria o equipamento (ou troca os dados dele, se `idExistente`) e o cliente, se o nome ainda não existir.
 * Telefone e endereço preenchidos atualizam o cliente. Devolve o cadastro novo e o equipamento gravado.
 */
export function gravarEquipamento(
  c: Cadastro, d: NovoEquipamento, idExistente: string | null, id: string, agora: string, idCliente: string,
): { cadastro: Cadastro; equipamento: Equipamento } {
  const nome = d.cliente.trim();
  let clientes = c.clientes;
  let cli = clientePeloNome(c, nome);
  if (nome && !cli) {
    cli = { id: idCliente, nome, telefone: (d.telefone ?? '').trim(), endereco: (d.endereco ?? '').trim(), criado: agora, atualizado: agora };
    clientes = [...clientes, cli];
  } else if (cli && (d.telefone !== undefined || d.endereco !== undefined)) {
    // Aparelho novo para um cliente que já existe: campo em branco não apaga o telefone nem o endereço guardados.
    const vale = (v: string | undefined, antes: string) => (v === undefined || (!idExistente && !v.trim()) ? antes : v.trim());
    const novo = { ...cli, telefone: vale(d.telefone, cli.telefone), endereco: vale(d.endereco, cli.endereco) };
    if (novo.telefone !== cli.telefone || novo.endereco !== cli.endereco) {
      const atualizado = { ...novo, atualizado: agora };
      clientes = clientes.map((x) => (x.id === atualizado.id ? atualizado : x));
      cli = atualizado;
    }
  }
  const antigo = idExistente ? acharEquipamento(c, idExistente) : undefined;
  const e: Equipamento = {
    id: antigo?.id ?? id, clienteId: cli?.id ?? null, local: d.local.trim(), marca: d.marca.trim(), modelo: d.modelo.trim(), serie: d.serie.trim(),
    perfil: d.perfil, fluido: d.fluido,
    cargaG: d.cargaG ?? antigo?.cargaG ?? null, tensao: (d.tensao ?? antigo?.tensao ?? '').trim(),
    capacidade: d.capacidade === undefined ? antigo?.capacidade ?? null : d.capacidade,
    capacidadeUnidade: d.capacidadeUnidade ?? antigo?.capacidadeUnidade ?? 'btuh',
    obs: (d.obs ?? antigo?.obs ?? '').trim(),
    criado: antigo?.criado ?? agora, atualizado: agora,
  };
  const equipamentos = antigo ? c.equipamentos.map((x) => (x.id === antigo.id ? e : x)) : [...c.equipamentos, e];
  return { cadastro: { clientes, equipamentos }, equipamento: e };
}

/** Cria o aparelho na hora de salvar um atendimento (atalho de `gravarEquipamento`). */
export function adicionarEquipamento(c: Cadastro, d: NovoEquipamento, id: string, agora: string, idCliente: string) {
  return gravarEquipamento(c, d, null, id, agora, idCliente);
}

/** Tira o aparelho do cadastro (o cliente fica). */
export function removerEquipamento(c: Cadastro, id: string): Cadastro {
  return { ...c, equipamentos: c.equipamentos.filter((e) => e.id !== id) };
}

const numeroBR = (v: number, casas: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas });

/** "850 g" ou "1,25 kg". */
export function textoCarga(g: number | null): string {
  if (g === null) return '';
  return g >= 1000 ? `${numeroBR(g / 1000, 3)} kg` : `${numeroBR(g, 0)} g`;
}

/** Converte o que foi digitado (aceita vírgula) em gramas; null se vazio ou inválido. */
export function cargaEmGramas(texto: string, unidade: 'g' | 'kg'): number | null {
  const n = Number(texto.trim().replace(',', '.'));
  if (texto.trim() === '' || !Number.isFinite(n) || n <= 0) return null;
  return Math.round(unidade === 'kg' ? n * 1000 : n);
}

/** "12.000 BTU/h (3.024 kcal/h)": a unidade da placa e a outra, entre parênteses. */
export function textoCapacidade(valor: number | null, unidade: UnidadeCapacidade): string {
  if (valor === null) return '';
  const outro = unidade === 'btuh' ? `${numeroBR(valor / BTU_POR_KCAL, 0)} kcal/h` : `${numeroBR(valor * BTU_POR_KCAL, 0)} BTU/h`;
  return `${numeroBR(valor, 0)} ${unidade === 'btuh' ? 'BTU/h' : 'kcal/h'} (${outro})`;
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
