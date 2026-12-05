import { describe, expect, it } from 'vitest';
import {
  CircuitPathSampler, DIAGNOSTIC_SCENARIOS, GEOMETRIA, PIPE_SEGMENTS, circuitPathSampler as T, normalizarS,
  type ComponenteCircuito, type PipeSegment,
} from '../src/core/simulador';

const N = 4000;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const meio = (seg: PipeSegment) => { const t = T.trecho(seg); return (t.sInicio + t.sFim) / 2; };
/** s de uma fração (0..1) dentro do condensador ou do evaporador. */
function sNoTrocador(trocador: 'condensador' | 'evaporador', f: number): number {
  const a = T.trecho(`${trocador}_passe_1`).sInicio, b = T.trecho(`${trocador}_passe_3`).sFim;
  return a + f * (b - a);
}

describe('trajeto: s normalizado e casos de borda', () => {
  it('normalizarS leva qualquer número para [0, 1)', () => {
    expect(normalizarS(0)).toBe(0);
    expect(normalizarS(1)).toBe(0);
    expect(normalizarS(-0)).toBe(0);
    expect(normalizarS(0.25)).toBe(0.25);
    expect(normalizarS(-0.25)).toBeCloseTo(0.75, 12);
    expect(normalizarS(1.5)).toBeCloseTo(0.5, 12);
    expect(normalizarS(7)).toBe(0);
    expect(normalizarS(-1e-20)).toBe(0);
    expect(normalizarS(Number.NaN)).toBe(0);
    expect(normalizarS(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizarS(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('s = 0 e s = 1 são o mesmo ponto: saída do compressor, no começo da descarga', () => {
    const a = T.amostrar(0), b = T.amostrar(1);
    expect(b).toEqual(a);
    expect(a.segmento).toBe('descarga');
    expect(a.x).toBeCloseTo(GEOMETRIA.xDireita, 12);
    expect(a.y).toBeCloseTo(GEOMETRIA.yCompressor[1], 12);
    expect(a.tangente.y).toBeCloseTo(-1, 12); // descarga sobe
  });

  it('volta inteira se repete; NaN e infinito caem em s = 0', () => {
    expect(T.amostrar(-0.25)).toEqual(T.amostrar(0.75));
    expect(T.amostrar(1.5).x).toBeCloseTo(T.amostrar(0.5).x, 9);
    expect(T.amostrar(1.5).y).toBeCloseTo(T.amostrar(0.5).y, 9);
    expect(T.amostrar(Number.NaN)).toEqual(T.amostrar(0));
    expect(T.amostrar(Number.POSITIVE_INFINITY)).toEqual(T.amostrar(0));
  });

  it('logo antes de s = 1 está no fim do compressor, encostado no s = 0', () => {
    const fim = T.amostrar(1 - 1e-12);
    expect(fim.segmento).toBe('compressor');
    expect(dist(fim, T.amostrar(0))).toBeLessThan(1e-9);
  });
});

describe('trajeto: trechos', () => {
  it('cobrem [0, 1) sem buraco, na ordem do fluxo, e somam o comprimento total', () => {
    expect(T.trechos.map((t) => t.segmento)).toEqual([...PIPE_SEGMENTS]);
    expect(T.trechos[0].sInicio).toBe(0);
    expect(T.trechos[T.trechos.length - 1].sFim).toBeCloseTo(1, 12);
    for (let i = 1; i < T.trechos.length; i++) expect(T.trechos[i].sInicio).toBeCloseTo(T.trechos[i - 1].sFim, 12);
    for (const t of T.trechos) expect(t.comprimento, t.segmento).toBeGreaterThan(0);
    expect(T.trechos.reduce((a, t) => a + t.comprimento, 0)).toBeCloseTo(T.comprimentoTotal, 12);
  });

  it('condensador e evaporador têm 3 passes e 2 curvas em U cada', () => {
    for (const tr of ['condensador', 'evaporador']) {
      const segs = PIPE_SEGMENTS.filter((s) => s.startsWith(tr));
      expect(segs.filter((s) => s.includes('passe'))).toHaveLength(3);
      expect(segs.filter((s) => s.includes('curva'))).toHaveLength(2);
    }
  });

  it('o início de cada trecho pertence a ele, com fração 0', () => {
    for (const t of T.trechos) {
      const p = T.posicao(t.sInicio);
      expect(p.segmento, t.segmento).toBe(t.segmento);
      expect(p.fracaoSegmento, t.segmento).toBeCloseTo(0, 9);
      expect(T.posicao(t.sFim - 1e-9).fracaoSegmento, t.segmento).toBeGreaterThan(0.999);
    }
  });

  it('curvas em U têm o comprimento de meia volta (π·r)', () => {
    const rc = (GEOMETRIA.yCondensador[1] - GEOMETRIA.yCondensador[0]) / 2;
    expect(T.trecho('condensador_curva_1').comprimento).toBeCloseTo(Math.PI * rc, 12);
    expect(T.trecho('evaporador_curva_2').comprimento).toBeCloseTo(Math.PI * rc, 12);
  });
});

describe('trajeto: geometria', () => {
  const pontos = Array.from({ length: N }, (_, i) => T.amostrar(i / N));

  it('fica dentro do quadrado 1:1', () => {
    for (const p of pontos) {
      expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(1);
    }
  });

  it('é contínuo (inclusive na emenda s = 1 → 0) e a tangente é unitária', () => {
    const passo = T.comprimentoTotal / N;
    for (let i = 0; i < N; i++) {
      const a = pontos[i], b = pontos[(i + 1) % N];
      expect(dist(a, b), `s=${a.s}`).toBeLessThanOrEqual(passo * 1.0001 + 1e-12);
      expect(Math.hypot(a.tangente.x, a.tangente.y)).toBeCloseTo(1, 9);
    }
  });

  it('a tangente aponta para onde o fluido vai (bate com a diferença finita no meio de cada trecho)', () => {
    for (const t of T.trechos) {
      const s = (t.sInicio + t.sFim) / 2, ds = 1e-6;
      const a = T.posicao(s - ds), b = T.posicao(s + ds), p = T.posicao(s);
      const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy);
      expect((p.tangente.x * dx + p.tangente.y * dy) / n, t.segmento).toBeGreaterThan(0.9999);
    }
  });

  it('passes alternam o sentido; condensador entra pela direita e evaporador pela esquerda', () => {
    const tx = (seg: PipeSegment) => Math.round(T.posicao(meio(seg)).tangente.x);
    expect([tx('condensador_passe_1'), tx('condensador_passe_2'), tx('condensador_passe_3')]).toEqual([-1, 1, -1]);
    expect([tx('evaporador_passe_1'), tx('evaporador_passe_2'), tx('evaporador_passe_3')]).toEqual([1, -1, 1]);
    for (const seg of ['condensador_passe_1', 'condensador_passe_2', 'condensador_passe_3'] as const) {
      expect(T.posicao(meio(seg)).y).toBeLessThan(0.25);
    }
    for (const seg of ['evaporador_passe_1', 'evaporador_passe_2', 'evaporador_passe_3'] as const) {
      expect(T.posicao(meio(seg)).y).toBeGreaterThan(0.75);
    }
  });

  it('curvas em U viram 180° e ficam do lado de fora dos passes', () => {
    for (const [seg, lado] of [['condensador_curva_1', 'esq'], ['condensador_curva_2', 'dir'], ['evaporador_curva_1', 'dir'], ['evaporador_curva_2', 'esq']] as const) {
      const t = T.trecho(seg);
      const ini = T.posicao(t.sInicio + 1e-9).tangente, fim = T.posicao(t.sFim - 1e-9).tangente;
      expect(ini.x * fim.x + ini.y * fim.y, seg).toBeCloseTo(-1, 5);
      const x = T.posicao(meio(seg)).x;
      if (lado === 'esq') expect(x, seg).toBeLessThan(GEOMETRIA.xTrocadorInicio);
      else expect(x, seg).toBeGreaterThan(GEOMETRIA.xTrocadorFim);
    }
  });

  it('peças na ordem do fluxo e nos lugares do desenho', () => {
    const ordem: ComponenteCircuito[] = ['linha_descarga', 'condensador', 'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao', 'evaporador', 'linha_succao', 'compressor'];
    const ss = ordem.map((c) => T.sDoComponente(c));
    for (let i = 1; i < ss.length; i++) expect(ss[i], ordem[i]).toBeGreaterThan(ss[i - 1]);
    const filtro = T.posicao(T.sDoComponente('filtro_secador'));
    expect(filtro.x).toBeCloseTo(GEOMETRIA.xEsquerda, 9);
    expect(filtro.y).toBeCloseTo(GEOMETRIA.yFiltro, 9);
    expect(T.posicao(T.sDoComponente('expansao')).y).toBeCloseTo(GEOMETRIA.yExpansao, 9);
    expect(T.posicao(T.sDoComponente('compressor')).segmento).toBe('compressor');
  });

  it('fração no trocador: 0 na entrada, null fora', () => {
    expect(T.fracaoNoTrocador(T.trecho('condensador_passe_1').sInicio)).toEqual({ trocador: 'condensador', fracao: 0 });
    expect(T.fracaoNoTrocador(sNoTrocador('evaporador', 0.5))!.fracao).toBeCloseTo(0.5, 9);
    expect(T.fracaoNoTrocador(meio('linha_liquido'))).toBeNull();
    expect(T.fracaoNoTrocador(meio('succao'))).toBeNull();
  });

  it('é pura e imutável', () => {
    const outro = new CircuitPathSampler();
    expect(outro.comprimentoTotal).toBe(T.comprimentoTotal);
    expect(outro.amostrar(0.37, DIAGNOSTIC_SCENARIOS.EFEITO_HUNTING, 2)).toEqual(T.amostrar(0.37, DIAGNOSTIC_SCENARIOS.EFEITO_HUNTING, 2));
    const p = T.amostrar(0.37);
    expect(Object.isFrozen(p)).toBe(true);
    expect(Object.isFrozen(p.estado)).toBe(true);
    expect(Object.isFrozen(T.trechos)).toBe(true);
    expect(Object.isFrozen(T)).toBe(true);
  });
});

describe('trajeto: estado do fluido por cenário', () => {
  const N_ = DIAGNOSTIC_SCENARIOS.NORMAL;

  it('ciclo normal: vapor quente → condensa → líquido → bifásico → evapora → vapor', () => {
    expect(T.amostrar(meio('descarga')).estado).toEqual({ fase: 'vapor_superaquecido_alta', titulo: 1, pressao: 'alta' });
    expect(T.amostrar(sNoTrocador('condensador', 0.05)).estado.fase).toBe('vapor_superaquecido_alta');
    expect(T.amostrar(sNoTrocador('condensador', 0.5)).estado.fase).toBe('condensando');
    expect(T.amostrar(sNoTrocador('condensador', 0.95)).estado.fase).toBe('liquido_subresfriado');
    expect(T.amostrar(meio('linha_liquido')).estado.fase).toBe('liquido_subresfriado');
    expect(T.amostrar(meio('linha_liquido_apos_filtro')).estado.fase).toBe('liquido_subresfriado');
    expect(T.amostrar(meio('linha_bifasica')).estado).toMatchObject({ fase: 'bifasico_evaporando', pressao: 'baixa' });
    expect(T.amostrar(sNoTrocador('evaporador', 0.5)).estado.fase).toBe('bifasico_evaporando');
    expect(T.amostrar(sNoTrocador('evaporador', 0.95)).estado.fase).toBe('vapor_superaquecido_baixa');
    expect(T.amostrar(meio('succao')).estado).toEqual({ fase: 'vapor_superaquecido_baixa', titulo: 1, pressao: 'baixa' });
    expect(T.amostrar(meio('compressor')).estado).toEqual({ fase: 'comprimindo', titulo: 1, pressao: 'compressao' });
  });

  it('título cai ao longo do condensador e sobe ao longo do evaporador', () => {
    let ant = 2;
    for (let f = 0; f < 1; f += 0.01) {
      const x = T.amostrar(sNoTrocador('condensador', f), N_).estado.titulo;
      expect(x).toBeLessThanOrEqual(ant); ant = x;
    }
    ant = -1;
    for (let f = 0; f < 1; f += 0.01) {
      const x = T.amostrar(sNoTrocador('evaporador', f), N_).estado.titulo;
      expect(x).toBeGreaterThanOrEqual(ant); ant = x;
    }
  });

  it('lado de alta da descarga até a expansão; baixa da expansão até a sucção', () => {
    for (const seg of ['descarga', 'condensador_passe_2', 'linha_liquido', 'linha_liquido_apos_filtro'] as const) {
      expect(T.amostrar(meio(seg)).estado.pressao, seg).toBe('alta');
    }
    for (const seg of ['linha_bifasica', 'evaporador_curva_1', 'succao'] as const) {
      expect(T.amostrar(meio(seg)).estado.pressao, seg).toBe('baixa');
    }
  });

  it('falta de gás: bolhas desde o condensador e evaporação termina no 1º passe', () => {
    const c = DIAGNOSTIC_SCENARIOS.FALTA_DE_GAS;
    expect(T.amostrar(meio('linha_liquido'), c).estado.fase).toBe('liquido_com_flash');
    expect(T.amostrar(T.sDoComponente('visor_liquido'), c).estado.fase).toBe('liquido_com_flash');
    expect(T.amostrar(meio('evaporador_passe_2'), c).estado.fase).toBe('vapor_superaquecido_baixa');
    expect(T.amostrar(sNoTrocador('condensador', 0.99), c).estado.fase).toBe('condensando'); // sem sub-resfriamento
  });

  it('filtro obstruído: líquido denso antes do filtro, flash gas depois', () => {
    const c = DIAGNOSTIC_SCENARIOS.FILTRO_SECADOR_OBSTRUIDO;
    const sF = T.sDoComponente('filtro_secador');
    expect(T.amostrar(sF - 1e-4, c).estado.fase).toBe('liquido_subresfriado');
    expect(T.amostrar(sF + 1e-4, c).estado.fase).toBe('liquido_com_flash');
    expect(T.amostrar(meio('evaporador_passe_3'), c).estado.fase).toBe('vapor_superaquecido_baixa');
  });

  it('orifício restrito: líquido limpo até a expansão, evaporação termina cedo', () => {
    const c = DIAGNOSTIC_SCENARIOS.ORIFICIO_RESTRITO;
    expect(T.amostrar(meio('linha_liquido_apos_filtro'), c).estado.fase).toBe('liquido_subresfriado');
    expect(T.amostrar(meio('evaporador_passe_2'), c).estado.fase).toBe('vapor_superaquecido_baixa');
  });

  it('retorno de líquido: atravessa os 3 passes e chega líquido no compressor', () => {
    const c = DIAGNOSTIC_SCENARIOS.RETORNO_DE_LIQUIDO;
    expect(T.amostrar(sNoTrocador('evaporador', 0.999), c).estado.fase).toBe('bifasico_evaporando');
    expect(T.amostrar(meio('succao'), c).estado).toMatchObject({ fase: 'liquido_na_succao', titulo: c.perfil.tituloSuccao });
    expect(T.amostrar(meio('compressor'), c).estado.fase).toBe('liquido_na_succao');
  });

  it('hunting: a frente de evaporação avança e recua com o tempo', () => {
    const c = DIAGNOSTIC_SCENARIOS.EFEITO_HUNTING, per = c.perfil.oscilacao!.periodoS;
    expect(T.fimEvaporacao(c, 0)).toBeCloseTo(0.7, 9);
    expect(T.fimEvaporacao(c, per / 4)).toBeCloseTo(0.95, 9);
    expect(T.fimEvaporacao(c, (3 * per) / 4)).toBeCloseTo(0.45, 9);
    expect(T.fimEvaporacao(c, per)).toBeCloseTo(0.7, 9);
    const s = sNoTrocador('evaporador', 0.8);
    expect(T.amostrar(s, c, per / 4).estado.fase).toBe('bifasico_evaporando');
    expect(T.amostrar(s, c, (3 * per) / 4).estado.fase).toBe('vapor_superaquecido_baixa');
    expect(T.fimEvaporacao(c, Number.NaN)).toBe(T.fimEvaporacao(c, 0));
    // Sem oscilação, o tempo não muda nada.
    expect(T.amostrar(s, N_, 0)).toEqual(T.amostrar(s, N_, 123.4));
  });

  it('condensador sujo: a condensação começa mais tarde e se espalha', () => {
    const c = DIAGNOSTIC_SCENARIOS.CONDENSADOR_SUJO, s = sNoTrocador('condensador', 0.15);
    expect(T.amostrar(s, N_).estado.fase).toBe('condensando');
    expect(T.amostrar(s, c).estado.fase).toBe('vapor_superaquecido_alta');
    expect(T.amostrar(sNoTrocador('condensador', 0.88), c).estado.fase).toBe('condensando');
  });

  it('título sempre entre 0 e 1 em todos os cenários e instantes', () => {
    for (const c of Object.values(DIAGNOSTIC_SCENARIOS)) {
      for (let i = 0; i < 500; i++) {
        const x = T.amostrar(i / 500, c, i * 0.37).estado.titulo;
        expect(x, c.id).toBeGreaterThanOrEqual(0);
        expect(x, c.id).toBeLessThanOrEqual(1);
      }
    }
  });
});
