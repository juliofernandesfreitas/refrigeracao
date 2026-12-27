/** O que a tela cheia em Vulkan recebe: a cena em escala e os menus e velocidades dos controles nativos. */
import {
  compressor as montarCompressor, type AcessoriosComerciais, type CircuitDiagramState, type DiagnosticScenarioId,
} from '../../../core/simulador';
import { RPS_MAX, RPS_MIN, RPS_PADRAO, VELOCIDADES } from '../escala/mtz80/cinematica';
import type { EscolhaCompressor } from '../escala/telaEscala';
import { circuitoDoExplorador, type EstadoSimulador } from '../SimulatorViewModel';
import { TAMANHOS, type Desenho, type TamanhoTrocadores } from './arranjoVulkan';
import { barraDePecas, mapaDoCircuito } from './barraPecas';
import { montarCenaEscala, tabelaDaCena } from './cenaEscala';
import { codificarCena, paraBase64 } from './cenaVulkan';
import { estadosDoCaminho } from './escoamentoCena';
import { OPCOES_PECAS, idDasPecas, type PecasOpcionais } from './pecasOpcionais';
import { PECA_ACB, REGULADOR } from './pressostatos';
import type { EstadosVulkan, MenuVulkan, PedidoSimuladorVulkan } from './ponteVulkan';

export const COMPRESSORES_EM_ESCALA = Object.freeze([
  Object.freeze({ id: 'hermetico' as const, nome: 'Hermético', imagem: 'compressor' }), Object.freeze({ id: 'semi_hermetico' as const, nome: 'Semi-hermético', imagem: 'compressor-semi' }),
]);

/** Tamanho da evaporadora e do condensador no desenho. Só muda o desenho, e só no Vulkan. */
const OPCOES_TAMANHO = Object.freeze(TAMANHOS.map((k) => Object.freeze(
  k === 'fora' ? { id: 'fora', nome: 'Fora de escala', tamanho: k, k: 0.5, imagem: 'evaporador' }
    : { id: String(k), nome: k === 1 ? 'Real' : `${k * 100}%`, tamanho: k, k, imagem: 'evaporador' })));

const CHAVE_TAMANHO = 'simulador.tamanhoTrocadores';
export function lerTamanho(): TamanhoTrocadores {
  try { return OPCOES_TAMANHO.find((x) => x.id === localStorage.getItem(CHAVE_TAMANHO))?.tamanho ?? 1; } catch { return 1; }
}
export function guardarTamanho(k: TamanhoTrocadores): void {
  try { localStorage.setItem(CHAVE_TAMANHO, String(k)); } catch { /* sem armazenamento: vale só até fechar */ }
}

/** O circuito com o compressor escolhido para o desenho. O perfil da câmara fria não muda. */
export function estadoEmEscala(vm: EstadoSimulador, escolha: EscolhaCompressor): CircuitDiagramState {
  return circuitoDoExplorador(escolha === 'hermetico' ? { ...vm, compressor: montarCompressor('alternativo', 'hermetico') } : vm);
}

export interface EscalaVulkan {
  readonly compressor: EscolhaCompressor;
  readonly tamanho: TamanhoTrocadores;
  readonly cenarios: readonly { readonly id: DiagnosticScenarioId; readonly nome: string }[];
  /** Acumulador de sucção e separador de óleo ligados ou desligados no desenho. */
  readonly pecas: PecasOpcionais;
  readonly aoEscolherCompressor: (c: EscolhaCompressor) => void;
  readonly aoEscolherTamanho: (k: TamanhoTrocadores) => void;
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
  } else if (menu === 'tamanho') {
    const t = OPCOES_TAMANHO.find((x) => x.id === opcao);
    if (t) e.aoEscolherTamanho(t.tamanho);
  }
}

function estadosEmEscala(estado: CircuitDiagramState, escolha: EscolhaCompressor, tamanho: Desenho, pecas: PecasOpcionais): EstadosVulkan {
  const e = estadosDoCaminho(tabelaDaCena(estado, escolha, tamanho, pecas));
  return {
    step: e.passo, liquid: e.liquido,
    spans: e.trechos.map((t) => ({ from: t.l0, to: t.l1, title: t.titulo, text: t.texto, high: t.alta })),
    stages: e.etapas.map((x) => ({ name: x.nome, at: x.l })),
  };
}

export function pedidoEmEscala(estado: CircuitDiagramState, acessorios: AcessoriosComerciais, escala: EscalaVulkan,
  titulo: string, parado: boolean): PedidoSimuladorVulkan {
  const { compressor: c, tamanho, pecas } = escala, cena = montarCenaEscala(estado, acessorios, c, tamanho, pecas);
  const doCaminho = (d: Desenho) => ({
    states: estadosEmEscala(estado, c, d, pecas), parts: barraDePecas(estado, acessorios, c, d, pecas), map: mapaDoCircuito(estado, c, d, pecas),
  });
  const deitada = paraBase64(codificarCena(cena));
  const menu = (id: string, label: string, value: string, opcoes: readonly { id: string; nome: string; imagem?: string; k?: number }[]): MenuVulkan =>
    ({ id, label, value, options: opcoes.map((o) => ({ id: o.id, name: o.nome, ...(o.imagem ? { image: o.imagem, scale: o.k ?? 1 } : {}) })) });
  return {
    // Só o "Fora de escala" tem versão em pé. O APK anterior deita a tela e mostra a deitada, como antes
    ...(tamanho === 'fora' ? { scene: paraBase64(codificarCena(montarCenaEscala(estado, acessorios, c, 'fora_em_pe', pecas))), sceneLandscape: deitada } : { scene: deitada }),
    title: titulo,
    fullScreen: {
      atlas: cena.atlas ?? '',
      menus: [
        menu('cenario', 'Cenário', estado.cenario.id, escala.cenarios),
        menu('compressor', 'Compressor', escala.compressor, COMPRESSORES_EM_ESCALA),
        menu('tamanho', 'Escala do desenho', String(escala.tamanho), OPCOES_TAMANHO),
        menu('pecas', 'Peças', idDasPecas(escala.pecas), OPCOES_PECAS),
      ],
      speeds: VELOCIDADES.map((v) => ({ name: v.nome, speed: v.rps })),
      speed: RPS_PADRAO,
      minSpeed: RPS_MIN,
      maxSpeed: RPS_MAX,
      animatedPart: cena.compressorAnimado ? 'compressor' : '',
      paused: parado,
      ...doCaminho(tamanho),
      ...(tamanho === 'fora' ? { portrait: doCaminho('fora_em_pe') } : {}),
      ...(cena.partes.includes(PECA_ACB) ? { regulator: REGULADOR } : {}),
    },
  };
}
