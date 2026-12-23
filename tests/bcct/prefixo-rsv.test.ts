/**
 * RSV-0073, opção B (docs/bcct/BCCT-15-PROPOSTA-RSV-0073.md, critérios CA-4 a CA-6): o prefixo RSV é reservado, o
 * compilador sabe que os cartões do quadro existem e o registro científico não cria relação apontando para eles.
 *
 * O cartão não é entrada do registro: não ganha validação, revisão nem autorização. Os casos rodam em cópias
 * temporárias. O número de cartão inexistente é montado no código, para este arquivo não citar um ID que não existe.
 */
import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lerCatalogo } from '../../tools/bcct/catalogo';
import { ARQ, com, compilarCopia, errosDe, escrever, trocar } from './ajudantes';

const EXISTENTE = 'RSV-0001';
const INEXISTENTE = `RSV-${8999}`;

/** Acrescenta uma nota de texto a uma entrada do registro. */
const comNota = (raiz: string, nota: string) => trocar(raiz, ARQ.CPT1, /\n?$/, `\nnotas: "${nota}"\n`);
const comTitulo = (raiz: string, id: string) => escrever(raiz, 'tests/sintetico.test.ts', `it('${id} · regressão sintética', () => {});\n`);
const doCartao = (r: ReturnType<typeof compilarCopia>, id: string) => r.diagnosticos.filter((d) => d.mensagem.includes(id));

describe('BCCT · catálogo dos cartões do quadro', () => {
  it('o ID vem do nome do arquivo do cartão; arquivo com outro nome não conta, e sem a pasta não há erro', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'bcct-cat-'));
    try {
      expect(() => lerCatalogo(tmp)).not.toThrow();
      const pasta = join(tmp, 'docs', 'bcct', 'ressalvas', 'cartoes');
      mkdirSync(pasta, { recursive: true });
      for (const n of ['RSV-0002-um.yaml', 'RSV-10000-dois.yaml', 'RSV-12-curto.yaml', 'rascunho.yaml', 'RSV-0003.txt']) writeFileSync(join(pasta, n), 'id: x\n');
      const cat = lerCatalogo(tmp);
      expect([...cat.keys()].filter((k) => k.startsWith('RSV-')).sort()).toEqual(['RSV-0002', 'RSV-10000']);
      expect(cat.get('RSV-0002')!.origem).toBe('docs/bcct/ressalvas/cartoes/RSV-0002-um.yaml');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('BCCT · citação de cartão do quadro', () => {
  it('citar um cartão existente em texto do registro ou em título de teste não gera erro nem aviso', () => {
    const r = compilarCopia((raiz) => {
      comNota(raiz, `ver o cartão ${EXISTENTE} do quadro`);
      comTitulo(raiz, EXISTENTE);
    });
    expect(doCartao(r, EXISTENTE)).toEqual([]);
    expect(r.arestas.filter((a) => a.de === EXISTENTE || a.para === EXISTENTE)).toEqual([]);
  });

  it('citar um cartão inexistente é erro no título de teste e aviso no texto do registro', () => {
    const r = compilarCopia((raiz) => {
      comNota(raiz, `ver o cartão ${INEXISTENTE} do quadro`);
      comTitulo(raiz, INEXISTENTE);
    });
    expect(com(r, 'teste-id-inexistente').map((d) => d.nivel)).toEqual(['erro']);
    expect(com(r, 'referencia-em-texto-inexistente').filter((d) => d.mensagem.includes(INEXISTENTE)).map((d) => d.nivel)).toEqual(['aviso']);
  });
});

describe('BCCT · o registro não cria relação com cartão do quadro', () => {
  it('relação explícita apontando para um cartão existente é recusada e não entra no grafo', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CPT1, /^relacoes:\n/m, `relacoes:\n  - {tipo: depende_de, alvo: ${EXISTENTE}}\n`));
    expect(com(r, 'relacao-com-ressalva').map((d) => d.nivel)).toEqual(['erro']);
    expect(r.arestas.filter((a) => a.de === EXISTENTE || a.para === EXISTENTE)).toEqual([]);
  });

  it('campo de ID que vira relação (causa de uma relação causal) também recusa cartão', () => {
    const r = compilarCopia((raiz) => trocar(raiz, ARQ.CAU2, /^causa: .*$/m, `causa: ${EXISTENTE}`));
    // Quem recusa é o esquema do campo (o registro também acusa a regra que perdeu a hipótese, mas não é essa a prova).
    expect(errosDe(r).filter((e) => e.startsWith('anyOf CAU-0002: /causa'))).not.toEqual([]);
    expect(r.arestas.filter((a) => a.de === EXISTENTE || a.para === EXISTENTE)).toEqual([]);
  });
});
