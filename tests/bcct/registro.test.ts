/**
 * BCCT · etapa J · validação de um registro inteiro: pastas do BCCT-12 §5.1, nome do arquivo, YAML e esquema.
 * As checagens entre arquivos (ID repetido, ID citado que não existe, dimensões) são da etapa K (compilador).
 */
import { describe, it, expect } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { criarValidador, TIPOS, type ErroBCCT } from '../../tools/bcct/validador';
import { PASTA_ESQUEMAS, PASTA_FIXTURES, PASTA_REGISTRO } from './amostras';

const v = criarValidador(PASTA_ESQUEMAS);
const EXEMPLO = join(PASTA_FIXTURES, 'registro-exemplo');
const fmt = (e: ErroBCCT) => `${e.arquivo ?? ''} ${e.caminho} ${e.palavra} ${e.campo ?? ''} ${e.mensagem}`;

/** Copia a árvore de exemplo para uma pasta temporária, aplica a mudança e valida. */
function quebrar(mudar: (raiz: string) => void): string {
  const raiz = mkdtempSync(join(tmpdir(), 'bcct-'));
  try {
    cpSync(EXEMPLO, raiz, { recursive: true });
    mudar(raiz);
    return v.validarRegistro(raiz).erros.map(fmt).join('\n');
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}
function escrever(raiz: string, rel: string, texto: string) {
  mkdirSync(dirname(join(raiz, rel)), { recursive: true });
  writeFileSync(join(raiz, rel), texto);
}
const EQ = 'disciplinas/TX-07/equacoes/EQ-9001-equacao-sintetica.yaml';

describe('BCCT · registro', () => {
  it('a pasta bcct/ do repositório passa no validador (desde a etapa K, com as entradas reais do piloto)', () => {
    const r = v.validarRegistro(PASTA_REGISTRO);
    expect(r.erros.map(fmt)).toEqual([]);
    // Etapa J: zero entradas. Etapa K: entradas reais; a contagem por tipo está em compilador.test.ts.
    expect(r.entradas).toBeGreaterThan(0);
  });

  it('a árvore de exemplo, com uma entrada de cada tipo na pasta do BCCT-12 §5.1, passa', () => {
    const r = v.validarRegistro(EXEMPLO);
    expect(r.erros.map(fmt)).toEqual([]);
    expect(r.entradas).toBe(Object.keys(TIPOS).length);
    expect(Object.keys(r.porTipo).sort()).toEqual(Object.keys(TIPOS).sort());
  });

  it('recusa arquivo fora das pastas do layout', () => {
    expect(quebrar((r) => escrever(r, 'outros/EQ-9002.yaml', 'id: EQ-9002\n'))).toMatch(/arquivo-pasta/);
  });

  it('recusa nome de arquivo que não começa pelo ID da entrada', () => {
    expect(quebrar((r) => renameSync(join(r, EQ), join(r, 'disciplinas/TX-07/equacoes/EQ-9002-outra.yaml')))).toMatch(/arquivo-nome/);
  });

  it('recusa entrada de um tipo na pasta de outro', () => {
    expect(quebrar((r) => renameSync(join(r, EQ), join(r, 'disciplinas/TX-07/conceitos/EQ-9001-equacao-sintetica.yaml')))).toMatch(
      /arquivo-tipo/,
    );
  });

  it('recusa entrada cujo nó principal não é da disciplina da pasta', () => {
    const msg = quebrar((r) => {
      const texto = readFileSync(join(r, EQ), 'utf8').replace('no_principal: TX-07.5', 'no_principal: TX-11.1');
      writeFileSync(join(r, EQ), texto);
    });
    expect(msg).toMatch(/arquivo-disciplina/);
  });

  it('recusa regra fora da pasta do seu motor', () => {
    const msg = quebrar((r) => {
      const f = join(r, 'regras/diagnostico/RIN-9001-regra-sintetica.yaml');
      writeFileSync(f, readFileSync(f, 'utf8').replace('motor: diagnostico', 'motor: adega'));
    });
    expect(msg).toMatch(/rin-motor/);
  });

  it('recusa YAML inválido ou com chave repetida', () => {
    expect(quebrar((r) => writeFileSync(join(r, EQ), readFileSync(join(r, EQ), 'utf8') + 'versao: 2\n'))).toMatch(/arquivo-yaml/);
    expect(quebrar((r) => writeFileSync(join(r, EQ), 'id: [EQ-9001\n'))).toMatch(/arquivo-yaml/);
  });

  it('item de aplicação ainda não tem esquema (etapa C do BCCT-05): o validador avisa em vez de aceitar calado', () => {
    expect(quebrar((r) => escrever(r, 'itens/TER-001.yaml', 'id: TER-001\n'))).toMatch(/arquivo-sem-esquema/);
  });

  it('Markdown e esquemas JSON não são entradas', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'bcct-'));
    try {
      cpSync(EXEMPLO, raiz, { recursive: true });
      escrever(raiz, 'disciplinas/TX-07/deducoes/EQ-9001.md', '# Dedução sintética\n');
      escrever(raiz, 'esquemas/qualquer.schema.json', '{}');
      const r = v.validarRegistro(raiz);
      expect(r.erros.map(fmt)).toEqual([]);
      expect(r.entradas).toBe(Object.keys(TIPOS).length);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });
});
