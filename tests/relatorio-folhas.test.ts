import { describe, expect, it } from 'vitest';
import { marcado, montarDados } from '../src/ui/relatorio/dados';
import { montarSeries, reduzir, type Ponto } from '../src/ui/relatorio/series';
import { ALTURA, paginasDoRelatorio, type OpcoesRelatorio } from '../src/ui/relatorio/folhas';
import type { Atendimento } from '../src/ui/atendimentos';
import type { Gravacao } from '../src/core/gravacao';

const T0 = new Date(2027, 0, 1, 8, 0).getTime();
const grav = (id: string, inicio: number, extra: Partial<Gravacao> = {}): Gravacao => ({
  id, inicio, fim: inicio + 99_000, passo: 1, fluido: 'R404A', obs: '', vacuometro: [], avisos: [], camara: [],
  manifold: Array.from({ length: 100 }, (_, i) => [i, 60, 250, 8, 40] as [number, number, number, number, number]), ...extra,
});
const visita = (extra: Partial<Atendimento> = {}): Atendimento => ({
  id: 'a', criado: new Date(T0).toISOString(), atualizado: new Date(T0).toISOString(), local: 'Padaria', obs: 'anotação minha',
  contexto: { fluido: 'R404A', perfil: 'ac_capilar', compressor: 'alternativo_scroll', unidade: 'psig', altitude: '0' },
  leituras: { pBaixa: '18', tSuccao: '-14', pAlta: '225', tLiquido: '33' }, estatica: { pressao: '', temperatura: '' },
  resumo: { sa: 9, rotuloSA: 'Superaquecimento', sr: 5, falha: null, normal: true }, resumoEstatica: null,
  servicos: 'Troca do filtro <secador> & vácuo', ...extra,
});
const dados = (a = visita()) => montarDados(a, { nomeSistema: 'Câmara', vacuoFinal: null, horario: '' });
const opcoes = (extra: Partial<OpcoesRelatorio> = {}): OpcoesRelatorio =>
  ({ modelo: 'A', marca: 1, marcados: {}, logos: { completo: 'data:completo', simbolo: 'data:simbolo' }, ...extra });
const junto = (p: string[]) => p.join('\n');

describe('séries', () => {
  it('a redução guarda o pico e os cortes', () => {
    const pts: Ponto[] = Array.from({ length: 5000 }, (_, i) => [i, i === 2500 ? 99 : i === 4000 ? null : 1]);
    const r = reduzir(pts, 100);
    expect(r.length).toBeLessThan(450);
    expect(r.some((p) => p[1] === 99)).toBe(true);
    expect(r.some((p) => p[1] === null)).toBe(true);
  });

  it('um gráfico por grandeza, cortado entre gravações, e um por dia', () => {
    const s = montarSeries([grav('a', T0), grav('b', T0 + 600_000)], [], 'psig');
    expect(s.map((g) => g.id)).toEqual(['g-pressoes', 'g-pincas']);
    expect(s[0].linhas[0].pts.some((p) => p[1] === null)).toBe(true);
    const dias = montarSeries([grav('a', T0), grav('b', T0 + 24 * 3600_000)], [], 'psig');
    expect(dias.filter((g) => g.id === 'g-pressoes')).toHaveLength(2);
  });

  it('corrente e temperatura interna juntam gravação e anotações soltas', () => {
    const s = montarSeries([grav('a', T0, { manifold: [], alicate: [[0, 5], [1, 14.9], [2, 5.4]], camara: [[1, 8]] })], [[T0 + 900_000, -4]], 'psig');
    expect(s.map((g) => g.id)).toEqual(['g-corrente', 'g-interna']);
    expect(s[0].resumo).toBe('mín 5,0 · máx 14,9 · final 5,4');
    expect(s[1].linhas[0].pts.filter((p) => p[1] !== null).map((p) => p[1])).toEqual([8, -4]);
    expect(s[1].pontos).toBe(true);
  });

  it('só anotação solta, sem gravação, já faz o gráfico', () => {
    expect(montarSeries([], [[T0, 5]], 'psig').map((g) => g.id)).toEqual(['g-interna']);
  });
});

describe('folhas', () => {
  it('a observação fica de fora até ser marcada; item desmarcado some', () => {
    expect(marcado('obs', {})).toBe(false);
    expect(marcado('servicos', {})).toBe(true);
    expect(junto(paginasDoRelatorio(dados(), [], opcoes()))).not.toContain('anotação minha');
    expect(junto(paginasDoRelatorio(dados(), [], opcoes({ marcados: { obs: true } })))).toContain('anotação minha');
    expect(junto(paginasDoRelatorio(dados(), [], opcoes({ marcados: { servicos: false } })))).not.toContain('Troca do filtro');
  });

  it('escapa o texto digitado', () => {
    const t = junto(paginasDoRelatorio(dados(), [], opcoes()));
    expect(t).toContain('&lt;secador&gt; &amp;');
    expect(t).not.toContain('<secador>');
  });

  it('os modelos A e C são diferentes', () => {
    expect(paginasDoRelatorio(dados(), [], opcoes({ modelo: 'C' }))[0]).not.toBe(paginasDoRelatorio(dados(), [], opcoes())[0]);
  });

  it('texto longo vira mais folhas, sem passar do fim, e as assinaturas ficam na última folha de texto', () => {
    const servicos = Array.from({ length: 90 }, (_, i) => `Serviço número ${i + 1} feito no aparelho`).join('\n');
    const p = paginasDoRelatorio(dados(visita({ servicos })), montarSeries([grav('a', T0)], [], 'psig'), opcoes());
    expect(p.length).toBeGreaterThanOrEqual(3);
    expect(junto(p)).toContain('Serviço número 90');
    for (const folha of p) for (const m of folha.matchAll(/<text [^>]*\by="([\d.]+)"/g)) expect(Number(m[1])).toBeLessThanOrEqual(ALTURA);
    const assinada = p.findIndex((f) => f.includes('>Técnico<'));
    const grafico = p.findIndex((f) => f.includes('Pressões do manifold'));
    expect(assinada).toBeGreaterThan(0);
    expect(assinada).toBe(grafico - 1);
  });

  it('marca em todas as folhas, nas três opções', () => {
    const series = montarSeries([grav('a', T0)], [], 'psig');
    for (const marca of [1, 2, 3] as const) {
      const p = paginasDoRelatorio(dados(), series, opcoes({ marca }));
      expect(p.length).toBeGreaterThan(1);
      for (const folha of p) expect(folha).toContain('class="marca"');
    }
  });

  it('o eixo não mostra "-0"', () => {
    const p = paginasDoRelatorio(dados(), montarSeries([grav('a', T0, { alicate: [[0, 0], [1, 14.8]] })], [], 'psig'), opcoes());
    expect(junto(p)).not.toContain('>-0<');
  });

  it('visita sem leitura digitada sai sem a seção de medições', () => {
    const d = dados(visita({ leituras: {}, resumo: null }));
    const t = junto(paginasDoRelatorio(d, [], opcoes()));
    expect(t).not.toContain('Medições');
    expect(t).not.toContain('Diagnóstico');
  });
});
