/**
 * O Vulkan dentro da página do Simulador (docs/simulador-vulkan/36-VULKAN-NA-PAGINA.md): as decisões, sem tela.
 * A parte nativa põe o desenho por cima da WebView, no lugar que a página mede; os toques continuam na página.
 */
import { nomeApk } from '../../../atualizacao/regras';
import { alvoDoElemento, elementoDoAlvo } from '../canvas/alvosDoModelo';
import type { FocoCanvas, IdAlvo } from '../canvas/RefrigerationCanvas';
import type { EstadoFisicoId } from '../../../core/simulador';
import type { MotorTela } from '../motorGrafico';
import { simuladorVulkanDisponivel, type DecisaoMotorSimulador, type PosicaoQuadroVulkan } from './ponteVulkan';
import { PECA_ACB } from './pressostatos';

/** Primeiro APK que desenha dentro da página. Antes de publicar, conferir se é mesmo o número da próxima montagem. */
export const APK_COM_QUADRO_VULKAN = 205;

export type SituacaoQuadro =
  | { readonly tipo: 'canvas' }
  | { readonly tipo: 'vulkan' }
  /** A consulta à placa ainda não voltou: nem desenho nem aviso, para não piscar. */
  | { readonly tipo: 'esperando' }
  /** Vulkan escolhido e não dá: fica o Canvas 2D, com o motivo. `baixar`: APK que resolve. */
  | { readonly tipo: 'aviso'; readonly texto: string; readonly baixar?: number };

export function situacaoQuadro({ desenho, temDesenho, semDesenho, nativo, decisao: d, apk }: {
  desenho: MotorTela; temDesenho: boolean; nativo: boolean; decisao: DecisaoMotorSimulador; apk: number;
  /** Por que não há desenho, quando a tela sabe dizer melhor que o texto geral. */
  semDesenho?: string;
}): SituacaoQuadro {
  if (desenho === 'canvas') return { tipo: 'canvas' };
  const aviso = (texto: string, baixar?: number): SituacaoQuadro => ({ tipo: 'aviso', texto, ...(baixar ? { baixar } : {}) });
  if (!temDesenho) return aviso(semDesenho || 'O desenho em pé do Vulkan ainda só existe para a câmara fria. Este continua em Canvas 2D.');
  if (!nativo) return aviso('O Vulkan só funciona no aplicativo instalado no Android. Aqui o desenho é o Canvas 2D.');
  // No aplicativo, "web" é só o valor de partida, antes de a placa responder.
  if (d.motivoFallback === 'web_ou_pwa') return { tipo: 'esperando' };
  if (simuladorVulkanDisponivel(d) && (d.capacidades?.quadroVersao ?? 0) >= 1) return { tipo: 'vulkan' };
  const antigo = apk > 0
    ? apk < APK_COM_QUADRO_VULKAN
    : d.motivoFallback === 'plugin_ausente_apk_antigo' || (d.capacidades !== null && !d.capacidades.quadroVersao);
  if (antigo) {
    return aviso(`Para o Vulkan aparecer aqui falta o APK ${nomeApk(APK_COM_QUADRO_VULKAN)}. Até lá, o desenho é o Canvas 2D.`, APK_COM_QUADRO_VULKAN);
  }
  return aviso(`O Vulkan não está disponível aqui (${d.capacidades?.reason || d.resumo}). O desenho é o Canvas 2D.`);
}

/** O trecho que representa cada estado do fluido da legenda. */
const PARTE_DO_ESTADO: Readonly<Record<EstadoFisicoId, string>> = Object.freeze({
  vapor_superaquecido_descarga: 'linha_descarga', mistura_condensando: 'condensador', liquido_subresfriado: 'linha_liquido',
  mistura_apos_expansao: 'expansao', vapor_superaquecido_succao: 'linha_succao', flash_gas: 'linha_liquido', liquido_na_succao: 'linha_succao',
});

/** Identificador, na cena, do que está em foco na página; vazio = circuito inteiro. */
export function parteDoFoco(foco: FocoCanvas | null): string {
  if (!foco) return '';
  return foco.tipo === 'peca' ? elementoDoAlvo(foco.id as IdAlvo).id : PARTE_DO_ESTADO[foco.id as EstadoFisicoId] ?? '';
}

/** A peça que o motor escolheu, no nome do cartão da página. */
export const alvoDaParte = (parte: string): IdAlvo | null => (parte === PECA_ACB ? 'pressostato_alta' : alvoDoElemento(parte));

export interface Retangulo { left: number; top: number; right: number; bottom: number; width: number; height: number }

/**
 * Onde o quadro está, em px CSS do documento, e o que da janela está livre: `topo` e `fundo` são as barras presas
 * do app (as que saíram da tela ou não existem não cortam nada). `coberto` é o que o cartão tapa no pé do quadro.
 */
export function medirQuadro({ quadro, janela, topo, fundo, coberto, visivel }: {
  quadro: Retangulo; janela: { largura: number; altura: number; rolagemX: number; rolagemY: number };
  topo: readonly Retangulo[]; fundo: readonly Retangulo[]; coberto: number; visivel: boolean;
}): PosicaoQuadroVulkan {
  return {
    x: quadro.left + janela.rolagemX,
    y: quadro.top + janela.rolagemY,
    width: quadro.width,
    height: quadro.height,
    clipTop: Math.max(0, ...topo.filter((r) => r.height > 0 && r.top <= 1).map((r) => r.bottom)),
    clipBottom: Math.min(janela.altura, ...fundo.filter((r) => r.height > 0).map((r) => r.top)),
    cover: Math.max(0, coberto),
    viewportWidth: janela.largura,
    visible: visivel,
  };
}
