/**
 * BCCT · etapa R, Fase 1 · contratos entre as frentes (tools/bcct/bancada/contratos.ts).
 * Os exemplos passam; cada regra recusa a tentativa de burla que justifica a existência dela.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lerYaml } from '../../../tools/bcct/validador';
import { CONTRATOS, PASTA_CONTRATOS, PASTA_EXEMPLOS, PASTA_ORACULOS, incertezaPadrao, semidefinidaPositiva, sha256, validarArquivo, validarContrato, wilson95 } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';

type Doc = any;
const caminho = (nome: string) => `${PASTA_EXEMPLOS}/${nome}.yaml`;
const ler = (nome: string): Doc => lerYaml(readFileSync(join(RAIZ, caminho(nome)), 'utf8'));
/** Regras que o exemplo passa a violar depois da mudança. */
const regras = (nome: string, mudar: (d: Doc) => void): string[] => {
  const d = ler(nome);
  mudar(d);
  return [...new Set(validarContrato(RAIZ, d, caminho(nome)).map((e) => e.regra))];
};

const tmp = mkdtempSync(join(tmpdir(), 'bcct-contratos-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('contratos · exemplos', () => {
  it.each(Object.values(CONTRATOS))('%s: o exemplo fictício passa', (nome) => {
    expect(validarArquivo(RAIZ, caminho(nome))).toEqual([]);
  });

  it('todo contrato tem esquema e exemplo, e nada sobra nas pastas', () => {
    const nomes = Object.values(CONTRATOS).sort();
    expect(readdirSync(join(RAIZ, PASTA_CONTRATOS)).sort()).toEqual(nomes.map((n) => `${n}.schema.json`));
    expect(readdirSync(join(RAIZ, PASTA_EXEMPLOS)).filter((n) => n.endsWith('.yaml')).sort()).toEqual(nomes.map((n) => `${n}.yaml`));
  });

  it('documento fictício fora da pasta de exemplos é recusado, e o contrário também', () => {
    const d = ler('resultado');
    expect(validarContrato(RAIZ, d, 'tools/bcct/bancada/x.yaml').map((e) => e.regra)).toEqual(['ficticio-fora-dos-exemplos']);
    expect(validarContrato(RAIZ, d, `${PASTA_EXEMPLOS}/../x.yaml`).map((e) => e.regra)).toEqual(['ficticio-fora-dos-exemplos']);
    expect(regras('resultado', (x) => { x.ficticio = false; })).toEqual(['ficticio-fora-dos-exemplos']);
  });

  it('contrato desconhecido, campo a mais e versão de contrato diferente são recusados', () => {
    expect(validarContrato(RAIZ, null, 'x')[0].regra).toBe('contrato-desconhecido');
    expect(regras('resultado', (d) => { d.contrato = 'toString'; })).toEqual(['contrato-desconhecido']);
    expect(regras('resultado', (d) => { d.porcentagem = 80; })).toEqual(['esquema']);
    expect(regras('resultado', (d) => { d.versao_do_contrato = '9'; })).toEqual(['esquema']);
  });
});

describe('C2 · oráculo', () => {
  const o = (f: (d: Doc) => void) => regras('oraculo', f);

  it('hash diferente, arquivo inexistente e arquivo fora da pasta', () => {
    expect(o((d) => { d.saida.sha256 = '0'.repeat(64); })).toEqual(['hash-diferente']);
    expect(o((d) => { d.saida.arquivo = `${PASTA_EXEMPLOS}/nao-existe.csv`; })).toEqual(['arquivo-inexistente']);
    expect(o((d) => { d.saida.arquivo = `${PASTA_EXEMPLOS}/../../../../package.json`; })).toEqual(['arquivo-fora-da-pasta']);
  });

  it('origem por script exige o script', () => {
    expect(o((d) => { delete d.script; })).toEqual(['esquema']);
  });

  it.each([
    'import { saturacao } from "../referencia/iapws-sr1-86";',
    '"""cabeçalho"""\nfrom tools.bcct.referencia import x',
    'open("src/data/saturacao.json")',
    "from pathlib import Path; Path('src/core')",
  ])('script que usa a implementação avaliada é recusado: %s', (codigo) => {
    for (const p of [PASTA_CONTRATOS, PASTA_ORACULOS]) cpSync(join(RAIZ, p), join(tmp, p), { recursive: true });
    mkdirSync(join(tmp, PASTA_EXEMPLOS), { recursive: true });
    cpSync(join(RAIZ, PASTA_EXEMPLOS), join(tmp, PASTA_EXEMPLOS), { recursive: true });
    const d = ler('oraculo');
    writeFileSync(join(tmp, d.script.arquivo), codigo);
    d.script.sha256 = sha256(codigo);
    expect(validarContrato(tmp, d, caminho('oraculo')).map((e) => e.regra)).toEqual(['oraculo-usa-a-implementacao']);
  });

  it('o oráculo real da etapa K cita o caminho só no texto de abertura e não é acusado', () => {
    const p = `${PASTA_ORACULOS}/clapeyron_iapws.py`;
    expect(readFileSync(join(RAIZ, p), 'utf8')).toContain('tools/bcct/referencia/');
    const d = { ...ler('oraculo'), ficticio: false, fontes: [{ ref: 'IAPWS-SR1-86-1992', local: 'Tabela 1, p. 7' }] };
    d.script = d.saida = { arquivo: p, sha256: sha256(readFileSync(join(RAIZ, p))) };
    expect(validarContrato(RAIZ, d, `${PASTA_ORACULOS}/x.yaml`)).toEqual([]);
  });

  it('independência exagerada: cálculo como experimento, dado como matemática, CoolProp como dado independente', () => {
    expect(o((d) => { d.independencia = 'experimento'; })).toEqual(['independencia-incoerente']);
    expect(o((d) => { d.origem = 'dado-publicado'; d.independencia = 'matematica'; })).toEqual(['independencia-incoerente']);
    expect(o((d) => { d.dependencias.push({ nome: 'CoolProp', versao: '8.1.0' }); d.independencia = 'dados'; })).toEqual(['coolprop-nao-e-independente']);
    expect(o((d) => { d.independencia = 'revisor'; })).toEqual(['esquema']);
  });

  it('versão nova sem apontar a anterior, e congelado com fonte a confirmar', () => {
    expect(o((d) => { d.versao = 2; })).toEqual(['versao-sem-historico']);
    expect(o((d) => { d.versao = 3; d.substitui = { versao: 1, motivo: 'pulou uma' }; })).toEqual(['versao-sem-historico']);
    expect(o((d) => { d.versao = 2; d.substitui = { versao: 1, motivo: 'erro de transcrição' }; })).toEqual([]);
    expect(o((d) => { d.situacao = 'congelado'; })).toEqual(['fonte-a-confirmar']);
  });
});

describe('C3 · tabela de sentidos', () => {
  const t = (f: (d: Doc) => void) => regras('tabela-de-sentidos', f);

  it('sentido sem fonte, e fonte onde se diz que não há evidência', () => {
    expect(t((d) => { d.linhas[0].fontes = []; })).toEqual(['sentido-sem-fonte']);
    expect(t((d) => { d.linhas[1].fontes = d.linhas[0].fontes; })).toEqual(['sentido-sem-fonte']);
    expect(t((d) => { d.linhas[1].sentido = 'sem-mudanca'; })).toEqual(['sentido-sem-fonte']);
  });

  it('linha repetida, falha não declarada e sinal contrário ao sentido', () => {
    expect(t((d) => { const x = structuredClone(d.linhas[0]); x.sentido = 'depende'; x.condicoes.fluido = ' FLUIDO FICTÍCIO '; d.linhas.push(x); })).toEqual(['linha-repetida']);
    expect(t((d) => { d.linhas[0].falha = 'outra'; })).toEqual(['falha-inexistente']);
    expect(t((d) => { d.falhas.push(d.falhas[0]); })).toEqual(['falha-repetida']);
    expect(t((d) => { d.linhas[0].magnitude.valor = '-1.0'; })).toEqual(['sinal-incoerente']);
  });

  it('evidência contrária: “encontrada” sem fonte, e tabela congelada sem a busca', () => {
    expect(t((d) => { d.linhas[0].evidencia_contraria.busca = 'encontrada'; })).toEqual(['evidencia-contraria-incoerente']);
    expect(t((d) => { d.situacao = 'congelado'; })).toEqual(['evidencia-contraria-nao-procurada']);
  });

  it('documento real só cita fonte registrada em bcct/fontes/: o motor do app não serve de fonte', () => {
    const d = { ...ler('tabela-de-sentidos'), ficticio: false };
    expect(validarContrato(RAIZ, d, 'tools/bcct/bancada/x.yaml').map((e) => e.regra)).toEqual(['fonte-inexistente']);
    d.linhas[0].fontes = [{ ref: 'NIST-IR-7350-2006', local: 'p. 44' }];
    expect(validarContrato(RAIZ, d, 'tools/bcct/bancada/x.yaml')).toEqual([]);
  });
});

describe('C4 · incerteza de entrada', () => {
  const u = (f: (d: Doc) => void) => regras('incerteza-de-entrada', f);

  it('conversão refeita: U tratada como u, retangular sem dividir por √3, k ausente', () => {
    expect(u((d) => { d.entradas[2].incerteza_padrao = '10'; })).toEqual(['conversao-errada']);
    expect(u((d) => { d.entradas[0].incerteza_padrao = '0.5'; })).toEqual(['conversao-errada']);
    expect(u((d) => { d.entradas[2].declarado.k = null; })).toEqual(['conversao-impossivel']);
    expect(u((d) => { d.entradas[0].distribuicao = 'normal'; })).toEqual(['conversao-impossivel']);
    expect(u((d) => { d.entradas[2].declarado.valor = '0'; })).toEqual(['incerteza-nao-positiva']);
    expect(u((d) => { d.entradas.push(d.entradas[2]); })).toEqual(['entrada-repetida']);
  });

  it('fatores de conversão pela variância das distribuições, integrada numericamente', () => {
    // var = ∫ x² f(x) dx, com meia-largura 1: independe da fórmula do código.
    const variancia = (f: (x: number) => number) => { const n = 20000; let s = 0; for (let i = 0; i < n; i++) { const x = -1 + (2 * i + 1) / n; s += x * x * f(x) * (2 / n); } return s; };
    expect(incertezaPadrao('limite', 1, null, 'retangular')!).toBeCloseTo(Math.sqrt(variancia(() => 0.5)), 6);
    expect(incertezaPadrao('limite', 1, null, 'triangular')!).toBeCloseTo(Math.sqrt(variancia((x) => 1 - Math.abs(x))), 6);
  });

  it('unidade em °C ou porcentagem', () => {
    for (const x of ['°C', '% da leitura', 'C']) expect(u((d) => { d.entradas[2].unidade = x; }), x).toEqual(['unidade-da-incerteza']);
  });

  it('correlação esquecida no mesmo instrumento, impossível, repetida ou com entrada inexistente', () => {
    expect(u((d) => { d.correlacoes = []; })).toEqual(['correlacao-nao-declarada']);
    expect(u((d) => { d.correlacoes[0].r = '1.2'; })).toContain('correlacao-invalida');
    expect(u((d) => { d.correlacoes[0].b = 'nao-existe'; })).toContain('correlacao-invalida');
    expect(u((d) => { d.correlacoes.push({ ...d.correlacoes[0], a: 'temperatura-b', b: 'temperatura-a' }); })).toEqual(['correlacao-repetida']);
    expect(u((d) => {
      d.correlacoes[0].r = '0.9';
      d.correlacoes.push({ a: 'temperatura-a', b: 'pressao', r: '0.9', justificativa: 'teste' }, { a: 'temperatura-b', b: 'pressao', r: '-0.9', justificativa: 'teste' });
    })).toEqual(['correlacoes-impossiveis']);
  });

  it('semidefinida positiva nos casos-limite', () => {
    expect(semidefinidaPositiva([[1, 1], [1, 1]])).toBe(true);
    expect(semidefinidaPositiva([[1, -1], [-1, 1]])).toBe(true);
    expect(semidefinidaPositiva([[1, 1, 0], [1, 1, 0.5], [0, 0.5, 1]])).toBe(false);
    // Três correlações iguais r: possível só com r ≥ −1/2.
    const igual = (r: number) => [[1, r, r], [r, 1, r], [r, r, 1]];
    expect(semidefinidaPositiva(igual(-0.5))).toBe(true);
    expect(semidefinidaPositiva(igual(-0.51))).toBe(false);
  });
});

describe('C6 · resultado', () => {
  const r = (f: (d: Doc) => void) => regras('resultado', f);

  it('Wilson: os limites resolvem a equação que define o intervalo, (p̂ − p)² = z²·p(1 − p)/n', () => {
    for (const [x, n] of [[1, 10], [8, 10], [57, 80], [599, 600]]) {
      const w = wilson95(x, n);
      for (const p of [w.inferior, w.superior]) expect((x / n - p) ** 2).toBeCloseTo((1.959963984540054 ** 2 * p * (1 - p)) / n, 12);
      expect(w.inferior).toBeLessThan(x / n);
      expect(w.superior).toBeGreaterThan(x / n);
    }
    expect(wilson95(0, 10).inferior).toBe(0);
    expect(wilson95(10, 10).superior).toBe(1);
    for (const [x, n] of [[1, 0], [-1, 5], [6, 5], [1.5, 5]]) expect(() => wilson95(x, n)).toThrow(RangeError);
  });

  it('verificação não vira validação', () => {
    expect(r((d) => { d.classe = 'validacao'; })).toEqual(['verificacao-nao-e-validacao']);
    expect(r((d) => { d.classe = 'validacao'; d.independencia = 'experimento'; })).toEqual(['verificacao-nao-e-validacao']);
    expect(r((d) => { d.classe = 'validacao'; d.independencia = 'experimento'; d.amostragem = 'casos-observados'; d.semente = null; })).toEqual([]);
  });

  it('casos sumidos, numerador maior, valor e intervalo que não saem da contagem', () => {
    expect(r((d) => { d.excluidos = []; })).toEqual(['contagem']);
    expect(r((d) => { d.numerador = 11; })).toEqual(['contagem']);
    expect(r((d) => { d.valor = 0.85; })).toEqual(['valor']);
    expect(r((d) => { d.intervalo.inferior = 0.7; })).toEqual(['intervalo']);
    expect(r((d) => { d.intervalo = null; })).toEqual(['intervalo']);
    expect(r((d) => { d.semente = null; })).toEqual(['semente']);
  });

  it('sem caso avaliado não há valor: nem 0, nem 1', () => {
    const vazio = (d: Doc) => { d.numerador = 0; d.denominador = 0; d.excluidos[0].quantidade = 12; };
    expect(r((d) => { vazio(d); d.valor = 0; d.intervalo = null; })).toEqual(['sem-casos']);
    expect(r((d) => { vazio(d); d.valor = null; d.intervalo = null; })).toEqual([]);
  });
});
