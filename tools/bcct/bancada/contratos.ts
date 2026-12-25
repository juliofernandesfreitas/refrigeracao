/**
 * BCCT · etapa R, Fase 1 · contratos entre as frentes R-A e R-B (BCCT-16 §5.5).
 *
 * Quatro contratos novos: C2 (oráculo), C3 (tabela de sentidos das falhas), C4 (incerteza de entrada) e C6 (resultado).
 * C1 (caso CV) e C5 (executor) já existem e não mudam. O esquema confere a forma; as regras daqui conferem o que ele não
 * alcança: hash, independência, conversão da incerteza, correlações, contagens e intervalo.
 *
 * Passar aqui não valida ciência: uma tabela bem formada pode ler mal a fonte. Isso é revisão.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import { lerYaml } from '../validador';

export const PASTA_CONTRATOS = 'tools/bcct/bancada/contratos';
export const PASTA_ORACULOS = 'tools/bcct/oraculos';
export const PASTA_EXEMPLOS = 'tests/bcct/bancada/exemplos';
export const CONTRATOS = { C2: 'oraculo', C3: 'tabela-de-sentidos', C4: 'incerteza-de-entrada', C6: 'resultado' } as const;
export type Contrato = keyof typeof CONTRATOS;

export interface ErroDeContrato {
  regra: string;
  local: string;
  mensagem: string;
}

interface Fonte { ref: string; local: string }
interface Arquivo { arquivo: string; sha256: string }
interface Cabecalho { contrato: Contrato; id: string; versao: number; ficticio: boolean; situacao: 'proposto' | 'congelado' | 'superado' }
interface Oraculo extends Cabecalho {
  origem: string; independencia: string; script?: Arquivo; saida: Arquivo; dependencias: { nome: string }[]; fontes: Fonte[];
  substitui: { versao: number } | null;
}
interface Linha {
  falha: string; indicador: string; sentido: string; condicoes: Record<string, string>; magnitude: { valor: string } | null;
  tipo_de_evidencia: string; fontes: Fonte[]; evidencia_contraria: { busca: string; fontes: Fonte[] };
}
interface Tabela extends Cabecalho { falhas: { id: string }[]; linhas: Linha[] }
interface Entrada {
  id: string; grz: string | null; instrumento: string; unidade: string; declarado: { tipo: string; valor: string; k: string | null };
  distribuicao: string; incerteza_padrao: string; fontes: Fonte[];
}
interface Incertezas extends Cabecalho { entradas: Entrada[]; correlacoes: { a: string; b: string; r: string }[] }
interface Resultado extends Cabecalho {
  classe: string; independencia: string; amostragem: string; semente: number | null; total_de_casos: number;
  excluidos: { quantidade: number }[]; numerador: number; denominador: number; valor: number | null;
  intervalo: { inferior: number; superior: number } | null;
}

/** Quantil 0,975 da normal padrão. */
const Z95 = 1.959963984540054;

/** Intervalo de Wilson, 95 %, para `x` ocorrências em `n` casos (`n` > 0). */
export function wilson95(x: number, n: number): { inferior: number; superior: number } {
  if (!Number.isInteger(x) || !Number.isInteger(n) || n <= 0 || x < 0 || x > n) throw new RangeError(`contagem inválida: ${x} de ${n}`);
  const p = x / n;
  const z2 = Z95 * Z95;
  const centro = (p + z2 / (2 * n)) / (1 + z2 / n);
  const meia = (Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return { inferior: x === 0 ? 0 : centro - meia, superior: x === n ? 1 : centro + meia };
}

/** Incerteza-padrão a partir do que a fonte declara (JCGM 100, 4.3); `null` quando a combinação não faz sentido. */
export function incertezaPadrao(tipo: string, valor: number, k: number | null, distribuicao: string): number | null {
  if (tipo === 'padrao') return k === null ? valor : null;
  if (tipo === 'expandida') return k !== null && k > 0 ? valor / k : null;
  if (tipo !== 'limite' || k !== null) return null;
  if (distribuicao === 'retangular') return valor / Math.sqrt(3);
  if (distribuicao === 'triangular') return valor / Math.sqrt(6);
  return null;
}

/** Matriz de correlação possível: semidefinida positiva, por eliminação simétrica com pivô na diagonal. */
export function semidefinidaPositiva(m: readonly (readonly number[])[], tol = 1e-9): boolean {
  const a = m.map((l) => [...l]);
  const resta = a.map((_, i) => i);
  while (resta.length) {
    const p = resta.reduce((x, y) => (a[y][y] > a[x][x] ? y : x));
    if (a[p][p] < -tol) return false;
    resta.splice(resta.indexOf(p), 1);
    if (a[p][p] <= tol) {
      // Pivô máximo nulo: tudo o que sobra precisa ser nulo.
      return resta.every((i) => a[i][i] >= -tol && Math.abs(a[p][i]) <= Math.sqrt(tol) && resta.every((j) => i === j || Math.abs(a[i][j]) <= Math.sqrt(tol)));
    }
    for (const i of resta) for (const j of resta) a[i][j] -= (a[i][p] * a[p][j]) / a[p][p];
  }
  return true;
}

export const sha256 = (dados: Buffer | string) => createHash('sha256').update(dados).digest('hex');

/** O script do oráculo não pode usar o que ele vai avaliar. Conferência textual: ajuda, mas não substitui a revisão. */
const RE_IMPLEMENTACAO = /bcct[./\\]referencia\b|\breferencia[./\\]|(?:^|[^\w-])src[./\\](?:core|data)\b|diagnostico\.ts|saturacao\.(?:ts|json)|netlify[./\\]ia/m;

/** Código sem o texto de abertura do módulo Python e sem linhas de comentário: citar um caminho ali não é usá-lo. */
const semComentarios = (codigo: string) => codigo.replace(/^\s*"""[\s\S]*?"""/, '').replace(/^\s*(?:#|\/\/).*$/gm, '');

const validadores = new Map<string, ValidateFunction>();
function esquema(raiz: string, c: Contrato): ValidateFunction {
  const chave = join(raiz, PASTA_CONTRATOS, `${CONTRATOS[c]}.schema.json`);
  let v = validadores.get(chave);
  if (!v) {
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
    v = ajv.compile(JSON.parse(readFileSync(chave, 'utf8')));
    validadores.set(chave, v);
  }
  return v;
}

/** Valida um documento de contrato. `caminho` é relativo à raiz do repositório. */
export function validarContrato(raiz: string, doc: unknown, caminho: string): ErroDeContrato[] {
  const erros: ErroDeContrato[] = [];
  const erro = (regra: string, local: string, mensagem: string) => { erros.push({ regra, local, mensagem }); };
  const c = (doc as Partial<Cabecalho> | null)?.contrato;
  if (!c || !Object.hasOwn(CONTRATOS, c)) return [{ regra: 'contrato-desconhecido', local: '/contrato', mensagem: `use ${Object.keys(CONTRATOS).join(', ')}` }];
  const v = esquema(raiz, c);
  if (!v(doc)) return (v.errors ?? []).map((e) => ({ regra: 'esquema', local: e.instancePath || '/', mensagem: e.message ?? '' }));
  const d = doc as Cabecalho;

  const emExemplos = normalize(caminho).split(sep).join('/').startsWith(`${PASTA_EXEMPLOS}/`);
  if (d.ficticio !== emExemplos) erro('ficticio-fora-dos-exemplos', '/ficticio', d.ficticio ? `documento fictício só em ${PASTA_EXEMPLOS}/` : 'tudo na pasta de exemplos é fictício');

  const fontes = (fs: readonly Fonte[], local: string) => fs.forEach((f, i) => {
    if (d.situacao === 'congelado' && /a confirmar/i.test(f.local)) erro('fonte-a-confirmar', `${local}/${i}`, `${f.ref}: documento congelado não tem local “a confirmar”`);
    if (!d.ficticio && !existsSync(join(raiz, 'bcct/fontes', `${f.ref}.yaml`))) erro('fonte-inexistente', `${local}/${i}`, `${f.ref} não está em bcct/fontes/`);
  });

  if (c === 'C2') oraculo(raiz, doc as Oraculo, erro, fontes);
  if (c === 'C3') tabela(doc as Tabela, erro, fontes);
  if (c === 'C4') incertezas(doc as Incertezas, erro, fontes);
  if (c === 'C6') resultado(doc as Resultado, erro);
  return erros;
}

export function validarArquivo(raiz: string, caminho: string): ErroDeContrato[] {
  return validarContrato(raiz, lerYaml(readFileSync(join(raiz, caminho), 'utf8')), caminho);
}

type Erro = (regra: string, local: string, mensagem: string) => void;
type Fontes = (fs: readonly Fonte[], local: string) => void;

function oraculo(raiz: string, d: Oraculo, erro: Erro, fontes: Fontes) {
  fontes(d.fontes, '/fontes');
  const pasta = d.ficticio ? PASTA_EXEMPLOS : PASTA_ORACULOS;
  const conferir = (a: Arquivo, local: string): string | null => {
    const rel = normalize(a.arquivo).split(sep).join('/');
    if (!rel.startsWith(`${pasta}/`)) { erro('arquivo-fora-da-pasta', local, `${a.arquivo} precisa estar em ${pasta}/`); return null; }
    if (!existsSync(join(raiz, rel))) { erro('arquivo-inexistente', local, a.arquivo); return null; }
    const dados = readFileSync(join(raiz, rel));
    if (sha256(dados) !== a.sha256) erro('hash-diferente', local, `${a.arquivo}: o conteúdo não é o declarado`);
    return dados.toString('utf8');
  };
  conferir(d.saida, '/saida');
  if (d.script) {
    const texto = conferir(d.script, '/script');
    const usa = texto === null ? null : RE_IMPLEMENTACAO.exec(semComentarios(texto));
    if (usa) erro('oraculo-usa-a-implementacao', '/script', `o script cita “${usa[0].trim()}”`);
  }
  const empirico = d.independencia === 'experimento' || d.independencia === 'campo';
  if (empirico && d.origem !== 'dado-publicado') erro('independencia-incoerente', '/independencia', 'experimento e campo exigem dado publicado, não cálculo');
  if (d.independencia === 'matematica' && d.origem === 'dado-publicado') erro('independencia-incoerente', '/independencia', 'resultado matemático não é dado publicado');
  if (d.dependencias.some((x) => /coolprop/i.test(x.nome)) && d.independencia !== 'implementacao') erro('coolprop-nao-e-independente', '/independencia', 'a tabela do app sai do CoolProp: o grau é, no máximo, “implementacao”');
  if (d.versao === 1 ? d.substitui !== null : d.substitui?.versao !== d.versao - 1) erro('versao-sem-historico', '/substitui', 'a versão 1 não substitui nada; as outras apontam a anterior, com o motivo');
}

function tabela(d: Tabela, erro: Erro, fontes: Fontes) {
  const falhas = new Set(d.falhas.map((f) => f.id));
  if (falhas.size !== d.falhas.length) erro('falha-repetida', '/falhas', 'há falha declarada duas vezes');
  const vistas = new Map<string, number>();
  d.linhas.forEach((l, i) => {
    const em = `/linhas/${i}`;
    if (!falhas.has(l.falha)) erro('falha-inexistente', em, `${l.falha} não está em /falhas`);
    const chave = JSON.stringify([l.falha, l.indicador, ...Object.keys(l.condicoes).sort().map((k) => l.condicoes[k].trim().toLowerCase())]);
    if (vistas.has(chave)) erro('linha-repetida', em, `mesma falha, indicador e condições da linha ${vistas.get(chave)}; divergência entre fontes vai em evidencia_contraria`);
    vistas.set(chave, i);
    fontes(l.fontes, `${em}/fontes`);
    fontes(l.evidencia_contraria.fontes, `${em}/evidencia_contraria/fontes`);
    const vazia = l.sentido === 'sem-evidencia';
    if (vazia !== (l.tipo_de_evidencia === 'nenhuma') || vazia !== (l.fontes.length === 0)) erro('sentido-sem-fonte', em, 'sem-evidencia vai com tipo “nenhuma” e sem fontes; qualquer outro sentido exige fonte');
    if (vazia && l.magnitude) erro('sentido-sem-fonte', em, 'sem evidência não há magnitude');
    if (l.magnitude) {
      const m = Number(l.magnitude.valor);
      if ((l.sentido === 'aumenta' && m <= 0) || (l.sentido === 'diminui' && m >= 0)) erro('sinal-incoerente', `${em}/magnitude`, `${l.sentido} com magnitude ${l.magnitude.valor}`);
    }
    if ((l.evidencia_contraria.busca === 'encontrada') !== (l.evidencia_contraria.fontes.length > 0)) erro('evidencia-contraria-incoerente', em, '“encontrada” exige fonte, e só ela tem fonte');
    if (d.situacao === 'congelado' && !vazia && l.evidencia_contraria.busca === 'nao-procurada') erro('evidencia-contraria-nao-procurada', em, 'tabela congelada exige a busca de evidência contrária');
  });
}

function incertezas(d: Incertezas, erro: Erro, fontes: Fontes) {
  const indice = new Map(d.entradas.map((e, i) => [e.id, i]));
  if (indice.size !== d.entradas.length) { erro('entrada-repetida', '/entradas', 'há id repetido'); return; }
  d.entradas.forEach((e, i) => {
    const em = `/entradas/${i}`;
    fontes(e.fontes, `${em}/fontes`);
    if (/°|º|^[CF]$|%/.test(e.unidade)) erro('unidade-da-incerteza', em, `“${e.unidade}”: use K para temperatura e a unidade da grandeza no lugar de porcentagem`);
    const valor = Number(e.declarado.valor);
    const u = Number(e.incerteza_padrao);
    if (!(valor > 0) || !(u > 0)) { erro('incerteza-nao-positiva', em, 'valor declarado e incerteza-padrão precisam ser maiores que zero'); return; }
    const esperada = incertezaPadrao(e.declarado.tipo, valor, e.declarado.k === null ? null : Number(e.declarado.k), e.distribuicao);
    if (esperada === null) erro('conversao-impossivel', em, 'expandida exige k; limite exige distribuição retangular ou triangular, sem k; padrao não leva k');
    else if (Math.abs(u - esperada) > 0.005 * esperada) erro('conversao-errada', em, `u = ${e.incerteza_padrao}, mas o declarado dá ${esperada.toPrecision(4)}`);
  });

  const n = d.entradas.length;
  const m: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const pares = new Set<string>();
  d.correlacoes.forEach((x, i) => {
    const em = `/correlacoes/${i}`;
    const a = indice.get(x.a);
    const b = indice.get(x.b);
    const r = Number(x.r);
    if (a === undefined || b === undefined || a === b) { erro('correlacao-invalida', em, `${x.a} e ${x.b} precisam ser duas entradas diferentes que existam`); return; }
    if (!(Math.abs(r) <= 1)) { erro('correlacao-invalida', em, `r = ${x.r} fora de −1 a 1`); return; }
    const par = [x.a, x.b].sort().join(' ');
    if (pares.has(par)) erro('correlacao-repetida', em, par);
    pares.add(par);
    m[a][b] = m[b][a] = r;
  });
  if (!semidefinidaPositiva(m)) erro('correlacoes-impossiveis', '/correlacoes', 'a matriz de correlação não é semidefinida positiva');
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const [a, b] = [d.entradas[i], d.entradas[j]];
    if (a.instrumento.trim().toLowerCase() === b.instrumento.trim().toLowerCase() && !pares.has([a.id, b.id].sort().join(' '))) erro('correlacao-nao-declarada', '/correlacoes', `${a.id} e ${b.id} usam o mesmo instrumento: declare r, mesmo que seja 0, com a justificativa`);
  }
}

function resultado(d: Resultado, erro: Erro) {
  const empirico = d.independencia === 'experimento' || d.independencia === 'campo';
  if (d.classe === 'validacao' && !empirico) erro('verificacao-nao-e-validacao', '/classe', `grau “${d.independencia}” só verifica`);
  if (d.classe === 'validacao' && d.amostragem !== 'casos-observados') erro('verificacao-nao-e-validacao', '/amostragem', 'caso simulado não valida');
  if ((d.amostragem === 'sorteio-simulado') !== (d.semente !== null)) erro('semente', '/semente', 'sorteio simulado exige a semente, e só ele tem semente');
  const fora = d.excluidos.reduce((s, x) => s + x.quantidade, 0);
  if (d.denominador + fora !== d.total_de_casos) erro('contagem', '/total_de_casos', `${d.denominador} avaliados + ${fora} excluídos ≠ ${d.total_de_casos}`);
  if (d.numerador > d.denominador) { erro('contagem', '/numerador', `${d.numerador} > ${d.denominador}`); return; }
  if (d.denominador === 0) {
    if (d.valor !== null || d.intervalo !== null) erro('sem-casos', '/valor', 'sem caso avaliado não há valor nem intervalo');
    return;
  }
  if (d.valor === null || Math.abs(d.valor - d.numerador / d.denominador) > 5e-5) erro('valor', '/valor', `esperado ${(d.numerador / d.denominador).toFixed(4)}`);
  const w = wilson95(d.numerador, d.denominador);
  if (!d.intervalo || Math.abs(d.intervalo.inferior - w.inferior) > 5e-5 || Math.abs(d.intervalo.superior - w.superior) > 5e-5) erro('intervalo', '/intervalo', `Wilson 95 %: ${w.inferior.toFixed(4)} a ${w.superior.toFixed(4)}`);
}
