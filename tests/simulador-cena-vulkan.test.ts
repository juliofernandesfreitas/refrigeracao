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
  CENA_MAX_FORMAS, FORMA, MARCA, VERSAO_CENA, codificarCena, corRgba, montarCenaVulkan, paraBase64,
} from '../src/ui/simulador/native/cenaVulkan';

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

describe('cena do simulador Vulkan', () => {
  it('monta todos os equipamentos em todos os cenários, dentro dos limites e sem números inválidos', () => {
    for (const preset of PRESET_IDS) {
      for (const cenario of CENARIOS) {
        const c = cena(preset, cenario);
        expect(c.formas.length).toBeGreaterThan(100);
        expect(c.formas.length).toBeLessThanOrEqual(CENA_MAX_FORMAS);
        for (const f of c.formas) {
          for (const n of [...f.g, f.raio, f.borda, ...f.cor, ...f.cor2, ...f.tau, ...f.f]) expect(Number.isFinite(n)).toBe(true);
        }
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
});
