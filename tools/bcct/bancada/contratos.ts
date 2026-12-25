/**
 * BCCT · etapa R · contratos entre as frentes (BCCT-16 §5.5), versão 0.3.
 *
 * C2 (oráculo), C3 (tabela de sentidos das falhas), C4 (incerteza de entrada), C6 (resultado), C7 (lacre do conjunto
 * reservado) e C8 (máquina sem falha, ainda proposta). C1 (caso CV) e C5 (executor) já existem e não mudam. O esquema confere a forma; as regras daqui conferem o
 * que ele não alcança: hash, independência, fontes, unidades, domínio, conversões, correlações, contagens e vínculos.
 *
 * Passar aqui não valida ciência: uma tabela bem formada pode ler mal a fonte. Isso é revisão.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import { noDominio, type Dominio } from '../dominios';
import { paraSIExato } from '../unidades';
import { lerYaml } from '../validador';
import { MEIA_LARGURA, FAMILIAS_DE_CALIBRACAO, abrangencia, divisor, familiasNoNome, foraDoDominio, lerDominio, limitesDaMetrica, mesmaEscala, problemaDaUnidade, semidefinidaPositiva, tentarUnidade, wilson95, type DominioEscrito, type Medida } from './medidas';

export const PASTA_CONTRATOS = 'tools/bcct/bancada/contratos';
export const PASTA_ORACULOS = 'tools/bcct/oraculos';
export const PASTA_RESULTADOS = 'tools/bcct/bancada/resultados';
export const PASTA_LACRES = 'tools/bcct/bancada/lacres';
export const PASTA_EXEMPLOS = 'tests/bcct/bancada/exemplos';
export const CONTRATOS = { C2: 'oraculo', C3: 'tabela-de-sentidos', C4: 'incerteza-de-entrada', C6: 'resultado', C7: 'lacre', C8: 'maquina-sem-falha' } as const;
export type Contrato = keyof typeof CONTRATOS;

/** Quem escreve cada contrato real (BCCT-16 §5.3). Frente nova entra aqui por decisão registrada; nos exemplos não vale. */
export const DONOS: Readonly<Record<Contrato, readonly string[]>> = { C2: ['R-B'], C3: ['R-B'], C4: ['R-B'], C6: ['R-A'], C7: ['julio', 'integracao'], C8: ['R-B'] };
/** Contrato que ainda não foi aceito pelas duas frentes e pelo Júlio (BCCT-16 §5.5): só vale nos exemplos fictícios. */
export const EM_PROPOSTA: ReadonlySet<Contrato> = new Set(['C8']);

/** Graus de independência que cada classe de resultado admite (BCCT-12 §7.9). Regressão não tem oráculo. */
export const GRAUS_DA_CLASSE: Readonly<Record<string, readonly (string | null)[]>> = {
  'verificacao-matematica': ['matematica'],
  'verificacao-computacional': ['implementacao'],
  'comparacao-entre-modelos': ['dados', 'modelo'],
  'validacao-experimental': ['experimento'],
  'validacao-em-campo': ['campo'],
  regressao: [null],
};
const EMPIRICOS: readonly (string | null)[] = ['experimento', 'campo'];

export interface ErroDeContrato { regra: string; local: string; mensagem: string }

interface Fonte { ref: string; local: string; nota?: string }
interface Arquivo { arquivo: string; sha256: string }
interface Cabecalho {
  contrato: Contrato; id: string; versao: number; ficticio: boolean; data: string; situacao?: 'proposto' | 'congelado' | 'superado';
  autor: { frente: string; tipo: 'ia' | 'humano'; ferramenta: string | null; modelo: string | null }; substitui: { versao: number } | null;
}
interface ComDominio { dominio: DominioEscrito | null; dominio_pendencias: { nome: string }[] }
interface Coluna extends Medida { coluna: string; papel: 'entrada' | 'resposta' | 'rotulo'; tolerancia?: { forma: string; valor: string | null } }
interface Oraculo extends Cabecalho, ComDominio {
  grandezas: (Omit<Coluna, 'unidade'> & { unidade: string | null })[]; origem: string; independencia: string; script?: Arquivo; saida: Arquivo;
  dependencias: { nome: string }[]; direitos?: { situacao: string }; fontes: Fonte[];
}
interface Magnitude { valor?: string; min?: string; max?: string; unidade: string; base: string; tolerancia?: { valor: string; fontes: Fonte[] } }
export interface Condicoes { falhas_simultaneas: string[]; extras: Record<string, { valor: string }>; [k: string]: unknown }
export interface Linha {
  falha: string; indicador: string; sentido: string; condicoes: Condicoes; magnitude: Magnitude | null;
  tipo_de_evidencia: string; fontes: Fonte[]; evidencia_contraria: { busca: string; fontes: Fonte[] };
}
export interface Tabela extends Cabecalho { falhas: { id: string }[]; indicadores: (Omit<Medida, 'nome'> & { id: string })[]; linhas: Linha[] }
interface ValorComFonte extends Omit<Medida, 'nome'> {
  id: string; valor: string; na_fonte: { valor: string; unidade: string; conversao?: { fator: string; deslocamento: string; fonte: Fonte } }; fontes: Fonte[];
}
export interface Maquina extends Cabecalho {
  condicoes: { extras: Condicoes['extras']; [k: string]: unknown }; sem_falha: { fontes: Fonte[] }; ponto_de_operacao: ValorComFonte[]; indicadores: ValorComFonte[];
}
export interface Entrada extends ComDominio {
  id: string; grandeza: string; grz: string | null; grz_justificativa?: string; instrumento: string; referencia_de_calibracao: string | null; unidade: string; unidade_da_leitura?: string;
  declarado: { tipo: string; modelo: string; absoluto?: string; relativo_a_leitura?: string; relativo_ao_fundo_de_escala?: string; fundo_de_escala?: string; k: string | null; abrangencia?: string };
  distribuicao: string; incerteza_padrao: { absoluta?: string; relativa?: string }; avaliacao: string; graus_de_liberdade: number | 'infinito'; fontes: Fonte[];
}
export interface Incertezas extends Cabecalho { entradas: Entrada[]; correlacoes: { a: string; b: string; r: string }[] }
interface RefOraculo { id: string; versao: number; manifesto: string | null; sha256_manifesto: string | null; sha256_saida: string | null }
interface Resultado extends Cabecalho {
  metrica: string; familia_da_metrica: string; transformacao: string; tipo_de_metrica: string; natureza_do_escore: string; evidencia_de_calibracao: Arquivo | null; classe: string; independencia: string | null;
  conjunto: string; lacre: Arquivo | null; amostragem: string; semente: number | null; dependencia_entre_casos: { independentes: boolean; grupos: number | null };
  total_de_casos: number; excluidos: { quantidade: number }[]; numerador: number | null; denominador: number; valor: number | null;
  grz: string | null; grz_justificativa?: string; unidade: string;
  intervalo: { metodo: string; nivel: number | null; inferior: number | null; superior: number | null; semente: number | null; estimativa_fora_justificativa?: string } | null;
  dominio_avaliado: DominioEscrito | null; dominio_pendencias: { nome: string }[]; abrangencia: string;
  cobertura?: { espacamento_maximo: Record<string, { fontes?: Fonte[] }> };
  versoes: { autores_do_avaliado: string[]; referencia: string | null; oraculos: RefOraculo[] };
}
interface Lacre extends Cabecalho {
  estado: 'vazio' | 'lacrado' | 'aberto'; quantidade: number; sha256: string | null; data_do_lacre: string | null; acesso_aos_casos: string[];
  oraculos: { id: string; versao: number; independencia: string; casos: number }[];
  autorizacao_abertura: { data: string } | null;
}

export const sha256 = (dados: Buffer | string) => createHash('sha256').update(dados).digest('hex');

/** O script do oráculo não pode usar o que ele vai avaliar. Conferência textual: ajuda, mas não substitui a revisão. */
const RE_IMPLEMENTACAO = /bcct[./\\]referencia\b|\breferencia[./\\]|(?:^|[^\w-])src[./\\](?:core|data)\b|diagnostico\.ts|saturacao\.(?:ts|json)|netlify[./\\]ia/m;

/** Bibliotecas de propriedades que limitam o grau de independência (BCCT-12 §7.9; a tabela do app sai do CoolProp). */
const BIBLIOTECAS = [
  { nome: 'CoolProp', re: /coolprop/i, graus: ['implementacao'], porque: 'a tabela do app sai do CoolProp: o grau é, no máximo, “implementacao”' },
  { nome: 'REFPROP', re: /refprop/i, graus: ['implementacao', 'dados'], porque: 'outra base de referência, muitas vezes com a mesma equação de estado: o grau é, no máximo, “dados”' },
];

/** Código sem o texto de abertura do módulo Python e sem linhas de comentário: citar um caminho ali não é usá-lo. */
const semComentarios = (codigo: string) => codigo.replace(/^\s*"""[\s\S]*?"""/, '').replace(/^\s*(?:#|\/\/).*$/gm, '');

/**
 * Marcador de pendência no local de uma fonte. A interrogação só conta no lugar de um número ou de uma referência
 * (“?”, “(?)”, “p. ?”, “p. 12?”, “tabela ?”); a de um título (“O que é calor?”) não.
 */
const RE_PENDENCIA = /\ba[\s_-]*confirmar\b|\bpendente\b|\btbd\b|^\s*\?+\s*$|[([]\s*\?+\s*[)\]]|(?<![\p{L}\d])(?:pp?|p[áa]g(?:ina)?s?|se[çc][ãa]o|sec|§|tab(?:ela)?|fig(?:ura)?|eq(?:ua[çc][ãa]o)?|cap(?:[íi]tulo)?)\.?\s*[\d.,–-]*\s*\?/iu;
export const temPendencia = (texto: string) => RE_PENDENCIA.test(texto);

export const MODELO_NAO_EXPOSTO = 'não exposto pelo ambiente';
const RE_PALPITE = /\b(?:talvez|prov[áa]vel\w*|possivelmente|acho|suponho|deve ser)|a[\s_-]*confirmar|\?/i;

const validadores = new Map<string, ValidateFunction>();
function esquema(raiz: string, c: Contrato): ValidateFunction {
  const chave = join(raiz, PASTA_CONTRATOS, `${CONTRATOS[c]}.schema.json`);
  let v = validadores.get(chave);
  if (!v) {
    const ler = (p: string) => JSON.parse(readFileSync(join(raiz, p), 'utf8'));
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, strictTypes: false, allowUnionTypes: true });
    for (const p of ['bcct/esquemas/comum.schema.json', 'bcct/esquemas/cv.schema.json', `${PASTA_CONTRATOS}/comum.schema.json`, ...(c === 'C8' ? [`${PASTA_CONTRATOS}/${CONTRATOS.C3}.schema.json`] : [])]) ajv.addSchema(ler(p));
    v = ajv.compile(ler(`${PASTA_CONTRATOS}/${CONTRATOS[c]}.schema.json`));
    validadores.set(chave, v);
  }
  return v;
}

type Erro = (regra: string, local: string, mensagem: string) => void;
/** `firme`: congelado ou superado, que já foi congelado. `passado`: superado, ou citado por um superado, em qualquer nível. */
interface Contexto { raiz: string; d: Cabecalho; firme: boolean; passado: boolean; erro: Erro; fontes: (fs: readonly Fonte[], local: string) => void }

const relativo = (caminho: string) => normalize(caminho).split(sep).join('/');

/** Valida um documento de contrato. `caminho` é relativo à raiz do repositório. */
export const validarContrato = (raiz: string, doc: unknown, caminho: string): ErroDeContrato[] => validar(raiz, doc, caminho, false);

function validar(raiz: string, doc: unknown, caminho: string, citadoPorSuperado: boolean): ErroDeContrato[] {
  const erros: ErroDeContrato[] = [];
  const erro: Erro = (regra, local, mensagem) => { erros.push({ regra, local, mensagem }); };
  const c = (doc as Partial<Cabecalho> | null)?.contrato;
  if (!c || !Object.hasOwn(CONTRATOS, c)) return [{ regra: 'contrato-desconhecido', local: '/contrato', mensagem: `use ${Object.keys(CONTRATOS).join(', ')}` }];
  const v = esquema(raiz, c);
  if (!v(doc)) return (v.errors ?? []).map((e) => ({ regra: 'esquema', local: e.instancePath || '/', mensagem: e.message ?? '' }));
  const d = doc as Cabecalho;

  const emExemplos = relativo(caminho).startsWith(`${PASTA_EXEMPLOS}/`);
  if (d.ficticio !== emExemplos) erro('ficticio-fora-dos-exemplos', '/ficticio', d.ficticio ? `documento fictício só em ${PASTA_EXEMPLOS}/` : 'tudo na pasta de exemplos é fictício');
  if (d.versao === 1 ? d.substitui !== null : d.substitui?.versao !== d.versao - 1) erro('versao-sem-historico', '/substitui', 'a versão 1 não substitui nada; as outras apontam a anterior, com o motivo');
  if (!d.ficticio && !new RegExp(`(?:^|/)[a-z0-9][^/]*-v${d.versao}\\.yaml$`, 'i').test(relativo(caminho))) erro('versao-fora-do-nome', '/versao', `o arquivo tem um nome e termina em -v${d.versao}.yaml: versão nova é arquivo novo, e a antiga fica como estava`);
  if (!d.ficticio && EM_PROPOSTA.has(c)) erro('contrato-nao-aceito', '/contrato', `${c} é proposta: ainda não vale para documento real`);
  autoria(d, erro);

  const superado = d.situacao === 'superado';
  const x: Contexto = { raiz, d, firme: superado || d.situacao === 'congelado', passado: superado || citadoPorSuperado, erro, fontes: (fs, local) => fs.forEach((f, i) => fonte(x, f, `${local}/${i}`)) };
  if (c === 'C2') oraculo(x, doc as Oraculo);
  if (c === 'C3') tabela(x, doc as Tabela);
  if (c === 'C4') incertezas(x, doc as Incertezas);
  if (c === 'C6') resultado(x, doc as Resultado);
  if (c === 'C7') lacre(x, doc as Lacre);
  if (c === 'C8') maquina(x, doc as Maquina);
  return erros;
}

export function validarArquivo(raiz: string, caminho: string): ErroDeContrato[] {
  return validarContrato(raiz, lerYaml(readFileSync(join(raiz, caminho), 'utf8')), caminho);
}

// ------------------------------------------------------------------------------------------------ regras comuns

function autoria(d: Cabecalho, erro: Erro) {
  const a = d.autor;
  if (a.tipo === 'ia' && (a.ferramenta === null || a.modelo === null)) erro('modelo-nao-declarado', '/autor', `ferramenta de IA declara a ferramenta e o modelo; se ela não mostra o modelo, “${MODELO_NAO_EXPOSTO}”`);
  if (a.tipo === 'humano' && a.modelo !== null) erro('modelo-nao-declarado', '/autor/modelo', 'autor humano não tem modelo');
  if (a.modelo !== null && !a.modelo.toLowerCase().includes(MODELO_NAO_EXPOSTO) && RE_PALPITE.test(a.modelo)) erro('modelo-adivinhado', '/autor/modelo', `“${a.modelo}”: não se adivinha o modelo; use “${MODELO_NAO_EXPOSTO}”`);
  if (!d.ficticio && !DONOS[d.contrato].includes(a.frente)) erro('autoria-fora-da-frente', '/autor/frente', `${d.contrato} real é escrito por ${DONOS[d.contrato].join(' ou ')}`);
}

/**
 * Documento congelado só se apoia em fonte aberta, com o local conferido. Proposto pode citar fonte ainda não lida. A fonte
 * pode deixar de ser vigente depois: isso pede versão nova do documento, mas não desfaz o que já foi superado.
 */
function fonte({ raiz, d, firme, passado, erro }: Contexto, f: Fonte, em: string) {
  if (firme && temPendencia(f.local)) erro('fonte-a-confirmar', em, `${f.ref}: “${f.local}” é pendência, e documento congelado não tem local pendente`);
  if (d.ficticio) return;
  const arquivo = join(raiz, 'bcct/fontes', `${f.ref}.yaml`);
  if (!existsSync(arquivo)) { erro('fonte-inexistente', em, `${f.ref} não está em bcct/fontes/`); return; }
  if (!firme) return;
  const reg = lerYaml(readFileSync(arquivo, 'utf8')) as { acesso: string; situacao: string };
  if (reg.acesso !== 'direto') erro('fonte-sem-acesso-direto', em, `${f.ref} está registrada com acesso “${reg.acesso}”: ninguém a abriu`);
  if (!passado && reg.situacao !== 'vigente' && !f.nota) erro('fonte-nao-vigente', em, `${f.ref} está “${reg.situacao}”: a nota precisa dizer por que serve`);
}

/** Domínio estruturado ou, no que falta GRZ, pendência registrada (que impede congelar). */
function dominio({ raiz, firme, erro, fontes }: Contexto, escrito: DominioEscrito | null, pendencias: { nome: string }[], em: string) {
  if (!escrito && !pendencias.length) erro('dominio-ausente', em, 'sem domínio: declare os eixos ou registre em dominio_pendencias o que ainda não tem GRZ');
  if (firme && pendencias.length) erro('dominio-pendente', em, `falta GRZ para ${pendencias.map((p) => p.nome).join(', ')}: documento congelado não tem domínio pendente`);
  if (!escrito) return null;
  fontes(escrito.fontes ?? [], `${em}/fontes`);
  return lerDominio(raiz, escrito, (m) => erro('dominio-invalido', em, m));
}

/** Lê um arquivo do repositório e confere pasta, existência e hash; devolve o conteúdo quando dá para ler. */
function conferirArquivo({ raiz, erro }: Contexto, a: Arquivo, pasta: string, em: string): string | null {
  const rel = relativo(a.arquivo);
  if (!rel.startsWith(`${pasta}/`)) { erro('arquivo-fora-da-pasta', em, `${a.arquivo} precisa estar em ${pasta}/`); return null; }
  if (!existsSync(join(raiz, rel))) { erro('arquivo-inexistente', em, a.arquivo); return null; }
  const dados = readFileSync(join(raiz, rel));
  if (sha256(dados) !== a.sha256) erro('hash-diferente', em, `${a.arquivo}: o conteúdo não é o declarado`);
  return dados.toString('utf8');
}

/** Abre outro contrato citado por este e devolve o documento, se for do tipo certo e estiver bem formado. */
function abrirContrato<T extends Cabecalho>(x: Contexto, a: Arquivo, tipo: Contrato, pasta: string, regra: string, em: string): T | null {
  const texto = conferirArquivo(x, a, x.d.ficticio ? PASTA_EXEMPLOS : pasta, em);
  if (texto === null) return null;
  let doc: T;
  try { doc = lerYaml(texto) as T; } catch { x.erro(regra, em, `${a.arquivo} não é YAML válido`); return null; }
  const erros = doc?.contrato === tipo ? validar(x.raiz, doc, a.arquivo, x.passado) : [{ regra: 'contrato-desconhecido' }];
  if (erros.length) { x.erro(regra, em, `${a.arquivo} não é um ${tipo} válido (${[...new Set(erros.map((e) => e.regra))].join(', ')})`); return null; }
  return doc;
}

const conferirUnidade = ({ raiz, erro }: Contexto, m: Medida, variacao: boolean, regra: string, em: string) => {
  const p = problemaDaUnidade(raiz, m, variacao);
  if (p) erro(p.tipo === 'grz' ? 'grandeza-sem-identidade' : regra, em, p.mensagem);
};

// ------------------------------------------------------------------------------------------------ C2 · oráculo

function oraculo(x: Contexto, d: Oraculo) {
  const { erro } = x;
  x.fontes(d.fontes, '/fontes');
  const pasta = d.ficticio ? PASTA_EXEMPLOS : PASTA_ORACULOS;
  const saida = conferirArquivo(x, d.saida, pasta, '/saida');
  const usadas = new Set(BIBLIOTECAS.filter((b) => d.dependencias.some((p) => b.re.test(p.nome))));
  if (d.script) {
    if (relativo(d.script.arquivo) === relativo(d.saida.arquivo) || d.script.sha256 === d.saida.sha256) erro('saida-igual-ao-script', '/saida', 'a saída é o próprio script: não há resposta esperada');
    const texto = conferirArquivo(x, d.script, pasta, '/script');
    const codigo = texto === null ? '' : semComentarios(texto);
    const usa = RE_IMPLEMENTACAO.exec(codigo);
    if (usa) erro('oraculo-usa-a-implementacao', '/script', `o script cita “${usa[0].trim()}”`);
    for (const b of BIBLIOTECAS.filter((y) => y.re.test(codigo) && !usadas.has(y))) {
      erro('dependencia-nao-declarada', '/dependencias', `o script usa ${b.nome}, que não está em dependencias`);
      usadas.add(b);
    }
  }
  for (const b of usadas) if (!b.graus.includes(d.independencia)) erro('biblioteca-limita-a-independencia', '/independencia', `${b.nome}: ${b.porque}`);
  if (EMPIRICOS.includes(d.independencia) && d.origem !== 'dado-publicado') erro('independencia-incoerente', '/independencia', 'experimento e campo exigem dado publicado, não cálculo');
  if (d.independencia === 'matematica' && d.origem === 'dado-publicado') erro('independencia-incoerente', '/independencia', 'resultado matemático não é dado publicado');
  if (d.origem === 'solucao-analitica' && d.independencia !== 'matematica') erro('independencia-incoerente', '/independencia', 'solução analítica é independência matemática');
  if (d.origem === 'dado-publicado' && !d.direitos) erro('direitos-ausentes', '/direitos', 'dado transcrito num repositório público exige a situação dos direitos');
  if (x.firme && d.direitos?.situacao === 'a-confirmar') erro('direitos-ausentes', '/direitos', 'documento congelado não tem direitos a confirmar');

  d.grandezas.forEach((g, i) => {
    const em = `/grandezas/${i}`;
    if (g.papel === 'rotulo' ? g.unidade !== null || g.grz !== null : g.unidade === null) erro('unidade-invalida', em, 'rótulo não tem unidade nem GRZ; entrada e resposta têm unidade');
    else if (g.unidade !== null) conferirUnidade(x, g as Coluna, false, 'unidade-invalida', em);
    if ((g.papel === 'resposta') !== (g.tolerancia !== undefined)) erro('tolerancia-invalida', em, 'toda resposta tem tolerância, e só ela');
    if (g.tolerancia) {
      const { forma, valor } = g.tolerancia;
      const v = Number(valor);
      if (forma === 'meio-ultimo-algarismo' ? valor !== null : !(valor !== null && v > 0 && (forma !== 'relativa' || v < 1))) erro('tolerancia-invalida', em, 'absoluta: maior que zero; relativa: fração entre 0 e 1; meio-ultimo-algarismo: sem valor');
      if (forma === 'relativa' && tentarUnidade(g.unidade ?? '')?.deslocamento) erro('tolerancia-invalida', em, `“${g.unidade}” tem zero arbitrário: 1 % de 0 °C seria zero; use tolerância absoluta ou a coluna em K`);
    }
  });
  if (!d.grandezas.some((g) => g.papel === 'resposta')) erro('saida-invalida', '/grandezas', 'nenhuma coluna é resposta');
  const lido = dominio(x, d.dominio, d.dominio_pendencias, '/dominio');
  if (saida !== null) conferirSaida(d, saida, lido, erro);
}

/** A saída tem as colunas declaradas, só números onde se espera número, e as entradas dentro do domínio. */
function conferirSaida(d: Oraculo, texto: string, lido: Dominio | null, erro: Erro) {
  const [cabecalho, ...linhas] = texto.trim().split(/\r?\n/).map((l) => l.split(',').map((c) => c.trim()));
  if ([...cabecalho].sort().join() !== d.grandezas.map((g) => g.coluna).sort().join()) { erro('coluna-divergente', '/saida', `o arquivo tem ${cabecalho.join(', ')}; o documento declara ${d.grandezas.map((g) => g.coluna).join(', ')}`); return; }
  if (!linhas.length) erro('saida-invalida', '/saida', 'nenhuma linha');
  const ordem = cabecalho.map((c) => d.grandezas.find((g) => g.coluna === c)!);
  const pendentes = new Set(d.dominio_pendencias.map((p) => p.nome.toLowerCase()));
  const entradas = ordem.filter((g) => g.papel === 'entrada');
  const eixos = lido?.eixos ?? [];
  for (const g of entradas) {
    const e = eixos.find((y) => y.nome === g.coluna);
    if (e ? e.grandeza !== g.grz : !pendentes.has(g.coluna.toLowerCase())) erro('entrada-sem-eixo', '/dominio', `${g.coluna} não é eixo do domínio (com a mesma GRZ) nem pendência`);
  }
  for (const e of eixos) if (!entradas.some((g) => g.coluna === e.nome)) erro('entrada-sem-eixo', '/dominio', `o eixo ${e.nome} não é coluna de entrada`);
  // Cada célula está na unidade da coluna, que pode não ser a do eixo. Unidade ilegível já foi recusada acima.
  const unidades = new Map(entradas.map((g) => [g.coluna, tentarUnidade(g.unidade ?? '')]));
  const conferiveis = eixos.length > 0 && eixos.every((e) => unidades.get(e.nome) && entradas.some((g) => g.coluna === e.nome && g.grz === e.grandeza));
  linhas.forEach((l, i) => {
    const ruim = l.length !== ordem.length ? 'número de colunas' : ordem.find((g, k) => g.papel !== 'rotulo' && !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(l[k]))?.coluna;
    if (ruim) { erro('saida-invalida', '/saida', `linha ${i + 2}: ${ruim}`); return; }
    if (!lido || !conferiveis) return;
    const coord = Object.fromEntries(eixos.map((e) => [e.nome, paraSIExato(l[cabecalho.indexOf(e.nome)], unidades.get(e.nome)!)]));
    const r = noDominio({ ...lido, categorias: {} }, coord, {});
    if (!r.dentro) erro('saida-fora-do-dominio', '/saida', `linha ${i + 2}: ${r.motivo}`);
  });
}

// ------------------------------------------------------------------------------------------------ C3 · tabela de sentidos

/** Forma comparável: caixa, espaço e ordem não contam. */
export const normal = (v: unknown): unknown => (typeof v === 'string' ? v.trim().toLowerCase() : Array.isArray(v) ? v.map(normal).sort() : v && typeof v === 'object' ? Object.entries(v).map(([k, y]) => [k, normal(y)]).sort() : v);

/** “outra” só vale com a descrição em extras. */
function outras({ erro }: Contexto, c: Maquina['condicoes'], em: string) {
  for (const [k, v] of Object.entries(c)) if (v === 'outra' && !Object.hasOwn(c.extras, k)) erro('condicao-sem-descricao', `${em}/${k}`, `“outra” exige extras.${k}`);
}

function tabela(x: Contexto, d: Tabela) {
  const { erro } = x;
  const falhas = new Set(d.falhas.map((f) => f.id));
  if (falhas.size !== d.falhas.length) erro('falha-repetida', '/falhas', 'há falha declarada duas vezes');
  const indicadores = new Map(d.indicadores.map((i) => [i.id, i]));
  if (indicadores.size !== d.indicadores.length) erro('indicador-repetido', '/indicadores', 'há indicador declarado duas vezes');
  d.indicadores.forEach((m, i) => conferirUnidade(x, { ...m, nome: m.id }, true, 'unidade-invalida', `/indicadores/${i}`));
  const vistas = new Map<string, number>();
  d.linhas.forEach((l, i) => {
    const em = `/linhas/${i}`;
    const indicador = indicadores.get(l.indicador);
    if (!falhas.has(l.falha)) erro('falha-inexistente', em, `${l.falha} não está em /falhas`);
    if (!indicador) erro('indicador-inexistente', em, `${l.indicador} não está em /indicadores`);
    for (const s of l.condicoes.falhas_simultaneas) if (!falhas.has(s) || s === l.falha) erro('falha-inexistente', `${em}/condicoes/falhas_simultaneas`, `${s} precisa ser outra falha de /falhas`);
    outras(x, l.condicoes, `${em}/condicoes`);
    const chave = JSON.stringify([l.falha, l.indicador, normal(l.condicoes)]);
    if (vistas.has(chave)) erro('linha-repetida', em, `mesma falha, indicador e condições da linha ${vistas.get(chave)}; divergência entre fontes vai em evidencia_contraria`);
    vistas.set(chave, i);
    x.fontes(l.fontes, `${em}/fontes`);
    x.fontes(l.evidencia_contraria.fontes, `${em}/evidencia_contraria/fontes`);
    const vazia = l.sentido === 'sem-evidencia';
    if (vazia !== (l.tipo_de_evidencia === 'nenhuma') || vazia !== (l.fontes.length === 0)) erro('sentido-sem-fonte', em, 'sem-evidencia vai com tipo “nenhuma” e sem fontes; qualquer outro sentido exige fonte');
    if (vazia && l.magnitude) erro('sentido-sem-fonte', em, 'sem evidência não há magnitude');
    if (l.magnitude) magnitude(x, l, l.magnitude, indicador?.unidade, `${em}/magnitude`);
    if ((l.evidencia_contraria.busca === 'encontrada') !== (l.evidencia_contraria.fontes.length > 0)) erro('evidencia-contraria-incoerente', em, '“encontrada” exige fonte, e só ela tem fonte');
    if (x.firme && !vazia && l.evidencia_contraria.busca === 'nao-procurada') erro('evidencia-contraria-nao-procurada', em, 'tabela congelada exige a busca de evidência contrária');
  });
}

function magnitude(x: Contexto, l: Linha, m: Magnitude, unidade: string | undefined, em: string) {
  const { erro } = x;
  const [min, max] = m.valor !== undefined ? [Number(m.valor), Number(m.valor)] : [Number(m.min), Number(m.max)];
  if (m.valor === undefined && !(min < max)) erro('magnitude-invalida', em, `faixa de ${m.min} a ${m.max}`);
  const esperada = m.base === 'relativa-a-referencia' ? '1' : unidade;
  if (esperada !== undefined && m.unidade !== esperada) erro('unidade-invalida', em, `“${m.unidade}”: com base ${m.base}, a unidade é ${esperada}`);
  if ((l.sentido === 'aumenta' && min <= 0) || (l.sentido === 'diminui' && max >= 0)) erro('sinal-incoerente', em, `${l.sentido} com magnitude de ${min} a ${max}`);
  const t = m.tolerancia;
  if (t) x.fontes(t.fontes, `${em}/tolerancia/fontes`);
  if (l.sentido !== 'sem-mudanca') {
    if (t) erro('sem-mudanca-incoerente', em, 'tolerância de ausência de efeito só cabe em sem-mudanca');
    return;
  }
  if (t && !(Number(t.valor) > 0)) erro('sem-mudanca-incoerente', em, 'a tolerância precisa ser maior que zero');
  const maior = Math.max(Math.abs(min), Math.abs(max));
  if (maior > (t ? Number(t.valor) : 0)) erro('sem-mudanca-incoerente', em, `variação de até ${maior} ${m.unidade} ${t ? `passa da tolerância de ${t.valor}` : 'sem tolerância declarada, com fonte'}`);
}

// ------------------------------------------------------------------------------------------------ C4 · incerteza de entrada

/** Folga na abrangência declarada: a própria norma chama k = 2 de “aproximadamente 95 %” (6.3.3, p. 24). */
const FOLGA_ABRANGENCIA = 0.01;

function incertezas(x: Contexto, d: Incertezas) {
  const { erro } = x;
  const indice = new Map(d.entradas.map((e, i) => [e.id, i]));
  if (indice.size !== d.entradas.length) { erro('entrada-repetida', '/entradas', 'há id repetido'); return; }
  d.entradas.forEach((e, i) => {
    const em = `/entradas/${i}`;
    x.fontes(e.fontes, `${em}/fontes`);
    dominio(x, e.dominio, e.dominio_pendencias, `${em}/dominio`);
    const medida = { nome: e.grandeza, grz: e.grz, grz_justificativa: e.grz_justificativa };
    conferirUnidade(x, { ...medida, unidade: e.unidade }, true, 'unidade-da-incerteza', em);
    if (e.unidade_da_leitura) {
      conferirUnidade(x, { ...medida, unidade: e.unidade_da_leitura }, false, 'unidade-da-incerteza', `${em}/unidade_da_leitura`);
      if (!mesmaEscala(e.unidade, e.unidade_da_leitura)) erro('unidade-da-incerteza', `${em}/unidade_da_leitura`, `“${e.unidade}” e “${e.unidade_da_leitura}” têm escalas diferentes: a parte relativa à leitura e a absoluta não se somam`);
    }
    distribuicao(e, em, erro);
    conversao(e, em, erro);
  });

  const n = d.entradas.length;
  const m: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const pares = new Set<string>();
  d.correlacoes.forEach((c, i) => {
    const em = `/correlacoes/${i}`;
    const a = indice.get(c.a);
    const b = indice.get(c.b);
    const r = Number(c.r);
    if (a === undefined || b === undefined || a === b) { erro('correlacao-invalida', em, `${c.a} e ${c.b} precisam ser duas entradas diferentes que existam`); return; }
    if (!(Math.abs(r) <= 1)) { erro('correlacao-invalida', em, `r = ${c.r} fora de −1 a 1`); return; }
    const par = [c.a, c.b].sort().join(' ');
    if (pares.has(par)) erro('correlacao-repetida', em, par);
    pares.add(par);
    m[a][b] = m[b][a] = r;
  });
  if (!semidefinidaPositiva(m)) erro('correlacoes-impossiveis', '/correlacoes', 'a matriz de correlação não é semidefinida positiva');
  // Mesmo instrumento ou mesma referência de calibração: a correlação pode ser significativa (JCGM 100, 5.2.4, p. 22).
  const igual = (a: string | null, b: string | null) => a !== null && b !== null && normal(a) === normal(b);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const [a, b] = [d.entradas[i], d.entradas[j]];
    const comum = igual(a.instrumento, b.instrumento) ? 'o mesmo instrumento' : igual(a.referencia_de_calibracao, b.referencia_de_calibracao) ? 'a mesma referência de calibração' : null;
    if (comum && !pares.has([a.id, b.id].sort().join(' '))) erro('correlacao-nao-declarada', '/correlacoes', `${a.id} e ${b.id} usam ${comum}: declare r, mesmo que seja 0, com a justificativa`);
  }
}

function distribuicao(e: Entrada, em: string, erro: Erro) {
  if (e.avaliacao === 'A' && e.graus_de_liberdade === 'infinito') erro('graus-de-liberdade', em, 'avaliação Tipo A vem de n observações e informa os graus de liberdade, finitos (JCGM 100, 4.2.6, p. 11)');
  if (e.distribuicao === 't-student' && e.graus_de_liberdade === 'infinito') erro('graus-de-liberdade', em, 't de Student exige graus de liberdade finitos; com infinitos, é a normal');
  const { tipo, abrangencia: p } = e.declarado;
  const k = e.declarado.k === null ? NaN : Number(e.declarado.k);
  if (p !== undefined && (tipo !== 'expandida' || !(Number(p) > 0 && Number(p) <= 1))) erro('abrangencia-incoerente', em, 'abrangência é uma fração, e só da incerteza expandida');
  if (tipo !== 'expandida' || !(k > 0)) return;
  // Além da meia-largura não há valores: U = k·u maior que ela contradiz a distribuição (JCGM 100, G.1.3, nota, p. 70).
  const limite = MEIA_LARGURA[e.distribuicao];
  if (limite !== undefined && k > limite * 1.005) { erro('k-incoerente', em, `k = ${e.declarado.k} passa de ${limite.toFixed(3)}, onde a distribuição ${e.distribuicao} já tem 100 % de abrangência`); return; }
  if (p === undefined) return;
  const calculada = abrangencia(e.distribuicao, k, e.graus_de_liberdade === 'infinito' ? Infinity : e.graus_de_liberdade);
  if (Math.abs(calculada - Number(p)) > FOLGA_ABRANGENCIA) erro('abrangencia-incoerente', em, `k = ${e.declarado.k} em ${e.distribuicao} dá ${calculada.toFixed(3)}, não ${p}`);
}

function conversao(e: Entrada, em: string, erro: Erro) {
  const { tipo, modelo, absoluto, relativo_a_leitura: leitura, relativo_ao_fundo_de_escala: fundo, fundo_de_escala: escala } = e.declarado;
  const temAbsoluta = absoluto !== undefined || fundo !== undefined;
  const partes = `${temAbsoluta ? 'a' : ''}${leitura !== undefined ? 'r' : ''}`;
  if (partes !== { constante: 'a', relativa: 'r', combinada: 'ar' }[modelo]) { erro('modelo-incoerente', em, 'constante: absoluto ou fundo de escala; relativa: só relativo_a_leitura; combinada: as duas partes'); return; }
  if ((fundo === undefined) !== (escala === undefined)) { erro('modelo-incoerente', em, 'fração do fundo de escala e fundo_de_escala vão juntos'); return; }
  if ((leitura === undefined) !== (e.unidade_da_leitura === undefined)) erro('modelo-incoerente', em, 'relativo_a_leitura exige unidade_da_leitura, e só ele');
  const u = e.incerteza_padrao;
  if ([absoluto, leitura, fundo, escala, u.absoluta, u.relativa].some((t) => t !== undefined && !(Number(t) > 0))) { erro('incerteza-nao-positiva', em, 'todo termo declarado precisa ser maior que zero'); return; }
  if ([leitura, fundo].some((t) => t !== undefined && Number(t) >= 1)) { erro('modelo-incoerente', em, 'parte relativa é fração: 1 % é 0.01'); return; }
  const div = divisor(tipo, e.declarado.k === null ? null : Number(e.declarado.k), e.distribuicao);
  if (div === null) { erro('conversao-impossivel', em, 'expandida exige k; limite exige distribuição limitada (retangular, triangular ou em-u), sem k; padrao não leva k'); return; }
  const esperadas = {
    absoluta: temAbsoluta ? (Number(absoluto ?? 0) + Number(fundo ?? 0) * Number(escala ?? 0)) / div : undefined,
    relativa: leitura !== undefined ? Number(leitura) / div : undefined,
  };
  for (const parte of ['absoluta', 'relativa'] as const) {
    const esperada = esperadas[parte];
    const dada = u[parte];
    if ((esperada === undefined) !== (dada === undefined) || (esperada !== undefined && Math.abs(Number(dada) - esperada) > 0.005 * esperada)) {
      erro('conversao-errada', `${em}/incerteza_padrao/${parte}`, `${dada ?? 'ausente'}, mas o declarado dá ${esperada?.toPrecision(4) ?? 'nada'}`);
    }
  }
}

// ------------------------------------------------------------------------------------------------ C6 · resultado

/** Métrica de calibração sem família própria. */
const RE_CALIBRACAO = /(?:^|-)(?:calibracao|confiabilidade)(?:-|$)/;

function resultado(x: Contexto, d: Resultado) {
  const { erro } = x;
  const empirico = EMPIRICOS.includes(d.independencia);
  if (!GRAUS_DA_CLASSE[d.classe].includes(d.independencia)) erro('classe-incoerente', '/classe', `${d.classe} admite independência ${GRAUS_DA_CLASSE[d.classe].map((g) => g ?? 'nula').join(' ou ')}, não ${d.independencia ?? 'nula'}`);
  if (empirico && d.amostragem !== 'casos-observados') erro('empirico-com-simulado', '/amostragem', `“${d.independencia}” exige casos observados: caso simulado ou calculado não valida`);
  if ((d.amostragem === 'sorteio-simulado') !== (d.semente !== null)) erro('semente', '/semente', 'sorteio simulado exige a semente, e só ele tem semente');

  escore(x, d);
  const lido = dominio(x, d.dominio_avaliado, d.dominio_pendencias, '/dominio_avaliado');
  if ((d.abrangencia === 'regional') !== (d.cobertura !== undefined)) erro('abrangencia-sem-base', '/abrangencia', 'regional exige o espaçamento máximo justificado em cobertura, e só ela; sem isso, contam só os pontos');
  for (const [eixo, c] of Object.entries(d.cobertura?.espacamento_maximo ?? {})) {
    x.fontes(c.fontes ?? [], `/cobertura/espacamento_maximo/${eixo}/fontes`);
    if (!d.dominio_avaliado?.variaveis?.some((v) => v.nome === eixo)) erro('abrangencia-sem-base', '/cobertura', `${eixo} não é eixo do domínio avaliado`);
  }

  const regressao = d.classe === 'regressao';
  if (regressao !== (d.versoes.referencia !== null) || (regressao && d.versoes.oraculos.length > 0)) erro('regressao-nao-e-oraculo', '/versoes', 'regressão compara com uma versão de referência, sem oráculo; as outras classes, o contrário');
  if (!regressao && !d.versoes.oraculos.length) erro('sem-oraculo', '/versoes/oraculos', `${d.classe} exige oráculo`);
  // Vale também para resultado superado: ele cita a versão do oráculo e do lacre que usou, e esse arquivo não muda.
  d.versoes.oraculos.forEach((o, i) => vinculo(x, d, o, lido, `/versoes/oraculos/${i}`));
  reserva(x, d);
  contagem(x, d);
}

/** Índice heurístico não é probabilidade: não tem Brier nem ECE, e “calibrada” exige a medição que o mostrou. */
function escore(x: Contexto, d: Resultado) {
  const { erro } = x;
  const probabilidade = d.natureza_do_escore.startsWith('probabilidade-');
  const citadas = familiasNoNome(d.metrica);
  if (citadas.length && !citadas.includes(d.familia_da_metrica)) erro('metrica-incoerente', '/familia_da_metrica', `o nome “${d.metrica}” é da família ${citadas.join(' ou ')}, e o documento declara ${d.familia_da_metrica}`);
  if ((FAMILIAS_DE_CALIBRACAO.includes(d.familia_da_metrica) || RE_CALIBRACAO.test(d.metrica)) && d.tipo_de_metrica !== 'calibracao') erro('metrica-de-calibracao', '/tipo_de_metrica', `${d.metrica} é métrica de calibração`);
  if (d.tipo_de_metrica === 'calibracao' && !probabilidade) erro('heuristica-nao-e-probabilidade', '/natureza_do_escore', `calibração mede probabilidade, e o avaliado devolve “${d.natureza_do_escore}”`);
  if ((d.natureza_do_escore === 'probabilidade-calibrada') !== (d.evidencia_de_calibracao !== null)) { erro('calibracao-sem-evidencia', '/evidencia_de_calibracao', 'probabilidade-calibrada aponta o C6 que mediu a calibração, e só ela'); return; }
  if (!d.evidencia_de_calibracao) return;
  const e = abrirContrato<Resultado>(x, d.evidencia_de_calibracao, 'C6', PASTA_RESULTADOS, 'calibracao-sem-evidencia', '/evidencia_de_calibracao');
  if (e && !(e.tipo_de_metrica === 'calibracao' && e.situacao === 'congelado' && EMPIRICOS.includes(e.independencia) && e.natureza_do_escore === 'probabilidade-em-avaliacao')) erro('calibracao-sem-evidencia', '/evidencia_de_calibracao', 'a evidência é um C6 congelado de calibração, com casos observados e escore em avaliação');
}

/** O oráculo citado existe, está congelado, é o mesmo arquivo e tem o grau e o domínio que o resultado diz ter. */
function vinculo(x: Contexto, d: Resultado, o: RefOraculo, avaliado: Dominio | null, em: string) {
  const { erro } = x;
  if (o.manifesto === null || o.sha256_manifesto === null || o.sha256_saida === null) {
    if (d.conjunto !== 'reservado') erro('oraculo-sem-vinculo', em, 'conjunto aberto exige o manifesto C2 e os dois hashes');
    else if (o.manifesto ?? o.sha256_manifesto ?? o.sha256_saida) erro('hash-reservado-exposto', em, 'oráculo reservado vai sem caminho e sem hash: hash sem sal deixa adivinhar o arquivo; o vínculo é o lacre');
    return;
  }
  const c2 = abrirContrato<Oraculo>(x, { arquivo: o.manifesto, sha256: o.sha256_manifesto }, 'C2', PASTA_ORACULOS, 'oraculo-sem-vinculo', em);
  if (!c2) return;
  if (c2.id !== o.id || c2.versao !== o.versao || c2.saida.sha256 !== o.sha256_saida) erro('oraculo-sem-vinculo', em, `o manifesto é ${c2.id}, versão ${c2.versao}, saída ${c2.saida.sha256.slice(0, 8)}…`);
  if (c2.situacao !== 'congelado') erro('oraculo-nao-congelado', em, `${c2.id} está “${c2.situacao}”: congela-se antes de executar (BCCT-16 §7)`);
  if (c2.independencia !== d.independencia) erro('independencia-do-oraculo', em, `o oráculo é “${c2.independencia}”, e o resultado diz “${d.independencia}”; graus diferentes vão em resultados separados`);
  if (!avaliado || !c2.dominio) return;
  const pendentes = new Set(d.dominio_pendencias.map((p) => p.nome.toLowerCase()));
  for (const motivo of foraDoDominio(avaliado, lerDominio(x.raiz, c2.dominio, () => {}), pendentes)) erro('dominio-fora-do-oraculo', em, `${c2.id}: ${motivo}`);
}

/** Conjunto reservado só com lacre aberto pelo Júlio, e nunca com regras escritas por quem viu os casos (BCCT-16 §5.2). */
function reserva(x: Contexto, d: Resultado) {
  const { erro } = x;
  if (d.conjunto !== 'reservado') {
    if (d.lacre) erro('lacre-indevido', '/lacre', 'conjunto aberto não tem lacre');
    return;
  }
  if (!d.lacre) { erro('lacre-ausente', '/lacre', 'conjunto reservado exige o lacre (C7)'); return; }
  const l = abrirContrato<Lacre>(x, d.lacre, 'C7', PASTA_LACRES, 'lacre-ausente', '/lacre');
  if (!l) return;
  if (l.estado !== 'aberto') { erro('lacre-nao-aberto', '/lacre', `o lacre está “${l.estado}”: sem abertura autorizada não há resultado`); return; }
  if (d.data < l.autorizacao_abertura!.data) erro('lacre-nao-aberto', '/data', 'o resultado é anterior à abertura');
  // O grau vem do lacre, declarado antes de haver resultado: o C6 não o escolhe. Vale também para oráculo com manifesto.
  d.versoes.oraculos.forEach((o, i) => {
    const em = `/versoes/oraculos/${i}`;
    const lacrado = l.oraculos.find((y) => y.id === o.id && y.versao === o.versao);
    if (!lacrado) erro('oraculo-fora-do-lacre', em, `${o.id}, versão ${o.versao}, não está no lacre`);
    else if (lacrado.independencia !== d.independencia) erro('independencia-do-oraculo', em, `o lacre declara “${lacrado.independencia}” para ${o.id}, e o resultado diz “${d.independencia}”`);
  });
  const citados = l.oraculos.filter((y) => d.versoes.oraculos.some((o) => o.id === y.id && o.versao === y.versao));
  const casos = citados.reduce((s, y) => s + y.casos, 0);
  // Regressão não cita oráculo: o limite é o lacre inteiro.
  const limite = citados.length ? casos : l.quantidade;
  if (d.total_de_casos > limite) erro('contagem', '/total_de_casos', `${d.total_de_casos} casos, e ${citados.length ? 'os oráculos citados têm' : 'o lacre tem'} ${limite}`);
  const viram = d.versoes.autores_do_avaliado.filter((a) => l.acesso_aos_casos.includes(a));
  if (viram.length) erro('autor-viu-o-reservado', '/versoes/autores_do_avaliado', `${viram.join(', ')} viu os casos e escreveu as regras avaliadas`);
}

function contagem(x: Contexto, d: Resultado) {
  const { erro } = x;
  const proporcao = d.tipo_de_metrica === 'proporcao';
  const fora = d.excluidos.reduce((s, e) => s + e.quantidade, 0);
  if (d.denominador + fora !== d.total_de_casos) erro('contagem', '/total_de_casos', `${d.denominador} avaliados + ${fora} excluídos ≠ ${d.total_de_casos}`);
  if (proporcao !== (d.numerador !== null)) { erro('contagem', '/numerador', 'proporção tem numerador, e só ela'); return; }
  if (d.numerador !== null && d.numerador > d.denominador) { erro('contagem', '/numerador', `${d.numerador} > ${d.denominador}`); return; }
  if (d.tipo_de_metrica === 'continua') conferirUnidade(x, { nome: d.metrica, grz: d.grz, grz_justificativa: d.grz_justificativa, unidade: d.unidade }, true, 'unidade-invalida', '/unidade');
  else if (d.unidade !== '1' || d.grz !== null) erro('unidade-invalida', '/unidade', 'proporção e calibração são números puros: unidade “1”, sem GRZ');
  const { independentes, grupos } = d.dependencia_entre_casos;
  if (independentes !== (grupos === null)) erro('dependencia-entre-casos', '/dependencia_entre_casos', 'casos dependentes informam os grupos; independentes, não');
  if (d.amostragem === 'grade-deterministica' && independentes) erro('dependencia-entre-casos', '/dependencia_entre_casos', 'pontos de uma grade são escolhidos, não sorteados: não são amostras independentes');
  if (d.denominador === 0) {
    if (d.valor !== null || d.intervalo !== null) erro('sem-casos', '/valor', 'sem caso avaliado não há valor nem intervalo');
    return;
  }
  const esperado = d.numerador === null ? null : d.numerador / d.denominador;
  if (d.valor === null || (esperado !== null && Math.abs(d.valor - esperado) > 5e-5)) erro('valor', '/valor', esperado === null ? 'há casos avaliados, e falta o valor' : `esperado ${esperado.toFixed(4)}`);
  limites(d, erro);
  const i = d.intervalo;
  if (!i) { erro('intervalo', '/intervalo', 'com casos avaliados, declare o intervalo ou nao-aplicavel, com a justificativa'); return; }
  if (i.metodo === 'nao-aplicavel') {
    if (i.estimativa_fora_justificativa !== undefined) erro('estimativa-fora-do-intervalo', '/intervalo', 'nao-aplicavel não tem intervalo de onde a estimativa saia');
    if ([i.nivel, i.inferior, i.superior, i.semente].some((v) => v !== null)) erro('intervalo', '/intervalo', 'nao-aplicavel não tem números');
    return;
  }
  if (['wilson', 'bootstrap'].includes(i.metodo) && !independentes) erro('intervalo-supoe-independencia', '/intervalo', `${i.metodo} supõe casos independentes: com grupos ou grade, use bootstrap-conglomerado, estratificado ou nao-aplicavel`);
  if (i.metodo === 'bootstrap-conglomerado' && !((grupos ?? 0) >= 2)) erro('intervalo', '/intervalo', 'bootstrap por conglomerado exige ao menos dois grupos');
  if (i.metodo.startsWith('bootstrap') !== (i.semente !== null)) erro('intervalo', '/intervalo/semente', 'bootstrap exige semente, e só ele');
  if (i.nivel === null || i.inferior === null || i.superior === null || i.inferior > i.superior || (proporcao && (i.inferior < 0 || i.superior > 1))) { erro('intervalo', '/intervalo', 'nível e limites, em ordem; em proporção, entre 0 e 1'); return; }
  // Wilson sempre contém a proporção amostral, e a conta refeita abaixo já o garante. Nos outros métodos a estimativa pode
  // sair do intervalo (percentil do bootstrap com viés, estimativa ponderada): é raro, e precisa ser explicado.
  const explicada = i.estimativa_fora_justificativa !== undefined;
  if (i.metodo === 'wilson') {
    if (explicada) erro('estimativa-fora-do-intervalo', '/intervalo', 'o intervalo de Wilson sempre contém a proporção amostral');
  } else {
    const fora = d.valor !== null && (d.valor < i.inferior || d.valor > i.superior);
    if (fora !== explicada) erro('estimativa-fora-do-intervalo', '/intervalo', fora ? `${d.valor} fora de ${i.inferior} a ${i.superior}: explique em estimativa_fora_justificativa ou corrija` : 'a estimativa está no intervalo: não há o que justificar');
    return;
  }
  if (d.numerador === null || i.nivel !== 0.95) { erro('intervalo', '/intervalo', 'Wilson é para proporção, no nível 0,95'); return; }
  const w = wilson95(d.numerador, d.denominador);
  if (Math.abs(i.inferior - w.inferior) > 5e-5 || Math.abs(i.superior - w.superior) > 5e-5) erro('intervalo', '/intervalo', `Wilson 95 %: ${w.inferior.toFixed(4)} a ${w.superior.toFixed(4)}`);
}

/** Valor e intervalo dentro do que a métrica declarada pode valer. */
function limites(d: Resultado, erro: Erro) {
  const l = limitesDaMetrica(d.familia_da_metrica, d.transformacao);
  const fora = [d.valor, d.intervalo?.inferior, d.intervalo?.superior].filter((v): v is number => typeof v === 'number' && (v < l.min || v > l.max));
  if (fora.length) erro('metrica-fora-do-limite', '/valor', `${d.familia_da_metrica}, transformação ${d.transformacao}, vai de ${l.min} a ${l.max}, e o documento traz ${fora.join(', ')}`);
}

// ------------------------------------------------------------------------------------------------ C7 · lacre

function lacre({ erro }: Contexto, d: Lacre) {
  const vazio = d.estado === 'vazio';
  const aberto = d.estado === 'aberto';
  if (d.versao !== { vazio: 1, lacrado: 2, aberto: 3 }[d.estado]) erro('transicao-do-lacre', '/estado', 'versão 1 vazio, 2 lacrado, 3 aberto: não pula nem volta; conjunto novo é lacre novo');
  if (vazio !== (d.sha256 === null) || vazio !== (d.data_do_lacre === null) || vazio !== (d.quantidade === 0) || (vazio && d.acesso_aos_casos.length + d.oraculos.length > 0)) erro('lacre-incoerente', '/estado', 'vazio: quantidade 0, sem hash, data, acesso nem oráculos; lacrado e aberto: quantidade, hash e data');
  if (!vazio && !d.acesso_aos_casos.length) erro('acesso-nao-declarado', '/acesso_aos_casos', 'lacre com casos declara quem os escreveu ou viu: alguém os montou');
  if (aberto !== (d.autorizacao_abertura !== null)) erro('lacre-incoerente', '/autorizacao_abertura', 'aberto exige a autorização do Júlio, e só ele tem');
  if (!vazio) {
    const casos = d.oraculos.reduce((s, o) => s + o.casos, 0);
    if (casos !== d.quantidade) erro('oraculos-do-lacre', '/oraculos', `os oráculos respondem ${casos} casos, e o lacre tem ${d.quantidade}`);
    if (new Set(d.oraculos.map((o) => `${o.id} ${o.versao}`)).size !== d.oraculos.length) erro('oraculos-do-lacre', '/oraculos', 'o mesmo oráculo aparece duas vezes: um oráculo tem um grau só');
  }
  if (d.autorizacao_abertura && d.autor.tipo === 'ia') erro('ia-nao-autoriza-abertura', '/autorizacao_abertura', 'só pessoa escreve a autorização de abertura');
  else if (aberto && d.autor.frente !== 'julio') erro('abertura-so-do-julio', '/autor/frente', `o lacre é aberto pela frente julio, não por ${d.autor.frente}`);
  if (d.autorizacao_abertura && d.data_do_lacre && d.autorizacao_abertura.data < d.data_do_lacre) erro('lacre-incoerente', '/autorizacao_abertura/data', 'abertura anterior ao lacre');
}

// ------------------------------------------------------------------------------------------------ C8 · máquina sem falha

function maquina(x: Contexto, d: Maquina) {
  outras(x, d.condicoes, '/condicoes');
  x.fontes(d.sem_falha.fontes, '/sem_falha/fontes');
  const vistas = new Set<string>();
  for (const lista of ['ponto_de_operacao', 'indicadores'] as const) d[lista].forEach((m, i) => {
    const em = `/${lista}/${i}`;
    if (vistas.has(m.id)) x.erro('indicador-repetido', em, `${m.id} já foi declarado`);
    vistas.add(m.id);
    x.fontes(m.fontes, `${em}/fontes`);
    if (m.na_fonte.conversao) x.fontes([m.na_fonte.conversao.fonte], `${em}/na_fonte/conversao/fonte`);
    const p = problemaDaUnidade(x.raiz, { ...m, nome: m.id }, true);
    if (p) x.erro(p.tipo === 'grz' ? 'grandeza-sem-identidade' : 'unidade-invalida', em, p.mensagem);
    else conferirConversao(x, m, em);
  });
}

/** Meia unidade do último algarismo escrito. */
const meioAlgarismo = (literal: string) => {
  const [, decimais = '', expoente = '0'] = /^[+-]?\d+(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(literal)!;
  return 0.5 * 10 ** (Number(expoente) - decimais.length);
};

/** `valor` é o da fonte, convertido? Compara em SI; a conversão pode mexer em até um décimo do que a fonte deixa ver. */
function conferirConversao({ erro }: Contexto, m: ValorComFonte, em: string) {
  const { valor, unidade, conversao } = m.na_fonte;
  const destino = tentarUnidade(m.unidade);
  const origem = unidade.trim() === '%' ? { ...tentarUnidade('1')!, fator: 0.01 } : tentarUnidade(unidade);
  const naUnidadeDoValor = !origem && unidade.trim() === m.unidade.trim();
  if (conversao && (origem || naUnidadeDoValor)) { erro('conversao-indevida', em, `“${unidade}” já é conhecida: o validador faz a conta`); return; }
  if (!conversao && !origem && !naUnidadeDoValor) { erro('conversao-sem-fator', em, `“${unidade}” não é conhecida: declare o fator, com a fonte dele`); return; }
  let esperado: number;
  let escrito = Number(m.valor);
  let passo: number;
  if (conversao || !origem || !destino) {
    const fator = conversao ? Number(conversao.fator) : 1;
    const deslocamento = conversao ? Number(conversao.deslocamento) : 0;
    if (!(fator > 0) || (deslocamento !== 0 && m.grz !== 'GRZ-0002')) { erro('conversao-errada', em, 'fator maior que zero; deslocamento, só em temperatura (GRZ-0002)'); return; }
    esperado = fator * Number(valor) + deslocamento;
    passo = fator;
  } else {
    if (origem.dim.join() !== destino.dim.join()) { erro('conversao-errada', em, `“${unidade}” e “${m.unidade}” não medem a mesma coisa`); return; }
    // 10 °C é 283,15 K como temperatura e 10 K como diferença: só a GRZ diz qual é.
    if (origem.deslocamento && m.grz === null) { erro('temperatura-ambigua', em, `“${unidade}” sem GRZ: declare GRZ-0002 (temperatura) ou GRZ-0013 (diferença)`); return; }
    esperado = paraSIExato(valor, m.grz === 'GRZ-0002' ? origem : { ...origem, deslocamento: 0 });
    escrito = paraSIExato(m.valor, destino);
    passo = origem.fator;
  }
  if (Math.abs(escrito - esperado) > 0.1 * meioAlgarismo(valor) * passo + 1e-12 * Math.abs(esperado)) erro('conversao-errada', em, `${valor} ${unidade} não dá ${m.valor} ${m.unidade}`);
  else if (m.grz === 'GRZ-0002' && !(escrito > 0)) erro('valor-impossivel', em, 'temperatura termodinâmica é maior que zero');
}
