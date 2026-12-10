/**
 * BCCT · etapa K · compilador do registro científico (BCCT-12 §5.4 e §16; BCCT-13 §6.3, linha K).
 *
 * Primeira passada: o validador da etapa J (esquema, vocabulário de relações, pasta, nome, histórico), sem
 * mudança. Depois, o que exige ver o registro inteiro:
 *
 *   1. identidade: ID repetido e colisão de forma (EQ-1 × EQ-0001);
 *   2. referências: todo ID citado existe no registro ou no catálogo dos documentos de governança;
 *   3. grafo: arestas explícitas, implícitas (fontes, variáveis, equações do modelo) e inversas geradas;
 *   4. ciclos: proibidos em relações de dependência e hierarquia; ciclos causais são informados, não recusados;
 *   5. dimensões: unidades das grandezas, das variáveis, das constantes e dos casos; expressões das formas;
 *   6. execução dos casos CV pelas funções registradas em referencia/executores.ts;
 *   7. marcadores `BCCT:` no código (implementado_em) e IDs em títulos de teste (testado_por);
 *   8. estados gerados (X e U) e coerência dos estados escritos à mão (VC, A, R);
 *   9. coerência causal: regra × relação causal, evidência contrária, hipóteses concorrentes (índice estático).
 *
 * Cada diagnóstico tem uma camada, para não misturar os cinco níveis do pedido da etapa K:
 * estrutural, matemática, computacional, científica e autorização. Passar numa camada não diz nada sobre a
 * seguinte: consistência dimensional não é prova física, caso de verificação que passa não é validação, e
 * validação não é autorização.
 *
 * Etapa K+ (BCCT-14 §4): casos e comparações com identificador próprio (CV/rótulo/saída), estrutura conferida antes de
 * executar, exceções classificadas (só violação de domínio declarada conta como recusa), tolerâncias tipadas,
 * evidência estruturada de verificação (entrada, versão, caso, módulo com hash, marcador, oráculo, comparações),
 * escopo da validação, VC1 × VC2 × VC3 pelos critérios do BCCT-10 §1.3, registros de revisão e dependências
 * computacionais transitivas na autorização.
 *
 * Nenhuma expressão é avaliada: as fórmulas textuais só servem para a checagem dimensional (dimensoes.ts), e os
 * casos chamam funções TypeScript declaradas no registro de executores. Nenhum caminho lido de YAML é importado.
 * Roda só no build e nos testes; nada daqui entra no bundle do app.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import { PREFIXOS_RESERVADOS, criarValidador, lerYaml, tipoDoId, vocabularioDeRelacoes, type Relacao, type Tipo } from './validador';
import { lerCatalogo, type EntradaCatalogo } from './catalogo';
import { type Dimensao, dimensaoDeObjeto, iguais, lerUnidade, paraSIExato, textoDimensao, type Unidade } from './unidades';
import { conferirExpressao } from './dimensoes';
import { EXECUTORES, type Executor } from './referencia/executores';
import { ErroDeDominio, ErroDeEntrada } from './referencia/erros';

// ---------------------------------------------------------------------------------------------- tipos públicos

export type Nivel = 'erro' | 'aviso' | 'info';
/** Os cinco níveis do pedido da etapa K, mais o da autorização, que é decisão do Júlio. */
export type Camada = 'estrutural' | 'matematica' | 'computacional' | 'cientifica' | 'autorizacao';
export const CAMADAS: readonly Camada[] = ['estrutural', 'matematica', 'computacional', 'cientifica', 'autorizacao'];

export interface Diagnostico {
  nivel: Nivel;
  camada: Camada;
  codigo: string;
  arquivo?: string;
  id?: string;
  mensagem: string;
}

export type OrigemAresta = 'explicita' | 'implicita' | 'inversa' | 'gerada';
export interface Aresta {
  de: string;
  tipo: string;
  para: string;
  origem: OrigemAresta;
  nota?: string;
}

export type TipoTolerancia = 'computacional' | 'erro-de-modelo' | 'incerteza-experimental';
export interface ComparacaoSaida {
  /** Identificador da verificação: CV/rótulo/saída (K-AUD-02). */
  id: string;
  saida: string;
  esperado: number;
  obtido: number;
  /** Critério de aceitação, legível. */
  criterio: string;
  /** Limite de |obtido − esperado| em SI; null quando o critério é uma faixa de desvio relativo. */
  limite: number | null;
  tipoTolerancia: TipoTolerancia;
  desvioRelativo: number | null;
  passou: boolean;
}
/**
 * Classe de uma falha (K-AUD-04). Só “dominio” (ErroDeDominio lançado pela implementação) conta como recusa correta.
 * configuracao: o caso não pôde ser montado (executor, entrada, unidade, tolerância); entrada-invalida: ErroDeEntrada;
 * implementacao: erro de programação ou resultado com forma errada; computacional: resultado não finito ou RangeError
 * comum; inesperada: qualquer outra exceção.
 */
export type ClasseFalha = 'dominio' | 'entrada-invalida' | 'implementacao' | 'computacional' | 'configuracao' | 'inesperada';
export interface ResultadoCaso {
  /** Identificador do caso: CV/rótulo (K-AUD-02). */
  id: string;
  cv: string;
  rotulo: string;
  executor: string;
  proposito: string;
  independencia: string;
  situacao: 'passou' | 'falhou' | 'nao-executado';
  classe?: ClasseFalha;
  motivo?: string;
  comparacoes: ComparacaoSaida[];
}

/** Faixa de uma entrada nos casos executados (SI). */
export interface Faixa {
  min: number;
  max: number;
  unidade: string;
}
/** Escopo da validação de uma entrada, compilado dos casos de validação que passam (K-AUD-09). */
export interface EscopoValidacao {
  abrangencia: 'pontual' | 'regional' | 'abrangente';
  grandezas: string[];
  cvs: string[];
  /** Envoltória das entradas executadas: com abrangência pontual, os extremos são pontos isolados, não uma faixa. */
  faixas: Record<string, Faixa>;
}

/** Evidência estruturada de verificação ou validação (K-AUD-05): uma por par (entrada, caso). */
export interface EvidenciaDeVerificacao {
  entrada: string;
  versaoEntrada: number;
  cv: string;
  versaoCV: number;
  proposito: string;
  independencia: string;
  relacao: 'verifica' | 'valida';
  /** CV/rótulo. */
  caso: string;
  executor: string;
  /** Implementação executada e a sua versão: SHA-256 do arquivo do módulo. */
  modulo: string;
  sha256: string;
  /** Marcador BCCT da entrada no módulo (arquivo:linha); null se o módulo não declara a entrada. */
  marcador: string | null;
  ambito: 'app' | 'referencia';
  oraculo: { origem: string; versao: string };
  comparacoes: ComparacaoSaida[];
  classe?: ClasseFalha;
  situacao: ResultadoCaso['situacao'];
}

export interface EstadoCompilado {
  id: string;
  tipo: Tipo;
  natureza?: string;
  conteudo?: string;
  validacao?: string;
  autorizacao?: string;
  revisao?: string;
  /**
   * Gerados aqui (BCCT-12 §4.6): X1 só com marcador no código do app e caso de verificação que passe executando esse
   * código (K-AUD-05); U1 com usado_por.
   */
  execucao: 'X0' | 'X1';
  uso: 'U0' | 'U1';
  /** Onde a VC vale, pelos casos de validação que passam; ausente sem caso de validação aprovado. */
  escopoValidacao?: EscopoValidacao;
}

export interface HipoteseConcorrente {
  causa: string;
  /** Evidência da regra que a hipótese concorrente também produz (mesmo sentido). */
  compativeis: string[];
  /** Evidência que a hipótese concorrente produz no sentido oposto: discrimina. */
  contrarias: string[];
  /** Evidência sem relação causal registrada para a hipótese concorrente: não se sabe. */
  desconhecidas: string[];
  discriminada: boolean;
}
export interface IndiceHipoteses {
  regra: string;
  hipotese: string;
  forca?: string;
  concorrentes: HipoteseConcorrente[];
}

export interface Marcador {
  arquivo: string;
  linha: number;
  ids: string[];
  ambito: 'app' | 'referencia';
}
export interface TituloDeTeste {
  arquivo: string;
  linha: number;
  titulo: string;
  ids: string[];
}

export interface ResultadoCompilacao {
  entradas: number;
  porTipo: Partial<Record<Tipo, number>>;
  diagnosticos: Diagnostico[];
  arestas: Aresta[];
  estados: EstadoCompilado[];
  casos: ResultadoCaso[];
  hipoteses: IndiceHipoteses[];
  marcadores: Marcador[];
  /** Títulos de teste com IDs: rastreabilidade (testado_por), não evidência de verificação. */
  testes: TituloDeTeste[];
  evidencias: EvidenciaDeVerificacao[];
  erros: number;
  avisos: number;
}

export interface OpcoesCompilador {
  /** Pasta do registro (bcct/). */
  raizRegistro: string;
  /** Raiz do repositório: docs/ para o catálogo e as pastas de código e de testes. */
  raizRepositorio: string;
  pastaEsquemas?: string;
  /** Catálogo dos documentos; sem ele, lido de raizRepositorio/docs. */
  catalogo?: Map<string, EntradaCatalogo>;
  executores?: Readonly<Record<string, Executor>>;
  /** Código do app (X1). Padrão: src, netlify. */
  pastasApp?: string[];
  /** Código de referência e oráculos (implementado_em, sem X1). Padrão: tools/bcct. */
  pastasReferencia?: string[];
  /** Testes (testado_por). Padrão: tests, netlify. */
  pastasTestes?: string[];
}

// ---------------------------------------------------------------------------------------------- utilidades

type Obj = Record<string, unknown>;
const ehObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Chave própria: nomes vindos do YAML nunca alcançam propriedades herdadas (constructor, __proto__, toString). */
const tem = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const texto = (x: unknown): string => (typeof x === 'string' ? x : '');
const barra = (c: string) => c.split(sep).join('/');

const PREFIXOS = [...PREFIXOS_RESERVADOS].sort((a, b) => b.length - a.length);
/** ID reservado inteiro (o valor de um campo). */
const RE_ID_EXATO = new RegExp(`^(${PREFIXOS.join('|')})-(\\d+(?:\\.\\d+)*)$`);
/** ID reservado dentro de um texto: não pode estar colado a letra, algarismo ou hífen (evita CALLEN-1985). */
const RE_ID_TEXTO = new RegExp(`(?<![A-Za-z0-9-])(${PREFIXOS.join('|')})-(\\d+(?:\\.\\d+)*)(?![A-Za-z0-9-])`, 'g');
const RE_CHAVE_FONTE = /^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*$/;

/** Forma normal de um ID para detectar colisão: largura do número não conta (BCCT-12 §4.2). */
export function formaNormal(id: string): string {
  const m = RE_ID_EXATO.exec(id);
  if (!m) return id.toUpperCase();
  return `${m[1]}-${m[2].split('.').map((n) => String(Number(n))).join('.')}`;
}

const ORDEM_E = ['E0', 'E1', 'E2', 'E3'];
const ORDEM_VC = ['VC0', 'VC1', 'VC2', 'VC3'];
const ORDEM_R = ['R0', 'R1', 'R2', 'R3'];
const ORDEM_ABRANGENCIA = ['pontual', 'regional', 'abrangente'] as const;
/**
 * Rótulo de caso: parte do identificador CV/rótulo. Letras sem acento, algarismos e hífens, sem barra nem espaço.
 * Maiúscula é aceita (T1, T2), mas dois rótulos que só diferem nela contam como repetidos.
 */
const RE_ROTULO = /^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/;
const nivelDe = (ordem: string[], v: unknown) => ordem.indexOf(texto(v));

/** Relações em que ciclo é erro: dependência e hierarquia não podem fechar sobre si. */
const RELACOES_ACICLICAS = ['depende_de', 'deriva_de', 'caso_particular_de', 'e_um', 'parte_de', 'substitui', 'aproxima'];
/**
 * Família “dependência”: um ciclo que misture estas duas também é erro. É também a dependência computacional da
 * autorização (K-AUD-06): só ela propaga a exigência de autorização. As demais relações são conceituais
 * (e_um, parte_de, caso_particular_de, aproxima, alternativa_a, substitui, contradiz, confirma, usa_grandeza, mede,
 * causa, indica), bibliográficas (cita), de evidência (verifica, valida) ou de uso (usado_por), e não bloqueiam nada.
 */
const FAMILIA_DEPENDENCIA = ['depende_de', 'deriva_de'];

/** Autor de histórico que não conta como revisor humano (R2 exige revisão humana com a fonte aberta). */
const RE_AUTOR_IA = /claude|chatgpt|gpt|gemini|copilot|\bia\b|\bai\b|llm/i;

interface Entrada {
  id: string;
  tipo: Tipo;
  arquivo: string;
  abs: string;
  d: Obj;
}

// ---------------------------------------------------------------------------------------------- compilador

export function compilar(op: OpcoesCompilador): ResultadoCompilacao {
  const raiz = op.raizRegistro;
  const repo = op.raizRepositorio;
  const pastaEsquemas = op.pastaEsquemas ?? join(raiz, 'esquemas');
  const catalogo = op.catalogo ?? lerCatalogo(repo);
  const executores = op.executores ?? EXECUTORES;
  const diags: Diagnostico[] = [];
  const diag = (nivel: Nivel, camada: Camada, codigo: string, e: { id?: string; arquivo?: string } | undefined, mensagem: string) =>
    diags.push({ nivel, camada, codigo, arquivo: e?.arquivo, id: e?.id, mensagem });

  // 0. Primeira passada: o validador da etapa J, como está.
  const validador = criarValidador(pastaEsquemas);
  const passada = validador.validarRegistro(raiz);
  for (const e of passada.erros) {
    diags.push({ nivel: 'erro', camada: 'estrutural', codigo: e.palavra, arquivo: e.arquivo, id: e.id, mensagem: `${e.caminho ? `${e.caminho}: ` : ''}${e.mensagem}${e.campo ? ` (${e.campo})` : ''}` });
  }
  const vocab = new Map<string, Relacao>(vocabularioDeRelacoes(pastaEsquemas).map((r) => [r.nome, r]));

  // Leitura das entradas (de novo: o validador não devolve os dados).
  const entradas: Entrada[] = [];
  const andar = (pasta: string) => {
    for (const e of readdirSync(pasta, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith('.')) continue;
      const c = join(pasta, e.name);
      const rel = barra(relative(raiz, c));
      if (e.isDirectory()) {
        if (rel !== 'esquemas') andar(c);
        continue;
      }
      if (!e.name.endsWith('.yaml')) continue;
      let d: unknown;
      try {
        d = lerYaml(readFileSync(c, 'utf8'));
      } catch {
        continue; // já apontado pelo validador
      }
      if (!ehObj(d) || typeof d.id !== 'string') continue;
      const tipo = tipoDoId(d.id);
      if (!tipo) continue;
      entradas.push({ id: d.id, tipo, arquivo: rel, abs: c, d });
    }
  };
  andar(raiz);

  // 1. Identidade.
  const porId = new Map<string, Entrada>();
  const porForma = new Map<string, Entrada>();
  for (const e of entradas) {
    const outra = porId.get(e.id);
    if (outra) {
      diag('erro', 'estrutural', 'id-duplicado', e, `o ID ${e.id} já está em ${outra.arquivo}; um ID nunca se repete nem é reaproveitado`);
      continue;
    }
    const forma = formaNormal(e.id);
    const colide = porForma.get(forma);
    if (colide) diag('erro', 'estrutural', 'id-colisao', e, `${e.id} e ${colide.id} (${colide.arquivo}) são o mesmo número com larguras diferentes`);
    porId.set(e.id, e);
    porForma.set(forma, e);
  }
  const registro = [...porId.values()];
  const fontes = new Map(registro.filter((e) => e.tipo === 'fonte').map((e) => [e.id, e]));
  const existe = (id: string) => porId.has(id) || catalogo.has(id);

  // 2 e 3. Referências e arestas.
  const arestas: Aresta[] = [];
  const chaveAresta = (a: Pick<Aresta, 'de' | 'tipo' | 'para'>) => `${a.de}|${a.tipo}|${a.para}`;
  const vistas = new Set<string>();
  const addAresta = (a: Aresta) => {
    const k = chaveAresta(a);
    if (vistas.has(k)) return false;
    vistas.add(k);
    arestas.push(a);
    return true;
  };

  for (const e of registro) {
    // Relações explícitas.
    for (const [i, r] of lista(e.d.relacoes).entries()) {
      if (!ehObj(r)) continue;
      const tipo = texto(r.tipo);
      const alvo = texto(r.alvo);
      if (!vocab.has(tipo) || vocab.get(tipo)!.gerada) continue; // já recusado pelo validador
      if (!existe(alvo)) diag('erro', 'estrutural', 'referencia-inexistente', e, `/relacoes/${i}: o alvo ${alvo} de “${tipo}” não existe no registro nem nos documentos`);
      if (!addAresta({ de: e.id, tipo, para: alvo, origem: 'explicita', nota: texto(r.nota) || undefined })) {
        diag('aviso', 'estrutural', 'relacao-repetida', e, `/relacoes/${i}: “${tipo} ${alvo}” aparece mais de uma vez`);
      }
    }
    // Varredura genérica dos campos.
    percorrer(e.d, '', (valor, caminho, chave) => {
      if (caminho === '/id' || caminho.startsWith('/historico') || caminho.startsWith('/relacoes/')) return;
      if (chave === 'ref') {
        if (!fontes.has(valor)) diag('erro', 'estrutural', 'referencia-inexistente', e, `${caminho}: a fonte ${valor} não está em bcct/fontes/`);
        else addAresta({ de: e.id, tipo: 'cita', para: valor, origem: 'implicita' });
        return;
      }
      const v = valor.trim();
      if (RE_ID_EXATO.test(v)) {
        if (!existe(v)) diag('erro', 'estrutural', 'referencia-inexistente', e, `${caminho}: ${v} não existe no registro nem nos documentos`);
        return;
      }
      if (fontes.has(v)) {
        addAresta({ de: e.id, tipo: 'cita', para: v, origem: 'implicita' });
        return;
      }
      for (const m of v.matchAll(RE_ID_TEXTO)) {
        const citado = m[0];
        if (citado !== e.id && !existe(citado)) diag('aviso', 'estrutural', 'referencia-em-texto-inexistente', e, `${caminho}: o texto cita ${citado}, que não existe no registro nem nos documentos`);
      }
    });
    // Arestas implícitas dos campos estruturados.
    if (e.tipo === 'eq' && ehObj(e.d.variaveis)) {
      for (const v of Object.values(e.d.variaveis)) if (ehObj(v) && texto(v.grandeza)) addAresta({ de: e.id, tipo: 'usa_grandeza', para: texto(v.grandeza), origem: 'implicita' });
    }
    if (e.tipo === 'mod') {
      for (const q of lista(e.d.equacoes)) addAresta({ de: e.id, tipo: 'depende_de', para: texto(q), origem: 'implicita', nota: 'campo equacoes' });
      for (const g of [...lista(e.d.entradas), ...lista(e.d.saidas)]) addAresta({ de: e.id, tipo: 'usa_grandeza', para: texto(g), origem: 'implicita' });
    }
  }

  // Inversas e simétricas.
  for (const a of [...arestas]) {
    const def = vocab.get(a.tipo);
    if (!def) continue;
    if (def.simetrica) {
      const k = chaveAresta({ de: a.para, tipo: a.tipo, para: a.de });
      if (vistas.has(k)) {
        const volta = arestas.find((b) => chaveAresta(b) === k);
        if (volta?.origem === 'explicita' && a.origem === 'explicita' && a.de < a.para) {
          diag('aviso', 'estrutural', 'relacao-simetrica-duplicada', porId.get(a.de), `“${a.tipo}” é simétrica: escreva só em ${a.de} ou em ${a.para}; o compilador gera a outra`);
        }
      } else addAresta({ de: a.para, tipo: a.tipo, para: a.de, origem: 'inversa' });
    } else if (def.inversa) {
      addAresta({ de: a.para, tipo: def.inversa, para: a.de, origem: 'inversa' });
    }
  }

  // 4. Ciclos.
  const diretas = arestas.filter((a) => a.origem === 'explicita' || a.origem === 'implicita');
  const conjuntos: { nome: string; tipos: string[] }[] = [
    ...RELACOES_ACICLICAS.map((t) => ({ nome: t, tipos: [t] })),
    { nome: 'dependência (depende_de + deriva_de)', tipos: FAMILIA_DEPENDENCIA },
  ];
  const ciclosVistos = new Set<string>();
  for (const c of conjuntos) {
    for (const ciclo of acharCiclos(diretas.filter((a) => c.tipos.includes(a.tipo)))) {
      const k = [...ciclo].sort().join(',');
      if (ciclosVistos.has(k)) continue;
      ciclosVistos.add(k);
      diag('erro', 'estrutural', 'ciclo-invalido', porId.get(ciclo[0]), `ciclo em ${c.nome}: ${[...ciclo, ciclo[0]].join(' → ')}`);
    }
  }
  // Ciclos causais (realimentação física) são legítimos: só informados.
  const causais = registro.filter((e) => e.tipo === 'cau');
  const grafoCausal: Aresta[] = causais.map((e) => ({ de: texto(e.d.causa), tipo: 'causa', para: texto(e.d.efeito), origem: 'explicita' }));
  grafoCausal.push(...diretas.filter((a) => a.tipo === 'causa'));
  for (const ciclo of acharCiclos(grafoCausal)) {
    diag('info', 'cientifica', 'ciclo-causal', undefined, `realimentação causal registrada: ${[...ciclo, ciclo[0]].join(' → ')}; ciclo causal é fenômeno físico possível, não erro de registro`);
  }

  // 5. Dimensões.
  const dimGrz = new Map<string, Dimensao>();
  for (const e of registro.filter((x) => x.tipo === 'grz')) {
    if (!ehObj(e.d.dimensao)) continue;
    const dim = dimensaoDeObjeto(e.d.dimensao as Record<string, number>);
    dimGrz.set(e.id, dim);
    const si = unidadeOuDiag(texto(e.d.unidade_si), e, '/unidade_si');
    if (si) {
      if (!iguais(si.dim, dim)) diag('erro', 'matematica', 'unidade-incompativel', e, `/unidade_si: ${e.d.unidade_si} tem dimensão ${textoDimensao(si.dim)}, a grandeza declara ${textoDimensao(dim)}`);
      if (Math.abs(si.fator - 1) > 1e-12 || si.deslocamento !== 0) diag('erro', 'matematica', 'unidade-si-incoerente', e, `/unidade_si: ${e.d.unidade_si} não é a unidade SI coerente (fator ${si.fator})`);
    }
    for (const [i, u] of lista(e.d.unidades_aceitas).entries()) {
      if (!ehObj(u)) continue;
      const c = `/unidades_aceitas/${i}`;
      const lida = unidadeOuDiag(texto(u.unidade), e, c);
      if (!lida) continue;
      if (!iguais(lida.dim, dim)) diag('erro', 'matematica', 'unidade-incompativel', e, `${c}: ${u.unidade} tem dimensão ${textoDimensao(lida.dim)}, a grandeza declara ${textoDimensao(dim)}`);
      const fator = typeof u.fator === 'number' ? u.fator : null;
      if (fator !== null && Math.abs(fator - lida.fator) > 1e-12 * Math.max(1, Math.abs(lida.fator))) {
        diag('erro', 'matematica', 'fator-incoerente', e, `${c}: o fator declarado ${fator} difere do fator da unidade ${u.unidade} (${lida.fator})`);
      }
      const desl = typeof u.deslocamento === 'number' ? u.deslocamento : 0;
      if (Math.abs(desl - lida.deslocamento) > 1e-12) diag('erro', 'matematica', 'fator-incoerente', e, `${c}: o deslocamento declarado ${desl} difere do da unidade ${u.unidade} (${lida.deslocamento})`);
    }
  }
  function unidadeOuDiag(t: string, e: Entrada, caminho: string): Unidade | null {
    try {
      return lerUnidade(t);
    } catch (err) {
      diag('erro', 'matematica', 'unidade-invalida', e, `${caminho}: ${(err as Error).message}`);
      return null;
    }
  }
  const NAO_DIMENSIONAL = ' (consistência dimensional não prova validade física)';

  for (const e of registro.filter((x) => x.tipo === 'cst')) {
    const g = texto(e.d.grandeza);
    const dim = dimGrz.get(g);
    const u = texto(e.d.unidade) ? unidadeOuDiag(texto(e.d.unidade), e, '/unidade') : null;
    if (u && dim && !iguais(u.dim, dim)) diag('erro', 'matematica', 'grandeza-incompativel', e, `/unidade: ${e.d.unidade} (${textoDimensao(u.dim)}) não é unidade da grandeza ${g} (${textoDimensao(dim)})`);
  }

  for (const e of registro.filter((x) => x.tipo === 'eq')) {
    const dims = new Map<string, Dimensao>();
    if (ehObj(e.d.variaveis)) {
      for (const [nome, v] of Object.entries(e.d.variaveis)) {
        if (!ehObj(v)) continue;
        const g = texto(v.grandeza);
        const dg = dimGrz.get(g);
        if (!dg) {
          if (g && porId.has(g)) diag('erro', 'matematica', 'grandeza-sem-dimensao', e, `/variaveis/${nome}: ${g} não declara dimensão`);
          continue;
        }
        dims.set(nome, dg);
        if (texto(v.unidade)) {
          const u = unidadeOuDiag(texto(v.unidade), e, `/variaveis/${nome}/unidade`);
          if (u && !iguais(u.dim, dg)) diag('erro', 'matematica', 'grandeza-incompativel', e, `/variaveis/${nome}: a unidade ${v.unidade} (${textoDimensao(u.dim)}) não é da grandeza ${g} (${textoDimensao(dg)})`);
        }
      }
    }
    for (const [i, f] of lista(e.d.formas).entries()) {
      if (!ehObj(f) || !texto(f.expressao)) continue;
      for (const p of conferirExpressao(texto(f.expressao), dims)) {
        diag('erro', 'matematica', p.codigo, e, `/formas/${i} (“${texto(f.nome)}”): ${p.mensagem}${NAO_DIMENSIONAL}`);
      }
    }
  }

  // Arquivos citados pelas entradas.
  for (const e of registro) {
    const ded = texto(e.d.deducao);
    if (ded) {
      const pastaDisciplina = e.arquivo.startsWith('disciplinas/') ? join(raiz, ...e.arquivo.split('/').slice(0, 2)) : dirname(e.abs);
      if (!existsSync(join(pastaDisciplina, ded)) && !existsSync(join(dirname(e.abs), ded))) diag('erro', 'estrutural', 'arquivo-inexistente', e, `/deducao: ${ded} não existe`);
    }
    if (e.tipo === 'prp') {
      const g = ehObj(e.d.gerador) ? texto(e.d.gerador.script) : '';
      if (g && !existsSync(join(repo, g))) diag('erro', 'estrutural', 'arquivo-inexistente', e, `/gerador/script: ${g} não existe`);
      if (ehObj(e.d.arquivo)) {
        const c = texto(e.d.arquivo.caminho);
        const abs = join(repo, c);
        if (!existsSync(abs)) diag('erro', 'estrutural', 'arquivo-inexistente', e, `/arquivo/caminho: ${c} não existe`);
        else if (sha256(abs) !== texto(e.d.arquivo.sha256)) diag('erro', 'estrutural', 'hash-divergente', e, `/arquivo/sha256: o hash de ${c} não confere`);
      }
    }
  }

  // 7. Marcadores no código e títulos de teste.
  const marcadores = [
    ...lerMarcadores(repo, op.pastasApp ?? ['src', 'netlify'], 'app'),
    ...lerMarcadores(repo, op.pastasReferencia ?? ['tools/bcct'], 'referencia'),
  ];
  for (const m of marcadores) {
    for (const id of m.ids) {
      if (!existe(id)) diag('erro', 'computacional', 'marcador-inexistente', { arquivo: m.arquivo }, `linha ${m.linha}: o marcador BCCT aponta para ${id}, que não existe`);
      else if (porId.has(id)) addAresta({ de: id, tipo: 'implementado_em', para: `${m.arquivo}:${m.linha}`, origem: 'gerada', nota: m.ambito });
    }
  }
  const testes = lerTitulosDeTeste(repo, op.pastasTestes ?? ['tests', 'netlify']);
  for (const t of testes) {
    for (const id of t.ids) {
      if (!existe(id)) diag('erro', 'computacional', 'teste-id-inexistente', { arquivo: t.arquivo }, `linha ${t.linha}: o título “${t.titulo}” cita ${id}, que não existe`);
      else if (porId.has(id)) addAresta({ de: id, tipo: 'testado_por', para: `${t.arquivo}:${t.linha}`, origem: 'gerada', nota: t.titulo });
    }
  }

  // 6. Execução dos casos CV.
  const casos: ResultadoCaso[] = [];
  const cvs = registro.filter((e) => e.tipo === 'cv');
  const execucoes = new Map<string, ExecucaoCV>();
  for (const cv of cvs) {
    const x = executarCV(cv, executores, repo, marcadores, diag);
    execucoes.set(cv.id, x);
    casos.push(...x.resultados);
  }
  /** Um caso CV só conta se teve casos e todos passaram (cada um com comparação executada ou recusa por domínio). */
  const passouCV = (id: string) => {
    const rs = casos.filter((c) => c.cv === id);
    return rs.length > 0 && rs.every((c) => c.situacao === 'passou' && (c.comparacoes.length > 0 ? c.comparacoes.every((x) => x.passou) : c.classe === 'dominio'));
  };

  // Evidências estruturadas (K-AUD-05): entrada × caso, com o módulo executado, o hash, o marcador e o oráculo.
  const pastasApp = op.pastasApp ?? ['src', 'netlify'];
  const ambitoDe = (mod: string): 'app' | 'referencia' => marcadores.find((m) => m.arquivo === mod)?.ambito ?? (pastasApp.some((p) => mod === p || mod.startsWith(`${p}/`)) ? 'app' : 'referencia');
  const hashes = new Map<string, string>();
  const hashDe = (mod: string) => {
    if (!hashes.has(mod)) hashes.set(mod, existsSync(join(repo, mod)) ? sha256(join(repo, mod)) : '');
    return hashes.get(mod)!;
  };
  const evidencias: EvidenciaDeVerificacao[] = [];
  for (const cv of cvs) {
    const oraculo = ehObj(cv.d.oraculo) ? { origem: texto(cv.d.oraculo.origem), versao: texto(cv.d.oraculo.versao) } : { origem: '', versao: '' };
    for (const r of lista(cv.d.relacoes).filter(ehObj).filter((x) => x.tipo === 'verifica' || x.tipo === 'valida')) {
      const alvo = porId.get(texto(r.alvo));
      if (!alvo) continue;
      for (const c of casos.filter((x) => x.cv === cv.id)) {
        const ex = tem(executores, c.executor) ? executores[c.executor] : undefined;
        if (!ex) continue;
        const m = marcadores.find((mk) => mk.arquivo === ex.modulo && mk.ids.includes(alvo.id));
        evidencias.push({
          entrada: alvo.id,
          versaoEntrada: typeof alvo.d.versao === 'number' ? alvo.d.versao : 0,
          cv: cv.id,
          versaoCV: typeof cv.d.versao === 'number' ? cv.d.versao : 0,
          proposito: texto(cv.d.proposito),
          independencia: texto(cv.d.independencia),
          relacao: r.tipo as 'verifica' | 'valida',
          caso: c.id,
          executor: c.executor,
          modulo: ex.modulo,
          sha256: hashDe(ex.modulo),
          marcador: m ? `${m.arquivo}:${m.linha}` : null,
          ambito: ambitoDe(ex.modulo),
          oraculo,
          comparacoes: c.comparacoes,
          ...(c.classe ? { classe: c.classe } : {}),
          situacao: c.situacao,
        });
      }
    }
  }

  // Casos listados × relações dos CV.
  const alvosDoCV = (cv: Entrada) => lista(cv.d.relacoes).filter(ehObj).filter((r) => r.tipo === 'verifica' || r.tipo === 'valida').map((r) => texto(r.alvo));
  for (const e of registro) {
    if (!Array.isArray(e.d.casos)) continue;
    for (const c of e.d.casos as unknown[]) {
      const cv = porId.get(texto(c));
      if (cv && cv.tipo === 'cv' && !alvosDoCV(cv).includes(e.id)) diag('erro', 'computacional', 'caso-sem-relacao', e, `/casos: ${cv.id} está listado, mas não declara verifica nem valida ${e.id}`);
    }
  }
  for (const cv of cvs) {
    for (const alvo of alvosDoCV(cv)) {
      const a = porId.get(alvo);
      if (a && Array.isArray(a.d.casos) && !(a.d.casos as unknown[]).includes(cv.id)) diag('aviso', 'computacional', 'caso-nao-listado', a, `${cv.id} verifica ou valida ${a.id}, mas não está em /casos`);
    }
  }

  // 8. Fontes, revisão, validação científica, autorização e estados gerados.
  const fontesDe = (e: Entrada) => lista(e.d.fontes).filter(ehObj);
  for (const f of fontes.values()) {
    if (f.d.acesso === 'direto' && !texto(f.d.hash_original)) diag('aviso', 'cientifica', 'fonte-sem-hash', f, 'fonte de acesso direto sem hash_original do arquivo consultado');
  }
  for (const e of registro) {
    if (e.tipo === 'fonte') continue;
    const nE = nivelDe(ORDEM_E, ehObj(e.d.estado) ? e.d.estado.conteudo : undefined);
    const fs = fontesDe(e);
    if (nE >= 1 && fs.length) {
      const conferida = fs.some((f) => {
        const fonte = fontes.get(texto(f.ref));
        const local = texto(f.local);
        return fonte && fonte.d.acesso !== 'alvo' && local && !/a confirmar/i.test(local);
      });
      if (!conferida) diag('erro', 'cientifica', 'sem-fonte-conferida', e, `${ORDEM_E[nE]} exige ao menos uma fonte consultada (acesso diferente de “alvo”) com local conferido; o resto fica “a confirmar”`);
    }
    for (const f of fs) {
      const fonte = fontes.get(texto(f.ref));
      if (fonte && fonte.d.situacao === 'substituida') diag('aviso', 'cientifica', 'fonte-substituida', e, `cita ${fonte.id}, marcada como substituída${fonte.d.substituida_por ? ` por ${String(fonte.d.substituida_por)}` : ''}`);
    }
  }

  // Escopo declarado nos casos de validação × o que foi executado (K-AUD-09).
  const escopoDoCV = (cv: Entrada): Obj => (ehObj(cv.d.escopo) ? cv.d.escopo : {});
  for (const cv of cvs.filter((x) => x.d.proposito === 'validacao' && ehObj(x.d.escopo))) {
    const esc = escopoDoCV(cv);
    const x = execucoes.get(cv.id)!;
    for (const g of lista(esc.grandezas).map(texto)) {
      const dg = dimGrz.get(g);
      if (dg && !x.dimsComparadas.some((dc) => iguais(dc, dg))) diag('erro', 'cientifica', 'escopo-grandeza-nao-comparada', cv, `escopo.grandezas: ${g} (${textoDimensao(dg)}) não corresponde a nenhuma saída que o caso compara`);
    }
    const faixas = Object.entries(x.faixas);
    if (!faixas.length) continue; // nada executado: os erros de execução já foram dados
    const variam = faixas.filter(([, f]) => f.max > f.min).map(([n, f]) => `${n} de ${fmtSI(f.min)} a ${fmtSI(f.max)} ${f.unidade}`);
    const ab = texto(esc.abrangencia);
    if (ab === 'pontual' && variam.length) diag('erro', 'cientifica', 'escopo-abrangencia-incoerente', cv, `escopo pontual, mas os casos executados variam (${variam.join('; ')})`);
    if (ab === 'regional' && !variam.length) diag('erro', 'cientifica', 'escopo-abrangencia-incoerente', cv, 'escopo regional com um único estado executado: um ponto não cobre uma faixa');
    if (ab === 'abrangente') diag('erro', 'cientifica', 'escopo-abrangencia-incoerente', cv, 'escopo abrangente exige conferir a cobertura de todo o domínio da entrada validada, e o registro ainda não tem domínio estruturado para isso; declare pontual ou regional');
  }
  const validaA = (cv: Entrada, id: string) => lista(cv.d.relacoes).some((r) => ehObj(r) && r.tipo === 'valida' && r.alvo === id);
  /** Casos de validação aprovados de uma entrada: propósito validação, grau experimento ou campo, todos os casos passam. */
  const validacoesAprovadas = (id: string) => cvs.filter((cv) => cv.d.proposito === 'validacao' && validaA(cv, id) && (cv.d.independencia === 'experimento' || cv.d.independencia === 'campo') && passouCV(cv.id));
  const escopoValidacaoDe = (id: string): EscopoValidacao | undefined => {
    const ok = validacoesAprovadas(id).filter((cv) => ehObj(cv.d.escopo));
    if (!ok.length) return undefined;
    const faixas: Record<string, Faixa> = {};
    for (const cv of ok) {
      for (const [n, f] of Object.entries(execucoes.get(cv.id)!.faixas)) {
        const k = faixas[n] && faixas[n].unidade !== f.unidade ? `${n} (${f.unidade})` : n;
        faixas[k] = faixas[k] ? { min: Math.min(faixas[k].min, f.min), max: Math.max(faixas[k].max, f.max), unidade: f.unidade } : { ...f };
      }
    }
    const nivel = Math.max(...ok.map((cv) => ORDEM_ABRANGENCIA.indexOf(texto(escopoDoCV(cv).abrangencia) as (typeof ORDEM_ABRANGENCIA)[number])));
    return {
      abrangencia: ORDEM_ABRANGENCIA[Math.max(0, nivel)],
      grandezas: [...new Set(ok.flatMap((cv) => lista(escopoDoCV(cv).grandezas).map(texto)))].sort(),
      cvs: ok.map((cv) => cv.id).sort(),
      faixas,
    };
  };

  for (const e of registro) {
    if (!ehObj(e.d.estado)) continue;
    const st = e.d.estado;
    const nR = nivelDe(ORDEM_R, e.d.revisao);
    const versao = typeof e.d.versao === 'number' ? e.d.versao : 0;

    // Revisão (K-AUD-07): R2 e R3 pedem registro estruturado da versão atual, por pessoa identificada. A identificação
    // é documental: o compilador não autentica ninguém e não aceita IA como revisor acima de R1.
    const regs = lista(e.d.revisoes).filter(ehObj);
    const nomeDe = (rg: Obj) => (ehObj(rg.revisor) ? texto(rg.revisor.nome) : '');
    regs.forEach((rg, i) => {
      if (nivelDe(ORDEM_R, rg.nivel) >= 2 && RE_AUTOR_IA.test(nomeDe(rg))) diag('erro', 'cientifica', 'revisao-por-ia', e, `/revisoes/${i}: ${texto(rg.nivel)} registrado para “${nomeDe(rg)}”; revisão por IA não passa de R1 (BCCT-06 §3.7, regra 1)`);
      if (typeof rg.versao_revisada === 'number' && rg.versao_revisada > versao) diag('erro', 'cientifica', 'revisao-versao-inexistente', e, `/revisoes/${i}: revisa a versão ${rg.versao_revisada}, mas a entrada está na versão ${versao}`);
    });
    if (nR >= 2) {
      const autores = new Set(lista(e.d.historico).filter(ehObj).map((h) => texto(h.por).trim().toLowerCase()));
      const daVersao = regs.filter((rg) => rg.versao_revisada === versao);
      const ultimo = daVersao[daVersao.length - 1];
      let motivo = '';
      if (!regs.length) motivo = 'nenhum registro em /revisoes (um nome no histórico não é registro de revisão)';
      else if (!ultimo) motivo = `os registros cobrem só versões anteriores (${[...new Set(regs.map((rg) => `v${String(rg.versao_revisada)}`))].join(', ')}); a versão atual v${versao} não foi revisada`;
      else if (ultimo.decisao === 'rejeitada') motivo = `o último registro da versão ${versao} rejeitou a entrada`;
      else if (RE_AUTOR_IA.test(nomeDe(ultimo))) motivo = `o último registro da versão ${versao} é de IA (“${nomeDe(ultimo)}”)`;
      else if (nivelDe(ORDEM_R, ultimo.nivel) < nR) motivo = `o último registro da versão ${versao} é ${texto(ultimo.nivel)}, abaixo de ${texto(e.d.revisao)}`;
      else if (nR >= 3 && autores.has(nomeDe(ultimo).trim().toLowerCase())) motivo = `R3 exige revisor independente, e “${nomeDe(ultimo)}” é autor da entrada (histórico)`;
      else if (nR >= 3 && ultimo.independente !== true) motivo = 'R3 exige revisor independente (independente: true no registro)';
      if (motivo) diag('erro', 'cientifica', 'revisao-sem-registro', e, `${texto(e.d.revisao)} exige registro de revisão humana da versão atual (BCCT-06 §3.7): ${motivo}`);
    }

    // Validação científica (K-AUD-03), pelos critérios do BCCT-10 §1.3, cumulativos: VC1 caso de validação que passa;
    // VC2 com dados independentes do ajuste; VC3 também nas condições de uso do app.
    const nVC = nivelDe(ORDEM_VC, st.validacao);
    if (nVC >= 1) {
      const validacoes = cvs.filter((cv) => cv.d.proposito === 'validacao' && validaA(cv, e.id));
      const independentes = validacoes.filter((cv) => cv.d.independencia === 'experimento' || cv.d.independencia === 'campo');
      const aprovados = validacoesAprovadas(e.id);
      if (!independentes.length) diag('erro', 'cientifica', 'vc-sem-evidencia', e, `${st.validacao} exige um caso CV de validação (independência experimento ou campo) que declare “valida ${e.id}”`);
      else if (!aprovados.length) diag('erro', 'cientifica', 'vc-caso-falhou', e, `${st.validacao}: nenhum caso de validação de ${e.id} passou (${independentes.map((c) => c.id).join(', ')})`);
      const relAjuste = aprovados.map((cv) => `${cv.id}: ${texto(escopoDoCV(cv).relacao_com_o_ajuste) || 'sem escopo'}`).join(', ');
      if (nVC >= 2 && aprovados.length && !aprovados.some((cv) => escopoDoCV(cv).relacao_com_o_ajuste === 'independente-do-ajuste')) {
        diag('erro', 'cientifica', 'vc2-sem-evidencia-independente', e, `${st.validacao} exige confirmação independente (BCCT-10 §1.3): caso de validação aprovado com dados que não participaram do ajuste (escopo.relacao_com_o_ajuste: independente-do-ajuste); há ${relAjuste}`);
      }
      if (nVC >= 3 && aprovados.length && !aprovados.some((cv) => escopoDoCV(cv).condicoes_de_uso_do_app === true)) {
        diag('erro', 'cientifica', 'vc3-sem-condicoes-de-uso', e, `VC3 exige confirmação nas condições de uso do app (fluidos, faixas e equipamentos do campo; BCCT-10 §1.3): nenhum caso aprovado declara escopo.condicoes_de_uso_do_app: true`);
      }
      if (nR < 2) diag('aviso', 'cientifica', 'vc-nao-confirmada', e, `${st.validacao} proposta pelo autor e ainda não confirmada por revisor R2 (BCCT-12 §4.6: “autor propõe; revisor R2 confirma”); revisão atual ${texto(e.d.revisao) || '?'}`);
      const esc = escopoValidacaoDe(e.id);
      const declaradas = [...lista(e.d.grandezas), ...lista(e.d.saidas)].map(texto).filter(Boolean);
      const faltam = declaradas.filter((g) => !esc?.grandezas.includes(g));
      if (esc && faltam.length) {
        const fx = Object.entries(esc.faixas).map(([n, f]) => (f.min === f.max ? `${n} = ${fmtSI(f.min)} ${f.unidade}` : `${n} de ${fmtSI(f.min)} a ${fmtSI(f.max)} ${f.unidade}`)).join('; ');
        diag('info', 'cientifica', 'vc-parcial', e, `${st.validacao} vale só para ${esc.grandezas.join(', ')}, com escopo ${esc.abrangencia} (${fx}; ${esc.cvs.join(', ')}); sem caso de validação: ${faltam.join(', ')}`);
      }
    }
  }

  // CAU sem evidência contrária; RIN coerente com as CAU de que deriva.
  for (const e of causais) {
    const contra = lista(e.d.evidencias_contra);
    if (contra.length === 0) {
      const nE = nivelDe(ORDEM_E, ehObj(e.d.estado) ? e.d.estado.conteudo : undefined);
      if (nE >= 2) diag('erro', 'cientifica', 'cau-sem-evidencia-contra', e, `relação causal em ${ORDEM_E[nE]} com evidencias_contra vazia: vazio quer dizer “não procurado” (BCCT-12 §4.5, regra 2); procure e registre, mesmo que seja para dizer onde se procurou`);
      else diag('aviso', 'cientifica', 'cau-sem-evidencia-contra', e, 'evidencias_contra vazia: busca de evidência contrária ainda não feita');
    }
  }
  const hipoteses: IndiceHipoteses[] = [];
  for (const r of registro.filter((e) => e.tipo === 'rin')) {
    const hip = texto(r.d.hipotese);
    const derivadas = lista(r.d.relacoes).filter(ehObj).filter((x) => x.tipo === 'deriva_de').map((x) => porId.get(texto(x.alvo))).filter((x): x is Entrada => !!x && x.tipo === 'cau');
    for (const c of derivadas) if (texto(c.d.causa) !== hip) diag('erro', 'estrutural', 'rin-hipotese', r, `a hipótese “${hip}” não é a causa de ${c.id} (“${texto(c.d.causa)}”), de que a regra deriva`);
    const evid = lista(r.d.evidencias).filter(ehObj);
    for (const ev of evid) {
      const sentido = ev.condicao === 'acima' ? 'aumenta' : ev.condicao === 'abaixo' ? 'diminui' : null;
      const apoio = derivadas.some((c) => c.d.efeito === ev.sobre && (sentido === null || c.d.sentido === sentido));
      if (!apoio) diag('erro', 'estrutural', 'rin-evidencia-sem-causa', r, `a evidência “${texto(ev.sobre)} ${texto(ev.condicao)}” não corresponde a nenhuma relação causal de que a regra deriva`);
    }
    // Índice estático de hipóteses concorrentes: quem mais produz as mesmas evidências.
    const concorrentes = new Map<string, Entrada[]>();
    for (const c of causais) {
      const causa = texto(c.d.causa);
      if (causa !== hip && evid.some((ev) => ev.sobre === c.d.efeito)) concorrentes.set(causa, [...(concorrentes.get(causa) ?? []), c]);
    }
    const lista_: HipoteseConcorrente[] = [];
    for (const [causa, cs] of concorrentes) {
      const h: HipoteseConcorrente = { causa, compativeis: [], contrarias: [], desconhecidas: [], discriminada: false };
      for (const ev of evid) {
        const sentido = ev.condicao === 'acima' ? 'aumenta' : ev.condicao === 'abaixo' ? 'diminui' : null;
        const rel = cs.filter((c) => c.d.efeito === ev.sobre);
        const rotulo = `${texto(ev.sobre)} ${texto(ev.condicao)}`;
        if (!rel.length || sentido === null) h.desconhecidas.push(rotulo);
        else if (rel.some((c) => c.d.sentido === sentido)) h.compativeis.push(`${rotulo} (${rel.map((c) => c.id).join(', ')})`);
        else h.contrarias.push(`${rotulo} (${rel.map((c) => c.id).join(', ')})`);
      }
      h.discriminada = h.contrarias.length > 0;
      lista_.push(h);
      if (!h.discriminada) {
        diag('aviso', 'cientifica', 'rin-nao-discrimina', r, `as evidências da regra não separam “${hip}” de “${causa}”: compatíveis ${h.compativeis.join('; ') || 'nenhuma'}; sem relação registrada ${h.desconhecidas.join('; ') || 'nenhuma'}`);
      }
    }
    hipoteses.push({ regra: r.id, hipotese: hip, forca: texto(r.d.forca) || undefined, concorrentes: lista_.sort((a, b) => a.causa.localeCompare(b.causa)) });
  }

  // OPO formalizada: o título é o da tabela do BCCT-10.
  for (const e of registro.filter((x) => x.tipo === 'opo')) {
    const doc = catalogo.get(e.id);
    if (doc?.celulas && doc.celulas.length > 1) {
      const norm = (s: string) => s.replace(/[“”"*]/g, '').replace(/\s+/g, ' ').trim();
      if (!doc.celulas.some((c) => norm(c) === norm(texto(e.d.titulo)))) diag('aviso', 'estrutural', 'titulo-diverge-do-documento', e, `o título não é nenhuma das células da linha de ${e.id} em ${doc.origem} (${doc.celulas.join(' | ')})`);
    }
  }

  // Estados gerados e autorização.
  // Dependências computacionais (K-AUD-06): só depende_de e deriva_de, explícitas ou implícitas, propagam autorização.
  const depsComputacionais = new Map<string, string[]>();
  for (const a of arestas) if (FAMILIA_DEPENDENCIA.includes(a.tipo) && (a.origem === 'explicita' || a.origem === 'implicita')) depsComputacionais.set(a.de, [...(depsComputacionais.get(a.de) ?? []), a.para]);
  const autorizacaoDe = (id: string) => {
    const x = porId.get(id);
    return x && ehObj(x.d.estado) ? texto(x.d.estado.autorizacao) : undefined;
  };
  /** Caminho mais curto até cada entrada em A0 alcançável por dependência computacional, direta ou transitiva. */
  const caminhosAteA0 = (id: string): string[][] => {
    const achados: string[][] = [];
    const vistos = new Set([id]);
    const fila: string[][] = [[id]];
    while (fila.length) {
      const cam = fila.shift()!;
      for (const prox of [...(depsComputacionais.get(cam[cam.length - 1]) ?? [])].sort()) {
        if (vistos.has(prox)) continue;
        vistos.add(prox);
        const novo = [...cam, prox];
        if (autorizacaoDe(prox) === 'A0') achados.push(novo);
        fila.push(novo);
      }
    }
    return achados;
  };

  const estados: EstadoCompilado[] = [];
  for (const e of registro) {
    if (e.tipo === 'fonte') continue;
    const st = ehObj(e.d.estado) ? e.d.estado : {};
    const noApp = marcadores.some((m) => m.ambito === 'app' && m.ids.includes(e.id));
    // X1 (K-AUD-05): caso de verificação que passa executando um módulo do app que tem o marcador desta entrada. Título
    // de teste com o ID e caso que executa só a implementação de referência não bastam.
    const verificado = cvs.some((cv) => cv.d.proposito === 'verificacao' && passouCV(cv.id) && evidencias.some((ev) => ev.cv === cv.id && ev.entrada === e.id && ev.ambito === 'app' && ev.marcador !== null));
    const usado = arestas.some((a) => a.de === e.id && a.tipo === 'usado_por' && a.origem === 'explicita');
    const escopoValidacao = ehObj(e.d.estado) && nivelDe(ORDEM_VC, st.validacao) >= 1 ? escopoValidacaoDe(e.id) : undefined;
    const est: EstadoCompilado = {
      id: e.id,
      tipo: e.tipo,
      natureza: texto(e.d.natureza) || undefined,
      conteudo: texto(st.conteudo) || undefined,
      validacao: texto(st.validacao) || undefined,
      autorizacao: texto(st.autorizacao) || undefined,
      revisao: texto(e.d.revisao) || undefined,
      execucao: noApp && verificado ? 'X1' : 'X0',
      uso: usado ? 'U1' : 'U0',
      ...(escopoValidacao ? { escopoValidacao } : {}),
    };
    estados.push(est);
    const A = est.autorizacao;
    if (noApp && !verificado) diag('erro', 'computacional', 'implementado-sem-verificacao', e, 'há marcador BCCT no código do app, mas nenhum caso de verificação que passe executa esse código (título de teste com o ID é rastreabilidade, não evidência; caso que executa só a implementação de referência não verifica o app)');
    if (noApp && A === 'A0') diag('erro', 'autorizacao', 'execucao-sem-autorizacao', e, 'código do app marcado com esta entrada, que está em A0: só o Júlio autoriza uso operacional (regra de ouro)');
    if (est.execucao === 'X1' && est.conteudo !== 'E3') diag('erro', 'autorizacao', 'x1-sem-e3', e, `implementada no app com conteúdo ${est.conteudo ?? '?'}; implementar exige E3`);
    if (usado && A === 'A0') diag('aviso', 'autorizacao', 'uso-sem-autorizacao', e, 'usado_por declara uso no app, mas a entrada está em A0: pendência para o Júlio (A1 ou AL), nada é autorizado automaticamente');
    if (usado && !noApp) diag('aviso', 'computacional', 'uso-sem-marcador', e, 'usado_por declara uso no app, mas nenhum código do app tem o marcador BCCT desta entrada: a associação entre a funcionalidade e este conhecimento não foi conferida no código');
    if (A === 'AL' && !usado && !noApp) diag('erro', 'autorizacao', 'al-sem-uso', e, 'AL (legado autorizado) só cabe em conhecimento que o app já usa: declare usado_por ou marque o código');
    if (A === 'A1' || A === 'AL' || (noApp && A !== 'A0')) {
      const caminhos = caminhosAteA0(e.id);
      const texto_ = caminhos.map((c) => c.join(' → ')).join('; ');
      if (caminhos.length) {
        if (noApp) diag('erro', 'autorizacao', 'execucao-dependencia-sem-autorizacao', e, `o código do app executa esta entrada, que depende computacionalmente de conhecimento não autorizado (A0): ${texto_}`);
        if (A === 'A1') diag('erro', 'autorizacao', 'autorizacao-dependencia', e, `autorizada (A1), mas depende computacionalmente, direta ou transitivamente, de entradas em A0: ${texto_}. Referência conceitual (grandeza, aproximação, hierarquia) e bibliográfica (fonte) não contam`);
        if (A === 'AL') diag('aviso', 'autorizacao', 'autorizacao-dependencia-legado', e, `legado em uso (AL) que depende computacionalmente de entradas em A0: ${texto_}. Pendência para o Júlio; a documentação continua`);
      }
    }
  }

  const porTipo: Partial<Record<Tipo, number>> = {};
  for (const e of registro) porTipo[e.tipo] = (porTipo[e.tipo] ?? 0) + 1;
  return {
    entradas: registro.length,
    porTipo,
    diagnosticos: diags,
    arestas,
    estados,
    casos,
    hipoteses,
    marcadores,
    testes: testes.filter((t) => t.ids.length),
    evidencias,
    erros: diags.filter((d) => d.nivel === 'erro').length,
    avisos: diags.filter((d) => d.nivel === 'aviso').length,
  };
}

// ---------------------------------------------------------------------------------------------- casos CV

type Diag = (nivel: Nivel, camada: Camada, codigo: string, e: { id?: string; arquivo?: string } | undefined, mensagem: string) => void;

interface ValorLido {
  si: number;
  texto: string;
  unidade: Unidade;
  unidadeTexto: string;
}

/** Literal decimal: nada de expressão, NaN ou Infinity. */
const RE_LITERAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

function lerValor(v: unknown, unidadePadrao: string): ValorLido | string {
  let bruto: string;
  let ut: string;
  if (typeof v === 'number') {
    bruto = String(v);
    ut = unidadePadrao;
  } else if (ehObj(v)) {
    bruto = typeof v.valor === 'number' ? String(v.valor) : texto(v.valor);
    ut = texto(v.unidade) || unidadePadrao;
  } else return 'valor sem a forma {valor, unidade}';
  // Só literal numérico: nada de expressão.
  if (!RE_LITERAL.test(bruto.trim())) return `“${bruto}” não é literal numérico`;
  let unidade: Unidade;
  try {
    unidade = lerUnidade(ut);
  } catch (e) {
    return (e as Error).message;
  }
  // Conversão em decimal exato (paraSIExato): evita que 0,01 °C caia 1 ulp abaixo de 273,16 K.
  return { si: paraSIExato(bruto, unidade), texto: bruto.trim(), unidade, unidadeTexto: ut };
}

/** Meio algarismo do último dígito impresso, na unidade do valor (ex.: "2500.5e3" → 50). */
export function meioUltimoAlgarismo(literal: string): number {
  const m = /^[+-]?(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(literal.trim());
  if (!m) return NaN;
  const decimais = (m[2] ?? '').length;
  const exp = Number(m[3] ?? 0);
  return 0.5 * 10 ** (exp - decimais);
}

/** Classe de uma exceção lançada pelo executor (K-AUD-04). */
function classificarExcecao(e: unknown): { classe: ClasseFalha; mensagem: string } {
  if (e instanceof ErroDeDominio) return { classe: 'dominio', mensagem: e.message };
  if (e instanceof ErroDeEntrada) return { classe: 'entrada-invalida', mensagem: e.message };
  if (e instanceof TypeError || e instanceof ReferenceError || e instanceof SyntaxError) return { classe: 'implementacao', mensagem: `${e.name}: ${e.message}` };
  if (e instanceof RangeError) return { classe: 'computacional', mensagem: `${e.name}: ${e.message}` };
  if (e instanceof Error) return { classe: 'inesperada', mensagem: `${e.name}: ${e.message}` };
  return { classe: 'inesperada', mensagem: `valor lançado que não é Error: ${String(e)}` };
}

// ------------------------------------------------------------------------------------------- tolerâncias (K-AUD-08)

interface Criterio {
  tipo: TipoTolerancia;
  texto: string;
  limite: number | null;
  passa(obtido: number): boolean;
  aviso?: { codigo: string; mensagem: string };
}
interface ProblemaCriterio {
  codigo: string;
  mensagem: string;
}
/** Chaves aceitas em cada tipo de tolerância. */
const CHAVES_CRITERIO: Record<TipoTolerancia, readonly string[]> = {
  computacional: ['tipo', 'absoluta', 'unidade', 'relativa', 'meio_ultimo_algarismo'],
  'erro-de-modelo': ['tipo', 'absoluta', 'unidade', 'relativa', 'desvio_relativo_entre'],
  'incerteza-experimental': ['tipo', 'incerteza_da_referencia'],
};
const finitoNaoNegativo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const fmtSI = (x: number) => Number(x.toPrecision(10)).toString();

/** Valor de uma diferença (tolerância ou incerteza): só o fator da unidade, sem o deslocamento de escala (°C × K). */
function lerDiferenca(valor: unknown, unidadeTexto: string, dimSaida: Dimensao): number | string {
  const bruto = typeof valor === 'number' ? String(valor) : texto(valor);
  if (!RE_LITERAL.test(bruto.trim())) return `“${bruto}” não é número finito`;
  if (!unidadeTexto) return 'valor sem unidade: a tolerância absoluta e a incerteza declaram a unidade';
  let u: Unidade;
  try {
    u = lerUnidade(unidadeTexto);
  } catch (e) {
    return (e as Error).message;
  }
  if (!iguais(u.dim, dimSaida)) return `a unidade ${unidadeTexto} (${textoDimensao(u.dim)}) não é da grandeza da saída (${textoDimensao(dimSaida)})`;
  const x = Number(bruto) * u.fator;
  if (!finitoNaoNegativo(x)) return `“${bruto}” deve ser finito e não negativo`;
  return x;
}

/**
 * Lê o critério de aceitação de uma saída. Sem tolerância universal: cada caso declara o tipo (computacional, erro de
 * modelo ou incerteza experimental) e o critério; validação compara com a incerteza da referência.
 */
function lerCriterio(tol: unknown, esperado: ValorLido, proposito: string): Criterio | ProblemaCriterio {
  const invalida = (m: string): ProblemaCriterio => ({ codigo: 'tolerancia-invalida', mensagem: m });
  if (tol === undefined) return { codigo: 'tolerancia-ausente', mensagem: 'sem tolerância para o caso (nem padrao nem por_caso)' };
  if (typeof tol === 'number') return { codigo: 'tolerancia-sem-tipo', mensagem: `a tolerância ${tol} é um número solto: declare o tipo e o critério` };
  if (!ehObj(tol)) return invalida(`tolerância “${texto(tol) || String(tol)}” não é legível por máquina`);
  const tipo = texto(tol.tipo);
  if (!tipo) return { codigo: 'tolerancia-sem-tipo', mensagem: 'a tolerância não declara o tipo (computacional, erro-de-modelo ou incerteza-experimental)' };
  if (!tem(CHAVES_CRITERIO, tipo)) return invalida(`tipo de tolerância “${tipo}” desconhecido`);
  const t = tipo as TipoTolerancia;
  const coerentes: TipoTolerancia[] = proposito === 'validacao' ? ['incerteza-experimental'] : ['computacional', 'erro-de-modelo'];
  if (!coerentes.includes(t)) {
    return {
      codigo: 'tolerancia-incoerente',
      mensagem: proposito === 'validacao' ? `validação compara com a incerteza da medição, não com tolerância “${t}”` : `verificação compara implementações ou formulações, não medições: tolerância “${t}” não cabe`,
    };
  }
  const extras = Object.keys(tol).filter((k) => !CHAVES_CRITERIO[t].includes(k));
  if (extras.length) return invalida(`chave desconhecida para o tipo ${t}: ${extras.join(', ')}`);
  const esp = esperado.si;
  const dim = esperado.unidade.dim;
  const absoluto = (limite: number, descricao: string, folga = 1): Criterio | ProblemaCriterio => {
    if (limite < Number.EPSILON * Math.abs(esp)) {
      return { codigo: 'tolerancia-abaixo-da-precisao', mensagem: `limite ${fmtSI(limite)} menor que a resolução do ponto flutuante em ${fmtSI(esp)} (${fmtSI(Number.EPSILON * Math.abs(esp))}): o resultado dependeria do arredondamento` };
    }
    return { tipo: t, texto: descricao, limite, passa: (ob) => Math.abs(ob - esp) <= limite * folga };
  };

  if (t === 'incerteza-experimental') {
    const u = tol.incerteza_da_referencia;
    if (!ehObj(u)) return invalida('validação exige incerteza_da_referencia: {valor, unidade, natureza}');
    const extrasU = Object.keys(u).filter((k) => !['valor', 'unidade', 'natureza', 'k'].includes(k));
    if (extrasU.length) return invalida(`incerteza_da_referencia: chave desconhecida ${extrasU.join(', ')}`);
    const valor = lerDiferenca(u.valor, texto(u.unidade), dim);
    if (typeof valor === 'string') return invalida(`incerteza_da_referencia: ${valor}`);
    const natureza = texto(u.natureza);
    if (!['padrao', 'expandida', 'a-confirmar'].includes(natureza)) return invalida('incerteza_da_referencia.natureza: padrao, expandida ou a-confirmar');
    let U = valor;
    let descricao = `|Δ| ≤ U = ${fmtSI(U)} (incerteza ${natureza} da referência)`;
    if (natureza === 'padrao') {
      if (typeof u.k !== 'number' || !Number.isFinite(u.k) || u.k <= 0) return invalida('incerteza padrão sem fator de abrangência k (número positivo)');
      U = u.k * valor;
      descricao = `|Δ| ≤ k·u = ${u.k}·${fmtSI(valor)} = ${fmtSI(U)}`;
    } else if (u.k !== undefined) return invalida('fator de abrangência k só com incerteza padrão');
    const r = absoluto(U, descricao);
    if ('passa' in r && natureza === 'a-confirmar') {
      r.aviso = { codigo: 'incerteza-da-referencia-a-confirmar', mensagem: `a incerteza da referência (${texto(u.valor)} ${texto(u.unidade)}) é usada como está: a fonte consultada não diz se é padrão ou expandida, nem o fator de abrangência` };
    }
    return r;
  }

  if (tol.desvio_relativo_entre !== undefined) {
    const f = tol.desvio_relativo_entre;
    if (Object.keys(tol).some((k) => k !== 'tipo' && k !== 'desvio_relativo_entre')) return invalida('desvio_relativo_entre não se combina com outro critério');
    if (!Array.isArray(f) || f.length !== 2 || !f.every((x) => typeof x === 'number' && Number.isFinite(x)) || (f[0] as number) > (f[1] as number)) {
      return invalida('desvio_relativo_entre: dois números finitos [mínimo, máximo], com mínimo ≤ máximo');
    }
    if (esp === 0) return { codigo: 'tolerancia-indefinida-em-zero', mensagem: 'desvio relativo indefinido com valor esperado zero' };
    const [a, b] = f as number[];
    return { tipo: t, texto: `desvio relativo em [${a}, ${b}]`, limite: null, passa: (ob) => (ob - esp) / Math.abs(esp) >= a && (ob - esp) / Math.abs(esp) <= b };
  }

  if (tol.meio_ultimo_algarismo !== undefined) {
    if (tol.meio_ultimo_algarismo !== true || Object.keys(tol).some((k) => k !== 'tipo' && k !== 'meio_ultimo_algarismo')) return invalida('meio_ultimo_algarismo: true, sozinho');
    const m = meioUltimoAlgarismo(esperado.texto) * esperado.unidade.fator;
    // Folga de 1e-12 para o caso em que o desvio é exatamente meio algarismo e o ponto flutuante arredonda para cima.
    return absoluto(m, `|Δ| ≤ ${fmtSI(m)} (meio algarismo de “${esperado.texto}”)`, 1 + 1e-12);
  }

  const temA = tol.absoluta !== undefined;
  const temR = tol.relativa !== undefined;
  if (!temA && !temR) return invalida('sem critério: absoluta (com unidade), relativa, absoluta + relativa, meio_ultimo_algarismo ou desvio_relativo_entre');
  let a = 0;
  if (temA) {
    if (typeof tol.absoluta !== 'number') return invalida('absoluta deve ser número');
    const x = lerDiferenca(tol.absoluta, texto(tol.unidade), dim);
    if (typeof x === 'string') return invalida(`absoluta: ${x}`);
    a = x;
  } else if (tol.unidade !== undefined) return invalida('unidade sem absoluta');
  if (temR && !finitoNaoNegativo(tol.relativa)) return invalida('relativa deve ser número finito e não negativo');
  const r = temR ? (tol.relativa as number) : 0;
  if (!temA && esp === 0) return { codigo: 'tolerancia-indefinida-em-zero', mensagem: 'só tolerância relativa com valor esperado zero: o limite seria zero; declare também uma tolerância absoluta' };
  const limite = a + r * Math.abs(esp);
  const descricao = temA && temR ? `|Δ| ≤ ${fmtSI(a)} + ${r}·|esperado| = ${fmtSI(limite)}` : temA ? `|Δ| ≤ ${fmtSI(a)}` : `|Δ| ≤ ${r}·|esperado| = ${fmtSI(limite)}`;
  return absoluto(limite, descricao);
}

// ------------------------------------------------------------------------------------------- execução

interface ExecucaoCV {
  resultados: ResultadoCaso[];
  /** Envoltória das entradas dos casos executados que esperam valor (não as recusas), em SI. */
  faixas: Record<string, Faixa>;
  /** Dimensões das saídas efetivamente comparadas. */
  dimsComparadas: Dimensao[];
  modulos: string[];
}

function executarCV(cv: Entrada, executores: Readonly<Record<string, Executor>>, repo: string, marcadores: Marcador[], diag: Diag): ExecucaoCV {
  const d = cv.d;
  const out: ExecucaoCV = { resultados: [], faixas: {}, dimsComparadas: [], modulos: [] };
  const entrada = ehObj(d.entrada) ? d.entrada : null;
  const saida = ehObj(d.saida_esperada) ? d.saida_esperada : null;
  const nE = nivelDe(ORDEM_E, ehObj(d.estado) ? d.estado.conteudo : undefined);
  if (!entrada || !saida || (nE < 2 && !Array.isArray(entrada.casos))) {
    // Rascunho (E0, E1) pode ter entrada em prosa; formalizado (E2, E3) não.
    if (nE >= 2) diag('erro', 'computacional', 'caso-nao-executavel', cv, 'caso em E2 ou E3 sem entrada e saída legíveis por máquina');
    return out;
  }
  const proposito = texto(d.proposito);
  const independencia = texto(d.independencia);

  // 0. Estrutura e identidade, antes de executar qualquer coisa (K-AUD-01, K-AUD-02).
  let estruturaOk = true;
  const erroCV = (codigo: string, mensagem: string) => {
    diag('erro', 'computacional', codigo, cv, mensagem);
    estruturaOk = false;
  };
  const casosEntrada = lista(entrada.casos);
  const casosSaida = lista(saida.casos);
  if (casosEntrada.length === 0) erroCV('cv-sem-casos', 'nenhum caso em entrada.casos: um caso CV sem caso executável não verifica nem valida nada');
  const rotulos = (xs: unknown[], onde: string) => {
    const vistos = new Set<string>();
    const minusculos = new Set<string>();
    xs.forEach((c, i) => {
      const r = ehObj(c) ? c.rotulo : undefined;
      if (typeof r !== 'string' || !RE_ROTULO.test(r)) {
        erroCV('rotulo-invalido', `${onde}/${i}: rótulo ${JSON.stringify(r ?? null)} fora do formato (letras sem acento, algarismos e hífens): ele forma o identificador ${cv.id}/<rótulo>`);
        return;
      }
      if (minusculos.has(r.toLowerCase())) erroCV('rotulo-duplicado', `${onde}: o rótulo “${r}” aparece mais de uma vez (sem distinguir maiúscula); o identificador ${cv.id}/${r} seria ambíguo`);
      minusculos.add(r.toLowerCase());
      vistos.add(r);
    });
    return vistos;
  };
  const rotEntrada = rotulos(casosEntrada, 'entrada.casos');
  const rotSaida = rotulos(casosSaida, 'saida_esperada.casos');
  for (const r of rotSaida) if (!rotEntrada.has(r)) erroCV('saida-sem-caso', `a saída esperada “${r}” não tem caso de entrada com o mesmo rótulo`);
  const tol = d.tolerancia;
  if (ehObj(tol)) {
    const extras = Object.keys(tol).filter((k) => !['padrao', 'por_caso', 'justificativa'].includes(k));
    if (extras.length) erroCV('tolerancia-invalida', `a tolerância do caso CV tem só padrao, por_caso e justificativa (chave a mais: ${extras.join(', ')})`);
  }
  const porCaso = ehObj(tol) && ehObj(tol.por_caso) ? tol.por_caso : {};
  for (const k of Object.keys(porCaso)) if (!rotEntrada.has(k)) erroCV('tolerancia-sem-caso', `tolerancia.por_caso.${k} não corresponde a nenhum caso de entrada`);
  const padrao = ehObj(tol) ? tol.padrao : tol;
  if (!estruturaOk) {
    for (const c of casosEntrada) {
      const rotulo = ehObj(c) ? texto(c.rotulo) : '';
      out.resultados.push({ id: `${cv.id}/${rotulo}`, cv: cv.id, rotulo, executor: texto(ehObj(c) ? c.executor : '') || texto(entrada.executor), proposito, independencia, situacao: 'nao-executado', classe: 'configuracao', motivo: 'o caso CV tem erro de estrutura ou de identidade; nenhum caso foi executado', comparacoes: [] });
    }
    return out;
  }
  const saidas = new Map(casosSaida.map((c) => [texto((c as Obj).rotulo), c as Obj]));
  const modulosUsados = new Set<string>();
  const avisos = new Map<string, string>();

  for (const c of casosEntrada as Obj[]) {
    const rotulo = texto(c.rotulo);
    const id = `${cv.id}/${rotulo}`;
    const nomeEx = texto(c.executor) || texto(entrada.executor);
    const base: ResultadoCaso = { id, cv: cv.id, rotulo, executor: nomeEx, proposito, independencia, situacao: 'nao-executado', comparacoes: [] };
    const falhar = (codigo: string, classe: ClasseFalha | undefined, motivo: string, comparacoes: ComparacaoSaida[] = []) => {
      diag('erro', 'computacional', codigo, cv, `caso “${rotulo}”: ${motivo}`);
      out.resultados.push({ ...base, situacao: 'falhou', ...(classe ? { classe } : {}), motivo, comparacoes });
    };
    const ex = tem(executores, nomeEx) ? executores[nomeEx] : undefined;
    if (!ex) {
      falhar('executor-inexistente', 'configuracao', `o executor “${nomeEx}” não está registrado em tools/bcct/referencia/executores.ts`);
      continue;
    }
    if (!existsSync(join(repo, ex.modulo))) {
      falhar('executor-modulo-inexistente', 'configuracao', `o módulo ${ex.modulo} do executor ${nomeEx} não existe`);
      continue;
    }
    modulosUsados.add(ex.modulo);
    const esperado = saidas.get(rotulo);
    if (!esperado) {
      falhar('caso-sem-saida', 'configuracao', 'sem saída esperada com o mesmo rótulo');
      continue;
    }
    const nomesSaida = Object.keys(esperado).filter((k) => k !== 'rotulo' && k !== 'recusa');
    if (esperado.recusa !== undefined && esperado.recusa !== true) {
      falhar('valor-invalido', 'configuracao', '“recusa” só aceita true');
      continue;
    }
    const recusa = esperado.recusa === true;
    if (recusa && nomesSaida.length) {
      falhar('recusa-com-saida', 'configuracao', 'o caso espera recusa e também declara saídas: é um ou outro');
      continue;
    }
    if (!recusa && nomesSaida.length === 0) {
      falhar('caso-sem-comparacao', 'configuracao', 'o caso não declara nenhuma saída esperada nem recusa: não há o que comparar');
      continue;
    }
    // Entradas: nomes e grandezas iguais às do executor.
    const args: Record<string, number> = {};
    const desconhecida = Object.keys(c).find((k) => k !== 'rotulo' && k !== 'executor' && !tem(ex.entradas, k));
    if (desconhecida) {
      falhar('entrada-desconhecida', 'configuracao', `a entrada “${desconhecida}” não é do executor ${nomeEx} (${Object.keys(ex.entradas).join(', ')})`);
      continue;
    }
    let problema: [string, string] | null = null;
    for (const [nome, uEx] of Object.entries(ex.entradas)) {
      if (!tem(c, nome)) {
        problema = ['entrada-faltante', `falta a entrada “${nome}”`];
        break;
      }
      const v = lerValor(c[nome], uEx);
      if (typeof v === 'string') {
        problema = ['valor-invalido', `entrada “${nome}”: ${v}`];
        break;
      }
      const ue = lerUnidade(uEx);
      if (!iguais(v.unidade.dim, ue.dim)) {
        problema = ['grandeza-incompativel', `entrada “${nome}” em ${v.unidadeTexto} (${textoDimensao(v.unidade.dim)}), o executor espera ${uEx} (${textoDimensao(ue.dim)})`];
        break;
      }
      args[nome] = (v.si - ue.deslocamento) / ue.fator;
    }
    if (problema) {
      falhar(problema[0], 'configuracao', problema[1]);
      continue;
    }
    if (!recusa) {
      for (const [nome, x] of Object.entries(args)) {
        const f = out.faixas[nome];
        out.faixas[nome] = f ? { min: Math.min(f.min, x), max: Math.max(f.max, x), unidade: f.unidade } : { min: x, max: x, unidade: ex.entradas[nome] };
      }
    }

    // Execução.
    let obtido: unknown = null;
    let falha: { classe: ClasseFalha; mensagem: string } | null = null;
    try {
      obtido = ex.executar(args);
    } catch (e) {
      falha = classificarExcecao(e);
    }
    if (recusa) {
      if (falha?.classe === 'dominio') out.resultados.push({ ...base, situacao: 'passou', classe: 'dominio', motivo: `recusado por violação de domínio, como esperado: ${falha.mensagem}` });
      else if (falha) falhar('caso-falhou', falha.classe, `esperava recusa por violação de domínio; a implementação falhou de outro jeito (${falha.classe}): ${falha.mensagem}`);
      else falhar('caso-falhou', undefined, 'esperava recusa (fora do domínio), mas o executor devolveu valor');
      continue;
    }
    if (falha) {
      falhar('caso-falhou', falha.classe, falha.classe === 'dominio' ? `recusado por violação de domínio, mas o caso esperava valor: ${falha.mensagem}` : `o executor falhou (${falha.classe}): ${falha.mensagem}`);
      continue;
    }
    // Forma do resultado: objeto com um número finito para cada saída declarada pelo executor (K-AUD-01).
    if (!ehObj(obtido)) {
      falhar('executor-saida-invalida', 'implementacao', 'o executor não devolveu um objeto de saídas');
      continue;
    }
    const resultado = obtido;
    const formaRuim = Object.keys(ex.saidas).filter((n) => !tem(resultado, n) || typeof resultado[n] !== 'number');
    const naoFinitas = Object.keys(ex.saidas).filter((n) => typeof resultado[n] === 'number' && !Number.isFinite(resultado[n]));
    if (formaRuim.length) {
      falhar('executor-saida-invalida', 'implementacao', `saída ausente ou não numérica: ${formaRuim.map((n) => `${n} (${tem(resultado, n) ? typeof resultado[n] : 'ausente'})`).join(', ')}`);
      continue;
    }
    if (naoFinitas.length) {
      falhar('executor-saida-invalida', 'computacional', `saída não finita: ${naoFinitas.map((n) => `${n} = ${String(resultado[n])}`).join(', ')}`);
      continue;
    }

    // Comparações.
    const tolCaso = tem(porCaso, rotulo) ? porCaso[rotulo] : padrao;
    const comparacoes: ComparacaoSaida[] = [];
    let erro: [string, string] | null = null;
    for (const nome of nomesSaida) {
      if (!tem(ex.saidas, nome)) {
        erro = ['saida-desconhecida', `a saída “${nome}” não é do executor ${nomeEx}`];
        break;
      }
      const v = lerValor(esperado[nome], ex.saidas[nome]);
      if (typeof v === 'string') {
        erro = ['valor-invalido', `saída “${nome}”: ${v}`];
        break;
      }
      const us = lerUnidade(ex.saidas[nome]);
      if (!iguais(v.unidade.dim, us.dim)) {
        erro = ['grandeza-incompativel', `saída “${nome}” em ${v.unidadeTexto}; o executor devolve ${ex.saidas[nome]}`];
        break;
      }
      const crit = lerCriterio(tolCaso, v, proposito);
      if (!('passa' in crit)) {
        erro = [crit.codigo, `saída “${nome}”: ${crit.mensagem}`];
        break;
      }
      if (crit.aviso) avisos.set(crit.aviso.codigo, crit.aviso.mensagem);
      const ob = us.fator * (resultado[nome] as number) + us.deslocamento;
      comparacoes.push({
        id: `${id}/${nome}`,
        saida: nome,
        esperado: v.si,
        obtido: ob,
        criterio: crit.texto,
        limite: crit.limite,
        tipoTolerancia: crit.tipo,
        desvioRelativo: v.si !== 0 ? (ob - v.si) / Math.abs(v.si) : null,
        passou: Number.isFinite(ob) && crit.passa(ob),
      });
      out.dimsComparadas.push(us.dim);
    }
    if (erro) {
      falhar(erro[0], 'configuracao', erro[1], comparacoes);
      continue;
    }
    if (comparacoes.some((x) => !x.passou)) {
      const ruins = comparacoes.filter((x) => !x.passou).map((x) => `${x.saida}: esperado ${x.esperado}, obtido ${x.obtido} (${x.criterio})`);
      diag('erro', 'computacional', 'caso-falhou', cv, `caso “${rotulo}”: ${ruins.join('; ')}`);
      out.resultados.push({ ...base, situacao: 'falhou', comparacoes });
    } else out.resultados.push({ ...base, situacao: 'passou', comparacoes });
  }
  for (const [codigo, mensagem] of avisos) diag('aviso', codigo === 'incerteza-da-referencia-a-confirmar' ? 'cientifica' : 'computacional', codigo, cv, mensagem);

  // Independência do oráculo: o script que gerou o esperado não pode usar o módulo testado.
  const textoOraculo = [ehObj(d.oraculo) ? Object.values(d.oraculo).map(texto).join(' ') : '', ehObj(tol) ? texto(tol.justificativa) : ''].join(' ');
  for (const script of new Set(textoOraculo.match(/tools\/[\w./-]+\.(?:py|ts|js|mjs)/g) ?? [])) {
    if (script.split('/').includes('..')) {
      diag('erro', 'computacional', 'oraculo-caminho-invalido', cv, `o caminho do oráculo ${script} sai da pasta tools/`);
      continue;
    }
    const abs = join(repo, script);
    if (!existsSync(abs)) {
      diag('erro', 'computacional', 'oraculo-inexistente', cv, `o oráculo cita ${script}, que não existe`);
      continue;
    }
    for (const mod of modulosUsados) {
      if (script === mod) diag('erro', 'computacional', 'oraculo-circular', cv, `o oráculo ${script} é o próprio módulo testado`);
      else if (importa(abs, mod)) diag('erro', 'computacional', 'oraculo-dependente', cv, `o oráculo ${script} importa ou executa ${mod}, o módulo testado: o esperado não é independente`);
    }
  }
  // Cada entrada verificada ou validada precisa de marcador num módulo executado (K-AUD-05, K-AUD-10).
  for (const r of lista(d.relacoes).filter(ehObj).filter((x) => x.tipo === 'verifica' || x.tipo === 'valida')) {
    const alvo = texto(r.alvo);
    const marcado = [...modulosUsados].some((mod) => marcadores.some((m) => m.arquivo === mod && m.ids.includes(alvo)));
    if (modulosUsados.size && !marcado) {
      diag('erro', 'computacional', 'evidencia-sem-implementacao', cv, `declara “${texto(r.tipo)} ${alvo}”, mas nenhum módulo executado (${[...modulosUsados].join(', ')}) tem marcador BCCT de ${alvo}: o caso não mostra nada sobre essa entrada`);
    }
  }
  out.modulos = [...modulosUsados].sort();
  return out;
}

/** O script importa (ou chama) o módulo? Checagem sintática das linhas de import, require e subprocesso. */
function importa(scriptAbs: string, modulo: string): boolean {
  const fonte = readFileSync(scriptAbs, 'utf8');
  const semExt = modulo.replace(/\.[cm]?[jt]s$/, '');
  const base = basename(semExt);
  const ext = extname(scriptAbs);
  if (ext === '.py') {
    const linhas = fonte.split('\n').filter((l) => /^\s*(import|from)\s|subprocess|os\.system|open\(/.test(l));
    return linhas.some((l) => l.includes(base) || l.includes('referencia'));
  }
  const specs = [...fonte.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)['"]([^'"]+)['"]/g)].map((m) => m[1]);
  return specs.some((s) => {
    if (!s.startsWith('.')) return false;
    const alvo = barra(join(dirname(scriptAbs), s)).replace(/\.[cm]?[jt]s$/, '');
    return alvo.endsWith(semExt);
  });
}

// ---------------------------------------------------------------------------------------------- varreduras

function percorrer(o: unknown, caminho: string, cb: (valor: string, caminho: string, chave: string) => void, chave = ''): void {
  if (typeof o === 'string') cb(o, caminho, chave);
  else if (Array.isArray(o)) o.forEach((x, i) => percorrer(x, `${caminho}/${i}`, cb, chave));
  else if (ehObj(o)) for (const [k, v] of Object.entries(o)) percorrer(v, `${caminho}/${k}`, cb, k);
}

function acharCiclos(arestas: Pick<Aresta, 'de' | 'para'>[]): string[][] {
  const adj = new Map<string, string[]>();
  for (const a of arestas) adj.set(a.de, [...(adj.get(a.de) ?? []), a.para]);
  const ciclos: string[][] = [];
  const cor = new Map<string, 0 | 1 | 2>();
  const pilha: string[] = [];
  const visitar = (n: string) => {
    cor.set(n, 1);
    pilha.push(n);
    for (const m of adj.get(n) ?? []) {
      const c = cor.get(m) ?? 0;
      if (c === 0) visitar(m);
      else if (c === 1) ciclos.push(pilha.slice(pilha.indexOf(m)));
    }
    pilha.pop();
    cor.set(n, 2);
  };
  for (const n of [...adj.keys()].sort()) if ((cor.get(n) ?? 0) === 0) visitar(n);
  return ciclos;
}

const EXT_CODIGO = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.py']);
const PULAR = new Set(['node_modules', 'dist', 'build', 'android', '.git', 'fixtures']);

function arquivosDeCodigo(pasta: string): string[] {
  const out: string[] = [];
  if (!existsSync(pasta) || !statSync(pasta).isDirectory()) return out;
  for (const e of readdirSync(pasta, { withFileTypes: true })) {
    if (e.name.startsWith('.') || PULAR.has(e.name)) continue;
    const c = join(pasta, e.name);
    if (e.isDirectory()) out.push(...arquivosDeCodigo(c));
    else if (EXT_CODIGO.has(extname(e.name))) out.push(c);
  }
  return out.sort();
}

/** Marcador: linha que é só um comentário `// BCCT: ID, ID` ou `# BCCT: ID` (BCCT-12 §5.4). */
const RE_MARCADOR = /^\s*(?:\/\/|#)\s*BCCT:\s*(.+?)\s*$/;

function lerMarcadores(repo: string, pastas: string[], ambito: Marcador['ambito']): Marcador[] {
  const out: Marcador[] = [];
  for (const p of pastas) {
    for (const f of arquivosDeCodigo(join(repo, p))) {
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((l, i) => {
          const m = RE_MARCADOR.exec(l);
          if (m) out.push({ arquivo: barra(relative(repo, f)), linha: i + 1, ids: m[1].split(/[\s,;]+/).filter(Boolean), ambito });
        });
    }
  }
  return out;
}

/** Títulos de it/test/describe (literal simples na mesma linha) com IDs reservados. */
const RE_TITULO = /\b(?:it|test|describe)(?:\.\w+)*\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g;

function lerTitulosDeTeste(repo: string, pastas: string[]): TituloDeTeste[] {
  const out: TituloDeTeste[] = [];
  const vistos = new Set<string>();
  for (const p of pastas) {
    for (const f of arquivosDeCodigo(join(repo, p)).filter((x) => /\.test\.[cm]?[jt]sx?$/.test(x))) {
      if (vistos.has(f)) continue;
      vistos.add(f);
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((l, i) => {
          for (const m of l.matchAll(RE_TITULO)) {
            const titulo = m[2];
            out.push({ arquivo: barra(relative(repo, f)), linha: i + 1, titulo, ids: [...titulo.matchAll(RE_ID_TEXTO)].map((x) => x[0]) });
          }
        });
    }
  }
  return out;
}

function sha256(abs: string): string {
  return createHash('sha256').update(readFileSync(abs)).digest('hex');
}

// ---------------------------------------------------------------------------------------------- relatório

const NOME_CAMADA: Record<Camada, string> = {
  estrutural: '1. Validação estrutural',
  matematica: '2. Verificação matemática (dimensões e unidades)',
  computacional: '3. Verificação computacional (casos, marcadores, testes)',
  cientifica: '4. Validação científica (evidência, fontes, causalidade)',
  autorizacao: '5. Autorização operacional',
};

/** Relatório em Markdown, determinístico (sem data nem caminho absoluto). */
export function relatorioMarkdown(r: ResultadoCompilacao): string {
  const l: string[] = [];
  const fmt = (x: number) => (Number.isFinite(x) ? Number(x.toPrecision(10)).toString() : String(x));
  l.push('# Relatório do compilador da BCCT', '');
  l.push('Gerado por `tools/bcct/compilador.ts`. Cada camada é independente: passar numa não diz nada sobre a seguinte. Consistência dimensional não prova validade física; caso de verificação que passa não é validação; validação não é autorização.', '');
  l.push('Regras da etapa K+: só violação de domínio declarada pela implementação conta como recusa; cada tolerância declara o tipo (computacional, erro de modelo, incerteza experimental); X1 exige caso de verificação que passe executando o código do app marcado; VC2 exige dados independentes do ajuste e VC3 as condições de uso do app; R2 e R3 exigem registro de revisão da versão atual; só dependência computacional (depende_de, deriva_de) propaga a exigência de autorização.', '');
  l.push(`Entradas: ${r.entradas} (${Object.entries(r.porTipo).map(([t, n]) => `${t} ${n}`).join(', ')}). Erros: ${r.erros}. Avisos: ${r.avisos}.`, '');
  for (const c of CAMADAS) {
    const ds = r.diagnosticos.filter((d) => d.camada === c);
    l.push(`## ${NOME_CAMADA[c]}`, '');
    if (!ds.length) l.push('Nenhum diagnóstico.', '');
    else {
      l.push('| Nível | Código | Entrada | Mensagem |', '|---|---|---|---|');
      for (const d of ds) l.push(`| ${d.nivel} | ${d.codigo} | ${d.id ?? d.arquivo ?? ''} | ${d.mensagem.replace(/\|/g, '\\|')} |`);
      l.push('');
    }
  }
  l.push('## Casos CV executados', '', '| Caso | Executor | Propósito | Independência | Resultado | Classe | Comparações | Detalhe |', '|---|---|---|---|---|---|---|---|');
  for (const c of r.casos) {
    const det = c.motivo ?? c.comparacoes.map((x) => `${x.saida}: ${fmt(x.obtido)} × ${fmt(x.esperado)}${x.desvioRelativo !== null ? `, desvio ${x.desvioRelativo.toExponential(3)}` : ''}; ${x.tipoTolerancia}: ${x.criterio}`).join('; ');
    l.push(`| ${c.id} | ${c.executor} | ${c.proposito} | ${c.independencia} | ${c.situacao} | ${c.classe ?? ''} | ${c.comparacoes.filter((x) => x.passou).length}/${c.comparacoes.length} | ${det.replace(/\|/g, '\\|')} |`);
  }
  l.push('', '## Evidências de verificação e validação', '', 'Uma linha por par (entrada, caso). A versão da implementação é o SHA-256 do módulo executado (12 primeiros algarismos aqui; completo no resultado do compilador).', '');
  l.push('| Entrada (versão) | Relação | Caso (versão do CV) | Módulo | SHA-256 | Marcador | Âmbito | Oráculo | Resultado |', '|---|---|---|---|---|---|---|---|---|');
  for (const e of r.evidencias) {
    l.push(`| ${e.entrada} (v${e.versaoEntrada}) | ${e.relacao} | ${e.caso} (v${e.versaoCV}) | ${e.modulo} | ${e.sha256.slice(0, 12)} | ${e.marcador ?? '—'} | ${e.ambito} | ${`${e.oraculo.origem}; ${e.oraculo.versao}`.replace(/\|/g, '\\|')} | ${e.situacao}${e.classe ? ` (${e.classe})` : ''}, ${e.comparacoes.filter((x) => x.passou).length}/${e.comparacoes.length} |`);
  }
  l.push('', '## Estados', '', '| ID | Tipo | Natureza | E | VC | Escopo da VC | A | R | X | U |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const s of [...r.estados].sort((a, b) => a.id.localeCompare(b.id, 'pt', { numeric: true }))) {
    const e = s.escopoValidacao;
    const esc = e ? `${e.abrangencia}: ${e.grandezas.join(', ')}; ${Object.entries(e.faixas).map(([n, f]) => (f.min === f.max ? `${n} = ${fmt(f.min)} ${f.unidade}` : `${n} de ${fmt(f.min)} a ${fmt(f.max)} ${f.unidade}`)).join('; ')} (${e.cvs.join(', ')})` : '';
    l.push(`| ${s.id} | ${s.tipo} | ${s.natureza ?? ''} | ${s.conteudo ?? ''} | ${s.validacao ?? ''} | ${esc} | ${s.autorizacao ?? ''} | ${s.revisao ?? ''} | ${s.execucao} | ${s.uso} |`);
  }
  l.push('', '## Hipóteses concorrentes (índice estático, sem pesos)', '');
  l.push('Força ordinal da regra, nunca probabilidade calibrada. “Discriminada” quer dizer que ao menos uma evidência da regra tem sentido oposto numa relação causal registrada da hipótese concorrente.', '');
  for (const h of r.hipoteses) {
    l.push(`### ${h.regra} · ${h.hipotese}${h.forca ? ` (força ${h.forca})` : ''}`, '', '| Concorrente | Compatíveis | Contrárias | Sem relação registrada | Discriminada |', '|---|---|---|---|---|');
    for (const c of h.concorrentes) l.push(`| ${c.causa} | ${c.compativeis.join('; ') || '—'} | ${c.contrarias.join('; ') || '—'} | ${c.desconhecidas.join('; ') || '—'} | ${c.discriminada ? 'sim' : 'não'} |`);
    l.push('');
  }
  l.push('## Relações geradas (implementado_em, testado_por)', '', '`testado_por` vem de um ID no título de um teste: é rastreabilidade, não evidência de verificação (a evidência está na seção de evidências).', '', '| De | Relação | Para | Âmbito ou título |', '|---|---|---|---|');
  for (const a of r.arestas.filter((x) => x.origem === 'gerada')) l.push(`| ${a.de} | ${a.tipo} | ${a.para} | ${(a.nota ?? '').replace(/\|/g, '\\|')} |`);
  l.push('', `## Grafo`, '', `Arestas: ${r.arestas.length} (explícitas ${r.arestas.filter((a) => a.origem === 'explicita').length}, implícitas ${r.arestas.filter((a) => a.origem === 'implicita').length}, inversas ${r.arestas.filter((a) => a.origem === 'inversa').length}, geradas ${r.arestas.filter((a) => a.origem === 'gerada').length}).`, '');
  return l.join('\n');
}
