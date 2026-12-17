/**
 * BCCT · etapas K e K+ (e complementação final da K+) · ajudantes dos testes do compilador.
 *
 * Cada caso inválido roda numa cópia temporária do registro (bcct/) e das ferramentas (tools/bcct/), com uma única
 * mudança. O registro real nunca é alterado pelos testes.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { compilar, type Camada, type OpcoesCompilador, type ResultadoCompilacao } from '../../tools/bcct/compilador';
import { lerCatalogo } from '../../tools/bcct/catalogo';
import { PASTA_REGISTRO, RAIZ } from './amostras';

export const CATALOGO = lerCatalogo(RAIZ);

/** Arquivos do registro real usados nas mudanças. */
export const ARQ = {
  EQ1: 'bcct/disciplinas/TX-07/equacoes/EQ-0001-clausius-clapeyron.yaml',
  EQ2: 'bcct/disciplinas/TX-07/equacoes/EQ-0002-gas-ideal.yaml',
  MOD1: 'bcct/disciplinas/TX-07/modelos/MOD-0001-pressao-de-vapor-clausius-clapeyron.yaml',
  CPT1: 'bcct/disciplinas/TX-07/conceitos/CPT-0001-equilibrio-liquido-vapor.yaml',
  PRP1: 'bcct/propriedades/PRP-0001-saturacao-da-agua-iapws-sr1-86.yaml',
  CV1: 'bcct/validacao/casos/CV-0001-clapeyron-tabela-iapws.yaml',
  CV2: 'bcct/validacao/casos/CV-0002-erro-de-clausius-clapeyron.yaml',
  CV3: 'bcct/validacao/casos/CV-0003-implementacao-iapws-sr1-86.yaml',
  CV4: 'bcct/validacao/casos/CV-0004-ponto-triplo-medido.yaml',
  CAU2: 'bcct/causais/CAU-0002-nao-condensaveis-subresfriamento.yaml',
  CAU5: 'bcct/causais/CAU-0005-baixa-vazao-de-ar-subresfriamento.yaml',
  GRZ1: 'bcct/grandezas/GRZ-0001-pressao-absoluta.yaml',
  GRZ12: 'bcct/grandezas/GRZ-0012-constante-especifica-do-gas.yaml',
  CST1: 'bcct/grandezas/CST-0001-constante-molar-dos-gases.yaml',
  ORACULO: 'tools/bcct/oraculos/clapeyron_iapws.py',
} as const;

/**
 * Opções de compilação de uma cópia. As funções executadas são as do repositório real (importadas pelo registro de
 * executores), por isso a procedência (KP-01) aceita as duas raízes: a cópia e o repositório.
 */
const opcoesDaCopia = (raiz: string): OpcoesCompilador => ({ raizRegistro: join(raiz, 'bcct'), raizRepositorio: raiz, catalogo: CATALOGO, pastasApp: ['src'], pastasTestes: ['tests'], raizesDoCodigo: [raiz, RAIZ] });
const novaCopia = (): string => {
  const raiz = mkdtempSync(join(tmpdir(), 'bcct-k-'));
  cpSync(PASTA_REGISTRO, join(raiz, 'bcct'), { recursive: true });
  cpSync(join(RAIZ, 'tools/bcct'), join(raiz, 'tools/bcct'), { recursive: true });
  return raiz;
};

/** Copia o registro e as ferramentas para uma raiz temporária, aplica a mudança e compila. */
export function compilarCopia(mudar: (raiz: string) => void, opcoes: Partial<OpcoesCompilador> = {}): ResultadoCompilacao {
  const raiz = novaCopia();
  try {
    mudar(raiz);
    return compilar({ ...opcoesDaCopia(raiz), ...opcoes });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}
/**
 * Como compilarCopia, mas a mudança pode ser assíncrona e devolver opções (por exemplo, executores com uma função de um
 * módulo escrito na cópia e importado dinamicamente: controle positivo da procedência, KP-01).
 */
export async function compilarCopiaAssincrona(mudar: (raiz: string) => Promise<Partial<OpcoesCompilador> | void>): Promise<ResultadoCompilacao> {
  const raiz = novaCopia();
  try {
    const extra = (await mudar(raiz)) ?? {};
    return compilar({ ...opcoesDaCopia(raiz), ...extra });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}
/** Troca um trecho de um arquivo da cópia; falha se o trecho não existir (a mudança precisa acontecer). */
export function trocar(raiz: string, rel: string, de: string | RegExp, para: string) {
  const c = join(raiz, rel);
  const antes = readFileSync(c, 'utf8');
  const depois = antes.replace(de, para);
  if (depois === antes) throw new Error(`trecho não encontrado em ${rel}: ${String(de)}`);
  writeFileSync(c, depois);
}
export function escrever(raiz: string, rel: string, texto: string) {
  mkdirSync(dirname(join(raiz, rel)), { recursive: true });
  writeFileSync(join(raiz, rel), texto);
}
export function ler(raiz: string, rel: string): string {
  return readFileSync(join(raiz, rel), 'utf8');
}
/** Troca o bloco inteiro `tolerancia:` de um caso CV (até o campo seguinte, `oraculo:`). */
export function trocarTolerancia(raiz: string, rel: string, bloco: string) {
  trocar(raiz, rel, /\ntolerancia:\n(?:[ ]+.*\n)+?(?=oraculo:)/, `\n${bloco.trimEnd()}\n`);
}
export const com = (r: ResultadoCompilacao, codigo: string, id?: string) => r.diagnosticos.filter((d) => d.codigo === codigo && (id === undefined || d.id === id));
export const camadaDe = (r: ResultadoCompilacao, codigo: string): Camada | undefined => r.diagnosticos.find((d) => d.codigo === codigo)?.camada;
export const errosDe = (r: ResultadoCompilacao) => r.diagnosticos.filter((d) => d.nivel === 'erro').map((d) => `${d.codigo} ${d.id ?? d.arquivo ?? ''}: ${d.mensagem}`);
export const codigosDeErro = (r: ResultadoCompilacao) => [...new Set(r.diagnosticos.filter((d) => d.nivel === 'erro').map((d) => d.codigo))].sort();
