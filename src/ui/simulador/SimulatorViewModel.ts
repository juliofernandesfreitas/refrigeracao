/**
 * Estado da tela do simulador (equivalente ao SimulatorViewModel): o que está escolhido, o que está em
 * foco e o modo "Explicar ao Cliente". O redutor é puro (testável); o hook só guarda no celular.
 *
 * Dois modos de entrada:
 *   - Diagnóstico: o circuito vem das leituras (mapearDiagnosticoParaCircuito) e do equipamento do perfil;
 *     o técnico só toca nas peças, escolhe trechos no sumário e liga o "Explicar ao Cliente".
 *   - Explorador: tudo livre (preset, compressor, expansão com orifício e equalização da VET, fluido e cenário).
 */
import { useEffect, useReducer } from 'preact/hooks';
import {
  CENARIOS, CONSTRUCOES_COMPRESSOR, EQUIPMENT_PRESETS, EqualizationType, ORIFICIOS_VET, PRESET_IDS, PRINCIPIOS_COMPRESSOR,
  capilar, compressor as criarCompressor, estadoDoCenario, mapearDiagnosticoParaCircuito, orificioFixo, vee, vet,
  type AcessoriosComerciais, type CircuitDiagramState, type CompressorConfig, type ConstrucaoCompressor,
  type DiagnosticScenarioId, type ExpansionConfig, type OrificioVET, type PresetId, type PrincipioCompressor, type TipoExpansao,
} from '../../core/simulador';
import { FLUIDOS } from '../../core/saturacao';
import type { Leituras } from '../../core/diagnostico';
import type { Perfil, TipoCompressor } from '../../core/perfis';
import type { FocoCanvas } from './canvas/RefrigerationCanvas';
import { temEscala } from './escala/medidas';

export type ModoSimulador = 'diagnostico' | 'explorador';

export interface EstadoSimulador {
  /** Preset escolhido; null quando o técnico mudou alguma coisa à mão. */
  readonly presetId: PresetId | null;
  readonly compressor: CompressorConfig;
  readonly expansao: ExpansionConfig;
  /** Último orifício e equalização da VET (voltam quando se escolhe VET de novo). */
  readonly orificioVet: OrificioVET;
  readonly equalizacaoVet: EqualizationType;
  /** VET do equipamento no simulador do Diagnóstico (separado da montagem do laboratório). */
  readonly vetDiagnostico: { readonly orificio: OrificioVET; readonly equalizacao: EqualizationType };
  readonly fluido: string;
  readonly acessorios: AcessoriosComerciais;
  readonly cenario: DiagnosticScenarioId;
  readonly explicarCliente: boolean;
  readonly foco: FocoCanvas | null;
}

export type AcaoSimulador =
  | { readonly tipo: 'preset'; readonly id: PresetId }
  | { readonly tipo: 'principio'; readonly valor: PrincipioCompressor }
  | { readonly tipo: 'construcao'; readonly valor: ConstrucaoCompressor }
  | { readonly tipo: 'expansao'; readonly valor: TipoExpansao }
  | { readonly tipo: 'orificio'; readonly valor: OrificioVET }
  | { readonly tipo: 'equalizacao'; readonly valor: EqualizationType }
  /** Orifício e equalização da VET no simulador do Diagnóstico: não mexe na montagem do laboratório. */
  | { readonly tipo: 'vetDiagnostico'; readonly orificio?: OrificioVET; readonly equalizacao?: EqualizationType }
  | { readonly tipo: 'fluido'; readonly valor: string }
  | { readonly tipo: 'cenario'; readonly valor: DiagnosticScenarioId }
  | { readonly tipo: 'explicarCliente'; readonly valor: boolean }
  /** Toque no desenho (id da peça) ou fora de tudo (null). */
  | { readonly tipo: 'tocar'; readonly id: string | null }
  /** Escolha no sumário de estados físicos: a mesma de novo desfaz. */
  | { readonly tipo: 'estado'; readonly id: FocoCanvas['id'] }
  /** Escolha num menu (peça) ou limpar o foco (null). */
  | { readonly tipo: 'focar'; readonly foco: FocoCanvas | null };

export const PRESET_INICIAL: PresetId = 'camara_fria_resfriados';

const VET_DIAGNOSTICO_PADRAO = Object.freeze({ orificio: '02' as OrificioVET, equalizacao: EqualizationType.EXTERNAL });

function doPreset(id: PresetId, base: Pick<EstadoSimulador, 'cenario' | 'explicarCliente'> & Partial<Pick<EstadoSimulador, 'vetDiagnostico'>>): EstadoSimulador {
  const p = EQUIPMENT_PRESETS[id];
  const e = p.expansao;
  return Object.freeze({
    presetId: id,
    compressor: p.compressor,
    expansao: e,
    orificioVet: e.tipo === 'vet' ? e.orificio : '02',
    equalizacaoVet: e.tipo === 'vet' ? e.equalizacao : EqualizationType.EXTERNAL,
    fluido: p.fluidoId,
    acessorios: p.acessorios,
    cenario: base.cenario,
    explicarCliente: base.explicarCliente,
    vetDiagnostico: base.vetDiagnostico ?? VET_DIAGNOSTICO_PADRAO,
    foco: null,
  });
}

export function estadoInicialSimulador(explicarCliente = false): EstadoSimulador {
  return doPreset(PRESET_INICIAL, { cenario: 'NORMAL', explicarCliente });
}

/** Configuração de expansão para o tipo escolhido, lembrando o orifício e a equalização da VET. */
export function expansaoDoTipo(tipo: TipoExpansao, orificio: OrificioVET, equalizacao: EqualizationType): ExpansionConfig {
  switch (tipo) {
    case 'capilar': return capilar();
    case 'orificio_fixo': return orificioFixo();
    case 'vet': return vet(orificio, equalizacao);
    case 'vee': return vee();
  }
}

const mesmoFoco = (a: FocoCanvas | null, b: FocoCanvas | null) => a?.tipo === b?.tipo && a?.id === b?.id;

/** Redutor puro do simulador. Mudar qualquer peça do equipamento tira o preset (fica "personalizado"). */
export function reduzirSimulador(s: EstadoSimulador, a: AcaoSimulador): EstadoSimulador {
  const com = (m: Partial<EstadoSimulador>): EstadoSimulador => Object.freeze({ ...s, ...m });
  switch (a.tipo) {
    case 'preset': return doPreset(a.id, s);
    case 'principio':
      return a.valor === s.compressor.principio ? s : com({ presetId: null, compressor: criarCompressor(a.valor, s.compressor.construcao) });
    case 'construcao':
      return a.valor === s.compressor.construcao ? s : com({ presetId: null, compressor: criarCompressor(s.compressor.principio, a.valor) });
    case 'expansao':
      return a.valor === s.expansao.tipo ? s : com({ presetId: null, expansao: expansaoDoTipo(a.valor, s.orificioVet, s.equalizacaoVet) });
    case 'orificio':
      if (a.valor === s.orificioVet && s.expansao.tipo === 'vet') return s;
      return com({ presetId: null, orificioVet: a.valor, expansao: vet(a.valor, s.equalizacaoVet) });
    case 'equalizacao':
      if (a.valor === s.equalizacaoVet && s.expansao.tipo === 'vet') return s;
      return com({ presetId: null, equalizacaoVet: a.valor, expansao: vet(s.orificioVet, a.valor) });
    case 'vetDiagnostico':
      return com({ vetDiagnostico: Object.freeze({
        orificio: a.orificio ?? s.vetDiagnostico.orificio, equalizacao: a.equalizacao ?? s.vetDiagnostico.equalizacao,
      }) });
    case 'fluido':
      return a.valor === s.fluido ? s : com({ presetId: null, fluido: a.valor });
    case 'cenario':
      // O trecho destacado pode não existir no cenário novo: tira o destaque de estado físico.
      return a.valor === s.cenario ? s : com({ cenario: a.valor, foco: s.foco?.tipo === 'estado' ? null : s.foco });
    case 'explicarCliente':
      return a.valor === s.explicarCliente ? s : com({ explicarCliente: a.valor });
    case 'tocar':
      if (a.id === null) return s.foco === null ? s : com({ foco: null });
      return mesmoFoco(s.foco, { tipo: 'peca', id: a.id }) ? s : com({ foco: Object.freeze({ tipo: 'peca', id: a.id }) });
    case 'estado': {
      const f = { tipo: 'estado', id: a.id } as FocoCanvas;
      return com({ foco: mesmoFoco(s.foco, f) ? null : Object.freeze(f) });
    }
    case 'focar':
      return mesmoFoco(s.foco, a.foco) ? s : com({ foco: a.foco ? Object.freeze({ ...a.foco }) : null });
  }
}

/** O que a tela cheia abre quando a montagem não tem medidas: a câmara fria em escala ou a própria montagem. */
export type EscolhaTelaCheia = 'escala' | 'minha';

/** Montagem desenhada na tela cheia. A do laboratório não muda: a câmara fria entra só no desenho. */
export function montagemDaTelaCheia(s: EstadoSimulador, escolha: EscolhaTelaCheia): EstadoSimulador {
  return escolha === 'minha' || temEscala(s) ? s : doPreset('camara_fria_resfriados', s);
}

/** Circuito do modo Explorador: cenário escolhido à mão. */
export function circuitoDoExplorador(s: EstadoSimulador): CircuitDiagramState {
  return estadoDoCenario(s.cenario, { fluido: s.fluido, expansao: s.expansao, compressor: s.compressor });
}

/** Equipamento desenhado no modo Diagnóstico, deduzido do perfil e do compressor das configurações. */
export interface EquipamentoDoPerfil {
  readonly compressor: CompressorConfig;
  readonly acessorios: AcessoriosComerciais;
}

const acess = (a: Partial<AcessoriosComerciais>): AcessoriosComerciais => Object.freeze({
  tanqueLiquido: false, filtroSecador: true, visorLiquido: false, solenoide: false,
  acumuladorSuccao: false, separadorOleo: false, pressostatos: false, ...a,
});

/**
 * O app não pergunta o princípio nem a construção do compressor: deduz dos dados que já tem.
 * VEE (inverter, VRF): rotativo hermético com acumulador. Capilar (AC): rotativo, ou scroll se Copeland.
 * VET: hermético de refrigeração → alternativo hermético; Copeland → scroll; padrão Danfoss →
 * semi-hermético alternativo com reservatório, scroll hermético sem. A CONFIRMAR com o Júlio.
 */
export function equipamentoDoPerfil(perfil: Perfil, tipo: TipoCompressor): EquipamentoDoPerfil {
  if (perfil.expansao === 'vee') {
    return Object.freeze({ compressor: criarCompressor('rotativo', 'hermetico'), acessorios: acess({ acumuladorSuccao: true, pressostatos: true }) });
  }
  if (perfil.expansao === 'capilar') {
    return Object.freeze({ compressor: criarCompressor(tipo === 'scroll_copeland' ? 'scroll' : 'rotativo', 'hermetico'), acessorios: acess({}) });
  }
  const compressor = tipo === 'scroll_copeland' ? criarCompressor('scroll', 'hermetico')
    : tipo === 'hermetico_refrig' ? criarCompressor('alternativo', 'hermetico')
      : perfil.comReservatorio ? criarCompressor('alternativo', 'semi_hermetico') : criarCompressor('scroll', 'hermetico');
  const acessorios = perfil.comReservatorio
    ? acess({ tanqueLiquido: true, visorLiquido: true, solenoide: true, pressostatos: true })
    : acess({ visorLiquido: true, pressostatos: true });
  return Object.freeze({ compressor, acessorios });
}

/** Circuito do modo Diagnóstico: o motor de cálculo escolhe o cenário a partir das leituras. */
export function circuitoDoDiagnostico(perfil: Perfil, leituras: Leituras, tipo: TipoCompressor,
  valvula?: { orificio: OrificioVET; equalizacao: EqualizationType }): {
  estado: CircuitDiagramState; acessorios: AcessoriosComerciais;
} {
  const eq = equipamentoDoPerfil(perfil, tipo);
  // Perfil com VET: usa o orifício e a equalização escolhidos no Diagnóstico (padrão 02, externa).
  const expansao = perfil.expansao === 'vet' && valvula ? vet(valvula.orificio, valvula.equalizacao) : undefined;
  return { estado: mapearDiagnosticoParaCircuito({ perfil, leituras, compressor: eq.compressor, expansao }), acessorios: eq.acessorios };
}

// ── Guardado no celular ─────────────────────────────────────────────────────

export const CHAVE_SIMULADOR = 'refrigeracao.simulador.v1';

interface Guardado {
  presetId?: string | null;
  principio?: string;
  construcao?: string;
  expansao?: string;
  orificioVet?: string;
  equalizacaoVet?: string;
  orificioDiagnostico?: string;
  equalizacaoDiagnostico?: string;
  fluido?: string;
  cenario?: string;
  explicarCliente?: boolean;
}

const de = <T extends string>(lista: readonly T[], v: unknown): T | undefined => (lista as readonly unknown[]).includes(v) ? v as T : undefined;

/** Lê o que foi guardado, ignorando valores que esta versão não conhece. Função pura (recebe o texto). */
export function restaurarSimulador(texto: string | null): EstadoSimulador {
  let g: Guardado = {};
  try { g = texto ? JSON.parse(texto) as Guardado : {}; } catch { g = {}; }
  if (typeof g !== 'object' || g === null) g = {};
  let s = estadoInicialSimulador(g.explicarCliente === true);
  const preset = de(PRESET_IDS, g.presetId);
  if (preset) s = reduzirSimulador(s, { tipo: 'preset', id: preset });
  else if (g.presetId === null) {
    const passos: (AcaoSimulador | null)[] = [
      de(PRINCIPIOS_COMPRESSOR, g.principio) ? { tipo: 'principio', valor: g.principio as PrincipioCompressor } : null,
      de(CONSTRUCOES_COMPRESSOR, g.construcao) ? { tipo: 'construcao', valor: g.construcao as ConstrucaoCompressor } : null,
      de(ORIFICIOS_VET, g.orificioVet) ? { tipo: 'orificio', valor: g.orificioVet as OrificioVET } : null,
      de(Object.values(EqualizationType), g.equalizacaoVet) ? { tipo: 'equalizacao', valor: g.equalizacaoVet as EqualizationType } : null,
      de(['capilar', 'orificio_fixo', 'vet', 'vee'] as const, g.expansao) ? { tipo: 'expansao', valor: g.expansao as TipoExpansao } : null,
      FLUIDOS.some((f) => f.id === g.fluido) ? { tipo: 'fluido', valor: g.fluido! } : null,
    ];
    for (const p of passos) if (p) s = reduzirSimulador(s, p);
    s = Object.freeze({ ...s, presetId: null });
  }
  const cen = de(CENARIOS, g.cenario);
  if (cen) s = reduzirSimulador(s, { tipo: 'cenario', valor: cen });
  s = reduzirSimulador(s, {
    tipo: 'vetDiagnostico',
    orificio: de(ORIFICIOS_VET, g.orificioDiagnostico),
    equalizacao: de(Object.values(EqualizationType), g.equalizacaoDiagnostico),
  });
  return s;
}

/** O que vai para o armazenamento (o foco não: abre sempre sem zoom). */
export function guardarSimulador(s: EstadoSimulador): string {
  const g: Guardado = {
    presetId: s.presetId, principio: s.compressor.principio, construcao: s.compressor.construcao,
    expansao: s.expansao.tipo, orificioVet: s.orificioVet, equalizacaoVet: s.equalizacaoVet,
    orificioDiagnostico: s.vetDiagnostico.orificio, equalizacaoDiagnostico: s.vetDiagnostico.equalizacao,
    fluido: s.fluido, cenario: s.cenario, explicarCliente: s.explicarCliente,
  };
  return JSON.stringify(g);
}

function lerGuardado(): string | null {
  try { return localStorage.getItem(CHAVE_SIMULADOR); } catch { return null; }
}

/** Hook do simulador: estado + despachar, guardado no celular. */
export function useSimulatorViewModel(): [EstadoSimulador, (a: AcaoSimulador) => void] {
  const [s, despachar] = useReducer(reduzirSimulador, null, () => restaurarSimulador(lerGuardado()));
  // Grava sempre que muda algo que vai para o armazenamento (o texto inteiro é a dependência:
  // um campo novo em guardarSimulador entra sozinho, sem lista de campos para esquecer).
  const texto = guardarSimulador(s);
  useEffect(() => {
    try { localStorage.setItem(CHAVE_SIMULADOR, texto); } catch { /* sem armazenamento: segue sem salvar */ }
  }, [texto]);
  return [s, despachar];
}
