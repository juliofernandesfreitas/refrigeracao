import { beforeAll, describe, expect, it } from 'vitest';
import { CENARIOS, EQUIPMENT_PRESETS, circuitPathSampler, compressor, type DiagnosticScenarioId } from '../src/core/simulador';
import { circuitoDoExplorador, estadoInicialSimulador, montagemDaTelaCheia, reduzirSimulador, type EstadoSimulador } from '../src/ui/simulador/SimulatorViewModel';
import {
  CONEXAO, CORPO, MUNDO, PECAS, TRACADO_HERMETICO, TRACADO_SEMI, sNoTrecho, sondasDe, trechoEm,
} from '../src/ui/simulador/escala/arranjoEscala';
import { MEDIDAS, temEscala } from '../src/ui/simulador/escala/medidas';
import { BIELA, RAIO, Relogio, VOLTA, pino } from '../src/ui/simulador/escala/mtz80/cinematica';
import { TelaEscala, type EscolhaCompressor } from '../src/ui/simulador/escala/telaEscala';
import { medirTelaDeitada } from '../src/ui/simulador/escala/telaDeitada';
import {
  ZOOM_MAX, aproximarVistaMm, dedoNaTela, escalaBase, pincarVistaMm, telaParaMundo, vistaDaCaixa, vistaInteira,
} from '../src/ui/simulador/escala/vistaEscala';
import type { ImagensCena } from '../src/ui/simulador/escala/imagens';
import PARAMETROS_JSON from '../modelagem/parametros.json';
import { criarCtxFalso } from './simulador-canvas-falso';

const camara = EQUIPMENT_PRESETS.camara_fria_resfriados;
const vm = (cenario: DiagnosticScenarioId = 'NORMAL'): EstadoSimulador => (
  reduzirSimulador(reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: 'camara_fria_resfriados' }), { tipo: 'cenario', valor: cenario })
);

function config(cenario: DiagnosticScenarioId, escolha: EscolhaCompressor) {
  const e = vm(cenario);
  return {
    acessorios: camara.acessorios, compressor: escolha,
    estado: circuitoDoExplorador(escolha === 'hermetico' ? { ...e, compressor: compressor('alternativo', 'hermetico') } : e),
  };
}

const PARAMETROS = ((PARAMETROS_JSON as { parametros?: unknown }).parametros ?? PARAMETROS_JSON) as Record<'r' | 'L' | 'curso', { valor: number }>;

const imagens = new Proxy({}, { get: (_, k) => ({ nome: String(k) }) }) as unknown as ImagensCena;

function tela(cenario: DiagnosticScenarioId = 'NORMAL', escolha: EscolhaCompressor = 'hermetico', w = 1782, h = 822) {
  const t = new TelaEscala(imagens, () => ({ ctx: criarCtxFalso().ctx, imagem: {} as CanvasImageSource }));
  t.configurar(config(cenario, escolha));
  t.redimensionar(w, h, 2);
  return t;
}

beforeAll(() => {
  (globalThis as { Path2D?: unknown }).Path2D ??= class { moveTo() {} lineTo() {} arc() {} closePath() {} };
});

describe('tela cheia: qual montagem abre', () => {
  // Montagem do vídeo do proprietário: ele abria em Vulkan e via o desenho antigo, sem aviso.
  const doVideo = [
    { tipo: 'principio', valor: 'scroll' }, { tipo: 'orificio', valor: '05' }, { tipo: 'cenario', valor: 'FALTA_DE_GAS' },
  ] as const;
  const personalizada = doVideo.reduce<EstadoSimulador>((s, a) => reduzirSimulador(s, a), vm());

  it('montagem sem medidas abre a câmara fria em escala, com o mesmo cenário, sem mexer na montagem', () => {
    expect(personalizada.presetId).toBeNull();
    expect(temEscala(personalizada)).toBe(false);
    const antes = JSON.stringify(personalizada);
    const t = montagemDaTelaCheia(personalizada, 'escala');
    expect(temEscala(t)).toBe(true);
    expect(t.presetId).toBe('camara_fria_resfriados');
    expect(t.cenario).toBe('FALTA_DE_GAS');
    expect(JSON.stringify(personalizada)).toBe(antes);
  });

  it('a própria montagem continua disponível, sem escala', () => {
    expect(montagemDaTelaCheia(personalizada, 'minha')).toBe(personalizada);
  });

  it('montagem que já tem medidas não é trocada', () => {
    const comMedidas = reduzirSimulador(vm(), { tipo: 'orificio', valor: '03' });
    expect(montagemDaTelaCheia(comMedidas, 'escala')).toBe(comMedidas);
  });
});

describe('tela em escala: tamanhos', () => {
  it('cada equipamento é desenhado com a medida da tabela, na mesma escala', () => {
    const pares = [
      [CORPO.hermetico, MEDIDAS.compressorHermetico], [CORPO.condensador, MEDIDAS.condensador], [CORPO.evaporador, MEDIDAS.evaporador],
      [CORPO.tanque, MEDIDAS.tanque], [CORPO.semi, MEDIDAS.compressorSemiHermetico],
    ] as const;
    for (const [c, m] of pares) { expect(c.w).toBeCloseTo(m.largura, 6); expect(c.h).toBeCloseTo(m.altura, 6); }
    expect(CORPO.evaporador.w).toBeGreaterThan(8 * CORPO.hermetico.w);
  });

  it('nada fica fora do desenho', () => {
    for (const c of [...Object.values(CORPO), ...Object.values(PECAS)]) {
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.y).toBeGreaterThanOrEqual(0);
      expect(c.x + c.w).toBeLessThanOrEqual(MUNDO.largura);
      expect(c.y + c.h).toBeLessThanOrEqual(MUNDO.altura);
    }
    for (const t of [TRACADO_HERMETICO, TRACADO_SEMI]) for (const p of t.pontos) {
      expect(p.x > 0 && p.x < MUNDO.largura && p.y > 0 && p.y < MUNDO.altura).toBe(true);
    }
  });

  it('só a câmara fria tem medidas', () => {
    expect(temEscala(vm())).toBe(true);
    expect(temEscala(reduzirSimulador(vm(), { tipo: 'preset', id: 'split_inverter' }))).toBe(false);
  });
});

describe('tela em escala: caminho do refrigerante', () => {
  it.each([['hermético', TRACADO_HERMETICO], ['semi-hermético', TRACADO_SEMI]] as const)('%s: contínuo, do compressor ao compressor', (_, t) => {
    for (let i = 1; i < t.pontos.length; i++) {
      const a = t.pontos[i - 1], b = t.pontos[i];
      expect(b.l - a.l).toBeCloseTo(Math.hypot(b.x - a.x, b.y - a.y), 3);
    }
    expect(trechoEm(t, 1)).toBe('descarga');
    expect(trechoEm(t, t.total - 1)).toBe('succao');
  });

  it('no hermético, os tubos chegam às conexões da carcaça', () => {
    const p = TRACADO_HERMETICO.pontos, fim = p[p.length - 1];
    expect(Math.hypot(p[0].x - CONEXAO.descarga.x, p[0].y - CONEXAO.descarga.y)).toBeLessThan(1);
    expect(Math.hypot(fim.x - CONEXAO.succao.x, fim.y - CONEXAO.succao.y)).toBeLessThan(1);
  });

  it('cada ponto do desenho recebe da BCCT o estado do mesmo trecho', () => {
    const cen = config('NORMAL', 'hermetico').estado.cenario;
    for (let l = 5; l < TRACADO_HERMETICO.total; l += 37) {
      const nome = trechoEm(TRACADO_HERMETICO, l);
      // A BCCT separa as serpentinas em passes e curvas: condensador_passe_1, condensador_curva_1…
      const s = circuitPathSampler.amostrar(sNoTrecho(TRACADO_HERMETICO, nome, l), cen, 0).segmento;
      expect(s === nome || (['condensador', 'evaporador'].includes(nome) && s.startsWith(`${nome}_`)), `${l} mm: ${nome} × ${s}`).toBe(true);
    }
  });
});

describe('tela em escala: compressor', () => {
  it('o curso e a biela são os do modelo em CadQuery', () => {
    const { r, L, curso } = PARAMETROS;
    expect(RAIO).toBeCloseTo(r.valor, 6);
    expect(BIELA).toBeCloseTo(L.valor, 6);
    for (const i of [0, 1]) {
      const topo = pino(i, (i * Math.PI) / 2), baixo = pino(i, (i * Math.PI) / 2 + Math.PI);
      expect(topo - baixo).toBeCloseTo(curso.valor, 6);
      // A biela não estica: do pino da manivela ao do pistão há sempre o mesmo comprimento
      for (let a = 0; a < VOLTA; a += 0.2) {
        const f = a - (i * Math.PI) / 2;
        expect(Math.hypot(pino(i, a) - RAIO * Math.cos(f), RAIO * Math.sin(f))).toBeCloseTo(BIELA, 6);
      }
    }
  });

  it('mudar a velocidade não faz o ângulo saltar', () => {
    const r = new Relogio();
    for (let i = 0; i < 120; i++) r.avancar(1 / 60);
    const antes = r.angulo;
    r.alvo = 8;
    expect(r.angulo).toBe(antes);
    r.avancar(1 / 120);
    expect(((r.angulo - antes) % VOLTA + VOLTA) % VOLTA).toBeLessThan(0.45);
  });

  it('continua do mesmo ponto ao aproximar e ao mudar o cenário', () => {
    const t = tela(), ctx = criarCtxFalso().ctx;
    for (let i = 0; i < 60; i++) { t.avancar(1 / 60); t.desenhar(ctx); }
    const angulo = t.relogio.angulo, tempo = t.tempo, p = Array.from(t.particulas);
    t.focar('compressor');
    t.configurar(config('RETORNO_DE_LIQUIDO', 'hermetico'));
    expect(t.relogio.angulo).toBe(angulo);
    expect(t.tempo).toBe(tempo);
    expect(Array.from(t.particulas)).toEqual(p);
    t.avancar(1 / 60);
    expect(t.relogio.angulo).not.toBe(angulo);
  });

  it('pausado, para o fluido e as peças', () => {
    const t = tela();
    t.relogio.alvo = 0;
    for (let i = 0; i < 400; i++) t.avancar(1 / 60);
    const p = Array.from(t.particulas), a = t.relogio.angulo;
    t.avancar(1 / 60);
    expect(t.relogio.angulo).toBe(a);
    expect(Array.from(t.particulas)).toEqual(p);
  });
});

describe('tela em escala: câmera e toque', () => {
  it.each([[1782, 822], [1000, 1000], [2400, 900]])('circuito inteiro cabe em %i × %i', (w, h) => {
    const v = vistaInteira(), a = telaParaMundo(v, w, h, 0, 0), b = telaParaMundo(v, w, h, w, h);
    expect(a.x).toBeLessThanOrEqual(1e-6); expect(a.y).toBeLessThanOrEqual(1e-6);
    expect(b.x).toBeGreaterThanOrEqual(MUNDO.largura - 1e-6); expect(b.y).toBeGreaterThanOrEqual(MUNDO.altura - 1e-6);
  });

  it('o toque aproxima aos poucos e deixa o compressor no centro', () => {
    const v = vistaInteira(), alvo = vistaDaCaixa(CORPO.hermetico, 1782, 822);
    aproximarVistaMm(v, alvo, 1 / 60);
    expect(v.zoom).toBeGreaterThan(1);
    expect(v.zoom).toBeLessThan(1.4);
    for (let i = 0; i < 90; i++) aproximarVistaMm(v, alvo, 1 / 60);
    expect(v).toEqual(alvo);
    expect(v.cx).toBeCloseTo(CORPO.hermetico.x + CORPO.hermetico.w / 2, 0);
    expect(v.zoom).toBeGreaterThan(2.5);
  });

  it('a ficha aberta deixa a peça no meio da parte livre', () => {
    const w = 1782, h = 822, c = CORPO.hermetico, v = vistaDaCaixa(c, w, h, 0.34);
    expect(w / 2 + (c.x + c.w / 2 - v.cx) * escalaBase(w, h) * v.zoom).toBeCloseTo((w * 0.66) / 2, 0);
  });

  it('a pinça mantém o ponto debaixo dos dedos e respeita os limites', () => {
    const v = { cx: 1700, cy: 800, zoom: 3 }, antes = telaParaMundo(v, 1782, 822, 900, 400);
    pincarVistaMm(v, 1.3, 900, 400, 1782, 822);
    const depois = telaParaMundo(v, 1782, 822, 900, 400);
    expect(depois.x).toBeCloseTo(antes.x, 6);
    expect(depois.y).toBeCloseTo(antes.y, 6);
    pincarVistaMm(v, 100, 900, 400, 1782, 822);
    expect(v.zoom).toBe(ZOOM_MAX);
    pincarVistaMm(v, 0.0001, 900, 400, 1782, 822);
    expect(v).toEqual(vistaInteira());
  });

  it('com o celular em pé a tela gira e o toque acompanha', () => {
    const g = medirTelaDeitada(411, 891);
    expect(g).toEqual({ w: 891, h: 411, girada: true, janelaW: 411 });
    // Canto superior direito da janela em pé = canto superior esquerdo da tela deitada
    expect(dedoNaTela(411, 0, 411, true)).toEqual({ x: 0, y: 0 });
    expect(dedoNaTela(0, 891, 411, true)).toEqual({ x: 891, y: 411 });
    expect(medirTelaDeitada(891, 411).girada).toBe(false);
  });

  it('o toque acerta cada peça da montagem', () => {
    const t = tela(), e = escalaBase(1782, 822);
    const px = (x: number, y: number) => t.alvoEm(1782 / 2 + (x - MUNDO.largura / 2) * e, 822 / 2 + (y - MUNDO.altura / 2) * e);
    for (const a of t.alvos.filter((q) => !q.id.startsWith('linha_') && !['evaporador', 'condensador'].includes(q.id))) {
      expect(px(a.caixa.x + a.caixa.w / 2, a.caixa.y + a.caixa.h / 2), a.id).toBe(a.id);
    }
    expect(px(1200, 500)).toBe('evaporador');
    expect(px(3000, 1000)).toBe(null);
  });

  it('as etiquetas de medição ficam dentro da tela e sem se cobrir', () => {
    for (const h of [true, false]) {
      const s = sondasDe(h);
      for (const a of s) for (const b of s) if (a !== b) {
        expect(Math.abs(a.etiqueta.x - b.etiqueta.x) > 150 || Math.abs(a.etiqueta.y - b.etiqueta.y) > 72, `${a.id} ${b.id}`).toBe(true);
      }
    }
  });
});

describe('tela em escala: desenho', () => {
  it.each([...CENARIOS])('%s desenha com os dois compressores e marca os alertas', (cen) => {
    for (const escolha of ['hermetico', 'semi_hermetico'] as const) {
      const t = tela(cen, escolha), f = criarCtxFalso();
      t.avancar(1 / 60);
      t.desenhar(f.ctx);
      expect(f.textos()).toContain('Evaporadora');
      expect(t.alertasAtuais.length).toBe(config(cen, escolha).estado.destaques.length);
      expect(f.textos().filter((x) => x === '!').length).toBe(t.alertasAtuais.length);
    }
  });

  it('parada, não repinta o que não se mexe', () => {
    const t = tela(), ctx = criarCtxFalso().ctx;
    for (let i = 0; i < 30; i++) { t.avancar(1 / 60); t.desenhar(ctx); }
    expect(t.pinturas).toBe(2);
    t.focar('compressor');
    for (let i = 0; i < 120; i++) { t.avancar(1 / 60); t.desenhar(ctx); }
    expect(t.pinturas).toBe(4);
  });
});
