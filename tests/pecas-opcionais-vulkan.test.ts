/** Menu "Peças" da tela cheia em Vulkan: acumulador de sucção e separador de óleo, ligados ou desligados. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CENARIOS, EQUIPMENT_PRESETS } from '../src/core/simulador';
import { estadoInicialSimulador, reduzirSimulador } from '../src/ui/simulador/SimulatorViewModel';
import {
  OPCOES_PECAS, PECAS_PADRAO, gravarPecas, idDasPecas, lerPecas, type PecasOpcionais,
} from '../src/ui/simulador/native/pecasOpcionais';
import { aplicarEscolha, estadoEmEscala, pedidoEmEscala, type EscalaVulkan } from '../src/ui/simulador/native/pedidoEscala';

const { acessorios } = EQUIPMENT_PRESETS.camara_fria_resfriados;
const estado = () => estadoEmEscala(reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: 'camara_fria_resfriados' }), 'hermetico');

const escala = (pecas: PecasOpcionais = PECAS_PADRAO): EscalaVulkan => ({
  compressor: 'hermetico', tamanho: 1, cenarios: CENARIOS.map((id) => ({ id, nome: `Cenário ${id}` })), pecas,
  aoEscolherCompressor: vi.fn(), aoEscolherTamanho: vi.fn(), aoEscolherCenario: vi.fn(), aoEscolherPecas: vi.fn(),
});

const menus = (pecas?: PecasOpcionais) => pedidoEmEscala(estado(), acessorios, escala(pecas), 'Título', false).fullScreen!.menus;

/** localStorage de mentira: o ambiente de teste não tem um. */
function armazenamento(inicial?: string) {
  const dados = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (c: string) => dados.get(c) ?? inicial ?? null,
    setItem: (c: string, v: string) => { dados.set(c, v); },
  });
}

afterEach(() => vi.unstubAllGlobals());

const COMBINACOES = [
  ['Acumulador e separador', true, true],
  ['Só acumulador', true, false],
  ['Só separador', false, true],
  ['Nenhum', false, false],
] as const;

describe('opções do menu de peças', () => {
  it('são as quatro combinações, nesta ordem', () => {
    expect(OPCOES_PECAS.map((o) => [o.nome, o.pecas.acumuladorSuccao, o.pecas.separadorOleo])).toEqual(COMBINACOES);
    expect(new Set(OPCOES_PECAS.map((o) => o.id)).size).toBe(4);
    for (const o of OPCOES_PECAS) expect(idDasPecas(o.pecas)).toBe(o.id);
  });

  it('por padrão as duas peças estão ligadas', () => {
    expect(PECAS_PADRAO).toEqual({ acumuladorSuccao: true, separadorOleo: true });
  });
});

describe('menu "Peças" nos controles da tela em escala', () => {
  it('vem depois de cenário, compressor e tamanho, que continuam como antes', () => {
    const [cenario, compressor, tamanho, pecas, ...resto] = menus();
    expect(resto).toEqual([]);
    expect(cenario).toEqual({
      id: 'cenario', label: 'Cenário', value: 'NORMAL', options: CENARIOS.map((id) => ({ id, name: `Cenário ${id}` })),
    });
    expect(compressor).toEqual({
      id: 'compressor', label: 'Compressor', value: 'hermetico',
      options: [{ id: 'hermetico', name: 'Hermético', image: 'compressor', scale: 1 }, { id: 'semi_hermetico', name: 'Semi-hermético', image: 'compressor-semi', scale: 1 }],
    });
    expect(tamanho.id).toBe('tamanho');
    expect(pecas).toEqual({
      id: 'pecas', label: 'Peças', value: OPCOES_PECAS[0].id, options: OPCOES_PECAS.map((o) => ({ id: o.id, name: o.nome })),
    });
  });

  it('mostra a escolha atual', () => {
    for (const o of OPCOES_PECAS) expect(menus(o.pecas)[3].value).toBe(o.id);
  });

  it('aplica cada uma das quatro escolhas, sem mexer nos outros menus', () => {
    for (const o of OPCOES_PECAS) {
      const e = escala();
      aplicarEscolha(e, 'pecas', o.id);
      expect(e.aoEscolherPecas).toHaveBeenCalledExactlyOnceWith(o.pecas);
      expect(e.aoEscolherCompressor).not.toHaveBeenCalled();
      expect(e.aoEscolherCenario).not.toHaveBeenCalled();
    }
  });

  it('ignora opção desconhecida', () => {
    const e = escala();
    aplicarEscolha(e, 'pecas', 'reservatorio');
    aplicarEscolha(e, 'pecas', '');
    expect(e.aoEscolherPecas).not.toHaveBeenCalled();
  });
});

describe('escolha guardada no aparelho', () => {
  it('é lida como foi gravada', () => {
    armazenamento();
    for (const o of OPCOES_PECAS) {
      gravarPecas(o.pecas);
      expect(lerPecas()).toEqual(o.pecas);
    }
  });

  it('sem nada gravado, vem o padrão', () => {
    armazenamento();
    expect(lerPecas()).toEqual(PECAS_PADRAO);
  });

  it('com valor inválido, vem o padrão', () => {
    for (const lixo of ['', 'talvez', '{"acumuladorSuccao":false}', 'null']) {
      armazenamento(lixo);
      expect(lerPecas(), lixo).toEqual(PECAS_PADRAO);
    }
  });

  it('sem armazenamento, ler e gravar não derrubam a tela', () => {
    const falhar = () => { throw new Error('bloqueado'); };
    vi.stubGlobal('localStorage', { getItem: falhar, setItem: falhar });
    expect(lerPecas()).toEqual(PECAS_PADRAO);
    expect(() => gravarPecas({ acumuladorSuccao: false, separadorOleo: false })).not.toThrow();
  });
});
