/**
 * BCCT · etapa L · taxonomia no registro (bcct/taxonomia/), gerada do BCCT-09.
 *
 * Com BCCT_GERAR=1 (npm run bcct:gerar), os arquivos são reescritos a partir do documento; sem ele, o teste confere que
 * o que está no repositório é exatamente o que o gerador produz hoje (gerado, nunca editado à mão: BCCT-10 §7.5).
 */
import { describe, it, expect } from 'vitest';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { ARQUIVO_BCCT09, expandirFaixas, lerTaxonomia, yamlDaDisciplina, dividir } from '../../tools/bcct/taxonomia';
import { compilar } from '../../tools/bcct/compilador';
import { criarValidador } from '../../tools/bcct/validador';
import { PASTA_REGISTRO, RAIZ } from './amostras';
import { com, compilarCopia, escrever, trocar, ARQ } from './ajudantes';

const PASTA = join(PASTA_REGISTRO, 'taxonomia');
const gerado = lerTaxonomia(readFileSync(join(RAIZ, ARQUIVO_BCCT09), 'utf8'));

if (process.env.BCCT_GERAR) {
  mkdirSync(PASTA, { recursive: true });
  for (const d of gerado.disciplinas) writeFileSync(join(PASTA, `${d.id}.yaml`), yamlDaDisciplina(d));
}

const nos = gerado.disciplinas.flatMap((d) => d.nos);

describe('Taxonomia · leitura do BCCT-09', () => {
  it('58 disciplinas e 542 subdisciplinas com código, sem divergência entre cabeçalhos e a tabela da seção 2', () => {
    expect(gerado.divergencias).toEqual([]);
    expect(gerado.disciplinas).toHaveLength(58);
    expect(nos).toHaveLength(542);
    expect(new Set(nos.map((n) => n.id)).size).toBe(542);
  });

  it('graus como o BCCT-09 §1.5 descreve: 31 disciplinas em D4, 27 em D3; D5 só em TX-07.5, TX-27.2 e TX-46.2', () => {
    const porGrau = (g: string) => gerado.disciplinas.filter((d) => d.grau === g).length;
    expect([porGrau('D3'), porGrau('D4')]).toEqual([27, 31]);
    expect(nos.filter((n) => n.grau === 'D5').map((n) => n.id)).toEqual(['TX-07.5', 'TX-27.2', 'TX-46.2']);
    for (const d of gerado.disciplinas) expect(`D${Math.min(...d.nos.map((n) => Number(n.grau.slice(1))))}`).toBe(d.grau);
  });

  it('marcas da tabela: 30 disciplinas prioritárias (segunda diretriz) e as áreas I a IX', () => {
    expect(gerado.disciplinas.filter((d) => d.prioridade)).toHaveLength(30);
    expect([...new Set(gerado.disciplinas.map((d) => d.area))].sort()).toEqual(['I', 'II', 'III', 'IV', 'IX', 'V', 'VI', 'VII', 'VIII']);
    expect(gerado.disciplinas.filter((d) => ['TX-51', 'TX-52', 'TX-56'].includes(d.id)).map((d) => d.area)).toEqual(['III', 'VI', 'VI']);
  });

  it('subcapítulos D5 ficam como texto do nó, sem código (BCCT-09 §1.2)', () => {
    const tx075 = nos.find((n) => n.id === 'TX-07.5')!;
    expect(tx075.subcapitulos!.map((s) => s.titulo)).toContain('Clapeyron e Clausius-Clapeyron');
    expect(tx075.no_app).toEqual(['TER-002']);
  });

  it('rótulo dentro de parênteses e faixas de IDs do app são lidos sem cortar o texto', () => {
    const tx366 = nos.find((n) => n.id === 'TX-36.6')!;
    expect(tx366.liga_com).toEqual(['TX-39.4']);
    expect(tx366.capitulos).toEqual(['Congelamento criogênico de alimentos (liga com TX-39.4)', 'medicina', 'supercondutividade']);
    expect(expandirFaixas('CIC-001 a CIC-003, ACH-04')).toEqual(['CIC-001', 'CIC-002', 'CIC-003', 'ACH-04']);
    expect(dividir('a (b; c); d.')).toEqual(['a (b; c)', 'd']);
  });
});

describe('Taxonomia · arquivos do registro', () => {
  it('bcct/taxonomia/ tem exatamente os 58 arquivos gerados, iguais ao que o gerador produz hoje', () => {
    expect(existsSync(PASTA)).toBe(true);
    const arquivos = readdirSync(PASTA).sort();
    expect(arquivos).toEqual(gerado.disciplinas.map((d) => `${d.id}.yaml`).sort());
    for (const d of gerado.disciplinas) expect(readFileSync(join(PASTA, `${d.id}.yaml`), 'utf8'), d.id).toBe(yamlDaDisciplina(d));
  });

  it('cada arquivo passa no esquema tx e na regra tx-filho do validador', () => {
    const v = criarValidador(join(PASTA_REGISTRO, 'esquemas'));
    for (const nome of readdirSync(PASTA)) {
      const erros = v.validarEntrada(parse(readFileSync(join(PASTA, nome), 'utf8')), 'tx');
      expect(erros, nome).toEqual([]);
    }
  });

  it('o compilador lê as 58 disciplinas, e os nós do registro têm precedência sobre o catálogo dos documentos', () => {
    const r = compilar({ raizRegistro: PASTA_REGISTRO, raizRepositorio: RAIZ });
    expect(r.porTipo.tx).toBe(58);
    expect(r.diagnosticos.filter((d) => d.nivel === 'erro')).toEqual([]);
    // Nó que só existisse no documento deixa de existir quando a taxonomia está no registro.
    const s = compilarCopia((raiz) => trocar(raiz, ARQ.GRZ1, 'no_principal: TX-27.1', 'no_principal: TX-27.99'));
    expect(com(s, 'referencia-inexistente', 'GRZ-0001').length).toBeGreaterThan(0);
  });

  it('nó duplicado entre dois arquivos da taxonomia é erro', () => {
    const r = compilarCopia((raiz) => {
      const t = readFileSync(join(raiz, 'bcct/taxonomia/TX-05.yaml'), 'utf8');
      escrever(raiz, 'bcct/taxonomia/TX-05.yaml', t.replace('  - id: TX-05.7\n', '  - id: TX-05.7\n    nos:\n      - id: TX-05.7.1\n        titulo: Sintético\n').replace(/\n$/, '\n'));
      const u = readFileSync(join(raiz, 'bcct/taxonomia/TX-06.yaml'), 'utf8');
      escrever(raiz, 'bcct/taxonomia/TX-06.yaml', u);
    });
    expect(r.diagnosticos.filter((d) => d.codigo === 'id-duplicado')).toEqual([]);
    const dup = compilarCopia((raiz) => {
      const t = readFileSync(join(raiz, 'bcct/taxonomia/TX-06.yaml'), 'utf8');
      escrever(raiz, 'bcct/taxonomia/TX-06.yaml', t.replace('nos:\n', 'nos:\n  - id: TX-06.99\n    titulo: Sintético\n    nos:\n      - id: TX-06.99.1\n        titulo: Sintético\n'));
      const u = readFileSync(join(raiz, 'bcct/taxonomia/TX-05.yaml'), 'utf8');
      escrever(raiz, 'bcct/taxonomia/TX-05.yaml', u.replace('nos:\n', 'nos:\n  - id: TX-05.99\n    titulo: Sintético\n  - id: TX-05.99\n    titulo: Repetido\n'));
    });
    expect(com(dup, 'id-duplicado').length).toBeGreaterThan(0);
  });
});

describe('Taxonomia · ligações transversais', () => {
  it('liga_com para nó inexistente é erro pela checagem geral de referências (no documento atual, as 422 ligações existem)', () => {
    const r = compilarCopia((raiz) => {
      const t = readFileSync(join(raiz, 'bcct/taxonomia/TX-58.yaml'), 'utf8');
      escrever(raiz, 'bcct/taxonomia/TX-58.yaml', t.replace('    liga_com:\n      - TX-07\n', '    liga_com:\n      - TX-07.999\n'));
    });
    expect(com(r, 'referencia-inexistente', 'TX-58').map((d) => d.mensagem).join(' ')).toContain('TX-07.999');
  });
});
