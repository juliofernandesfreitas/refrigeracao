import { describe, expect, it } from 'vitest';
import {
  CENARIOS, DIAGNOSTIC_SCENARIOS, EQUIPMENT_PRESETS, PIPE_SEGMENTS, circuitPathSampler, estadoDoCenario,
  type DiagnosticScenarioId,
} from '../src/core/simulador';
import {
  CAIXA_COMPRESSOR, MotorCanvasFrigorifico, PREVIEWS_REFRIGERATION_CANVAS, SEG_COMPRESSOR, TROCADOR,
  atualizarFrenteEvaporacao, avancarParticulas, caixasDoComponente, fatorVelocidade, montarAlertas,
  montarTabelaTrajeto, preencherEstados,
} from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import { FASE, TOKENS_CLEAN, TOKENS_ESCURO, codigoFase } from '../src/ui/simulador/canvas/SimulatorColorTokens';
import { criarCtxFalso, fabricaDeCamadas } from './simulador-canvas-falso';

const S = DIAGNOSTIC_SCENARIOS;
const TAB = montarTabelaTrajeto(1200);
const camara = EQUIPMENT_PRESETS.camara_fria_resfriados;
const estado = (id: DiagnosticScenarioId, preset = camara) =>
  estadoDoCenario(id, { fluido: preset.fluidoId, expansao: preset.expansao, compressor: preset.compressor });

describe('tabela do trajeto (Float32Array)', () => {
  it('bate com o CircuitPathSampler ponto a ponto', () => {
    for (let i = 0; i < TAB.n; i += 7) {
      const s = (i + 0.5) / TAB.n, p = circuitPathSampler.posicao(s);
      expect(TAB.x[i]).toBeCloseTo(p.x, 5);
      expect(TAB.y[i]).toBeCloseTo(p.y, 5);
      expect(TAB.tx[i]).toBeCloseTo(p.tangente.x, 5);
      expect(PIPE_SEGMENTS[TAB.segmento[i]]).toBe(p.segmento);
      const tr = circuitPathSampler.fracaoNoTrocador(s);
      expect(TAB.trocador[i]).toBe(tr ? (tr.trocador === 'condensador' ? TROCADOR.CONDENSADOR : TROCADOR.EVAPORADOR) : TROCADOR.NENHUM);
      if (tr) expect(TAB.fracaoTrocador[i]).toBeCloseTo(tr.fracao, 5);
    }
    expect(TAB.x).toBeInstanceOf(Float32Array);
    expect(TAB.segmento.includes(SEG_COMPRESSOR)).toBe(true);
  });

  it('estado físico de cada ponto igual ao do sampler, em todos os cenários', () => {
    const fase = new Uint8Array(TAB.n), titulo = new Float32Array(TAB.n);
    for (const id of CENARIOS) {
      preencherEstados(TAB, S[id], 0, fase, titulo);
      for (let i = 0; i < TAB.n; i += 5) {
        const e = circuitPathSampler.amostrar((i + 0.5) / TAB.n, S[id], 0).estado;
        expect(fase[i]).toBe(codigoFase(e.fase));
        expect(titulo[i]).toBeCloseTo(e.titulo, 5);
      }
    }
  });

  it('hunting: a frente refeita a cada quadro (sem alocar) dá o mesmo que o sampler', () => {
    const fase = new Uint8Array(TAB.n), titulo = new Float32Array(TAB.n);
    preencherEstados(TAB, S.EFEITO_HUNTING, 0, fase, titulo);
    for (const t of [0.7, 1.5, 2.9, 4.4]) {
      atualizarFrenteEvaporacao(TAB, S.EFEITO_HUNTING, t, fase, titulo);
      const fim = circuitPathSampler.fimEvaporacao(S.EFEITO_HUNTING, t);
      for (let i = 0; i < TAB.n; i++) {
        if (TAB.trocador[i] !== TROCADOR.EVAPORADOR || Math.abs(TAB.fracaoTrocador[i] - fim) < 1e-4) continue;
        const e = circuitPathSampler.amostrar((i + 0.5) / TAB.n, S.EFEITO_HUNTING, t).estado;
        expect(fase[i]).toBe(codigoFase(e.fase));
        expect(titulo[i]).toBeCloseTo(e.titulo, 4);
      }
    }
  });
});

describe('partículas', () => {
  it('vapor anda mais rápido que líquido; ninguém para', () => {
    expect(fatorVelocidade(FASE.VAPOR_ALTA, 1)).toBeGreaterThan(fatorVelocidade(FASE.LIQUIDO, 0));
    expect(fatorVelocidade(FASE.VAPOR_BAIXA, 1)).toBeGreaterThan(fatorVelocidade(FASE.EVAPORANDO, 0.2));
    expect(fatorVelocidade(FASE.CONDENSANDO, 1)).toBeGreaterThan(fatorVelocidade(FASE.CONDENSANDO, 0));
    for (let f = 0; f < 8; f++) for (const x of [0, 0.5, 1]) expect(fatorVelocidade(f, x)).toBeGreaterThan(0.3);
  });

  it('avançam no mesmo Float32Array e continuam em [0, 1)', () => {
    const fase = new Uint8Array(TAB.n), titulo = new Float32Array(TAB.n);
    preencherEstados(TAB, S.NORMAL, 0, fase, titulo);
    const p = new Float32Array(50).map((_, i) => i / 50);
    const antes = Array.from(p);
    for (let k = 0; k < 500; k++) avancarParticulas(p, 1 / 30, TAB, fase, titulo);
    expect(Array.from(p)).not.toEqual(antes);
    for (const s of p) { expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(1); }
  });

  it('juntam-se onde há líquido (mais densas na linha de líquido que na descarga)', () => {
    const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
    motor.configurar({ estado: estado('NORMAL'), tema: 'escuro' });
    const densidade = (seg: string) => {
      const t = circuitPathSampler.trecho(seg as 'descarga');
      const dentro = Array.from(motor.particulas).filter((s) => s >= t.sInicio && s < t.sFim).length;
      return dentro / (t.sFim - t.sInicio);
    };
    expect(densidade('linha_liquido_apos_filtro')).toBeGreaterThan(1.8 * densidade('descarga'));
  });
});

describe('motor do canvas', () => {
  it('desenha um quadro completo: base em cache, ventiladores nos remendos, partículas e alertas', () => {
    const fab = fabricaDeCamadas();
    const motor = new MotorCanvasFrigorifico(fab.criar);
    motor.configurar({ estado: estado('FALTA_DE_GAS'), acessorios: camara.acessorios, tema: 'escuro' });
    motor.redimensionar(600);
    const tela = criarCtxFalso(600);
    motor.quadro(tela.ctx, 1 / 60);
    // 1ª chamada: a base opaca inteira (fundo + tubos + peças); depois 2 remendos (os 2 ventiladores girando)
    expect(tela.chamadas[0].m).toBe('drawImage');
    expect(tela.contar('drawImage')).toBe(1 + 2 * 2);
    expect(tela.contar('clip')).toBe(3); // 2 remendos + a janela do visor (bolhas)
    expect(tela.contar('bezierCurveTo')).toBe(10); // 5 pás × 2 ventiladores
    // Partículas: uma elipse cada, mas poucos preenchimentos (um por cor)
    expect(tela.contar('ellipse')).toBeGreaterThan(motor.particulas.length * 0.5);
    expect(tela.atribuidos('strokeStyle')).toContain('#D9FF00'); // tanque e visor (zona quente)
    expect(tela.atribuidos('strokeStyle')).toContain('#EF4444'); // evaporador (zona fria)
    // Camada da frente: compressor reservado, rótulos e sondas
    const pecas = fab.criadas[1];
    expect(pecas.textos()).toEqual(expect.arrayContaining(['Compressor', 'Condensador', 'Evaporador', 'SC', 'SH', 'ΔT', '03']));
    // A base começa pelo fundo do tema
    expect(fab.criadas[2].chamadas.find((c) => c.m === '=fillStyle')!.a[0]).toBe('#000000');
  });

  it('partículas: poucas chamadas de preenchimento por quadro, qualquer que seja o número de partículas', () => {
    const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
    motor.configurar({ estado: estado('FALTA_DE_GAS'), acessorios: camara.acessorios, tema: 'escuro' });
    motor.redimensionar(600);
    const tela = criarCtxFalso(600);
    motor.quadro(tela.ctx, 1 / 60);
    expect(tela.contar('fill')).toBeLessThan(motor.particulas.length / 4);
    expect(tela.contar('stroke')).toBeLessThan(motor.particulas.length / 4);
  });

  it('cache: as camadas só são refeitas quando muda tamanho, tema, circuito ou a fonte', () => {
    const fab = fabricaDeCamadas();
    const motor = new MotorCanvasFrigorifico(fab.criar);
    const tela = criarCtxFalso(600).ctx;
    const cfg = { estado: estado('NORMAL'), acessorios: camara.acessorios, tema: 'escuro' as const };
    motor.configurar(cfg);
    motor.redimensionar(600);
    // 3 camadas por vez: tubos, peças e a base (as duas juntas sobre o fundo)
    for (let k = 0; k < 30; k++) motor.quadro(tela, 1 / 60);
    expect(motor.camadasCriadas).toBe(3);
    motor.configurar({ ...cfg }); // mesma configuração
    motor.quadro(tela, 1 / 60);
    expect(motor.camadasCriadas).toBe(3);
    motor.configurar({ ...cfg, tema: 'clean' });
    motor.quadro(tela, 1 / 60);
    expect(motor.camadasCriadas).toBe(6);
    motor.redimensionar(900);
    motor.quadro(tela, 1 / 60);
    expect(motor.camadasCriadas).toBe(9);
    motor.invalidar();
    motor.quadro(tela, 1 / 60);
    expect(motor.camadasCriadas).toBe(12);
    motor.configurar({ ...cfg, tema: 'clean', estado: estado('FILTRO_SECADOR_OBSTRUIDO') });
    motor.quadro(tela, 1 / 60);
    expect(motor.camadasCriadas).toBe(15);
  });

  it('o quadro reaproveita os mesmos arrays (nada novo por quadro)', () => {
    const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
    const p = motor.particulas, f = motor.fase, t = motor.titulo;
    motor.configurar({ estado: estado('EFEITO_HUNTING'), tema: 'clean' });
    motor.redimensionar(500);
    const tela = criarCtxFalso(500).ctx;
    for (let k = 0; k < 20; k++) motor.quadro(tela, 1 / 60);
    motor.configurar({ estado: estado('NORMAL'), tema: 'clean' });
    motor.quadro(tela, 1 / 60);
    expect(motor.particulas).toBe(p);
    expect(motor.fase).toBe(f);
    expect(motor.titulo).toBe(t);
  });

  it('sem hunting o fluido vem pronto da camada; com hunting só o evaporador é repintado a cada quadro', () => {
    const conta = (id: DiagnosticScenarioId) => {
      const fab = fabricaDeCamadas();
      const motor = new MotorCanvasFrigorifico(fab.criar);
      motor.configurar({ estado: estado(id), tema: 'escuro' });
      motor.redimensionar(600);
      const tela = criarCtxFalso(600);
      motor.quadro(tela.ctx, 1 / 60);
      return { quadro: tela.contar('lineTo'), camada: fab.criadas[0].contar('lineTo'), motor };
    };
    const normal = conta('NORMAL'), hunting = conta('EFEITO_HUNTING');
    // Pontos do evaporador: saem da camada e entram no quadro
    const nEvap = Array.from(normal.motor.tabela.trocador).filter((t) => t === TROCADOR.EVAPORADOR).length;
    expect(normal.camada - hunting.camada).toBeGreaterThan(nEvap * 0.9);
    expect(hunting.quadro - normal.quadro).toBeGreaterThan(nEvap * 0.9);
    expect(hunting.quadro - normal.quadro).toBeLessThan(nEvap * 1.2);
    // O remendo do hunting cobre o evaporador inteiro (com o ventilador dele)
    const evap = hunting.motor.regioesDinamicas.find((r) => r.w > 0.4)!;
    expect(evap.y).toBeGreaterThan(0.6);
    expect(normal.motor.regioesDinamicas.every((r) => r.w < 0.2)).toBe(true);
  });

  it('o tracejado dos alertas anda com o tempo', () => {
    const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
    motor.configurar({ estado: estado('FILTRO_SECADOR_OBSTRUIDO'), tema: 'escuro' });
    motor.redimensionar(600);
    const a = criarCtxFalso(600), b = criarCtxFalso(600);
    motor.quadro(a.ctx, 0.05);
    motor.quadro(b.ctx, 0.05);
    expect(a.atribuidos('lineDashOffset')[0]).not.toBe(b.atribuidos('lineDashOffset')[0]);
  });

  it('sem tamanho ou sem configuração, não desenha nada', () => {
    const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
    const tela = criarCtxFalso(600);
    motor.quadro(tela.ctx, 0.016);
    motor.configurar({ estado: estado('NORMAL'), tema: 'escuro' });
    motor.quadro(tela.ctx, 0.016);
    expect(tela.chamadas).toHaveLength(0);
  });
});

describe('alertas por zona térmica e tema', () => {
  it('falta de gás: tanque e visor (quentes) em limão, evaporador (frio) em vermelho no escuro', () => {
    const e = estado('FALTA_DE_GAS');
    const al = montarAlertas(e, planoLinha(e, camara.acessorios), TOKENS_ESCURO);
    const cor = Object.fromEntries(al.map((a) => [a.componente, a.cor]));
    expect(cor).toEqual({ tanque_liquido: '#D9FF00', visor_liquido: '#D9FF00', evaporador: '#EF4444' });
    expect(al.every((a) => a.borda === null)).toBe(true);
  });

  it('Clean: magenta na zona quente, âmbar na fria, sempre com borda escura', () => {
    const e = estado('RETORNO_DE_LIQUIDO');
    const al = montarAlertas(e, planoLinha(e, camara.acessorios), TOKENS_CLEAN);
    for (const a of al) {
      expect(a.borda).toBe('#1E293B');
      expect(a.cor).toBe(a.zona === 'quente' ? '#A21CAF' : '#F59E0B');
    }
    // Retorno de líquido: compressor gelado conta como zona fria
    expect(al.find((a) => a.componente === 'compressor')!.zona).toBe('fria');
    expect(al.find((a) => a.componente === 'linha_succao')!.nivel).toBe('critico');
  });

  it('condensador sujo: condensador crítico e descarga no compressor como alerta secundário (mais fino)', () => {
    const e = estado('CONDENSADOR_SUJO');
    const al = montarAlertas(e, planoLinha(e), TOKENS_ESCURO);
    const cond = al.find((a) => a.componente === 'condensador')!, comp = al.find((a) => a.componente === 'compressor')!;
    expect(cond.nivel).toBe('critico');
    expect(comp.secundario).toBe(true);
    expect(comp.zona).toBe('quente');
    expect(comp.largura).toBeLessThan(cond.largura);
  });

  it('peça que não aparece no desenho não ganha alerta (split sem visor nem tanque)', () => {
    const split = EQUIPMENT_PRESETS.split_inverter;
    const e = estado('FALTA_DE_GAS', split);
    const al = montarAlertas(e, planoLinha(e, split.acessorios), TOKENS_ESCURO);
    expect(al.map((a) => a.componente)).toEqual(['evaporador']);
  });

  it('contornos de destaque dentro do quadrado para todas as peças', () => {
    const e = estado('NORMAL');
    const linha = planoLinha(e, EQUIPMENT_PRESETS.tunel_congelamento.acessorios);
    for (const c of ['compressor', 'linha_descarga', 'condensador', 'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao', 'evaporador', 'linha_succao'] as const) {
      const cx = caixasDoComponente(c, linha);
      expect(cx.length).toBeGreaterThan(0);
      for (const r of cx) {
        expect(r.x).toBeGreaterThanOrEqual(0); expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(1); expect(r.y + r.h).toBeLessThanOrEqual(1);
      }
    }
    expect(caixasDoComponente('compressor', linha)[0].w).toBeGreaterThan(CAIXA_COMPRESSOR.w);
  });
});

describe('prévias (equivalente aos @Preview)', () => {
  it('6 prévias: Escuro e Clean × Normal, Falta de gás e Filtro obstruído', () => {
    expect(PREVIEWS_REFRIGERATION_CANVAS).toHaveLength(6);
    const pares = PREVIEWS_REFRIGERATION_CANVAS.map((p) => `${p.tema}/${p.estado.cenario.id}`);
    expect(new Set(pares)).toEqual(new Set([
      'escuro/NORMAL', 'escuro/FALTA_DE_GAS', 'escuro/FILTRO_SECADOR_OBSTRUIDO',
      'clean/NORMAL', 'clean/FALTA_DE_GAS', 'clean/FILTRO_SECADOR_OBSTRUIDO',
    ]));
    expect(new Set(PREVIEWS_REFRIGERATION_CANVAS.map((p) => p.id)).size).toBe(6);
  });

  it('cada prévia desenha sem erro, no fundo do seu tema', () => {
    for (const p of PREVIEWS_REFRIGERATION_CANVAS) {
      const motor = new MotorCanvasFrigorifico(fabricaDeCamadas().criar);
      motor.configurar({ estado: p.estado, acessorios: p.acessorios, tema: p.tema });
      motor.redimensionar(720);
      const tela = criarCtxFalso(720);
      const fab = fabricaDeCamadas();
      const m2 = new MotorCanvasFrigorifico(fab.criar);
      m2.configurar({ estado: p.estado, acessorios: p.acessorios, tema: p.tema });
      m2.redimensionar(720);
      expect(() => { for (let k = 0; k < 10; k++) { motor.quadro(tela.ctx, 1 / 60); m2.quadro(tela.ctx, 1 / 60); } }).not.toThrow();
      expect(fab.criadas[2].chamadas.find((c) => c.m === '=fillStyle')!.a[0]).toBe(p.tema === 'escuro' ? TOKENS_ESCURO.fundo : TOKENS_CLEAN.fundo);
    }
  });
});
