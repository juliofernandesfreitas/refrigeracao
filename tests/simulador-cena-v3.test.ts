import { describe, expect, it } from 'vitest';
import { DIAGNOSTIC_SCENARIOS, PRESET_IDS, type DiagnosticScenarioId, type PresetId } from '../src/core/simulador';
import { AMOSTRAS, CANAIS, amostrar, mecanismoAlternativo } from '../src/mecanismos';
import { ILUSTRATIVO, montarModeloTecnico } from '../src/modelo-tecnico';
import {
  circuitoDoExplorador, estadoInicialSimulador, reduzirSimulador,
} from '../src/ui/simulador/SimulatorViewModel';
import { montarAlvos } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { elementoDoAlvo } from '../src/ui/simulador/canvas/alvosDoModelo';
import { planoCompressor } from '../src/ui/simulador/canvas/CompressorRenderer';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import {
  VERSAO_CENA, codificarCena, montarCenaVulkan, type CenaVulkan,
} from '../src/ui/simulador/native/cenaVulkan';
import { FORMA, MATERIAL, Pintor, ampliar } from '../src/ui/simulador/native/pintorCena';

const CENARIOS = Object.keys(DIAGNOSTIC_SCENARIOS) as DiagnosticScenarioId[];
const ORIENTACOES = ['retrato', 'paisagem'] as const;

function montagem(preset: PresetId, cenario: DiagnosticScenarioId) {
  let vm = reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: preset });
  vm = reduzirSimulador(vm, { tipo: 'cenario', valor: cenario });
  return { estado: circuitoDoExplorador(vm), acessorios: vm.acessorios };
}

const cena = (preset: PresetId = 'camara_fria_resfriados', cenario: DiagnosticScenarioId = 'NORMAL',
  orientacao: 'retrato' | 'paisagem' = 'retrato') => {
  const { estado, acessorios } = montagem(preset, cenario);
  return montarCenaVulkan(estado, acessorios, 'clean', orientacao);
};
const parteDe = (c: CenaVulkan, forma: { parte: number }) => (forma.parte ? c.partes[forma.parte - 1] : null);

describe('formas da cena 3', () => {
  const dobro = ampliar({ x: 0, y: 0 }, { x: 1, y: 0 }, 2);

  it('arco e quadrilátero acompanham o grupo que amplia', () => {
    const p = new Pintor();
    p.grupo(dobro, () => {
      p.arco({ x: 0.1, y: 0.2 }, 0.05, 0.01, 1, 2, '#000000');
      p.quadrilatero([{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.08, y: 0.1 }, { x: 0.02, y: 0.1 }], '#000000', 0.003);
    });
    const [a, q] = p.formas;
    expect(a.tipo).toBe(FORMA.ARCO);
    expect(a.g).toEqual([1.2, 0.4, 0.1, 0.1]);
    expect(a.raio).toBeCloseTo(0.01, 9);
    expect(a.p).toEqual([1, 2, 0, 0]);
    expect(q.tipo).toBe(FORMA.QUADRILATERO);
    expect(q.g).toEqual([1, 0, 1.2, 0]);
    expect(q.p).toEqual([1.16, 0.2, 1.04, 0.2]);
    expect(q.borda).toBeCloseTo(0.006, 9);
  });

  it('o ângulo da caixa girada não muda no grupo, e o passo da hachura cresce com ele', () => {
    const p = new Pintor();
    p.grupo(dobro, () => p.caixa({ x: 0, y: 0, w: 0.1, h: 0.1 }, '#ffffff', 0, 0,
      { p: [0.5, 0, 0, 0], material: MATERIAL.HACHURA, hachura: 0.01 }));
    expect(p.formas[0].p).toEqual([0.5, 0, 0, 0]);
    expect(p.formas[0].material).toBe(MATERIAL.HACHURA);
    expect(p.formas[0].hachura).toBeCloseTo(0.02, 9);
  });

  it('a forma leva a parte em que foi desenhada, inclusive em partes aninhadas', () => {
    const p = new Pintor();
    p.identificar('a', () => {
      p.circulo({ x: 0, y: 0 }, 0.1, '#000000');
      p.identificar('a.b', () => p.circulo({ x: 0, y: 0 }, 0.1, '#000000'));
      p.circulo({ x: 0, y: 0 }, 0.1, '#000000');
    });
    p.circulo({ x: 0, y: 0 }, 0.1, '#000000');
    p.identificar('a', () => p.circulo({ x: 0, y: 0 }, 0.1, '#000000'));
    expect(p.partes).toEqual(['a', 'a.b']);
    expect(p.formas.map((f) => f.parte)).toEqual([1, 2, 1, 0, 1]);
  });

  it('a área de interação acompanha o grupo', () => {
    const p = new Pintor();
    p.grupo(dobro, () => p.area('a', { x: 0.1, y: 0.1, w: 0.2, h: 0.3 }));
    const [area] = p.areas;
    expect(p.areas).toHaveLength(1);
    expect(area.parte).toBe(1);
    [1.2, 0.2, 0.4, 0.6].forEach((v, i) => expect([area.x, area.y, area.w, area.h][i]).toBeCloseTo(v, 9));
  });

  it('o movimento entra uma vez na cena; o grupo amplia o curso e leva o pivô junto', () => {
    const p = new Pintor();
    const m = amostrar('x', ILUSTRATIVO, () => ({ ty: 0.1 }));
    p.grupo(dobro, () => {
      p.circulo({ x: 0, y: 0 }, 0.1, '#000000', 0, p.movimento(m));
      p.circulo({ x: 0, y: 0 }, 0.1, '#000000', 0, p.movimento(m, { x: 0.1, y: 0.1 }));
    });
    expect(p.movimentos).toEqual([m]);
    expect(p.formas.map((f) => f.movimento)).toEqual([1, 1]);
    expect(p.formas[0].escalaMovimento).toBe(2);
    expect(p.formas[1].pivo).toEqual([1.2, 0.2]);
  });
});

describe('identificação e áreas de interação da cena', () => {
  it('toda parte e toda área usam identificadores do modelo técnico', () => {
    for (const preset of PRESET_IDS) {
      for (const cenario of CENARIOS) {
        const { estado, acessorios } = montagem(preset, cenario);
        const m = montarModeloTecnico(estado, acessorios);
        const conhecidos = new Set([
          ...m.pecas.map((x) => x.id), ...m.medicoes.map((x) => x.id),
          'linha_descarga', 'linha_liquido', 'linha_bifasica', 'linha_succao',
        ]);
        for (const orientacao of ORIENTACOES) {
          const c = montarCenaVulkan(estado, acessorios, 'clean', orientacao);
          expect(c.partes.filter((id) => !conhecidos.has(id)), `${preset} ${cenario}`).toEqual([]);
          expect(new Set(c.partes).size).toBe(c.partes.length);
        }
      }
    }
  });

  it('tudo o que se toca no Canvas tem área na cena, dentro da tela', () => {
    for (const preset of PRESET_IDS) {
      const { estado, acessorios } = montagem(preset, 'NORMAL');
      const alvos = montarAlvos(planoLinha(estado, acessorios), planoCompressor(estado.compressor, estado.efeitos));
      const esperados = new Set(alvos.map((a) => elementoDoAlvo(a.id as Parameters<typeof elementoDoAlvo>[0]).id));
      for (const orientacao of ORIENTACOES) {
        const c = montarCenaVulkan(estado, acessorios, 'clean', orientacao);
        expect(new Set(c.areas.map((a) => c.partes[a.parte - 1])), `${preset} ${orientacao}`).toEqual(esperados);
        for (const a of c.areas) {
          expect(a.w).toBeGreaterThan(0);
          expect(a.h).toBeGreaterThan(0);
          expect(a.x + a.w / 2).toBeGreaterThan(0);
          expect(a.x + a.w / 2).toBeLessThan(c.largura);
          expect(a.y + a.h / 2).toBeGreaterThan(0);
          expect(a.y + a.h / 2).toBeLessThan(c.altura);
        }
      }
    }
  });

  it('as formas do condensador, do evaporador e do filtro dizem de que peça são', () => {
    const c = cena();
    const partes = new Set(c.formas.map((f) => parteDe(c, f)));
    for (const id of ['condensador', 'evaporador', 'filtro_secador', 'expansao', 'expansao.bulbo',
      'linha_descarga', 'linha_liquido', 'linha_bifasica', 'linha_succao', 'medicao.sc', 'medicao.sh']) {
      expect(partes, id).toContain(id);
    }
  });

  it('o compressor em corte identifica as peças internas do modelo', () => {
    const c = cena();
    const partes = new Set(c.formas.map((f) => parteDe(c, f)));
    for (const id of ['carcaca', 'carter', 'motor.estator', 'motor.rotor', 'virabrequim', 'biela', 'pistao',
      'cilindro', 'placa_valvulas', 'valvula_succao', 'valvula_descarga']) {
      expect(partes, id).toContain(`compressor.${id}`);
    }
  });
});

describe('movimentos da cena', () => {
  it('o compressor em corte usa o mecanismo de src/mecanismos, sem repeti-lo no desenho', () => {
    for (const orientacao of ORIENTACOES) {
      const c = cena('camara_fria_resfriados', 'NORMAL', orientacao);
      // Medidas do corte atual, em unidades do desenho.
      expect(c.movimentos).toEqual(Object.values(mecanismoAlternativo({ manivela: 0.03, biela: 0.1 })));
      const com = (peca: string) => c.formas.filter((f) => f.movimento && c.movimentos[f.movimento - 1].peca === peca);
      const bielas = com('compressor.biela');
      expect(bielas.map((f) => f.tau[1])).toEqual([0, 0.5]);
      for (const b of bielas) {
        // Em repouso (ponto morto superior) a biela tem o comprimento declarado, na escala do desenho.
        expect((b.g[1] - b.g[3]) / b.escalaMovimento).toBeCloseTo(0.1, 6);
        expect(parteDe(c, b)).toBe('compressor.biela');
      }
      expect(com('compressor.valvula_succao')).toHaveLength(2);
      expect(com('compressor.valvula_descarga')).toHaveLength(2);
    }
    const escala = (c: CenaVulkan) => c.formas.find((f) => f.movimento)!.escalaMovimento;
    expect(escala(cena())).toBeCloseTo(escala(cena('camara_fria_resfriados', 'NORMAL', 'paisagem')) * 0.45, 6);
  });

  it('os outros compressores não têm mecanismo animado', () => {
    for (const preset of PRESET_IDS) {
      const { estado } = montagem(preset, 'NORMAL');
      if (estado.compressor.principio === 'alternativo' && estado.compressor.construcao === 'semi_hermetico') continue;
      expect(cena(preset).movimentos).toEqual([]);
      expect(cena(preset).formas.some((f) => f.movimento)).toBe(false);
    }
  });
});

describe('formato RSC1', () => {
  it('grava formas, rótulos, partes, áreas e movimentos, nesta ordem', () => {
    expect(VERSAO_CENA).toBe(4);
    const c = cena();
    const bytes = codificarCena(c);
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(v.getUint32(4, true)).toBe(VERSAO_CENA);
    expect([72, 76, 80, 84, 88].map((o) => v.getUint32(o, true)))
      .toEqual([c.formas.length, c.rotulos.length, c.partes.length, c.areas.length, c.movimentos.length]);
    const f = c.formas.find((x) => x.movimento)!;
    const o = 92 + c.formas.indexOf(f) * 128;
    expect(v.getFloat32(o + 16, true)).toBe(f.tipo);
    // Depois dos 20 números da versão 2: p[4], movimento, escala, pivô[2], material, hachura, parte, reserva.
    expect(v.getFloat32(o + 96, true)).toBe(f.movimento);
    expect(v.getFloat32(o + 100, true)).toBeCloseTo(f.escalaMovimento, 6);
    expect(v.getFloat32(o + 120, true)).toBe(f.parte);
    // O último movimento fecha o arquivo: nível de fidelidade e os quadros.
    const tabela = AMOSTRAS * CANAIS.length;
    const fim = bytes.byteLength - 8 - (4 + tabela * 4);
    expect(v.getUint32(fim, true)).toBe(0); // válvula de descarga: ilustrativo
    expect(v.getUint32(fim - 5 * (4 + tabela * 4), true)).toBe(1); // pistão: cinemático
    expect(bytes.byteLength % 4).toBe(0);
  });
});
