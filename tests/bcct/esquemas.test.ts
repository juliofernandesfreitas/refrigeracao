/**
 * BCCT · etapa J · os esquemas existem, compilam e seguem o BCCT-12 (§4.1 tipos, §4.3 relações).
 * Se alguém mudar a lista fechada no documento sem mudar o esquema (ou o contrário), estes testes falham.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { criarValidador, TIPOS, PREFIXOS_FORA_DO_REGISTRO, PREFIXOS_RESERVADOS, vocabularioDeRelacoes } from '../../tools/bcct/validador';
import { PASTA_ESQUEMAS, BCCT_12, amostras } from './amostras';

const doc = readFileSync(BCCT_12, 'utf8');
const secao = (inicio: string, fim: string) => doc.slice(doc.indexOf(inicio), doc.indexOf(fim));

/** Prefixos da tabela do BCCT-12 §4.1 (primeira coluna, entre crases). */
function prefixosDoDocumento(): string[] {
  const linhas = secao('### 4.1 Tipos de entrada', '### 4.2 Regras de ID').split('\n').filter((l) => l.startsWith('| `'));
  return linhas.flatMap((l) => [...l.split('|')[1].matchAll(/`([A-Z]+)`/g)].map((m) => m[1]));
}

/** Relações da tabela do BCCT-12 §4.3: nome, inversa, simétrica ou gerada. */
function relacoesDoDocumento() {
  const linhas = secao('### 4.3 Relações', '### 4.4 Grafo').split('\n').filter((l) => l.startsWith('| `'));
  return linhas.map((l) => {
    const col = l.split('|').map((c) => c.trim());
    const nome = /`([a-z_]+)`/.exec(col[1])![1];
    const inv = col[3];
    if (inv.startsWith('simétrica')) return { nome, simetrica: true };
    if (inv.startsWith('gerada')) return { nome, gerada: true };
    return { nome, inversa: /`([a-z_]+)`/.exec(inv)![1] };
  });
}

describe('BCCT · esquemas (etapa J)', () => {
  it('todos os esquemas compilam no modo estrito do Ajv', () => {
    const v = criarValidador(PASTA_ESQUEMAS);
    expect(v.tipos().sort()).toEqual(Object.keys(TIPOS).sort());
  });

  it('cada tipo da tabela do BCCT-12 §4.1 tem esquema, ou está na lista explícita de fora do registro', () => {
    const doDoc = prefixosDoDocumento();
    expect(doDoc.length).toBeGreaterThanOrEqual(15);
    const cobertos = new Set([...Object.values(TIPOS).flatMap((t) => t.prefixos), ...Object.keys(PREFIXOS_FORA_DO_REGISTRO)]);
    for (const p of doDoc) expect(cobertos.has(p), `prefixo ${p} sem esquema`).toBe(true);
  });

  it('a amostra mínima de cada tipo é aceita', () => {
    const v = criarValidador(PASTA_ESQUEMAS);
    for (const [tipo, obj] of Object.entries(amostras())) {
      expect(v.validarEntrada(obj, tipo), tipo).toEqual([]);
    }
  });

  it('o vocabulário de relações é o do BCCT-12 §4.3, com as mesmas inversas', () => {
    const doDoc = relacoesDoDocumento();
    expect(doDoc.length).toBe(20);
    const vocab = vocabularioDeRelacoes(PASTA_ESQUEMAS);
    expect(vocab.map((r) => r.nome)).toEqual(doDoc.map((r) => r.nome));
    for (const r of doDoc) {
      const x = vocab.find((y) => y.nome === r.nome)!;
      expect({ nome: x.nome, inversa: x.inversa, simetrica: x.simetrica, gerada: x.gerada }, r.nome).toEqual({
        nome: r.nome,
        inversa: r.inversa,
        simetrica: r.simetrica,
        gerada: r.gerada,
      });
    }
  });

  it('as listas de nomes do cabeçalho (camposBase, camposConhecimento) acompanham os campos declarados', () => {
    // Os nomes ficam numa lista que nunca falha, para que um campo faltante do cabeçalho não vire também
    // “propriedade não avaliada” (o Ajv descarta as anotações de um $ref que falhou).
    const c = JSON.parse(readFileSync(`${PASTA_ESQUEMAS}/comum.schema.json`, 'utf8')).$defs;
    const nomes = (d: { properties?: Record<string, unknown> }) => Object.keys(d.properties ?? {}).sort();
    expect(nomes(c.camposBase)).toEqual(nomes(c.base));
    expect(c.camposConhecimento.$ref).toBe('#/$defs/camposBase');
    expect(nomes(c.camposConhecimento)).toEqual(nomes(c.cabecalhoConhecimento));
    for (const d of [c.camposBase, c.camposConhecimento]) {
      expect(Object.values(d.properties).every((x) => x === true)).toBe(true);
    }
  });

  it('todo esquema de tipo que usa o cabeçalho também aplica a lista de nomes correspondente', () => {
    for (const t of Object.keys(TIPOS)) {
      const e = JSON.parse(readFileSync(`${PASTA_ESQUEMAS}/${t}.schema.json`, 'utf8'));
      if (!e.$ref) continue;
      const alvo = e.$ref.endsWith('/cabecalhoConhecimento') ? 'camposConhecimento' : 'camposBase';
      const refs = (e.allOf ?? []).map((x: { $ref?: string }) => x.$ref);
      expect(refs, t).toContain(`comum.schema.json#/$defs/${alvo}`);
    }
  });

  it('a forma de ID que a chave de fonte não pode ter usa os mesmos prefixos que o validador reserva', () => {
    const c = JSON.parse(readFileSync(`${PASTA_ESQUEMAS}/comum.schema.json`, 'utf8')).$defs;
    const doEsquema = /^\^\(([A-Z|]+)\)/.exec(c.formaDeId.pattern)![1].split('|').sort();
    expect(doEsquema).toEqual([...PREFIXOS_RESERVADOS].sort());
  });

  // RSV-0073, critérios CA-1 e CA-2 (o CA-3 é o teste acima).
  it('chave de fonte com a forma de um ID de cartão do quadro é recusada, e as parecidas continuam aceitas', () => {
    const v = criarValidador(PASTA_ESQUEMAS);
    const fonte = amostras().fonte as Record<string, unknown>;
    for (const id of ['RSV-0001', 'RSV-10000']) expect(v.validarEntrada({ ...fonte, id }, 'fonte'), id).not.toEqual([]);
    for (const id of ['CALLEN-1985', 'RSV-CAMPO-2020']) expect(v.validarEntrada({ ...fonte, id }, 'fonte'), id).toEqual([]);
  });

  it('o esquema comum só deixa o autor escrever relações diretas e não geradas', () => {
    const comum = JSON.parse(readFileSync(`${PASTA_ESQUEMAS}/comum.schema.json`, 'utf8'));
    const doEsquema: string[] = comum.$defs.tipoDeRelacao.enum;
    const escreviveis = vocabularioDeRelacoes(PASTA_ESQUEMAS)
      .filter((r) => !r.gerada)
      .map((r) => r.nome);
    expect(doEsquema).toEqual(escreviveis);
  });
});
