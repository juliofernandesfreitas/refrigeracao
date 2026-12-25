import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DIAGNOSTIC_SCENARIOS, PRESET_IDS, circuitPathSampler, type DiagnosticScenarioId, type PresetId,
} from '../src/core/simulador';
import {
  circuitoDoExplorador, estadoInicialSimulador, reduzirSimulador,
} from '../src/ui/simulador/SimulatorViewModel';
import {
  codigoFase, indiceCorFluido, paletaFluido, tokensDoTema,
} from '../src/ui/simulador/canvas/SimulatorColorTokens';
import {
  CENA_MAX_FORMAS, FORMA, MARCA, VERSAO_CENA, codificarCena, corRgba, montarCenaVulkan, paraBase64, pedidoDoSimulador,
} from '../src/ui/simulador/native/cenaVulkan';
import { arranjoDe } from '../src/ui/simulador/native/arranjoCena';
import { CAIXA_CORTE, ORIGEM_COMPRESSOR } from '../src/ui/simulador/native/equipamentosCena';
import { GEOMETRIA } from '../src/core/simulador';

const CENARIOS = Object.keys(DIAGNOSTIC_SCENARIOS) as DiagnosticScenarioId[];

function montagem(preset: PresetId, cenario: DiagnosticScenarioId) {
  let vm = reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: preset });
  vm = reduzirSimulador(vm, { tipo: 'cenario', valor: cenario });
  return { estado: circuitoDoExplorador(vm), acessorios: vm.acessorios };
}

const cena = (preset: PresetId = 'camara_fria_resfriados', cenario: DiagnosticScenarioId = 'NORMAL') => {
  const { estado, acessorios } = montagem(preset, cenario);
  return montarCenaVulkan(estado, acessorios, 'clean');
};

const fluidos = (c: ReturnType<typeof cena>) => c.formas.filter((f) => f.marcas & MARCA.FLUXO);

const paisagem = (preset: PresetId = 'camara_fria_resfriados', cenario: DiagnosticScenarioId = 'NORMAL') => {
  const { estado, acessorios } = montagem(preset, cenario);
  return montarCenaVulkan(estado, acessorios, 'clean', 'paisagem');
};
/** Centros de rotação (ventiladores e polias) distintos. */
const eixos = (c: ReturnType<typeof cena>, filtro: (y: number) => boolean) => new Set(c.formas
  .filter((f) => (f.marcas & MARCA.GIRA) && filtro(f.f[1])).map((f) => `${f.f[0].toFixed(3)};${f.f[1].toFixed(3)}`));
const animadas = MARCA.PISTAO | MARCA.MANIVELA | MARCA.BIELA | MARCA.GAS;
/** Formas com número inválido. Um `expect` por número, em todas as cenas, estourava o tempo do teste na CI. */
const formasInvalidas = (c: ReturnType<typeof cena>) => c.formas.filter((f) =>
  ![...f.g, f.raio, f.borda, ...f.cor, ...f.cor2, ...f.tau, ...f.f].every(Number.isFinite));

describe('cena do simulador Vulkan', () => {
  it('monta todos os equipamentos em todos os cenários, dentro dos limites e sem números inválidos', () => {
    for (const preset of PRESET_IDS) {
      for (const cenario of CENARIOS) {
        const c = cena(preset, cenario);
        expect(c.formas.length).toBeGreaterThan(100);
        expect(c.formas.length).toBeLessThanOrEqual(CENA_MAX_FORMAS);
        expect(formasInvalidas(c), `${preset} ${cenario}`).toEqual([]);
        expect(c.periodoPulso).toBeGreaterThan(0);
      }
    }
  });

  it('pinta o fluido com a mesma cor e o mesmo trajeto do Canvas 2D (BCCT)', () => {
    const { estado, acessorios } = montagem('camara_fria_resfriados', 'NORMAL');
    const c = montarCenaVulkan(estado, acessorios, 'clean');
    const paleta = paletaFluido(tokensDoTema('clean'));
    for (const s of [0.05, 0.3, 0.55, 0.75, 0.9]) {
      const a = circuitPathSampler.amostrar(s, estado.cenario);
      const esperada = corRgba(paleta.nucleo[indiceCorFluido(codigoFase(a.estado.fase), a.estado.titulo)]);
      // O pedaço de tubo que passa mais perto do ponto do trajeto.
      const dist = (g: readonly number[]) => {
        const [x0, y0, x1, y1] = g;
        const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
        const t = l2 > 0 ? Math.min(1, Math.max(0, ((a.x - x0) * dx + (a.y - y0) * dy) / l2)) : 0;
        return Math.hypot(a.x - x0 - dx * t, a.y - y0 - dy * t);
      };
      const perto = fluidos(c).reduce((m, f) => (dist(f.g) < dist(m.g) ? f : m));
      expect(dist(perto.g)).toBeLessThan(0.002);
      for (let k = 0; k < 3; k++) expect(perto.cor[k]).toBeCloseTo(esperada[k], 1);
    }
  });

  it('o tempo de trânsito é contínuo e fecha a volta num número inteiro de pulsos', () => {
    const c = cena();
    const tubos = fluidos(c);
    for (let i = 1; i < tubos.length; i++) {
      if (Math.hypot(tubos[i].g[0] - tubos[i - 1].g[2], tubos[i].g[1] - tubos[i - 1].g[3]) < 1e-6) {
        expect(tubos[i].tau[0]).toBeCloseTo(tubos[i - 1].tau[1], 6);
      }
    }
    const voltas = c.tempoVolta / c.periodoPulso;
    expect(voltas).toBeCloseTo(Math.round(voltas), 6);
  });

  it('só o cenário de hunting marca o evaporador para oscilar', () => {
    expect(cena('camara_fria_resfriados', 'NORMAL').hunting).toBeNull();
    const h = cena('camara_fria_resfriados', 'EFEITO_HUNTING');
    expect(h.hunting).toEqual({ fim: expect.any(Number), amplitude: expect.any(Number), periodoS: expect.any(Number) });
    expect(h.formas.some((f) => f.marcas & MARCA.HUNTING)).toBe(true);
  });

  it('traz os rótulos das peças do equipamento escolhido', () => {
    const textos = cena().rotulos.map((r) => r.texto);
    expect(textos).toEqual(expect.arrayContaining(['Condensador', 'Evaporador', 'Compressor', 'Filtro secador']));
    expect(textos.some((t) => t.startsWith('VET') || t.startsWith('VEE'))).toBe(true);
    const capilar = cena('geladeira_domestica').rotulos.map((r) => r.texto);
    expect(capilar).toContain('Tubo capilar');
    expect(capilar).not.toContain('Tanque de líquido');
  });

  it('não altera o estado recebido da BCCT', () => {
    const { estado, acessorios } = montagem('camara_fria_resfriados', 'FALTA_DE_GAS');
    const antes = JSON.stringify(estado);
    montarCenaVulkan(estado, acessorios, 'escuro');
    expect(JSON.stringify(estado)).toBe(antes);
  });

  it('codifica no formato binário RSC1', () => {
    const c = cena();
    const bytes = codificarCena(c);
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RSC1');
    expect(v.getUint32(4, true)).toBe(VERSAO_CENA);
    expect(v.getFloat32(8, true)).toBe(c.largura);
    expect(v.getUint32(72, true)).toBe(c.formas.length);
    expect(v.getUint32(76, true)).toBe(c.rotulos.length);
    expect(v.getFloat32(80 + 16, true)).toBe(c.formas[0].tipo);
    expect(c.formas[0].tipo === FORMA.CAIXA || c.formas[0].tipo === FORMA.CAPSULA).toBe(true);
    expect(bytes.byteLength % 4).toBe(0);
    expect(atob(paraBase64(bytes)).length).toBe(bytes.length);
  });

  it('o arquivo de referência lido pelos testes em C++ está atualizado', () => {
    const caminho = 'native/tests/dados/cena_referencia.bin';
    const bytes = codificarCena(cena('camara_fria_resfriados', 'NORMAL'));
    if (process.env.ATUALIZAR_CENA === '1') writeFileSync(caminho, bytes);
    expect(Buffer.from(bytes).equals(readFileSync(caminho))).toBe(true);
  });

  it('na paisagem o circuito é mais largo, com as mesmas peças e rótulos do retrato', () => {
    for (const preset of PRESET_IDS) {
      for (const cenario of CENARIOS) {
        const r = cena(preset, cenario), c = paisagem(preset, cenario);
        expect(c.largura / c.altura).toBeGreaterThan(1.35);
        expect(c.rotulos.map((x) => x.texto).sort()).toEqual(r.rotulos.map((x) => x.texto).sort());
        expect(c.formas.length).toBeLessThanOrEqual(CENA_MAX_FORMAS);
        expect(formasInvalidas(c), `${preset} ${cenario}`).toEqual([]);
        for (const x of c.rotulos) {
          expect(x.x).toBeGreaterThan(0);
          expect(x.x).toBeLessThan(c.largura);
        }
      }
    }
  });

  it('na paisagem as peças da linha e os textos ficam maiores', () => {
    const filtro = (c: ReturnType<typeof cena>) => c.rotulos.find((x) => x.texto === 'Filtro secador')!;
    expect(filtro(paisagem()).tamanho).toBeCloseTo(filtro(cena()).tamanho * 1.25, 6);
    const larguraDoFiltro = (c: ReturnType<typeof cena>) => Math.max(...c.formas
      .filter((f) => f.tipo === FORMA.CAIXA && Math.abs(f.g[1] - 0.42) < 1e-6).map((f) => f.g[2]));
    expect(larguraDoFiltro(paisagem())).toBeCloseTo(larguraDoFiltro(cena()) * 1.35, 6);
  });

  it('o condensador tem um ventilador grande e o evaporador dois, nos dois arranjos', () => {
    for (const c of [cena(), paisagem()]) {
      expect(eixos(c, (y) => y < 0.3).size).toBe(1);
      expect(eixos(c, (y) => y > 0.7).size).toBe(2);
    }
  });

  it('condensador sujo: o ventilador do condensador para', () => {
    for (const c of [cena('camara_fria_resfriados', 'CONDENSADOR_SUJO'), paisagem('camara_fria_resfriados', 'CONDENSADOR_SUJO')]) {
      expect(eixos(c, (y) => y < 0.3).size).toBe(0);
      expect(eixos(c, (y) => y > 0.7).size).toBe(2);
    }
  });

  it('o compressor alternativo semi-hermético tem dois pistões opostos, bielas, válvulas e gás', () => {
    for (const c of [cena(), paisagem()]) {
      for (const marca of [MARCA.PISTAO, MARCA.MANIVELA, MARCA.BIELA, MARCA.GAS, MARCA.VALVULA]) {
        expect(c.formas.some((f) => f.marcas & marca)).toBe(true);
      }
      const bielas = c.formas.filter((f) => f.marcas & MARCA.BIELA);
      expect(bielas.map((f) => f.tau[1])).toEqual([0, 0.5]);
      for (const b of bielas) {
        // Em repouso (ponto morto superior) a biela vai do pino da manivela ao pino do pistão.
        const [manivela, comprimento] = b.f;
        expect(manivela).toBeGreaterThan(0);
        expect(comprimento).toBeCloseTo(b.g[1] - b.g[3], 6);
      }
    }
    // As medidas da animação encolhem junto com o desenho no retrato.
    const curso = (c: ReturnType<typeof cena>) => c.formas.find((f) => f.marcas & MARCA.BIELA)!.f[0];
    expect(curso(cena())).toBeCloseTo(curso(paisagem()) * 0.45, 6);
  });

  it('os outros compressores mantêm o desenho anterior', () => {
    for (const preset of PRESET_IDS) {
      const { estado } = montagem(preset, 'NORMAL');
      if (estado.compressor.principio === 'alternativo' && estado.compressor.construcao === 'semi_hermetico') continue;
      expect(cena(preset).formas.some((f) => f.marcas & animadas)).toBe(false);
      expect(paisagem(preset).formas.some((f) => f.marcas & animadas)).toBe(false);
    }
  });

  it('na paisagem o fluido segue contínuo pelo mesmo trajeto e tempo de trânsito', () => {
    const r = cena(), c = paisagem();
    expect(c.tempoVolta).toBe(r.tempoVolta);
    const tubos = c.formas.filter((f) => (f.marcas & MARCA.FLUXO) && f.tau[1] <= c.tempoVolta + 1e-9);
    let emendas = 0;
    for (let i = 1; i < tubos.length; i++) {
      if (Math.abs(tubos[i].tau[0] - tubos[i - 1].tau[1]) > 1e-9) continue;
      if (Math.hypot(tubos[i].g[0] - tubos[i - 1].g[2], tubos[i].g[1] - tubos[i - 1].g[3]) < 1e-6) emendas++;
    }
    expect(emendas).toBeGreaterThan(150);
  });

  it('o arquivo de referência da paisagem está atualizado', () => {
    const caminho = 'native/tests/dados/cena_paisagem.bin';
    const bytes = codificarCena(paisagem());
    if (process.env.ATUALIZAR_CENA === '1') writeFileSync(caminho, bytes);
    expect(Buffer.from(bytes).equals(readFileSync(caminho))).toBe(true);
  });

  it('o pedido ao aparelho leva as duas cenas: a de retrato e a de paisagem', () => {
    const { estado, acessorios } = montagem('camara_fria_resfriados', 'NORMAL');
    const pedido = pedidoDoSimulador(estado, acessorios, 'clean', 'Câmara');
    const largura = (base64: string) => new DataView(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer).getFloat32(8, true);
    expect(pedido.title).toBe('Câmara');
    expect(largura(pedido.scene)).toBe(1);
    expect(largura(pedido.sceneLandscape!)).toBeCloseTo(1.48, 5);
  });

  it('nenhum rótulo fica em cima de outro, em nenhum equipamento, cenário ou posição da tela', () => {
    // Largura estimada pela fonte da tela nativa: cerca de meio corpo por letra.
    const caixa = (r: ReturnType<typeof cena>['rotulos'][number]) => {
      const w = r.texto.length * r.tamanho * 0.49, h = r.tamanho * 0.9;
      const x = r.alinhamento === 'left' ? r.x : r.alinhamento === 'right' ? r.x - w : r.x - w / 2;
      return { x0: x, x1: x + w, y0: r.y - h / 2, y1: r.y + h / 2 };
    };
    const sobre = new Set<string>();
    for (const preset of PRESET_IDS) {
      for (const cenario of CENARIOS) {
        for (const c of [cena(preset, cenario), paisagem(preset, cenario)]) {
          c.rotulos.forEach((a, i) => c.rotulos.slice(i + 1).forEach((b) => {
            const p = caixa(a), q = caixa(b);
            // Lado a lado pedem um respiro de 0,006 para não parecerem uma frase só; empilhados, 0,003.
            if (Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > -0.006 && Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) > -0.003) {
              sobre.add(`${c.largura > 1 ? 'paisagem' : 'retrato'}: ${a.texto} × ${b.texto}`);
            }
          }));
        }
      }
    }
    expect([...sobre]).toEqual([]);
  });

  it('o contorno de alerta das linhas para na carcaça do compressor, sem atravessá-la', () => {
    const tokens = tokensDoTema('clean');
    const alertas = [tokens.alerta.quente, tokens.alerta.fria].map((c) => corRgba(c).join());
    for (const orientacao of ['retrato', 'paisagem'] as const) {
      const a = arranjoDe(orientacao), e = a.compressor.escala;
      const x0 = a.x(GEOMETRIA.xDireita) + (CAIXA_CORTE.x - ORIGEM_COMPRESSOR.x) * e;
      const y0 = a.compressor.y + (CAIXA_CORTE.y - ORIGEM_COMPRESSOR.y) * e;
      const x1 = x0 + CAIXA_CORTE.w * e, y1 = y0 + CAIXA_CORTE.h * e;
      const { estado, acessorios } = montagem('camara_fria_resfriados', 'RETORNO_DE_LIQUIDO');
      const c = montarCenaVulkan(estado, acessorios, 'clean', orientacao);
      const atravessam = c.formas.filter((f) => f.tipo === FORMA.CAIXA && f.borda > 0 && alertas.includes(f.cor.join()))
        .map((f) => ({ x0: f.g[0] - f.g[2], x1: f.g[0] + f.g[2], y0: f.g[1] - f.g[3], y1: f.g[1] + f.g[3] }))
        .filter((r) => Math.min(r.x1, x1) - Math.max(r.x0, x0) > 0.002 && Math.min(r.y1, y1) - Math.max(r.y0, y0) > 0.012)
        .filter((r) => !(r.x0 >= x0 - 0.015 && r.x1 <= x1 + 0.015 && r.y0 >= y0 - 0.015 && r.y1 <= y1 + 0.015)
          && !(r.x0 <= x0 && r.x1 >= x1 && r.y0 <= y0 && r.y1 >= y1));
      expect(atravessam).toEqual([]);
    }
  });
});
