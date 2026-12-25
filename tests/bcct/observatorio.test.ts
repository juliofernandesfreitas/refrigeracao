/**
 * BCCT · etapa L · Observatório de Conhecimento Científico e Técnico (BCCT-10 §7).
 *
 * Com BCCT_GERAR=1 (npm run bcct:gerar), os relatórios de docs/bcct/observatorio/ são reescritos; sem ele, o teste
 * confere que o que está no repositório é exatamente o que o gerador produz hoje (gerado, nunca editado à mão:
 * BCCT-10 §7.5, regra 4). Os outros testes conferem as regras do plano: 21 indicadores com o universo, nenhum percentual
 * de completude, famílias separadas, alertas do §7.4 com controle positivo, escala C pelas regras do §1.6, fila de
 * pesquisa pelo BCCT-11 §4.1 e o painel autocontido.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  ARQUIVO_HISTORICO,
  ARQUIVO_MEDICAO,
  EXCECOES_PONTUACAO_PERCENTUAL,
  classificarPontuacao,
  ocorrenciasDePontuacao,
  PASTA_OBSERVATORIO,
  celulas,
  idsCitados,
  lerAchados,
  observar,
  pontuacaoComoPercentual,
  relatorios,
  termosProibidos,
  type Historico,
  type MedicaoTestes,
} from '../../tools/bcct/observatorio';
import { painelHTML, tetoRedondo } from '../../tools/bcct/painel';
import { RAIZ } from './amostras';

const historico: Historico = JSON.parse(readFileSync(join(RAIZ, ARQUIVO_HISTORICO), 'utf8'));
const medicao: (MedicaoTestes & { data: string }) | undefined = existsSync(join(RAIZ, ARQUIVO_MEDICAO)) ? JSON.parse(readFileSync(join(RAIZ, ARQUIVO_MEDICAO), 'utf8')) : undefined;
const o = observar({ raizRepositorio: RAIZ, historico, medicao });
const arquivos = relatorios(o);
arquivos.set('painel.html', painelHTML(o));
const PASTA = join(RAIZ, PASTA_OBSERVATORIO);

if (process.env.BCCT_GERAR) {
  rmSync(join(PASTA, 'disciplinas'), { recursive: true, force: true });
  for (const [rel, conteudo] of arquivos) {
    mkdirSync(dirname(join(PASTA, rel)), { recursive: true });
    writeFileSync(join(PASTA, rel), conteudo);
  }
}

const ind = (id: string) => o.indicadores.find((i) => i.id === id)!;

describe('Observatório · gerado, nunca editado à mão', () => {
  it('cada relatório no repositório é igual ao que o gerador produz hoje', () => {
    for (const [rel, conteudo] of arquivos) {
      const p = join(PASTA, rel);
      expect(existsSync(p), `${rel} não foi gerado (npm run bcct:gerar)`).toBe(true);
      expect(readFileSync(p, 'utf8'), `${rel} difere do gerado: regenere com npm run bcct:gerar`).toBe(conteudo);
    }
  });

  it('a pasta não tem arquivo que o gerador não produz (fora o histórico e a medição, que são dados de entrada)', () => {
    const presentes = [...readdirSync(PASTA).filter((n) => n !== 'disciplinas'), ...readdirSync(join(PASTA, 'disciplinas')).map((n) => `disciplinas/${n}`)].sort();
    expect(presentes).toEqual([...arquivos.keys(), 'historico.json', 'medicao-testes.json'].sort());
  });

  it('58 páginas de disciplina, resumo, diferenças, fila, JSON e painel', () => {
    expect([...arquivos.keys()].filter((k) => k.startsWith('disciplinas/'))).toHaveLength(58);
    for (const k of ['resumo.md', 'diferencas.md', 'fila-de-pesquisa.md', 'observatorio.json', 'painel.html']) expect(arquivos.has(k)).toBe(true);
  });
});

describe('Observatório · os 21 indicadores (BCCT-10 §7.7)', () => {
  it('I-01 a I-21, cada um com família, universo, texto e o valor do plano ao lado', () => {
    expect(o.indicadores.map((i) => i.id)).toEqual(Array.from({ length: 21 }, (_, k) => `I-${String(k + 1).padStart(2, '0')}`));
    for (const i of o.indicadores) {
      expect(i.universo.length, i.id).toBeGreaterThan(0);
      expect(i.texto.length, i.id).toBeGreaterThan(0);
      expect(i.noPlano, i.id).not.toBe('não consta do plano');
    }
  });

  it('todos computáveis agora, inclusive os que o plano marcava “não computável” (I-04, I-10, I-20, I-21)', () => {
    expect(o.indicadores.filter((i) => !i.computavel).map((i) => i.id)).toEqual([]);
    for (const id of ['I-04', 'I-10', 'I-20', 'I-21']) expect(ind(id).noPlano).toMatch(/[Nn]ão computável/);
  });

  it('os indicadores do mapa e do app batem com o plano de 2026-12-09 (mesmos documentos, contados por script)', () => {
    expect(ind('I-01').valores).toEqual({ D3: 27, D4: 31 });
    expect(ind('I-02').valores).toEqual({ subdisciplinas: 542 });
    expect(ind('I-03').listas.nos).toEqual(['TX-07.5', 'TX-27.2', 'TX-46.2']);
    expect(ind('I-08').valores).toEqual({ fichas: 3 });
    expect(ind('I-09').valores).toEqual({ F0: 3, F1: 26, F2: 25, F3: 17, F4: 51, F5: 8 });
    expect(ind('I-11').valores).toEqual({ V0: 14, V1: 68, V2: 34, V3: 14, V4: 0, V5: 0 });
    expect(ind('I-12').valores).toEqual({ 'V4 ou V5': 0 });
    expect(ind('I-13').valores).toEqual({ A: 30, B: 40, C: 41, D: 17, E: 2 });
    // I-16: o plano de 2026-12-09 tinha 26 ACH; o ACH-27 entrou em 2026-12-23 (BCCT-01, §4.3), por decisão do Júlio.
    expect(ind('I-16').valores).toMatchObject({ LAC: 34, ACH: 27, PQ: 30 });
    expect(ind('I-17').tamanhoDoUniverso).toBe(104);
    expect(ind('I-18').valores).toMatchObject({ 'BCCT-10 §6.1': 7 });
    expect(ind('I-19').tamanhoDoUniverso).toBe(18);
  });

  it('os indicadores do registro saem do compilador: sem promoção, a VC e a A são as do estado compilado', () => {
    const estados = o.historico.at(-1)!.registro.estados;
    const vc1 = Object.entries(estados).filter(([, s]) => ['VC1', 'VC2', 'VC3'].includes(s.validacao ?? '')).map(([id]) => id).sort();
    expect(ind('I-14').listas['VC1 ou mais']).toEqual(vc1);
    expect(ind('I-15').valores).toMatchObject({ 'entradas A1': Object.values(estados).filter((s) => s.autorizacao === 'A1').length });
    expect(ind('I-06').valores!.aprovadas).toBeLessThanOrEqual(ind('I-06').tamanhoDoUniverso!);
  });

  it('nenhum percentual: os textos gerados pelo Observatório não têm “%” (o que vem citado de documento fica nos títulos)', () => {
    for (const i of o.indicadores) for (const t of [i.titulo, i.universo, i.texto, i.nota ?? '']) expect(t, i.id).not.toContain('%');
    for (const a of o.alertas) expect(a.como, a.id).not.toContain('%');
    for (const r of o.regras) expect(r).not.toContain('%');
  });

  it('as famílias nunca se somam: nenhum índice único, nenhum total entre famílias', () => {
    const json = arquivos.get('observatorio.json')!;
    expect(json).not.toMatch(/"(indice|indiceGeral|pontuacaoGeral|totalGeral|completude)"/);
    expect(new Set(o.indicadores.map((i) => i.familia))).toEqual(new Set(['mapa', 'documental', 'cientifico', 'governanca', 'pesquisa', 'aplicacao', 'evolucao']));
  });
});

describe('Observatório · texto proibido (BCCT-10 §7.4)', () => {
  it('nenhum relatório gerado tem “% da disciplina”, completude, nem disciplina ou ciência “completa”, “esgotada” ou “concluída”', () => {
    for (const [rel, conteudo] of arquivos) expect(termosProibidos(conteudo), rel).toEqual([]);
  });

  it('controle positivo: o detector acha os termos, e não confunde “dedução completa” com rótulo de disciplina', () => {
    expect(termosProibidos('cobre 80% da disciplina')).toHaveLength(1);
    expect(termosProibidos('a disciplina está completa')).toHaveLength(1);
    expect(termosProibidos('a ciência foi esgotada')).toHaveLength(2);
    expect(termosProibidos('taxonomia concluída')).toHaveLength(1);
    expect(termosProibidos('índice de completude')).toHaveLength(1);
    expect(termosProibidos('Clausius-Clapeyron com dedução completa; limiar de 70% no simulador')).toEqual([]);
  });
});

describe('Observatório · alertas (BCCT-10 §7.4)', () => {
  it('os 12 alertas do plano, cada um com gravidade, situação e como se confere', () => {
    expect(o.alertas).toHaveLength(12);
    for (const a of o.alertas) expect(a.como.length, a.id).toBeGreaterThan(0);
  });

  it('nenhum alerta de gravidade erro com ocorrência nova (o gerador “falha”: este teste falha)', () => {
    expect(o.alertas.filter((a) => a.gravidade === 'erro' && a.situacao === 'com-ocorrencia').map((a) => `${a.id}: ${a.ocorrencias.join('; ')}`)).toEqual([]);
  });

  it('AL-01: os 19 itens D ou E do app ficam como aviso de legado, um por um, sem ser suprimidos', () => {
    const a = o.alertas.find((x) => x.id === 'AL-01')!;
    expect(a.situacao).toBe('legado');
    expect(a.ocorrencias).toHaveLength(19);
  });

  // As três ocorrências que o AL-03 achou na etapa L (commit 64f27f2), corrigidas no ACH-27.
  const CORRIGIDAS_NO_ACH27 = ['src/core/debate.ts', 'src/ui/Contestar.tsx', 'src/ui/ResultadoDiagnostico.tsx'];
  const comArquivos = (arquivos: Record<string, string>, f: (raiz: string) => void) => {
    const tmp = mkdtempSync(join(tmpdir(), 'bcct-obs-'));
    try {
      for (const [rel, t] of Object.entries(arquivos)) {
        mkdirSync(dirname(join(tmp, rel)), { recursive: true });
        writeFileSync(join(tmp, rel), t);
      }
      f(tmp);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  };

  it('AL-03 depois do ACH-27: nenhuma ocorrência em src/ nem netlify/, e nenhuma exceção aprovada', () => {
    const a = o.alertas.find((x) => x.id === 'AL-03')!;
    expect(a.gravidade).toBe('erro');
    expect(a.situacao).toBe('sem-ocorrencia');
    expect(a.ocorrencias).toEqual([]);
    expect(ocorrenciasDePontuacao(RAIZ)).toEqual([]);
    expect(EXCECOES_PONTUACAO_PERCENTUAL).toEqual([]);
    expect(a.como).toContain('ACH-27');
  });

  it('ACH-27 no BCCT-01: S3, com as três linhas que a varredura achou', () => {
    const md = readFileSync(join(RAIZ, 'docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md'), 'utf8');
    const ach = lerAchados(md).find((x) => x.id === 'ACH-27')!;
    expect(ach).toBeDefined();
    expect(ach.classe).toBe('S3');
    const detalhe = md.slice(md.indexOf('#### ACH-27'));
    for (const f of CORRIGIDAS_NO_ACH27) expect(detalhe).toContain(f);
  });

  it('a varredura nova acha o código de antes da correção, inclusive o que a antiga deixava passar (barra e cabeçalho da IA)', () => {
    // Linhas copiadas literalmente do commit 64f27f2.
    comArquivos({
      'src/ui/ResultadoDiagnostico.tsx': [
        '                <span class="hipotese-pontos">{fmt(h.pontuacao * 100, 0)}%</span>',
        '              <span class="hipotese-barra" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, h.pontuacao * 100))}%` }} /></span>',
      ].join('\n'),
      'src/ui/Contestar.tsx': "        return i >= 0 ? `${i + 1}ª da lista, ${fmt(atual.hipoteses[i].pontuacao * 100, 0)}%` : 'Saiu da lista (nota abaixo de 40%)';\n",
      'src/core/debate.ts': [
        "  linhas.push('', 'Hipóteses do app agora (nota de 0 a 100%):');",
        "    const partes = [`${i + 1}. ${h.falha.nome}: ${Math.round(h.pontuacao * 100)}%${h.confirmada ? ' (confirmada em campo)' : ''}`];",
      ].join('\n'),
    }, (raiz) => {
      const oc = ocorrenciasDePontuacao(raiz);
      expect(oc.map((x) => `${x.arquivo}:${x.linha}`)).toEqual([
        'src/core/debate.ts:1', 'src/core/debate.ts:2', 'src/ui/Contestar.tsx:1', 'src/ui/ResultadoDiagnostico.tsx:1', 'src/ui/ResultadoDiagnostico.tsx:2',
      ]);
      expect(oc.find((x) => x.arquivo === 'src/core/debate.ts' && x.linha === 1)!.regra).toBe('texto-com-porcentagem');
      expect(classificarPontuacao(oc).novas).toHaveLength(5);
    });
  });

  it('exceção vale por linha exata, não pelo arquivo: outra ocorrência no mesmo arquivo continua nova', () => {
    const velha = '<span>{fmt(h.pontuacao * 100, 0)}%</span>';
    comArquivos({ 'src/ui/Contestar.tsx': `${velha}\nconst nova = \`\${Math.round(h.pontuacao * 100)}%\`;\n` }, (raiz) => {
      const oc = ocorrenciasDePontuacao(raiz);
      expect(oc).toHaveLength(2);
      const excecao = [{ arquivo: 'src/ui/Contestar.tsx', trecho: velha, motivo: 'teste' }];
      const c = classificarPontuacao(oc, excecao);
      expect(c.excecoes.map((x) => x.linha)).toEqual([1]);
      expect(c.novas.map((x) => x.linha)).toEqual([2]);
      // A mesma linha em outro arquivo não herda a exceção.
      expect(classificarPontuacao([{ ...oc[0], arquivo: 'src/ui/Outro.tsx' }], excecao).novas).toHaveLength(1);
      // A linha mudou: a exceção deixa de valer.
      expect(classificarPontuacao([{ ...oc[0], trecho: `${velha} ` + 'x' }], excecao).novas).toHaveLength(1);
    });
  });

  it('variações de escrita são encontradas; corrente em porcentagem da placa e a barra do índice não são', () => {
    comArquivos({
      'src/ui/Variacoes.tsx': [
        'const a = `${(h.pontuacao * 100).toFixed(0)} %`;',
        'const b = Math.round(x.pontuacaoOriginal * 100);',
        "const c = 'chance: ' + h.pontuacao + '%';",
        "const d = 'índice acima de 70 %';",
        "const e = 'Hipóteses (pontuação até 100%)';",
      ].join('\n'),
      'src/ui/Legitimas.tsx': [
        "case 'corrente': return `${fmt(c.correnteRel * 100, 0)}\\u00a0% da placa`;",
        'const css = (f: number) => `${Number((f * 100).toFixed(2))}%`;',
        "if (c.correnteRel !== null) linhas.push(`Corrente: ${Math.round(c.correnteRel * 100)}% da placa.`);",
      ].join('\n'),
    }, (raiz) => {
      expect(pontuacaoComoPercentual(raiz)).toEqual(['src/ui/Variacoes.tsx:1', 'src/ui/Variacoes.tsx:2', 'src/ui/Variacoes.tsx:3', 'src/ui/Variacoes.tsx:4', 'src/ui/Variacoes.tsx:5']);
    });
  });
});

describe('Observatório · escala C e disciplinas (BCCT-10 §1.5, §1.6, §3 e §4)', () => {
  const d = (id: string) => o.disciplinas.find((x) => x.id === id)!;

  it('os 130 itens caem cada um numa disciplina só, como no §3 (19 disciplinas com item)', () => {
    expect(o.disciplinas.reduce((s, x) => s + x.itens.length, 0)).toBe(130);
    expect(o.disciplinas.filter((x) => x.itens.length).length).toBe(19);
    expect(d('TX-30').itens).toHaveLength(50);
    expect(d('TX-46').itens).toHaveLength(15);
  });

  it('C6 só com item V3 ou mais (verificação, não validação); disciplina sem item nem entrada fica em C2', () => {
    expect(d('TX-11').C.nivel).toBe('C6');
    expect(d('TX-11').C.motivo).toMatch(/TER-001/);
    for (const x of o.disciplinas.filter((y) => !y.itens.length && !y.entradasPrincipais.length)) expect(x.C.nivel, x.id).toBe('C2');
  });

  it('o C calculado só diverge do escrito no BCCT-10 §4 onde o documento conta texto fora do registro (C3)', () => {
    for (const x of o.disciplinas.filter((y) => y.C.nivel !== y.Cdocumentado)) {
      expect(x.Cdocumentado, x.id).toBe('C3');
      expect(x.C.nivel, x.id).toBe('C2');
    }
  });
});

describe('Observatório · fila de pesquisa (BCCT-11 §4.1)', () => {
  it('segurança do Programa A primeiro: PQ-17 entre as perguntas de segurança, antes de qualquer outra', () => {
    const a = o.fila.programaA;
    const ultimaSeg = Math.max(...a.filter((x) => x.criterios.seguranca).map((x) => x.posicao));
    expect(a.find((x) => x.id === 'PQ-17')!.criterios.seguranca).toBe(true);
    expect(a.filter((x) => !x.criterios.seguranca).every((x) => x.posicao > ultimaSeg)).toBe(true);
  });

  it('Programa B: a investigação de segurança (PB-011, PQ-17) fica no primeiro grupo; as 104 aparecem uma vez', () => {
    const b = o.fila.programaB;
    expect(new Set(b.map((x) => x.id)).size).toBe(104);
    const pb011 = b.find((x) => x.id === 'PB-011')!;
    expect(pb011.criterios.seguranca).toBe(true);
    expect(b.filter((x) => !x.criterios.seguranca).every((x) => x.posicao > pb011.posicao)).toBe(true);
  });
});

describe('Observatório · histórico e diferenças (I-21)', () => {
  it('J, K, K+, K+ final, L e o atual (R), em ordem de data; na J o registro não tinha entradas', () => {
    expect(o.historico.map((h) => h.rotulo)).toEqual(['J', 'K', 'K+', 'K+ final', 'L', 'R']);
    expect(o.historico[0].registro.entradas).toBe(0);
    const datas = o.historico.map((h) => h.data.slice(0, 10));
    expect([...datas].sort()).toEqual(datas);
  });

  it('os documentos da J, lidos pelos leitores de hoje, dão os valores do plano de 2026-12-09', () => {
    const j = o.historico[0].documentos;
    expect([j.disciplinas, j.nos, j.itens, j.achados, j.lacunas, j.perguntas, j.investigacoes, j.contradicoes, j.fichas]).toEqual([58, 542, 130, 26, 34, 30, 104, 7, 3]);
    expect(j.porF).toEqual({ F0: 3, F1: 26, F2: 25, F3: 17, F4: 51, F5: 8 });
    expect(j.porConfiabilidade).toEqual({ A: 30, B: 40, C: 41, D: 17, E: 2 });
  });

  it('K+ final → L: a taxonomia entra no registro (58 disciplinas) e os testes crescem', () => {
    const d = o.diferencas.find((x) => x.de === 'K+ final' && x.para === 'L')!;
    expect(d.criadas).toContain('+58 tx');
    expect(d.testes.find((t) => t.campo === 'total')!.depois).toBe(1136);
  });

  it('RSV-0079: a etapa encerrada fica como foi medida; a medição nova só entra no instantâneo atual', () => {
    const nova = { ...medicao!, data: '2099-01-01', total: 9999 };
    const x = observar({ raizRepositorio: RAIZ, historico, medicao: nova });
    expect(x.historico.find((h) => h.rotulo === 'L')).toEqual(historico.instantaneos.find((h) => h.rotulo === 'L'));
    expect(x.historico.at(-1)).toMatchObject({ rotulo: 'R', data: '2099-01-01', testes: { total: 9999 } });
    expect(historico.instantaneos.map((h) => h.rotulo)).not.toContain('R');
  });
});

describe('Observatório · painel HTML', () => {
  const html = arquivos.get('painel.html')!;

  it('autocontido: nenhum recurso externo (script, folha de estilo, fonte, imagem)', () => {
    expect(html).not.toMatch(/<(script|link|img|iframe)[^>]+(src|href)=["']?(https?:)?\/\//i);
    expect(html).not.toMatch(/@import|url\(\s*["']?https?:/i);
    expect(html).not.toMatch(/<link\b/i);
  });

  it('cartões, linha do tempo, indicadores históricos, comparação com o app original, alertas, fila e tabela dos 21', () => {
    for (const s of ['id="resumo"', 'id="tempo"', 'id="historico"', 'id="comparacao"', 'id="mapa"', 'id="alertas"', 'id="fila"', 'id="dados"']) expect(html).toContain(s);
    expect(html.match(/class="cartao"/g)!.length).toBeGreaterThanOrEqual(12);
    expect(html.match(/<tr data-familia=/g)).toHaveLength(21);
    expect(html.match(/class="tile /g)).toHaveLength(58);
    expect(html.match(/<svg /g)!.length).toBeGreaterThanOrEqual(10);
  });

  it('modo claro e escuro: as variáveis de cor existem nos dois, e o botão troca o tema', () => {
    expect(html).toContain('prefers-color-scheme: dark');
    expect(html).toContain(':root[data-theme="dark"]');
    expect(html).toContain('id="tema"');
  });

  it('nada do Observatório entra no app: nenhum arquivo de src/ importa tools/bcct', () => {
    const achados: string[] = [];
    const andar = (p: string) => {
      for (const e of readdirSync(p, { withFileTypes: true })) {
        const c = join(p, e.name);
        if (e.isDirectory()) andar(c);
        else if (/\.(ts|tsx)$/.test(e.name) && /from\s+['"][^'"]*tools\/bcct/.test(readFileSync(c, 'utf8'))) achados.push(c);
      }
    };
    andar(join(RAIZ, 'src'));
    expect(achados).toEqual([]);
  });
});

describe('Observatório · leitores de tabela', () => {
  it('barra escapada e barra dentro de crase não separam célula', () => {
    expect(celulas('| a | `x|y` | \\|P\\| < 15 | b |')).toEqual(['a', '`x|y`', '|P| < 15', 'b']);
  });

  it('faixas por extenso viram a lista; prefixo diferente não forma faixa', () => {
    expect(idsCitados('PSI-001 a PSI-003, ADG-008', ['PSI', 'ADG'])).toEqual(['PSI-001', 'PSI-002', 'PSI-003', 'ADG-008']);
    expect(idsCitados('PSI-001 a ADG-003', ['PSI', 'ADG'])).toEqual(['PSI-001', 'ADG-003']);
  });

  it('teto do eixo redondo', () => {
    expect([tetoRedondo(0), tetoRedondo(7), tetoRedondo(130), tetoRedondo(1063)]).toEqual([1, 10, 200, 2000]);
  });
});
