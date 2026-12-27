/**
 * Ponte TypeScript com o plugin nativo "SimuladorVulkan" e motor de decisao de fallback
 * para o Canvas 2D existente (V0.1 - Parte 1, ADR-005 e ADR-006).
 *
 * Em Web, PWA, HTML offline unico, APKs antigos sem o plugin, aparelhos 32-bit sem a .so,
 * GPUs sem conformidade AVP 2022, drivers em blocklist, divergencia de ABI, preferencia do
 * usuario ou enquanto o renderizador Vulkan da V0.1 estiver em implantacao, o simulador
 * permanece 100% no Canvas 2D sem erro nem interrupcao.
 */
import { useEffect, useState } from 'preact/hooks';
import { APK_COM_SIMULADOR_VULKAN, nomeApk } from '../../../atualizacao/regras';
import { VERSAO_CENA } from './cenaVulkan';
import type { ReguladorVulkan } from './pressostatos';

/** Versao de ABI esperada pelo codigo TypeScript atual (sincronizada com native/include/refrigeracao/abi_version.hpp). */
export const ABI_SIMULADOR_VULKAN = 1;

/** Chave opcional no localStorage para forcar manualmente o fallback Canvas 2D ("1" = forcar Canvas 2D). */
export const CHAVE_FORCAR_CANVAS2D = 'refrigeracao.simulador.forcar-canvas2d.v1';

export interface DispositivoAndroidVulkan {
  manufacturer?: string;
  model?: string;
  device?: string;
  socModel?: string;
  sdkInt?: number;
  release?: string;
  supportedAbis?: string;
  pmVulkanHardwareLevel?: boolean;
  pmVulkanHardwareVersion?: boolean;
}

export interface CapacidadesVulkanNativas {
  abiVersion: number;
  stage: string;
  nativeLoaded: boolean;
  vulkanLoaderAvailable: boolean;
  supported: boolean;
  avp2022Compliant: boolean;
  blocklisted: boolean;
  softwareGpu: boolean;
  rendererReady: boolean;
  /** Parte 2: o APK traz a PoC 2D de laboratorio. Ausente em APKs anteriores. */
  pocAvailable?: boolean;
  /** V0.2: versao da cena (RSC1) que o APK desenha. Ausente ou 0 em APKs sem o simulador nativo. */
  simuladorVersao?: number;
  /** 1 = o APK desenha dentro da página (0.1.205 em diante). */
  quadroVersao?: number;
  activeEngine?: 'canvas2d' | 'vulkan';
  fallback: 'canvas2d';
  reason: string;
  loadError?: string;
  tierRecommended: number;
  instanceApiVersion: string;
  deviceApiVersion: string;
  vendorId: number;
  deviceId: number;
  driverVersionRaw: number;
  driverVersion: string;
  deviceName: string;
  deviceType: string;
  physicalDeviceCount: number;
  hasSurfaceExtension?: boolean;
  hasAndroidSurfaceExtension?: boolean;
  hasSwapchainExtension?: boolean;
  hasRenderPass2?: boolean;
  hasSynchronization2?: boolean;
  hasPresentTiming?: boolean;
  hasGraphicsQueue?: boolean;
  hasComputeQueue?: boolean;
  hasDedicatedTransferQueue?: boolean;
  hasShaderInt16?: boolean;
  hasShaderFloat16?: boolean;
  hasSamplerAnisotropy?: boolean;
  maxImageDimension2D?: number;
  maxComputeWorkGroupInvocations?: number;
  maxComputeSharedMemoryBytes?: number;
  deviceLocalMemoryMb?: number;
  androidApiLevel?: number;
  adpfThermalAvailable?: boolean;
  adpfPerformanceHintAvailable?: boolean;
  androidDevice?: DispositivoAndroidVulkan;
}

export interface EstadoPluginVulkan {
  stage: string;
  activeEngine: 'canvas2d' | 'vulkan';
  fallback: 'canvas2d';
  rendererReady: boolean;
  nativeLoaded: boolean;
  abiVersion: number;
  loadError?: string;
}

export interface RespostaPocVulkan {
  open: boolean;
  reason: string;
}

export interface EventoPocVulkan {
  /** `recovering` e `recovered`: a GPU foi perdida e o motor recomecou sozinho; a PoC continua aberta. */
  type: 'ready' | 'recovering' | 'recovered' | 'fallbackActivated' | 'closed'
    /** V0.2 2B.3: peça tocada, pedido de inspeção e saída dela. */
    | 'selected' | 'inspect' | 'inspectClosed'
    /** Tela em escala: escolha num menu (`menu` e `option`). */
    | 'choice'
    /** Vulkan dentro da página: primeiro quadro na tela, ou falha (volta o Canvas 2D). */
    | 'quadroPronto' | 'quadroFalhou';
  reason: string;
  /** Identificador da peça no modelo técnico, em `selected` e `inspect`. */
  part?: string;
  /** `selected` dentro da vista em camadas (2B.4-B): `part` é o grupo de peças do modelo. */
  view?: boolean;
  menu?: string;
  option?: string;
}

export interface SecaoCartaoVulkan {
  readonly label: string;
  readonly text: string;
  /** Classificação da origem, por extenso e com cor (ver fichaMtz80.ts). */
  readonly origin?: { readonly label: string; readonly color: string };
  readonly source?: string;
  /** Do que o valor depende. */
  readonly note?: string;
}

/** O que o cartão de uma peça mostra na tela nativa (ver inspecaoVulkan.ts). */
export interface CartaoVulkan {
  readonly part: string;
  readonly title: string;
  readonly subtitle: string;
  readonly alert: string;
  readonly critical: boolean;
  readonly sections: readonly SecaoCartaoVulkan[];
  /** Aprofundamento técnico, mostrado a pedido. */
  readonly details?: readonly SecaoCartaoVulkan[];
  /** Oferece a vista em camadas; quem a abre é a própria tela nativa (APK antigo ignora). */
  readonly view?: { readonly label: string; readonly title: string };
  /** Fidelidade e origem do que se vê. */
  readonly footer: string;
  readonly canInspect: boolean;
  /** Cartão curto da tela em escala: o resto só em "Ver detalhes". APK anterior à barra de peças ignora. */
  readonly summary?: ResumoVulkan;
}

/** O refrigerante num ponto: nome do estado e cor (`#rrggbb`). */
export interface FluidoVulkan {
  readonly text: string;
  readonly color: string;
}

export interface ResumoVulkan {
  readonly before?: FluidoVulkan;
  readonly after?: FluidoVulkan;
  readonly text: string;
}

/** Peça da barra de baixo, na ordem do refrigerante. `image`: miniatura em assets/cenas/pecas. */
export interface PecaBarraVulkan {
  readonly id: string;
  readonly name: string;
  readonly image: string;
  readonly from: string;
  readonly to: string;
  readonly alert: '' | 'warning' | 'critical';
  /** Onde o refrigerante sai dela, em mm desde o compressor: "Seguir" começa daí. */
  readonly at?: number;
}

/** Mapa pequeno do circuito, em mm do desenho: o caminho do refrigerante a cada `step` e as caixas das peças. */
export interface MapaVulkan {
  readonly width: number;
  readonly height: number;
  readonly step: number;
  /** x0, y0, x1, y1… */
  readonly points: readonly number[];
  /** Cor do refrigerante em cada ponto, como índice de `palette`. */
  readonly colors: readonly number[];
  readonly palette: readonly string[];
  /** x, y, largura e altura de cada peça grande. */
  readonly boxes: readonly (readonly [number, number, number, number])[];
}

/** Cena de inspeção de uma peça, nos dois arranjos. */
export interface PedidoInspecaoVulkan extends PedidoSimuladorVulkan {
  part: string;
}

export interface MenuVulkan {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  /** `image`: miniatura em assets/cenas/pecas; `scale`: em que fração do tamanho ela aparece. */
  readonly options: readonly { readonly id: string; readonly name: string; readonly image?: string; readonly scale?: number }[];
}

/** Circuito em escala: a tela nativa deita (ou segue o giro, com `portrait`), carrega as imagens da cena e mostra estes controles. */
export interface TelaCheiaVulkan {
  /** Nome das imagens da cena (assets/cenas). */
  readonly atlas: string;
  readonly menus: readonly MenuVulkan[];
  /** Voltas por segundo do compressor desenhado. */
  readonly speeds: readonly { readonly name: string; readonly speed: number }[];
  readonly speed: number;
  readonly minSpeed: number;
  readonly maxSpeed: number;
  /** Peça com o mecanismo em movimento; vazio = nenhuma. */
  readonly animatedPart: string;
  readonly paused: boolean;
  /** Mudanças de estado ao longo do caminho (mm desde o compressor). APK anterior ao 0.1.190 ignora. */
  readonly states?: EstadosVulkan;
  /** Barra de peças. APK que não a conhece ignora. */
  readonly parts?: readonly PecaBarraVulkan[];
  /** Mapa pequeno. APK que não o conhece ignora. */
  readonly map?: MapaVulkan;
  /** Regulador de pressão dos pressostatos de alta. APK anterior ao 0.1.203 ignora. */
  readonly regulator?: ReguladorVulkan;
  /** O mesmo para o arranjo em pé (o caminho tem outro comprimento). Sem ele, a tela fica sempre deitada. APK anterior ao 0.1.204 ignora. */
  readonly portrait?: Required<Pick<TelaCheiaVulkan, 'states' | 'parts' | 'map'>>;
}

export interface EstadosVulkan {
  readonly step: number;
  /** Líquido em massa (%), a cada `step` mm. */
  readonly liquid: readonly number[];
  readonly spans: readonly { readonly from: number; readonly to: number; readonly title: string; readonly text: string; readonly high: boolean }[];
  readonly stages: readonly { readonly name: string; readonly at: number }[];
}

export interface PedidoSimuladorVulkan {
  /** Cena RSC1 em base64 (ver cenaVulkan.ts). */
  scene: string;
  /** A mesma montagem arranjada para a tela deitada. */
  sceneLandscape?: string;
  /** Texto do cabecalho da tela nativa. */
  title: string;
  fullScreen?: TelaCheiaVulkan;
}

/** Onde o quadro da página está, em px CSS (ver quadroPagina.ts). */
export interface PosicaoQuadroVulkan {
  x: number;
  y: number;
  width: number;
  height: number;
  clipTop: number;
  clipBottom: number;
  cover: number;
  viewportWidth: number;
  visible: boolean;
}

/** Gesto feito na página sobre o desenho, em px CSS do quadro. `state` só pergunta. */
export type GestoQuadroVulkan =
  | { type: 'tap'; x: number; y: number }
  | { type: 'move'; dx: number; dy: number; factor: number; x: number; y: number }
  | { type: 'select'; part: string }
  | { type: 'reset' }
  | { type: 'state' };

export interface EstadoQuadroVulkan {
  open: boolean;
  /** Peça escolhida no motor; vazio = nenhuma. */
  part: string;
  zoom: number;
}

export interface PonteSimuladorVulkan {
  /** Vulkan dentro da página (APK com `quadroVersao`). */
  quadroAbrir(pedido: PedidoSimuladorVulkan & { position: PosicaoQuadroVulkan }): Promise<RespostaPocVulkan>;
  quadroPosicao(p: { position: PosicaoQuadroVulkan }): Promise<unknown>;
  quadroCena(pedido: PedidoSimuladorVulkan): Promise<unknown>;
  quadroRitmo(r: { paused: boolean; pace: number }): Promise<unknown>;
  quadroGesto(g: GestoQuadroVulkan): Promise<EstadoQuadroVulkan>;
  quadroFechar(): Promise<unknown>;
  capabilities(opcoes?: { forceRefresh?: boolean }): Promise<CapacidadesVulkanNativas>;
  status(): Promise<EstadoPluginVulkan>;
  openPoc(): Promise<RespostaPocVulkan>;
  openSimulator(pedido: PedidoSimuladorVulkan): Promise<RespostaPocVulkan>;
  /** V0.2 2A. `reason` vazio = cena aceita. APKs anteriores rejeitam a chamada. */
  updateScene(pedido: PedidoSimuladorVulkan): Promise<RespostaPocVulkan>;
  closePoc(): Promise<RespostaPocVulkan>;
  showCard(cartao: CartaoVulkan): Promise<RespostaPocVulkan>;
  openInspection(pedido: PedidoInspecaoVulkan): Promise<RespostaPocVulkan>;
  /** Diário da última abertura. APKs anteriores ao 0.1.200 rejeitam a chamada. */
  openingReport(): Promise<DiarioAberturaVulkan>;
  aoEvento(ouvinte: (e: EventoPocVulkan) => void): Promise<{ remove(): Promise<void> }>;
}

export type MotivoFallbackVulkan =
  | 'web_ou_pwa'
  | 'plugin_ausente_apk_antigo'
  | 'biblioteca_nativa_indisponivel'
  | 'abi_incompativel'
  | 'driver_bloqueado'
  | 'rasterizador_software'
  | 'gpu_incompativel'
  | 'renderizador_v01_em_implantacao'
  | 'forcado_pelo_usuario'
  | 'erro_ponte';

export interface DecisaoMotorSimulador {
  /** Motor efetivamente em uso para desenhar o circuito neste momento. */
  motorAtivo: 'canvas2d' | 'vulkan';
  /** Verdadeiro quando a biblioteca nativa carregou, a ABI bate e a GPU cumpre AVP 2022. */
  vulkanCompativel: boolean;
  /** Motivo do fallback para Canvas 2D (null apenas quando motorAtivo === 'vulkan'). */
  motivoFallback: MotivoFallbackVulkan | null;
  /** Tier recomendado pela sondagem da GPU (0 = nao suportado, 1 = basico, 2 = intermediario, 3 = topo/120 Hz). */
  tierRecomendado: 0 | 1 | 2 | 3;
  /** Payload bruto retornado pelo plugin nativo, quando disponivel. */
  capacidades: CapacidadesVulkanNativas | null;
  /** Texto curto em portugues para diagnostico em Ajustes > Sobre. */
  resumo: string;
}

export interface ContextoAvaliacaoVulkan {
  nativo: boolean;
  pluginDisponivel: boolean;
  forcarCanvas2d?: boolean;
  erroPonte?: boolean;
}

function normalizarTier(valor: unknown): 0 | 1 | 2 | 3 {
  if (valor === 3 || valor === 2 || valor === 1) return valor;
  return 0;
}

/**
 * Avalia de forma pura e deterministica se o dispositivo suporta Vulkan e qual motor deve ficar ativo.
 * Qualquer condicao invalida ou incompleta resulta em fallback seguro para 'canvas2d'.
 */
export function avaliarMotorSimulador(
  caps: CapacidadesVulkanNativas | null,
  ctx: ContextoAvaliacaoVulkan,
): DecisaoMotorSimulador {
  if (!ctx.nativo) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'web_ou_pwa',
      tierRecomendado: 0,
      capacidades: null,
      resumo: 'Canvas 2D (navegador / PWA)',
    };
  }

  if (!ctx.pluginDisponivel) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'plugin_ausente_apk_antigo',
      tierRecomendado: 0,
      capacidades: null,
      resumo: 'AUSENTE no APK (usando Canvas 2D)',
    };
  }

  if (ctx.erroPonte || !caps || typeof caps !== 'object') {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'erro_ponte',
      tierRecomendado: 0,
      capacidades: null,
      resumo: 'indisponível na ponte (fallback Canvas 2D)',
    };
  }

  if (!caps.nativeLoaded) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'biblioteca_nativa_indisponivel',
      tierRecomendado: 0,
      capacidades: caps,
      resumo: 'biblioteca nativa ausente nesta ABI (fallback Canvas 2D)',
    };
  }

  if (caps.abiVersion !== ABI_SIMULADOR_VULKAN) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'abi_incompativel',
      tierRecomendado: 0,
      capacidades: caps,
      resumo: `ABI nativa v${caps.abiVersion} incompatível com v${ABI_SIMULADOR_VULKAN} (fallback Canvas 2D)`,
    };
  }

  if (caps.blocklisted) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'driver_bloqueado',
      tierRecomendado: 0,
      capacidades: caps,
      resumo: `driver Vulkan bloqueado (${caps.deviceName || caps.reason}) — fallback Canvas 2D`,
    };
  }

  if (caps.softwareGpu) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'rasterizador_software',
      tierRecomendado: 0,
      capacidades: caps,
      resumo: 'GPU Vulkan por software rejeitada — fallback Canvas 2D',
    };
  }

  if (!caps.supported || !caps.avp2022Compliant) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: false,
      motivoFallback: 'gpu_incompativel',
      tierRecomendado: 0,
      capacidades: caps,
      resumo: `GPU incompatível (${caps.reason || 'sem AVP 2022'}) — fallback Canvas 2D`,
    };
  }

  const tier = normalizarTier(caps.tierRecommended);
  const nomeGpu = caps.deviceName || 'GPU compatível';
  const versaoVk = caps.deviceApiVersion || caps.instanceApiVersion || '1.1+';

  if (ctx.forcarCanvas2d) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: true,
      motivoFallback: 'forcado_pelo_usuario',
      tierRecomendado: tier,
      capacidades: caps,
      resumo: `compatível · ${nomeGpu} (Vulkan ${versaoVk}, Tier ${tier}) — Canvas 2D escolhido`,
    };
  }

  if (!caps.rendererReady) {
    return {
      motorAtivo: 'canvas2d',
      vulkanCompativel: true,
      motivoFallback: 'renderizador_v01_em_implantacao',
      tierRecomendado: tier,
      capacidades: caps,
      resumo: `compatível · ${nomeGpu} (Vulkan ${versaoVk}, Tier ${tier}) — Canvas 2D ativo`,
    };
  }

  return {
    motorAtivo: 'vulkan',
    vulkanCompativel: true,
    motivoFallback: null,
    tierRecomendado: tier,
    capacidades: caps,
    resumo: `ativo · ${nomeGpu} (Vulkan ${versaoVk}, Tier ${tier})`,
  };
}

let ponteCache: Promise<PonteSimuladorVulkan | null> | null = null;
let decisaoCache: Promise<DecisaoMotorSimulador> | null = null;

/** Limpa caches internos (uso exclusivo em testes automatizados). */
export function limparCacheSimuladorVulkanParaTestes(): void {
  esquecerCena();
  ponteCache = null;
  decisaoCache = null;
}

/**
 * Devolve a ponte nativa embrulhada num objeto simples (o Proxy do Capacitor responde a `then`
 * e travaria um `await` direto; mesmo cuidado adotado em `relogio/ponte.ts` e `taxaTela.ts`).
 */
export function ponteSimuladorVulkan(): Promise<PonteSimuladorVulkan | null> {
  ponteCache ??= (async () => {
    try {
      const { Capacitor, registerPlugin } = await import('@capacitor/core');
      if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('SimuladorVulkan')) {
        return null;
      }
      type Nativo = Omit<PonteSimuladorVulkan, 'aoEvento'> & {
        addListener(nome: 'event', ouvinte: (e: EventoPocVulkan) => void): Promise<{ remove(): Promise<void> }>;
      };
      const p = registerPlugin<Nativo>('SimuladorVulkan');
      const ponte: PonteSimuladorVulkan = {
        capabilities: (opcoes) => p.capabilities(opcoes),
        status: () => p.status(),
        openPoc: () => p.openPoc(),
        openSimulator: (pedido) => p.openSimulator(pedido),
        updateScene: (pedido) => p.updateScene(pedido),
        closePoc: () => p.closePoc(),
        showCard: (cartao) => p.showCard(cartao),
        openInspection: (pedido) => p.openInspection(pedido),
        openingReport: () => p.openingReport(),
        quadroAbrir: (pedido) => p.quadroAbrir(pedido),
        quadroPosicao: (posicao) => p.quadroPosicao(posicao),
        quadroCena: (pedido) => p.quadroCena(pedido),
        quadroRitmo: (r) => p.quadroRitmo(r),
        quadroGesto: (g) => p.quadroGesto(g),
        quadroFechar: () => p.quadroFechar(),
        aoEvento: (ouvinte) => p.addListener('event', ouvinte),
      };
      return ponte;
    } catch {
      return null;
    }
  })();
  return ponteCache;
}

function usuarioForcouCanvas2d(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(CHAVE_FORCAR_CANVAS2D) === '1';
  } catch {
    return false;
  }
}

const DECISAO_CANVAS2D_FORCADO: DecisaoMotorSimulador = Object.freeze({
  motorAtivo: 'canvas2d',
  vulkanCompativel: false,
  motivoFallback: 'forcado_pelo_usuario',
  tierRecomendado: 0,
  capacidades: null,
  resumo: 'Canvas 2D escolhido (Vulkan não verificado)',
});

/** Consulta assincrona protegida por timeout, garantindo fallback Canvas 2D em qualquer falha. */
export function consultarMotorSimulador(
  opcoes?: { forcarAtualizacao?: boolean; timeoutMs?: number },
): Promise<DecisaoMotorSimulador> {
  const forcar = Boolean(opcoes?.forcarAtualizacao);
  if (!forcar && decisaoCache) return decisaoCache;

  const promessa = (async (): Promise<DecisaoMotorSimulador> => {
    const forcar2d = usuarioForcouCanvas2d();
    try {
      const { Capacitor } = await import('@capacitor/core');
      const nativo = Capacitor.isNativePlatform();
      if (!nativo) {
        return avaliarMotorSimulador(null, { nativo: false, pluginDisponivel: false });
      }
      const disponivel = Capacitor.isPluginAvailable('SimuladorVulkan');
      if (!disponivel) {
        return avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: false });
      }
      // Canvas 2D forcado: nao carrega a biblioteca nativa nem cria uma instancia Vulkan a toa.
      if (forcar2d && !forcar) return DECISAO_CANVAS2D_FORCADO;
      const ponte = await ponteSimuladorVulkan();
      if (!ponte) {
        return avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: false });
      }

      const limiteMs = opcoes?.timeoutMs ?? 3000;
      const caps = await Promise.race<CapacidadesVulkanNativas | null>([
        ponte.capabilities({ forceRefresh: forcar }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), limiteMs)),
      ]);

      if (!caps) {
        return avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: true, erroPonte: true });
      }
      return avaliarMotorSimulador(caps, {
        nativo: true,
        pluginDisponivel: true,
        forcarCanvas2d: forcar2d,
      });
    } catch {
      return avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: true, erroPonte: true });
    }
  })();

  if (!forcar) decisaoCache = promessa;
  return promessa;
}

const DECISAO_INICIAL_CANVAS2D: DecisaoMotorSimulador = Object.freeze({
  motorAtivo: 'canvas2d',
  vulkanCompativel: false,
  motivoFallback: 'web_ou_pwa',
  tierRecomendado: 0,
  capacidades: null,
  resumo: 'Canvas 2D',
});

/**
 * Hook nao bloqueante: inicia imediatamente com o Canvas 2D (zero atraso no primeiro quadro)
 * e atualiza em segundo plano o resultado da deteccao nativa Vulkan quando rodando no APK.
 */
export function useMotorSimulador(): DecisaoMotorSimulador {
  const [decisao, setDecisao] = useState<DecisaoMotorSimulador>(DECISAO_INICIAL_CANVAS2D);
  useEffect(() => {
    let vivo = true;
    consultarMotorSimulador().then((d) => {
      if (vivo) setDecisao(d);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return decisao;
}

/** A PoC 2D so aparece com um APK que a traga, GPU compativel e sem Canvas 2D forcado. */
export function pocVulkanDisponivel(d: DecisaoMotorSimulador): boolean {
  return d.vulkanCompativel && d.motivoFallback !== 'forcado_pelo_usuario' && d.capacidades?.pocAvailable === true;
}

/** O simulador em Vulkan so aparece se o APK desenha exatamente a versao de cena deste codigo. */
export function simuladorVulkanDisponivel(d: DecisaoMotorSimulador): boolean {
  return d.vulkanCompativel && d.motivoFallback !== 'forcado_pelo_usuario'
    && d.capacidades?.simuladorVersao === VERSAO_CENA;
}

export { APK_COM_SIMULADOR_VULKAN };

export type SituacaoSimuladorVulkan =
  | { tipo: 'nada' }
  | { tipo: 'disponivel' }
  | { tipo: 'precisa-apk'; preciso: number }
  | { tipo: 'indisponivel'; motivo: string };

/**
 * O que mostrar no lugar do botão. A parte web atualiza sozinha e o motor só vem no APK: sem este aviso,
 * um APK antigo mostra a novidade no histórico e nenhum botão. `apk` = 0 quando ainda não se sabe o número.
 */
export function situacaoSimuladorVulkan(d: DecisaoMotorSimulador, apk: number): SituacaoSimuladorVulkan {
  if (d.motivoFallback === 'web_ou_pwa') return { tipo: 'nada' };
  if (simuladorVulkanDisponivel(d)) return { tipo: 'disponivel' };
  const precisaApk = { tipo: 'precisa-apk', preciso: APK_COM_SIMULADOR_VULKAN } as const;
  if (apk > 0 && apk < APK_COM_SIMULADOR_VULKAN) return precisaApk;
  if (d.motivoFallback === 'plugin_ausente_apk_antigo') {
    // Com o APK certo já instalado, mandar instalar o mesmo de novo não resolve nada.
    return apk > 0
      ? { tipo: 'indisponivel', motivo: `o APK ${nomeApk(apk)} está instalado, mas o motor do Vulkan não respondeu; feche o app por completo e abra de novo` }
      : precisaApk;
  }
  if (d.motivoFallback === 'erro_ponte') {
    return { tipo: 'indisponivel', motivo: 'a consulta à placa de vídeo não respondeu; feche o app e abra de novo' };
  }
  if (d.motivoFallback === 'forcado_pelo_usuario' || !d.vulkanCompativel) return { tipo: 'indisponivel', motivo: d.resumo };
  if ((d.capacidades?.simuladorVersao ?? 0) < VERSAO_CENA) {
    return apk > 0
      ? { tipo: 'indisponivel', motivo: `o motor do APK ${nomeApk(apk)} é de outra versão do simulador` }
      : precisaApk;
  }
  return { tipo: 'indisponivel', motivo: 'o APK é mais novo que esta parte do app; procure atualização' };
}

// ── Cena com a tela aberta (V0.2 2A) ────────────────────────────────────────

/** A cena que o motor tem agora; nula com o simulador fechado. */
let cenaNoMotor: string | null = null;
let proximaCena: PedidoSimuladorVulkan | null = null;
let envioEmCurso: Promise<void> | null = null;

const chaveDoPedido = (p: PedidoSimuladorVulkan): string =>
  `${p.title}\n${p.scene}\n${p.sceneLandscape ?? ''}\n${JSON.stringify(p.fullScreen ?? null)}`;

function esquecerCena(): void {
  cenaNoMotor = null;
  proximaCena = null;
}

/**
 * Manda ao simulador aberto a cena atual. Um envio por vez: do que mudar enquanto isso, só a mais nova segue.
 * Cena igual à do motor não é enviada. APK sem `updateScene` fica com a cena da abertura.
 */
export function atualizarSimuladorVulkan(pedido: PedidoSimuladorVulkan): Promise<void> {
  if (cenaNoMotor === null) return Promise.resolve();
  proximaCena = pedido;
  envioEmCurso ??= enviarCenas();
  return envioEmCurso;
}

async function enviarCenas(): Promise<void> {
  try {
    const ponte = await ponteSimuladorVulkan();
    while (ponte && proximaCena) {
      const pedido = proximaCena;
      proximaCena = null;
      const chave = chaveDoPedido(pedido);
      if (chave === cenaNoMotor) continue;
      try {
        const r = await ponte.updateScene(pedido);
        // Fechou enquanto respondia: nada a lembrar.
        if (cenaNoMotor !== null && r.open && !r.reason) cenaNoMotor = chave;
      } catch {
        // APK anterior à 2A: fica a cena aberta.
      }
    }
  } finally {
    envioEmCurso = null;
  }
}

// ── Toque e inspeção (V0.2 2B.3) ────────────────────────────────────────────

async function comSimuladorAberto(enviar: (ponte: PonteSimuladorVulkan) => Promise<unknown>): Promise<void> {
  if (cenaNoMotor === null) return;
  try {
    const ponte = await ponteSimuladorVulkan();
    if (ponte && cenaNoMotor !== null) await enviar(ponte);
  } catch {
    // APK sem cartão ou inspeção: o desenho continua na tela.
  }
}

export function mostrarCartaoVulkan(cartao: CartaoVulkan): Promise<void> {
  return comSimuladorAberto((ponte) => ponte.showCard(cartao));
}

export function abrirInspecaoVulkan(pedido: PedidoInspecaoVulkan): Promise<void> {
  return comSimuladorAberto((ponte) => ponte.openInspection(pedido));
}

let ouvintePoc: { remove(): Promise<void> } | null = null;

async function soltarOuvintePoc(): Promise<void> {
  const atual = ouvintePoc;
  ouvintePoc = null;
  await atual?.remove();
}

let aberturaEmCurso: Promise<{ aberta: boolean; motivo: string }> | null = null;

/**
 * Abre a PoC 2D nativa. `aoFechar` e chamado uma vez quando ela sai da tela; o motivo vem vazio
 * no fechamento pelo usuario e preenchido quando o app voltou ao Canvas 2D por falha.
 */
export function abrirPocVulkan(aoFechar: (motivo: string) => void): Promise<{ aberta: boolean; motivo: string }> {
  return abrirUmaVez((ponte) => ponte.openPoc(), aoFechar);
}

/** Abre o simulador em Vulkan com a cena pronta; o fechamento segue o mesmo contrato da PoC. */
export function abrirSimuladorVulkan(
  pedido: PedidoSimuladorVulkan,
  aoFechar: (motivo: string) => void,
  aoInteragir?: (e: EventoPocVulkan) => void,
): Promise<{ aberta: boolean; motivo: string }> {
  return abrirUmaVez(async (ponte) => {
    const r = await ponte.openSimulator(pedido);
    if (r.open) cenaNoMotor = chaveDoPedido(pedido);
    return r;
  }, aoFechar, aoInteragir);
}

type Abertura = (ponte: PonteSimuladorVulkan) => Promise<RespostaPocVulkan>;

function abrirUmaVez(pedir: Abertura, aoFechar: (motivo: string) => void,
  aoInteragir?: (e: EventoPocVulkan) => void): Promise<{ aberta: boolean; motivo: string }> {
  // Toque duplo: a segunda chamada recebe o resultado da primeira, sem outro ouvinte.
  aberturaEmCurso ??= abrir(pedir, aoFechar, aoInteragir).finally(() => {
    aberturaEmCurso = null;
  });
  return aberturaEmCurso;
}

async function abrir(pedir: Abertura, aoFechar: (motivo: string) => void,
  aoInteragir?: (e: EventoPocVulkan) => void): Promise<{ aberta: boolean; motivo: string }> {
  try {
    const ponte = await ponteSimuladorVulkan();
    if (!ponte) return { aberta: false, motivo: 'erro_ponte' };
    await soltarOuvintePoc();
    let motivoFalha = '';
    ouvintePoc = await ponte.aoEvento((e) => {
      if (e.type === 'selected' || e.type === 'inspect' || e.type === 'inspectClosed' || e.type === 'choice') aoInteragir?.(e);
      if (e.type === 'fallbackActivated') motivoFalha = e.reason;
      if (e.type === 'closed') {
        esquecerCena();
        void soltarOuvintePoc();
        aoFechar(motivoFalha);
      }
    });
    const r = await pedir(ponte);
    if (!r.open) await soltarOuvintePoc();
    return { aberta: r.open, motivo: r.open ? '' : r.reason };
  } catch (e) {
    await soltarOuvintePoc().catch(() => {});
    const detalhe = e instanceof Error && e.message ? `: ${e.message}` : '';
    return { aberta: false, motivo: `erro_ponte${detalhe}` };
  }
}

/** Como terminou a última abertura no celular; `interrompida` = o app fechou no meio dela. */
export interface DiarioAberturaVulkan {
  status: 'nada' | 'abriu' | 'falhou' | 'interrompida';
  text: string;
}

/** O diário da última abertura, gravado pela parte nativa. Nulo no navegador e nos APKs que não o têm. */
export async function lerDiarioVulkan(): Promise<DiarioAberturaVulkan | null> {
  try {
    const ponte = await ponteSimuladorVulkan();
    return (await ponte?.openingReport()) ?? null;
  } catch {
    return null; // APK anterior ao 0.1.200
  }
}

export async function fecharPocVulkan(): Promise<void> {
  esquecerCena();
  try {
    await (await ponteSimuladorVulkan())?.closePoc();
  } catch {
    // Sem ponte nao ha o que fechar.
  }
}
