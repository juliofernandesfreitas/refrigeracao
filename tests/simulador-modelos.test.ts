import { describe, expect, it } from 'vitest';
import {
  CENARIOS, CONSTRUCOES_COMPRESSOR, DIAGNOSTIC_SCENARIOS, EqualizationType, ORIFICIOS_VET, PRINCIPIOS_COMPRESSOR,
  acessoriosExpansao, capilar, compressor, componentesDoCircuito, detectarCombinacaoAtipica, estadoDoCenario,
  expansaoDoPerfil, expansaoPadrao, familiaExpansao, inflamabilidade, nomeExpansaoSimulador, orificioFixo,
  todasCombinacoesCompressor, vee, vet, type OrificioVET,
} from '../src/core/simulador';

describe('simulador: compressor (7 princípios × 3 construções)', () => {
  it('tem 7 princípios, 3 construções e 21 combinações', () => {
    expect(PRINCIPIOS_COMPRESSOR).toHaveLength(7);
    expect(CONSTRUCOES_COMPRESSOR).toHaveLength(3);
    const todas = todasCombinacoesCompressor();
    expect(todas).toHaveLength(21);
    expect(new Set(todas.map((c) => `${c.principio}/${c.construcao}`)).size).toBe(21);
  });

  it('marca exatamente as combinações raras como atípicas, com motivo', () => {
    const atipicas = todasCombinacoesCompressor().filter((c) => detectarCombinacaoAtipica(c).atipica)
      .map((c) => `${c.principio}/${c.construcao}`).sort();
    expect(atipicas).toEqual([
      'centrifugo/hermetico', 'linear/aberto', 'linear/semi_hermetico', 'palhetas/semi_hermetico',
      'rotativo/aberto', 'rotativo/semi_hermetico', 'scroll/semi_hermetico',
    ]);
    for (const c of todasCombinacoesCompressor()) {
      const a = detectarCombinacaoAtipica(c);
      expect(a.motivo === '', `${c.principio}/${c.construcao}`).toBe(!a.atipica);
    }
  });

  it('alternativo é comum nas 3 construções; linear só hermético', () => {
    for (const k of CONSTRUCOES_COMPRESSOR) expect(detectarCombinacaoAtipica(compressor('alternativo', k)).atipica).toBe(false);
    expect(detectarCombinacaoAtipica(compressor('linear', 'hermetico')).atipica).toBe(false);
    expect(detectarCombinacaoAtipica(compressor('linear', 'aberto')).atipica).toBe(true);
    expect(detectarCombinacaoAtipica(compressor('parafuso', 'aberto')).atipica).toBe(false);
  });

  it('é imutável', () => {
    const c = compressor('scroll', 'hermetico');
    expect(Object.isFrozen(c)).toBe(true);
    expect(() => { (c as { principio: string }).principio = 'linear'; }).toThrow(TypeError);
  });
});

describe('simulador: dispositivo de expansão', () => {
  it('VET aceita os orifícios 0X a 06, em ordem, e recusa os outros', () => {
    expect(ORIFICIOS_VET).toEqual(['0X', '00', '01', '02', '03', '04', '05', '06']);
    for (const o of ORIFICIOS_VET) expect(vet(o, EqualizationType.INTERNAL)).toMatchObject({ tipo: 'vet', orificio: o });
    expect(() => vet('07' as OrificioVET, EqualizationType.EXTERNAL)).toThrow(RangeError);
  });

  it('VET interna × externa: só a externa desenha o tubo equalizador; as duas têm bulbo e orifício', () => {
    const interna = acessoriosExpansao(vet('03', EqualizationType.INTERNAL));
    const externa = acessoriosExpansao(vet('03', EqualizationType.EXTERNAL));
    expect(interna).toMatchObject({ bulbo: true, linhaEqualizadoraExterna: false, rotuloOrificio: 'Orif. 03', motorPasso: false });
    expect(externa).toMatchObject({ bulbo: true, linhaEqualizadoraExterna: true, rotuloOrificio: 'Orif. 03' });
    expect(nomeExpansaoSimulador(vet('03', EqualizationType.INTERNAL))).toContain('interna');
    expect(nomeExpansaoSimulador(vet('03', EqualizationType.EXTERNAL))).toContain('externa');
  });

  it('capilar e orifício fixo não têm orifício trocável nem bulbo; VEE tem motor de passo e S2', () => {
    for (const e of [capilar(), orificioFixo()]) {
      expect(acessoriosExpansao(e)).toEqual({ bulbo: false, linhaEqualizadoraExterna: false, rotuloOrificio: null, motorPasso: false, sensorS2: false });
      expect(familiaExpansao(e)).toBe('capilar');
      expect(expansaoDoPerfil(e)).toBe('capilar');
    }
    expect(acessoriosExpansao(vee())).toEqual({ bulbo: false, linhaEqualizadoraExterna: false, rotuloOrificio: null, motorPasso: true, sensorS2: true });
    expect(familiaExpansao(vee())).toBe('valvula');
    expect(familiaExpansao(vet('00', EqualizationType.INTERNAL))).toBe('valvula');
  });

  it('padrão por perfil: VET com orifício 02 e equalização externa', () => {
    expect(expansaoPadrao('vet')).toEqual({ tipo: 'vet', orificio: '02', equalizacao: 'EXTERNAL' });
    expect(expansaoPadrao('vee')).toEqual({ tipo: 'vee' });
    expect(expansaoPadrao('capilar')).toEqual({ tipo: 'capilar' });
  });

  it('capilar e orifício fixo usam o circuito enxuto (sem tanque e solenoide)', () => {
    for (const e of [capilar(), orificioFixo()]) {
      const c = componentesDoCircuito(e);
      expect(c).not.toContain('tanque_liquido');
      expect(c).not.toContain('solenoide');
      expect(c).toContain('visor_liquido');
      expect(c).toContain('filtro_secador');
    }
    for (const e of [vet('02', EqualizationType.EXTERNAL), vee()]) {
      expect(componentesDoCircuito(e)).toContain('tanque_liquido');
      expect(componentesDoCircuito(e)).toContain('solenoide');
    }
  });
});

describe('simulador: os 7 cenários', () => {
  it('são 7, com o normal sem destaque e cada falha com pelo menos um destaque', () => {
    expect(CENARIOS).toHaveLength(7);
    expect(Object.keys(DIAGNOSTIC_SCENARIOS).sort()).toEqual([...CENARIOS].sort());
    expect(DIAGNOSTIC_SCENARIOS.NORMAL.destaques).toHaveLength(0);
    expect(DIAGNOSTIC_SCENARIOS.NORMAL.efeitos).toHaveLength(0);
    for (const id of CENARIOS.filter((x) => x !== 'NORMAL')) {
      expect(DIAGNOSTIC_SCENARIOS[id].destaques.length, id).toBeGreaterThan(0);
      expect(DIAGNOSTIC_SCENARIOS[id].efeitos.length, id).toBeGreaterThan(0);
    }
  });

  it('perfis térmicos coerentes', () => {
    for (const id of CENARIOS) {
      const p = DIAGNOSTIC_SCENARIOS[id].perfil;
      expect(p.inicioCondensacao, id).toBeGreaterThanOrEqual(0);
      expect(p.inicioCondensacao, id).toBeLessThan(p.fimCondensacao);
      expect(p.fimCondensacao, id).toBeLessThanOrEqual(1);
      expect(p.tituloEntradaEvaporador, id).toBeGreaterThan(0);
      expect(p.tituloEntradaEvaporador, id).toBeLessThan(1);
      expect(p.fimEvaporacao, id).toBeGreaterThan(0);
      expect(p.tituloSuccao, id).toBeLessThanOrEqual(1);
    }
  });

  it('filtro obstruído: geada no filtro e flash gas depois dele', () => {
    const c = DIAGNOSTIC_SCENARIOS.FILTRO_SECADOR_OBSTRUIDO;
    expect(c.efeitos).toEqual(expect.arrayContaining(['geada_filtro', 'flash_gas_apos_filtro']));
    expect(c.perfil.flashLinhaLiquido).toBe('apos_filtro');
    expect(c.destaques.find((d) => d.componente === 'filtro_secador')?.nivel).toBe('critico');
  });

  it('retorno de líquido: alerta crítico no compressor e geada na sucção', () => {
    const c = DIAGNOSTIC_SCENARIOS.RETORNO_DE_LIQUIDO;
    expect(c.destaques.find((d) => d.componente === 'compressor')).toMatchObject({ nivel: 'critico', secundario: false });
    expect(c.efeitos).toEqual(expect.arrayContaining(['geada_succao', 'liquido_na_succao']));
    expect(c.perfil.tituloSuccao).toBeLessThan(1);
    expect(c.perfil.fimEvaporacao).toBeGreaterThan(1);
  });

  it('condensador sujo: alerta secundário de descarga no compressor', () => {
    const c = DIAGNOSTIC_SCENARIOS.CONDENSADOR_SUJO;
    expect(c.destaques.find((d) => d.componente === 'condensador')?.nivel).toBe('critico');
    expect(c.destaques.find((d) => d.componente === 'compressor')).toMatchObject({ secundario: true });
    expect(c.efeitos).toEqual(expect.arrayContaining(['alta_pressao', 'descarga_quente']));
  });

  it('falta de gás, filtro e orifício terminam a evaporação no 1º passe; hunting oscila', () => {
    for (const id of ['FALTA_DE_GAS', 'FILTRO_SECADOR_OBSTRUIDO', 'ORIFICIO_RESTRITO'] as const) {
      expect(DIAGNOSTIC_SCENARIOS[id].perfil.fimEvaporacao, id).toBeLessThanOrEqual(1 / 3 + 1e-9);
      expect(DIAGNOSTIC_SCENARIOS[id].efeitos, id).toContain('evaporacao_termina_cedo');
    }
    expect(DIAGNOSTIC_SCENARIOS.EFEITO_HUNTING.perfil.oscilacao).not.toBeNull();
    expect(DIAGNOSTIC_SCENARIOS.FALTA_DE_GAS.perfil.flashLinhaLiquido).toBe('desde_condensador');
  });
});

describe('simulador: fluido no circuito', () => {
  it('inflamabilidade pela classe: A2L, A3 e B2L; A1 não', () => {
    expect(inflamabilidade('A1')).toBeNull();
    expect(inflamabilidade('A2L')!.texto).toContain('Levemente inflamável');
    expect(inflamabilidade('A3')!.texto).toContain('Altamente inflamável');
    expect(inflamabilidade('B2L')!.texto).toContain('tóxico');
  });

  it('R-32 (A2L) e R-290 (A3) levam o alerta no estado; R-410A não', () => {
    const r32 = estadoDoCenario('NORMAL', { fluido: 'R32', expansao: vet('02', EqualizationType.EXTERNAL) });
    const r290 = estadoDoCenario('NORMAL', { fluido: 'R290', expansao: capilar() });
    const r410 = estadoDoCenario('NORMAL', { fluido: 'R410A', expansao: capilar() });
    expect(r32.fluido.inflamabilidade?.classe).toBe('A2L');
    expect(r290.fluido.inflamabilidade?.classe).toBe('A3');
    expect(r410.fluido.inflamabilidade).toBeNull();
    expect(r32.alertas.some((a) => a.texto.includes('A2L'))).toBe(true);
    expect(r290.alertas.some((a) => a.texto.includes('A3'))).toBe(true);
    expect(r410.alertas).toHaveLength(0);
  });

  it('misturas com glide: orvalho no SH, bolha no SC, glide maior que zero', () => {
    const r407c = estadoDoCenario('NORMAL', { fluido: 'R407C', expansao: capilar() });
    const r404a = estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: capilar() });
    const r22 = estadoDoCenario('NORMAL', { fluido: 'R22', expansao: capilar() });
    expect(r407c.fluido).toMatchObject({ mistura: true, ladoSH: 'orvalho', ladoSC: 'bolha' });
    expect(r407c.fluido.glide).toBeGreaterThan(3);
    expect(r404a.fluido.glide).toBeGreaterThan(0.2);
    expect(r404a.fluido.glide).toBeLessThan(r407c.fluido.glide);
    expect(r22.fluido).toMatchObject({ mistura: false, glide: 0 });
  });

  it('compressor atípico entra nos alertas do estado', () => {
    const s = estadoDoCenario('NORMAL', { fluido: 'R410A', expansao: capilar(), compressor: compressor('linear', 'aberto') });
    expect(s.compressorAtipico.atipica).toBe(true);
    expect(s.alertas.some((a) => a.texto.startsWith('Compressor atípico'))).toBe(true);
  });

  it('estado de demonstração: sem leituras e sem destaque de peça que não existe no desenho', () => {
    const s = estadoDoCenario('FALTA_DE_GAS', { fluido: 'R410A', expansao: capilar() });
    expect(s.leituras).toBeNull();
    expect(s.destaques.map((d) => d.componente)).not.toContain('tanque_liquido');
    expect(s.destaques.map((d) => d.componente)).toContain('visor_liquido');
    const v = estadoDoCenario('FALTA_DE_GAS', { fluido: 'R410A', expansao: vet('02', EqualizationType.EXTERNAL) });
    expect(v.destaques.map((d) => d.componente)).toContain('tanque_liquido');
  });

  it('o estado é imutável até o fim', () => {
    const s = estadoDoCenario('CONDENSADOR_SUJO', { fluido: 'R32', expansao: vee() });
    for (const o of [s, s.fluido, s.compressor, s.expansao, s.acessorios, s.componentes, s.cenario, s.cenario.perfil, s.destaques, s.alertas, s.alertas[0]]) {
      expect(Object.isFrozen(o)).toBe(true);
    }
    expect(() => { (s as { regra: string }).regra = 'x'; }).toThrow(TypeError);
    expect(() => { (s.destaques as unknown[]).push(1); }).toThrow(TypeError);
  });
});
