/**
 * Toque e inspeção no simulador em Vulkan (V0.2 2B.3): o que o cartão de cada peça mostra e o desenho ampliado
 * de uma peça só. O Kotlin reconhece o toque, o motor acha a peça e aqui se decide o que mostrar.
 *
 * Nenhum texto técnico nasce aqui: os do circuito vêm do mesmo adaptador do cartão do Canvas (infoDoAlvo,
 * catálogo da BCCT); os da vista em camadas, de fichaMtz80.ts.
 * A inspeção não redesenha nada: são as formas da peça na cena do circuito, ampliadas.
 */
import {
  BANNERS_DIAGNOSTICO, type AcessoriosComerciais, type CircuitDiagramState,
} from '../../../core/simulador';
import { infoDoAlvo } from '../components/ComponentInspectionSheet';
import { alvoDoElemento } from '../canvas/alvosDoModelo';
import type { TemaCanvas } from '../canvas/SimulatorColorTokens';
import type { Orientacao } from './arranjoCena';
import { cartaoDoModelo } from './fichaMtz80';
import { codificarCena, montarCenaVulkan, paraBase64, type CenaVulkan } from './cenaVulkan';
import { Pintor, ampliar } from './pintorCena';
import { montarCenaEscala, tabelaDaCena } from './cenaEscala';
import { textosDoDesenho } from '../escala/textosPeca';
import { textosDaLinhaLiquido, type TamanhoTrocadores } from './arranjoVulkan';
import { entraESai } from './barraPecas';
import type { EscolhaCompressor } from '../escala/telaEscala';
import { FICHA_PRESSOSTATO, PECA_ACB } from './pressostatos';
import type { CartaoVulkan, EventoPocVulkan, PedidoInspecaoVulkan } from './ponteVulkan';

/** A peça e as sub-peças dela ("compressor" leva "compressor.pistao"). */
const daPeca = (id: string | undefined, parte: string) => id === parte || !!id?.startsWith(`${parte}.`);

const temInspecao = (parte: string) => !parte.startsWith('linha_') && !parte.startsWith('medicao.');

const tocavel = (c: CenaVulkan, parte: string) => c.areas.some((a) => c.partes[a.parte - 1] === parte);

/** KP5 e ACB: os textos vêm da ficha do modelo (pressostatos.ts), não do catálogo da BCCT. */
function cartaoDoPressostato(parte: string, ficha: (typeof FICHA_PRESSOSTATO)[string], estado: CircuitDiagramState, cliente: boolean): CartaoVulkan {
  return Object.freeze({
    part: parte, title: ficha.titulo, subtitle: '', alert: '', critical: false,
    sections: Object.freeze(cliente ? [{ label: '', text: ficha.cliente }] : ficha.secoes.map((s) => ({ label: s.rotulo, text: s.texto }))),
    footer: `Desenho fora de escala, ilustrativo. A pressão é a do regulador da tela, não a do cenário simulado (${BANNERS_DIAGNOSTICO[estado.cenario.id].titulo}). `
      + 'Nada aqui é medição deste equipamento. Textos: documentação da Danfoss.',
    summary: { text: cliente ? ficha.cliente : ficha.resumo },
    canInspect: false,
  });
}

/** `escala`: o compressor desenhado na tela em escala; nulo no circuito sem escala. */
export function cartaoDaPeca(parte: string, estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null,
  cliente: boolean, escala: EscolhaCompressor | null = null, tamanho: TamanhoTrocadores = 1): CartaoVulkan | null {
  const alvo = parte === PECA_ACB ? 'pressostato_alta' : alvoDoElemento(parte);
  const cena = escala && acessorios ? montarCenaEscala(estado, acessorios, escala, tamanho) : montarCenaVulkan(estado, acessorios, 'clean');
  if (!alvo || !tocavel(cena, parte)) return null;
  const info = infoDoAlvo(alvo, estado, acessorios);
  if (!info) return null;
  const ficha = escala && tamanho === 'fora' ? FICHA_PRESSOSTATO[parte] : undefined;
  if (ficha) return cartaoDoPressostato(parte, ficha, estado, cliente);

  const reducao = tamanho !== 1 && (alvo === 'evaporador' || alvo === 'condensador') ? [{
    rotulo: 'Desenho reduzido', texto: `Aparece com ${(tamanho === 'fora' ? 0.5 : tamanho) * 100}% do tamanho real, escolhido em Ajustes. As medidas escritas são as reais.`,
  }] : [];
  const secoes = cliente
    ? [{ label: '', text: info.cliente }]
    : [
      ...info.secoes.map((s) => ({
        label: s.rotulo === 'Faixas típicas' ? 'Faixas típicas (referência, não medidas)' : s.rotulo,
        text: s.texto,
      })),
      ...(info.aviso ? [{ label: 'Atenção', text: info.aviso }] : []),
      // O tanque daqui é o vertical; a medida do deitado é só do Canvas 2D
      ...(escala ? [...(alvo === 'tanque_liquido' ? [] : textosDoDesenho(alvo, escala)), ...textosDaLinhaLiquido(alvo, tamanho), ...reducao].map((t) => ({ label: t.rotulo, text: t.texto })) : []),
    ];
  const cinematico = (parte === 'compressor' && cena.compressorAnimado !== undefined) || cena.formas.some((f) => f.movimento && daPeca(cena.partes[f.parte - 1], parte)
    && cena.movimentos[f.movimento - 1].fidelidade.nivel === 'cinematico');

  return Object.freeze({
    part: parte,
    title: info.titulo,
    subtitle: info.subtitulo ?? '',
    alert: info.status ? `Cenário simulado · ${info.status.texto}` : '',
    critical: info.status?.nivel === 'critico',
    sections: Object.freeze(secoes),
    footer: `Desenho ${!escala ? '' : tamanho === 'fora' ? 'fora de escala, ' : 'em escala, '}ilustrativo${cinematico ? '; movimento cinemático, sem valores físicos' : ''}. `
      + `Cenário simulado: ${BANNERS_DIAGNOSTICO[estado.cenario.id].titulo}. Nada aqui é medição deste equipamento. `
      + 'Textos: catálogo da BCCT.',
    // Em escala, a própria tela aproxima a peça: não há outra vista para abrir.
    ...(escala ? { summary: { ...entraESai(parte, tabelaDaCena(estado, escala, tamanho)), text: cliente ? info.cliente : info.resumo } } : {}),
    canInspect: !escala && temInspecao(parte),
    // Opção a mais, ao lado da inspeção: um compressor de referência, que não é o desta montagem.
    ...(parte === 'compressor' && !escala
      ? { view: { label: 'Ver por dentro (modelo de referência)', title: 'Referência MTZ80-9VI' } } : {}),
  });
}

/** Fração do mundo que o corpo da peça ocupa; o resto é folga para o que sai dele. */
const OCUPACAO = 0.85;
/** Peças pequenas não crescem além disto: um símbolo simples ampliado demais não mostra mais nada. */
const AMPLIACAO_MAXIMA = 7;
/** Os textos crescem menos que o desenho, para continuarem legíveis sem cobrir a peça. */
const LETRA_MAXIMA = 1.6;

export function montarCenaInspecao(parte: string, estado: CircuitDiagramState,
  acessorios: AcessoriosComerciais | null, tema: TemaCanvas, orientacao: Orientacao): CenaVulkan | null {
  const cheia = montarCenaVulkan(estado, acessorios, tema, orientacao);
  if (!temInspecao(parte) || !tocavel(cheia, parte)) return null;
  const formas = cheia.formas.filter((f) => f.parte && daPeca(cheia.partes[f.parte - 1], parte));
  const areas = cheia.areas.filter((a) => cheia.partes[a.parte - 1] === parte);
  if (!formas.length) return null;

  // Enquadra o corpo (a área de toque): capilares e ligações longas podem sair da tela sem encolher a peça.
  const x0 = Math.min(...areas.map((r) => r.x)), y0 = Math.min(...areas.map((r) => r.y));
  const x1 = Math.max(...areas.map((r) => r.x + r.w)), y1 = Math.max(...areas.map((r) => r.y + r.h));
  const k = Math.min(AMPLIACAO_MAXIMA, OCUPACAO * Math.min(cheia.largura / (x1 - x0), cheia.altura / (y1 - y0)));
  const rotulos = cheia.rotulos.filter((t) => areas.some((a) =>
    t.x >= a.x && t.x <= a.x + a.w && t.y >= a.y && t.y <= a.y + a.h));

  const p = new Pintor();
  p.partes.push(...cheia.partes);
  p.movimentos.push(...cheia.movimentos);
  p.grupo(ampliar({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, { x: cheia.largura / 2, y: cheia.altura / 2 }, k), () => {
    p.formas.push(...formas);
    p.areas.push(...areas);
    p.rotulos.push(...rotulos.map((t) => ({ ...t, tamanho: t.tamanho * Math.min(k, LETRA_MAXIMA) })));
  });

  return Object.freeze({
    ...cheia, formas: p.formas, rotulos: p.rotulos, partes: p.partes, areas: p.areas, movimentos: p.movimentos,
  });
}

export function pedidoDeInspecao(parte: string, estado: CircuitDiagramState,
  acessorios: AcessoriosComerciais | null, tema: TemaCanvas): PedidoInspecaoVulkan | null {
  const cartao = cartaoDaPeca(parte, estado, acessorios, false);
  const retrato = montarCenaInspecao(parte, estado, acessorios, tema, 'retrato');
  const paisagem = montarCenaInspecao(parte, estado, acessorios, tema, 'paisagem');
  if (!cartao || !retrato || !paisagem) return null;
  return {
    part: parte,
    scene: paraBase64(codificarCena(retrato)),
    sceneLandscape: paraBase64(codificarCena(paisagem)),
    title: `Inspeção · ${cartao.title}`,
  };
}

export interface MontagemAtual {
  readonly estado: CircuitDiagramState;
  readonly acessorios: AcessoriosComerciais | null;
  readonly tema: TemaCanvas;
  /** Modo "Explicar ao Cliente". */
  readonly cliente: boolean;
  /** Compressor desenhado na tela em escala; nulo no circuito sem escala. */
  readonly escala?: EscolhaCompressor | null;
  /** Evaporadora e condensador no desenho em escala. */
  readonly tamanho?: TamanhoTrocadores;
}

/** Responde aos toques da tela nativa. `atual` devolve a montagem no momento do toque. */
export function criarInteracaoVulkan(atual: () => MontagemAtual, enviar: {
  cartao: (c: CartaoVulkan) => void;
  inspecao: (p: PedidoInspecaoVulkan) => void;
}) {
  let inspecionada = '';
  let enviada = '';
  /** `repetir` é falso nas atualizações: a mesma cena não volta ao motor. */
  const inspecionar = (parte: string, repetir: boolean) => {
    const m = atual();
    const pedido = pedidoDeInspecao(parte, m.estado, m.acessorios, m.tema);
    if (!pedido) return false;
    const chave = `${pedido.title}|${pedido.scene}|${pedido.sceneLandscape ?? ''}`;
    if (repetir || chave !== enviada) enviar.inspecao(pedido);
    enviada = chave;
    return true;
  };
  return {
    aoEvento(e: EventoPocVulkan) {
      const parte = e.part ?? '';
      if (e.type === 'selected') {
        const m = atual();
        const cartao = e.view
          ? cartaoDoModelo(parte, m.cliente) : cartaoDaPeca(parte, m.estado, m.acessorios, m.cliente, m.escala ?? null, m.tamanho);
        if (cartao) enviar.cartao(cartao);
      } else if (e.type === 'inspect') {
        if (inspecionar(parte, true)) inspecionada = parte;
      } else if (e.type === 'inspectClosed') {
        inspecionada = '';
      }
    },
    /** A montagem, o cenário ou o tema mudaram com a tela aberta. */
    aoMudar() {
      if (inspecionada) inspecionar(inspecionada, false);
    },
    /** A tela nativa vai abrir: começa no circuito, mesmo que a anterior tenha sido fechada inspecionando. */
    aoAbrir() {
      inspecionada = '';
    },
  };
}
