/** O que a tela cheia em Vulkan recebe: a cena em escala e os menus e velocidades dos controles nativos. */
import {
  compressor as montarCompressor, type AcessoriosComerciais, type CircuitDiagramState, type DiagnosticScenarioId,
} from '../../../core/simulador';
import { RPS_MAX, RPS_MIN, RPS_PADRAO, VELOCIDADES } from '../escala/mtz80/cinematica';
import type { EscolhaCompressor } from '../escala/telaEscala';
import { circuitoDoExplorador, type EstadoSimulador } from '../SimulatorViewModel';
import { montarCenaEscala, tabelaDaCena } from './cenaEscala';
import { codificarCena, paraBase64 } from './cenaVulkan';
import { estadosDoCaminho } from './escoamentoCena';
import { OPCOES_PECAS, idDasPecas, type PecasOpcionais } from './pecasOpcionais';
import type { EstadosVulkan, MenuVulkan, PedidoSimuladorVulkan } from './ponteVulkan';

export const COMPRESSORES_EM_ESCALA = Object.freeze([
  Object.freeze({ id: 'hermetico' as const, nome: 'Hermético' }), Object.freeze({ id: 'semi_hermetico' as const, nome: 'Semi-hermético' }),
]);

/** O circuito com o compressor escolhido para o desenho. O perfil da câmara fria não muda. */
export function estadoEmEscala(vm: EstadoSimulador, escolha: EscolhaCompressor): CircuitDiagramState {
  return circuitoDoExplorador(escolha === 'hermetico' ? { ...vm, compressor: montarCompressor('alternativo', 'hermetico') } : vm);
}

export interface EscalaVulkan {
  readonly compressor: EscolhaCompressor;
  readonly cenarios: readonly { readonly id: DiagnosticScenarioId; readonly nome: string }[];
  /** Acumulador de sucção e separador de óleo ligados ou desligados no desenho. */
  readonly pecas: PecasOpcionais;
  readonly aoEscolherCompressor: (c: EscolhaCompressor) => void;
  readonly aoEscolherCenario: (id: DiagnosticScenarioId) => void;
  readonly aoEscolherPecas: (p: PecasOpcionais) => void;
}

/** Aplica a escolha feita num menu nativo; o que não estiver nas opções é ignorado. */
export function aplicarEscolha(e: EscalaVulkan, menu: string, opcao: string): void {
  if (menu === 'compressor') {
    const c = COMPRESSORES_EM_ESCALA.find((x) => x.id === opcao);
    if (c) e.aoEscolherCompressor(c.id);
  } else if (menu === 'cenario') {
    const c = e.cenarios.find((x) => x.id === opcao);
    if (c) e.aoEscolherCenario(c.id);
  } else if (menu === 'pecas') {
    const o = OPCOES_PECAS.find((x) => x.id === opcao);
    if (o) e.aoEscolherPecas(o.pecas);
  }
}

function estadosEmEscala(estado: CircuitDiagramState, escolha: EscolhaCompressor, pecas: PecasOpcionais): EstadosVulkan {
  const e = estadosDoCaminho(tabelaDaCena(estado, escolha, pecas));
  return {
    step: e.passo, liquid: e.liquido,
    spans: e.trechos.map((t) => ({ from: t.l0, to: t.l1, title: t.titulo, text: t.texto, high: t.alta })),
    stages: e.etapas.map((x) => ({ name: x.nome, at: x.l })),
  };
}

export function pedidoEmEscala(estado: CircuitDiagramState, acessorios: AcessoriosComerciais, escala: EscalaVulkan,
  titulo: string, parado: boolean): PedidoSimuladorVulkan {
  const cena = montarCenaEscala(estado, acessorios, escala.compressor, escala.pecas);
  const menu = (id: string, label: string, value: string, opcoes: readonly { id: string; nome: string }[]): MenuVulkan =>
    ({ id, label, value, options: opcoes.map((o) => ({ id: o.id, name: o.nome })) });
  return {
    scene: paraBase64(codificarCena(cena)),
    title: titulo,
    fullScreen: {
      atlas: cena.atlas ?? '',
      menus: [
        menu('cenario', 'Cenário', estado.cenario.id, escala.cenarios),
        menu('compressor', 'Compressor', escala.compressor, COMPRESSORES_EM_ESCALA),
        menu('pecas', 'Peças', idDasPecas(escala.pecas), OPCOES_PECAS),
      ],
      speeds: VELOCIDADES.map((v) => ({ name: v.nome, speed: v.rps })),
      speed: RPS_PADRAO,
      minSpeed: RPS_MIN,
      maxSpeed: RPS_MAX,
      animatedPart: cena.compressorAnimado ? 'compressor' : '',
      paused: parado,
      states: estadosEmEscala(estado, escala.compressor, escala.pecas),
    },
  };
}
