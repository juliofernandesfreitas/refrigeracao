/**
 * O modo "Ao vivo (manifold)" no desenho em Vulkan (docs/simulador-vulkan/37-AO-VIVO-NO-VULKAN.md): quando há desenho
 * para a máquina escolhida e quando a mudança de cenário passa para o desenho. Não calcula nada: o cenário vem da BCCT.
 */
import type { AcessoriosComerciais, CircuitDiagramState } from '../../../core/simulador';
import { SEM_LEITURA_MS } from '../../../bluetooth/manifoldAoVivo';
import { FLUIDOS_DA_REFERENCIA, temEscala } from '../escala/medidas';

/** O desenho só troca de cenário quando as leituras passam tanto tempo sem voltar ao que está nele. Escolha de tela, não é critério técnico. */
export const FIRMAR_CENARIO_MS = 5000;

/** Por que a máquina do Diagnóstico não tem desenho em Vulkan; vazio quando tem. */
export function motivoSemDesenho(estado: CircuitDiagramState, acessorios: AcessoriosComerciais): string {
  const { compressor, expansao, fluido } = estado;
  if (temEscala({ presetId: null, compressor, expansao, acessorios, fluido: fluido.id })) return '';
  const resto = 'Aqui o desenho continua em Canvas 2D.';
  if (expansao.tipo !== 'vet' || !acessorios.tanqueLiquido) return `O desenho em Vulkan só existe para câmara fria e refrigeração com VET e tanque de líquido. ${resto}`;
  if (compressor.principio !== 'alternativo') return `O desenho em Vulkan só existe com compressor alternativo. ${resto}`;
  if (!FLUIDOS_DA_REFERENCIA.includes(fluido.id)) return `O desenho em Vulkan ainda não existe para ${fluido.rotulo}. ${resto}`;
  return `O desenho em Vulkan ainda não existe para esta montagem. ${resto}`;
}

export interface CenarioFirme {
  /** O que a página mostra: números da última leitura, com o cenário que está no desenho. */
  readonly estado: CircuitDiagramState;
  /** O que vai para o motor. O mesmo objeto enquanto o desenho não muda, para não montar a cena a cada leitura. */
  readonly desenho: CircuitDiagramState;
  readonly acessorios: AcessoriosComerciais;
  /** Desde quando (ms) as leituras não batem com o cenário do desenho; nulo quando batem. */
  readonly foraDesde: number | null;
  /** Hora (ms) da última leitura recebida. */
  readonly quando: number;
}

const cenarioDe = (e: CircuitDiagramState) => `${e.cenario.id}|${e.semCenario}`;
const maquinaDe = (e: CircuitDiagramState, a: AcessoriosComerciais) => JSON.stringify([e.compressor, e.expansao, e.fluido.id, a]);

/** Junta uma leitura ao que está na tela. Função pura; repetir a mesma leitura não muda o resultado. */
export function firmarCenario(antes: CenarioFirme | null, novo: CircuitDiagramState, acessorios: AcessoriosComerciais, quando: number): CenarioFirme {
  if (!antes || maquinaDe(antes.desenho, antes.acessorios) !== maquinaDe(novo, acessorios)) {
    return { estado: novo, desenho: novo, acessorios, foraDesde: null, quando };
  }
  if (cenarioDe(novo) === cenarioDe(antes.desenho)) return { ...antes, estado: novo, foraDesde: null, quando };
  // Um buraco nas leituras recomeça a contagem. Alternar entre duas condições novas não: o desenho ficaria preso na antiga.
  const foraDesde = antes.foraDesde !== null && quando - antes.quando <= SEM_LEITURA_MS ? antes.foraDesde : quando;
  if (quando - foraDesde >= FIRMAR_CENARIO_MS) return { ...antes, estado: novo, desenho: novo, foraDesde: null, quando };
  const d = antes.desenho;
  return {
    ...antes, foraDesde, quando,
    estado: Object.freeze({
      ...novo, cenario: d.cenario, semCenario: d.semCenario, regra: antes.estado.regra, destaques: d.destaques, efeitos: d.efeitos,
      componentAlerts: d.componentAlerts, pipeFlowStates: d.pipeFlowStates, frostZones: d.frostZones,
    }),
  };
}
