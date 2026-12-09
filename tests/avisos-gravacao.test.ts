import { describe, expect, it } from 'vitest';
import { problemasDe, verificarGravacao, type ContextoVerificacao } from '../src/core/avisosGravacao';
import type { Gravacao, PontoManifold, PontoVacuometro } from '../src/core/gravacao';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';

const psig = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 6.894757;
const ctx = (perfil = 'ref_media', fluido = 'R404A'): ContextoVerificacao => ({
  fluido, perfil: PERFIS_PADRAO.find((p) => p.id === perfil)!, compressor: 'hermetico_refrig', altitude: 0,
});

/** 5 minutos de manifold, um ponto a cada 5 s. */
function manifold(f: (t: number) => [number | null, number | null, number | null, number | null], fluido: string | null = 'R404A'): Gravacao {
  const pts: PontoManifold[] = [];
  for (let t = 5; t <= 300; t += 5) pts.push([t, ...f(t)]);
  return { id: 'g', inicio: 0, fim: null, passo: 5, fluido, obs: '', manifold: pts, vacuometro: [], avisos: [], camara: [] };
}
function vacuo(f: (t: number) => number | null, agua = -10, ar = 28): Gravacao {
  const pts: PontoVacuometro[] = [];
  for (let t = 5; t <= 300; t += 5) pts.push([t, f(t), agua, ar]);
  return { id: 'g', inicio: 0, fim: null, passo: 5, fluido: null, obs: '', manifold: [], vacuometro: pts, avisos: [], camara: [] };
}
const textos = (g: Gravacao, c = ctx()) => verificarGravacao(g, 300, c).itens;

describe('verificação do manifold a cada 5 minutos', () => {
  const pb = psig('R404A', -10, 'orvalho'), pa = psig('R404A', 40, 'bolha');

  it('sistema dentro das faixas: tudo certo, com SA e SR', () => {
    const itens = textos(manifold(() => [pb, pa, -10 + 12, 40 - 2]));
    expect(itens.every((i) => i.nivel === 'ok')).toBe(true);
    expect(itens[0].texto).toMatch(/^SA 12,0 K, SR 2,0 K/);
  });

  it('SA alto e SR baixo: aponta falta de gás como possível problema', () => {
    const itens = textos(manifold(() => [pb, pa, -10 + 30, 40 - 0.2]));
    const p = itens.find((i) => i.nivel === 'problema')!;
    expect(p.texto).toMatch(/Possível:/);
    expect(problemasDe({ t: 300, itens })).toBeGreaterThan(0);
  });

  it('falha descartada no Diagnóstico não volta como possível', () => {
    const g = manifold(() => [pb, pa, -10 + 30, 40 - 0.2]);
    const antes = textos(g).find((i) => i.nivel === 'problema')!.texto;
    expect(antes).toMatch(/Também pode ser: compressor ineficiente/);
    const depois = textos(g, { ...ctx(), contestacao: { conferencias: ['compressor_ok'], duvidosas: {} } });
    const t = depois.map((i) => i.texto).join(' ');
    expect(t).not.toMatch(/pode ser: compressor ineficiente/);
    expect(t).toMatch(/Descartada por você: compressor ineficiente/);
  });

  it('SA quase zero: avisa risco de golpe de líquido', () => {
    const itens = textos(manifold(() => [pb, pa, -10 + 1, 40 - 2]));
    expect(itens.some((i) => i.nivel === 'problema' && /golpe/.test(i.texto))).toBe(true);
  });

  it('pinça sem sensor e gás diferente do app', () => {
    const itens = textos(manifold(() => [pb, pa, -2, null], 'R22'));
    expect(itens.some((i) => /pinça de alta está sem leitura/i.test(i.texto))).toBe(true);
    expect(itens.some((i) => /manifold está em R-?22/i.test(i.texto))).toBe(true);
  });

  it('baixa oscilando: avisa que não estabilizou', () => {
    const itens = textos(manifold((t) => [pb + (t % 20 === 0 ? 8 : -8), pa, 2, 38]));
    expect(itens.some((i) => /não estabilizou/.test(i.texto))).toBe(true);
  });

  it('sistema parado com a pressão caindo: possível vazamento', () => {
    const itens = textos(manifold((t) => [300 - t / 30, 300 - t / 30, 25, 25]));
    expect(itens.some((i) => i.nivel === 'problema' && /vazamento/.test(i.texto))).toBe(true);
  });

  it('sistema parado e firme: não tenta diagnosticar', () => {
    const itens = textos(manifold(() => [150, 151, 25, 25]));
    expect(itens).toHaveLength(1);
    expect(itens[0].nivel).toBe('ok');
    expect(itens[0].texto).toMatch(/parado/);
  });

  it('manifold em vácuo: manda olhar o vacuômetro', () => {
    const itens = textos(manifold(() => [-14.5, -14.5, 25, 25]));
    expect(itens[0].texto).toMatch(/vácuo/);
  });

  it('conexão que caiu no meio aparece', () => {
    const g = manifold(() => [pb, pa, 2, 38]);
    g.manifold = g.manifold.filter((p) => p[0] < 100 || p[0] > 160);
    expect(textos(g).some((i) => /caiu 1 vez/.test(i.texto))).toBe(true);
  });
});

describe('verificação do vacuômetro a cada 5 minutos', () => {
  it('acima de 20.000 o tempo todo: bomba, registro ou vazamento grande', () => {
    const itens = textos(vacuo(() => null));
    expect(itens[0].nivel).toBe('problema');
    expect(itens[0].texto).toMatch(/20\.000/);
  });

  it('vácuo subindo: umidade ou vazamento', () => {
    const itens = textos(vacuo((t) => 400 + t * 2));
    expect(itens.some((i) => i.nivel === 'problema' && /subiu/.test(i.texto))).toBe(true);
  });

  it('parado acima de 1.000: umidade (água fervendo abaixo do ar) ou vazamento', () => {
    const itens = textos(vacuo(() => 2500, -2, 28));
    expect(itens[0].nivel).toBe('atencao');
    expect(itens[0].texto).toMatch(/parado em torno de 2\.500/);
    expect(itens[0].texto).toMatch(/umidade/);
  });

  it('abaixo de 500: pronto para o decaimento', () => {
    const itens = textos(vacuo((t) => 900 - t * 1.5));
    expect(itens[0].nivel).toBe('ok');
    expect(itens[0].texto).toMatch(/decaimento/);
  });

  it('baixando bem: tudo certo', () => {
    const itens = textos(vacuo((t) => 15000 - t * 40));
    expect(itens[0].nivel).toBe('ok');
  });

  it('bateria fraca', () => {
    const v = verificarGravacao(vacuo((t) => 15000 - t * 40), 300, ctx(), 15);
    expect(v.itens.some((i) => /Bateria/.test(i.texto))).toBe(true);
  });
});
