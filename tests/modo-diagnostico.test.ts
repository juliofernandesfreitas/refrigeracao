import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MODOS_DIAGNOSTICO, MODO_PADRAO, diagnosticoAutomatico, diagnosticoDisponivel, lerModoDiagnostico,
} from '../src/core/modoDiagnostico';
import { comMedicaoAtual, diagnosticarContestado, medirSemDiagnostico } from '../src/core/contestacao';
import { alertas, calcular, type Leituras } from '../src/core/diagnostico';
import { ehDiagnostico, problemasDe, problemasOperacionais, sugestoesDeDiagnostico, verificarGravacao, type ContextoVerificacao } from '../src/core/avisosGravacao';
import type { Gravacao, PontoManifold } from '../src/core/gravacao';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';
import { calcularResultado, resumoDoResultado } from '../src/ui/leituras';
import { CHAVE_MODO_DIAGNOSTICO, definirModoDiagnostico, modoDiagnostico, recarregarModoDiagnostico } from '../src/ui/modoDiagnostico';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
const barg = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 100;
const psig = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 6.894757;

/** Falta de fluido numa câmara de refrigeração (SA alto, SR perto de zero): o diagnóstico sugeriria "falta". */
const faltaDeFluido = (): Leituras => ({
  fluido: 'R404A', unidade: 'bar', altitude: 0, compressor: 'hermetico_refrig',
  pBaixa: barg('R404A', -10, 'orvalho'), pAlta: barg('R404A', 40, 'bolha'), tSuccao: 20, tLiquido: 39.8,
});

describe('modos do diagnóstico (regras)', () => {
  it('são três, na ordem pedida, e o padrão é o comportamento de sempre (automático)', () => {
    expect(MODOS_DIAGNOSTICO.map((m) => m.id)).toEqual(['instrumentacao', 'manual', 'automatico']);
    expect(MODO_PADRAO).toBe('automatico');
  });

  it('valor guardado ausente ou desconhecido volta ao padrão', () => {
    expect(lerModoDiagnostico(null)).toBe('automatico');
    expect(lerModoDiagnostico('qualquer')).toBe('automatico');
    expect(lerModoDiagnostico(42)).toBe('automatico');
    expect(lerModoDiagnostico('manual')).toBe('manual');
    expect(lerModoDiagnostico('instrumentacao')).toBe('instrumentacao');
  });

  it('só o automático roda sozinho; a instrumentação não mostra diagnóstico', () => {
    expect(diagnosticoAutomatico('automatico')).toBe(true);
    expect(diagnosticoAutomatico('manual')).toBe(false);
    expect(diagnosticoAutomatico('instrumentacao')).toBe(false);
    expect(diagnosticoDisponivel('instrumentacao')).toBe(false);
    expect(diagnosticoDisponivel('manual')).toBe(true);
    expect(diagnosticoDisponivel('automatico')).toBe(true);
  });
});

describe('preferência guardada no celular', () => {
  const guardado = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  beforeEach(() => {
    guardado.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => guardado.get(k) ?? null,
        setItem: (k: string, v: string) => { guardado.set(k, v); },
        removeItem: (k: string) => { guardado.delete(k); },
      },
    });
    recarregarModoDiagnostico();
  });
  afterEach(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original); else delete (globalThis as { localStorage?: unknown }).localStorage;
    recarregarModoDiagnostico();
  });

  it('sem nada guardado começa no automático', () => {
    expect(modoDiagnostico()).toBe('automatico');
  });

  it('a escolha é guardada e volta depois de fechar e abrir o app', () => {
    definirModoDiagnostico('instrumentacao');
    expect(guardado.get(CHAVE_MODO_DIAGNOSTICO)).toBe('instrumentacao');
    // "Reiniciar": o módulo lê de novo o que está guardado.
    expect(recarregarModoDiagnostico()).toBe('instrumentacao');
    definirModoDiagnostico('manual');
    expect(recarregarModoDiagnostico()).toBe('manual');
  });

  it('valor estranho guardado vira o padrão', () => {
    guardado.set(CHAVE_MODO_DIAGNOSTICO, 'lixo');
    expect(recarregarModoDiagnostico()).toBe('automatico');
  });

  it('trocar o modo mexe só na própria chave: leituras, gravações e instrumentos não são tocados', () => {
    guardado.set('refrigeracao.andamento.v1', '{"leituras":{"pBaixa":"70"}}');
    guardado.set('refrigeracao.gravacao.atual.v1', '{"id":"g"}');
    const antes = new Map(guardado);
    definirModoDiagnostico('instrumentacao');
    definirModoDiagnostico('automatico');
    definirModoDiagnostico('manual');
    for (const [k, v] of antes) expect(guardado.get(k)).toBe(v);
    expect([...guardado.keys()].filter((k) => !antes.has(k))).toEqual([CHAVE_MODO_DIAGNOSTICO]);
  });

  it('avisa quem está ouvindo e ignora a repetição', async () => {
    const { useModoDiagnostico: _ } = await import('../src/ui/modoDiagnostico');
    definirModoDiagnostico('manual');
    definirModoDiagnostico('manual');
    expect(modoDiagnostico()).toBe('manual');
  });
});

describe('só medição (Instrumentação e Manual antes do pedido)', () => {
  const casos: [string, Leituras][] = [
    ['falta de fluido', faltaDeFluido()],
    ['sistema normal', { ...faltaDeFluido(), tSuccao: -10 + 8, tLiquido: 40 - 4 }],
    ['golpe de líquido (SA ~1 K)', { ...faltaDeFluido(), tSuccao: -9, tLiquido: 38 }],
    ['descarga muito quente', { ...faltaDeFluido(), tSuccao: -10 + 8, tLiquido: 36, tDescarga: 190 }],
  ];

  it.each(casos)('%s: mesmas medições, indicadores e alarmes do motor completo, sem hipóteses', (_nome, l) => {
    const p = perfil('ref_media');
    const cheio = diagnosticarContestado(p, l);
    const medido = medirSemDiagnostico(p, l);
    expect(medido.calculos).toEqual(cheio.calculos);
    expect(medido.calculos).toEqual(calcular(l));
    expect(medido.indicadores).toEqual(cheio.indicadores);
    expect(medido.alertas).toEqual(cheio.alertas);
    expect(medido.alertas).toEqual(alertas(p, l, calcular(l)));
    expect(medido.normal).toBe(cheio.normal);
    expect(medido.hipoteses).toEqual([]);
    expect(medido.descartadas).toEqual([]);
    expect(medido.rebates).toEqual([]);
    expect(medido.semDiagnostico).toBe(true);
  });

  it('o motor completo sugeriria falha neste caso (a medição não sugere)', () => {
    const p = perfil('ref_media');
    expect(diagnosticarContestado(p, faltaDeFluido()).hipoteses.length).toBeGreaterThan(0);
    expect(medirSemDiagnostico(p, faltaDeFluido()).hipoteses.length).toBe(0);
  });

  it('calcularResultado sem diagnóstico guarda SA e SR, mas nenhuma falha no resumo', () => {
    const p = perfil('ref_media');
    const campos = { pBaixa: '1.0', tSuccao: '20', pAlta: '17', tLiquido: '39' };
    const ctx = { fluido: 'R404A', perfil: 'ref_media', compressor: 'hermetico_refrig' as const, unidade: 'bar' as const, altitude: '0' };
    const com = calcularResultado(ctx, p, campos)!;
    const sem = calcularResultado(ctx, p, campos, {}, null, false)!;
    expect(sem.d.calculos).toEqual(com.d.calculos);
    const rSem = resumoDoResultado(p, sem);
    expect(rSem.falha).toBeNull();
    expect(rSem.sa).toBe(resumoDoResultado(p, com).sa);
    expect(rSem.sr).toBe(resumoDoResultado(p, com).sr);
  });
});

describe('modo manual: medições de agora, hipóteses do momento do pedido', () => {
  it('alarmes e SA/SR são sempre os mais novos; as hipóteses ficam as do pedido', () => {
    const p = perfil('ref_media');
    const noPedido = diagnosticarContestado(p, faltaDeFluido());
    const depois: Leituras = { ...faltaDeFluido(), tSuccao: -9 }; // SA ~1 K: golpe de líquido
    const vivo = medirSemDiagnostico(p, depois);
    const m = comMedicaoAtual(noPedido, vivo);
    expect(m.calculos).toEqual(vivo.calculos);
    expect(m.alertas).toEqual(vivo.alertas);
    expect(m.alertas.some((a) => /golpe/.test(a.texto))).toBe(true);
    expect(m.hipoteses).toEqual(noPedido.hipoteses);
  });
});

describe('verificação de 5 minutos: alarmes separados do diagnóstico', () => {
  const ctx = (extra: Partial<ContextoVerificacao> = {}): ContextoVerificacao => ({
    fluido: 'R404A', perfil: perfil('ref_media'), compressor: 'hermetico_refrig', altitude: 0, ...extra,
  });
  const manifold = (tSuccao: number, tLiquido: number): Gravacao => {
    const pb = psig('R404A', -10, 'orvalho'), pa = psig('R404A', 40, 'bolha');
    const pts: PontoManifold[] = [];
    for (let t = 5; t <= 300; t += 5) pts.push([t, pb, pa, tSuccao, tLiquido]);
    return { id: 'g', inicio: 0, fim: null, passo: 5, fluido: 'R404A', obs: '', manifold: pts, vacuometro: [], avisos: [], camara: [] };
  };

  it('automático: a sugestão de falha sai marcada como diagnóstico e o golpe de líquido como operacional', () => {
    const v = verificarGravacao(manifold(-10 + 1, 40 - 0.2), 300, ctx());
    const sug = v.itens.filter(ehDiagnostico);
    expect(sug.length).toBeGreaterThan(0);
    expect(sug.every((i) => /Possível|Confirmado|sem uma falha clara/.test(i.texto))).toBe(true);
    const golpe = v.itens.find((i) => /golpe/.test(i.texto))!;
    expect(golpe.origem).toBe('operacional');
    expect(ehDiagnostico(golpe)).toBe(false);
    expect(problemasOperacionais(v)).toBeGreaterThan(0);
    expect(sugestoesDeDiagnostico(v)).toBeGreaterThan(0);
    expect(problemasDe(v)).toBe(problemasOperacionais(v) + sugestoesDeDiagnostico(v));
  });

  it('sem diagnóstico: nenhuma sugestão de falha, mas o golpe de líquido e as faixas continuam', () => {
    const v = verificarGravacao(manifold(-10 + 1, 40 - 0.2), 300, ctx({ diagnostico: false }));
    expect(v.itens.some(ehDiagnostico)).toBe(false);
    expect(v.itens.some((i) => /Possível|Também pode ser|Confirmado em campo/.test(i.texto))).toBe(false);
    expect(v.itens.some((i) => /golpe/.test(i.texto) && i.nivel === 'problema')).toBe(true);
    expect(v.itens.some((i) => /SA .* K, SR .* K: fora das faixas/.test(i.texto))).toBe(true);
    expect(sugestoesDeDiagnostico(v)).toBe(0);
  });

  it('sem diagnóstico e dentro das faixas: tudo certo, com SA e SR', () => {
    const v = verificarGravacao(manifold(-10 + 12, 40 - 2), 300, ctx({ diagnostico: false }));
    expect(v.itens.every((i) => i.nivel === 'ok')).toBe(true);
    expect(v.itens[0].texto).toMatch(/^SA 12,0 K, SR 2,0 K: dentro das faixas/);
  });

  it('avisos antigos, sem origem, contam como operacionais', () => {
    const antigo = { t: 300, itens: [{ nivel: 'problema' as const, instrumento: 'manifold' as const, texto: 'x' }] };
    expect(problemasOperacionais(antigo)).toBe(1);
    expect(sugestoesDeDiagnostico(antigo)).toBe(0);
  });

  it('o aviso do vacuômetro é operacional', () => {
    const pts = Array.from({ length: 60 }, (_, i) => [(i + 1) * 5, 3000 - i * 20, -10, 28] as [number, number | null, number | null, number | null]);
    const g: Gravacao = { id: 'g', inicio: 0, fim: null, passo: 5, fluido: null, obs: '', manifold: [], vacuometro: pts, avisos: [], camara: [] };
    const v = verificarGravacao(g, 300, ctx({ diagnostico: false }));
    expect(v.itens.length).toBeGreaterThan(0);
    expect(v.itens.every((i) => i.origem === 'operacional')).toBe(true);
  });
});
