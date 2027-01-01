import { beforeEach, describe, expect, it } from 'vitest';
import { lerLista, textoDoAtendimento, type Atendimento } from '../src/ui/atendimentos';
import { gravacoesAoSalvar, gravacoesNaHora, gravacoesSugeridas } from '../src/core/relatorio/vinculo';
import { anotarTemperatura, temperaturasPendentes, usarTemperaturas } from '../src/ui/temperaturas';
import type { Gravacao } from '../src/core/gravacao';

const H = 60 * 60_000;
const grav = (id: string, inicio: number, durS: number, aberta = false): Gravacao => ({
  id, inicio, fim: aberta ? null : inicio + durS * 1000, passo: 1, fluido: null, obs: '',
  manifold: [[0, 1, 2, 3, 4], [durS, 1, 2, 3, 4]], vacuometro: [], avisos: [], camara: [],
});
const at = (id: string, criado: string, extra: Partial<Atendimento> = {}): Atendimento => ({
  id, criado, atualizado: criado, local: '', obs: '', leituras: {}, estatica: { pressao: '', temperatura: '' }, resumo: null, resumoEstatica: null,
  contexto: { fluido: 'R404A', perfil: 'ac_capilar', compressor: 'alternativo_scroll', unidade: 'psig', altitude: '0' }, ...extra,
});

describe('campos novos da visita', () => {
  const a = at('a', '2027-01-01T12:00:00Z', {
    servicos: 'Troca do filtro', pecas: 'Filtro 3/8', recomendacoes: 'Voltar em 30 dias', gravacoes: ['g1'],
    temperaturas: [[1000, 4.5]], relatorio: { marcados: { obs: true } },
  });
  it('ida e volta pelo texto guardado', () => {
    expect(lerLista(JSON.stringify([a]))).toEqual([a]);
  });
  it('o texto do WhatsApp leva serviços, peças e recomendações', () => {
    const t = textoDoAtendimento(a, 'Câmara');
    for (const x of ['*Serviços executados*', 'Troca do filtro', '*Peças trocadas*', 'Filtro 3/8', '*Recomendações*', 'Voltar em 30 dias']) expect(t).toContain(x);
  });
});

describe('gravações da visita', () => {
  const agora = 100 * H;
  const g = [grav('aberta', agora - 10_000, 10, true), grav('recente', agora - H, 600), grav('velha', agora - 3 * H, 600), grav('futura', agora + H, 60)];
  it('pega a que está em andamento e as encerradas há até 1 h, menos as de outra visita', () => {
    expect(gravacoesNaHora(g, agora, new Set())).toEqual(['aberta', 'recente']);
    expect(gravacoesNaHora(g, agora, new Set(['recente']))).toEqual(['aberta']);
  });
  it('visita com lista usa a lista; sem lista usa o horário em que foi criada', () => {
    const com = at('a', new Date(agora).toISOString(), { gravacoes: ['velha'] });
    expect(gravacoesSugeridas(com, [com], g)).toEqual(['velha']);
    const sem = at('b', new Date(agora).toISOString());
    const outra = at('c', new Date(agora).toISOString(), { gravacoes: ['recente'] });
    expect(gravacoesSugeridas(sem, [sem, outra], g)).toEqual(['aberta']);
  });
  it('salvar de novo mantém as da visita e junta as de agora; visita nova não pega as de outra', () => {
    const base = at('a', new Date(agora - 3 * H).toISOString(), { gravacoes: ['velha'] });
    expect(gravacoesAoSalvar(base, [base], g, agora)).toEqual(['velha', 'aberta', 'recente']);
    expect(gravacoesAoSalvar(undefined, [at('b', '', { gravacoes: ['recente'] })], g, agora)).toEqual(['aberta']);
  });
});

describe('temperatura anotada sem gravação', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    globalThis.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as Storage;
  });
  it('fica guardada até entrar numa visita e vence em 12 h', () => {
    anotarTemperatura(12.54, 1000);
    anotarTemperatura(8, 2000);
    expect(temperaturasPendentes(3000)).toEqual([[1000, 12.5], [2000, 8]]);
    expect(temperaturasPendentes(2000 + 12 * H)).toEqual([[2000, 8]]);
    usarTemperaturas();
    expect(temperaturasPendentes(3000)).toEqual([]);
  });
});
