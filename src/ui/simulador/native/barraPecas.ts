/**
 * A barra de peças da tela cheia em Vulkan e o "entra e sai" do cartão curto. A ordem é a do refrigerante. A fase e a cor
 * vêm da tabela do caminho, que a BCCT responde; os nomes curtos dos estados são os mesmos das mudanças de estado.
 */
import type { AcessoriosComerciais, CircuitDiagramState } from '../../../core/simulador';
import { infoDoAlvo } from '../components/ComponentInspectionSheet';
import { alvoDoElemento } from '../canvas/alvosDoModelo';
import { TOKENS_ESCURO, indiceCorFluido, paletaFluido } from '../canvas/SimulatorColorTokens';
import type { Trecho } from '../escala/arranjoEscala';
import { TRECHOS, type Tabela } from '../escala/conteudoEscala';
import type { EscolhaCompressor } from '../escala/telaEscala';
import type { TamanhoTrocadores } from './arranjoVulkan';
import { montarCenaEscala, tabelaDaCena } from './cenaEscala';
import { nomeDoEstado } from './escoamentoCena';
import { PECAS_PADRAO, type PecasOpcionais } from './pecasOpcionais';
import type { FluidoVulkan, PecaBarraVulkan } from './ponteVulkan';

const PALETA = paletaFluido(TOKENS_ESCURO);
/** `rgb(…)` ou `#rrggbb` da paleta → `#rrggbb`, que o Android lê. */
const emHex = (cor: string) => (cor.startsWith('#') ? cor
  : `#${(cor.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`);

/** Ponto do caminho: fração do trecho, com folga para não cair na divisa. */
type Onde = readonly [Trecho, number];
interface PecaBarra { readonly id: string; readonly nome: string; readonly entra: Onde; readonly sai: Onde }
const peca = (id: string, nome: string, entra: Onde, sai: Onde): PecaBarra => Object.freeze({ id, nome, entra, sai });

export const PECAS_DA_BARRA: readonly PecaBarra[] = Object.freeze([
  peca('compressor', 'Compressor', ['succao', 1], ['descarga', 0]),
  peca('separador_oleo', 'Separador', ['descarga', 0.3], ['descarga', 0.7]),
  peca('condensador', 'Condensador', ['descarga', 1], ['linha_liquido', 0]),
  peca('tanque_liquido', 'Reservatório', ['linha_liquido', 0], ['linha_liquido', 1]),
  peca('filtro_secador', 'Filtro', ['linha_liquido', 1], ['linha_liquido_apos_filtro', 0]),
  peca('visor_liquido', 'Visor', ['linha_liquido_apos_filtro', 0.1], ['linha_liquido_apos_filtro', 0.3]),
  peca('solenoide', 'Solenoide', ['linha_liquido_apos_filtro', 0.4], ['linha_liquido_apos_filtro', 0.6]),
  peca('expansao', 'Válvula', ['linha_liquido_apos_filtro', 1], ['linha_bifasica', 0]),
  peca('evaporador', 'Evaporadora', ['linha_bifasica', 1], ['succao', 0]),
  peca('acumulador_succao', 'Acumulador', ['succao', 0.2], ['succao', 0.6]),
]);

function fluidoEm(t: Tabela, [trecho, fracao]: Onde): FluidoVulkan {
  const k = TRECHOS.indexOf(trecho), a = t.trecho.indexOf(k), b = t.trecho.lastIndexOf(k), folga = Math.min(3, (b - a) >> 1);
  const i = Math.round(a + folga + (b - a - 2 * folga) * fracao);
  return Object.freeze({ text: nomeDoEstado(t.fase[i], t.titulo[i]), color: emHex(PALETA.nucleo[indiceCorFluido(t.fase[i], t.titulo[i])]) });
}

/** Como o refrigerante entra na peça e como sai; nulo no que não está no caminho dele (bulbo, pressostatos, medições). */
export function entraESai(parte: string, t: Tabela): { readonly before: FluidoVulkan; readonly after: FluidoVulkan } | null {
  const p = PECAS_DA_BARRA.find((x) => x.id === parte);
  return p ? { before: fluidoEm(t, p.entra), after: fluidoEm(t, p.sai) } : null;
}

export function barraDePecas(estado: CircuitDiagramState, acessorios: AcessoriosComerciais, escolha: EscolhaCompressor,
  tamanho: TamanhoTrocadores, pecas: PecasOpcionais = PECAS_PADRAO): readonly PecaBarraVulkan[] {
  const t = tabelaDaCena(estado, escolha, tamanho, pecas), cena = montarCenaEscala(estado, acessorios, escolha, tamanho, pecas);
  return PECAS_DA_BARRA.filter((p) => cena.areas.some((a) => cena.partes[a.parte - 1] === p.id)).map((p) => {
    const status = infoDoAlvo(alvoDoElemento(p.id)!, estado, acessorios)?.status;
    return Object.freeze({
      id: p.id, name: p.nome, image: p.id === 'compressor' && escolha === 'semi_hermetico' ? 'compressor-semi' : p.id.replace('_', '-'),
      from: fluidoEm(t, p.entra).color, to: fluidoEm(t, p.sai).color,
      alert: !status ? '' : status.nivel === 'critico' ? 'critical' : 'warning',
    } as const);
  });
}
