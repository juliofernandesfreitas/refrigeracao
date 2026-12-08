import { describe, it, expect } from 'vitest';
import { diagnosticar, type Leituras } from '../src/core/diagnostico';
import {
  CONFERENCIAS, CONTESTACAO_VAZIA, LEITURAS_DUVIDOSAS, alternarConferencia, conferenciasDaFalha, contestacaoVazia,
  diagnosticarContestado, lerContestacao, marcarDuvidosa, type Contestacao,
} from '../src/core/contestacao';
import { FALHAS } from '../src/core/diagnostico';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
const barg = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 100;
const base = (over: Partial<Leituras>): Leituras => ({
  fluido: 'R410A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll',
  pBaixa: 0, pAlta: 0, tSuccao: 0, tLiquido: 0, ...over,
});
const ct = (conferencias: string[], extra: Partial<Contestacao> = {}): Contestacao => ({ conferencias, duvidosas: {}, ...extra });

const ac = perfil('ac_capilar');
const falta = base({
  pBaixa: barg('R410A', -2, 'orvalho'), pAlta: barg('R410A', 38, 'bolha'), tSuccao: 22, tLiquido: 37,
  tArRetorno: 25, tArCondensador: 32, tArInsuflamento: 18, corrente: 6, correnteNominal: 10,
});
const condSujo = base({
  pBaixa: barg('R410A', 9, 'orvalho'), pAlta: barg('R410A', 56, 'bolha'), tSuccao: 15, tSaidaEvap: 15, tLiquido: 52,
  tArRetorno: 25, tArInsuflamento: 16, tArCondensador: 35, corrente: 12, correnteNominal: 10,
});
const restricao = base({
  pBaixa: barg('R410A', -2, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 20, tSaidaEvap: 18, tLiquido: 33,
  tArRetorno: 25, tArInsuflamento: 19, tArCondensador: 33, tFiltroEntrada: 33, tFiltroSaida: 24,
});

describe('lista de conferências', () => {
  it('tem as 22 conferências aprovadas, cada uma mexendo em falhas que existem', () => {
    expect(CONFERENCIAS).toHaveLength(22);
    const ids = new Set(FALHAS.map((f) => f.id));
    for (const c of CONFERENCIAS) {
      expect(Object.keys(c.efeitos).length).toBeGreaterThan(0);
      for (const f of Object.keys(c.efeitos)) expect(ids.has(f)).toBe(true);
      if (c.oposta) expect(CONFERENCIAS.find((x) => x.id === c.oposta)?.oposta).toBe(c.id);
    }
  });

  it('toda falha tem pelo menos uma conferência', () => {
    for (const f of FALHAS) expect(conferenciasDaFalha(f.id, perfil('ac_vet')).length).toBeGreaterThan(0);
  });

  it('teste do bulbo só aparece com válvula de expansão', () => {
    expect(conferenciasDaFalha('vet_fechada', ac)).toHaveLength(0);
    expect(conferenciasDaFalha('vet_fechada', perfil('ac_vet')).map((c) => c.id)).toEqual(['bulbo_calor_sobe', 'bulbo_calor_nao']);
  });
});

describe('sem contestação', () => {
  it('dá o mesmo resultado do diagnóstico normal', () => {
    for (const [p, l] of [[ac, falta], [perfil('ac_vet'), condSujo], [perfil('ac_vet'), restricao]] as const) {
      const a = diagnosticar(p, l), b = diagnosticarContestado(p, l, CONTESTACAO_VAZIA);
      expect(b.hipoteses.map((h) => [h.falha.id, h.pontuacao])).toEqual(a.hipoteses.map((h) => [h.falha.id, h.pontuacao]));
      expect(b.normal).toBe(a.normal);
      expect(b.descartadas).toHaveLength(0);
      expect(b.rebates).toHaveLength(0);
      expect(b.contestado).toBe(false);
    }
  });
});

describe('conferências', () => {
  it('carga na balança descarta falta e excesso, e o app diz o que sobra', () => {
    const d = diagnosticarContestado(ac, falta, ct(['carga_balanca']));
    expect(d.hipoteses.some((h) => h.falha.id === 'falta')).toBe(false);
    expect(d.descartadas.map((x) => x.falha.id).sort()).toEqual(['excesso', 'falta']);
    expect(d.descartadas[0].motivos[0].texto).toContain('balança');
    expect(d.rebates.some((r) => r.startsWith('Com a carga certa'))).toBe(true);
  });

  it('achou vazamento confirma a falta e põe no topo', () => {
    const d = diagnosticarContestado(perfil('ac_vet'), condSujo, ct(['vazamento']));
    expect(d.hipoteses[0].falha.id).toBe('falta');
    expect(d.hipoteses[0].confirmada).toBe(true);
  });

  it('condensador limpo descarta pouco ar no condensador e reforça excesso e não condensáveis', () => {
    const sem = diagnosticarContestado(perfil('ac_vet'), condSujo, null);
    const com = diagnosticarContestado(perfil('ac_vet'), condSujo, ct(['cond_limpo']));
    expect(sem.hipoteses[0].falha.id).toBe('ar_cond');
    expect(com.hipoteses.some((h) => h.falha.id === 'ar_cond')).toBe(false);
    const gnc = com.hipoteses.find((h) => h.falha.id === 'gnc')!;
    expect(gnc.pontuacao).toBeCloseTo(Math.min(1, gnc.pontuacaoOriginal + 0.3), 5);
    // CTOA acima de 19 K com condensador limpo: o app rebate.
    expect(com.rebates.some((r) => r.includes('CTOA'))).toBe(true);
  });

  it('enfraquece tira 30 pontos de 100', () => {
    const p = perfil('ac_vet');
    const sem = diagnosticarContestado(p, restricao, null);
    const com = diagnosticarContestado(p, restricao, ct(['visor_cheio']));
    const a = sem.hipoteses.find((h) => h.falha.id === 'falta');
    const b = com.hipoteses.find((h) => h.falha.id === 'falta');
    if (a && b) expect(b.pontuacao).toBeCloseTo(a.pontuacao - 0.3, 5);
    else expect(b).toBeUndefined();
  });

  it('sem queda no filtro briga com a queda medida', () => {
    const d = diagnosticarContestado(perfil('ac_vet'), restricao, ct(['filtro_sem_queda']));
    expect(d.descartadas.some((x) => x.falha.id === 'restricao')).toBe(true);
    expect(d.rebates.some((r) => r.includes('queda medida no filtro'))).toBe(true);
  });

  it('visor não mexe em sistema com reservatório', () => {
    const p = { ...perfil('ref_media'), comReservatorio: true };
    const l = base({ fluido: 'R404A', pBaixa: barg('R404A', -25, 'orvalho'), pAlta: barg('R404A', 38, 'bolha'), tSuccao: 0, tSaidaEvap: -5, tLiquido: 36, tArRetorno: -10, tArCondensador: 32 });
    const sem = diagnosticarContestado(p, l, null), com = diagnosticarContestado(p, l, ct(['visor_bolhas']));
    expect(com.hipoteses.map((h) => h.pontuacao)).toEqual(sem.hipoteses.map((h) => h.pontuacao));
    expect(com.rebates.some((r) => r.includes('reservatório'))).toBe(true);
  });

  it('confirma e descarta na mesma falha: avisa e não descarta', () => {
    const d = diagnosticarContestado(ac, falta, ct(['carga_balanca', 'vazamento']));
    expect(d.descartadas.some((x) => x.falha.id === 'falta')).toBe(false);
    expect(d.rebates.some((r) => r.includes('confirma e outra que descarta'))).toBe(true);
  });

  it('confirmada aparece mesmo com as leituras normais', () => {
    const normal = base({
      pBaixa: barg('R410A', 6, 'orvalho'), pAlta: barg('R410A', 45, 'bolha'), tSuccao: 18, tSaidaEvap: 12, tLiquido: 40,
      tArRetorno: 25, tArInsuflamento: 15, tArCondensador: 33, corrente: 9, correnteNominal: 10,
    });
    const d = diagnosticarContestado(perfil('ac_vet'), normal, ct(['evap_ruim']));
    expect(d.normal).toBe(true);
    expect(d.hipoteses.map((h) => h.falha.id)).toEqual(['ar_evap']);
  });
});

describe('leituras duvidosas', () => {
  it('superaquecimento duvidoso sai da conta', () => {
    const d = diagnosticarContestado(ac, falta, ct([], { duvidosas: { sa: 'Pinça sem isolamento' } }));
    expect(d.indicadores.sa).toBeNull();
    expect(d.foraDaConta).toEqual(['sa']);
    expect(d.hipoteses.every((h) => !h.combinam.includes('sa') && !h.contrariam.includes('sa'))).toBe(true);
  });

  it('pressões duvidosas tiram também SA e SR', () => {
    const d = diagnosticarContestado(ac, falta, ct([], { duvidosas: { pressoes: 'Mangueira com vazamento' } }));
    expect([...d.foraDaConta].sort()).toEqual(['pAlta', 'pBaixa', 'sa', 'sr']);
  });

  it('cada leitura tem motivos', () => {
    for (const x of LEITURAS_DUVIDOSAS) expect(x.motivos.length).toBeGreaterThan(0);
  });
});

describe('guardar e marcar', () => {
  it('marcar uma conferência desmarca a oposta', () => {
    let c = alternarConferencia(CONTESTACAO_VAZIA, 'visor_cheio');
    c = alternarConferencia(c, 'visor_bolhas');
    expect(c.conferencias).toEqual(['visor_bolhas']);
    expect(alternarConferencia(c, 'visor_bolhas').conferencias).toEqual([]);
  });

  it('lê o que foi guardado e ignora o resto', () => {
    const c = lerContestacao({ conferencias: ['carga_balanca', 'nao_existe', 3], duvidosas: { sa: 'x', zz: 'y' }, estabilizando: true, outro: 'pai disse' });
    expect(c).toEqual({ conferencias: ['carga_balanca'], duvidosas: { sa: 'x' }, estabilizando: true, outro: 'pai disse' });
    expect(lerContestacao({ conferencias: [] })).toBeUndefined();
    expect(lerContestacao('lixo')).toBeUndefined();
    expect(contestacaoVazia(marcarDuvidosa(marcarDuvidosa(CONTESTACAO_VAZIA, 'sr', 'Pinça no sol'), 'sr', null))).toBe(true);
  });

  it('esperar estabilizar não mexe na lista', () => {
    const sem = diagnosticarContestado(ac, falta, null), com = diagnosticarContestado(ac, falta, ct([], { estabilizando: true }));
    expect(com.estabilizando).toBe(true);
    expect(com.hipoteses.map((h) => h.pontuacao)).toEqual(sem.hipoteses.map((h) => h.pontuacao));
  });
});

describe('o app rebate', () => {
  it('diz o que sobra quando a primeira hipótese é descartada', () => {
    const d = diagnosticarContestado(ac, falta, ct(['compressor_ok', 'evap_ok']));
    expect(d.rebates).toEqual([]);
    const sem = diagnosticarContestado(perfil('ac_vet'), condSujo, ct(['cond_limpo']));
    expect(sem.rebates.some((r) => /^Sem pouco ar no condensador, o que mais explica .*pressão de alta alta/.test(r))).toBe(true);
  });
});

describe('atendimento guardado', () => {
  it('a contestação volta ao abrir o app e entra no texto do atendimento', async () => {
    const { lerAndamento, lerLista, textoDoAtendimento } = await import('../src/ui/atendimentos');
    const contestacao = { conferencias: ['carga_balanca'], duvidosas: { sa: 'Pinça sem isolamento' }, outro: 'cliente diz que gelava bem ontem' };
    expect(lerAndamento(JSON.stringify({ leituras: {}, estatica: {}, atendimentoId: null, contestacao })).contestacao).toEqual(contestacao);
    expect(lerAndamento(JSON.stringify({ leituras: {}, estatica: {}, atendimentoId: null })).contestacao).toBeUndefined();
    const [a] = lerList(lerLista, contestacao);
    expect(a.contestacao).toEqual(contestacao);
    const txt = textoDoAtendimento(a, 'Split');
    expect(txt).toContain('*Conferido em campo*');
    expect(txt).toContain('- Carga feita agora na balança, com a massa da placa');
    expect(txt).toContain('Leituras fora da conta: Superaquecimento (Pinça sem isolamento)');
    expect(txt).toContain('Outro motivo: cliente diz que gelava bem ontem');
  });
});

function lerList(lerLista: (s: string | null) => import('../src/ui/atendimentos').Atendimento[], contestacao: object) {
  return lerLista(JSON.stringify([{
    id: 'a1', criado: '2026-12-08T22:00:00Z', local: 'Loja', obs: '', contexto: { fluido: 'R410A', perfil: 'ac_capilar', compressor: 'alternativo_scroll', unidade: 'psig', altitude: '0' },
    leituras: {}, estatica: {}, resumo: null, resumoEstatica: null, contestacao,
  }]));
}

describe('rebate com leitura duvidosa', () => {
  it('não usa o SA duvidoso para rebater a carga na balança', () => {
    const d = diagnosticarContestado(ac, falta, ct(['carga_balanca'], { duvidosas: { sa: 'Pinça sem isolamento' } }));
    expect(d.rebates.some((r) => r.startsWith('Com a carga certa'))).toBe(false);
  });
});
