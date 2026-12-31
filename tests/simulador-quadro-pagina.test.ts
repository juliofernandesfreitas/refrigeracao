/** Vulkan dentro da página do Simulador: quando usar, o que dizer quando não dá, onde fica o quadro e que peça é o foco. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_MOTOR, gravarMotor, lerMotor } from '../src/ui/simulador/motorGrafico';
import { avaliarMotorSimulador, type CapacidadesVulkanNativas } from '../src/ui/simulador/native/ponteVulkan';
import { VERSAO_CENA } from '../src/ui/simulador/native/cenaVulkan';
import { APK_COM_QUADRO_VULKAN, alvoDaParte, medirQuadro, parteDoFoco, situacaoQuadro } from '../src/ui/simulador/native/quadroPagina';

const caps = (parcial: Partial<CapacidadesVulkanNativas> = {}) => ({
  abiVersion: 1, nativeLoaded: true, supported: true, avp2022Compliant: true, blocklisted: false, softwareGpu: false,
  rendererReady: true, simuladorVersao: VERSAO_CENA, quadroVersao: 1, tierRecommended: 3, deviceName: 'GPU', ...parcial,
} as unknown as CapacidadesVulkanNativas);
const noApp = (parcial: Partial<CapacidadesVulkanNativas> = {}) => avaliarMotorSimulador(caps(parcial), { nativo: true, pluginDisponivel: true });
const base = { desenho: 'vulkan' as const, temDesenho: true, nativo: true, decisao: noApp(), apk: APK_COM_QUADRO_VULKAN };

describe('escolha do desenho', () => {
  beforeEach(() => {
    const dados = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => dados.get(k) ?? null, setItem: (k: string, v: string) => void dados.set(k, v) });
  });

  it('começa em Canvas 2D e guarda o que a pessoa escolher, na mesma chave de antes', () => {
    expect(lerMotor()).toBe('canvas');
    gravarMotor('vulkan');
    expect(lerMotor()).toBe('vulkan');
    expect(localStorage.getItem(CHAVE_MOTOR)).toBe('vulkan');
    expect(CHAVE_MOTOR).toBe('simulador.motorTelaCheia');
  });
});

describe('quadro da página', () => {
  it('usa o Canvas quando ele é o escolhido, sem avisos', () => {
    expect(situacaoQuadro({ ...base, desenho: 'canvas' })).toEqual({ tipo: 'canvas' });
  });

  it('usa o Vulkan quando o APK sabe desenhar na página', () => {
    expect(situacaoQuadro(base)).toEqual({ tipo: 'vulkan' });
  });

  it('montagem sem desenho em pé fica no Canvas e diz por quê', () => {
    expect(situacaoQuadro({ ...base, temDesenho: false })).toMatchObject({ tipo: 'aviso', texto: expect.stringContaining('câmara fria') });
    expect(situacaoQuadro({ ...base, temDesenho: false, semDesenho: 'motivo próprio' })).toEqual({ tipo: 'aviso', texto: 'motivo próprio' });
  });

  it('no navegador avisa que o Vulkan é do aplicativo', () => {
    expect(situacaoQuadro({ ...base, nativo: false })).toMatchObject({ tipo: 'aviso', texto: expect.stringContaining('Android') });
  });

  it('enquanto a consulta à placa não volta, espera em vez de piscar um aviso', () => {
    const inicial = { ...noApp(), motorAtivo: 'canvas2d' as const, motivoFallback: 'web_ou_pwa' as const, vulkanCompativel: false, capacidades: null };
    expect(situacaoQuadro({ ...base, decisao: inicial })).toEqual({ tipo: 'esperando' });
  });

  it('APK anterior (mesmo com as telas novas) pede o APK que desenha na página', () => {
    const antigo = noApp({ quadroVersao: undefined });
    for (const apk of [204, 0]) {
      expect(situacaoQuadro({ ...base, decisao: antigo, apk }))
        .toMatchObject({ tipo: 'aviso', baixar: APK_COM_QUADRO_VULKAN });
    }
  });

  it('placa de vídeo recusada diz o motivo, sem mandar instalar de novo', () => {
    const r = situacaoQuadro({ ...base, decisao: noApp({ supported: false, avp2022Compliant: false, reason: 'sem_avp' }) });
    expect(r).toMatchObject({ tipo: 'aviso', texto: expect.stringContaining('sem_avp') });
    expect(r).not.toHaveProperty('baixar');
  });
});

describe('foco e peças', () => {
  it('leva a peça escolhida e o trecho do estado para o nome que o motor conhece', () => {
    expect(parteDoFoco(null)).toBe('');
    expect(parteDoFoco({ tipo: 'peca', id: 'bulbo' })).toBe('expansao.bulbo');
    expect(parteDoFoco({ tipo: 'peca', id: 'acumulador' })).toBe('acumulador_succao');
    expect(parteDoFoco({ tipo: 'estado', id: 'mistura_condensando' })).toBe('condensador');
    expect(parteDoFoco({ tipo: 'estado', id: 'flash_gas' })).toBe('linha_liquido');
  });

  it('a peça tocada no motor abre o cartão certo', () => {
    expect(alvoDaParte('acumulador_succao')).toBe('acumulador');
    expect(alvoDaParte('pressostato_acb')).toBe('pressostato_alta');
    expect(alvoDaParte('nada')).toBeNull();
  });
});

describe('onde o quadro está', () => {
  const ret = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height });
  const janela = { largura: 400, altura: 800, rolagemX: 0, rolagemY: 300 };

  it('mede no documento, livre do cabeçalho preso e da barra de baixo', () => {
    const p = medirQuadro({ quadro: ret(20, 90, 360, 480), janela, topo: [ret(0, 0, 400, 120)], fundo: [ret(0, 730, 400, 70), ret(10, 660, 380, 58)], coberto: 100, visivel: true });
    expect(p).toEqual({ x: 20, y: 390, width: 360, height: 480, clipTop: 120, clipBottom: 660, cover: 100, viewportWidth: 400, visible: true });
  });

  it('cabeçalho que rolou para fora não corta nada', () => {
    const p = medirQuadro({ quadro: ret(20, 90, 360, 480), janela, topo: [ret(0, -300, 400, 120)], fundo: [], coberto: 0, visivel: true });
    expect(p.clipTop).toBe(0);
    expect(p.clipBottom).toBe(800);
  });
});
