/**
 * BCCT · etapa R, Fase 2 · testes adversariais da frente R-B sobre o gerador do banco sintético (`banco.ts`).
 *
 * Referência: docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md (item 4)
 * Commit conferido da R-A: 4d64fb5 (PR #164) e a7c7701 (PR #171, ligação com C8).
 *
 * Procura casos em que o gerador invente número que a tabela não dá, inverta sinal,
 * ou descarte linha sem registrar adequadamente.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { gerarBanco } from '../../../tools/bcct/bancada/banco';
import { PASTA_EXEMPLOS } from '../../../tools/bcct/bancada/contratos';
import { RAIZ } from '../amostras';
import { ler, limpar } from '../bancada/ajudantes';

afterAll(limpar);

const CAM_C3 = `${PASTA_EXEMPLOS}/tabela-de-sentidos.yaml`;
const CAM_C8 = `${PASTA_EXEMPLOS}/maquina-sem-falha.yaml`;

const ruidoZero = (nomes: string[]) => ({
  entradas: nomes.map((nome) => ({ nome, u: 0, distribuicao: 'normal', graus: Infinity })),
});

describe('R-B · item 4 · conferências positivas do gerador (banco.ts)', () => {
  it('gera casos reproduzíveis com rastreabilidade das linhas e isola falhas simultâneas em fora', () => {
    const c3 = ler('tabela-de-sentidos');
    const c8 = ler('maquina-sem-falha');
    // Acrescenta linha com falha simultânea (precisa existir em /falhas)
    c3.falhas.push({ id: 'falha-auxiliar', definicao: 'Segunda falha fictícia para testar exclusão de falhas simultâneas.' });
    const sim = structuredClone(c3.linhas[0]);
    sim.condicoes.falhas_simultaneas = ['falha-auxiliar'];
    c3.linhas.push(sim);

    const b = gerarBanco(RAIZ, {
      tabela: c3,
      caminho: CAM_C3,
      referencias: [{ doc: c8, caminho: CAM_C8 }],
      ruido: ruidoZero(['subresfriamento', 'corrente-do-compressor']),
      repeticoes: 2,
      semente: 42,
    });

    expect(b.ficticio).toBe(true);
    expect(b.resumo.sem_falha).toBe(2);
    expect(b.resumo.falhas_com_caso).toEqual(['falha-de-exemplo']);
    expect(b.resumo.falhas_sem_caso).toEqual(['falha-auxiliar']);
    expect(b.fora.some((f) => f.motivo.includes('falhas-simultaneas'))).toBe(true);
    // Verifica soma exata: partida (5 K) + magnitude (1 K) = 6 K com ruído 0
    const casoFalha = b.casos.find((c) => c.falha === 'falha-de-exemplo')!;
    expect(casoFalha.sem_ruido.subresfriamento).toBe(6);
    expect(casoFalha.valores.subresfriamento).toBe(6);
    expect(casoFalha.linhas.subresfriamento).toBe(0);
    expect(casoFalha.valores['corrente-do-compressor']).toBeNull();
  });

  it('recusa ruído omisso e divergência de GRZ ou escala entre C3 e C8', () => {
    const c3 = ler('tabela-de-sentidos');
    const c8 = ler('maquina-sem-falha');
    expect(() => gerarBanco(RAIZ, {
      tabela: c3,
      caminho: CAM_C3,
      referencias: [{ doc: c8, caminho: CAM_C8 }],
      ruido: ruidoZero(['subresfriamento']), // falta corrente-do-compressor
      repeticoes: 1,
      semente: 1,
    })).toThrow(/falta declarar o ruído/i);

    c8.indicadores[0].grz = 'GRZ-0013';
    expect(() => gerarBanco(RAIZ, {
      tabela: c3,
      caminho: CAM_C3,
      referencias: [{ doc: c8, caminho: CAM_C8 }],
      ruido: ruidoZero(['subresfriamento', 'corrente-do-compressor']),
      repeticoes: 1,
      semente: 1,
    })).toThrow(/GRZ-0013/);
  });
});

describe('R-B · item 4 · ataques adversariais e brechas em banco.ts (I4-1 a I4-3)', () => {
  it.fails('I4-1: relativa-a-referencia em pressão manométrica negativa (GRZ-0016, zero arbitrário) não deve inverter o sentido "aumenta"', () => {
    const c3 = ler('tabela-de-sentidos');
    const c8 = ler('maquina-sem-falha');
    c3.indicadores[0] = { id: 'p-man', definicao: 'Pressão manométrica em vácuo para teste.', grz: 'GRZ-0016', unidade: 'kPa' };
    c3.linhas = [{
      ...c3.linhas[0],
      indicador: 'p-man',
      sentido: 'aumenta',
      magnitude: { valor: '0.20', unidade: '1', base: 'relativa-a-referencia' },
    }];
    c8.indicadores[0] = {
      ...c8.indicadores[0],
      id: 'p-man',
      grz: 'GRZ-0016',
      valor: '-20',
      unidade: 'kPa',
      na_fonte: { valor: '-20', unidade: 'kPa' },
    };
    delete c8.indicadores[0].grz_justificativa;

    const b = gerarBanco(RAIZ, {
      tabela: c3,
      caminho: CAM_C3,
      referencias: [{ doc: c8, caminho: CAM_C8 }],
      ruido: ruidoZero(['p-man', 'corrente-do-compressor']),
      repeticoes: 1,
      semente: 10,
    });
    // Hoje banco.ts calcula -20 + 0.20 * (-20) = -24 kPa (DIMINUI quando a tabela diz "aumenta"!),
    // em vez de recusar fração relativa em grandeza com zero arbitrário (GRZ-0016).
    const cf = b.casos.find((c) => c.falha === 'falha-de-exemplo');
    expect(cf === undefined || (cf.sem_ruido['p-man'] !== null && cf.sem_ruido['p-man'] > -20)).toBe(true);
  });

  it.fails('I4-2: grupo cuja única linha aproveitada é sem-mudanca (sem magnitude) e cuja linha de efeito foi descartada não deve gerar caso de falha sem aviso em fora', () => {
    const c3 = ler('tabela-de-sentidos');
    const c8 = ler('maquina-sem-falha');
    c3.linhas = [
      {
        ...c3.linhas[0],
        indicador: 'subresfriamento',
        sentido: 'aumenta',
        magnitude: null, // descartada por sem-magnitude
      },
      {
        ...c3.linhas[0],
        indicador: 'corrente-do-compressor',
        sentido: 'sem-mudanca',
        magnitude: null, // banco.ts trata como delta = 0
      },
    ];
    const b = gerarBanco(RAIZ, {
      tabela: c3,
      caminho: CAM_C3,
      referencias: [{ doc: c8, caminho: CAM_C8 }],
      ruido: ruidoZero(['subresfriamento', 'corrente-do-compressor']),
      repeticoes: 1,
      semente: 11,
    });
    // A linha 0 (única com efeito real da falha) foi descartada sem entrar em b.fora,
    // e o caso gerado é indistinguível de sem falha (apenas corrente inalterada = 10 A).
    expect(b.fora.some((f) => f.linhas.includes(0))).toBe(true);
  });

  it.fails('I4-3: extras com mesmo valor e prosa diferente em definicao não deveriam descartar todo o grupo como sem-referencia', () => {
    const c3 = ler('tabela-de-sentidos');
    const c8 = ler('maquina-sem-falha');
    c3.linhas[0].condicoes.extras = { altitude: { valor: '0 m', definicao: 'Altitude do laboratório no ensaio.' } };
    c8.condicoes.extras = { altitude: { valor: '0 m', definicao: 'Altitude local da câmara.' } };
    const b = gerarBanco(RAIZ, {
      tabela: c3,
      caminho: CAM_C3,
      referencias: [{ doc: c8, caminho: CAM_C8 }],
      ruido: ruidoZero(['subresfriamento', 'corrente-do-compressor']),
      repeticoes: 1,
      semente: 12,
    });
    expect(b.resumo.falhas_com_caso).toContain('falha-de-exemplo');
  });
});
