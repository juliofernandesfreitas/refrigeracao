import { describe, expect, it } from 'vitest';
import { DIAGNOSTIC_SCENARIOS, EQUIPMENT_PRESETS, circuitPathSampler, estadoDoCenario, type DiagnosticScenarioId } from '../src/core/simulador';
import {
  MedidorCadencia, MotorCanvasFrigorifico, PASSO_FISICO, aberturaVET, avancarParticulasSuave, montarTabelaTrajeto,
  suavizarParaTras,
} from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { cicloAlternativo } from '../src/ui/simulador/canvas/CompressorRenderer';
import { CARTUCHO_VET, posicaoVET } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import { criarCtxFalso, fabricaDeCamadas } from './simulador-canvas-falso';

const S = DIAGNOSTIC_SCENARIOS;
const camara = EQUIPMENT_PRESETS.camara_fria_resfriados;
const estado = (id: DiagnosticScenarioId) =>
  estadoDoCenario(id, { fluido: camara.fluidoId, expansao: camara.expansao, compressor: camara.compressor });

function motorEm(id: DiagnosticScenarioId): MotorCanvasFrigorifico {
  const m = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
  m.configurar({ estado: estado(id), acessorios: camara.acessorios, tema: 'escuro' });
  m.redimensionar(400);
  return m;
}

/** Diferença entre duas posições no circuito (dá a volta). */
const distCircular = (a: number, b: number) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };

describe('mesma velocidade física a 60 e a 120 Hz', () => {
  it('passos fixos: 1 s em quadros de 1/60 ou de 1/120 leva as partículas ao mesmo lugar', () => {
    const vel = new Float32Array(500).map((_, i) => 0.4 + 0.6 * Math.sin(i / 30) ** 2);
    const a = new Float32Array(64).map((_, i) => i / 64), b = Float32Array.from(a);
    for (let k = 0; k < 60; k++) avancarParticulasSuave(a, 1 / 60, vel);
    for (let k = 0; k < 120; k++) avancarParticulasSuave(b, 1 / 120, vel);
    for (let i = 0; i < a.length; i++) expect(distCircular(a[i], b[i])).toBeLessThan(1e-5);
    expect(Math.round(1 / 60 / PASSO_FISICO)).toBe(4);
    expect(Math.round(1 / 120 / PASSO_FISICO)).toBe(2);
  });

  for (const id of ['NORMAL', 'EFEITO_HUNTING'] as const) {
    it(`${id}: motor a 60 e a 120 quadros/s dá o mesmo tempo, partículas e abertura da VET`, () => {
      const m60 = motorEm(id), m120 = motorEm(id), ctx = criarCtxFalso(400).ctx;
      for (let k = 0; k < 120; k++) m60.quadro(ctx, 1 / 60);
      for (let k = 0; k < 240; k++) m120.quadro(ctx, 1 / 120);
      expect(m120.tempo).toBeCloseTo(m60.tempo, 6);
      expect(m120.aberturaVET).toBeCloseTo(m60.aberturaVET, 5);
      let pior = 0;
      for (let i = 0; i < m60.particulas.length; i++) pior = Math.max(pior, distCircular(m60.particulas[i], m120.particulas[i]));
      // No hunting a velocidade de cada ponto muda com o tempo, e cada taxa a lê em instantes diferentes:
      // fica uma diferença de fração de milímetro na tela, nada que se veja.
      expect(pior).toBeLessThan(id === 'NORMAL' ? 1e-4 : 2e-3);
    });
  }
});

describe('câmera lenta e pausa', () => {
  it('câmera lenta: o fluido anda ¼, o zoom continua no tempo real', () => {
    const lento = motorEm('NORMAL'), normal = motorEm('NORMAL'), ctx = criarCtxFalso(400).ctx;
    const alvo = lento.caixaDoAlvo('compressor')!;
    lento.focarCaixa(alvo);
    normal.focarCaixa(alvo);
    const esc: number[][] = [[], []];
    for (let k = 0; k < 30; k++) {
      lento.quadro(ctx, 1 / 120, 0.25);
      normal.quadro(ctx, 1 / 120, 1);
      esc[0].push(lento.vista.escala);
      esc[1].push(normal.vista.escala);
    }
    expect(lento.tempo).toBeCloseTo(normal.tempo / 4, 6);
    expect(esc[0]).toEqual(esc[1]);
    expect(lento.vista.escala).toBeGreaterThan(1.2);
  });

  it('pausa: tempo e partículas congelados; só desenha enquanto o zoom ou a repintura nítida andam', () => {
    const m = motorEm('EFEITO_HUNTING'), ctx = criarCtxFalso(400).ctx;
    for (let k = 0; k < 20; k++) m.quadro(ctx, 1 / 60);
    const t = m.tempo, p = Float32Array.from(m.particulas);
    // Assenta (a repintura nítida pós-configuração acaba) e para de desenhar
    let desenhos = 0;
    for (let k = 0; k < 60; k++) if (m.quadro(ctx, 1 / 60, 0)) desenhos++;
    expect(desenhos).toBeLessThan(60);
    expect(m.quadro(ctx, 1 / 60, 0)).toBe(false);
    expect(m.tempo).toBe(t);
    expect(Array.from(m.particulas)).toEqual(Array.from(p));
    // Zoom durante a pausa: volta a desenhar até a vista parar e sair nítida
    m.focarCaixa(m.caixaDoAlvo('compressor')!);
    expect(m.quadro(ctx, 1 / 60, 0)).toBe(true);
    let k = 0;
    while (m.quadro(ctx, 1 / 60, 0) && k < 300) k++;
    expect(k).toBeLessThan(300);
    expect(m.vista.escala).toBeGreaterThan(1.5);
    expect(m.tempo).toBe(t);
    // Retomar: anda de novo
    expect(m.quadro(ctx, 1 / 60, 1)).toBe(true);
    expect(m.tempo).toBeGreaterThan(t);
  });
});

describe('ciclo do compressor alternativo', () => {
  const N = 3600, estados = Array.from({ length: N }, (_, i) => cicloAlternativo((2 * Math.PI * i) / N));

  it('contínuo: nada salta de um décimo de grau para o outro (nem no ponto morto)', () => {
    for (let i = 0; i < N; i++) {
      const a = estados[i], b = estados[(i + 1) % N];
      for (const k of ['curso', 'pressao', 'succao', 'descarga'] as const) expect(Math.abs(a[k] - b[k])).toBeLessThan(0.03);
    }
  });

  it('sucção só na descida, descarga só na subida, nunca as duas; fechadas nos pontos mortos', () => {
    for (let i = 0; i < N; i++) {
      const e = estados[i];
      expect(e.succao === 0 || e.descarga === 0).toBe(true);
      if (i > N / 2) expect(e.succao).toBe(0);
      if (i < N / 2) expect(e.descarga).toBe(0);
    }
    expect(estados[0].curso).toBeCloseTo(1, 5);
    expect(estados[N / 2].curso).toBeCloseTo(0, 5);
    for (const i of [0, N / 2]) { expect(estados[i].succao).toBeLessThan(0.02); expect(estados[i].descarga).toBeLessThan(0.02); }
  });

  it('a sucção abre depois da reexpansão e a descarga antes do ponto morto superior', () => {
    const graus = (pred: (i: number) => boolean) => { for (let i = 0; i < N; i++) if (pred(i)) return i / 10; return -1; };
    const abreSuccao = graus((i) => estados[i].succao > 0);
    const abreDescarga = graus((i) => i > N / 2 && estados[i].descarga > 0);
    expect(abreSuccao).toBeGreaterThan(15);
    expect(abreSuccao).toBeLessThan(90);
    expect(abreDescarga).toBeGreaterThan(270);
    expect(abreDescarga).toBeLessThan(345);
    // Pressão: alta no ponto morto superior, baixa durante a sucção
    expect(estados[0].pressao).toBeCloseTo(1, 2);
    expect(estados[N / 4].pressao).toBeCloseTo(0, 2);
  });
});

describe('VET acompanhando o cenário', () => {
  it('sem oscilação a abertura é constante', () => {
    for (const t of [0, 1.3, 7.9]) expect(aberturaVET(S.NORMAL, t)).toBe(aberturaVET(S.NORMAL, 0));
    expect(aberturaVET(S.NORMAL, 0)).toBeGreaterThan(0.3);
  });

  it('hunting: abre e fecha com o período do cenário, ¼ de período adiantada da frente de evaporação', () => {
    const P = S.EFEITO_HUNTING.perfil.oscilacao!.periodoS;
    const ab = (t: number) => aberturaVET(S.EFEITO_HUNTING, t), fim = (t: number) => circuitPathSampler.fimEvaporacao(S.EFEITO_HUNTING, t);
    expect(ab(0)).toBeGreaterThan(ab(P / 2) + 0.4);
    expect(ab(P)).toBeCloseTo(ab(0), 6);
    // Máximo da abertura em t = 0; máximo da frente ¼ de período depois
    const amostras = Array.from({ length: 240 }, (_, i) => (i * P) / 240);
    const argmax = (f: (t: number) => number) => amostras.reduce((m, t) => (f(t) > f(m) ? t : m), 0);
    expect(argmax(ab)).toBeCloseTo(0, 6);
    expect(argmax(fim)).toBeCloseTo(P / 4, 1);
  });

  it('o motor expõe a abertura da VET e ela muda com o tempo no hunting', () => {
    const m = motorEm('EFEITO_HUNTING'), ctx = criarCtxFalso(400).ctx;
    const a0 = m.aberturaVET;
    for (let k = 0; k < 180; k++) m.quadro(ctx, 1 / 60);
    expect(a0).toBeGreaterThan(0);
    expect(Math.abs(m.aberturaVET - a0)).toBeGreaterThan(0.2);
  });

  it('diafragma e agulha andam juntos e só para um lado ao abrir', () => {
    let anterior = posicaoVET(CARTUCHO_VET, 0);
    for (let a = 0.05; a <= 1.0001; a += 0.05) {
      const p = posicaoVET(CARTUCHO_VET, a);
      expect(p.folga).toBeGreaterThan(anterior.folga);
      expect(p.agulha - anterior.agulha).toBeCloseTo(p.diafragma - anterior.diafragma, 9);
      anterior = p;
    }
    expect(posicaoVET(CARTUCHO_VET, 2).folga).toBe(posicaoVET(CARTUCHO_VET, 1).folga);
    expect(posicaoVET(CARTUCHO_VET, Number.NaN).folga).toBe(posicaoVET(CARTUCHO_VET, 0).folga);
  });
});

describe('trajeto e aparência das partículas', () => {
  it('trajeto das partículas com cantos arredondados: passos pequenos e normal sem virar de repente', () => {
    const tab = montarTabelaTrajeto(2400);
    let pior = 1, maiorPasso = 0;
    for (let i = 0; i < tab.n; i++) {
      const j = (i + 1) % tab.n;
      pior = Math.min(pior, tab.nx[i] * tab.nx[j] + tab.ny[i] * tab.ny[j]);
      maiorPasso = Math.max(maiorPasso, Math.hypot(tab.px[j] - tab.px[i], tab.py[j] - tab.py[i]));
    }
    expect(pior).toBeGreaterThan(0.9);
    expect(maiorPasso).toBeLessThan(0.01);
  });

  it('suavização para trás é causal: um degrau só aparece rio abaixo', () => {
    const n = 100, origem = new Float32Array(n), destino = new Float32Array(n), rascunho = new Float64Array(n + 1);
    for (let i = 50; i < 70; i++) origem[i] = 1;
    suavizarParaTras(origem, destino, 9, rascunho);
    for (let i = 0; i < 50; i++) expect(destino[i]).toBe(0);
    expect(destino[50]).toBeCloseTo(0.1, 6);
    expect(destino[59]).toBeCloseTo(1, 6);
    expect(destino[78]).toBeCloseTo(0.1, 6);
    expect(destino[79]).toBeCloseTo(0, 6);
  });
});

describe('contador de FPS', () => {
  const simular = (hz: number, segundos: number, custo: number, pausado = false) => {
    const m = new MedidorCadencia(), textos: string[] = [];
    for (let k = 0; k <= hz * segundos; k++) {
      const r = m.registrar((k * 1000) / hz, pausado ? null : custo, pausado);
      if (r) textos.push(r);
    }
    return textos;
  };

  it('mostra 60 e 120 FPS com o custo médio e o pior quadro', () => {
    expect(simular(60, 2, 2.5)[0]).toBe('60 FPS · 2,5 ms (pior 2,5)');
    expect(simular(120, 2, 1.25)[0]).toBe('120 FPS · 1,3 ms (pior 1,3)');
  });

  it('pausado mostra "Pausado"', () => {
    expect(simular(120, 2, 0, true)[0]).toBe('Pausado');
  });
});
