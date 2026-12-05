import { describe, expect, it } from 'vitest';
import {
  CENARIOS, EQUIPMENT_PRESETS, EqualizationType, GEOMETRIA, LISTA_PRESETS, NOTA_SC_ANTES_DO_TANQUE, ORIFICIOS_VET,
  capilar, circuitPathSampler, estadoDoCenario, orificioFixo, vee, vet,
  type DiagnosticScenarioId, type PipeSegment, type PresetId,
} from '../src/core/simulador';
import { sobrepoe, type Ponto, type Retangulo } from '../src/ui/simulador/canvas/desenho';
import {
  CAIXAS, desenharBolhasVisor, desenharPecas, desenharSondas, pecaDoPlano, planoExpansao, planoLinha,
} from '../src/ui/simulador/canvas/LineComponentsRenderer';
import { CAIXA_COMPRESSOR } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { TOKENS_CLEAN, TOKENS_ESCURO, paletaFluido } from '../src/ui/simulador/canvas/SimulatorColorTokens';
import { criarCtxFalso } from './simulador-canvas-falso';

const N = 8000;
const AMOSTRAS = Array.from({ length: N }, (_, i) => circuitPathSampler.posicao((i + 0.5) / N));

/** Ponto do trajeto mais próximo: s, segmento e distância. */
function noTrajeto(p: Ponto): { s: number; segmento: PipeSegment; dist: number } {
  let melhor = 0, d = Infinity;
  AMOSTRAS.forEach((a, i) => {
    const di = Math.hypot(a.x - p.x, a.y - p.y);
    if (di < d) { d = di; melhor = i; }
  });
  return { s: AMOSTRAS[melhor].s, segmento: AMOSTRAS[melhor].segmento, dist: d };
}

const estadoDoPreset = (id: PresetId, cenario: DiagnosticScenarioId = 'NORMAL') => {
  const p = EQUIPMENT_PRESETS[id];
  return estadoDoCenario(cenario, { fluido: p.fluidoId, expansao: p.expansao, compressor: p.compressor });
};

const dentro = (r: Retangulo) => r.x >= 0 && r.y >= 0 && r.x + r.w <= 1 && r.y + r.h <= 1;

describe('dispositivo de expansão', () => {
  it('VET externa: bulbo na sucção e tubo equalizador ligado à sucção DEPOIS do bulbo', () => {
    const e = planoExpansao(vet('03', EqualizationType.EXTERNAL));
    expect(e.equalizacao).toBe('EXTERNAL');
    expect(e.bulbo).not.toBeNull();
    expect(e.equalizador).not.toBeNull();
    const eq = e.equalizador!, n = eq.length;
    const fimEq = { x: eq[n - 2], y: eq[n - 1] };
    const naSuccao = noTrajeto(fimEq);
    expect(naSuccao.segmento).toBe('succao');
    expect(naSuccao.dist).toBeLessThan(0.02);
    const bulbo = noTrajeto({ x: e.bulbo!.x + e.bulbo!.w / 2, y: e.bulbo!.y });
    expect(bulbo.segmento).toBe('succao');
    expect(naSuccao.s).toBeGreaterThan(bulbo.s);
    // Capilar do bulbo sai da cabeça e termina no bulbo
    const tb = e.tuboBulbo!;
    expect(tb[0]).toBeCloseTo(e.cabeca!.x, 6);
    expect(tb[tb.length - 1]).toBeCloseTo(e.bulbo!.y + e.bulbo!.h, 6);
    expect(e.rotulo2).toBe('equalização externa');
  });

  it('VET interna: bulbo sim, tubo equalizador não', () => {
    const e = planoExpansao(vet('02', EqualizationType.INTERNAL));
    expect(e.equalizacao).toBe('INTERNAL');
    expect(e.bulbo).not.toBeNull();
    expect(e.tuboBulbo).not.toBeNull();
    expect(e.equalizador).toBeNull();
    expect(e.rotulo2).toBe('equalização interna');
  });

  it('VET mostra o cartucho do orifício, de 0X a 06', () => {
    for (const o of ORIFICIOS_VET) {
      const e = planoExpansao(vet(o, EqualizationType.EXTERNAL));
      expect(e.cartucho).toBe(o);
      expect(e.rotulo).toContain(o);
    }
  });

  it('VEE: motor de passo e sensor S2 na sucção, sem bulbo', () => {
    const e = planoExpansao(vee());
    expect(e.motorPasso).not.toBeNull();
    expect(e.sensorS2).not.toBeNull();
    expect(e.bulbo).toBeNull();
    expect(e.equalizador).toBeNull();
    expect(e.rotuloSuccao?.texto).toBe('S2');
    expect(noTrajeto({ x: e.sensorS2!.x + e.sensorS2!.w / 2, y: e.sensorS2!.y }).segmento).toBe('succao');
  });

  it('capilar em espiral e orifício fixo (pistão) sem acessórios de válvula', () => {
    const c = planoExpansao(capilar());
    expect(c.espiral!.length).toBeGreaterThan(40);
    expect(c.corpo).toBeNull();
    expect(c.bulbo).toBeNull();
    const o = planoExpansao(orificioFixo());
    expect(o.corpo).not.toBeNull();
    expect(o.bulbo).toBeNull();
    expect(o.cartucho).toBeNull();
    for (const p of [c, o]) expect(p.caixa.y + p.caixa.h / 2).toBeCloseTo(GEOMETRIA.yExpansao, 6);
  });
});

describe('peças da linha e acessórios', () => {
  it('câmara fria: tanque, filtro, visor, solenoide, VET e pressostatos; sem acumulador e separador', () => {
    const p = planoLinha(estadoDoPreset('camara_fria_resfriados'), EQUIPMENT_PRESETS.camara_fria_resfriados.acessorios);
    const ids = p.pecas.map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao', 'pressostato_alta', 'pressostato_baixa']));
    expect(ids).not.toContain('acumulador');
    expect(ids).not.toContain('separador_oleo');
  });

  it('túnel de congelamento: todos os acessórios comerciais', () => {
    const p = planoLinha(estadoDoPreset('tunel_congelamento'), EQUIPMENT_PRESETS.tunel_congelamento.acessorios);
    expect(p.pecas).toHaveLength(9);
  });

  it('geladeira (capilar): sem tanque e sem solenoide; split (VEE) sem visor', () => {
    const g = planoLinha(estadoDoPreset('geladeira_domestica'), EQUIPMENT_PRESETS.geladeira_domestica.acessorios);
    expect(g.pecas.map((x) => x.id)).toEqual(['filtro_secador', 'expansao']);
    expect(g.nivelTanque).toBeNull();
    const s = planoLinha(estadoDoPreset('split_inverter'), EQUIPMENT_PRESETS.split_inverter.acessorios);
    expect(s.visor).toBeNull();
    expect(s.pecas.map((x) => x.id)).toContain('acumulador');
  });

  it('sem acessórios informados: segue as peças do estado e não inventa opcionais', () => {
    const p = planoLinha(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: vet('03', 'EXTERNAL') }));
    expect(p.pecas.map((x) => x.id)).toEqual(['tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao']);
  });

  it('tudo dentro do quadrado e nenhuma peça em cima de outra ou do compressor', () => {
    for (const pr of LISTA_PRESETS) {
      const p = planoLinha(estadoDoPreset(pr.id), pr.acessorios);
      const caixas = [...p.pecas.map((x) => x.caixa), CAIXA_COMPRESSOR];
      for (const c of caixas) expect(dentro(c)).toBe(true);
      for (let i = 0; i < caixas.length; i++) {
        for (let j = i + 1; j < caixas.length; j++) expect(sobrepoe(caixas[i], caixas[j])).toBe(false);
      }
    }
  });

  it('peças da linha de líquido na ordem do fluxo: tanque → filtro → visor → solenoide → expansão', () => {
    const ys = [CAIXAS.tanque, CAIXAS.filtro, CAIXAS.visor, CAIXAS.solenoideCorpo].map((r) => r.y + r.h / 2);
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeGreaterThan(ys[i - 1]);
    expect(GEOMETRIA.yExpansao).toBeGreaterThan(ys[ys.length - 1]);
  });

  it('falta de gás: tanque quase vazio e bolhas no visor; filtro obstruído: geada no filtro', () => {
    const acess = EQUIPMENT_PRESETS.camara_fria_resfriados.acessorios;
    const normal = planoLinha(estadoDoPreset('camara_fria_resfriados'), acess);
    const falta = planoLinha(estadoDoPreset('camara_fria_resfriados', 'FALTA_DE_GAS'), acess);
    const filtro = planoLinha(estadoDoPreset('camara_fria_resfriados', 'FILTRO_SECADOR_OBSTRUIDO'), acess);
    expect(falta.nivelTanque!).toBeLessThan(normal.nivelTanque!);
    expect(normal.visor!.bolhas).toBe(false);
    expect(falta.visor!.bolhas).toBe(true);
    expect(filtro.visor!.bolhas).toBe(true);
    expect(filtro.geadaFiltro).toBe(true);
    for (const id of CENARIOS) {
      if (id === 'FILTRO_SECADOR_OBSTRUIDO') continue;
      expect(planoLinha(estadoDoPreset('camara_fria_resfriados', id), acess).geadaFiltro).toBe(false);
    }
  });

  it('visor: seco (verde) por padrão, úmido (amarelo) quando pedido', () => {
    const e = estadoDoPreset('camara_fria_resfriados');
    expect(planoLinha(e).visor!.umido).toBe(false);
    expect(pecaDoPlano(planoLinha(e), 'visor_liquido')!.rotulo).toContain('seco');
    expect(planoLinha(e, null, { visorUmido: true }).visor!.umido).toBe(true);
    expect(pecaDoPlano(planoLinha(e, null, { visorUmido: true }), 'visor_liquido')!.rotulo).toContain('úmido');
  });
});

describe('pontos de sonda', () => {
  const plano = planoLinha(estadoDoPreset('camara_fria_resfriados'), EQUIPMENT_PRESETS.camara_fria_resfriados.acessorios);
  const sonda = (id: string) => plano.sondas.find((s) => s.id === id)!;

  it('todos os contatos encostam no tubo', () => {
    for (const s of plano.sondas) for (const c of s.contatos) expect(noTrajeto(c).dist).toBeLessThan(0.002);
  });

  it('SC fica ANTES do tanque de líquido (saída do condensador)', () => {
    const sc = noTrajeto(sonda('SC').contatos[0]);
    expect(sc.segmento).toBe('linha_liquido');
    const fimCondensador = circuitPathSampler.trecho('condensador_passe_3').sFim;
    const topoTanque = noTrajeto({ x: GEOMETRIA.xEsquerda, y: CAIXAS.tanque.y });
    expect(sc.s).toBeGreaterThan(fimCondensador);
    expect(sc.s).toBeLessThan(topoTanque.s);
    expect(sc.s).toBeLessThan(circuitPathSampler.sDoComponente('tanque_liquido'));
    expect(sonda('SC').descricao).toBe(NOTA_SC_ANTES_DO_TANQUE);
  });

  it('ΔT do filtro: uma sonda na entrada e outra na saída', () => {
    const [ent, sai] = sonda('DT').contatos.map(noTrajeto);
    const sFiltro = circuitPathSampler.sDoComponente('filtro_secador');
    expect(ent.s).toBeLessThan(sFiltro);
    expect(sai.s).toBeGreaterThan(sFiltro);
    expect(sonda('DT').contatos[0].y).toBeLessThan(CAIXAS.filtro.y);
    expect(sonda('DT').contatos[1].y).toBeGreaterThan(CAIXAS.filtro.y + CAIXAS.filtro.h);
  });

  it('SH e pressão de baixa na sucção; pressão de alta na descarga', () => {
    expect(noTrajeto(sonda('SH').contatos[0]).segmento).toBe('succao');
    expect(noTrajeto(sonda('PB').contatos[0]).segmento).toBe('succao');
    expect(noTrajeto(sonda('PA').contatos[0]).segmento).toBe('descarga');
  });

  it('sem filtro, sem sonda de ΔT', () => {
    const e = estadoDoCenario('NORMAL', { fluido: 'R32', expansao: vee() });
    const semFiltro = planoLinha(e, { ...EQUIPMENT_PRESETS.split_inverter.acessorios, filtroSecador: false });
    expect(semFiltro.sondas.some((s) => s.id === 'DT')).toBe(false);
  });

  it('etiquetas das sondas dentro do quadrado e fora das peças', () => {
    const tun = planoLinha(estadoDoPreset('tunel_congelamento'), EQUIPMENT_PRESETS.tunel_congelamento.acessorios);
    for (const s of tun.sondas) {
      const larg = 0.024 + 0.015 * s.texto.length;
      const etq = { x: s.etiqueta.x - larg / 2, y: s.etiqueta.y - 0.021, w: larg, h: 0.042 };
      expect(dentro(etq)).toBe(true);
      for (const p of tun.pecas) expect(sobrepoe(etq, p.caixa)).toBe(false);
      expect(sobrepoe(etq, CAIXA_COMPRESSOR)).toBe(false);
    }
  });
});

describe('desenho das peças', () => {
  const pal = paletaFluido(TOKENS_ESCURO);

  it('VET externa escreve o número do cartucho e desenha o equalizador; a interna marca a passagem interna', () => {
    const ext = criarCtxFalso();
    desenharPecas(ext.ctx, 600, planoLinha(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: vet('0X', 'EXTERNAL') })), TOKENS_ESCURO, pal);
    expect(ext.textos()).toContain('0X');
    const int = criarCtxFalso();
    desenharPecas(int.ctx, 600, planoLinha(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: vet('06', 'INTERNAL') })), TOKENS_ESCURO, pal);
    expect(int.textos()).toContain('06');
    // A externa tem um tubo fino a mais (equalizador) que a interna.
    expect(ext.contar('lineTo')).toBeGreaterThan(int.contar('lineTo'));
  });

  it('VEE escreve "M" no motor de passo e usa a cor do sinal elétrico para o fio do S2', () => {
    const f = criarCtxFalso();
    desenharPecas(f.ctx, 600, planoLinha(estadoDoCenario('NORMAL', { fluido: 'R32', expansao: vee() })), TOKENS_CLEAN, paletaFluido(TOKENS_CLEAN));
    expect(f.textos()).toContain('M');
    expect(f.textos()).toContain('S2');
    expect(f.atribuidos('strokeStyle')).toContain(TOKENS_CLEAN.sinalEletrico);
    expect(f.contar('setLineDash')).toBeGreaterThan(0);
  });

  it('sondas escrevem SC, SH, ΔT, Alta e Baixa', () => {
    const f = criarCtxFalso();
    desenharSondas(f.ctx, 600, planoLinha(estadoDoPreset('camara_fria_resfriados')), TOKENS_ESCURO);
    expect(f.textos().sort()).toEqual(['Alta', 'Baixa', 'SC', 'SH', 'ΔT'].sort());
  });

  it('bolhas no visor só quando há flash gas', () => {
    const acess = EQUIPMENT_PRESETS.camara_fria_resfriados.acessorios;
    const com = criarCtxFalso(), sem = criarCtxFalso();
    desenharBolhasVisor(com.ctx, 600, planoLinha(estadoDoPreset('camara_fria_resfriados', 'FALTA_DE_GAS'), acess), TOKENS_ESCURO, 1.2);
    desenharBolhasVisor(sem.ctx, 600, planoLinha(estadoDoPreset('camara_fria_resfriados'), acess), TOKENS_ESCURO, 1.2);
    expect(com.contar('arc')).toBeGreaterThan(3);
    expect(sem.chamadas).toHaveLength(0);
  });

  it('filtro obstruído recebe geada na carcaça', () => {
    const acess = EQUIPMENT_PRESETS.camara_fria_resfriados.acessorios;
    const f = criarCtxFalso();
    desenharPecas(f.ctx, 600, planoLinha(estadoDoPreset('camara_fria_resfriados', 'FILTRO_SECADOR_OBSTRUIDO'), acess), TOKENS_ESCURO, pal);
    expect(f.atribuidos('strokeStyle')).toContain(TOKENS_ESCURO.geada.cristal);
    const n = criarCtxFalso();
    desenharPecas(n.ctx, 600, planoLinha(estadoDoPreset('camara_fria_resfriados'), acess), TOKENS_ESCURO, pal);
    expect(n.atribuidos('strokeStyle')).not.toContain(TOKENS_ESCURO.geada.cristal);
  });
});
