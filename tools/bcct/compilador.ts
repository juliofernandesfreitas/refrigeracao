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

export interface ComparacaoSaida {
  saida: string;
  esperado: number;
  obtido: number;
  /** Tolerância usada, em SI, ou a faixa de desvio relativo. */
  criterio: string;
  desvioRelativo: number | null;
  passou: boolean;
}
export interface ResultadoCaso {
  cv: string;
  rotulo: string;
  executor: string;
  proposito: string;
  independencia: string;
  situacao: 'passou' | 'falhou' | 'nao-executado';
  motivo?: string;
  comparacoes: ComparacaoSaida[];
}

export interface EstadoCompilado {
  id: string;
  tipo: Tipo;
  natureza?: string;
  conteudo?: string;
  validacao?: string;
  autorizacao?: string;
  revisao?: string;
  /** Gerados aqui (BCCT-12 §4.6): X1 só com marcador no código do app e verificação; U1 com usado_por. */
  execucao: 'X0' | 'X1';
  uso: 'U0' | 'U1';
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
  testes: TituloDeTeste[];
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
const nivelDe = (ordem: string[], v: unknown) => ordem.indexOf(texto(v));

/** Relações em que ciclo é erro: dependência e hierarquia não podem fechar sobre si. */
const RELACOES_ACICLICAS = ['depende_de', 'deriva_de', 'caso_particular_de', 'e_um', 'parte_de', 'substitui', 'aproxima'];
/** Família “dependência”: um ciclo que misture estas duas também é erro. */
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
  for (const cv of cvs) casos.push(...executarCV(cv, executores, repo, marcadores, diag));
  const passouCV = (id: string) => {
    const rs = casos.filter((c) => c.cv === id);
    return rs.length > 0 && rs.every((c) => c.situacao === 'passou');
  };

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

  for (const e of registro) {
    if (!ehObj(e.d.estado)) continue;
    const st = e.d.estado;
    const nR = nivelDe(ORDEM_R, e.d.revisao);
    if (nR >= 2) {
      const humano = lista(e.d.historico).filter(ehObj).some((h) => texto(h.por) && !RE_AUTOR_IA.test(texto(h.por)));
      if (!humano) diag('erro', 'cientifica', 'revisao-sem-revisor', e, `${e.d.revisao} exige revisão humana registrada no histórico; IA não conta como revisor (BCCT-06 §3.7)`);
    }
    const nVC = nivelDe(ORDEM_VC, st.validacao);
    if (nVC >= 1) {
      const validacoes = cvs.filter((cv) => cv.d.proposito === 'validacao' && lista(cv.d.relacoes).some((r) => ehObj(r) && r.tipo === 'valida' && r.alvo === e.id));
      const independentes = validacoes.filter((cv) => cv.d.independencia === 'experimento' || cv.d.independencia === 'campo');
      if (!independentes.length) diag('erro', 'cientifica', 'vc-sem-evidencia', e, `${st.validacao} exige um caso CV de validação (independência experimento ou campo) que declare “valida ${e.id}”`);
      else if (!independentes.some((cv) => passouCV(cv.id))) diag('erro', 'cientifica', 'vc-caso-falhou', e, `${st.validacao}: nenhum caso de validação de ${e.id} passou (${independentes.map((c) => c.id).join(', ')})`);
      if (nVC >= 3 && !independentes.some((cv) => cv.d.independencia === 'campo' && passouCV(cv.id))) diag('erro', 'cientifica', 'vc-sem-evidencia', e, 'VC3 exige caso de validação com dados de campo que passe');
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
  const estados: EstadoCompilado[] = [];
  for (const e of registro) {
    if (e.tipo === 'fonte') continue;
    const st = ehObj(e.d.estado) ? e.d.estado : {};
    const noApp = marcadores.some((m) => m.ambito === 'app' && m.ids.includes(e.id));
    const verificado = arestas.some((a) => a.de === e.id && a.tipo === 'testado_por') || cvs.some((cv) => cv.d.proposito === 'verificacao' && alvosDoCV(cv).includes(e.id) && passouCV(cv.id));
    const usado = arestas.some((a) => a.de === e.id && a.tipo === 'usado_por' && a.origem === 'explicita');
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
    };
    estados.push(est);
    const A = est.autorizacao;
    if (noApp && !verificado) diag('erro', 'computacional', 'implementado-sem-verificacao', e, 'há marcador BCCT no código do app, mas nenhum teste com o ID no título nem caso de verificação que passe');
    if (noApp && A === 'A0') diag('erro', 'autorizacao', 'execucao-sem-autorizacao', e, 'código do app marcado com esta entrada, que está em A0: só o Júlio autoriza uso operacional (regra de ouro)');
    if (est.execucao === 'X1' && est.conteudo !== 'E3') diag('erro', 'autorizacao', 'x1-sem-e3', e, `implementada no app com conteúdo ${est.conteudo ?? '?'}; implementar exige E3`);
    if (usado && A === 'A0') diag('aviso', 'autorizacao', 'uso-sem-autorizacao', e, 'usado_por declara uso no app, mas a entrada está em A0: pendência para o Júlio (A1 ou AL), nada é autorizado automaticamente');
    if (A === 'AL' && !usado && !noApp) diag('erro', 'autorizacao', 'al-sem-uso', e, 'AL (legado autorizado) só cabe em conhecimento que o app já usa: declare usado_por ou marque o código');
    if (A === 'A1') {
      for (const a of arestas.filter((x) => x.de === e.id && FAMILIA_DEPENDENCIA.includes(x.tipo) && x.origem !== 'inversa')) {
        const alvo = estados.find((s) => s.id === a.para) ?? (porId.get(a.para) && ehObj(porId.get(a.para)!.d.estado) ? { autorizacao: texto((porId.get(a.para)!.d.estado as Obj).autorizacao) } : null);
        if (alvo && alvo.autorizacao === 'A0') diag('aviso', 'autorizacao', 'autorizacao-dependencia', e, `autorizada (A1), mas ${a.tipo} ${a.para}, que está em A0`);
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
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(bruto.trim())) return `“${bruto}” não é literal numérico`;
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

function executarCV(cv: Entrada, executores: Readonly<Record<string, Executor>>, repo: string, marcadores: Marcador[], diag: Diag): ResultadoCaso[] {
  const d = cv.d;
  const entrada = ehObj(d.entrada) ? d.entrada : null;
  const saida = ehObj(d.saida_esperada) ? d.saida_esperada : null;
  const nE = nivelDe(ORDEM_E, ehObj(d.estado) ? d.estado.conteudo : undefined);
  if (!entrada || !saida) {
    if (nE >= 2) diag('erro', 'computacional', 'caso-nao-executavel', cv, 'caso em E2 ou E3 sem entrada e saída legíveis por máquina');
    return [];
  }
  const proposito = texto(d.proposito);
  const independencia = texto(d.independencia);
  const tol = d.tolerancia;
  const porCaso = ehObj(tol) && ehObj(tol.por_caso) ? tol.por_caso : {};
  const padrao = ehObj(tol) ? (tol.padrao ?? (tol.por_caso === undefined ? tol : undefined)) : tol;
  const saidas = new Map(lista(saida.casos).filter(ehObj).map((c) => [texto(c.rotulo), c]));
  const modulosUsados = new Set<string>();
  const resultados: ResultadoCaso[] = [];

  for (const c of lista(entrada.casos).filter(ehObj)) {
    const rotulo = texto(c.rotulo);
    const nomeEx = texto(c.executor) || texto(entrada.executor);
    const base: ResultadoCaso = { cv: cv.id, rotulo, executor: nomeEx, proposito, independencia, situacao: 'nao-executado', comparacoes: [] };
    const falhar = (codigo: string, motivo: string, nivel: Nivel = 'erro') => {
      diag(nivel, 'computacional', codigo, cv, `caso “${rotulo}”: ${motivo}`);
      resultados.push({ ...base, situacao: nivel === 'erro' ? 'falhou' : 'nao-executado', motivo });
    };
    const ex = tem(executores, nomeEx) ? executores[nomeEx] : undefined;
    if (!ex) {
      falhar('executor-inexistente', `o executor “${nomeEx}” não está registrado em tools/bcct/referencia/executores.ts`);
      continue;
    }
    modulosUsados.add(ex.modulo);
    const esperado = saidas.get(rotulo);
    if (!esperado) {
      falhar('caso-sem-saida', 'sem saída esperada com o mesmo rótulo');
      continue;
    }
    // Entradas: nomes e grandezas iguais às do executor.
    const args: Record<string, number> = {};
    let ok = true;
    for (const nome of Object.keys(c).filter((k) => k !== 'rotulo' && k !== 'executor')) {
      if (!tem(ex.entradas, nome)) {
        falhar('entrada-desconhecida', `a entrada “${nome}” não é do executor ${nomeEx} (${Object.keys(ex.entradas).join(', ')})`);
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    for (const [nome, uEx] of Object.entries(ex.entradas)) {
      if (!tem(c, nome)) {
        falhar('entrada-faltante', `falta a entrada “${nome}”`);
        ok = false;
        break;
      }
      const v = lerValor(c[nome], uEx);
      if (typeof v === 'string') {
        falhar('valor-invalido', `entrada “${nome}”: ${v}`);
        ok = false;
        break;
      }
      const ue = lerUnidade(uEx);
      if (!iguais(v.unidade.dim, ue.dim)) {
        falhar('grandeza-incompativel', `entrada “${nome}” em ${v.unidadeTexto} (${textoDimensao(v.unidade.dim)}), o executor espera ${uEx} (${textoDimensao(ue.dim)})`);
        ok = false;
        break;
      }
      args[nome] = (v.si - ue.deslocamento) / ue.fator;
    }
    if (!ok) continue;

    // Execução.
    let obtido: Record<string, number> | null = null;
    let excecao: string | null = null;
    try {
      obtido = ex.executar(args);
    } catch (e) {
      excecao = (e as Error).message;
    }
    if (esperado.recusa === true) {
      if (excecao !== null) resultados.push({ ...base, situacao: 'passou', motivo: `recusado, como esperado: ${excecao}` });
      else falhar('caso-falhou', 'esperava recusa (fora do domínio), mas o executor devolveu valor');
      continue;
    }
    if (excecao !== null || !obtido) {
      falhar('caso-falhou', `o executor lançou erro: ${excecao}`);
      continue;
    }

    const tolCaso = tem(porCaso, rotulo) ? porCaso[rotulo] : padrao;
    const comparacoes: ComparacaoSaida[] = [];
    let falhou = false;
    let naoExecutavel: string | null = null;
    for (const nome of Object.keys(esperado).filter((k) => k !== 'rotulo' && k !== 'recusa')) {
      if (!tem(ex.saidas, nome)) {
        naoExecutavel = `a saída “${nome}” não é do executor ${nomeEx}`;
        diag('erro', 'computacional', 'saida-desconhecida', cv, `caso “${rotulo}”: ${naoExecutavel}`);
        falhou = true;
        continue;
      }
      const v = lerValor(esperado[nome], ex.saidas[nome]);
      if (typeof v === 'string') {
        diag('erro', 'computacional', 'valor-invalido', cv, `caso “${rotulo}”, saída “${nome}”: ${v}`);
        falhou = true;
        continue;
      }
      const us = lerUnidade(ex.saidas[nome]);
      if (!iguais(v.unidade.dim, us.dim)) {
        diag('erro', 'computacional', 'grandeza-incompativel', cv, `caso “${rotulo}”, saída “${nome}” em ${v.unidadeTexto}; o executor devolve ${ex.saidas[nome]}`);
        falhou = true;
        continue;
      }
      const ob = us.fator * obtido[nome] + us.deslocamento;
      const cmp = comparar(nome, v, ob, tolCaso);
      if (typeof cmp === 'string') {
        naoExecutavel = cmp;
        continue;
      }
      comparacoes.push(cmp);
      if (!cmp.passou) falhou = true;
    }
    if (naoExecutavel && !falhou) {
      diag('aviso', 'computacional', 'tolerancia-nao-executavel', cv, `caso “${rotulo}”: ${naoExecutavel}`);
      resultados.push({ ...base, situacao: 'nao-executado', motivo: naoExecutavel, comparacoes });
      continue;
    }
    if (falhou) {
      const ruins = comparacoes.filter((x) => !x.passou).map((x) => `${x.saida}: esperado ${x.esperado}, obtido ${x.obtido} (${x.criterio})`);
      diag('erro', 'computacional', 'caso-falhou', cv, `caso “${rotulo}”: ${ruins.join('; ') || 'saída inválida'}`);
      resultados.push({ ...base, situacao: 'falhou', comparacoes });
    } else resultados.push({ ...base, situacao: 'passou', comparacoes });
  }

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
  // O módulo do executor carrega o marcador da entrada que o caso verifica ou valida.
  const alvos = lista(d.relacoes).filter(ehObj).map((r) => texto(r.alvo));
  for (const mod of modulosUsados) {
    const ids = marcadores.filter((m) => m.arquivo === mod).flatMap((m) => m.ids);
    if (!alvos.some((a) => ids.includes(a))) diag('aviso', 'computacional', 'executor-sem-marcador', cv, `${mod} não tem marcador BCCT para ${alvos.join(', ')}`);
  }
  return resultados;
}

function comparar(nome: string, esperado: ValorLido, obtido: number, tol: unknown): ComparacaoSaida | string {
  const esp = esperado.si;
  const desvio = esp !== 0 ? (obtido - esp) / Math.abs(esp) : null;
  const r = (criterio: string, passou: boolean): ComparacaoSaida => ({ saida: nome, esperado: esp, obtido, criterio, desvioRelativo: desvio, passou: passou && Number.isFinite(obtido) });
  if (typeof tol === 'number') return r(`|desvio relativo| ≤ ${tol}`, desvio !== null ? Math.abs(desvio) <= tol : obtido === 0);
  if (!ehObj(tol)) return `tolerância “${texto(tol) || String(tol)}” não é legível por máquina`;
  if (tol.meio_ultimo_algarismo === true) {
    const t = meioUltimoAlgarismo(esperado.texto) * esperado.unidade.fator;
    return r(`|Δ| ≤ ${t} (meio algarismo de “${esperado.texto}”)`, Math.abs(obtido - esp) <= t * (1 + 1e-12));
  }
  if (typeof tol.absoluta === 'number') {
    let fator = esperado.unidade.fator;
    if (texto(tol.unidade)) {
      const u = lerUnidade(texto(tol.unidade));
      if (!iguais(u.dim, esperado.unidade.dim)) return `a unidade da tolerância (${texto(tol.unidade)}) não é da grandeza da saída`;
      fator = u.fator;
    }
    const t = tol.absoluta * fator;
    return r(`|Δ| ≤ ${t}`, Math.abs(obtido - esp) <= t);
  }
  if (typeof tol.relativa === 'number') return r(`|desvio relativo| ≤ ${tol.relativa}`, desvio !== null ? Math.abs(desvio) <= tol.relativa : obtido === 0);
  if (Array.isArray(tol.desvio_relativo_entre) && tol.desvio_relativo_entre.length === 2) {
    const [a, b] = tol.desvio_relativo_entre.map(Number);
    if (desvio === null) return 'desvio relativo indefinido com esperado zero';
    return r(`desvio relativo em [${a}, ${b}]`, desvio >= a && desvio <= b);
  }
  return 'tolerância sem critério conhecido (meio_ultimo_algarismo, absoluta, relativa, desvio_relativo_entre)';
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
  l.push('## Casos CV executados', '', '| CV | Caso | Executor | Propósito | Independência | Resultado | Detalhe |', '|---|---|---|---|---|---|---|');
  for (const c of r.casos) {
    const det = c.motivo ?? c.comparacoes.map((x) => `${x.saida}: ${fmt(x.obtido)} × ${fmt(x.esperado)}${x.desvioRelativo !== null ? `, desvio ${x.desvioRelativo.toExponential(3)}` : ''}`).join('; ');
    l.push(`| ${c.cv} | ${c.rotulo} | ${c.executor} | ${c.proposito} | ${c.independencia} | ${c.situacao} | ${det.replace(/\|/g, '\\|')} |`);
  }
  l.push('', '## Estados', '', '| ID | Tipo | Natureza | E | VC | A | R | X | U |', '|---|---|---|---|---|---|---|---|---|');
  for (const s of [...r.estados].sort((a, b) => a.id.localeCompare(b.id, 'pt', { numeric: true }))) {
    l.push(`| ${s.id} | ${s.tipo} | ${s.natureza ?? ''} | ${s.conteudo ?? ''} | ${s.validacao ?? ''} | ${s.autorizacao ?? ''} | ${s.revisao ?? ''} | ${s.execucao} | ${s.uso} |`);
  }
  l.push('', '## Hipóteses concorrentes (índice estático, sem pesos)', '');
  l.push('Força ordinal da regra, nunca probabilidade calibrada. “Discriminada” quer dizer que ao menos uma evidência da regra tem sentido oposto numa relação causal registrada da hipótese concorrente.', '');
  for (const h of r.hipoteses) {
    l.push(`### ${h.regra} · ${h.hipotese}${h.forca ? ` (força ${h.forca})` : ''}`, '', '| Concorrente | Compatíveis | Contrárias | Sem relação registrada | Discriminada |', '|---|---|---|---|---|');
    for (const c of h.concorrentes) l.push(`| ${c.causa} | ${c.compativeis.join('; ') || '—'} | ${c.contrarias.join('; ') || '—'} | ${c.desconhecidas.join('; ') || '—'} | ${c.discriminada ? 'sim' : 'não'} |`);
    l.push('');
  }
  l.push('## Relações geradas (implementado_em, testado_por)', '', '| De | Relação | Para | Âmbito ou título |', '|---|---|---|---|');
  for (const a of r.arestas.filter((x) => x.origem === 'gerada')) l.push(`| ${a.de} | ${a.tipo} | ${a.para} | ${(a.nota ?? '').replace(/\|/g, '\\|')} |`);
  l.push('', `## Grafo`, '', `Arestas: ${r.arestas.length} (explícitas ${r.arestas.filter((a) => a.origem === 'explicita').length}, implícitas ${r.arestas.filter((a) => a.origem === 'implicita').length}, inversas ${r.arestas.filter((a) => a.origem === 'inversa').length}, geradas ${r.arestas.filter((a) => a.origem === 'gerada').length}).`, '');
  return l.join('\n');
}
