import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { DIAGNOSTIC_SCENARIOS, PRESET_IDS, type DiagnosticScenarioId, type PresetId } from '../src/core/simulador';
import { circuitoDoExplorador, estadoInicialSimulador, reduzirSimulador } from '../src/ui/simulador/SimulatorViewModel';
import { tokensDoTema } from '../src/ui/simulador/canvas/SimulatorColorTokens';
import { alvoDoElemento, elementoDoAlvo } from '../src/ui/simulador/canvas/alvosDoModelo';
import { codificarCena, montarCenaVulkan, type CenaVulkan } from '../src/ui/simulador/native/cenaVulkan';
import {
  cartaoDaPeca, criarInteracaoVulkan, montarCenaInspecao, pedidoDeInspecao,
} from '../src/ui/simulador/native/inspecaoVulkan';

const CENARIOS = Object.keys(DIAGNOSTIC_SCENARIOS) as DiagnosticScenarioId[];

function montagem(preset: PresetId = 'camara_fria_resfriados', cenario: DiagnosticScenarioId = 'NORMAL') {
  let vm = reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: preset });
  vm = reduzirSimulador(vm, { tipo: 'cenario', valor: cenario });
  return { estado: circuitoDoExplorador(vm), acessorios: vm.acessorios };
}

const tocaveis = (c: CenaVulkan) => [...new Set(c.areas.map((a) => c.partes[a.parte - 1]))];
const textoDoCartao = (c: NonNullable<ReturnType<typeof cartaoDaPeca>>) =>
  [c.title, c.subtitle, c.alert, c.footer, ...c.sections.flatMap((s) => [s.label, s.text])].join('\n');

describe('cartão da peça tocada (V0.2 2B.3)', () => {
  it('toda peça tocável de todos os equipamentos e cenários tem cartão com textos e aviso de origem', () => {
    for (const preset of PRESET_IDS) {
      for (const cenario of CENARIOS) {
        const { estado, acessorios } = montagem(preset, cenario);
        for (const parte of tocaveis(montarCenaVulkan(estado, acessorios, 'clean'))) {
          const c = cartaoDaPeca(parte, estado, acessorios, false);
          expect(c, `${preset} ${cenario} ${parte}`).not.toBeNull();
          expect(c!.part).toBe(parte);
          expect(c!.title.length).toBeGreaterThan(0);
          expect(c!.sections.length).toBeGreaterThan(0);
          expect(c!.footer).toMatch(/ilustrativo/i);
          expect(c!.footer).toMatch(/nada aqui é medição/i);
          // Limites do plugin nativo (SimuladorVulkanPlugin).
          expect(c!.sections.length).toBeLessThanOrEqual(24);
          for (const s of c!.sections) expect(s.text.length).toBeLessThanOrEqual(2000);
        }
      }
    }
  });

  it('usa os textos do catálogo da BCCT e marca faixas como referência, não como leitura', () => {
    const { estado, acessorios } = montagem();
    const c = cartaoDaPeca('compressor', estado, acessorios, false)!;
    expect(c.sections.map((s) => s.label)).toContain('Função');
    expect(c.sections.map((s) => s.label)).toContain('Faixas típicas (referência, não medidas)');
    expect(c.canInspect).toBe(true);
    expect(c.alert).toBe('');
  });

  it('no modo "Explicar ao Cliente" mostra só o texto simples', () => {
    const { estado, acessorios } = montagem();
    const c = cartaoDaPeca('filtro_secador', estado, acessorios, true)!;
    expect(c.sections).toHaveLength(1);
    expect(c.sections[0].label).toBe('');
  });

  it('o alerta vem identificado como do cenário simulado', () => {
    const { estado, acessorios } = montagem('camara_fria_resfriados', 'FILTRO_SECADOR_OBSTRUIDO');
    const c = cartaoDaPeca('filtro_secador', estado, acessorios, false)!;
    expect(c.alert).toMatch(/^Cenário simulado · Crítico: /);
    expect(c.critical).toBe(true);
  });

  it('diz quando o movimento desenhado é cinemático', () => {
    const { estado, acessorios } = montagem();
    expect(cartaoDaPeca('compressor', estado, acessorios, false)!.footer).toMatch(/cinemático/i);
    expect(cartaoDaPeca('filtro_secador', estado, acessorios, false)!.footer).not.toMatch(/cinemático/i);
  });

  it('linhas e pontos de medição não têm inspeção; o que não está no desenho não tem cartão', () => {
    const { estado, acessorios } = montagem();
    expect(cartaoDaPeca('linha_liquido', estado, acessorios, false)!.canInspect).toBe(false);
    expect(cartaoDaPeca('medicao.sh', estado, acessorios, false)!.canInspect).toBe(false);
    expect(cartaoDaPeca('separador_oleo', estado, acessorios, false)).toBeNull();
    expect(cartaoDaPeca('linha_bifasica', estado, acessorios, false)).toBeNull();
    expect(cartaoDaPeca('', estado, acessorios, false)).toBeNull();
    expect(cartaoDaPeca('nada', estado, acessorios, false)).toBeNull();
  });

  it('o caminho de volta dos identificadores vale para todos os alvos do Canvas', () => {
    for (const alvo of ['compressor', 'bulbo', 'sensor_s2', 'acumulador', 'sonda_PA', 'linha_succao'] as const) {
      expect(alvoDoElemento(elementoDoAlvo(alvo).id)).toBe(alvo);
    }
    expect(alvoDoElemento('nada')).toBeNull();
  });
});

describe('cena de inspeção individual', () => {
  const { estado, acessorios } = montagem();
  const cheia = montarCenaVulkan(estado, acessorios, 'clean');
  const cena = montarCenaInspecao('compressor', estado, acessorios, 'clean', 'retrato')!;
  const ids = (c: CenaVulkan) => [...new Set(c.formas.map((f) => c.partes[f.parte - 1]))];

  it('tem só a peça e as sub-peças dela, com as mesmas formas do circuito', () => {
    expect(ids(cena).every((id) => id === 'compressor' || id.startsWith('compressor.'))).toBe(true);
    expect(ids(cena)).toContain('compressor.pistao');
    expect(cena.formas).toHaveLength(cheia.formas.filter((f) =>
      /^compressor(\.|$)/.test(cheia.partes[f.parte - 1])).length);
    // Sem redesenho: cores, materiais e movimentos iguais.
    expect(cena.partes).toEqual(cheia.partes);
    expect(cena.movimentos).toEqual(cheia.movimentos);
  });

  it('ocupa a tela: a peça fica ampliada, centrada e dentro do mundo', () => {
    const [a] = cena.areas;
    const original = cheia.areas.find((x) => cheia.partes[x.parte - 1] === 'compressor')!;
    expect(a.w).toBeGreaterThan(original.w * 1.5);
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(a.y).toBeGreaterThanOrEqual(0);
    expect(a.x + a.w).toBeLessThanOrEqual(cena.largura + 1e-9);
    expect(a.y + a.h).toBeLessThanOrEqual(cena.altura + 1e-9);
    expect(Math.abs(a.x + a.w / 2 - cena.largura / 2)).toBeLessThan(cena.largura * 0.2);
  });

  it('enquadra o corpo da peça, mesmo quando ela tem tubos longos (VET e o bulbo)', () => {
    const vet = montarCenaInspecao('expansao', estado, acessorios, 'clean', 'retrato')!;
    const [a] = vet.areas;
    expect(Math.max(a.w / vet.largura, a.h / vet.altura)).toBeGreaterThan(0.25);
    expect(Math.abs(a.x + a.w / 2 - vet.largura / 2)).toBeLessThan(vet.largura * 0.05);
    expect(Math.abs(a.y + a.h / 2 - vet.altura / 2)).toBeLessThan(vet.altura * 0.05);
  });

  it('cabe no formato para todas as peças com inspeção, nos dois arranjos', () => {
    for (const preset of PRESET_IDS) {
      const m = montagem(preset);
      for (const parte of tocaveis(montarCenaVulkan(m.estado, m.acessorios, 'escuro'))) {
        if (!cartaoDaPeca(parte, m.estado, m.acessorios, false)!.canInspect) continue;
        for (const orientacao of ['retrato', 'paisagem'] as const) {
          const c = montarCenaInspecao(parte, m.estado, m.acessorios, 'escuro', orientacao)!;
          expect(c.formas.length, `${preset} ${parte}`).toBeGreaterThan(0);
          expect(() => codificarCena(c)).not.toThrow();
        }
      }
    }
    expect(montarCenaInspecao('nada', estado, acessorios, 'clean', 'retrato')).toBeNull();
  });

  it('o pedido leva as duas cenas e o título da peça', () => {
    const p = pedidoDeInspecao('compressor', estado, acessorios, 'clean')!;
    expect(p.part).toBe('compressor');
    expect(p.title).toMatch(/^Inspeção · /);
    expect(p.scene).not.toBe(p.sceneLandscape);
    expect(pedidoDeInspecao('nada', estado, acessorios, 'clean')).toBeNull();
  });
});

describe('respostas da interface aos toques', () => {
  const novo = () => {
    let montada = { ...montagem(), tema: 'clean' as const, cliente: false };
    const enviar = { cartao: vi.fn(), inspecao: vi.fn() };
    const interacao = criarInteracaoVulkan(() => montada, enviar);
    return { enviar, interacao, mudar: (m: ReturnType<typeof montagem>) => { montada = { ...montada, ...m }; interacao.aoMudar(); } };
  };

  it('peça tocada recebe o cartão; identificador vazio ou desconhecido, nada', () => {
    const { enviar, interacao } = novo();
    interacao.aoEvento({ type: 'selected', reason: '', part: 'condensador' });
    expect(enviar.cartao).toHaveBeenCalledWith(expect.objectContaining({ part: 'condensador' }));
    interacao.aoEvento({ type: 'selected', reason: '', part: '' });
    interacao.aoEvento({ type: 'selected', reason: '' });
    interacao.aoEvento({ type: 'selected', reason: '', part: 'nada' });
    expect(enviar.cartao).toHaveBeenCalledTimes(1);
  });

  it('a inspeção aberta acompanha o que mudar; fechada, não é reenviada', () => {
    const { enviar, interacao, mudar } = novo();
    mudar(montagem());
    interacao.aoEvento({ type: 'inspect', reason: '', part: 'compressor' });
    expect(enviar.inspecao).toHaveBeenCalledTimes(1);
    mudar(montagem('camara_fria_resfriados', 'FILTRO_SECADOR_OBSTRUIDO'));
    expect(enviar.inspecao).toHaveBeenCalledTimes(2);
    interacao.aoEvento({ type: 'inspectClosed', reason: '' });
    mudar(montagem());
    expect(enviar.inspecao).toHaveBeenCalledTimes(2);
  });
});

describe('inspeção aberta e reaberturas', () => {
  const novo = () => {
    const montada = { ...montagem(), tema: 'clean' as const, cliente: false };
    const enviar = { cartao: vi.fn(), inspecao: vi.fn() };
    return { enviar, interacao: criarInteracaoVulkan(() => montada, enviar) };
  };

  it('não reenvia a inspeção que já está na tela', () => {
    const { enviar, interacao } = novo();
    interacao.aoEvento({ type: 'inspect', reason: '', part: 'compressor' });
    interacao.aoMudar();
    interacao.aoMudar();
    expect(enviar.inspecao).toHaveBeenCalledTimes(1);
  });

  it('a tela reaberta começa no circuito, mesmo fechada durante uma inspeção', () => {
    const { enviar, interacao } = novo();
    interacao.aoEvento({ type: 'inspect', reason: '', part: 'compressor' });
    interacao.aoAbrir();
    interacao.aoMudar();
    expect(enviar.inspecao).toHaveBeenCalledTimes(1);
    // E um pedido novo da mesma peça é atendido.
    interacao.aoEvento({ type: 'inspect', reason: '', part: 'compressor' });
    expect(enviar.inspecao).toHaveBeenCalledTimes(2);
  });
});

describe('moldura de foco do motor', () => {
  it('usa as mesmas cores de foco do Canvas, no tema claro e no escuro', () => {
    const header = readFileSync('native/vk_engine/render2d/selecao.hpp', 'utf8');
    const cores = (nome: string) => new RegExp(`${nome}\\{0x([0-9A-F]{6}), 0x([0-9A-F]{6}), ([0-9.]+)F, (true|false)\\}`).exec(header)!;
    for (const [nome, tema] of [['kFocusDark', 'escuro'], ['kFocusLight', 'clean']] as const) {
      const [, moldura, , alfa, borda] = cores(nome);
      const foco = tokensDoTema(tema).foco;
      expect(`#${moldura}`).toBe(foco.cor.toUpperCase());
      expect(foco.halo).toContain(Number(alfa).toFixed(2));
      expect(borda === 'true').toBe(foco.borda !== null);
    }
  });
});
