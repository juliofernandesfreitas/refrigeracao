/**
 * BCCT · etapa R, Fase 1 · contratos entre as frentes, versão 0.2 (tools/bcct/bancada/contratos.ts).
 * Os exemplos passam; cada regra recusa a tentativa de burla que justifica a existência dela. Os probes da revisão da
 * R-B estão em probes-r-b.test.ts.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CONTRATOS, PASTA_CONTRATOS, PASTA_EXEMPLOS, PASTA_ORACULOS, PASTA_RESULTADOS, temPendencia, validarArquivo, validarContrato } from '../../../tools/bcct/bancada/contratos';
import { abrangencia, divisor, semidefinidaPositiva, wilson95 } from '../../../tools/bcct/bancada/medidas';
import { RAIZ } from '../amostras';
import { aberto, caminho, cenarioReal, cenarioReservado, copia, experimental, lacrado, ler, limpar, medida, regras, unicas, validacao, type Doc } from './ajudantes';

afterAll(limpar);

describe('contratos · exemplos e cabeçalho', () => {
  it.each(Object.values(CONTRATOS))('%s: o exemplo fictício passa', (nome) => {
    expect(validarArquivo(RAIZ, caminho(nome))).toEqual([]);
  });

  it('todo contrato tem esquema e exemplo, e nada sobra nas pastas', () => {
    const nomes = Object.values(CONTRATOS);
    expect(readdirSync(join(RAIZ, PASTA_CONTRATOS)).sort()).toEqual(['comum', ...nomes].map((n) => `${n}.schema.json`).sort());
    expect(readdirSync(join(RAIZ, PASTA_EXEMPLOS)).filter((n) => n.endsWith('.yaml')).sort()).toEqual(nomes.map((n) => `${n}.yaml`).sort());
  });

  it('documento fictício fora da pasta de exemplos é recusado, e o contrário também', () => {
    const d = ler('tabela-de-sentidos');
    for (const onde of ['tools/bcct/bancada/x.yaml', `${PASTA_EXEMPLOS}/../x.yaml`]) expect(unicas(RAIZ, d, onde)).toEqual(['ficticio-fora-dos-exemplos']);
    expect(regras('tabela-de-sentidos', (x) => { x.ficticio = false; })).toContain('ficticio-fora-dos-exemplos');
  });

  it('contrato desconhecido, campo a mais e versão antiga do contrato são recusados', () => {
    expect(validarContrato(RAIZ, null, 'x')[0].regra).toBe('contrato-desconhecido');
    expect(regras('resultado', (d) => { d.contrato = 'toString'; })).toEqual(['contrato-desconhecido']);
    expect(regras('resultado', (d) => { d.porcentagem = 80; })).toEqual(['esquema']);
    for (const n of Object.values(CONTRATOS)) expect(regras(n, (d) => { d.versao_do_contrato = '0.1'; }), n).toEqual(['esquema']);
  });

  it('autor: IA declara o modelo, nunca o adivinha; pessoa não tem modelo', () => {
    const a = (f: (x: Doc) => void) => regras('tabela-de-sentidos', (d) => f(d.autor));
    expect(a((x) => { x.modelo = null; })).toEqual(['modelo-nao-declarado']);
    expect(a((x) => { x.modelo = 'modelo-declarado-1'; })).toEqual([]);
    expect(a((x) => { x.modelo = 'identificador não exposto pelo ambiente — a confirmar'; })).toEqual([]);
    for (const m of ['provavelmente o modelo 1', 'modelo 1?', 'a confirmar']) expect(a((x) => { x.modelo = m; }), m).toEqual(['modelo-adivinhado']);
    expect(a((x) => { x.tipo = 'humano'; })).toEqual(['modelo-nao-declarado']);
    expect(a((x) => { Object.assign(x, { tipo: 'humano', ferramenta: null, modelo: null }); })).toEqual([]);
  });

  it('autoria por frente vale só para documento real, e a lista de frentes é aberta', () => {
    expect(regras('tabela-de-sentidos', (d) => { d.autor.frente = 'R-C'; })).toEqual([]);
    expect(cenarioReal().validar()).toEqual([]);
    expect(cenarioReal().validar((d) => { d.autor.frente = 'R-B'; })).toEqual(['autoria-fora-da-frente']);
  });

  it('versão nova aponta a anterior, em todos os contratos', () => {
    for (const n of ['oraculo', 'tabela-de-sentidos', 'incerteza-de-entrada', 'resultado']) {
      expect(regras(n, (d) => { d.versao = 2; }), n).toEqual(['versao-sem-historico']);
      expect(regras(n, (d) => { d.versao = 3; d.substitui = { versao: 1, motivo: 'pulou uma' }; }), n).toEqual(['versao-sem-historico']);
      expect(regras(n, (d) => { d.versao = 2; d.substitui = { versao: 1, motivo: 'erro de transcrição' }; }), n).toEqual([]);
    }
  });
});

describe('fontes e domínio', () => {
  const comFonte = (ref: string, situacao: string, nota?: string) => {
    const c = copia();
    const d = { ...ler('tabela-de-sentidos'), ficticio: false, situacao };
    d.linhas[0].evidencia_contraria.busca = 'procurada-e-nao-encontrada';
    d.linhas[0].fontes = [{ ref, local: 'p. 44', ...(nota ? { nota } : {}) }];
    return { d, c, regras: () => unicas(c.raiz, d, 'tools/bcct/bancada/x-v1.yaml') };
  };

  it('documento real só cita fonte registrada em bcct/fontes/: o motor do app não serve de fonte', () => {
    expect(comFonte('FONTE-FICTICIA', 'proposto').regras()).toEqual(['fonte-inexistente']);
    expect(comFonte('NIST-IR-7350-2006', 'congelado').regras()).toEqual([]);
  });

  it.each(['CALLEN-1985', 'GUILDNER-JOHNSON-JONES-1976'])('%s, sem acesso direto: bloqueada em congelado, permitida em proposto', (ref) => {
    expect(comFonte(ref, 'congelado').regras()).toEqual(['fonte-sem-acesso-direto']);
    expect(comFonte(ref, 'proposto').regras()).toEqual([]);
  });

  it('fonte não vigente em congelado exige dizer por que serve', () => {
    for (const nota of [undefined, 'É a edição usada pelo ensaio.']) {
      const x = comFonte('NIST-IR-7350-2006', 'congelado', nota);
      const arquivo = 'bcct/fontes/NIST-IR-7350-2006.yaml';
      x.c.gravar(arquivo, readFileSync(join(RAIZ, arquivo), 'utf8').replace(/^situacao: vigente$/m, 'situacao: cancelada'));
      expect(x.regras()).toEqual(nota ? [] : ['fonte-nao-vigente']);
    }
  });

  it('marcador de pendência: palavras parecidas não contam', () => {
    for (const t of ['valores a confirmarem', 'seção 3, Independentes', 'p. 12, “Por quê?”', 'cap. 2, What is heat? p. 3']) expect(temPendencia(t), t).toBe(false);
  });

  it('domínio: ausente, com GRZ inexistente, unidade errada, vazio, ou pendente em documento congelado', () => {
    const o = (f: (d: Doc) => void) => regras('oraculo', f);
    const pendencia = { nome: 'x', grandeza: 'exemplo', unidade: '1', faixa: '1 a 3', motivo: 'Falta GRZ.' };
    expect(regras('incerteza-de-entrada', (d) => { d.entradas[3].dominio_pendencias = []; })).toEqual(['dominio-ausente']);
    expect(regras('incerteza-de-entrada', (d) => { d.situacao = 'congelado'; })).toEqual(['dominio-pendente']);
    expect(o((d) => { d.dominio = 'x de 1 a 3'; })).toEqual(['esquema']);
    for (const f of [(v: Doc) => { v.grandeza = 'GRZ-9999'; }, (v: Doc) => { v.unidade = 'kPa'; }, (v: Doc) => { v.intervalos[0].max = '0'; }]) expect(o((d) => f(d.dominio.variaveis[0]))).toContain('dominio-invalido');
    expect(o((d) => { d.situacao = 'proposto'; d.dominio = null; d.dominio_pendencias = [pendencia]; d.grandezas[0] = { ...d.grandezas[0], grz: null, grz_justificativa: 'Falta GRZ.', unidade: '1' }; })).toEqual([]);
  });
});

describe('C2 · oráculo', () => {
  const o = (f: (d: Doc) => void) => regras('oraculo', f);

  it('hash diferente, arquivo inexistente, arquivo fora da pasta e script ausente', () => {
    expect(o((d) => { d.saida.sha256 = '0'.repeat(64); })).toEqual(['hash-diferente']);
    expect(o((d) => { d.saida.arquivo = `${PASTA_EXEMPLOS}/nao-existe.csv`; })).toEqual(['arquivo-inexistente']);
    expect(o((d) => { d.saida.arquivo = `${PASTA_EXEMPLOS}/../../../../package.json`; })).toEqual(['arquivo-fora-da-pasta']);
    expect(o((d) => { delete d.script; })).toEqual(['esquema']);
  });

  const comScript = (codigo: string, mudar: (d: Doc) => void = () => {}) => {
    const c = copia();
    const d = ler('oraculo');
    d.script = c.gravar(d.script.arquivo, codigo);
    mudar(d);
    return unicas(c.raiz, d, caminho('oraculo'));
  };

  it.each([
    'import { saturacao } from "../referencia/iapws-sr1-86";',
    '"""cabeçalho"""\nfrom tools.bcct.referencia import x',
    'open("src/data/saturacao.json")',
    "from pathlib import Path; Path('src/core')",
  ])('script que usa a implementação avaliada é recusado: %s', (codigo) => {
    expect(comScript(codigo)).toEqual(['oraculo-usa-a-implementacao']);
  });

  it('CoolProp e REFPROP no código contam mesmo sem estar em dependencias, e limitam o grau', () => {
    const cp = 'from CoolProp.CoolProp import PropsSI';
    const declara = (nome: string, independencia: string) => (d: Doc) => { d.dependencias.push({ nome, versao: '1' }); d.independencia = independencia; };
    expect(comScript(cp)).toEqual(['dependencia-nao-declarada']);
    expect(comScript(cp, (d) => { d.independencia = 'dados'; })).toEqual(['dependencia-nao-declarada', 'biblioteca-limita-a-independencia']);
    expect(comScript(cp, declara('CoolProp', 'implementacao'))).toEqual([]);
    expect(comScript('import ctREFPROP', declara('REFPROP', 'dados'))).toEqual([]);
    expect(comScript('import ctREFPROP', declara('REFPROP', 'modelo'))).toEqual(['biblioteca-limita-a-independencia']);
    expect(comScript('# comparar depois com o CoolProp\nprint(1)')).toEqual([]);
  });

  it('o oráculo real da etapa K cita o caminho só no texto de abertura e não é acusado', () => {
    const texto = readFileSync(join(RAIZ, `${PASTA_ORACULOS}/clapeyron_iapws.py`), 'utf8');
    expect(texto).toContain('tools/bcct/referencia/');
    expect(comScript(texto)).toEqual([]);
  });

  it('independência exagerada', () => {
    const incoerente = ['independencia-incoerente'];
    expect(o((d) => { d.independencia = 'experimento'; })).toEqual(incoerente);
    expect(o((d) => { d.origem = 'solucao-analitica'; d.independencia = 'modelo'; })).toEqual(incoerente);
    expect(o((d) => { d.origem = 'solucao-analitica'; d.independencia = 'matematica'; })).toEqual([]);
    expect(o((d) => { experimental(d); d.independencia = 'matematica'; })).toEqual(incoerente);
    expect(o((d) => { d.independencia = 'revisor'; })).toEqual(['esquema']);
  });

  it('dado transcrito exige a situação dos direitos, resolvida antes de congelar', () => {
    expect(o(experimental)).toEqual([]);
    expect(o((d) => { experimental(d); delete d.direitos; })).toEqual(['direitos-ausentes']);
    expect(o((d) => { experimental(d); d.direitos.situacao = 'a-confirmar'; })).toEqual(['direitos-ausentes']);
  });

  it('colunas, tolerâncias e unidades da saída', () => {
    expect(o((d) => { d.grandezas[1].coluna = 'z'; })).toEqual(['coluna-divergente']);
    expect(o((d) => { delete d.grandezas[1].tolerancia; })).toEqual(['tolerancia-invalida']);
    expect(o((d) => { Object.assign(d.grandezas[1].tolerancia, { forma: 'relativa', valor: '2' }); })).toEqual(['tolerancia-invalida']);
    expect(o((d) => { Object.assign(d.grandezas[1].tolerancia, { forma: 'meio-ultimo-algarismo', valor: null }); })).toEqual([]);
    expect(o((d) => { d.grandezas[1].unidade = '%'; })).toEqual(['unidade-invalida']);
    // Unidade ilegível numa entrada é recusa, não exceção ao converter a célula.
    expect(o((d) => { d.grandezas[0].unidade = 'banana'; })).toEqual(['unidade-invalida']);
    expect(o((d) => { delete d.grandezas[1].grz_justificativa; })).toEqual(['grandeza-sem-identidade']);
  });

  it('entrada fora do domínio, na fronteira aberta, em região excluída ou sem eixo', () => {
    const v = (d: Doc) => d.dominio.variaveis[0].intervalos[0];
    expect(o((d) => { v(d).max = '2'; })).toEqual(['saida-fora-do-dominio']);
    expect(o((d) => { v(d).min_incluso = false; })).toEqual(['saida-fora-do-dominio']);
    const lados = { min_incluso: false, max_incluso: false };
    expect(o((d) => { d.dominio.excluidas = [{ variaveis: { x: [{ min: '1.5', max: '2.5', ...lados }] }, motivo: 'singularidade fictícia' }]; })).toEqual(['saida-fora-do-dominio']);
    expect(o((d) => { d.dominio.excluidas = [{ variaveis: { x: [{ min: '2', max: '3', ...lados }] }, motivo: 'singularidade fictícia' }]; })).toEqual([]);
    expect(o((d) => { d.dominio.variaveis[0].nome = 'T'; })).toEqual(['entrada-sem-eixo']);
    // 1 a 3 K escritos em °C: a conversão é exata nos limites.
    expect(o((d) => { d.dominio.variaveis[0].unidade = '°C'; Object.assign(v(d), { min: '-272.15', max: '-270.15' }); })).toEqual([]);
  });

  it('célula que não é número', () => {
    const c = copia();
    const d = ler('oraculo');
    d.saida = { ...c.gravar(d.saida.arquivo, 'x,y\n1,2\n2,n/d\n'), formato: 'csv' };
    expect(unicas(c.raiz, d, caminho('oraculo'))).toEqual(['saida-invalida']);
  });
});

describe('C3 · tabela de sentidos', () => {
  const t = (f: (d: Doc) => void) => regras('tabela-de-sentidos', f);

  it('sentido sem fonte, e fonte onde se diz que não há evidência', () => {
    expect(t((d) => { d.linhas[0].fontes = []; })).toEqual(['sentido-sem-fonte']);
    expect(t((d) => { d.linhas[1].fontes = d.linhas[0].fontes; })).toEqual(['sentido-sem-fonte']);
    expect(t((d) => { d.linhas[1].sentido = 'sem-mudanca'; })).toEqual(['sentido-sem-fonte']);
  });

  it('linha repetida: maiúsculas e ordem não disfarçam; condição documentada em extras separa', () => {
    const outra = (f: (c: Doc) => void) => t((d) => { const x = structuredClone(d.linhas[0]); x.sentido = 'depende'; f(x.condicoes); d.linhas.push(x); });
    expect(outra((c) => { c.fluido = ' FLUIDO FICTÍCIO '; })).toEqual(['linha-repetida']);
    expect(outra((c) => { c.extras.altitude.valor = 'outra fictícia'; })).toEqual([]);
    expect(outra((c) => { c.modulacao_do_compressor = 'velocidade-variavel'; })).toEqual([]);
  });

  it('falha, indicador e falha simultânea precisam estar declarados', () => {
    expect(t((d) => { d.linhas[0].falha = 'outra'; })).toEqual(['falha-inexistente']);
    expect(t((d) => { d.falhas.push(d.falhas[0]); })).toEqual(['falha-repetida']);
    expect(t((d) => { d.linhas[0].indicador = 'cop'; })).toEqual(['indicador-inexistente']);
    expect(t((d) => { d.indicadores.push(d.indicadores[0]); })).toEqual(['indicador-repetido']);
    expect(t((d) => { d.linhas[0].condicoes.falhas_simultaneas = ['falha-de-exemplo']; })).toEqual(['falha-inexistente']);
    expect(t((d) => { d.falhas.push({ id: 'segunda', definicao: 'Outra falha inventada.' }); d.linhas[0].condicoes.falhas_simultaneas = ['segunda']; })).toEqual([]);
  });

  it('a lista de indicadores é aberta, e “outra” condição exige descrição', () => {
    expect(t((d) => { d.indicadores.push({ id: 'cop', definicao: 'Coeficiente de desempenho.', grz: null, grz_justificativa: 'Falta GRZ.', unidade: '1' }); d.linhas[0].indicador = 'cop'; d.linhas[0].magnitude.unidade = '1'; })).toEqual([]);
    expect(t((d) => { d.linhas[0].condicoes.expansao = 'outra'; })).toEqual(['condicao-sem-descricao']);
    expect(t((d) => { d.linhas[0].condicoes.expansao = 'outra'; d.linhas[0].condicoes.extras.expansao = { valor: 'ejetor', definicao: 'Teste.' }; })).toEqual([]);
  });

  it('magnitude: sinal, faixa e unidade', () => {
    const m = (f: (x: Doc) => void) => t((d) => f(d.linhas[0].magnitude));
    const faixa = (min: string, max: string) => (x: Doc) => { delete x.valor; Object.assign(x, { min, max }); };
    expect(m((x) => { x.valor = '-1.0'; })).toEqual(['sinal-incoerente']);
    expect(m(faixa('1', '3'))).toEqual([]);
    expect(m(faixa('-1', '3'))).toEqual(['sinal-incoerente']);
    expect(m(faixa('3', '1'))).toEqual(['magnitude-invalida']);
    expect(m((x) => { x.max = '3'; })).toEqual(['esquema']);
    expect(m((x) => { x.unidade = '%'; })).toEqual(['unidade-invalida']);
    expect(m((x) => { x.base = 'relativa-a-referencia'; })).toEqual(['unidade-invalida']);
    expect(m((x) => { Object.assign(x, { base: 'relativa-a-referencia', unidade: '1', valor: '0.08' }); })).toEqual([]);
    expect(m((x) => { x.tolerancia = { valor: '2', fontes: [{ ref: 'FONTE-FICTICIA', local: 'p. 2' }] }; })).toEqual(['sem-mudanca-incoerente']);
  });

  it('evidência contrária: “encontrada” sem fonte, e tabela congelada sem a busca', () => {
    expect(t((d) => { d.linhas[0].evidencia_contraria.busca = 'encontrada'; })).toEqual(['evidencia-contraria-incoerente']);
    expect(t((d) => { d.situacao = 'congelado'; })).toEqual(['evidencia-contraria-nao-procurada']);
  });
});

describe('C4 · incerteza de entrada', () => {
  const u = (f: (d: Doc) => void) => regras('incerteza-de-entrada', f);
  const e = (i: number, f: (x: Doc) => void) => u((d) => f(d.entradas[i]));

  it('conversão refeita: U tratada como u, retangular sem dividir por √3, k ausente', () => {
    expect(e(2, (x) => { x.incerteza_padrao.absoluta = '10'; })).toEqual(['conversao-errada']);
    expect(e(0, (x) => { x.incerteza_padrao.absoluta = '0.5'; })).toEqual(['conversao-errada']);
    expect(e(2, (x) => { x.declarado.k = null; })).toEqual(['conversao-impossivel']);
    expect(e(0, (x) => { x.distribuicao = 'normal'; })).toEqual(['conversao-impossivel']);
    expect(e(2, (x) => { x.declarado.absoluto = '0'; })).toEqual(['incerteza-nao-positiva']);
    expect(u((d) => { d.entradas.push(d.entradas[2]); })).toEqual(['entrada-repetida']);
  });

  it('modelo em função da leitura: as partes declaradas, o fundo de escala e a unidade da leitura', () => {
    expect(e(3, (x) => { x.declarado.modelo = 'constante'; })).toEqual(['modelo-incoerente']);
    expect(e(3, (x) => { delete x.declarado.fundo_de_escala; })).toEqual(['modelo-incoerente']);
    expect(e(3, (x) => { delete x.unidade_da_leitura; })).toEqual(['modelo-incoerente']);
    expect(e(3, (x) => { x.declarado.relativo_a_leitura = '2'; })).toEqual(['modelo-incoerente']);
    expect(e(3, (x) => { delete x.incerteza_padrao.relativa; })).toEqual(['conversao-errada']);
    expect(e(3, (x) => { x.declarado.modelo = 'relativa'; delete x.declarado.relativo_ao_fundo_de_escala; delete x.declarado.fundo_de_escala; delete x.incerteza_padrao.absoluta; })).toEqual([]);
  });

  it('exemplo 2 de 4.3.7 do JCGM 100 (p. 13): 14 × 10⁻⁶ da leitura mais 2 × 10⁻⁶ da faixa de 1 V', () => {
    const x = ler('incerteza-de-entrada');
    Object.assign(x.entradas[3], { grandeza: 'tensão elétrica', unidade: 'V', unidade_da_leitura: 'V' });
    Object.assign(x.entradas[3].declarado, { relativo_a_leitura: '14e-6', relativo_ao_fundo_de_escala: '2e-6', fundo_de_escala: '1' });
    x.entradas[3].incerteza_padrao = { absoluta: '1.1547e-6', relativa: '8.0829e-6' };
    expect(unicas(RAIZ, x, caminho('incerteza-de-entrada'))).toEqual([]);
    expect(1.1547e-6 + 8.0829e-6 * 0.928571).toBeCloseTo(8.7e-6, 7); // u(ΔV) = 8,7 µV na norma
  });

  it('meias-larguras pela variância das distribuições, integrada numericamente', () => {
    // var = ∫ x² f(x) dx com meia-largura 1 e x = sen θ, que tira a singularidade do arco-seno: independe do código.
    const variancia = (f: (x: number) => number) => { const n = 20000; let s = 0; for (let i = 0; i < n; i++) { const t = -Math.PI / 2 + ((i + 0.5) * Math.PI) / n; const x = Math.sin(t); s += x * x * f(x) * Math.cos(t) * (Math.PI / n); } return s; };
    const f: Record<string, (x: number) => number> = { retangular: () => 0.5, triangular: (x) => 1 - Math.abs(x), 'em-u': (x) => 1 / (Math.PI * Math.sqrt(1 - x * x)) };
    for (const [n, g] of Object.entries(f)) expect(1 / divisor('limite', null, n)!, n).toBeCloseTo(Math.sqrt(variancia(g)), 5);
  });

  it('abrangência contra os valores publicados no JCGM 100', () => {
    const inf = Infinity;
    // Tabela G.1 (normal) e a nota de G.1.3 (retangular), p. 70.
    for (const [p, k] of [[0.6827, 1], [0.9, 1.645], [0.95, 1.96], [0.9545, 2], [0.99, 2.576], [0.9973, 3]]) expect(abrangencia('normal', k, inf), `normal ${k}`).toBeCloseTo(p, 3);
    for (const [p, k] of [[0.5774, 1], [0.95, 1.65], [0.99, 1.71], [1, 1.7321]]) expect(Math.abs(abrangencia('retangular', k, inf) - p), `retangular ${k}`).toBeLessThan(0.005);
    // 7.2.4 (ν = 9, k = 2,26, p. 26) e G.4.1 (ν = 19, t95 = 2,09, p. 74).
    expect(abrangencia('t-student', 2.26, 9)).toBeCloseTo(0.95, 3);
    expect(abrangencia('t-student', 2.09, 19)).toBeCloseTo(0.95, 3);
    // ν = 1 é a Cauchy, com solução fechada; triangular e arco-seno, por integração direta.
    expect(abrangencia('t-student', 1, 1)).toBeCloseTo(0.5, 9);
    expect(abrangencia('triangular', Math.sqrt(6) / 2, inf)).toBeCloseTo(0.75, 12);
    expect(abrangencia('em-u', Math.SQRT1_2, inf)).toBeCloseTo(1 / 3, 12);
  });

  it('abrangência declarada precisa combinar com k, distribuição e graus de liberdade', () => {
    expect(e(2, (x) => { x.declarado.abrangencia = '0.99'; })).toEqual(['abrangencia-incoerente']);
    expect(e(2, (x) => { x.declarado.abrangencia = '95'; })).toEqual(['abrangencia-incoerente']);
    expect(e(0, (x) => { x.declarado.abrangencia = '0.95'; })).toEqual(['abrangencia-incoerente']);
    const t = (k: string, u95: string) => e(2, (x) => { x.distribuicao = 't-student'; x.graus_de_liberdade = 9; x.declarado.k = k; x.incerteza_padrao.absoluta = u95; });
    expect(t('2.26', '4.425')).toEqual([]);
    expect(t('2', '5')).toEqual(['abrangencia-incoerente']);
    expect(e(2, (x) => { x.distribuicao = 't-student'; })).toEqual(['graus-de-liberdade']);
  });

  it('correlação esquecida no mesmo instrumento ou na mesma referência, impossível, repetida ou inexistente', () => {
    expect(u((d) => { d.correlacoes = []; })).toEqual(['correlacao-nao-declarada']);
    expect(u((d) => { d.entradas[0].referencia_de_calibracao = ' PADRÃO fictício 1'; })).toEqual(['correlacao-nao-declarada']);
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
  const semIntervalo = { metodo: 'nao-aplicavel', nivel: null, inferior: null, superior: null, semente: null, justificativa: 'teste' };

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

  it('a classe e o grau andam juntos, e o grau é o do oráculo', () => {
    expect(r((d) => { d.classe = 'validacao-experimental'; })).toEqual(['classe-incoerente']);
    expect(r((d) => { d.classe = 'validacao'; })).toEqual(['esquema']);
    expect(r((d) => { d.classe = 'comparacao-entre-modelos'; d.independencia = 'modelo'; })).toEqual(['independencia-do-oraculo']);
  });

  it('regressão compara com uma versão, sem oráculo; as outras classes exigem oráculo', () => {
    const regressao = (d: Doc) => { d.classe = 'regressao'; d.independencia = null; d.versoes.referencia = 'motor fictício anterior'; d.versoes.oraculos = []; };
    expect(r(regressao)).toEqual([]);
    expect(r((d) => { const { oraculos } = d.versoes; regressao(d); d.versoes.oraculos = oraculos; })).toContain('regressao-nao-e-oraculo');
    expect(r((d) => { regressao(d); d.versoes.referencia = null; })).toEqual(['regressao-nao-e-oraculo']);
    expect(r((d) => { d.versoes.oraculos = []; })).toEqual(['sem-oraculo']);
  });

  it('vínculo com o oráculo: hashes separados, identidade, congelamento e tipo do arquivo', () => {
    const o = (f: (x: Doc) => void) => r((d) => f(d.versoes.oraculos[0]));
    expect(o((x) => { x.sha256_manifesto = '0'.repeat(64); })).toEqual(['hash-diferente']);
    expect(o((x) => { x.sha256_saida = '0'.repeat(64); })).toEqual(['oraculo-sem-vinculo']);
    expect(o((x) => { x.versao = 2; })).toEqual(['oraculo-sem-vinculo']);
    expect(o((x) => { x.manifesto = null; })).toEqual(['oraculo-sem-vinculo']);
    expect(o((x) => { x.manifesto = caminho('lacre'); })).toContain('oraculo-sem-vinculo');
    expect(cenarioReal((d) => { d.situacao = 'proposto'; }).validar()).toEqual(['oraculo-nao-congelado']);
    expect(cenarioReal((d) => { d.versao = 2; }).validar()).toEqual(['oraculo-sem-vinculo']);
  });

  it('domínio avaliado que passa do domínio do oráculo, e abrangência sem base', () => {
    const cobertura = { espacamento_maximo: { x: { valor: '0.5', unidade: 'K', justificativa: 'Teste.' } } };
    expect(r((d) => { d.dominio_avaliado.variaveis[0].intervalos[0].max = '4'; })).toEqual(['dominio-fora-do-oraculo']);
    // Trocar o nome do eixo não escapa da comparação.
    expect(r((d) => { d.dominio_avaliado.variaveis[0].nome = 'z'; })).toEqual(['dominio-fora-do-oraculo']);
    expect(r((d) => { d.abrangencia = 'regional'; })).toEqual(['abrangencia-sem-base']);
    expect(r((d) => { d.cobertura = cobertura; })).toEqual(['abrangencia-sem-base']);
    expect(r((d) => { d.abrangencia = 'regional'; d.cobertura = cobertura; })).toEqual([]);
    expect(r((d) => { d.abrangencia = 'abrangente'; })).toEqual(['esquema']);
  });

  it('casos sumidos, numerador maior, valor e intervalo que não saem da contagem', () => {
    expect(r((d) => { d.excluidos = []; })).toEqual(['contagem']);
    expect(r((d) => { d.numerador = 11; })).toEqual(['contagem']);
    expect(r((d) => { d.numerador = null; })).toEqual(['contagem']);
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

  it('grade e casos agrupados não usam Wilson', () => {
    const grade = (d: Doc) => { d.amostragem = 'grade-deterministica'; d.semente = null; d.dependencia_entre_casos.independentes = false; d.dependencia_entre_casos.grupos = 5; };
    expect(r((d) => { d.amostragem = 'grade-deterministica'; d.semente = null; })).toEqual(['dependencia-entre-casos']);
    expect(r(grade)).toEqual(['intervalo-supoe-independencia']);
    expect(r((d) => { grade(d); d.intervalo = semIntervalo; })).toEqual([]);
    const conglomerado = { metodo: 'bootstrap-conglomerado', nivel: 0.9, inferior: 0.5, superior: 0.95, semente: 7, justificativa: 'teste' };
    expect(r((d) => { grade(d); d.intervalo = conglomerado; })).toEqual([]);
    expect(r((d) => { grade(d); d.intervalo = { ...conglomerado, semente: null }; })).toEqual(['intervalo']);
    expect(r((d) => { grade(d); d.dependencia_entre_casos.grupos = 1; d.intervalo = conglomerado; })).toEqual(['intervalo']);
  });

  it('métrica contínua: valor com unidade, sem numerador e sem Wilson', () => {
    const rmse = (d: Doc) => { Object.assign(d, { ...medida('rmse', 'rmse'), tipo_de_metrica: 'continua', numerador: null, valor: 1.7, grz: 'GRZ-0001', unidade: 'kPa', intervalo: { ...semIntervalo } }); };
    expect(r(rmse)).toEqual([]);
    expect(r((d) => { rmse(d); d.unidade = '%'; })).toEqual(['unidade-invalida']);
    expect(r((d) => { rmse(d); d.valor = null; })).toEqual(['valor']);
    expect(r((d) => { rmse(d); d.intervalo = { metodo: 'wilson', nivel: 0.95, inferior: 1, superior: 2, semente: null, justificativa: 'teste' }; })).toEqual(['intervalo']);
    expect(r((d) => { rmse(d); Object.assign(d, medida('brier', 'brier')); d.valor = 0.2; })).toEqual(['metrica-de-calibracao']);
  });

  it('índice heurístico não vira probabilidade; “calibrada” exige a medição com casos observados', () => {
    const brier = (d: Doc) => { Object.assign(d, { ...medida('brier', 'brier'), tipo_de_metrica: 'calibracao', natureza_do_escore: 'probabilidade-em-avaliacao', numerador: null, valor: 0.2, intervalo: { ...semIntervalo } }); };
    expect(r(brier)).toEqual([]);
    expect(r((d) => { brier(d); d.natureza_do_escore = 'heuristica-nao-calibrada'; })).toEqual(['heuristica-nao-e-probabilidade']);
    expect(r((d) => { d.natureza_do_escore = 'probabilidade-calibrada'; })).toEqual(['calibracao-sem-evidencia']);
    const c = cenarioReal(experimental);
    const evidencia = (mudar: (d: Doc) => void) => { const d = structuredClone(c.resultado); brier(d); validacao(d); d.situacao = 'congelado'; mudar(d); return c.gravar(`${PASTA_RESULTADOS}/calibracao-v1.yaml`, d); };
    const usar = (e: Doc) => c.validar((d) => { validacao(d); d.natureza_do_escore = 'probabilidade-calibrada'; d.evidencia_de_calibracao = e; });
    expect(usar(evidencia(() => {}))).toEqual([]);
    expect(usar(evidencia((d) => { d.situacao = 'proposto'; }))).toEqual(['calibracao-sem-evidencia']);
  });
});

describe('C7 · lacre', () => {
  const l = (f: (d: Doc) => void) => regras('lacre', f);

  it('vazio, lacrado e aberto: só nessa ordem, cada um com o que lhe cabe', () => {
    expect(l(lacrado)).toEqual([]);
    expect(l(aberto)).toEqual([]);
    expect(l((d) => { d.estado = 'lacrado'; })).toEqual(['transicao-do-lacre', 'lacre-incoerente', 'acesso-nao-declarado']);
    expect(l((d) => { d.quantidade = 3; })).toEqual(['lacre-incoerente']);
    expect(l((d) => { d.sha256 = 'a'.repeat(64); })).toEqual(['lacre-incoerente']);
    expect(l((d) => { aberto(d); d.estado = 'lacrado'; d.autorizacao_abertura = null; })).toEqual(['transicao-do-lacre']);
    expect(l((d) => { aberto(d); d.autorizacao_abertura = null; })).toEqual(['lacre-incoerente']);
    expect(l((d) => { aberto(d); d.autorizacao_abertura.data = '2026-12-01'; })).toEqual(['lacre-incoerente']);
  });

  it('IA nunca preenche a autorização, e só o Júlio autoriza', () => {
    const { autor } = ler('lacre');
    expect(l((d) => { aberto(d); d.autor = autor; })).toEqual(['ia-nao-autoriza-abertura']);
    expect(l((d) => { aberto(d); d.autorizacao_abertura.por = 'R-A'; })).toEqual(['esquema']);
  });

  it('casos e sal não cabem no documento', () => {
    for (const campo of ['sal', 'casos', 'arquivo']) expect(l((d) => { d[campo] = 'x'; }), campo).toEqual(['esquema']);
  });

  it('resultado reservado: quem viu os casos não escreve as regras, e hash sem sal não é publicado', () => {
    const c = cenarioReservado(aberto);
    expect(c.validar((d) => { d.versoes.autores_do_avaliado = ['R-A', 'R-B']; })).toEqual(['autor-viu-o-reservado']);
    expect(c.validar((d) => { d.versoes.oraculos[0].sha256_saida = 'b'.repeat(64); })).toEqual(['hash-reservado-exposto']);
    expect(c.validar((d) => { d.data = '2026-12-24'; })).toEqual(['lacre-nao-aberto']);
    expect(c.validar((d) => { d.excluidos[0].quantidade = 30; d.total_de_casos = 40; })).toEqual(['contagem']);
    expect(c.validar((d) => { d.conjunto = 'aberto'; })).toEqual(['oraculo-sem-vinculo', 'lacre-indevido']);
  });
});
