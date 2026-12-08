import { describe, expect, it } from 'vitest';
import {
  CENARIOS, EQUIPMENT_PRESETS, EqualizationType, PRESET_IDS, capilar, compressor, estadoDoCenario, vee, vet,
  type DiagnosticScenarioId,
} from '../src/core/simulador';
import { PERFIS_PADRAO } from '../src/core/perfis';
import type { Leituras } from '../src/core/diagnostico';
import {
  CHAVE_SIMULADOR, circuitoDoDiagnostico, circuitoDoExplorador, equipamentoDoPerfil, estadoInicialSimulador,
  expansaoDoTipo, guardarSimulador, reduzirSimulador, restaurarSimulador, type AcaoSimulador, type EstadoSimulador,
} from '../src/ui/simulador/SimulatorViewModel';
import { converterPressao, dadosManifold, numero } from '../src/ui/simulador/components/MiniManifoldBar';
import { ESTADOS_DE_FALHA, estadosFisicosPresentes } from '../src/ui/simulador/components/PhaseLegendSummary';
import { NOME_ALVO, infoDoAlvo } from '../src/ui/simulador/components/ComponentInspectionSheet';
import { NOME_CURTO_CENARIO, opcoesDeFoco } from '../src/ui/simulador/SimulatorScreen';
import { MotorCanvasFrigorifico } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { fabricaDeCamadas } from './simulador-canvas-falso';

const camara = EQUIPMENT_PRESETS.camara_fria_resfriados;
const estado = (id: DiagnosticScenarioId, preset = camara, fluido = preset.fluidoId) =>
  estadoDoCenario(id, { fluido, expansao: preset.expansao, compressor: preset.compressor });
const aplicar = (s: EstadoSimulador, ...acoes: AcaoSimulador[]) => acoes.reduce(reduzirSimulador, s);
const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;

describe('SimulatorViewModel (redutor puro)', () => {
  it('começa na câmara fria de resfriados, ciclo normal, sem foco', () => {
    const s = estadoInicialSimulador();
    expect(s.presetId).toBe('camara_fria_resfriados');
    expect(s.compressor).toEqual(camara.compressor);
    expect(s.expansao).toEqual(camara.expansao);
    expect(s.cenario).toBe('NORMAL');
    expect(s.foco).toBeNull();
    expect(s.explicarCliente).toBe(false);
  });

  it('preset troca o equipamento inteiro e mantém cenário e modo cliente', () => {
    for (const id of PRESET_IDS) {
      const s = aplicar(estadoInicialSimulador(true), { tipo: 'cenario', valor: 'FALTA_DE_GAS' }, { tipo: 'preset', id });
      const p = EQUIPMENT_PRESETS[id];
      expect(s.presetId).toBe(id);
      expect(s.compressor).toEqual(p.compressor);
      expect(s.expansao).toEqual(p.expansao);
      expect(s.fluido).toBe(p.fluidoId);
      expect(s.acessorios).toEqual(p.acessorios);
      expect(s.cenario).toBe('FALTA_DE_GAS');
      expect(s.explicarCliente).toBe(true);
    }
  });

  it('mexer em qualquer peça deixa a montagem personalizada (sem preset)', () => {
    const base = estadoInicialSimulador();
    const acoes: AcaoSimulador[] = [
      { tipo: 'principio', valor: 'scroll' }, { tipo: 'construcao', valor: 'aberto' }, { tipo: 'expansao', valor: 'vee' },
      { tipo: 'orificio', valor: '05' }, { tipo: 'equalizacao', valor: EqualizationType.INTERNAL }, { tipo: 'fluido', valor: 'R32' },
    ];
    for (const a of acoes) expect(reduzirSimulador(base, a).presetId, a.tipo).toBeNull();
    // O que não é peça do equipamento não tira o preset
    for (const a of [{ tipo: 'cenario', valor: 'FALTA_DE_GAS' }, { tipo: 'explicarCliente', valor: true }, { tipo: 'tocar', id: 'compressor' }] as AcaoSimulador[]) {
      expect(reduzirSimulador(base, a).presetId).toBe('camara_fria_resfriados');
    }
    // Escolher o mesmo valor não muda nada (mesmo objeto)
    expect(reduzirSimulador(base, { tipo: 'principio', valor: base.compressor.principio })).toBe(base);
  });

  it('VET: orifício e equalização interna/externa; o último escolhido volta ao trocar de expansão', () => {
    let s = aplicar(estadoInicialSimulador(), { tipo: 'orificio', valor: '05' }, { tipo: 'equalizacao', valor: EqualizationType.INTERNAL });
    expect(s.expansao).toEqual(vet('05', EqualizationType.INTERNAL));
    s = aplicar(s, { tipo: 'expansao', valor: 'capilar' });
    expect(s.expansao).toEqual(capilar());
    s = aplicar(s, { tipo: 'expansao', valor: 'vet' });
    expect(s.expansao).toEqual(vet('05', EqualizationType.INTERNAL));
    // Orifício escolhido com outra expansão liga a VET
    s = aplicar(s, { tipo: 'expansao', valor: 'vee' }, { tipo: 'orificio', valor: '0X' });
    expect(s.expansao).toEqual(vet('0X', EqualizationType.INTERNAL));
    expect(expansaoDoTipo('vee', '02', EqualizationType.EXTERNAL)).toEqual(vee());
  });

  it('foco: toque foca a peça, toque fora tira; sumário alterna o trecho; cenário novo tira o trecho', () => {
    let s = aplicar(estadoInicialSimulador(), { tipo: 'tocar', id: 'filtro_secador' });
    expect(s.foco).toEqual({ tipo: 'peca', id: 'filtro_secador' });
    expect(reduzirSimulador(s, { tipo: 'tocar', id: 'filtro_secador' })).toBe(s);
    expect(reduzirSimulador(s, { tipo: 'tocar', id: null }).foco).toBeNull();
    s = aplicar(s, { tipo: 'estado', id: 'flash_gas' });
    expect(s.foco).toEqual({ tipo: 'estado', id: 'flash_gas' });
    expect(reduzirSimulador(s, { tipo: 'estado', id: 'flash_gas' }).foco).toBeNull();
    expect(reduzirSimulador(s, { tipo: 'cenario', valor: 'FALTA_DE_GAS' }).foco).toBeNull();
    const peca = aplicar(s, { tipo: 'focar', foco: { tipo: 'peca', id: 'compressor' } });
    expect(reduzirSimulador(peca, { tipo: 'cenario', valor: 'RETORNO_DE_LIQUIDO' }).foco).toEqual({ tipo: 'peca', id: 'compressor' });
  });

  it('circuito do Explorador segue o que foi escolhido (compressor atípico avisado)', () => {
    const s = aplicar(estadoInicialSimulador(), { tipo: 'principio', valor: 'linear' }, { tipo: 'construcao', valor: 'aberto' },
      { tipo: 'cenario', valor: 'CONDENSADOR_SUJO' }, { tipo: 'fluido', valor: 'R290' });
    const e = circuitoDoExplorador(s);
    expect(e.compressor).toEqual(compressor('linear', 'aberto'));
    expect(e.compressorAtipico.atipica).toBe(true);
    expect(e.cenario.id).toBe('CONDENSADOR_SUJO');
    expect(e.fluido.inflamabilidade?.classe).toBe('A3');
  });

  it('guarda e restaura do celular; texto estragado ou valores desconhecidos voltam ao padrão', () => {
    const s = aplicar(estadoInicialSimulador(), { tipo: 'principio', valor: 'parafuso' }, { tipo: 'expansao', valor: 'vee' },
      { tipo: 'fluido', valor: 'R134a' }, { tipo: 'cenario', valor: 'EFEITO_HUNTING' }, { tipo: 'explicarCliente', valor: true },
      { tipo: 'tocar', id: 'compressor' });
    const r = restaurarSimulador(guardarSimulador(s));
    expect(r.presetId).toBeNull();
    expect(r.compressor).toEqual(s.compressor);
    expect(r.expansao).toEqual(vee());
    expect(r.fluido).toBe('R134a');
    expect(r.cenario).toBe('EFEITO_HUNTING');
    expect(r.explicarCliente).toBe(true);
    expect(r.foco).toBeNull(); // abre sempre sem zoom
    const comPreset = restaurarSimulador(guardarSimulador(reduzirSimulador(s, { tipo: 'preset', id: 'split_inverter' })));
    expect(comPreset.presetId).toBe('split_inverter');
    expect(restaurarSimulador('{lixo')).toEqual(estadoInicialSimulador());
    expect(restaurarSimulador(null)).toEqual(estadoInicialSimulador());
    expect(restaurarSimulador(JSON.stringify({ presetId: 'nao_existe', cenario: 'XYZ', explicarCliente: 'sim' }))).toEqual(estadoInicialSimulador());
    expect(CHAVE_SIMULADOR).toBe('refrigeracao.simulador.v1');
  });
});

describe('modo Diagnóstico: equipamento deduzido do perfil', () => {
  it('inverter → rotativo hermético com acumulador; capilar → rotativo (scroll se Copeland)', () => {
    expect(equipamentoDoPerfil(perfil('ac_inverter'), 'alternativo_scroll').compressor).toEqual(compressor('rotativo', 'hermetico'));
    expect(equipamentoDoPerfil(perfil('ac_inverter'), 'alternativo_scroll').acessorios.acumuladorSuccao).toBe(true);
    expect(equipamentoDoPerfil(perfil('ac_capilar'), 'alternativo_scroll').compressor).toEqual(compressor('rotativo', 'hermetico'));
    expect(equipamentoDoPerfil(perfil('ac_capilar'), 'scroll_copeland').compressor).toEqual(compressor('scroll', 'hermetico'));
  });

  it('VET com reservatório: semi-hermético com tanque, visor e solenoide; hermético de refrigeração → alternativo hermético', () => {
    const c = equipamentoDoPerfil(perfil('camara_resfriados'), 'alternativo_scroll');
    expect(c.compressor).toEqual(compressor('alternativo', 'semi_hermetico'));
    expect(c.acessorios).toMatchObject({ tanqueLiquido: true, filtroSecador: true, visorLiquido: true, solenoide: true });
    expect(equipamentoDoPerfil(perfil('camara_resfriados'), 'hermetico_refrig').compressor).toEqual(compressor('alternativo', 'hermetico'));
    expect(equipamentoDoPerfil(perfil('ac_vet'), 'alternativo_scroll').acessorios.tanqueLiquido).toBe(false);
  });

  it('o motor de cálculo escolhe o cenário pelas leituras (SH abaixo de 3 K → retorno de líquido)', () => {
    const l: Leituras = { fluido: 'R404A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll', pBaixa: 3.3, pAlta: 17.2, tSuccao: -9, tLiquido: 36 };
    const r = circuitoDoDiagnostico(perfil('camara_resfriados'), l, 'alternativo_scroll');
    expect(r.estado.cenario.id).toBe('RETORNO_DE_LIQUIDO');
    expect(r.estado.leituras?.unidade).toBe('bar');
    expect(r.estado.compressor).toEqual(compressor('alternativo', 'semi_hermetico'));
    expect(r.acessorios.tanqueLiquido).toBe(true);
  });
});

describe('MiniManifoldBar', () => {
  it('converte pressão manométrica entre unidades (só escala)', () => {
    expect(converterPressao(100, 'psig', 'psig')).toBe(100);
    expect(converterPressao(1, 'bar', 'kPa')).toBeCloseTo(100, 10);
    expect(converterPressao(14.5038, 'psig', 'bar')).toBeCloseTo(1, 4);
    expect(converterPressao(converterPressao(250, 'psig', 'kgfcm2'), 'kgfcm2', 'psig')).toBeCloseTo(250, 9);
  });

  it('leituras do diagnóstico na unidade das configurações, com Dew/Bubble nos fluidos com glide', () => {
    const l: Leituras = { fluido: 'R404A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll', pBaixa: 3.3, pAlta: 17.2, tSuccao: 4, tLiquido: 36 };
    const { estado: e } = circuitoDoDiagnostico(perfil('camara_resfriados'), l, 'alternativo_scroll');
    const d = dadosManifold(e, 'psig');
    expect(d.comLeituras).toBe(true);
    expect(d.unidade).toBe('psig');
    expect(d.baixa.pressao!).toBeCloseTo(3.3 * 100 / 6.894757, 6);
    expect(d.alta.pressao!).toBeCloseTo(17.2 * 100 / 6.894757, 6);
    expect(d.baixa.ladoSaturacao).toBe('orvalho · Dew');
    expect(d.alta.ladoSaturacao).toBe('bolha · Bubble');
    expect(d.glide).toBeGreaterThan(0);
    expect(d.baixa.indicador.sigla).toBe('SH');
    expect(d.alta.indicador.sigla).toBe('SC');
    expect(d.selo).toBeNull(); // R-404A é A1
  });

  it('fluido puro sem Dew/Bubble; selo A2L no R-32 e A3 no R-290', () => {
    const r32 = dadosManifold(estado('NORMAL', EQUIPMENT_PRESETS.split_inverter, 'R32'), 'psig');
    expect(r32.selo).toBe('A2L');
    expect(r32.avisoSelo).toMatch(/inflamável/i);
    expect(r32.baixa.ladoSaturacao).toBeNull();
    expect(r32.glide).toBeNull();
    expect(dadosManifold(estado('NORMAL', camara, 'R290'), 'bar').selo).toBe('A3');
    expect(dadosManifold(estado('NORMAL', camara, 'R454B'), 'bar').selo).toBe('A2L');
  });

  it('Explorador sem leituras: pressões vazias, fluido e selo continuam', () => {
    const d = dadosManifold(estado('NORMAL', camara, 'R32'), 'kPa');
    expect(d.comLeituras).toBe(false);
    expect(d.baixa.pressao).toBeNull();
    expect(d.alta.temperatura).toBeNull();
    expect(d.selo).toBe('A2L');
    expect(numero(null)).toBe('—');
    expect(numero(-10)).toBe('-10,0');
  });
});

describe('PhaseLegendSummary', () => {
  it('ciclo normal: os 5 estados do ciclo, sem flash gas nem líquido na sucção', () => {
    expect(estadosFisicosPresentes(estado('NORMAL'))).toEqual([
      'vapor_superaquecido_descarga', 'mistura_condensando', 'liquido_subresfriado', 'mistura_apos_expansao', 'vapor_superaquecido_succao',
    ]);
  });

  it('falhas acrescentam os estados de falha', () => {
    expect(estadosFisicosPresentes(estado('FALTA_DE_GAS'))).toContain('flash_gas');
    expect(estadosFisicosPresentes(estado('FILTRO_SECADOR_OBSTRUIDO'))).toContain('flash_gas');
    expect(estadosFisicosPresentes(estado('RETORNO_DE_LIQUIDO'))).toContain('liquido_na_succao');
    expect(ESTADOS_DE_FALHA).toEqual(['flash_gas', 'liquido_na_succao']);
  });

  it('todo estado do sumário tem trecho no desenho para o zoom', () => {
    for (const id of CENARIOS) {
      const e = estado(id);
      const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
      motor.configurar({ estado: e, tema: 'escuro' });
      for (const f of estadosFisicosPresentes(e)) expect(motor.caixaDoEstado(f), `${id} ${f}`).not.toBeNull();
    }
  });
});

describe('ComponentInspectionSheet: adaptador do catálogo', () => {
  it('toda peça tocável tem texto técnico e texto para o cliente, em todos os presets', () => {
    for (const id of PRESET_IDS) {
      const p = EQUIPMENT_PRESETS[id];
      const e = estado('NORMAL', p);
      for (const o of opcoesDeFoco(e, p.acessorios)) {
        const info = infoDoAlvo(o.id, e, p.acessorios);
        expect(info, `${id}: ${o.id}`).not.toBeNull();
        expect(info!.secoes.length).toBeGreaterThan(0);
        expect(info!.resumo.length).toBeGreaterThan(10);
        expect(info!.cliente.length).toBeGreaterThan(10);
        expect(info!.cliente).not.toMatch(/\b(SH|SC|ΔT|CTOA)\b/);
        expect(NOME_ALVO[o.id]).toBeTruthy();
      }
    }
  });

  it('compressor junta princípio e construção e avisa a combinação atípica', () => {
    const e = estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: camara.expansao, compressor: compressor('scroll', 'semi_hermetico') });
    const i = infoDoAlvo('compressor', e)!;
    expect(i.titulo).toBe('Compressor scroll');
    expect(i.subtitulo).toMatch(/semi-hermética/);
    expect(i.secoes.map((s) => s.rotulo)).toEqual(expect.arrayContaining(['Função', 'Onde medir', 'Faixas típicas', 'Sintomas de falha', 'Construção']));
    expect(i.aviso).toMatch(/atípica/);
  });

  it('expansão: VET externa com o orifício; bulbo e VEE', () => {
    const i = infoDoAlvo('expansao', estado('NORMAL'))!;
    expect(i.titulo).toBe('VET com equalização externa');
    expect(i.secoes.some((s) => s.rotulo.includes('03'))).toBe(true);
    const int = estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: vet('02', EqualizationType.INTERNAL) });
    expect(infoDoAlvo('bulbo', int)!.subtitulo).toMatch(/interna/);
    expect(infoDoAlvo('expansao', estado('NORMAL', EQUIPMENT_PRESETS.split_inverter))!.titulo).toMatch(/eletrônica/);
  });

  it('destaque do cenário vira status; falha troca o estado da linha', () => {
    const f = estado('FILTRO_SECADOR_OBSTRUIDO');
    expect(infoDoAlvo('filtro_secador', f)!.status?.nivel).toBe('critico');
    expect(infoDoAlvo('condensador', f)!.status).toBeNull();
    expect(infoDoAlvo('linha_liquido', f)!.subtitulo).toMatch(/Flash gas/);
    expect(infoDoAlvo('linha_liquido', estado('NORMAL'))!.subtitulo).toMatch(/sub-resfriado/);
    expect(infoDoAlvo('linha_succao', estado('RETORNO_DE_LIQUIDO'))!.subtitulo).toMatch(/Líquido na sucção/);
    const sujo = infoDoAlvo('compressor', estado('CONDENSADOR_SUJO'))!;
    expect(sujo.status?.texto).toMatch(/secundário/);
  });

  it('id desconhecido ou sonda ausente dá null', () => {
    expect(infoDoAlvo('nada', estado('NORMAL'))).toBeNull();
    const geladeira = EQUIPMENT_PRESETS.geladeira_domestica;
    expect(infoDoAlvo('sonda_XX', estado('NORMAL', geladeira), geladeira.acessorios)).toBeNull();
  });
});

describe('SimulatorScreen', () => {
  it('menu "Aproximar em": só as peças que existem, na ordem do ciclo', () => {
    const geladeira = EQUIPMENT_PRESETS.geladeira_domestica;
    const ids = opcoesDeFoco(estado('NORMAL', geladeira), geladeira.acessorios).map((o) => o.id);
    expect(ids[0]).toBe('compressor');
    expect(ids).not.toContain('tanque_liquido');
    expect(ids).not.toContain('bulbo');
    const c = opcoesDeFoco(estado('NORMAL'), camara.acessorios).map((o) => o.id);
    expect(c).toEqual(expect.arrayContaining(['tanque_liquido', 'visor_liquido', 'solenoide', 'bulbo', 'linha_liquido']));
    expect(c.indexOf('condensador')).toBeLessThan(c.indexOf('evaporador'));
  });

  it('nome curto para cada cenário', () => {
    for (const id of CENARIOS) expect(NOME_CURTO_CENARIO[id].length).toBeLessThan(20);
  });
});

describe('orifício da VET no simulador do Diagnóstico', () => {
  const l: Leituras = { fluido: 'R404A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll', pBaixa: 3.3, pAlta: 17.2, tSuccao: -9, tLiquido: 36 };

  it('usa o orifício e a equalização escolhidos (padrão 02 externa)', () => {
    const padrao = circuitoDoDiagnostico(perfil('camara_resfriados'), l, 'alternativo_scroll').estado;
    expect(padrao.expansao).toEqual(vet('02', EqualizationType.EXTERNAL));
    const escolhido = circuitoDoDiagnostico(perfil('camara_resfriados'), l, 'alternativo_scroll', { orificio: '04', equalizacao: EqualizationType.INTERNAL }).estado;
    expect(escolhido.expansao).toEqual(vet('04', EqualizationType.INTERNAL));
  });

  it('perfil sem VET ignora a escolha', () => {
    const r = circuitoDoDiagnostico(perfil('ac_capilar'), l, 'alternativo_scroll', { orificio: '04', equalizacao: EqualizationType.INTERNAL }).estado;
    expect(r.expansao.tipo).toBe('capilar');
  });

  it('escolher no Diagnóstico não muda a montagem do laboratório', () => {
    const s0 = estadoInicialSimulador();
    const s1 = reduzirSimulador(s0, { tipo: 'vetDiagnostico', orificio: '05' });
    expect(s1.vetDiagnostico.orificio).toBe('05');
    expect(s1.orificioVet).toBe(s0.orificioVet);
    expect(s1.expansao).toBe(s0.expansao);
    expect(s1.presetId).toBe(s0.presetId);
    // Guardado no celular: volta igual ao reabrir.
    const s2 = reduzirSimulador(restaurarSimulador(guardarSimulador(s1)), { tipo: 'vetDiagnostico', equalizacao: EqualizationType.INTERNAL });
    expect(s2.vetDiagnostico).toEqual({ orificio: '05', equalizacao: EqualizationType.INTERNAL });
    expect(restaurarSimulador(null).vetDiagnostico).toEqual({ orificio: '02', equalizacao: EqualizationType.EXTERNAL });
  });
});
