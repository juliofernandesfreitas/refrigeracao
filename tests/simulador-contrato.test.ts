import { describe, expect, it } from 'vitest';
import {
  CENARIOS, EqualizationType, PIPE_SEGMENTS, capilar, compressor, detectarCombinacaoAtipicaCompressorExpansao,
  estadoDoCenario, orificioFixo, padroesDeFluxo, DIAGNOSTIC_SCENARIOS, vee, vet,
} from '../src/core/simulador';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';

const VET = vet('02', EqualizationType.EXTERNAL);
const est = (id: (typeof CENARIOS)[number], expansao = VET, extra: Parameters<typeof estadoDoCenario>[1] extends infer T ? Partial<T> : never = {}) =>
  estadoDoCenario(id, { fluido: 'R404A', expansao, ...extra });

describe('contrato da seção 2.2: alertas por peça', () => {
  it('ciclo normal: todas as peças desenhadas em NORMAL, inclusive a linha de líquido', () => {
    const s = est('NORMAL');
    for (const c of s.componentes) expect(s.componentAlerts[c], c).toBe('NORMAL');
    expect(s.componentAlerts.linha_liquido).toBe('NORMAL');
    expect(Object.values(s.componentAlerts).every((x) => x === 'NORMAL')).toBe(true);
  });

  it('retorno de líquido: compressor E expansão em CRITICAL', () => {
    const s = est('RETORNO_DE_LIQUIDO');
    expect(s.componentAlerts.compressor).toBe('CRITICAL');
    expect(s.componentAlerts.expansao).toBe('CRITICAL');
    expect(s.componentAlerts.linha_succao).toBe('CRITICAL');
  });

  it('falta de gás: linha de líquido, tanque e visor destacados', () => {
    const s = est('FALTA_DE_GAS');
    expect(s.componentAlerts.linha_liquido).toBe('WARNING');
    expect(s.componentAlerts.tanque_liquido).toBe('WARNING');
    expect(s.componentAlerts.visor_liquido).toBe('WARNING');
    // No capilar não existe tanque: sem chave para ele.
    expect(est('FALTA_DE_GAS', capilar()).componentAlerts.tanque_liquido).toBeUndefined();
  });

  it('condensador sujo: condensador CRITICAL e compressor WARNING (alerta secundário de descarga)', () => {
    const s = est('CONDENSADOR_SUJO');
    expect(s.componentAlerts.condensador).toBe('CRITICAL');
    expect(s.componentAlerts.compressor).toBe('WARNING');
  });

  it('nenhum alerta para peça que não está no desenho', () => {
    for (const id of CENARIOS) {
      const s = est(id, capilar());
      for (const k of Object.keys(s.componentAlerts)) {
        expect([...s.componentes, 'linha_liquido', 'acumulador_succao'], `${id}/${k}`).toContain(k);
      }
    }
  });
});

describe('contrato da seção 2.2: padrão de fluxo por trecho', () => {
  it('cobre todos os trechos; ciclo normal todo NORMAL', () => {
    const f = padroesDeFluxo(DIAGNOSTIC_SCENARIOS.NORMAL);
    expect(Object.keys(f).sort()).toEqual([...PIPE_SEGMENTS].sort());
    expect(Object.values(f).every((x) => x === 'NORMAL')).toBe(true);
  });

  it('falta de gás: flash gas desde a saída do condensador e evaporador faminto depois do 1º passe', () => {
    const f = est('FALTA_DE_GAS').pipeFlowStates;
    expect(f.linha_liquido).toBe('FLASH_GAS');
    expect(f.linha_liquido_apos_filtro).toBe('FLASH_GAS');
    expect(f.evaporador_passe_1).toBe('NORMAL');
    expect(f.evaporador_passe_2).toBe('STARVED');
    expect(f.evaporador_passe_3).toBe('STARVED');
  });

  it('filtro obstruído: flash gas só depois do filtro', () => {
    const f = est('FILTRO_SECADOR_OBSTRUIDO').pipeFlowStates;
    expect(f.linha_liquido).toBe('NORMAL');
    expect(f.linha_liquido_apos_filtro).toBe('FLASH_GAS');
    expect(f.evaporador_passe_3).toBe('STARVED');
  });

  it('orifício restrito: líquido limpo, evaporador faminto', () => {
    const f = est('ORIFICIO_RESTRITO').pipeFlowStates;
    expect(f.linha_liquido_apos_filtro).toBe('NORMAL');
    expect(f.evaporador_passe_2).toBe('STARVED');
  });

  it('retorno de líquido: evaporador, sucção e compressor alagados', () => {
    const f = est('RETORNO_DE_LIQUIDO').pipeFlowStates;
    for (const seg of ['evaporador_passe_1', 'evaporador_curva_2', 'evaporador_passe_3', 'succao', 'compressor'] as const) expect(f[seg], seg).toBe('FLOODED');
  });

  it('hunting: evaporador inteiro oscilando', () => {
    const f = est('EFEITO_HUNTING').pipeFlowStates;
    for (const seg of PIPE_SEGMENTS.filter((x) => x.startsWith('evaporador'))) expect(f[seg], seg).toBe('HUNTING');
    expect(f.succao).toBe('NORMAL');
  });
});

describe('contrato da seção 2.2: geada', () => {
  it('entrada do evaporador em falta de gás, orifício restrito e filtro obstruído', () => {
    for (const id of ['FALTA_DE_GAS', 'ORIFICIO_RESTRITO', 'FILTRO_SECADOR_OBSTRUIDO'] as const) expect(est(id).frostZones, id).toContain('EVAP_INLET');
  });
  it('filtro obstruído gela o filtro; retorno de líquido gela evaporador e sucção', () => {
    expect(est('FILTRO_SECADOR_OBSTRUIDO').frostZones).toContain('FILTER_DRIER');
    expect(est('RETORNO_DE_LIQUIDO').frostZones).toEqual(expect.arrayContaining(['EVAP_FULL', 'SUCTION_LINE']));
    expect(est('NORMAL').frostZones).toEqual([]);
    expect(est('CONDENSADOR_SUJO').frostZones).toEqual([]);
  });
});

describe('acumulador de sucção automático no orifício fixo', () => {
  it('liga só no orifício fixo', () => {
    expect(est('NORMAL', orificioFixo()).acumuladorSuccao).toBe(true);
    expect(est('NORMAL', orificioFixo()).componentAlerts.acumulador_succao).toBe('NORMAL');
    for (const e of [capilar(), VET, vee()]) expect(est('NORMAL', e).acumuladorSuccao).toBe(false);
  });
  it('o desenho mostra o acumulador mesmo sem preset', () => {
    const ids = (e: ReturnType<typeof est>) => planoLinha(e).pecas.map((p) => p.id);
    expect(ids(est('NORMAL', orificioFixo()))).toContain('acumulador');
    expect(ids(est('NORMAL', capilar()))).not.toContain('acumulador');
  });
});

describe('combinação atípica compressor × expansão', () => {
  it('centrífugo ou parafuso com capilar ou orifício fixo; linear com válvula', () => {
    expect(detectarCombinacaoAtipicaCompressorExpansao(compressor('centrifugo', 'aberto'), 'capilar').atipica).toBe(true);
    expect(detectarCombinacaoAtipicaCompressorExpansao(compressor('parafuso', 'semi_hermetico'), 'orificio_fixo').atipica).toBe(true);
    expect(detectarCombinacaoAtipicaCompressorExpansao(compressor('linear', 'hermetico'), 'vet').atipica).toBe(true);
    expect(detectarCombinacaoAtipicaCompressorExpansao(compressor('linear', 'hermetico'), 'capilar').atipica).toBe(false);
    expect(detectarCombinacaoAtipicaCompressorExpansao(compressor('centrifugo', 'aberto'), 'vee').atipica).toBe(false);
    expect(detectarCombinacaoAtipicaCompressorExpansao(compressor('alternativo', 'hermetico'), 'capilar').atipica).toBe(false);
  });

  it('o estado junta os avisos em atypicalComboWarning e nos alertas', () => {
    const s = est('NORMAL', capilar(), { compressor: compressor('centrifugo', 'hermetico') });
    expect(s.atypicalComboWarning).toContain('hermético soldado é raro');
    expect(s.atypicalComboWarning).toContain('capilar');
    expect(s.alertas.some((a) => a.texto.startsWith('Combinação atípica'))).toBe(true);
    expect(est('NORMAL').atypicalComboWarning).toBeNull();
  });
});

describe('chaves de exibição e leituras', () => {
  it('sondas, acessórios e modo cliente desligados por padrão e ligáveis', () => {
    const s = est('NORMAL');
    expect([s.showProbes, s.showCommercialAccessories, s.clientFriendlyMode]).toEqual([false, false, false]);
    const l = est('NORMAL', VET, { opcoes: { mostrarSondas: true, mostrarAcessoriosComerciais: true, modoCliente: true } });
    expect([l.showProbes, l.showCommercialAccessories, l.clientFriendlyMode]).toEqual([true, true, true]);
  });

  it('liveReadings é o mesmo objeto de leituras; tudo continua imutável', () => {
    const s = est('FALTA_DE_GAS');
    expect(s.liveReadings).toBe(s.leituras);
    for (const o of [s.componentAlerts, s.pipeFlowStates, s.frostZones]) expect(Object.isFrozen(o)).toBe(true);
  });
});
