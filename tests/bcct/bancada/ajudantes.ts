/** Apoio aos testes dos contratos: muda um exemplo e devolve as regras violadas, no repositório ou numa cópia temporária. */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { lerYaml } from '../../../tools/bcct/validador';
import { PASTA_CONTRATOS, PASTA_EXEMPLOS, PASTA_LACRES, PASTA_ORACULOS, PASTA_RESULTADOS, sha256, validarContrato } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';

export type Doc = any;
export const caminho = (nome: string) => `${PASTA_EXEMPLOS}/${nome}.yaml`;
export const ler = (nome: string): Doc => lerYaml(readFileSync(join(RAIZ, caminho(nome)), 'utf8'));
export const unicas = (raiz: string, d: Doc, onde: string): string[] => [...new Set(validarContrato(raiz, d, onde).map((e) => e.regra))];
/** Regras que o exemplo passa a violar depois da mudança. */
export const regras = (nome: string, mudar: (d: Doc) => void): string[] => {
  const d = ler(nome);
  mudar(d);
  return unicas(RAIZ, d, caminho(nome));
};

const criadas: string[] = [];
export const limpar = () => criadas.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true }));

/** Cópia do que os contratos leem, para gravar oráculos, resultados e lacres de teste sem tocar no repositório. */
export function copia() {
  const raiz = mkdtempSync(join(tmpdir(), 'bcct-contratos-'));
  criadas.push(raiz);
  for (const p of [PASTA_CONTRATOS, PASTA_ORACULOS, PASTA_EXEMPLOS, 'bcct/esquemas', 'bcct/grandezas', 'bcct/fontes']) cpSync(join(RAIZ, p), join(raiz, p), { recursive: true });
  const gravar = (arquivo: string, conteudo: Doc) => {
    const texto = typeof conteudo === 'string' ? conteudo : stringify(conteudo);
    mkdirSync(dirname(join(raiz, arquivo)), { recursive: true });
    writeFileSync(join(raiz, arquivo), texto);
    return { arquivo, sha256: sha256(texto) };
  };
  return { raiz, gravar };
}

const FONTE_REAL = [{ ref: 'NIST-IR-7350-2006', local: 'p. 44' }];

/** Documentos com cara de reais (ficticio: false), só na cópia temporária: o caminho completo, oráculo → resultado. */
export function cenarioReal(mudarOraculo: (d: Doc) => void = () => {}, csv = 'x,y\n1,2\n3,6\n') {
  const c = copia();
  const oraculo = { ...ler('oraculo'), ficticio: false, fontes: FONTE_REAL };
  oraculo.script = c.gravar(`${PASTA_ORACULOS}/o.py`, 'print("x,y")\n');
  oraculo.saida = { ...c.gravar(`${PASTA_ORACULOS}/o.csv`, csv), formato: 'csv' };
  mudarOraculo(oraculo);
  const manifesto = c.gravar(`${PASTA_ORACULOS}/o-v${oraculo.versao}.yaml`, oraculo);
  const resultado = { ...ler('resultado'), ficticio: false };
  resultado.versoes.oraculos = [{ id: oraculo.id, versao: oraculo.versao, manifesto: manifesto.arquivo, sha256_manifesto: manifesto.sha256, sha256_saida: oraculo.saida.sha256 }];
  const validar = (mudar: (d: Doc) => void = () => {}) => {
    const d = structuredClone(resultado);
    mudar(d);
    return unicas(c.raiz, d, `${PASTA_RESULTADOS}/r-v${d.versao}.yaml`);
  };
  return { ...c, oraculo, resultado, validar, validarOraculo: () => unicas(c.raiz, oraculo, manifesto.arquivo) };
}

/** Oráculo de dado medido e publicado: o único que sustenta classe de validação. */
export const experimental = (d: Doc) => { d.origem = 'dado-publicado'; d.independencia = 'experimento'; d.direitos = { situacao: 'dominio-publico', nota: 'teste' }; delete d.script; };
export const validacao = (d: Doc) => { d.classe = 'validacao-experimental'; d.independencia = 'experimento'; d.amostragem = 'casos-observados'; d.semente = null; };

/** Família e conta que o C6 declara desde a 0.3; sem nada, a própria medida de base. */
export const medida = (metrica: string, familia: string, transformacao = 'nenhuma') => ({ metrica, familia_da_metrica: familia, transformacao });

const pessoa = { frente: 'julio', tipo: 'humano', ferramenta: null, modelo: null };
export const lacrado = (d: Doc) => { Object.assign(d, { versao: 2, substitui: { versao: 1, motivo: 'teste' }, estado: 'lacrado', quantidade: 20, sha256: 'a'.repeat(64), data_do_lacre: '2026-12-25', acesso_aos_casos: ['R-B'], oraculos: [{ id: 'oraculo-reservado', versao: 1, independencia: 'implementacao', casos: 20 }] }); };
export const aberto = (d: Doc) => { lacrado(d); Object.assign(d, { versao: 3, substitui: { versao: 2, motivo: 'teste' }, estado: 'aberto', autor: { ...pessoa }, autorizacao_abertura: { data: '2026-12-25', por: 'Júlio' } }); };

/** Resultado sobre conjunto reservado, com o lacre de teste gravado na cópia. */
export function cenarioReservado(mudarLacre: (d: Doc) => void) {
  const c = cenarioReal();
  const l = { ...ler('lacre'), ficticio: false };
  mudarLacre(l);
  const lacre = c.gravar(`${PASTA_LACRES}/l-v${l.versao}.yaml`, l);
  return {
    ...c,
    validar: (mudar: (d: Doc) => void = () => {}) => c.validar((d) => {
      d.conjunto = 'reservado';
      d.lacre = lacre;
      d.versoes.oraculos = [{ id: 'oraculo-reservado', versao: 1, manifesto: null, sha256_manifesto: null, sha256_saida: null }];
      mudar(d);
    }),
  };
}
