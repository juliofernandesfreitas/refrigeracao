import { describe, expect, it } from 'vitest';
import { CENARIOS, DIAGNOSTIC_SCENARIOS, GEOMETRIA, circuitPathSampler } from '../src/core/simulador';
import { LARGURA, contem, sobrepoe } from '../src/ui/simulador/canvas/desenho';
import {
  CASCOS, RAIO_CURVA, TRECHOS_GEADA, desenharCasco, desenharGeadaTubo, desenharMarcaParado, desenharVentilador,
  faixaDoTrocador, planoGeada, planoSerpentina, sequenciaDeEstados,
} from '../src/ui/simulador/canvas/SerpentineRenderer';
import { TOKENS_CLEAN, TOKENS_ESCURO } from '../src/ui/simulador/canvas/SimulatorColorTokens';
import { criarCtxFalso } from './simulador-canvas-falso';

const S = DIAGNOSTIC_SCENARIOS;

describe('serpentinas: geometria', () => {
  it('carcaças dentro do quadrado, sem se tocar, com os 3 passes e as curvas em U dentro', () => {
    expect(sobrepoe(CASCOS.condensador, CASCOS.evaporador)).toBe(false);
    for (const tr of ['condensador', 'evaporador'] as const) {
      const c = CASCOS[tr];
      expect(c.x).toBeGreaterThan(0); expect(c.y).toBeGreaterThan(0);
      expect(c.x + c.w).toBeLessThan(1); expect(c.y + c.h).toBeLessThan(1);
      const [a, b] = faixaDoTrocador(tr);
      for (let k = 0; k <= 200; k++) {
        const p = circuitPathSampler.posicao(a + ((b - a) * k) / 200 * 0.999);
        // O tubo inteiro (com a parede) cabe na carcaça.
        expect(p.x - LARGURA.parede / 2).toBeGreaterThan(c.x);
        expect(p.x + LARGURA.parede / 2).toBeLessThan(c.x + c.w);
        expect(p.y - LARGURA.parede / 2).toBeGreaterThan(c.y);
        expect(p.y + LARGURA.parede / 2).toBeLessThan(c.y + c.h);
      }
    }
  });

  it('3 passes e 2 curvas em U com o mesmo traçado do trajeto das partículas', () => {
    for (const tr of ['condensador', 'evaporador'] as const) {
      const p = planoSerpentina(tr, S.NORMAL);
      expect(p.passes).toHaveLength(3);
      expect(p.curvas).toHaveLength(2);
      expect([...p.passes]).toEqual([...(tr === 'condensador' ? GEOMETRIA.yCondensador : GEOMETRIA.yEvaporador)]);
      p.curvas.forEach((c, i) => {
        const t = circuitPathSampler.trecho(`${tr}_curva_${i + 1}` as 'condensador_curva_1');
        const meio = circuitPathSampler.posicao((t.sInicio + t.sFim) / 2);
        expect(Math.hypot(meio.x - c.centro.x, meio.y - c.centro.y)).toBeCloseTo(RAIO_CURVA, 6);
        expect(c.lado === 'esquerda' ? meio.x < c.centro.x : meio.x > c.centro.x).toBe(true);
      });
    }
  });

  it('as curvas em U ficam fora do pacote de aletas (entre as cabeceiras)', () => {
    for (const tr of ['condensador', 'evaporador'] as const) {
      const p = planoSerpentina(tr, S.NORMAL);
      for (const c of p.curvas) {
        const xExtremo = c.lado === 'esquerda' ? c.centro.x - RAIO_CURVA : c.centro.x + RAIO_CURVA;
        expect(contem(p.aletas, { x: xExtremo, y: c.centro.y })).toBe(false);
      }
    }
  });
});

describe('serpentinas: ventiladores', () => {
  it('condensador sujo: ventilador do condensador parado com X e aletas sujas', () => {
    const p = planoSerpentina('condensador', S.CONDENSADOR_SUJO);
    expect(p.ventilador.girando).toBe(false);
    expect(p.ventilador.marcaX).toBe(true);
    expect(p.sujo).toBe(true);
    expect(p.rotulo).toContain('ventilador parado');
  });

  it('nos outros cenários os dois ventiladores giram, sem X', () => {
    for (const id of CENARIOS) {
      const ev = planoSerpentina('evaporador', S[id]);
      expect(ev.ventilador.girando).toBe(true);
      expect(ev.ventilador.marcaX).toBe(false);
      if (id === 'CONDENSADOR_SUJO') continue;
      const co = planoSerpentina('condensador', S[id]);
      expect(co.ventilador.girando).toBe(true);
      expect(co.ventilador.marcaX).toBe(false);
      expect(co.sujo).toBe(false);
    }
  });

  it('ventilador fica ao fundo, centrado no trocador e dentro da carcaça', () => {
    for (const tr of ['condensador', 'evaporador'] as const) {
      const p = planoSerpentina(tr, S.NORMAL), v = p.ventilador;
      expect(contem(p.casco, { x: v.cx - v.r * 1.1, y: v.cy - v.r * 1.1 })).toBe(true);
      expect(contem(p.casco, { x: v.cx + v.r * 1.1, y: v.cy + v.r * 1.1 })).toBe(true);
    }
  });

  it('desenho: X só no ventilador parado, na cor de alerta da zona quente', () => {
    const f = criarCtxFalso();
    desenharMarcaParado(f.ctx, 600, planoSerpentina('condensador', S.NORMAL), TOKENS_ESCURO);
    expect(f.contar('stroke')).toBe(0);
    desenharMarcaParado(f.ctx, 600, planoSerpentina('condensador', S.CONDENSADOR_SUJO), TOKENS_CLEAN);
    expect(f.atribuidos('strokeStyle')).toContain('#A21CAF');
    expect(f.atribuidos('strokeStyle')).toContain('#1E293B');
  });

  it('desenho: pás giram com o ângulo e não alocam nada além do caminho', () => {
    const f = criarCtxFalso();
    const v = planoSerpentina('evaporador', S.NORMAL).ventilador;
    desenharVentilador(f.ctx, 600, v, TOKENS_ESCURO, 0);
    const a0 = f.chamadas.filter((c) => c.m === 'ellipse').map((c) => c.a[0]);
    f.limpar();
    desenharVentilador(f.ctx, 600, v, TOKENS_ESCURO, 1);
    const a1 = f.chamadas.filter((c) => c.m === 'ellipse').map((c) => c.a[0]);
    expect(a0).toHaveLength(v.pas);
    expect(a1).not.toEqual(a0);
  });

  it('desenho: a sujeira só aparece no condensador sujo', () => {
    const limpo = criarCtxFalso(), sujo = criarCtxFalso();
    desenharCasco(limpo.ctx, 600, planoSerpentina('condensador', S.NORMAL), TOKENS_ESCURO);
    desenharCasco(sujo.ctx, 600, planoSerpentina('condensador', S.CONDENSADOR_SUJO), TOKENS_ESCURO);
    expect(limpo.contar('ellipse')).toBe(0);
    expect(sujo.contar('ellipse')).toBeGreaterThan(100);
    expect(sujo.atribuidos('fillStyle')).toContain(TOKENS_ESCURO.sujeira);
  });
});

describe('serpentinas: mudança gradual do estado físico ao longo dos passes', () => {
  it('condensador normal: vapor → condensando (título caindo aos poucos) → líquido sub-resfriado', () => {
    const seq = sequenciaDeEstados('condensador', S.NORMAL, 0, 120);
    expect(seq[0].fase).toBe('vapor_superaquecido_alta');
    expect(seq[seq.length - 1].fase).toBe('liquido_subresfriado');
    const ordem = ['vapor_superaquecido_alta', 'condensando', 'liquido_subresfriado'];
    for (let i = 1; i < seq.length; i++) {
      expect(ordem.indexOf(seq[i].fase)).toBeGreaterThanOrEqual(ordem.indexOf(seq[i - 1].fase));
      expect(seq[i].titulo).toBeLessThanOrEqual(seq[i - 1].titulo + 1e-9);
      expect(seq[i].passe).toBeGreaterThanOrEqual(seq[i - 1].passe);
      // Sem saltos: o título muda pouco de um ponto para o seguinte.
      expect(Math.abs(seq[i].titulo - seq[i - 1].titulo)).toBeLessThan(0.05);
    }
    expect(seq.filter((p) => p.fase === 'condensando').length).toBeGreaterThan(60);
    expect(new Set(seq.map((p) => p.passe))).toEqual(new Set([1, 1.5, 2, 2.5, 3]));
  });

  it('evaporador normal: mistura com título subindo até virar vapor no 3º passe', () => {
    const seq = sequenciaDeEstados('evaporador', S.NORMAL, 0, 120);
    expect(seq[0].fase).toBe('bifasico_evaporando');
    expect(seq[0].titulo).toBeGreaterThan(0.15);
    expect(seq[seq.length - 1].fase).toBe('vapor_superaquecido_baixa');
    for (let i = 1; i < seq.length; i++) expect(seq[i].titulo).toBeGreaterThanOrEqual(seq[i - 1].titulo - 1e-9);
    const primeiroVapor = seq.find((p) => p.fase === 'vapor_superaquecido_baixa')!;
    expect(primeiroVapor.passe).toBe(3);
  });

  it('falta de gás: o condensador não sub-resfria e o evaporador seca já no 1º passe', () => {
    const cond = sequenciaDeEstados('condensador', S.FALTA_DE_GAS, 0, 120);
    expect(cond.some((p) => p.fase === 'liquido_subresfriado')).toBe(false);
    const evap = sequenciaDeEstados('evaporador', S.FALTA_DE_GAS, 0, 120);
    for (const p of evap.filter((x) => x.passe >= 2)) expect(p.fase).toBe('vapor_superaquecido_baixa');
  });

  it('retorno de líquido: a mistura atravessa os 3 passes sem virar vapor', () => {
    const evap = sequenciaDeEstados('evaporador', S.RETORNO_DE_LIQUIDO, 0, 120);
    expect(evap.every((p) => p.fase === 'bifasico_evaporando')).toBe(true);
  });

  it('condensador sujo: a condensação ocupa mais do trocador que no normal', () => {
    const conta = (id: 'NORMAL' | 'CONDENSADOR_SUJO') =>
      sequenciaDeEstados('condensador', S[id], 0, 200).filter((p) => p.fase === 'condensando').length;
    expect(conta('CONDENSADOR_SUJO')).toBeGreaterThan(conta('NORMAL'));
  });

  it('hunting: a frente de evaporação anda com o tempo', () => {
    const frente = (t: number) => sequenciaDeEstados('evaporador', S.EFEITO_HUNTING, t, 200)
      .findIndex((p) => p.fase === 'vapor_superaquecido_baixa') / 200;
    const per = S.EFEITO_HUNTING.perfil.oscilacao!.periodoS;
    expect(frente(per / 4) - frente(0)).toBeCloseTo(0.25, 1);
    expect(frente(0) - frente((3 * per) / 4)).toBeCloseTo(0.25, 1);
  });
});

describe('serpentinas: geada', () => {
  it('cada cenário pede a geada certa', () => {
    expect(planoGeada(S.NORMAL.efeitos)).toEqual({ evaporadorPrimeiroPasse: false, succao: false, filtro: false });
    expect(planoGeada(S.ORIFICIO_RESTRITO.efeitos).evaporadorPrimeiroPasse).toBe(true);
    expect(planoGeada(S.RETORNO_DE_LIQUIDO.efeitos).succao).toBe(true);
    expect(planoGeada(S.FILTRO_SECADOR_OBSTRUIDO.efeitos).filtro).toBe(true);
    expect(planoGeada(S.FALTA_DE_GAS.efeitos).filtro).toBe(false);
  });

  it('a geada do evaporador cobre o 1º passe e a da sucção segue a linha de sucção', () => {
    const [x0, y0, x1, y1] = TRECHOS_GEADA.evaporadorPrimeiroPasse;
    expect(y0).toBe(GEOMETRIA.yEvaporador[0]);
    expect(y1).toBe(GEOMETRIA.yEvaporador[0]);
    expect(x0).toBeLessThanOrEqual(GEOMETRIA.xTrocadorInicio);
    expect(x1).toBe(GEOMETRIA.xTrocadorFim);
    const t = circuitPathSampler.trecho('succao');
    const ini = circuitPathSampler.posicao(t.sInicio + 1e-6);
    expect(TRECHOS_GEADA.succao[0]).toBeCloseTo(ini.x, 4);
    expect(TRECHOS_GEADA.succao[1]).toBeCloseTo(ini.y, 4);
  });

  it('geada sai igual para a mesma semente (camada em cache estável)', () => {
    const a = criarCtxFalso(), b = criarCtxFalso();
    desenharGeadaTubo(a.ctx, 600, TRECHOS_GEADA.succao, TOKENS_CLEAN, 42);
    desenharGeadaTubo(b.ctx, 600, TRECHOS_GEADA.succao, TOKENS_CLEAN, 42);
    expect(a.chamadas).toEqual(b.chamadas);
    expect(a.atribuidos('strokeStyle')).toContain(TOKENS_CLEAN.geada.cristal);
    expect(a.contar('arc')).toBeGreaterThan(50);
  });
});
