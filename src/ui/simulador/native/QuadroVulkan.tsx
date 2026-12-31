/**
 * O desenho em Vulkan dentro da página do Simulador. Esta caixa só reserva o lugar: a parte nativa desenha por cima
 * dela, sem consumir toques, que chegam aqui e voltam como gestos (os mesmos do Canvas 2D). O cartão da peça fica
 * no pé da caixa, e o desenho é recortado acima dele.
 */
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { AcessoriosComerciais, CircuitDiagramState } from '../../../core/simulador';
import type { FocoCanvas } from '../canvas/RefrigerationCanvas';
import type { EscolhaCompressor } from '../escala/telaEscala';
import { montarCenaEscala } from './cenaEscala';
import type { PecasOpcionais } from './pecasOpcionais';
import { pedidoEmEscala } from './pedidoEscala';
import {
  ponteSimuladorVulkan, type EstadoQuadroVulkan, type GestoQuadroVulkan, type PedidoSimuladorVulkan,
  type PonteSimuladorVulkan,
} from './ponteVulkan';
import { alvoDaParte, medirQuadro, parteDoFoco } from './quadroPagina';

export interface ComandosQuadro { inteiro(): void }

interface Props {
  estado: CircuitDiagramState;
  acessorios: AcessoriosComerciais;
  compressor: EscolhaCompressor;
  pecas: PecasOpcionais;
  /** 0 = parado, 0.25 = câmera lenta, 1 = normal. */
  ritmo: number;
  /** Outra tela cobre a página: o quadro fecha e o motor fica livre para ela. */
  suspenso: boolean;
  foco: FocoCanvas | null;
  aoTocarPeca: (id: string | null) => void;
  /** Há zoom para desfazer (liga o botão 100%). */
  aoAproximar: (perto: boolean) => void;
  comandos: RefObject<ComandosQuadro | null>;
  aoFalhar: (motivo: string) => void;
  children?: ComponentChildren;
}

const PRESAS_NO_TOPO = '.painel-topo, .mf-topo';
const PRESAS_NO_PE = '.nav-inferior, .mf-pe, .grav-barra, .barra-resultado, .aviso-saida';
const POR_CIMA = '.folha-fundo, .dialogo-fundo, .grav-alerta, .tc-fundo';

const retangulos = (seletor: string) => [...document.querySelectorAll(seletor)].map((e) => e.getBoundingClientRect());

function medir(caixa: HTMLElement) {
  const quadro = caixa.getBoundingClientRect();
  const cartao = caixa.querySelector('.inspecao-cartao');
  const posicao = medirQuadro({
    quadro,
    janela: { largura: window.innerWidth, altura: window.innerHeight, rolagemX: window.scrollX, rolagemY: window.scrollY },
    // Só o cabeçalho preso cobre o desenho; o que rola junto com a página não.
    topo: [...document.querySelectorAll(PRESAS_NO_TOPO)].filter((e) => getComputedStyle(e).position !== 'static').map((e) => e.getBoundingClientRect()),
    fundo: retangulos(PRESAS_NO_PE),
    coberto: cartao ? quadro.bottom - cartao.getBoundingClientRect().top : 0,
    visivel: true,
  });
  // O que abrir por cima (folha, diálogo, aviso) esconde o desenho: a camada nativa fica acima de toda a página.
  const de = Math.max(quadro.top, posicao.clipTop), ate = Math.min(quadro.bottom - posicao.cover, posicao.clipBottom);
  const tapado = document.querySelector(POR_CIMA) !== null || (ate - de > 2 && [0.1, 0.5, 0.9].some((f) => {
    const alvo = document.elementFromPoint(quadro.left + quadro.width / 2, de + (ate - de) * f);
    return alvo !== null && !caixa.contains(alvo);
  }));
  return { ...posicao, visible: !tapado };
}

type Ponto = { x: number; y: number };

export function QuadroVulkan({ estado, acessorios, compressor, pecas, ritmo, suspenso, foco, aoTocarPeca, aoAproximar, comandos, aoFalhar, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const ponte = useRef<PonteSimuladorVulkan | null>(null);
  const [aberto, definirAberto] = useState(false);
  const [perto, definirPerto] = useState(false);
  const cena = useMemo(() => montarCenaEscala(estado, acessorios, compressor, 'fora_em_pe', pecas), [estado, acessorios, compressor, pecas]);
  const proporcao = cena.largura / cena.altura;
  // Altura livre entre as barras presas: o desenho inteiro cabe nela (até a primeira medida, parte da janela).
  const [livre, definirLivre] = useState(0);
  useEffect(() => {
    const medirLivre = () => {
      const p = medir(caixa.current!);
      definirLivre(Math.max(320, p.clipBottom - p.clipTop - 8));
    };
    medirLivre();
    window.addEventListener('resize', medirLivre);
    return () => window.removeEventListener('resize', medirLivre);
  }, []);

  const pedido = (): PedidoSimuladorVulkan => pedidoEmEscala(estado, acessorios, {
    compressor, tamanho: 'fora', pecas, cenarios: [{ id: estado.cenario.id, nome: estado.cenario.nome }],
    // O quadro não tem os menus da tela cheia: as escolhas são as da página.
    aoEscolherCompressor: () => {}, aoEscolherTamanho: () => {}, aoEscolherCenario: () => {}, aoEscolherPecas: () => {},
  }, 'Simulador', false);
  const montar = useRef(pedido);
  montar.current = pedido;
  const falhar = useRef(aoFalhar);
  falhar.current = aoFalhar;
  const tocar = useRef(aoTocarPeca);
  tocar.current = aoTocarPeca;
  /** O que o motor tem escolhido, para não repetir o pedido que veio dele mesmo. */
  const noMotor = useRef('');
  const enviada = useRef('');

  const aplicarZoom = (r: EstadoQuadroVulkan) => {
    definirPerto(r.zoom > 1.02);
    aoAproximar(r.zoom > 1.02);
  };
  const gesto = async (g: GestoQuadroVulkan): Promise<EstadoQuadroVulkan | null> => {
    try {
      const r = await ponte.current?.quadroGesto(g);
      if (!r?.open) return null;
      aplicarZoom(r);
      return r;
    } catch {
      return null; // o desenho continua como está
    }
  };
  // A câmera ainda está a caminho quando o motor responde: pergunta de novo depois.
  const conferir = () => setTimeout(() => void gesto({ type: 'state' }), 700);

  useEffect(() => {
    if (suspenso) return;
    let vivo = true;
    let ouvinte: { remove(): Promise<void> } | null = null;
    void (async () => {
      const p = await ponteSimuladorVulkan();
      if (!p || !vivo) return;
      ponte.current = p;
      ouvinte = await p.aoEvento((e) => { if (e.type === 'quadroFalhou' && vivo) falhar.current(e.reason); });
      if (!vivo) { void ouvinte.remove(); return; }
      const cenaInicial = montar.current();
      enviada.current = `${cenaInicial.scene}${JSON.stringify(cenaInicial.fullScreen)}`;
      noMotor.current = '';
      const r = await p.quadroAbrir({ ...cenaInicial, position: medir(caixa.current!) });
      if (!vivo) return;
      if (r.open) definirAberto(true);
      else falhar.current(r.reason);
    })().catch((e) => { if (vivo) falhar.current(e instanceof Error ? e.message : String(e)); });
    return () => {
      vivo = false;
      definirAberto(false);
      aoAproximar(false);
      definirPerto(false);
      void ouvinte?.remove();
      void ponte.current?.quadroFechar().catch(() => {});
    };
  }, [suspenso]);

  // Onde o quadro está. A rolagem a parte nativa acompanha sozinha: daqui só vai o que mudou.
  const arraste = useRef<{ dx: number; dy: number; factor: number; x: number; y: number } | null>(null);
  useEffect(() => {
    if (!aberto) return;
    let id = 0, ultimo = '';
    const passo = () => {
      id = requestAnimationFrame(passo);
      const posicao = medir(caixa.current!);
      const chave = JSON.stringify(posicao);
      if (chave !== ultimo) {
        ultimo = chave;
        void ponte.current?.quadroPosicao({ position: posicao }).catch(() => {});
      }
      const a = arraste.current;
      if (a) {
        arraste.current = null;
        void gesto({ type: 'move', ...a });
      }
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const nova = montar.current();
    const chave = `${nova.scene}${JSON.stringify(nova.fullScreen)}`;
    if (chave === enviada.current) return;
    enviada.current = chave;
    void ponte.current?.quadroCena(nova).catch(() => {});
  }, [aberto, estado, acessorios, compressor, pecas]);

  useEffect(() => {
    if (aberto) void ponte.current?.quadroRitmo({ paused: ritmo === 0, pace: ritmo || 1 }).catch(() => {});
  }, [aberto, ritmo]);

  // Foco escolhido fora do desenho ("Aproximar em…", legenda, fechar o cartão).
  const parte = parteDoFoco(foco);
  useEffect(() => {
    if (!aberto || parte === noMotor.current) return;
    noMotor.current = parte;
    if (!parte) { void gesto({ type: 'reset' }); return; }
    void gesto({ type: 'select', part: parte }).then((r) => {
      // A peça não está neste desenho (ponto de medição): volta ao circuito inteiro, com o cartão.
      if (r && r.part !== parte && noMotor.current === parte) void gesto({ type: 'reset' });
      else conferir();
    });
  }, [aberto, parte]);

  comandos.current = {
    inteiro: () => {
      noMotor.current = '';
      void gesto({ type: 'reset' }).then(conferir);
      tocar.current(null);
    },
  };

  // ── Gestos: toque, arrasto (só com zoom) e pinça, como no Canvas 2D ──
  const dedos = useRef(new Map<number, Ponto>());
  const atual = useRef({ tipo: 'nenhum' as 'nenhum' | 'toque' | 'arrasto' | 'pinca', x0: 0, y0: 0, t0: 0, ux: 0, uy: 0, dist: 0 });
  const ponto = (e: PointerEvent): Ponto => {
    const r = caixa.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const doisDedos = () => {
    const [a, b] = [...dedos.current.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  const somar = (dx: number, dy: number, factor: number, x: number, y: number) => {
    const a = arraste.current;
    arraste.current = { dx: (a?.dx ?? 0) + dx, dy: (a?.dy ?? 0) + dy, factor: (a?.factor ?? 1) * factor, x, y };
  };
  const aoApertar = (e: PointerEvent) => {
    if ((e.target as Element).closest('.inspecao-cartao, button')) return;
    const p = ponto(e);
    dedos.current.set(e.pointerId, p);
    caixa.current?.setPointerCapture?.(e.pointerId);
    if (dedos.current.size === 1) {
      Object.assign(atual.current, { tipo: 'toque', x0: p.x, y0: p.y, t0: performance.now(), ux: p.x, uy: p.y });
    } else if (dedos.current.size === 2) {
      const d = doisDedos();
      Object.assign(atual.current, { tipo: 'pinca', ux: d.mx, uy: d.my, dist: d.dist });
    }
  };
  const aoMover = (e: PointerEvent) => {
    if (!dedos.current.has(e.pointerId)) return;
    const p = ponto(e);
    dedos.current.set(e.pointerId, p);
    const g = atual.current;
    if (g.tipo === 'pinca' && dedos.current.size >= 2) {
      const d = doisDedos();
      somar(d.mx - g.ux, d.my - g.uy, g.dist > 1 ? d.dist / g.dist : 1, d.mx, d.my);
      Object.assign(g, { ux: d.mx, uy: d.my, dist: d.dist });
      return;
    }
    if (g.tipo === 'toque' && Math.hypot(p.x - g.x0, p.y - g.y0) > 0.02 * (caixa.current?.clientWidth ?? 0)) {
      // Sem zoom o dedo rola a página; com zoom, arrasta o desenho.
      g.tipo = perto ? 'arrasto' : 'nenhum';
    }
    if (g.tipo === 'arrasto') {
      somar(p.x - g.ux, p.y - g.uy, 1, p.x, p.y);
      g.ux = p.x; g.uy = p.y;
    }
  };
  const aoSoltar = (e: PointerEvent) => {
    if (!dedos.current.has(e.pointerId)) return;
    const g = atual.current;
    if (g.tipo === 'toque' && e.type === 'pointerup' && performance.now() - g.t0 < 500) {
      const p = ponto(e);
      void gesto({ type: 'tap', x: p.x, y: p.y }).then((r) => {
        if (!r) return;
        const alvo = r.part ? alvoDaParte(r.part) : null;
        noMotor.current = alvo ? parteDoFoco({ tipo: 'peca', id: alvo }) : r.part;
        if (!r.part) tocar.current(null);
        else if (alvo) tocar.current(alvo);
        conferir();
      });
    }
    dedos.current.delete(e.pointerId);
    if (dedos.current.size === 1 && g.tipo === 'pinca') {
      const [q] = [...dedos.current.values()];
      Object.assign(g, { tipo: perto ? 'arrasto' : 'nenhum', ux: q.x, uy: q.y });
    } else if (dedos.current.size === 0) {
      g.tipo = 'nenhum';
      conferir();
    }
  };

  return (
    <div ref={caixa} class="quadro-vulkan" role="img"
      aria-label={`Circuito frigorífico em Vulkan, ${estado.cenario.nome}. ${estado.cenario.descricao}`}
      style={{ aspectRatio: `${cena.largura} / ${cena.altura}`, width: `min(100%, calc(${livre ? `${livre}px` : '78vh'} * ${proporcao}))`, touchAction: perto ? 'none' : 'pan-y' }}
      onPointerDown={aoApertar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}>
      <span class="quadro-vulkan-espera" aria-hidden="true">{aberto ? '' : 'Abrindo o desenho em Vulkan…'}</span>
      {children}
    </div>
  );
}
