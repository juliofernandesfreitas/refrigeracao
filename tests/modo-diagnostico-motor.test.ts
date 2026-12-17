/**
 * Prova que, fora do modo automático, o motor de hipóteses de falha nem é chamado (não é só esconder a tela).
 * `hipoteses()` é a função que pontua as falhas; aqui ela é espiada.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const chamadas = vi.hoisted(() => ({ n: 0 }));
vi.mock('../src/core/diagnostico', async (original) => {
  const m = await original<typeof import('../src/core/diagnostico')>();
  return { ...m, hipoteses: (...a: Parameters<typeof m.hipoteses>) => { chamadas.n++; return m.hipoteses(...a); } };
});

import { verificarGravacao, type ContextoVerificacao } from '../src/core/avisosGravacao';
import { diagnosticarContestado, medirSemDiagnostico } from '../src/core/contestacao';
import type { Gravacao, PontoManifold } from '../src/core/gravacao';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';
import { calcularResultado } from '../src/ui/leituras';

const perfil = PERFIS_PADRAO.find((p) => p.id === 'ref_media')!;
const psig = (t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao('R404A', t, lado)! - P_ATM_NIVEL_MAR) / 6.894757;
const grav = (): Gravacao => {
  const pts: PontoManifold[] = [];
  for (let t = 5; t <= 300; t += 5) pts.push([t, psig(-10, 'orvalho'), psig(40, 'bolha'), 20, 39.8]);
  return { id: 'g', inicio: 0, fim: null, passo: 5, fluido: 'R404A', obs: '', manifold: pts, vacuometro: [], avisos: [], camara: [] };
};
const ctx = (diagnostico?: boolean): ContextoVerificacao => ({ fluido: 'R404A', perfil, compressor: 'hermetico_refrig', altitude: 0, diagnostico });
const campos = { pBaixa: '1.0', tSuccao: '20', pAlta: '17', tLiquido: '39' };
const cfg = { fluido: 'R404A', perfil: 'ref_media', compressor: 'hermetico_refrig' as const, unidade: 'bar' as const, altitude: '0' };

describe('o motor de hipóteses só roda quando o modo permite', () => {
  beforeEach(() => { chamadas.n = 0; });

  it('o espião funciona: o motor completo chama hipoteses()', () => {
    calcularResultado(cfg, perfil, campos);
    expect(chamadas.n).toBeGreaterThan(0);
  });

  it('conta de medição (Instrumentação / Manual antes do pedido): hipoteses() não é chamada', () => {
    for (let i = 0; i < 50; i++) calcularResultado(cfg, perfil, campos, {}, null, false);
    medirSemDiagnostico(perfil, calcularResultado(cfg, perfil, campos)!.l);
    expect(chamadas.n).toBe(1); // só a do calcularResultado de verificação do próprio teste
  });

  it('verificação de 5 minutos sem diagnóstico não chama o motor; com diagnóstico, chama', () => {
    verificarGravacao(grav(), 300, ctx(false));
    expect(chamadas.n).toBe(0);
    verificarGravacao(grav(), 300, ctx(true));
    const ligado = chamadas.n;
    expect(ligado).toBeGreaterThan(0);
    verificarGravacao(grav(), 300, ctx());
    expect(chamadas.n).toBeGreaterThan(ligado);
  });

  it('no manual o motor roda exatamente quando o técnico pede', () => {
    const l = calcularResultado(cfg, perfil, campos, {}, null, false)!.l;
    expect(chamadas.n).toBe(0);
    diagnosticarContestado(perfil, l, null); // o botão "Diagnosticar"
    expect(chamadas.n).toBeGreaterThan(0);
  });
});
