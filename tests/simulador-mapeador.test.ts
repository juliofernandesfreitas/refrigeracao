import { describe, expect, it } from 'vitest';
import { calcular, type Leituras } from '../src/core/diagnostico';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { pressaoSaturacao, temperaturaSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';
import {
  DiagnosticToCircuitMapper, EqualizationType, capilar, compressor, mapearDiagnosticoParaCircuito, orificioFixo, vee, vet,
  type EntradaSimulador, type ExpansionConfig,
} from '../src/core/simulador';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
/** Leitura manométrica em bar(g) ao nível do mar para uma saturação (tabela P×T do app). */
const barg = (f: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(f, t, lado)! - P_ATM_NIVEL_MAR) / 100;

/**
 * Leituras de um ar-condicionado R-410A: evaporação, condensação, SH no compressor, SC,
 * ar de entrada do condensador (CTOA) e ar de retorno (DTD de 19 K, normal).
 */
function leituras(o: { tEvap?: number; tCond?: number; sh: number; sc: number; tArCond?: number; dtFiltro?: number; fluido?: string }): Leituras {
  const f = o.fluido ?? 'R410A', tEvap = o.tEvap ?? 7, tCond = o.tCond ?? 45;
  return {
    fluido: f, unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll',
    pBaixa: barg(f, tEvap, 'orvalho'), pAlta: barg(f, tCond, 'bolha'),
    tSuccao: tEvap + o.sh, tLiquido: tCond - o.sc,
    tArCondensador: o.tArCond ?? tCond - 12, tArRetorno: tEvap + 19,
    ...(o.dtFiltro !== undefined ? { tFiltroEntrada: tCond - o.sc, tFiltroSaida: tCond - o.sc - o.dtFiltro } : {}),
  };
}

const VET = vet('02', EqualizationType.EXTERNAL);
const mapear = (l: Leituras, extra: Partial<EntradaSimulador> = {}, perfilId = 'ac_vet', expansao: ExpansionConfig = VET) =>
  mapearDiagnosticoParaCircuito({ perfil: perfil(perfilId), leituras: l, expansao, ...extra });

describe('mapeador: os 7 cenários a partir das leituras (VET)', () => {
  it('ciclo normal', () => {
    const s = mapear(leituras({ sh: 12, sc: 5 }));
    expect(s.cenario.id).toBe('NORMAL');
    expect(s.semCenario).toBe(false);
    expect(s.destaques).toHaveLength(0);
  });

  it('falta de gás: SH alto + SC baixo', () => {
    const s = mapear(leituras({ sh: 25, sc: 1, tCond: 40, tArCond: 33 }));
    expect(s.cenario.id).toBe('FALTA_DE_GAS');
    expect(s.regra).toContain('SC baixo');
  });

  it('filtro secador obstruído: SH alto + SC alto + ΔT do filtro acima de 2 K', () => {
    const s = mapear(leituras({ sh: 25, sc: 12, dtFiltro: 4 }));
    expect(s.cenario.id).toBe('FILTRO_SECADOR_OBSTRUIDO');
    expect(s.efeitos).toEqual(expect.arrayContaining(['geada_filtro', 'flash_gas_apos_filtro']));
    expect(s.leituras!.dtFiltro).toBeCloseTo(4, 6);
  });

  it('orifício / expansão restrita: SH alto + SC alto + ΔT do filtro até 2 K (2 K exatos ainda é orifício)', () => {
    expect(mapear(leituras({ sh: 25, sc: 12, dtFiltro: 1 })).cenario.id).toBe('ORIFICIO_RESTRITO');
    expect(mapear(leituras({ sh: 25, sc: 12, dtFiltro: 2 })).cenario.id).toBe('ORIFICIO_RESTRITO');
    expect(mapear(leituras({ sh: 25, sc: 12, dtFiltro: 2.01 })).cenario.id).toBe('FILTRO_SECADOR_OBSTRUIDO');
  });

  it('sem ΔT do filtro, SH alto + SC alto vai para orifício e pede a medição', () => {
    const s = mapear(leituras({ sh: 25, sc: 12 }));
    expect(s.cenario.id).toBe('ORIFICIO_RESTRITO');
    expect(s.regra).toContain('não medido');
  });

  it('retorno de líquido: SH abaixo de 3 K, com alerta crítico no compressor', () => {
    const s = mapear(leituras({ sh: 1.5, sc: 5 }));
    expect(s.cenario.id).toBe('RETORNO_DE_LIQUIDO');
    expect(s.destaques.find((d) => d.componente === 'compressor')?.nivel).toBe('critico');
    expect(s.efeitos).toContain('geada_succao');
    expect(s.alertas.some((a) => a.nivel === 'critico' && a.texto.includes('retorno de líquido'))).toBe(true);
    // 3 K exatos já não é retorno.
    expect(mapear(leituras({ sh: 3, sc: 5 })).cenario.id).not.toBe('RETORNO_DE_LIQUIDO');
  });

  it('efeito hunting: carga do orifício abaixo de 70%', () => {
    expect(mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: 0.6 }).cenario.id).toBe('EFEITO_HUNTING');
    expect(mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: 0.6 }).regra).toContain('orifício 02');
    expect(mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: 0.7 }).cenario.id).toBe('NORMAL');
    expect(mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: 1 }).cenario.id).toBe('NORMAL');
  });

  it('condensador sujo: condensação alta (CTOA acima da faixa), com alerta secundário de descarga', () => {
    const s = mapear(leituras({ sh: 12, sc: 5, tCond: 55, tArCond: 33 }));
    expect(s.cenario.id).toBe('CONDENSADOR_SUJO');
    expect(s.destaques.find((d) => d.componente === 'compressor')).toMatchObject({ secundario: true });
    expect(s.regra).toContain('CTOA');
  });

  it('condensador sujo: ventilador parado mesmo com leituras normais', () => {
    const s = mapear(leituras({ sh: 12, sc: 5 }), { ventiladorCondensadorParado: true });
    expect(s.cenario.id).toBe('CONDENSADOR_SUJO');
    expect(s.regra).toContain('Ventilador');
  });
});

describe('mapeador: capilar × VET', () => {
  const l = leituras({ sh: 20, sc: 12, dtFiltro: 1 });

  it('mesmas leituras: na VET é orifício restrito; no capilar e no orifício fixo SH alto já é falta de gás', () => {
    expect(mapear(l).cenario.id).toBe('ORIFICIO_RESTRITO');
    expect(mapear(l, {}, 'ac_capilar', capilar()).cenario.id).toBe('FALTA_DE_GAS');
    expect(mapear(l, {}, 'ac_capilar', orificioFixo()).cenario.id).toBe('FALTA_DE_GAS');
  });

  it('o dispositivo escolhido manda nas faixas, mesmo com perfil de VET', () => {
    // Perfil VET + capilar escolhido: usa a regra do capilar.
    expect(mapear(l, {}, 'ac_vet', capilar()).cenario.id).toBe('FALTA_DE_GAS');
  });

  it('VEE segue as regras de válvula', () => {
    // No inverter a faixa de SH total vai até 30 K.
    expect(mapear(leituras({ sh: 35, sc: 1, tCond: 40, tArCond: 33 }), {}, 'ac_inverter', vee()).cenario.id).toBe('FALTA_DE_GAS');
  });

  it('hunting só vale para VET (capilar e VEE ignoram a carga do orifício)', () => {
    const n = leituras({ sh: 8, sc: 5 });
    expect(mapear(n, { cargaOrificio: 0.5 }, 'ac_capilar', capilar()).cenario.id).toBe('NORMAL');
    expect(mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: 0.5 }, 'ac_inverter', vee()).cenario.id).toBe('NORMAL');
  });

  it('circuito enxuto no capilar: destaque do tanque some na falta de gás', () => {
    const s = mapear(l, {}, 'ac_capilar', capilar());
    expect(s.componentes).not.toContain('tanque_liquido');
    expect(s.destaques.map((d) => d.componente)).not.toContain('tanque_liquido');
  });

  it('VET interna × externa: mesmo cenário, acessórios diferentes', () => {
    const interna = mapear(l, {}, 'ac_vet', vet('04', EqualizationType.INTERNAL));
    const externa = mapear(l, {}, 'ac_vet', vet('04', EqualizationType.EXTERNAL));
    expect(interna.cenario.id).toBe(externa.cenario.id);
    expect(interna.acessorios.linhaEqualizadoraExterna).toBe(false);
    expect(externa.acessorios.linhaEqualizadoraExterna).toBe(true);
    expect(interna.acessorios.rotuloOrificio).toBe('Orif. 04');
  });
});

describe('mapeador: ordem das regras de desempate', () => {
  it('SH abaixo de 3 K vence o ventilador parado', () => {
    expect(mapear(leituras({ sh: 2, sc: 5 }), { ventiladorCondensadorParado: true }).cenario.id).toBe('RETORNO_DE_LIQUIDO');
  });

  it('condensação alta vence o SH alto do capilar (falta de gás tem alta baixa)', () => {
    expect(mapear(leituras({ sh: 20, sc: 5, tCond: 55, tArCond: 33 }), {}, 'ac_capilar', capilar()).cenario.id).toBe('CONDENSADOR_SUJO');
  });

  it('SH alto + SC normal na VET não se encaixa: mostra o ciclo normal e avisa', () => {
    const s = mapear(leituras({ sh: 25, sc: 5 }));
    expect(s.cenario.id).toBe('NORMAL');
    expect(s.semCenario).toBe(true);
    expect(s.regra).toContain('Diagnóstico');
  });

  it('carga do orifício inválida é recusada', () => {
    expect(() => mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: -0.1 })).toThrow(RangeError);
    expect(() => mapear(leituras({ sh: 12, sc: 5 }), { cargaOrificio: Number.NaN })).toThrow(RangeError);
  });

  it('o objeto DiagnosticToCircuitMapper expõe o mesmo mapeamento', () => {
    const l = leituras({ sh: 25, sc: 12, dtFiltro: 4 });
    expect(DiagnosticToCircuitMapper.mapear({ perfil: perfil('ac_vet'), leituras: l, expansao: VET }))
      .toEqual(mapear(l));
  });
});

describe('mapeador: usa os cálculos do app (sem tabela própria) e trata o glide', () => {
  it('SH, SC, ΔT do filtro e CTOA são os mesmos do diagnóstico', () => {
    const l = leituras({ sh: 25, sc: 12, dtFiltro: 4 });
    const c = calcular(l);
    const s = mapear(l);
    expect(s.leituras).toMatchObject({ sh: c.saTotal, sc: c.sr, dtFiltro: c.quedaFiltro, ctoa: c.ctoa, tEvaporacao: c.tEvap, tCondensacaoBolha: c.tCondBolha });
  });

  for (const [f, tEvap] of [['R404A', -10], ['R407C', 5]] as const) {
    it(`${f}: SH pelo orvalho e SC pela bolha`, () => {
      const l = leituras({ fluido: f, tEvap, tCond: 40, sh: 8, sc: 4, tArCond: 30 });
      const s = mapearDiagnosticoParaCircuito({ perfil: perfil('ac_vet'), leituras: l, expansao: VET, compressor: compressor('scroll', 'hermetico') });
      expect(s.fluido).toMatchObject({ mistura: true, ladoSH: 'orvalho', ladoSC: 'bolha' });
      expect(s.leituras!.tEvaporacao!).toBeCloseTo(tEvap, 1);
      expect(s.leituras!.sh!).toBeCloseTo(8, 1);
      expect(s.leituras!.sc!).toBeCloseTo(4, 1);
      // Se usasse a bolha na baixa, o SH sairia maior pelo glide.
      const pAbs = l.pBaixa * 100 + P_ATM_NIVEL_MAR;
      const tBolha = temperaturaSaturacao(f, pAbs, 'bolha')!;
      const shErrado = l.tSuccao - tBolha;
      expect(shErrado - s.leituras!.sh!).toBeCloseTo(s.fluido.glide, 0);
      expect(s.fluido.glide).toBeGreaterThan(f === 'R407C' ? 3 : 0.2);
    });
  }

  it('R-32 e R-290 levam a marca de inflamável no estado mapeado', () => {
    const r32 = mapear(leituras({ fluido: 'R32', sh: 12, sc: 5 }));
    expect(r32.fluido.inflamabilidade?.classe).toBe('A2L');
    const r290 = mapear(leituras({ fluido: 'R290', sh: 8, sc: 5 }), {}, 'ac_capilar', capilar());
    expect(r290.fluido.inflamabilidade?.classe).toBe('A3');
  });
});
