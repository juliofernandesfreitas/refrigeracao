/** A tela cheia em escala no Vulkan: a cena, os controles e os cartões que o aplicativo entrega ao motor nativo. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { CENARIOS, EQUIPMENT_PRESETS, type DiagnosticScenarioId } from '../src/core/simulador';
import { estadoInicialSimulador, reduzirSimulador } from '../src/ui/simulador/SimulatorViewModel';
import { MUNDO, sondasDe } from '../src/ui/simulador/escala/arranjoEscala';
import { alvosEscala } from '../src/ui/simulador/escala/conteudoEscala';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import type { EscolhaCompressor } from '../src/ui/simulador/escala/telaEscala';
import { elementoDoAlvo } from '../src/ui/simulador/canvas/alvosDoModelo';
import type { IdAlvo } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import ATLAS from '../src/ui/simulador/native/atlasEscala.json';
import { montarCenaEscala } from '../src/ui/simulador/native/cenaEscala';
import { codificarCena } from '../src/ui/simulador/native/cenaVulkan';
import { cartaoDaPeca } from '../src/ui/simulador/native/inspecaoVulkan';
import { aplicarEscolha, estadoEmEscala, pedidoEmEscala, type EscalaVulkan } from '../src/ui/simulador/native/pedidoEscala';
import { FORMA, MARCA } from '../src/ui/simulador/native/pintorCena';

const COMPRESSORES = ['hermetico', 'semi_hermetico'] as const;
const { acessorios } = EQUIPMENT_PRESETS.camara_fria_resfriados;
const vm = (cenario: DiagnosticScenarioId) => reduzirSimulador(
  reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: 'camara_fria_resfriados' }), { tipo: 'cenario', valor: cenario });
const estado = (cenario: DiagnosticScenarioId, c: EscolhaCompressor) => estadoEmEscala(vm(cenario), c);
const cena = (cenario: DiagnosticScenarioId = 'NORMAL', c: EscolhaCompressor = 'hermetico') => montarCenaEscala(estado(cenario, c), acessorios, c);

const escala = (c: EscolhaCompressor = 'hermetico'): EscalaVulkan => ({
  compressor: c, cenarios: CENARIOS.map((id) => ({ id, nome: `Cenário ${id}` })), aoEscolherCompressor: vi.fn(), aoEscolherCenario: vi.fn(),
});

describe('cena em escala no Vulkan', () => {
  it('todo cenário, com cada compressor, cabe nos limites do motor e só tem números válidos', () => {
    for (const id of CENARIOS) for (const c of COMPRESSORES) {
      const x = cena(id, c);
      expect(x.aproxima).toBe(true);
      expect(x.formas.length).toBeLessThan(8000);
      expect(x.rotulos.length).toBeLessThan(200);
      expect(x.partes.length).toBeLessThan(200);
      const numeros = x.formas.flatMap((f) => [...f.g, ...f.cor, ...f.cor2, ...f.p, ...f.tau, ...f.f]);
      expect(numeros.every(Number.isFinite), `${id} ${c}`).toBe(true);
      expect(codificarCena(x).byteLength).toBeLessThan(1024 * 1024);
      expect(x.tempoVolta).toBeGreaterThan(1);
    }
  });

  it('as peças que o toque acha são as mesmas do Canvas 2D, dentro do desenho', () => {
    for (const c of COMPRESSORES) {
      const e = estado('NORMAL', c), x = cena('NORMAL', c);
      const esperadas = alvosEscala(c === 'hermetico', planoLinha(e, acessorios), sondasDe(c === 'hermetico')).map((a) => elementoDoAlvo(a.id as IdAlvo).id);
      const achadas = new Set(x.areas.map((a) => x.partes[a.parte - 1]));
      expect([...achadas].sort()).toEqual([...new Set(esperadas)].sort());
      for (const a of x.areas) {
        expect(a.x).toBeGreaterThanOrEqual(-0.02);
        expect(a.y + a.h).toBeLessThanOrEqual(MUNDO.altura / 1000 + 0.02);
        expect(a.x + a.w).toBeLessThanOrEqual(MUNDO.largura / 1000 + 0.02);
      }
    }
  });

  it('o fluido passa de um trecho ao outro sem salto no tempo', () => {
    for (const c of COMPRESSORES) {
      const fluido = cena('NORMAL', c).formas.filter((f) => f.marcas & MARCA.FLUIDO);
      expect(fluido.length).toBeGreaterThan(50);
      for (let i = 1; i < fluido.length; i++) {
        const antes = Math.max(...fluido[i - 1].tau), agora = Math.min(...fluido[i].tau);
        expect(Math.abs(agora - antes)).toBeLessThan(1e-6);
      }
    }
  });

  it('os recortes ficam dentro das imagens que vão no APK', () => {
    const x = cena();
    const figuras = x.formas.filter((f) => f.tipo === FORMA.IMAGEM).map((f) => f.cor2);
    expect(figuras.length).toBeGreaterThan(4);
    for (const r of [...figuras, ...x.compressorAnimado!.recortes]) {
      expect(Math.min(...r)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...r)).toBeLessThanOrEqual(1);
      expect(r[2]).toBeGreaterThan(r[0]);
      expect(r[3]).toBeGreaterThan(r[1]);
    }
    expect(x.atlas).toBe(ATLAS.nome);
    // 4096 é o maior lado que todo aparelho com Vulkan garante
    expect(Math.max(ATLAS.largura, ATLAS.altura)).toBeLessThanOrEqual(4096);
    for (const n of [ATLAS.nome, `${ATLAS.nome}-mascaras`]) expect(existsSync(`android/app/src/main/assets/cenas/${n}.webp`)).toBe(true);
  });

  it('só o hermético tem o mecanismo animado, atrás dos textos e à frente do circuito', () => {
    expect(cena('NORMAL', 'semi_hermetico').compressorAnimado).toBeUndefined();
    const x = cena(), m = x.compressorAnimado!;
    expect(x.partes[m.parte - 1]).toBe('compressor');
    expect(m.formasAtras).toBeGreaterThan(0);
    expect(m.formasAtras).toBeLessThan(x.formas.length);
  });

  it('a cena de referência que o motor em C++ desenha está em dia', () => {
    const caminho = 'native/tests/dados/cena_escala.bin', bytes = codificarCena(cena());
    if (process.env.ATUALIZAR_CENA) writeFileSync(caminho, bytes);
    expect(Buffer.compare(readFileSync(caminho), Buffer.from(bytes))).toBe(0);
  });
});

describe('controles da tela em escala', () => {
  it('leva os cenários, os compressores e as velocidades do Canvas 2D', () => {
    const p = pedidoEmEscala(estado('FALTA_DE_GAS', 'semi_hermetico'), acessorios, escala('semi_hermetico'), 'Título', false);
    const t = p.fullScreen!;
    expect(t.menus.map((m) => [m.id, m.value, m.options.length])).toEqual([['cenario', 'FALTA_DE_GAS', CENARIOS.length], ['compressor', 'semi_hermetico', 2]]);
    expect(t.speeds.map((v) => v.name)).toEqual(['Didático', 'Lento', 'Natural', 'Rápido']);
    for (const v of [t.speed, ...t.speeds.map((x) => x.speed)]) {
      expect(v).toBeGreaterThanOrEqual(t.minSpeed);
      expect(v).toBeLessThanOrEqual(t.maxSpeed);
    }
    expect(t.animatedPart).toBe('');
    expect(p.sceneLandscape).toBeUndefined();
    expect(pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, escala(), 'Título', true).fullScreen).toMatchObject({ animatedPart: 'compressor', paused: true });
  });

  it('aplica só escolhas que existem', () => {
    const e = escala();
    aplicarEscolha(e, 'compressor', 'semi_hermetico');
    aplicarEscolha(e, 'cenario', 'EFEITO_HUNTING');
    aplicarEscolha(e, 'compressor', 'aberto');
    aplicarEscolha(e, 'cenario', 'nada');
    aplicarEscolha(e, 'outro', 'hermetico');
    expect(e.aoEscolherCompressor).toHaveBeenCalledExactlyOnceWith('semi_hermetico');
    expect(e.aoEscolherCenario).toHaveBeenCalledExactlyOnceWith('EFEITO_HUNTING');
  });

  it('trocar o compressor do desenho não muda o perfil do equipamento', () => {
    const v = vm('NORMAL');
    estadoEmEscala(v, 'hermetico');
    expect(v.compressor.construcao).toBe('semi_hermetico');
  });
});

describe('cartão da peça na tela em escala', () => {
  it('toda peça tocável tem cartão, sem abrir outra vista', () => {
    for (const c of COMPRESSORES) {
      const e = estado('NORMAL', c), x = cena('NORMAL', c);
      for (const parte of new Set(x.areas.map((a) => x.partes[a.parte - 1]))) {
        const cartao = cartaoDaPeca(parte, e, acessorios, false, c);
        expect(cartao, parte).not.toBeNull();
        expect(cartao!.canInspect).toBe(false);
        expect(cartao!.view).toBeUndefined();
      }
    }
  });

  it('diz a medida do desenho e o que é real na animação', () => {
    const texto = (c: EscolhaCompressor) => cartaoDaPeca('compressor', estado('NORMAL', c), acessorios, false, c)!.sections.map((s) => `${s.label}: ${s.text}`).join('\n');
    expect(texto('hermetico')).toMatch(/28,8 × 41,3 cm\. Publicado pelo fabricante/);
    expect(texto('hermetico')).toMatch(/são ilustrativos/);
    expect(texto('semi_hermetico')).toMatch(/A confirmar/);
    expect(texto('semi_hermetico')).not.toMatch(/O que é real/);
    expect(cartaoDaPeca('compressor', estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico')!.footer).toMatch(/^Desenho em escala, ilustrativo; movimento cinemático/);
  });
});
