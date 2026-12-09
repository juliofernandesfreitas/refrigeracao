import { describe, it, expect } from 'vitest';
import type { Leituras } from '../src/core/diagnostico';
import { FALHAS } from '../src/core/diagnostico';
import { comDebate, contestacaoVazia, diagnosticarContestado, lerContestacao, CONTESTACAO_VAZIA } from '../src/core/contestacao';
import { contextoDoDebate, mensagensParaEnviar, sugestoesValidas } from '../src/core/debate';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
const psig = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 6.894757;
const ac = perfil('ac_capilar');
const l: Leituras = {
  fluido: 'R410A', unidade: 'psig', altitude: 0, compressor: 'alternativo_scroll',
  pBaixa: psig('R410A', -2, 'orvalho'), pAlta: psig('R410A', 38, 'bolha'), tSuccao: 22, tLiquido: 37,
  tArRetorno: 25, tArCondensador: 32, tArInsuflamento: 18, corrente: 6, correnteNominal: 10,
};
const falta = FALHAS.find((f) => f.id === 'falta')!;

describe('contexto do debate', () => {
  it('leva sistema, leituras, contas, hipóteses e o que foi conferido', () => {
    const ct = { conferencias: ['carga_balanca'], duvidosas: { sa: 'Pinça sem isolamento' }, outro: 'cliente diz que gelava ontem' };
    const d = diagnosticarContestado(ac, l, ct);
    const t = contextoDoDebate({ perfil: ac, l, d, ct, falha: falta, relato: 'Não gela ou gela pouco', arEstimado: true });
    expect(t).toContain('Fluido: R-410A');
    expect(t).toContain('Altitude: 0 m');
    expect(t).toContain('Relato do cliente: Não gela ou gela pouco');
    expect(t).toMatch(/Pressão de baixa [\d,]+ psig \(evaporação -2,0 °C\)/);
    expect(t).toContain('Ar de entrada do condensador 32,0 °C (estimado pela previsão do tempo)');
    expect(t).toMatch(/SA total 24,0; .*SR 1,0/);
    expect(t).toContain('Descartadas pelo técnico: Falta de fluido');
    expect(t).toContain('O técnico já conferiu: Carga feita agora na balança');
    expect(t).toContain('Superaquecimento (Pinça sem isolamento)');
    expect(t).toContain('Anotação do técnico: cliente diz que gelava ontem');
    expect(t).toContain('Hipótese em debate: Falta de fluido (vazamento).');
    expect(t).toContain('- carga_balanca: Carga feita agora na balança');
    // Capilar: o teste do bulbo não entra na lista.
    expect(t).not.toContain('bulbo_calor_sobe');
    expect(t.length).toBeLessThan(12_000);
  });
});

describe('conversa', () => {
  it('manda alternando a partir do técnico e junta falas seguidas dele', () => {
    const m = mensagensParaEnviar([
      { papel: 'tecnico', texto: 'a' }, { papel: 'ia', texto: 'b' }, { papel: 'tecnico', texto: 'c' }, { papel: 'tecnico', texto: 'd' },
    ]);
    expect(m).toEqual([{ papel: 'tecnico', texto: 'a' }, { papel: 'ia', texto: 'b' }, { papel: 'tecnico', texto: 'c\nd' }]);
  });

  it('corta no limite e começa sempre no técnico', () => {
    const longa = Array.from({ length: 25 }, (_, i) => ({ papel: (i % 2 === 0 ? 'tecnico' : 'ia') as 'tecnico' | 'ia', texto: `f${i}` }));
    const m = mensagensParaEnviar(longa);
    expect(m.length).toBeLessThanOrEqual(20);
    expect(m[0].papel).toBe('tecnico');
    expect(m[m.length - 1].texto).toBe('f24');
  });

  it('sugestão só vale para conferência que existe, cabe no sistema e não está marcada', () => {
    expect(sugestoesValidas(['carga_balanca', 'inventada', 'bulbo_calor_sobe', 'vazamento'], { conferencias: ['vazamento'], duvidosas: {} }, ac))
      .toEqual(['carga_balanca']);
  });

  it('guarda a conversa na contestação e lê de volta', () => {
    const ct = comDebate(CONTESTACAO_VAZIA, 'falta', [{ papel: 'tecnico', texto: 'pesei a carga' }, { papel: 'ia', texto: 'ok', conferencias: ['carga_balanca'], medir: 'queda no filtro' }]);
    expect(contestacaoVazia(ct)).toBe(false);
    const lido = lerContestacao(JSON.parse(JSON.stringify(ct)));
    expect(lido?.debates?.falta).toHaveLength(2);
    expect(lido?.debates?.falta[1]).toEqual({ papel: 'ia', texto: 'ok', conferencias: ['carga_balanca'], medir: 'queda no filtro' });
    expect(lerContestacao({ conferencias: [], duvidosas: {}, debates: { nao_existe: [{ papel: 'tecnico', texto: 'x' }] } })).toBeUndefined();
    expect(contestacaoVazia(comDebate(ct, 'falta', []))).toBe(true);
  });
});
