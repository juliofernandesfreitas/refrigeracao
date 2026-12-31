import { describe, expect, it } from 'vitest';
import type { Gravacao } from '../src/core/gravacao';
import { PERFIS_PADRAO } from '../src/core/perfis';
import type { Atendimento } from '../src/ui/atendimentos';
import { comCaminho } from '../src/ui/caminhos';
import { DUVIDAS } from '../src/ui/faq';
import { calcularResultado } from '../src/ui/leituras';
import type { Config } from '../src/ui/config';
import { SUBTELAS } from '../src/ui/mais/Ajustes';
import { ladosDaMedicao } from '../src/ui/manifold/contas';
import { diaCurto, juntarHistorico } from '../src/ui/manifold/historico';
import { DICAS_POR_ABA_MANIFOLD, FERRAMENTAS, LUGAR_INICIAL, buscarFerramentas, dicaDoLugar, lerUsadas, registrarUso, tituloDaAba, tituloDaTela, type Tela } from '../src/ui/manifold/telas';
import { ABAS_DICAS } from '../src/ui/dicas';

describe('Manifold: telas', () => {
  it('toda ferramenta e toda subtela de Ajustes tem título', () => {
    for (const f of FERRAMENTAS) expect(tituloDaTela(f.id)).toBe(f.nome);
    for (const s of Object.keys(SUBTELAS) as Tela[]) expect(tituloDaTela(s)).toBeTruthy();
  });

  it('nenhuma dica dos outros temas some da Central de ajuda', () => {
    const aqui = new Set(DICAS_POR_ABA_MANIFOLD.flatMap((a) => a.telas.map((t) => t.tela)));
    for (const { tela } of ABAS_DICAS.flatMap((a) => a.telas)) expect(aqui.has(tela), tela).toBe(true);
  });

  it('a busca acha pelo nome, pelo apelido e sem acento', () => {
    expect(buscarFerramentas('pxt')[0].id).toBe('pt');
    expect(buscarFerramentas('valvula')[0].id).toBe('vet');
    expect(buscarFerramentas('full gauge').map((f) => f.id)).toEqual(['controladores']);
    expect(buscarFerramentas('  ')).toEqual([]);
    expect(buscarFerramentas('zzz')).toEqual([]);
  });

  it('usadas por último: começa com três e a mais nova vai para a frente', () => {
    expect(lerUsadas(null)).toHaveLength(3);
    expect(lerUsadas('quebrado{')).toHaveLength(3);
    expect(lerUsadas('["linha","nada"]')[0]).toBe('linha');
    expect(registrarUso(['pt', 'vet', 'linha'], 'vet')).toEqual(['vet', 'pt', 'linha']);
    expect(registrarUso(['pt', 'vet', 'linha'], 'carga')).toEqual(['carga', 'pt', 'vet']);
  });

  it('o Início mostra a data e a ajuda segue a ficha aberta', () => {
    expect(tituloDaAba('inicio', new Date(2026, 11, 25))).toBe('Sexta, 25 de dezembro');
    expect(tituloDaAba('medir', new Date())).toBe('Medir');
    expect(dicaDoLugar({ ...LUGAR_INICIAL, aba: 'medir', medir: 'vacuo' }, null)).toBe('aparelhos.vacuometro');
    expect(dicaDoLugar({ ...LUGAR_INICIAL, aba: 'medir' }, 'resultado')).toBe('diag.resultado');
    expect(dicaDoLugar(LUGAR_INICIAL, null)).toBeNull();
  });
});

describe('Manifold: SA e SR da tela Medir', () => {
  const perfil = PERFIS_PADRAO[0];
  const cfg = { fluido: 'R410A', unidade: 'psig', altitude: '0' } as Config;

  it('com um lado só, já mostra a conta daquele lado', () => {
    const l = ladosDaMedicao(cfg, perfil, { pBaixa: '118', tSuccao: '12' }, null);
    expect(l.baixa.delta).toBeCloseTo(7.6, 1);
    expect(l.alta.delta).toBeNull();
    expect(l.alta.sat.t).toBeUndefined();
  });

  it('com as quatro leituras, é a mesma conta do Resultado', () => {
    const c = { pBaixa: '118', tSuccao: '12', pAlta: '340', tLiquido: '32' };
    const r = calcularResultado(cfg, perfil, c, {}, undefined, true)!;
    const l = ladosDaMedicao(cfg, perfil, c, r);
    expect(l.alta.delta).toBe(r.d.calculos.sr);
    expect(l.alta.estado).toBe(r.d.indicadores.sr);
    expect(l.baixa.estado).toBe(r.d.indicadores.sa);
  });
});

describe('Manifold: histórico único', () => {
  const t0 = Date.parse('2026-12-25T10:00:00Z');
  const at = (id: string, min: number) => ({ id, atualizado: new Date(t0 + min * 60000).toISOString() }) as Atendimento;
  const gr = (id: string, de: number, ate: number) => ({ id, inicio: t0 + de * 60000, fim: t0 + ate * 60000 }) as Gravacao;

  it('a gravação entra no atendimento da mesma visita; as outras ficam sozinhas', () => {
    const l = juntarHistorico([at('a', 40), at('b', 600)], [gr('g1', 0, 35), gr('g2', 200, 210)]);
    expect(l.map((i) => i.id)).toEqual(['b', 'g2', 'a']);
    expect(l[2].gravacoes.map((g) => g.id)).toEqual(['g1']);
    expect(l[1].atendimento).toBeNull();
  });

  it('nada se perde nem se repete', () => {
    const l = juntarHistorico([at('a', 10), at('b', 20)], [gr('g1', 0, 9), gr('g2', 11, 19), gr('g3', -500, -400)]);
    expect(l.flatMap((i) => i.gravacoes.map((g) => g.id)).sort()).toEqual(['g1', 'g2', 'g3']);
    expect(l.filter((i) => i.atendimento)).toHaveLength(2);
  });

  it('data curta', () => {
    const agora = new Date(2026, 11, 25, 12);
    expect(diaCurto(new Date(2026, 11, 25, 8).getTime(), agora)).toBe('Hoje');
    expect(diaCurto(new Date(2026, 11, 3).getTime(), agora)).toBe('3 dez');
    expect(diaCurto(new Date(2025, 11, 3).getTime(), agora)).toBe('3 dez 2025');
  });
});

describe('Manifold: caminhos nos textos', () => {
  it('troca os caminhos só neste tema', () => {
    expect(comCaminho('Veja em Aparelhos › Gravações.', true)).toBe('Veja em Serviços › Histórico.');
    expect(comCaminho('Veja em Aparelhos › Gravações.', false)).toBe('Veja em Aparelhos › Gravações.');
  });

  it('nenhuma dúvida da ajuda manda para uma aba que não existe aqui', () => {
    const antigos = /(Aparelhos|Consulta|Serviço|Mais|Diagnóstico) ›/;
    for (const d of DUVIDAS) expect(comCaminho(JSON.stringify(d), true)).not.toMatch(antigos);
  });
});
