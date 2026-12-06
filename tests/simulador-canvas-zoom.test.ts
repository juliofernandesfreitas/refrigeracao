import { describe, expect, it } from 'vitest';
import { EQUIPMENT_PRESETS, compressor, estadoDoCenario, type DiagnosticScenarioId } from '../src/core/simulador';
import {
  ESCALA_MAX, alvoNoPonto, aproximarVista, arrastarVista, caixaDoAlvo, comZoom, distanciaVista, limitarVista,
  origemX, origemY, rotuloEscala, telaParaNormal, vistaInicial, vistaParaCaixa, zoomNoPonto, type Vista,
} from '../src/ui/simulador/canvas/ZoomSuave';
import { ESPERA_NITIDO, MotorCanvasFrigorifico, type Camada } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { CAIXA_COMPRESSOR } from '../src/ui/simulador/canvas/CompressorRenderer';
import { TOKENS_ESCURO, corDoEstadoFisico, mascaraDoEstadoFisico, paletaFluido, FASE } from '../src/ui/simulador/canvas/SimulatorColorTokens';
import type { Retangulo } from '../src/ui/simulador/canvas/desenho';
import { criarCtxFalso, type CtxFalso } from './simulador-canvas-falso';

/** Caixa vista na tela (frações do lado) para a vista. */
const naTela = (v: Vista, c: Retangulo) => ({
  x0: (c.x - origemX(v)) * v.escala, y0: (c.y - origemY(v)) * v.escala,
  x1: (c.x + c.w - origemX(v)) * v.escala, y1: (c.y + c.h - origemY(v)) * v.escala,
});

describe('contas do zoom suave', () => {
  it('vista inicial é 100% e mostra o desenho inteiro', () => {
    const v = vistaInicial();
    expect(comZoom(v)).toBe(false);
    expect(origemX(v)).toBe(0);
    expect(origemY(v)).toBe(0);
    expect(telaParaNormal(v, 0.3, 0.7)).toEqual({ x: 0.3, y: 0.7 });
    expect(rotuloEscala(v)).toBe('100%');
  });

  it('limita escala (1 a máx.) e mantém a janela dentro do desenho', () => {
    expect(limitarVista({ escala: 0.4, cx: 0.1, cy: 0.9 })).toEqual({ escala: 1, cx: 0.5, cy: 0.5 });
    const v = limitarVista({ escala: 50, cx: -1, cy: 2 });
    expect(v.escala).toBe(ESCALA_MAX);
    expect(origemX(v)).toBeCloseTo(0, 12);
    expect(origemY(v) + 1 / v.escala).toBeCloseTo(1, 12);
    expect(limitarVista({ escala: NaN, cx: NaN, cy: NaN })).toEqual(vistaInicial());
  });

  it('enquadra a peça inteira com folga; com o cartão embaixo, a peça fica acima dele', () => {
    const c = CAIXA_COMPRESSOR;
    const v = vistaParaCaixa(c);
    expect(comZoom(v)).toBe(true);
    const t = naTela(v, c);
    expect(t.x0).toBeGreaterThan(0); expect(t.y0).toBeGreaterThan(0);
    expect(t.x1).toBeLessThan(1); expect(t.y1).toBeLessThan(1);
    for (const inset of [0.2, 0.32, 0.45]) {
      const vi = vistaParaCaixa(c, { insetInferior: inset });
      const ti = naTela(vi, c);
      expect(ti.y1).toBeLessThanOrEqual(1 - inset + 1e-9);
      expect(ti.y0).toBeGreaterThanOrEqual(-1e-9);
    }
    // Peça grande demais para ampliar: fica em 100%
    expect(comZoom(vistaParaCaixa({ x: 0, y: 0, w: 1, h: 1 }))).toBe(false);
  });

  it('peça no pé do desenho: a janela pode descer além da borda para não ficar sob o cartão', () => {
    const c = { x: 0.4, y: 0.9, w: 0.1, h: 0.06 };
    const v = vistaParaCaixa(c, { insetInferior: 0.3 });
    expect(naTela(v, c).y1).toBeLessThanOrEqual(0.7 + 1e-9);
  });

  it('pinça mantém parado o ponto entre os dedos', () => {
    const v = vistaInicial();
    const antes = telaParaNormal(v, 0.7, 0.4);
    zoomNoPonto(v, 2.5, 0.7, 0.4);
    expect(v.escala).toBeCloseTo(2.5, 12);
    const depois = telaParaNormal(v, 0.7, 0.4);
    expect(depois.x).toBeCloseTo(antes.x, 12);
    expect(depois.y).toBeCloseTo(antes.y, 12);
    zoomNoPonto(v, 100, 0.5, 0.5);
    expect(v.escala).toBe(ESCALA_MAX);
    zoomNoPonto(v, 0.0001, 0.5, 0.5);
    expect(v.escala).toBe(1);
  });

  it('arrasto só vale com zoom (sem zoom o dedo rola a página)', () => {
    const v = vistaInicial();
    arrastarVista(v, 0.2, 0.1);
    expect(v).toEqual(vistaInicial());
    zoomNoPonto(v, 3, 0.5, 0.5);
    const cx = v.cx;
    arrastarVista(v, 0.1, 0);
    expect(v.cx).toBeCloseTo(cx - 0.1 / 3, 12); // o desenho acompanha o dedo
    arrastarVista(v, -10, -10);
    expect(origemX(v) + 1 / v.escala).toBeCloseTo(1, 12);
  });

  it('aproxima suavemente (sem saltos) e para exatamente na vista alvo', () => {
    const atual = vistaInicial(), alvo = vistaParaCaixa(CAIXA_COMPRESSOR);
    let dist = distanciaVista(atual, alvo), quadros = 0;
    while (aproximarVista(atual, alvo, 1 / 60)) {
      const d = distanciaVista(atual, alvo);
      expect(d).toBeLessThan(dist);
      dist = d;
      quadros++;
      expect(quadros).toBeLessThan(120);
    }
    expect(quadros).toBeGreaterThan(10); // anima: não pula de uma vez
    expect(atual).toEqual(alvo);
    expect(aproximarVista(atual, alvo, 1 / 60)).toBe(false);
  });

  it('toque: vence a menor caixa sob o dedo; fora de tudo dá null; linhas juntam várias caixas', () => {
    const alvos = [
      { id: 'linha', caixa: { x: 0, y: 0, w: 1, h: 0.1 } },
      { id: 'peca', caixa: { x: 0.4, y: 0.02, w: 0.05, h: 0.05 } },
      { id: 'linha', caixa: { x: 0.9, y: 0, w: 0.1, h: 1 } },
    ];
    expect(alvoNoPonto(alvos, { x: 0.42, y: 0.04 })).toBe('peca');
    expect(alvoNoPonto(alvos, { x: 0.2, y: 0.05 })).toBe('linha');
    expect(alvoNoPonto(alvos, { x: 0.5, y: 0.5 })).toBeNull();
    expect(caixaDoAlvo(alvos, 'linha')).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    expect(caixaDoAlvo(alvos, 'nada')).toBeNull();
  });
});

describe('estados físicos no desenho (sumário)', () => {
  it('cada estado físico tem uma fase do desenho e uma cor da paleta', () => {
    expect(mascaraDoEstadoFisico('liquido_subresfriado')).toBe(1 << FASE.LIQUIDO);
    expect(mascaraDoEstadoFisico('liquido_na_succao')).toBe(1 << FASE.LIQUIDO_SUCCAO);
    const pal = paletaFluido(TOKENS_ESCURO);
    expect(corDoEstadoFisico('vapor_superaquecido_descarga', pal)).toMatch(/^#|^rgb/);
    expect(corDoEstadoFisico('vapor_superaquecido_descarga', pal)).not.toBe(corDoEstadoFisico('vapor_superaquecido_succao', pal));
  });
});

// ── Motor com zoom ──

const camara = EQUIPMENT_PRESETS.camara_fria_resfriados;
const estado = (id: DiagnosticScenarioId, comp = camara.compressor) =>
  estadoDoCenario(id, { fluido: camara.fluidoId, expansao: camara.expansao, compressor: comp });

function montar(id: DiagnosticScenarioId = 'NORMAL', comp = camara.compressor) {
  const imagens: { lado: number; n: number }[] = [];
  const criar = (lado: number): Camada => {
    const f = criarCtxFalso(lado);
    const imagem = { lado, n: imagens.length };
    imagens.push(imagem);
    return { ctx: f.ctx, imagem: imagem as unknown as CanvasImageSource };
  };
  const motor = new MotorCanvasFrigorifico(criar);
  motor.configurar({ estado: estado(id, comp), acessorios: camara.acessorios, tema: 'escuro' });
  motor.redimensionar(600);
  return { motor, imagens };
}
const quadro = (m: MotorCanvasFrigorifico, dt = 1 / 60): CtxFalso => {
  const t = criarCtxFalso(600);
  m.quadro(t.ctx, dt);
  return t;
};
const imagensDesenhadas = (t: CtxFalso) => t.chamadas.filter((c) => c.m === 'drawImage').map((c) => (c.a[0] as { n: number }).n);

describe('motor do canvas com zoom', () => {
  it('peças tocáveis: compressor, trocadores, linhas, peças da linha e sondas, todas dentro do desenho', () => {
    const { motor } = montar();
    const ids = new Set(motor.alvos.map((a) => a.id));
    for (const id of ['compressor', 'condensador', 'evaporador', 'linha_descarga', 'linha_succao', 'linha_liquido',
      'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao', 'bulbo', 'sonda_SH', 'sonda_SC', 'sonda_PA']) {
      expect(ids.has(id), id).toBe(true);
    }
    for (const a of motor.alvos) {
      expect(a.caixa.x).toBeGreaterThanOrEqual(-0.01);
      expect(a.caixa.y).toBeGreaterThanOrEqual(-0.01);
      expect(a.caixa.x + a.caixa.w).toBeLessThanOrEqual(1.01);
      expect(a.caixa.y + a.caixa.h).toBeLessThanOrEqual(1.01);
    }
  });

  it('toque no centro de cada peça acha a própria peça', () => {
    const { motor } = montar();
    for (const id of ['compressor', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao', 'tanque_liquido']) {
      const c = motor.caixaDoAlvo(id)!;
      expect(motor.alvoEm(c.x + c.w / 2, c.y + c.h / 2), id).toBe(id);
    }
    expect(motor.alvoEm(0.5, 0.5)).toBeNull(); // meio do circuito, sem peça
  });

  it('compressor aberto: o motor elétrico de fora também é o compressor', () => {
    const { motor } = montar('NORMAL', compressor('parafuso', 'aberto'));
    const m = motor.planoCompressor.acionamento!.motor;
    expect(motor.alvoEm(m.x + m.w / 2, m.y + m.h / 2)).toBe('compressor');
  });

  it('sem zoom: a base e os 2 remendos (tubos e peças por cima de cada ventilador), sem setTransform', () => {
    const { motor, imagens } = montar();
    const t = quadro(motor);
    expect(imagensDesenhadas(t)).toEqual([2, 0, 1, 0, 1]);
    expect(t.contar('setTransform')).toBe(0);
    expect(imagens).toHaveLength(3);
  });

  it('zoom sem animação: vai direto, desenha ampliado e nítido (camadas repintadas uma vez só)', () => {
    const { motor, imagens } = montar();
    motor.semAnimacao = true;
    motor.focarCaixa(motor.caixaDoAlvo('compressor')!);
    expect(comZoom(motor.vista)).toBe(true);
    const t = quadro(motor);
    expect(t.contar('setTransform')).toBeGreaterThan(0);
    expect(imagensDesenhadas(t)[0]).toBe(5); // base ampliada
    // Só a base ampliada: os remendos dos ventiladores ficam fora da tela com o zoom no compressor
    expect(imagensDesenhadas(t)).toEqual([5]);
    expect(motor.pinturasAmpliadas).toBe(1);
    expect(imagens).toHaveLength(6);
    for (let k = 0; k < 20; k++) quadro(motor);
    expect(motor.pinturasAmpliadas).toBe(1);
    expect(motor.camadasCriadas).toBe(6);
  });

  it('zoom nítido no evaporador: o remendo do ventilador copia só o pedaço das camadas ampliadas que cai nele', () => {
    const { motor } = montar();
    motor.semAnimacao = true;
    motor.focarCaixa(motor.caixaDoAlvo('evaporador')!);
    const t = quadro(motor);
    expect(imagensDesenhadas(t)).toEqual([5, 3, 4]);
    for (const c of t.chamadas.filter((c) => c.m === 'drawImage').slice(1)) {
      const [, sx, sy, sw, sh, dx, dy, dw, dh] = c.a as number[];
      expect([sx, sy]).toEqual([dx, dy]);
      expect([sw, sh]).toEqual([dw, dh]);
      expect(sx).toBeGreaterThanOrEqual(0);
      expect(sy).toBeGreaterThanOrEqual(0);
      expect(sx + sw).toBeLessThanOrEqual(600);
      expect(sy + sh).toBeLessThanOrEqual(600);
      expect(sw * sh).toBeLessThan(600 * 600 * 0.6);
    }
  });

  it('zoom animado: estica as camadas enquanto anda e repinta nítido só quando para', () => {
    const { motor } = montar();
    motor.focarCaixa(motor.caixaDoAlvo('filtro_secador')!);
    const t0 = quadro(motor);
    expect(imagensDesenhadas(t0)[0]).toBe(2);
    expect(motor.pinturasAmpliadas).toBe(0);
    let k = 0;
    while (motor.pinturasAmpliadas === 0 && k < 200) { quadro(motor); k++; }
    expect(motor.pinturasAmpliadas).toBe(1);
    expect(k).toBeGreaterThan(Math.round(ESPERA_NITIDO * 60));
    expect(imagensDesenhadas(quadro(motor))[0]).toBe(5);
    // Volta ao 100%: as camadas normais de novo
    motor.voltarAo100();
    for (let i = 0; i < 120; i++) quadro(motor);
    expect(comZoom(motor.vista)).toBe(false);
    expect(imagensDesenhadas(quadro(motor))).toEqual([2, 0, 1, 0, 1]);
  });

  it('com o dedo na tela (pinça ou arrasto) não repinta nítido no meio do gesto', () => {
    const { motor } = montar();
    motor.gestoAtivo = true;
    motor.pincar(2, 0.5, 0.5);
    for (let k = 0; k < 60; k++) { motor.arrastar(0.001, 0); quadro(motor); }
    expect(motor.pinturasAmpliadas).toBe(0);
    motor.gestoAtivo = false;
    for (let k = 0; k < 30; k++) quadro(motor);
    expect(motor.pinturasAmpliadas).toBe(1);
  });

  it('com zoom, o toque converte a posição da tela para o desenho', () => {
    const { motor } = montar();
    motor.semAnimacao = true;
    const c = motor.caixaDoAlvo('compressor')!;
    motor.focarCaixa(c);
    const v = motor.vista;
    const fx = (c.x + c.w / 2 - origemX(v)) * v.escala, fy = (c.y + c.h / 2 - origemY(v)) * v.escala;
    expect(motor.alvoEm(fx, fy)).toBe('compressor');
    expect(motor.alvoEm(0.02, 0.02)).not.toBe('compressor');
  });

  it('moldura de foco e destaque do trecho aparecem com a cor de foco do tema', () => {
    const { motor } = montar();
    const sem = quadro(motor);
    expect(sem.atribuidos('strokeStyle')).not.toContain(TOKENS_ESCURO.foco.cor);
    motor.definirFoco(motor.caixaDoAlvo('visor_liquido'));
    expect(quadro(motor).atribuidos('strokeStyle')).toContain(TOKENS_ESCURO.foco.cor);
    motor.definirFoco(null);
    motor.definirDestaque(mascaraDoEstadoFisico('liquido_subresfriado'));
    const d = quadro(motor);
    expect(d.atribuidos('strokeStyle')).toContain(TOKENS_ESCURO.foco.halo);
    expect(d.atribuidos('strokeStyle')).toContain(TOKENS_ESCURO.foco.cor);
  });

  it('trecho de cada estado físico: líquido na linha da esquerda; líquido na sucção só no retorno de líquido', () => {
    const { motor } = montar('NORMAL');
    const liq = motor.caixaDoEstado('liquido_subresfriado')!;
    expect(liq).not.toBeNull();
    expect(liq.x).toBeLessThan(0.3);
    expect(motor.caixaDoEstado('vapor_superaquecido_descarga')!.x + 0.01).toBeGreaterThan(0.5);
    expect(motor.caixaDoEstado('liquido_na_succao')).toBeNull();
    const r = montar('RETORNO_DE_LIQUIDO').motor;
    expect(r.caixaDoEstado('liquido_na_succao')).not.toBeNull();
    expect(montar('FALTA_DE_GAS').motor.caixaDoEstado('flash_gas')).not.toBeNull();
  });

  it('compressor no quadro: partes fixas no cache, mecanismo a cada quadro', () => {
    const fab: CtxFalso[] = [];
    const motor = new MotorCanvasFrigorifico((lado) => {
      const f = criarCtxFalso(lado); fab.push(f);
      return { ctx: f.ctx, imagem: {} as CanvasImageSource };
    });
    motor.configurar({ estado: estado('RETORNO_DE_LIQUIDO', compressor('alternativo', 'aberto')), acessorios: camara.acessorios, tema: 'escuro' });
    motor.redimensionar(600);
    const t = quadro(motor);
    expect(fab[1].textos()).toEqual(expect.arrayContaining(['Compressor', 'Alternativo · aberto', 'motor elétrico']));
    expect(t.textos()).toContain('LÍQUIDO!');
    expect(t.contar('drawImage')).toBe(5);
  });
});
