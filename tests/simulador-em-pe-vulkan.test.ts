/** O "Fora de escala" com o celular em pé (native/arranjoEmPe.ts): mesmas peças e mesmo estado, em outro lugar. */
import { describe, expect, it, vi } from 'vitest';
import { CENARIOS, EQUIPMENT_PRESETS, type DiagnosticScenarioId } from '../src/core/simulador';
import { estadoInicialSimulador, reduzirSimulador } from '../src/ui/simulador/SimulatorViewModel';
import { elementoDoAlvo } from '../src/ui/simulador/canvas/alvosDoModelo';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import type { IdAlvo } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import type { EscolhaCompressor } from '../src/ui/simulador/escala/telaEscala';
import { arranjoVulkan, type TamanhoTrocadores } from '../src/ui/simulador/native/arranjoVulkan';
import { montarCenaEscala, tabelaDaCena } from '../src/ui/simulador/native/cenaEscala';
import { OPCOES_PECAS, PECAS_PADRAO } from '../src/ui/simulador/native/pecasOpcionais';
import { estadoEmEscala, pedidoEmEscala, type EscalaVulkan } from '../src/ui/simulador/native/pedidoEscala';

const { acessorios } = EQUIPMENT_PRESETS.camara_fria_resfriados;
const estado = (cenario: DiagnosticScenarioId, c: EscolhaCompressor) => estadoEmEscala(reduzirSimulador(
  reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: 'camara_fria_resfriados' }), { tipo: 'cenario', valor: cenario }), c);
const MONTAGENS = (['hermetico', 'semi_hermetico'] as const).flatMap((c) => OPCOES_PECAS.map(({ pecas }) => ({ c, pecas, nome: `${c} ${JSON.stringify(pecas)}` })));
type Caixa = { x: number; y: number; w: number; h: number };
const cruza = (a: Caixa, b: Caixa) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('"Fora de escala" em pé', () => {
  it('cabe tudo no desenho, mais alto que largo, em todo cenário e montagem', () => {
    for (const { c, pecas, nome } of MONTAGENS) for (const id of CENARIOS) {
      const x = montarCenaEscala(estado(id, c), acessorios, c, 'fora_em_pe', pecas);
      expect(x.altura).toBeGreaterThan(x.largura * 1.2);
      expect(x.formas.flatMap((f) => [...f.g, ...f.p, ...f.tau, ...f.f]).every(Number.isFinite), `${nome} ${id}`).toBe(true);
      expect(x.formas.length).toBeLessThan(8000);
      for (const a of x.areas) {
        expect(Math.min(a.x, a.y), `${nome} ${id}`).toBeGreaterThanOrEqual(-0.02);
        expect(a.x + a.w).toBeLessThanOrEqual(x.largura + 0.02);
        expect(a.y + a.h).toBeLessThanOrEqual(x.altura + 0.02);
      }
    }
  });

  it('tem as mesmas peças para tocar, do mesmo tamanho, e nenhuma em cima da outra', () => {
    for (const { c, pecas, nome } of MONTAGENS) {
      const h = c === 'hermetico', linha = planoLinha(estado('NORMAL', c), acessorios), [pe, deitado] = (['fora_em_pe', 'fora'] as const).map((d) => arranjoVulkan(d, pecas));
      const ids = (a: typeof pe) => [...new Set(a.alvosDe(h, linha).map((x) => x.id))].sort();
      expect(ids(pe), nome).toEqual(ids(deitado));
      for (const id of ['evaporador', 'condensador', 'hermetico', 'semi'] as const) expect([pe.CORPO[id].w, pe.CORPO[id].h]).toEqual([deitado.CORPO[id].w, deitado.CORPO[id].h]);
      const pecasDaTela = pe.alvosDe(h, linha).filter((x) => !/^linha|^sonda/.test(x.id)), acb = pe.pressostatosDe(h).acb;
      const caixas = [...pecasDaTela.map((x) => ({ id: elementoDoAlvo(x.id as IdAlvo).id, ...x.caixa })), { id: 'acb', ...acb.caixa }];
      caixas.forEach((a, i) => caixas.slice(i + 1).forEach((b) => {
        // Filtro e visor dividem a mesma linha: o toque de um encosta no do outro, como na tela deitada
        if (a.id === b.id || [a.id, b.id].every((q) => /filtro|visor|tanque/.test(q))) return;
        expect(cruza(a, b), `${nome}: ${a.id} sobre ${b.id}`).toBe(false);
      }));
    }
  });

  it('o caminho é contínuo, na ordem de sempre, e passa por cada peça e pressostato', () => {
    for (const { c, pecas, nome } of MONTAGENS) {
      const h = c === 'hermetico', a = arranjoVulkan('fora_em_pe', pecas), t = a.tracadoDe(h);
      t.pontos.forEach((q, i) => i && expect(Math.hypot(q.x - t.pontos[i - 1].x, q.y - t.pontos[i - 1].y), nome).toBeLessThanOrEqual(24.01));
      expect(Object.keys(t.faixa)).toEqual(Object.keys(arranjoVulkan('fora', pecas).tracadoDe(h).faixa));
      const { kp5, acb } = a.pressostatosDe(h);
      for (const p of [a.FILTRO, a.VISOR, a.SOLENOIDE.eixo, a.VALVULA.eixo, a.BULBO.zero, kp5.tubo, acb.tubo]) {
        expect(Math.min(...t.pontos.map((q) => Math.hypot(q.x - p.x, q.y - p.y))), nome).toBeLessThan(13);
      }
      // Só passa pela saída do vaso quando ele está ligado (sem o acumulador, a sucção desce reta por onde ele ficaria)
      for (const [saida, tem] of [[a.noVaso('separador_oleo', 0, 150), pecas.separadorOleo], [a.noVaso('acumulador', 40, 100), pecas.acumuladorSuccao]] as const) {
        expect(t.pontos.some((q) => Math.hypot(q.x - saida.x, q.y - saida.y) < 13), nome).toBe(tem);
      }
    }
  });

  it('o lado direito não fica vazio: em cada andar há peça ou tubo perto da borda', () => {
    const a = arranjoVulkan('fora_em_pe'), xs = (y0: number, y1: number) => Math.max(...a.tracadoDe(true).pontos.filter((q) => q.y >= y0 && q.y < y1).map((q) => q.x));
    expect(xs(0, a.VASOS.tanque_liquido.base - 400)).toBeGreaterThan(a.MUNDO.largura * 0.9);
    expect(xs(a.VASOS.tanque_liquido.base, a.CHAO)).toBeGreaterThan(a.MUNDO.largura * 0.85);
  });

  it('o estado do refrigerante é o da tela deitada, trecho por trecho', () => {
    for (const id of CENARIOS) {
      const fases = (d: 'fora' | 'fora_em_pe') => { const t = tabelaDaCena(estado(id, 'hermetico'), 'hermetico', d); return [...t.fase].filter((f, i) => f !== t.fase[i - 1]); };
      expect(fases('fora_em_pe'), id).toEqual(fases('fora'));
    }
  });
});

describe('o que vai para o celular', () => {
  const pedido = (tamanho: TamanhoTrocadores) => pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, {
    compressor: 'hermetico', tamanho, cenarios: [], pecas: PECAS_PADRAO,
    aoEscolherCompressor: vi.fn(), aoEscolherTamanho: vi.fn(), aoEscolherCenario: vi.fn(), aoEscolherPecas: vi.fn(),
  } satisfies EscalaVulkan, 'Título', false);

  it('"Fora de escala" manda os dois arranjos, com o caminho e o mapa de cada um', () => {
    const p = pedido('fora'), t = p.fullScreen!, r = t.portrait!;
    expect(p.sceneLandscape).toBeTruthy();
    expect(p.scene).not.toBe(p.sceneLandscape);
    expect(r.map.height).toBeGreaterThan(r.map.width);
    expect(t.map!.width).toBeGreaterThan(t.map!.height);
    expect(r.parts.map((x) => x.id)).toEqual(t.parts!.map((x) => x.id));
    expect(r.states.stages.map((x) => x.name)).toEqual(t.states!.stages.map((x) => x.name));
    for (const cena of [p.scene, p.sceneLandscape!]) expect(cena.length).toBeLessThan(2 * 1024 * 1024);
  });

  it('nos tamanhos em escala a tela continua só deitada', () => {
    for (const k of [1, 0.8, 0.6, 0.5] as const) {
      expect(pedido(k).sceneLandscape).toBeUndefined();
      expect(pedido(k).fullScreen!.portrait).toBeUndefined();
    }
  });
});
