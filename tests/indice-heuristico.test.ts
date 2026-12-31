/**
 * ACH-27 (docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md §4.3): a pontuação das hipóteses é um índice heurístico não
 * calibrado e não pode aparecer como porcentagem, probabilidade, taxa de acerto ou confiança.
 *
 * 1. Domínio efetivo da pontuação, por enumeração exaustiva (conferido antes de escolher a representação).
 * 2. Motor preservado: a impressão digital das saídas do motor é a mesma do commit 64f27f2, antes da correção.
 * 3. Formatação do índice e da barra.
 * 4. Telas de diagnóstico e contestação, e o contexto enviado à IA.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FALHAS, diagnosticar, hipoteses, type Estado, type Indicadores, type Leituras } from '../src/core/diagnostico';
import { CONFERENCIAS, LEITURAS_DUVIDOSAS, PESO_AJUSTE, diagnosticarContestado, type Contestacao } from '../src/core/contestacao';
import { contextoDoDebate } from '../src/core/debate';
import {
  CABECALHO_INDICE_IA, CORTE_DE_EXIBICAO, EXPLICACAO_INDICE, EXPLICACAO_INDICE_CURTA, INDICE_MAXIMO, INDICE_MINIMO,
  barraIndice, estiloBarraIndice, hipoteseParaIa, rotuloIndice, situacaoNaLista, textoIndice,
} from '../src/core/indiceHeuristico';
import { PERFIS_PADRAO, type Perfil } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

const RAIZ = join(__dirname, '..');
const ler = (rel: string) => readFileSync(join(RAIZ, rel), 'utf8');

const CHAVES: (keyof Indicadores)[] = ['pBaixa', 'pAlta', 'sa', 'sr', 'corrente', 'dtAr'];
const ESTADOS: (Estado | null)[] = [null, 'baixo', 'normal', 'alto'];

/** Todas as combinações de indicadores (4^6), nos dois tipos de expansão e com queda no filtro nula, 1 K e 3 K. */
function* combinacoes(): Generator<{ exp: 'capilar' | 'valvula'; ind: Indicadores; queda: number | null }> {
  for (const exp of ['capilar', 'valvula'] as const) {
    for (let m = 0; m < 4 ** CHAVES.length; m++) {
      for (const queda of [null, 1, 3]) {
        const ind = {} as Indicadores;
        let x = m;
        for (const k of CHAVES) { ind[k] = ESTADOS[x % 4]; x = Math.floor(x / 4); }
        yield { exp, ind, queda };
      }
    }
  }
}
// hipoteses() só usa perfil.expansao e calculos.quedaFiltro.
const hipotesesDe = (exp: string, ind: Indicadores, queda: number | null) =>
  hipoteses({ expansao: exp } as unknown as Perfil, ind, { quedaFiltro: queda } as never);

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
const barg = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 100;
const base = (over: Partial<Leituras>): Leituras => ({
  fluido: 'R410A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll', pBaixa: 0, pAlta: 0, tSuccao: 0, tLiquido: 0, ...over,
});
// Os mesmos três casos de tests/contestacao.test.ts.
const CASOS: Record<string, Leituras> = {
  falta: base({
    pBaixa: barg('R410A', -2, 'orvalho'), pAlta: barg('R410A', 38, 'bolha'), tSuccao: 22, tLiquido: 37,
    tArRetorno: 25, tArCondensador: 32, tArInsuflamento: 18, corrente: 6, correnteNominal: 10,
  }),
  condSujo: base({
    pBaixa: barg('R410A', 9, 'orvalho'), pAlta: barg('R410A', 56, 'bolha'), tSuccao: 15, tSaidaEvap: 15, tLiquido: 52,
    tArRetorno: 25, tArInsuflamento: 16, tArCondensador: 35, corrente: 12, correnteNominal: 10,
  }),
  restricao: base({
    pBaixa: barg('R410A', -2, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 20, tSaidaEvap: 18, tLiquido: 33,
    tArRetorno: 25, tArInsuflamento: 19, tArCondensador: 33, tFiltroEntrada: 33, tFiltroSaida: 24,
  }),
};
const PERFIS_DO_TESTE = ['ac_capilar', 'camara_resfriados'].filter((id) => PERFIS_PADRAO.some((p) => p.id === id));

/** Contestações: nenhuma, cada conferência sozinha, cada par de conferências e cada leitura duvidosa sozinha. */
function* contestacoes(): Generator<Contestacao> {
  yield { conferencias: [], duvidosas: {} };
  const ids = CONFERENCIAS.map((c) => c.id);
  for (const a of ids) yield { conferencias: [a], duvidosas: {} };
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) yield { conferencias: [ids[i], ids[j]], duvidosas: {} };
  for (const d of LEITURAS_DUVIDOSAS) yield { conferencias: [], duvidosas: { [d.id]: 'teste' } } as Contestacao;
}

/** Impressão digital do motor: ordem, pontuação exata (texto do número em JS), indicadores, confirmação, descartes e rebates. */
function impressaoDoMotor(): { sha256: string; hipoteses: number; contestados: number } {
  const h = createHash('sha256');
  let nh = 0, nc = 0;
  for (const { exp, ind, queda } of combinacoes()) {
    for (const x of hipotesesDe(exp, ind, queda)) { h.update(`${x.falha.id}|${x.pontuacao}|${x.combinam}|${x.contrariam};`); nh++; }
    h.update('\n');
  }
  for (const pid of PERFIS_DO_TESTE) for (const [nome, l] of Object.entries(CASOS)) {
    const d0 = diagnosticar(perfil(pid), l);
    h.update(`${pid}/${nome}:${d0.normal}:${d0.hipoteses.map((x) => `${x.falha.id}=${x.pontuacao}`).join(',')}\n`);
    for (const ct of contestacoes()) {
      const d = diagnosticarContestado(perfil(pid), l, ct);
      h.update(`${JSON.stringify(ct)}>${d.hipoteses.map((x) => `${x.falha.id}=${x.pontuacao}/${x.pontuacaoOriginal}/${x.confirmada}`).join(',')}|${d.descartadas.map((x) => x.falha.id).join(',')}|${d.rebates.join('§')}|${d.foraDaConta.join(',')}\n`);
      nc++;
    }
  }
  return { sha256: h.digest('hex'), hipoteses: nh, contestados: nc };
}

describe('ACH-27 · domínio efetivo da pontuação (requisito 4)', () => {
  const valores = new Set<number>();
  for (const { exp, ind, queda } of combinacoes()) for (const x of hipotesesDe(exp, ind, queda)) valores.add(x.pontuacao);
  const ordenados = [...valores].sort((a, b) => a - b);

  it('a pontuação do motor fica em [−1, +1], com os dois extremos atingidos: 64 valores distintos', () => {
    expect(ordenados[0]).toBe(INDICE_MINIMO);
    expect(ordenados.at(-1)).toBe(INDICE_MAXIMO);
    expect(ordenados).toHaveLength(64);
    for (const v of ordenados) expect(Number.isFinite(v)).toBe(true);
  });

  it('o corte de 0,40 é atingido exatamente e há valores dos dois lados (0,3846 e 0,4286)', () => {
    expect(valores.has(CORTE_DE_EXIBICAO)).toBe(true);
    expect(ordenados.filter((v) => v >= CORTE_DE_EXIBICAO)).toHaveLength(22);
  });

  it('com a contestação (±0,3 por conferência) o motor continua limitado a [−1, +1], e a falha confirmada aparece com qualquer valor, inclusive negativo', () => {
    expect(PESO_AJUSTE).toBe(0.3);
    let negativaConfirmada = false;
    for (const pid of PERFIS_DO_TESTE) for (const l of Object.values(CASOS)) for (const ct of contestacoes()) {
      const d = diagnosticarContestado(perfil(pid), l, ct);
      for (const x of d.hipoteses) {
        expect(x.pontuacao).toBeGreaterThanOrEqual(INDICE_MINIMO);
        expect(x.pontuacao).toBeLessThanOrEqual(INDICE_MAXIMO);
        if (!x.confirmada) expect(x.pontuacao).toBeGreaterThanOrEqual(CORTE_DE_EXIBICAO);
        if (x.confirmada && x.pontuacao < 0) negativaConfirmada = true;
      }
    }
    expect(negativaConfirmada).toBe(true);
  });

  it('duas casas decimais distinguem todos os 64 valores', () => {
    expect(new Set(ordenados.map(textoIndice)).size).toBe(64);
  });

  it('nenhuma soma de ajustes da contestação cruza o corte de 0,40 por arredondamento de ponto flutuante', () => {
    const originais = new Map<string, Set<number>>();
    for (const { exp, ind, queda } of combinacoes()) for (const x of hipotesesDe(exp, ind, queda)) {
      if (!originais.has(x.falha.id)) originais.set(x.falha.id, new Set([0]));
      originais.get(x.falha.id)!.add(x.pontuacao);
    }
    for (const f of FALHAS) {
      const efeitos = CONFERENCIAS.map((c) => c.efeitos[f.id]).filter(Boolean);
      const sobe = efeitos.filter((e) => e === 'reforca').length, desce = efeitos.filter((e) => e === 'enfraquece').length;
      for (const o of originais.get(f.id) ?? []) for (let a = 0; a <= sobe; a++) for (let b = 0; b <= desce; b++) {
        const ajuste = [...Array(a).fill(PESO_AJUSTE), ...Array(b).fill(-PESO_AJUSTE)].reduce((s, v) => s + v, 0);
        const flutuante = Math.max(-1, Math.min(1, o + ajuste));
        const exato = Math.round((o + (a - b) * 0.3) * 1e9) / 1e9;
        expect(flutuante >= CORTE_DE_EXIBICAO).toBe(exato >= CORTE_DE_EXIBICAO);
      }
    }
  });
});

describe('ACH-27 · motor preservado (requisito 3)', () => {
  it('a impressão digital das saídas do motor é a mesma de antes da correção (commit 64f27f2)', () => {
    expect(impressaoDoMotor()).toEqual({ sha256: '8e3789c4412b18a11a66f3e7a623e8a38194f86ddd87a5450c788ff0f83bf5c1', hipoteses: 221078, contestados: 1566 });
  });
});

describe('ACH-27 · formatação do índice (requisitos 1 e 2)', () => {
  it('duas casas, vírgula decimal, sinal de menos tipográfico, sem sinal de porcentagem', () => {
    expect(textoIndice(1)).toBe('1,00');
    expect(textoIndice(0.4)).toBe('0,40');
    expect(textoIndice(5 / 7)).toBe('0,71');
    expect(textoIndice(-0.2)).toBe('\u22120,20');
    expect(textoIndice(-1)).toBe('\u22121,00');
    expect(textoIndice(-0.001)).toBe('0,00');
    expect(textoIndice(Number.NaN)).toBe('—');
    expect(rotuloIndice(0.75)).toBe('índice 0,75');
    for (const v of [-1, -0.5, 0, 0.4, 0.8333, 1]) expect(rotuloIndice(v)).not.toMatch(/%/);
  });

  it('os textos dizem o que o número não é: probabilidade, taxa de acerto e nível de confiança', () => {
    for (const t of [EXPLICACAO_INDICE, EXPLICACAO_INDICE_CURTA, CABECALHO_INDICE_IA]) {
      expect(t).toMatch(/heurístico/);
      expect(t).toMatch(/não calibrad/);
      expect(t).toMatch(/probabilidade/);
      expect(t).toMatch(/taxa de acerto/);
      expect(t).toMatch(/nível de confiança/);
      expect(t).toMatch(/−1 a \+1/);
      expect(t).not.toMatch(/%/);
    }
  });

  it('barra divergente: zero no meio, +1 enche a metade direita, −1 a esquerda, sempre dentro da barra', () => {
    expect(barraIndice(0)).toEqual({ inicio: 0.5, largura: 0 });
    expect(barraIndice(1)).toEqual({ inicio: 0.5, largura: 0.5 });
    expect(barraIndice(-1)).toEqual({ inicio: 0, largura: 0.5 });
    expect(barraIndice(0.4)).toEqual({ inicio: 0.5, largura: 0.2 });
    expect(barraIndice(3)).toEqual({ inicio: 0.5, largura: 0.5 });
    expect(barraIndice(Number.NaN)).toEqual({ inicio: 0.5, largura: 0 });
    for (let v = -1; v <= 1; v += 0.05) {
      const { inicio, largura } = barraIndice(v);
      expect(inicio).toBeGreaterThanOrEqual(0);
      expect(inicio + largura).toBeLessThanOrEqual(1 + 1e-12);
    }
    expect(estiloBarraIndice(-0.5)).toEqual({ left: '25%', width: '25%' });
  });
});

describe('ACH-27 · telas e contexto enviado à IA (requisitos 1, 2 e 6)', () => {
  const ac = perfil('ac_capilar');

  it('tela do diagnóstico: o número vem de rotuloIndice, a barra de estiloBarraIndice, e a explicação aparece no cartão', () => {
    const t = ler('src/ui/ResultadoDiagnostico.tsx');
    expect(t).toContain('{rotuloIndice(h.pontuacao)}');
    expect(t).toContain('style={estiloBarraIndice(h.pontuacao)}');
    expect(t).toContain('{EXPLICACAO_INDICE}');
    expect(t).not.toMatch(/pontuacao\s*\*\s*100/);
  });

  it('folha Contestar: posição e índice, ou o motivo de ter saído, sem porcentagem; a explicação curta aparece', () => {
    const t = ler('src/ui/Contestar.tsx');
    expect(t).toContain('situacaoNaLista(atual, falha.id)');
    expect(t).toContain('{EXPLICACAO_INDICE_CURTA}');
    expect(t).not.toMatch(/pontuacao\s*\*\s*100/);
    expect(t).not.toMatch(/nota abaixo de 40/);

    const d = diagnosticarContestado(ac, CASOS.falta, { conferencias: [], duvidosas: {} });
    const primeira = d.hipoteses[0];
    expect(situacaoNaLista(d, primeira.falha.id)).toBe(`1ª da lista, índice ${textoIndice(primeira.pontuacao)}`);
    const fora = FALHAS.find((f) => !d.hipoteses.some((h) => h.falha.id === f.id))!;
    expect(situacaoNaLista(d, fora.id)).toBe('Saiu da lista (índice abaixo de 0,40 ou fora das primeiras)');
    for (const ct of contestacoes()) {
      const dc = diagnosticarContestado(ac, CASOS.falta, ct);
      for (const f of FALHAS) expect(situacaoNaLista(dc, f.id)).not.toMatch(/%/);
    }
  });

  it('contexto enviado à IA: cabeçalho explica o índice, cada hipótese vem como índice heurístico, nenhum “%” fora da corrente', () => {
    const falha = FALHAS.find((f) => f.id === 'falta')!;
    for (const ct of contestacoes()) {
      const d = diagnosticarContestado(ac, CASOS.falta, ct);
      const t = contextoDoDebate({ perfil: ac, l: CASOS.falta, d, ct, falha });
      expect(t).toContain(CABECALHO_INDICE_IA);
      const linhas = t.split('\n');
      const ini = linhas.indexOf(CABECALHO_INDICE_IA);
      const bloco = linhas.slice(ini + 1, linhas.indexOf('', ini + 1));
      d.hipoteses.forEach((h, i) => expect(bloco[i]).toContain(hipoteseParaIa(i + 1, h.falha.nome, h.pontuacao, h.confirmada)));
      for (const linha of linhas) if (linha.includes('%')) expect(linha).toMatch(/^Corrente: \d+% da placa\.$/);
    }
  });

  it('contexto enviado à IA: uma falha confirmada com índice negativo aparece com o sinal certo', () => {
    let achou = false;
    for (const ct of contestacoes()) for (const l of Object.values(CASOS)) {
      const d = diagnosticarContestado(ac, l, ct);
      const h = d.hipoteses.find((x) => x.confirmada && x.pontuacao < 0);
      if (!h) continue;
      const t = contextoDoDebate({ perfil: ac, l, d, ct, falha: h.falha });
      expect(t).toContain(`índice heurístico \u2212${textoIndice(-h.pontuacao)} (confirmada em campo)`);
      achou = true;
    }
    expect(achou).toBe(true);
  });

  it('instruções da IA: o índice não pode ser tratado nem apresentado como probabilidade, porcentagem, chance, taxa de acerto ou confiança', () => {
    const t = ler('netlify/ia/debate.ts');
    expect(t).toContain('- O índice das hipóteses é heurístico e não calibrado (de −1 a +1): só ordena a lista. Não o trate nem o apresente como probabilidade, porcentagem, chance, taxa de acerto ou nível de confiança.');
  });
});
