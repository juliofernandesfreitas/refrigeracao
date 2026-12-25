import { describe, expect, it } from 'vitest';
import { ANG_FIM, ANG_INICIO, anguloDe, arco, areaSob, baldes, cronometro, curvas, fracaoEscala, polar, topoEscala, tracos, variacaoMinuto } from '../src/ui/new/geometria';
import { FUNDO_VACUO, csvDoHistorico, serieVacuo, seriesManifold } from '../src/ui/new/series';
import { pressaoSaturacao } from '../src/core/saturacao';
import type { Gravacao } from '../src/core/gravacao';

const gravacao = (manifold: Gravacao['manifold'], vacuometro: Gravacao['vacuometro'] = []): Gravacao => ({
  id: 'g', inicio: 1_700_000_000_000, fim: null, passo: 1, fluido: 'R410A', obs: '', manifold, vacuometro, avisos: [], camara: [],
});

describe('tema New: geometria dos manômetros', () => {
  it('fração presa entre 0 e 1 e sem leitura fica no zero', () => {
    expect(fracaoEscala(125, 250)).toBe(0.5);
    expect(fracaoEscala(-5, 250)).toBe(0);
    expect(fracaoEscala(900, 250)).toBe(1);
    expect(fracaoEscala(null, 250)).toBe(0);
    expect(fracaoEscala(Number.NaN, 250)).toBe(0);
    expect(fracaoEscala(10, 0)).toBe(0);
  });

  it('arco de 266° do desenho: começa em 137° e termina em 403°', () => {
    expect(anguloDe(0)).toBe(ANG_INICIO);
    expect(anguloDe(1)).toBe(ANG_FIM);
    expect(anguloDe(2)).toBe(ANG_FIM);
    const [x, y] = polar(10, 0, 0, 0);
    expect(x).toBeCloseTo(10);
    expect(y).toBeCloseTo(0);
    expect(arco(80, ANG_INICIO, ANG_FIM)).toMatch(/A 80 80 0 1 1/);
    expect(arco(80, ANG_INICIO, ANG_INICIO + 90)).toMatch(/A 80 80 0 0 1/);
  });

  it('marcas: n+1 traços, um grosso a cada 5, acesos até a fração', () => {
    const t = tracos(25, 0.4);
    expect(t).toHaveLength(26);
    expect(t.filter((x) => x.grosso)).toHaveLength(6);
    expect(t.filter((x) => x.aceso)).toHaveLength(11);
  });
});

describe('tema New: curvas dos gráficos', () => {
  const x = (i: number) => i * 10;
  const y = (v: number) => 100 - v;
  it('sem sinal (null) parte a curva em pedaços em vez de inventar o trecho', () => {
    const p = curvas([1, 2, null, 4, 5, 6], x, y);
    expect(p).toHaveLength(2);
    expect(p[0].inicio).toEqual([0, 99]);
    expect(p[1].fim).toEqual([50, 94]);
    expect(curvas([null, null], x, y)).toHaveLength(0);
  });
  it('ponto sozinho ainda desenha e a área fecha na base', () => {
    const [p] = curvas([null, 7, null], x, y);
    expect(p.linha.startsWith('M10.00 93.00 L10.50 93.00')).toBe(true);
    expect(areaSob(p.linha, 10, 10, 120).endsWith('L10.00 120.00L10.00 120.00Z')).toBe(true);
  });
  it('topo da escala redondo e com folga', () => {
    expect(topoEscala(240, 50, 100)).toBe(300);
    expect(topoEscala(0, 50, 100)).toBe(100);
    expect(topoEscala(Number.NaN, 50, 100)).toBe(100);
  });
});

describe('tema New: séries da gravação', () => {
  it('baldes pegam o último ponto de cada janela e deixam buracos sem leitura', () => {
    const pts: [number, number][] = [[0, 1], [1, 2], [5, 3], [9, 4], [30, 5]];
    const b = baldes(pts, 0, 10, 5);
    expect(b.map((p) => p?.[1] ?? null)).toEqual([2, null, 3, null, 4]);
    expect(baldes(pts, 10, 10, 3)).toEqual([null, null, null]);
  });

  it('variação em 1 minuto usa o ponto mais perto de 60 s antes e ignora buracos', () => {
    const pts: [number, number | null][] = [[0, 2000], [40, 1500], [58, 1200], [70, 1100], [118, null], [120, 900]];
    expect(variacaoMinuto(pts)).toBe(900 - 1200);
    expect(variacaoMinuto([[0, 500], [10, 480]])).toBeNull();
    expect(variacaoMinuto([[0, null]])).toBeNull();
  });

  it('cronômetro hh:mm:ss', () => {
    expect(cronometro(0)).toBe('00:00:00');
    expect(cronometro(24 * 60 + 18)).toBe('00:24:18');
    expect(cronometro(3 * 3600 + 5)).toBe('03:00:05');
  });

  it('pressões e SA/SR do histórico vêm da mesma conta do painel (saturação real, não a do protótipo)', () => {
    // R410A: 118 psig na baixa, 340 psig na alta, pinças 10 °C e 35 °C.
    const g = gravacao([[0, 118, 340, 10, 35], [1, 119, 341, 10, 35]]);
    const s = seriesManifold(g, g.inicio + 2000, 3, 3, { fluido: 'R22' }, 'psig', 0);
    expect(s.fluido).toBe('R410A');
    const p = s.pontos[2]!;
    expect(p.baixa).toBeCloseTo(119, 6);
    expect(p.tEvap).not.toBeNull();
    // Temperatura de orvalho a 119 psig: a pressão de saturação nela volta à leitura.
    const abs = pressaoSaturacao('R410A', p.tEvap!, 'orvalho')!;
    expect((abs - 101.325) / 6.894757).toBeCloseTo(119, 0);
    expect(p.sa).toBeCloseTo(10 - p.tEvap!, 6);
    expect(p.sr).toBeCloseTo(p.tCond! - 35, 6);
    expect(s.baixa.slice(0, 2)).toEqual([null, null]);
  });

  it('gravação vazia dá séries só de buracos', () => {
    const s = seriesManifold(null, Date.now(), 15, 4, { fluido: 'R22' }, 'bar', 0);
    expect(s.baixa).toEqual([null, null, null, null]);
    expect(s.fluido).toBe('R22');
  });

  it('vácuo acima do alcance do testo fica no topo da escala; sem ponto fica buraco', () => {
    const g = gravacao([], [[0, null, 20, 25], [59, 900, 20, 25]]);
    expect(serieVacuo(g, g.inicio + 60_000, 1, 2)).toEqual([FUNDO_VACUO, 900]);
    expect(serieVacuo(g, g.inicio + 600_000, 1, 2)).toEqual([null, null]);
  });

  it('CSV com BOM, ponto e vírgula e vírgula decimal', () => {
    const g = gravacao([[0, 118.5, 340, 10, 35]]);
    const s = seriesManifold(g, g.inicio + 500, 1, 1, { fluido: 'R410A' }, 'psig', 0);
    const csv = csvDoHistorico(s.pontos, 'R410A', 'psig');
    const linhas = csv.replace(/^﻿/, '').trim().split(/\r?\n/);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(linhas[0].split(';')[2]).toBe('Baixa (psig)');
    expect(linhas[1].split(';')[2]).toBe('118,50');
    expect(linhas).toHaveLength(2);
  });
});
