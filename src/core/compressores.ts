/**
 * Referências de compressores: leitura do catálogo (src/data/compressores.json, schema em
 * compressores.schema.json), busca pelo código do modelo e texto da ficha técnica para copiar.
 * Sem interface: a tela fica em src/ui/Compressores.tsx.
 */
import dados from '../data/compressores.json';

export const FABRICANTES = ['embraco', 'tecumseh', 'danfoss', 'elgin', 'copeland'] as const;
export type Fabricante = (typeof FABRICANTES)[number];

export const NOME_FABRICANTE: Record<Fabricante, string> = {
  embraco: 'Embraco', tecumseh: 'Tecumseh', danfoss: 'Danfoss', elgin: 'Elgin', copeland: 'Copeland (Emerson)',
};

export const APLICACOES = ['LBP', 'MBP', 'HBP'] as const;
export type Aplicacao = (typeof APLICACOES)[number];

/** O que cada faixa quer dizer, para quem não lembra a sigla. */
export const NOME_APLICACAO: Record<Aplicacao, string> = {
  LBP: 'baixa evaporação (congelados)', MBP: 'média evaporação (resfriados)', HBP: 'alta evaporação (ar-condicionado, bebedouro)',
};

export const PARTIDAS = ['RSIR', 'RSCR', 'CSIR', 'CSR', 'PSC', 'Trifásico', 'Inverter'] as const;
export type Partida = (typeof PARTIDAS)[number];

export const OLEOS = ['POE', 'Mineral', 'Alquilbenzeno', 'PVE'] as const;
export type Oleo = (typeof OLEOS)[number];

export interface Eletrica { tensao_V: number; fases: 1 | 3; frequencia_Hz: 50 | 60 }

export interface Compressor {
  id: string;
  fabricante: Fabricante;
  modelo: string;
  /** Outros jeitos de escrever o código (sem o sufixo de tensão, nome antigo...). Entram na busca. */
  apelidos?: string[];
  fluido: string;
  aplicacao: Aplicacao[];
  eletrica: Eletrica;
  /** Fração como vem na etiqueta: "1/6", "1 1/2", "3". */
  potencia_hp: string;
  /** Capacidade frigorífica na condição ASHRAE da primeira aplicação da lista. */
  capacidade_W: number;
  rla_A: number;
  /** Corrente de rotor bloqueado; null nos de velocidade variável (partem pelo drive). */
  lra_A: number | null;
  partida: Partida;
  oleo: Oleo;
  /** false: valor típico ainda não batido com a folha de dados do fabricante. */
  conferido: boolean;
  obs?: string;
}

export interface Catalogo {
  versao: string;
  aviso: string;
  condicoesCapacidade: Record<Aplicacao, string>;
  compressores: Compressor[];
}

export interface Leitura {
  catalogo: Catalogo;
  /** Itens recusados e por quê. A tela mostra os bons; os testes exigem lista vazia. */
  erros: string[];
}

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const ehPositivo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;
const HP = /^\d+( \d+\/\d+)?$|^\d+\/\d+$/;

/** Confere um item do catálogo; devolve os problemas encontrados (lista vazia = item bom). */
function problemasDoItem(x: unknown): string[] {
  if (!ehObjeto(x)) return ['não é um objeto'];
  const p: string[] = [];
  if (typeof x.id !== 'string' || !/^[a-z0-9]+(_[a-z0-9]+)*$/.test(x.id)) p.push('id inválido');
  if (!FABRICANTES.includes(x.fabricante as Fabricante)) p.push(`fabricante desconhecido: ${String(x.fabricante)}`);
  if (typeof x.modelo !== 'string' || normalizarCodigo(x.modelo).length < 2) p.push('modelo vazio');
  if (x.apelidos !== undefined && !(Array.isArray(x.apelidos) && x.apelidos.every((a) => typeof a === 'string'))) p.push('apelidos inválidos');
  if (typeof x.fluido !== 'string' || !/^R-\d/.test(x.fluido)) p.push('fluido inválido');
  if (!Array.isArray(x.aplicacao) || x.aplicacao.length === 0 || !x.aplicacao.every((a) => APLICACOES.includes(a))) p.push('aplicação inválida');
  const e = x.eletrica;
  if (!ehObjeto(e) || !ehPositivo(e.tensao_V) || (e.fases !== 1 && e.fases !== 3) || (e.frequencia_Hz !== 50 && e.frequencia_Hz !== 60)) {
    p.push('dados elétricos inválidos');
  }
  if (typeof x.potencia_hp !== 'string' || !HP.test(x.potencia_hp)) p.push('potência (HP) inválida');
  if (!ehPositivo(x.capacidade_W)) p.push('capacidade inválida');
  if (!ehPositivo(x.rla_A)) p.push('RLA inválida');
  if (x.lra_A !== null && !ehPositivo(x.lra_A)) p.push('LRA inválida');
  if (ehPositivo(x.rla_A) && ehPositivo(x.lra_A) && x.lra_A <= x.rla_A) p.push('LRA tem de ser maior que a RLA');
  if (!PARTIDAS.includes(x.partida as Partida)) p.push(`partida desconhecida: ${String(x.partida)}`);
  if (!OLEOS.includes(x.oleo as Oleo)) p.push(`óleo desconhecido: ${String(x.oleo)}`);
  if (typeof x.conferido !== 'boolean') p.push('conferido tem de ser true ou false');
  if (x.obs !== undefined && typeof x.obs !== 'string') p.push('obs inválida');
  return p;
}

/**
 * Lê o catálogo de compressores a partir do JSON já carregado. Item com problema fica de fora e
 * vira uma linha em `erros`, para um erro de digitação num modelo novo não derrubar a tela inteira.
 */
export function lerCatalogo(json: unknown): Leitura {
  const erros: string[] = [];
  if (!ehObjeto(json) || !Array.isArray(json.compressores)) {
    return { catalogo: { versao: '0.0.0', aviso: '', condicoesCapacidade: { LBP: '', MBP: '', HBP: '' }, compressores: [] }, erros: ['catálogo sem a lista "compressores"'] };
  }
  const cond = ehObjeto(json.condicoesCapacidade) ? json.condicoesCapacidade : {};
  const condicoesCapacidade = Object.fromEntries(APLICACOES.map((a) => [a, typeof cond[a] === 'string' ? cond[a] : ''])) as Record<Aplicacao, string>;
  const ids = new Set<string>();
  const codigos = new Map<string, string>();
  const compressores: Compressor[] = [];
  json.compressores.forEach((x, i) => {
    const nome = ehObjeto(x) && typeof x.modelo === 'string' ? x.modelo : `item ${i + 1}`;
    const p = problemasDoItem(x);
    if (p.length === 0) {
      const c = x as unknown as Compressor;
      if (ids.has(c.id)) p.push(`id repetido: ${c.id}`);
      const chave = `${c.fabricante}:${normalizarCodigo(c.modelo)}`;
      if (codigos.has(chave)) p.push(`modelo repetido (igual a ${codigos.get(chave)})`);
      if (p.length === 0) {
        ids.add(c.id);
        codigos.set(chave, c.id);
        compressores.push(c);
      }
    }
    if (p.length > 0) erros.push(`${nome}: ${p.join('; ')}`);
  });
  return {
    catalogo: {
      versao: typeof json.versao === 'string' ? json.versao : '0.0.0',
      aviso: typeof json.aviso === 'string' ? json.aviso : '',
      condicoesCapacidade,
      compressores,
    },
    erros,
  };
}

const LEITURA = lerCatalogo(dados);
/** Catálogo embutido no app (funciona sem internet). */
export const CATALOGO_COMPRESSORES: Catalogo = LEITURA.catalogo;
export const ERROS_CATALOGO_COMPRESSORES: readonly string[] = LEITURA.erros;

// ---------------------------------------------------------------- busca

/** Só letras e números, em maiúsculas: "em2u 60-hlp" → "EM2U60HLP", "FR8.5G" → "FR85G". */
export function normalizarCodigo(texto: string): string {
  return texto.normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Menor número de trocas, inclusões ou exclusões para `q` aparecer em algum trecho de `alvo`. */
export function distanciaNoTrecho(q: string, alvo: string): number {
  let anterior = new Array<number>(alvo.length + 1).fill(0);
  for (let i = 1; i <= q.length; i++) {
    const atual = new Array<number>(alvo.length + 1);
    atual[0] = i;
    for (let j = 1; j <= alvo.length; j++) {
      const custo = q[i - 1] === alvo[j - 1] ? 0 : 1;
      atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + custo);
    }
    anterior = atual;
  }
  return Math.min(...anterior);
}

/** As letras de `q` aparecem em `alvo` na mesma ordem, mesmo com outras no meio ("NJ92GK" em "NJ9232GK"). */
function emOrdem(q: string, alvo: string): boolean {
  let i = 0;
  for (const ch of alvo) if (ch === q[i]) i++;
  return i === q.length;
}

/** Nota de um código para o texto buscado (menor é melhor; −1 = não combina). */
function notaDoCodigo(q: string, codigo: string): number {
  if (codigo === q) return 0;
  if (codigo.startsWith(q)) return 1;
  if (codigo.includes(q)) return 2;
  // Erro de digitação: uma letra trocada, faltando ou sobrando (duas a partir de 8 caracteres).
  if (q.length >= 4 && distanciaNoTrecho(q, codigo) <= (q.length >= 8 ? 2 : 1)) return 3;
  if (q.length >= 3 && emOrdem(q, codigo)) return 4;
  return -1;
}

export interface Filtros {
  fabricante?: Fabricante | null;
  fluido?: string | null;
  aplicacao?: Aplicacao | null;
}

/** Combina com os filtros escolhidos (filtro vazio deixa passar tudo). */
export function passaNosFiltros(c: Compressor, f: Filtros): boolean {
  if (f.fabricante && c.fabricante !== f.fabricante) return false;
  if (f.fluido && c.fluido !== f.fluido) return false;
  if (f.aplicacao && !c.aplicacao.includes(f.aplicacao)) return false;
  return true;
}

/**
 * Compressores que combinam com o que o técnico digitou, do mais provável para o menos:
 * código igual, começa com, contém, com um erro de digitação, letras na ordem e, por último, nome do fabricante.
 * Ignora maiúsculas, espaço, hífen e ponto. Texto vazio devolve todos os que passam nos filtros.
 */
export function buscarCompressores(texto: string, filtros: Filtros = {}, lista: readonly Compressor[] = CATALOGO_COMPRESSORES.compressores): Compressor[] {
  const q = normalizarCodigo(texto);
  const ordemFab = (c: Compressor) => FABRICANTES.indexOf(c.fabricante);
  return lista
    .filter((c) => passaNosFiltros(c, filtros))
    .map((c) => {
      if (!q) return { c, n: 0 };
      const notas = [c.modelo, ...(c.apelidos ?? [])].map((m) => notaDoCodigo(q, normalizarCodigo(m))).filter((n) => n >= 0);
      if (notas.length > 0) return { c, n: Math.min(...notas) };
      if (q.length >= 3 && normalizarCodigo(NOME_FABRICANTE[c.fabricante]).startsWith(q)) return { c, n: 5 };
      return { c, n: -1 };
    })
    .filter((x) => x.n >= 0)
    .sort((a, b) => a.n - b.n || ordemFab(a.c) - ordemFab(b.c) || a.c.modelo.localeCompare(b.c.modelo))
    .map((x) => x.c);
}

/** Fluidos que aparecem no catálogo, na ordem em que aparecem (para os botões de filtro). */
export function fluidosDoCatalogo(lista: readonly Compressor[] = CATALOGO_COMPRESSORES.compressores): string[] {
  return [...new Set(lista.map((c) => c.fluido))];
}

// ---------------------------------------------------------------- texto da ficha

const numero = (n: number, casas = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });

/** W → BTU/h, arredondado (1 W = 3,412 BTU/h). */
export function wParaBtuH(w: number): number {
  return Math.round(w * 3.412);
}

/** "220 V 60 Hz" ou "380 V 3F 60 Hz". */
export function textoEletrica(e: Eletrica): string {
  return `${e.tensao_V} V${e.fases === 3 ? ' 3F' : ''} ${e.frequencia_Hz} Hz`;
}

/** "165 W · 563 BTU/h". */
export function textoCapacidade(c: Compressor): string {
  return `${numero(c.capacidade_W)} W · ${numero(wParaBtuH(c.capacidade_W))} BTU/h`;
}

export function textoCorrente(a: number | null): string {
  return a === null ? '—' : `${numero(a, 2)} A`;
}

/** Ficha técnica em texto puro, para colar no WhatsApp, numa nota ou no orçamento. */
export function fichaTecnica(c: Compressor, condicoes: Record<Aplicacao, string> = CATALOGO_COMPRESSORES.condicoesCapacidade): string {
  const linhas = [
    `Compressor ${NOME_FABRICANTE[c.fabricante]} ${c.modelo}`,
    `Fluido: ${c.fluido}`,
    `Aplicação: ${c.aplicacao.join(' / ')}`,
    `Alimentação: ${textoEletrica(c.eletrica)}`,
    `Potência nominal: ${c.potencia_hp} HP`,
    `Capacidade: ${textoCapacidade(c)}${condicoes[c.aplicacao[0]] ? ` (${condicoes[c.aplicacao[0]]})` : ''}`,
    `RLA: ${textoCorrente(c.rla_A)} · LRA: ${c.lra_A === null ? 'não se aplica (partida pelo drive)' : textoCorrente(c.lra_A)}`,
    `Motor/partida: ${c.partida} · Óleo: ${c.oleo}`,
  ];
  if (c.obs) linhas.push(`Obs.: ${c.obs}`);
  if (!c.conferido) linhas.push('Valores típicos: confirme na etiqueta do compressor.');
  return linhas.join('\n');
}
