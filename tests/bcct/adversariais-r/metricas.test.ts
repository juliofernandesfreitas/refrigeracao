/**
 * BCCT · etapa R, Fase 2 · conferência manual e testes adversariais da frente R-B
 * sobre as métricas da bancada (`metricas.ts`).
 *
 * Referência: docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md (item 9)
 * Commit conferido da R-A: 087fbfd (PR #164).
 */
import { describe, expect, it } from 'vitest';
import { acertoEntreOsPrimeiros, alarmeFalso, type CasoMedido, type Resposta } from '../../../tools/bcct/bancada/metricas';

/** Conta à mão independente da função wilson95 do repositório (WILSON-1927, p. 209, z = 1,959963984540054). */
function wilsonManual95(x: number, n: number): [number, number] {
  const z = 1.959963984540054;
  const t = (z * z) / n;
  const p0 = x / n;
  const centro = (p0 + t / 2) / (1 + t);
  const raio = Math.sqrt(p0 * (1 - p0) * t + (t * t) / 4) / (1 + t);
  return [x === 0 ? 0 : centro - raio, x === n ? 1 : centro + raio];
}

describe('R-B · item 9 · conferência manual de acertoEntreOsPrimeiros e alarmeFalso', () => {
  it('reproduz conta feita à mão: empates contra, caso sem resposta, falha desconhecida fora com contagem à vista e Wilson 95 %', () => {
    const casos: CasoMedido[] = [
      // 1: acerto claro em 1º (F1 = 0.8, F2 = 0.2)
      { id: 'c1', falha: 'F1', severidade: '20%', referencia: 'm1' },
      // 2: empate em 2º/3º para k=2 (F2 = 0.5, F3 = 0.5, F1 = 0.9) -> melhor=2, pior=3 -> ERRO decidido por empate
      { id: 'c2', falha: 'F2', severidade: '20%', referencia: 'm1' },
      // 3: empate em 1º/2º para k=2 (F3 = 0.7, F1 = 0.7, F2 = 0.1) -> melhor=1, pior=2 <= 2 -> ACERTO
      { id: 'c3', falha: 'F3', severidade: '20%', referencia: 'm1' },
      // 4: resposta nula (sem resposta) -> ERRO, não exclusão
      { id: 'c4', falha: 'F1', severidade: '30%', referencia: 'm1' },
      // 5: falha desconhecida (F_DESCONHECIDA) -> excluída com quantidade à vista
      { id: 'c5', falha: 'F_DESCONHECIDA', severidade: '10%', referencia: 'm1' },
      // 6: caso sem falha -> excluído de acerto e medido em alarme-falso
      { id: 'c6', falha: null, severidade: null, referencia: 'm1' },
      // 7: segundo caso sem falha em outra máquina -> independente de c6
      { id: 'c7', falha: null, severidade: null, referencia: 'm2' },
    ];
    const respostas: Record<string, Resposta> = {
      c1: [{ falha: 'F1', indice: 0.8 }, { falha: 'F2', indice: 0.2 }],
      c2: [{ falha: 'F1', indice: 0.9 }, { falha: 'F2', indice: 0.5 }, { falha: 'F3', indice: 0.5 }],
      c3: [{ falha: 'F3', indice: 0.7 }, { falha: 'F1', indice: 0.7 }, { falha: 'F2', indice: 0.1 }],
      c4: null,
    };

    const res = acertoEntreOsPrimeiros(casos, (c) => respostas[c.id] ?? null, { k: 2, conhecidas: ['F1', 'F2', 'F3'] });
    // Avaliados: c1 (acerto), c2 (erro por empate), c3 (acerto), c4 (erro sem resposta) => 2 / 4 = 0,5
    expect(res.campos.total_de_casos).toBe(7);
    expect(res.campos.denominador).toBe(4);
    expect(res.campos.numerador).toBe(2);
    expect(res.campos.valor).toBe(0.5);
    expect(res.campos.excluidos).toEqual([
      { motivo: 'O avaliado não conhece a falha F_DESCONHECIDA.', quantidade: 1 },
      { motivo: 'Caso sem falha: medido em alarme-falso.', quantidade: 2 },
    ]);
    expect(res.decididos_por_empate).toEqual(['c2']);
    expect(res.erros).toEqual([
      { caso: 'c2', falha: 'F2', posicao: 3 },
      { caso: 'c4', falha: 'F1', posicao: null },
    ]);
    expect(res.por_falha).toEqual([
      { falha: 'F1', acertos: 1, casos: 2 },
      { falha: 'F2', acertos: 0, casos: 1 },
      { falha: 'F3', acertos: 1, casos: 1 },
    ]);
    const [inf, sup] = wilsonManual95(2, 4);
    expect(res.campos.intervalo?.metodo).toBe('wilson');
    expect(res.campos.intervalo?.inferior).toBeCloseTo(inf, 12);
    expect(res.campos.intervalo?.superior).toBeCloseTo(sup, 12);

    // Alarme falso: c6 acusa (true), c7 não acusa (false) => 1 / 2 = 0,5
    const af = alarmeFalso(casos, (c) => c.id === 'c6');
    expect(af.campos.total_de_casos).toBe(7);
    expect(af.campos.denominador).toBe(2);
    expect(af.campos.numerador).toBe(1);
    expect(af.campos.valor).toBe(0.5);
    expect(af.casos).toEqual(['c6']);
    const [infAf, supAf] = wilsonManual95(1, 2);
    expect(af.campos.intervalo?.inferior).toBeCloseTo(infAf, 12);
    expect(af.campos.intervalo?.superior).toBeCloseTo(supAf, 12);
  });

  it('desabilita Wilson quando há repetições da mesma falha, severidade e máquina', () => {
    const casos: CasoMedido[] = [
      { id: 'r1', falha: 'F1', severidade: '20%', referencia: 'm1' },
      { id: 'r2', falha: 'F1', severidade: '20%', referencia: 'm1' },
    ];
    const res = acertoEntreOsPrimeiros(casos, () => [{ falha: 'F1', indice: 0.9 }], { k: 1, conhecidas: ['F1', 'F2'] });
    expect(res.campos.dependencia_entre_casos.independentes).toBe(false);
    expect(res.campos.dependencia_entre_casos.grupos).toBe(1);
    expect(res.campos.intervalo?.metodo).toBe('nao-aplicavel');
  });

  it('limitação documentada: índice negativo (-1,0, evidência contra a falha) ainda conta como acerto top-1 se for a única hipótese devolvida', () => {
    const casos: CasoMedido[] = [{ id: 'n1', falha: 'F1', severidade: '20%', referencia: 'm1' }];
    const res = acertoEntreOsPrimeiros(casos, () => [{ falha: 'F1', indice: -1.0 }], { k: 1, conhecidas: ['F1', 'F2'] });
    expect(res.campos.numerador).toBe(1);
  });
});

describe('R-B · item 9 · ataque adversarial em metricas.ts (I9-1)', () => {
  it.fails('I9-1: lista conhecidas com IDs duplicados (["F1", "F1"]) não deve contornar o limite k < conhecidas.length', () => {
    const casos: CasoMedido[] = [{ id: 'd1', falha: 'F1', severidade: '20%', referencia: 'm1' }];
    expect(() => acertoEntreOsPrimeiros(casos, () => [{ falha: 'F1', indice: 0.5 }], { k: 1, conhecidas: ['F1', 'F1'] })).toThrow();
  });
});
