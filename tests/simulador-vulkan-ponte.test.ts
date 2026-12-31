import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nomeApk } from '../src/atualizacao/regras';
import {
  ABI_SIMULADOR_VULKAN,
  CHAVE_FORCAR_CANVAS2D,
  abrirPocVulkan,
  abrirSimuladorVulkan,
  atualizarSimuladorVulkan,
  abrirInspecaoVulkan,
  lerDiarioVulkan,
  mostrarCartaoVulkan,
  simuladorVulkanDisponivel,
  avaliarMotorSimulador,
  consultarMotorSimulador,
  fecharPocVulkan,
  pocVulkanDisponivel,
  limparCacheSimuladorVulkanParaTestes,
  ponteSimuladorVulkan,
  situacaoSimuladorVulkan,
  APK_COM_SIMULADOR_VULKAN,
  type CapacidadesVulkanNativas,
  type ContextoAvaliacaoVulkan,
} from '../src/ui/simulador/native/ponteVulkan';
import { VERSAO_CENA } from '../src/ui/simulador/native/cenaVulkan';

const estadoMock = {
  nativo: true,
  disponivel: true,
  chamadas: [] as string[],
  pedidos: [] as unknown[],
  respostaCapabilities: null as (() => Promise<CapacidadesVulkanNativas>) | null,
  respostaOpenPoc: null as (() => Promise<{ open: boolean; reason: string }>) | null,
  ouvintes: [] as Array<(e: { type: string; reason: string }) => void>,
  atualizacoes: [] as unknown[],
  respostaUpdate: null as ((pedido: unknown) => Promise<{ open: boolean; reason: string }>) | null,
  respostaDiario: null as (() => Promise<{ status: string; text: string }>) | null,
  respostaInteracao: null as (() => Promise<{ open: boolean; reason: string }>) | null,
};

vi.mock('@capacitor/core', () => {
  const plugin = new Proxy({}, {
    get: (_, nome) => (...args: unknown[]) => {
      const chave = String(nome);
      estadoMock.chamadas.push(chave);
      if (chave === 'capabilities' && estadoMock.respostaCapabilities) {
        return estadoMock.respostaCapabilities();
      }
      if ((chave === 'openPoc' || chave === 'openSimulator') && estadoMock.respostaOpenPoc) {
        estadoMock.pedidos.push(args[0]);
        return estadoMock.respostaOpenPoc();
      }
      if (chave === 'openingReport' && estadoMock.respostaDiario) return estadoMock.respostaDiario();
      if (chave === 'closePoc') return Promise.resolve({ open: false, reason: '' });
      if (chave === 'showCard' || chave === 'openInspection') {
        estadoMock.pedidos.push(args[0]);
        return estadoMock.respostaInteracao?.() ?? Promise.resolve({ open: true, reason: '' });
      }
      if (chave === 'updateScene') {
        estadoMock.atualizacoes.push(args[0]);
        return estadoMock.respostaUpdate?.(args[0]) ?? Promise.resolve({ open: true, reason: '' });
      }
      if (chave === 'addListener') {
        const ouvinte = args[1] as (typeof estadoMock.ouvintes)[number];
        estadoMock.ouvintes.push(ouvinte);
        return Promise.resolve({
          remove: async () => {
            estadoMock.ouvintes = estadoMock.ouvintes.filter((o) => o !== ouvinte);
          },
        });
      }
      // Igual ao Proxy real do Capacitor: qualquer propriedade (ate `then`) devolve funcao/promessa pendente.
      return new Promise(() => {});
    },
  });
  return {
    Capacitor: {
      isNativePlatform: () => estadoMock.nativo,
      isPluginAvailable: (nome: string) => nome === 'SimuladorVulkan' && estadoMock.disponivel,
    },
    registerPlugin: () => plugin,
  };
});

function capsBase(parcial: Partial<CapacidadesVulkanNativas> = {}): CapacidadesVulkanNativas {
  return {
    abiVersion: ABI_SIMULADOR_VULKAN,
    stage: 'V0.1-parte1-infra-caps',
    nativeLoaded: true,
    vulkanLoaderAvailable: true,
    supported: true,
    avp2022Compliant: true,
    blocklisted: false,
    softwareGpu: false,
    rendererReady: false,
    fallback: 'canvas2d',
    reason: 'ok_vulkan_ready_canvas2d_active_v01_part1',
    tierRecommended: 3,
    instanceApiVersion: '1.3.275',
    deviceApiVersion: '1.3.128',
    vendorId: 0x5143,
    deviceId: 0x43050a01,
    driverVersionRaw: 1,
    driverVersion: '512.800.0',
    deviceName: 'Adreno (TM) 830',
    deviceType: 'integrated_gpu',
    physicalDeviceCount: 1,
    ...parcial,
  };
}

describe('ponteSimuladorVulkan e fallback Canvas 2D', () => {
  beforeEach(() => {
    limparCacheSimuladorVulkanParaTestes();
    estadoMock.nativo = true;
    estadoMock.disponivel = true;
    estadoMock.chamadas = [];
    estadoMock.pedidos = [];
    estadoMock.respostaCapabilities = null;
    estadoMock.respostaOpenPoc = null;
    estadoMock.ouvintes = [];
  });

  it('nao trava no Proxy do Capacitor (nao acessa `then` no objeto registrado)', async () => {
    const limite = new Promise((r) => setTimeout(() => r('travou'), 400));
    const res = await Promise.race([
      ponteSimuladorVulkan().then((p) => (p ? 'ok' : 'null')),
      limite,
    ]);
    expect(res).toBe('ok');
    expect(estadoMock.chamadas).not.toContain('then');
  });

  it('usa Canvas 2D automaticamente na Web / PWA / HTML offline', () => {
    const d = avaliarMotorSimulador(null, { nativo: false, pluginDisponivel: false });
    expect(d.motorAtivo).toBe('canvas2d');
    expect(d.vulkanCompativel).toBe(false);
    expect(d.motivoFallback).toBe('web_ou_pwa');
  });

  it('usa Canvas 2D automaticamente em APK antigo sem o plugin SimuladorVulkan', () => {
    const d = avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: false });
    expect(d.motorAtivo).toBe('canvas2d');
    expect(d.motivoFallback).toBe('plugin_ausente_apk_antigo');
  });

  it('trata biblioteca nativa ausente (ex.: aparelho 32-bit) e divergencia de ABI com fallback Canvas 2D', () => {
    const semSo = avaliarMotorSimulador(
      capsBase({ nativeLoaded: false, abiVersion: 0, supported: false }),
      { nativo: true, pluginDisponivel: true },
    );
    expect(semSo.motorAtivo).toBe('canvas2d');
    expect(semSo.vulkanCompativel).toBe(false);
    expect(semSo.motivoFallback).toBe('biblioteca_nativa_indisponivel');

    const abiDiferente = avaliarMotorSimulador(
      capsBase({ abiVersion: ABI_SIMULADOR_VULKAN + 1 }),
      { nativo: true, pluginDisponivel: true },
    );
    expect(abiDiferente.motorAtivo).toBe('canvas2d');
    expect(abiDiferente.vulkanCompativel).toBe(false);
    expect(abiDiferente.motivoFallback).toBe('abi_incompativel');
  });

  it('rejeita driver em blocklist, GPU por software e GPU sem AVP 2022 mantendo Canvas 2D', () => {
    expect(
      avaliarMotorSimulador(capsBase({ blocklisted: true, supported: false }), { nativo: true, pluginDisponivel: true }).motivoFallback,
    ).toBe('driver_bloqueado');

    expect(
      avaliarMotorSimulador(capsBase({ softwareGpu: true, supported: false }), { nativo: true, pluginDisponivel: true }).motivoFallback,
    ).toBe('rasterizador_software');

    expect(
      avaliarMotorSimulador(capsBase({ avp2022Compliant: false, supported: false }), { nativo: true, pluginDisponivel: true }).motivoFallback,
    ).toBe('gpu_incompativel');
  });

  it('na V0.1 Parte 1 reconhece Adreno 830 Tier 3 como compativel, mantendo Canvas 2D ativo ate o renderizador entrar', async () => {
    estadoMock.respostaCapabilities = async () => capsBase();
    const d = await consultarMotorSimulador({ forcarAtualizacao: true });
    expect(d.vulkanCompativel).toBe(true);
    expect(d.tierRecomendado).toBe(3);
    expect(d.motorAtivo).toBe('canvas2d');
    expect(d.motivoFallback).toBe('renderizador_v01_em_implantacao');
    expect(d.resumo).toContain('Adreno (TM) 830');
    expect(d.resumo).toContain('Tier 3');
  });

  it('ativa Vulkan quando rendererReady=true, exceto quando o usuario forca Canvas 2D', () => {
    const pronto = avaliarMotorSimulador(capsBase({ rendererReady: true }), {
      nativo: true,
      pluginDisponivel: true,
      forcarCanvas2d: false,
    });
    expect(pronto.motorAtivo).toBe('vulkan');
    expect(pronto.motivoFallback).toBeNull();

    const forcado = avaliarMotorSimulador(capsBase({ rendererReady: true }), {
      nativo: true,
      pluginDisponivel: true,
      forcarCanvas2d: true,
    });
    expect(forcado.motorAtivo).toBe('canvas2d');
    expect(forcado.motivoFallback).toBe('forcado_pelo_usuario');
  });

  it('cai para Canvas 2D sem travar se a chamada nativa falhar ou estourar o timeout', async () => {
    estadoMock.respostaCapabilities = () => Promise.reject(new Error('falha JNI'));
    const falha = await consultarMotorSimulador({ forcarAtualizacao: true });
    expect(falha.motorAtivo).toBe('canvas2d');
    expect(falha.motivoFallback).toBe('erro_ponte');

    estadoMock.respostaCapabilities = () => new Promise(() => {});
    const timeout = await consultarMotorSimulador({ forcarAtualizacao: true, timeoutMs: 30 });
    expect(timeout.motorAtivo).toBe('canvas2d');
    expect(timeout.motivoFallback).toBe('erro_ponte');
  });

  it('so oferece a PoC 2D quando o APK a anuncia, a GPU serve e o Canvas 2D nao foi forcado', () => {
    const contexto = { nativo: true, pluginDisponivel: true };
    expect(pocVulkanDisponivel(avaliarMotorSimulador(capsBase({ pocAvailable: true }), contexto))).toBe(true);
    // APK da Parte 1: o campo nao existe.
    expect(pocVulkanDisponivel(avaliarMotorSimulador(capsBase(), contexto))).toBe(false);
    expect(
      pocVulkanDisponivel(avaliarMotorSimulador(capsBase({ pocAvailable: true, supported: false }), contexto)),
    ).toBe(false);
    expect(
      pocVulkanDisponivel(avaliarMotorSimulador(capsBase({ pocAvailable: true }), { ...contexto, forcarCanvas2d: true })),
    ).toBe(false);
    expect(pocVulkanDisponivel(avaliarMotorSimulador(null, { nativo: false, pluginDisponivel: false }))).toBe(false);
  });

  it('com Canvas 2D forcado, nem carrega o motor nativo', async () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === CHAVE_FORCAR_CANVAS2D ? '1' : null) });
    try {
      const d = await consultarMotorSimulador();
      expect(d.motorAtivo).toBe('canvas2d');
      expect(d.motivoFallback).toBe('forcado_pelo_usuario');
      expect(pocVulkanDisponivel(d)).toBe(false);
      expect(estadoMock.chamadas).not.toContain('capabilities');
      // Um pedido explicito (diagnostico) ainda sonda o aparelho.
      estadoMock.respostaCapabilities = async () => capsBase();
      await consultarMotorSimulador({ forcarAtualizacao: true });
      expect(estadoMock.chamadas).toContain('capabilities');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('a recuperacao da GPU nao fecha a PoC; so o fechamento religa o Canvas 2D, com o motivo', async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    const fechamentos: string[] = [];
    await abrirPocVulkan((motivo) => fechamentos.push(motivo));
    const ouvinte = estadoMock.ouvintes[0];
    for (const type of ['ready', 'recovering', 'recovered', 'recovering']) ouvinte({ type, reason: '' });
    expect(fechamentos).toEqual([]);
    expect(estadoMock.ouvintes).toHaveLength(1);
    ouvinte({ type: 'fallbackActivated', reason: 'recovery_timeout' });
    ouvinte({ type: 'closed', reason: '' });
    expect(fechamentos).toEqual(['recovery_timeout']);
  });

  it('abre a PoC, avisa quando ela fecha e nao acumula ouvintes', async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    const fechamentos: string[] = [];
    await abrirPocVulkan((motivo) => fechamentos.push(motivo));
    const segunda = await abrirPocVulkan((motivo) => fechamentos.push(motivo));
    expect(segunda.aberta).toBe(true);
    expect(estadoMock.ouvintes).toHaveLength(1);

    estadoMock.ouvintes[0]({ type: 'ready', reason: '' });
    expect(fechamentos).toEqual([]);
    estadoMock.ouvintes[0]({ type: 'closed', reason: '' });
    expect(fechamentos).toEqual(['']);
    expect(estadoMock.ouvintes).toHaveLength(0);
  });

  it('toque duplo durante a abertura abre uma vez, com um ouvinte e um aviso de fechamento', async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    const fechamentos: string[] = [];
    const aoFechar = (motivo: string) => fechamentos.push(motivo);
    await Promise.all([abrirPocVulkan(aoFechar), abrirPocVulkan(aoFechar)]);
    expect(estadoMock.ouvintes).toHaveLength(1);
    expect(estadoMock.chamadas.filter((c) => c === 'openPoc')).toHaveLength(1);
    estadoMock.ouvintes[0]({ type: 'closed', reason: '' });
    expect(fechamentos).toEqual(['']);
  });

  it('informa o motivo quando o nativo volta para o Canvas 2D', async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    const fechamentos: string[] = [];
    await abrirPocVulkan((motivo) => fechamentos.push(motivo));
    const ouvinte = estadoMock.ouvintes[0];
    ouvinte({ type: 'fallbackActivated', reason: 'device_lost' });
    ouvinte({ type: 'closed', reason: '' });
    expect(fechamentos).toEqual(['device_lost']);
  });

  it('nao deixa ouvinte para tras quando a PoC nao abre ou a ponte falha', async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: false, reason: 'gpu_incompativel' });
    expect(await abrirPocVulkan(() => {})).toEqual({ aberta: false, motivo: 'gpu_incompativel' });
    expect(estadoMock.ouvintes).toHaveLength(0);

    estadoMock.respostaOpenPoc = () => Promise.reject(new Error('falha'));
    expect(await abrirPocVulkan(() => {})).toEqual({ aberta: false, motivo: 'erro_ponte: falha' });
    expect(estadoMock.ouvintes).toHaveLength(0);

    await fecharPocVulkan();
    expect(estadoMock.chamadas).toContain('closePoc');
  });

  it('so oferece o simulador em Vulkan quando o APK desenha a mesma versao de cena', () => {
    const contexto = { nativo: true, pluginDisponivel: true };
    const com = (parcial: Partial<CapacidadesVulkanNativas>) => avaliarMotorSimulador(capsBase(parcial), contexto);
    expect(simuladorVulkanDisponivel(com({ simuladorVersao: VERSAO_CENA }))).toBe(true);
    expect(simuladorVulkanDisponivel(com({ pocAvailable: true }))).toBe(false); // APK anterior, so com a PoC
    expect(simuladorVulkanDisponivel(com({ simuladorVersao: VERSAO_CENA - 1 }))).toBe(false); // APK com a cena anterior
    expect(simuladorVulkanDisponivel(com({ simuladorVersao: VERSAO_CENA, supported: false }))).toBe(false);
    expect(simuladorVulkanDisponivel(
      avaliarMotorSimulador(capsBase({ simuladorVersao: VERSAO_CENA }), { ...contexto, forcarCanvas2d: true }))).toBe(false);
  });

  it('abre o simulador com a cena e o titulo, e avisa quando ele fecha', async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    const fechamentos: string[] = [];
    const r = await abrirSimuladorVulkan({ scene: 'UlNDMQ==', title: 'Falta de gás' }, (m) => fechamentos.push(m));
    expect(r).toEqual({ aberta: true, motivo: '' });
    expect(estadoMock.chamadas).toContain('openSimulator');
    expect(estadoMock.chamadas).not.toContain('openPoc');
    expect(estadoMock.pedidos).toEqual([{ scene: 'UlNDMQ==', title: 'Falta de gás' }]);
    estadoMock.ouvintes[0]({ type: 'closed', reason: '' });
    expect(fechamentos).toEqual(['']);
    expect(estadoMock.ouvintes).toHaveLength(0);
  });
});

describe('atualizar a cena com o simulador Vulkan aberto', () => {
  const pedido = (scene: string, title = 'Normal') => ({ scene, title });
  const abrir = async () => {
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    await abrirSimuladorVulkan(pedido('A'), () => {});
  };

  beforeEach(async () => {
    limparCacheSimuladorVulkanParaTestes();
    await fecharPocVulkan();
    estadoMock.nativo = true;
    estadoMock.disponivel = true;
    estadoMock.chamadas = [];
    estadoMock.atualizacoes = [];
    estadoMock.ouvintes = [];
    estadoMock.respostaUpdate = null;
  });

  it('não envia nada com o simulador fechado', async () => {
    await atualizarSimuladorVulkan(pedido('B'));
    expect(estadoMock.atualizacoes).toEqual([]);
  });

  it('não reenvia a cena que o motor já tem e envia cena, paisagem ou título novos', async () => {
    await abrir();
    await atualizarSimuladorVulkan(pedido('A'));
    expect(estadoMock.atualizacoes).toEqual([]);
    await atualizarSimuladorVulkan(pedido('B'));
    await atualizarSimuladorVulkan(pedido('B'));
    await atualizarSimuladorVulkan(pedido('B', 'Falta de gás'));
    await atualizarSimuladorVulkan({ ...pedido('B', 'Falta de gás'), sceneLandscape: 'L' });
    expect(estadoMock.atualizacoes).toEqual([
      pedido('B'), pedido('B', 'Falta de gás'), { ...pedido('B', 'Falta de gás'), sceneLandscape: 'L' },
    ]);
  });

  it('envia um de cada vez e só o mais novo do que se acumulou', async () => {
    await abrir();
    const soltar: Array<() => void> = [];
    estadoMock.respostaUpdate = () => new Promise((r) => soltar.push(() => r({ open: true, reason: '' })));
    const primeiro = atualizarSimuladorVulkan(pedido('B'));
    await vi.waitFor(() => expect(soltar).toHaveLength(1));
    void atualizarSimuladorVulkan(pedido('C'));
    void atualizarSimuladorVulkan(pedido('D'));
    expect(estadoMock.atualizacoes).toEqual([pedido('B')]);
    soltar[0]();
    await vi.waitFor(() => expect(soltar).toHaveLength(2));
    soltar[1]();
    await primeiro;
    expect(estadoMock.atualizacoes).toEqual([pedido('B'), pedido('D')]);
  });

  it('APK sem updateScene ou motor que recusa: fica a cena aberta, sem erro, e uma nova tentativa é possível', async () => {
    await abrir();
    estadoMock.respostaUpdate = () => Promise.reject(new Error('"SimuladorVulkan.updateScene()" is not implemented on android'));
    await expect(atualizarSimuladorVulkan(pedido('B'))).resolves.toBeUndefined();
    estadoMock.respostaUpdate = async () => ({ open: true, reason: 'invalid_scene' });
    await atualizarSimuladorVulkan(pedido('B'));
    estadoMock.respostaUpdate = null;
    await atualizarSimuladorVulkan(pedido('B'));
    await atualizarSimuladorVulkan(pedido('B'));
    expect(estadoMock.atualizacoes).toHaveLength(3);
  });

  it('depois de fechar (pelo botão ou pelo app) não envia mais', async () => {
    await abrir();
    estadoMock.ouvintes[0]({ type: 'closed', reason: '' });
    await atualizarSimuladorVulkan(pedido('B'));
    await abrir();
    await fecharPocVulkan();
    await atualizarSimuladorVulkan(pedido('C'));
    expect(estadoMock.atualizacoes).toEqual([]);
  });
});

describe('toque e inspeção com o simulador aberto (V0.2 2B.3)', () => {
  const cartao = { part: 'compressor', title: 'Compressor', subtitle: '', alert: '', critical: false,
    sections: [], footer: '', canInspect: true };
  const inspecao = { part: 'compressor', scene: 'S', sceneLandscape: 'L', title: 'Inspeção' };

  beforeEach(() => {
    limparCacheSimuladorVulkanParaTestes();
    estadoMock.nativo = true;
    estadoMock.disponivel = true;
    estadoMock.pedidos = [];
    estadoMock.ouvintes = [];
    estadoMock.respostaOpenPoc = async () => ({ open: true, reason: '' });
    estadoMock.respostaInteracao = null;
  });

  it('entrega os toques a quem abriu, sem confundir com os eventos de abrir e fechar', async () => {
    const toques: unknown[] = [];
    const fechou: string[] = [];
    await abrirSimuladorVulkan({ scene: 'A', title: 'T' }, (m) => fechou.push(m), (e) => toques.push(e.type));
    for (const type of ['ready', 'selected', 'inspect', 'inspectClosed'] as const) {
      estadoMock.ouvintes[0]({ type, reason: '' });
    }
    expect(toques).toEqual(['selected', 'inspect', 'inspectClosed']);
    expect(fechou).toEqual([]);
  });

  it('manda cartão e inspeção só com o simulador aberto, e engole a falha de um APK sem eles', async () => {
    await mostrarCartaoVulkan(cartao);
    await abrirInspecaoVulkan(inspecao);
    expect(estadoMock.pedidos).toEqual([]);
    await abrirSimuladorVulkan({ scene: 'A', title: 'T' }, () => {});
    await mostrarCartaoVulkan(cartao);
    await abrirInspecaoVulkan(inspecao);
    expect(estadoMock.pedidos.slice(1)).toEqual([cartao, inspecao]);
    estadoMock.respostaInteracao = () => Promise.reject(new Error('not implemented'));
    await expect(mostrarCartaoVulkan(cartao)).resolves.toBeUndefined();
    await expect(abrirInspecaoVulkan(inspecao)).resolves.toBeUndefined();
  });
});

describe('o que mostrar no lugar do botão do simulador Vulkan', () => {
  const noApp = (caps: CapacidadesVulkanNativas | null, extra: Partial<ContextoAvaliacaoVulkan> = {}) =>
    avaliarMotorSimulador(caps, { nativo: true, pluginDisponivel: true, ...extra });
  const com = (parcial: Partial<CapacidadesVulkanNativas> = {}) => capsBase({ simuladorVersao: VERSAO_CENA, ...parcial });

  it('não mostra nada no navegador nem enquanto a consulta não voltou', () => {
    expect(situacaoSimuladorVulkan(avaliarMotorSimulador(null, { nativo: false, pluginDisponivel: false }), 0))
      .toEqual({ tipo: 'nada' });
  });

  it('mostra o botão quando o APK desenha esta cena', () => {
    expect(situacaoSimuladorVulkan(noApp(com()), 181)).toEqual({ tipo: 'disponivel' });
  });

  it('pede o APK novo quando o instalado não traz o simulador, mesmo com a parte web atualizada', () => {
    const semPlugin = avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: false });
    expect(situacaoSimuladorVulkan(semPlugin, 173)).toEqual({ tipo: 'precisa-apk', preciso: APK_COM_SIMULADOR_VULKAN });
    expect(situacaoSimuladorVulkan(semPlugin, 0)).toEqual({ tipo: 'precisa-apk', preciso: APK_COM_SIMULADOR_VULKAN });
    expect(situacaoSimuladorVulkan(noApp(com({ simuladorVersao: VERSAO_CENA - 1 })), 0))
      .toEqual({ tipo: 'precisa-apk', preciso: APK_COM_SIMULADOR_VULKAN });
    expect(situacaoSimuladorVulkan(noApp(null, { erroPonte: true }), 159))
      .toEqual({ tipo: 'precisa-apk', preciso: APK_COM_SIMULADOR_VULKAN });
  });

  it('com o APK certo, diz o motivo em vez de mandar instalar de novo', () => {
    const semPlugin = avaliarMotorSimulador(null, { nativo: true, pluginDisponivel: false });
    for (const apk of [APK_COM_SIMULADOR_VULKAN, APK_COM_SIMULADOR_VULKAN + 8]) {
      const r = situacaoSimuladorVulkan(semPlugin, apk);
      expect(r).toMatchObject({ tipo: 'indisponivel' });
      expect(r.tipo === 'indisponivel' && r.motivo).toContain(nomeApk(apk));
      expect(situacaoSimuladorVulkan(noApp(com({ simuladorVersao: VERSAO_CENA - 1 })), apk)).toMatchObject({ tipo: 'indisponivel' });
    }
    const gpu = situacaoSimuladorVulkan(noApp(com({ supported: false, avp2022Compliant: false, simuladorVersao: 0, reason: 'sem_avp' })), APK_COM_SIMULADOR_VULKAN);
    expect(gpu).toMatchObject({ tipo: 'indisponivel' });
    expect(gpu.tipo === 'indisponivel' && gpu.motivo).toContain('sem_avp');
    expect(situacaoSimuladorVulkan(noApp(null, { erroPonte: true }), APK_COM_SIMULADOR_VULKAN)).toMatchObject({ tipo: 'indisponivel' });
    expect(situacaoSimuladorVulkan(noApp(com(), { forcarCanvas2d: true }), APK_COM_SIMULADOR_VULKAN)).toMatchObject({ tipo: 'indisponivel' });
  });
});

describe('diário da abertura', () => {
  beforeEach(() => limparCacheSimuladorVulkanParaTestes());

  it('APK sem o diário não mostra nada nem quebra a tela', async () => {
    estadoMock.nativo = true;
    estadoMock.disponivel = true;
    estadoMock.respostaDiario = () => Promise.reject(new Error('not implemented'));
    expect(await lerDiarioVulkan()).toBeNull();
  });

  it('devolve como a última abertura terminou', async () => {
    estadoMock.nativo = true;
    estadoMock.disponivel = true;
    estadoMock.respostaDiario = async () => ({ status: 'interrompida', text: 'motor +5 ms: montando o programa de desenho' });
    expect((await lerDiarioVulkan())?.status).toBe('interrompida');
  });
});
