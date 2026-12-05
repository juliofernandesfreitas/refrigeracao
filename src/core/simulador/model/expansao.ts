/**
 * Dispositivo de expansão do simulador: capilar, orifício fixo (pistão), VET ou VEE.
 * Só modelo (sem desenho).
 */
import type { Expansao } from '../../perfis';

/** Orifícios intercambiáveis da VET, do menor (0X) ao maior (06). */
export const ORIFICIOS_VET = ['0X', '00', '01', '02', '03', '04', '05', '06'] as const;
export type OrificioVET = (typeof ORIFICIOS_VET)[number];

/** Equalização da VET: interna (pelo corpo da válvula) ou externa (tubo ligado à sucção). */
export const EqualizationType = { INTERNAL: 'INTERNAL', EXTERNAL: 'EXTERNAL' } as const;
export type EqualizationType = (typeof EqualizationType)[keyof typeof EqualizationType];

export type ExpansionConfig =
  | { readonly tipo: 'capilar' }
  | { readonly tipo: 'orificio_fixo' }
  | { readonly tipo: 'vet'; readonly orificio: OrificioVET; readonly equalizacao: EqualizationType }
  | { readonly tipo: 'vee' };

export type TipoExpansao = ExpansionConfig['tipo'];

export const capilar = (): ExpansionConfig => Object.freeze({ tipo: 'capilar' });
export const orificioFixo = (): ExpansionConfig => Object.freeze({ tipo: 'orificio_fixo' });
export const vee = (): ExpansionConfig => Object.freeze({ tipo: 'vee' });
export function vet(orificio: OrificioVET, equalizacao: EqualizationType): ExpansionConfig {
  if (!ORIFICIOS_VET.includes(orificio)) throw new RangeError(`Orifício de VET desconhecido: ${orificio}`);
  return Object.freeze({ tipo: 'vet', orificio, equalizacao });
}

/** Família usada pela matriz de falhas do diagnóstico: capilar e orifício fixo × válvulas. */
export function familiaExpansao(e: ExpansionConfig): 'capilar' | 'valvula' {
  return e.tipo === 'capilar' || e.tipo === 'orificio_fixo' ? 'capilar' : 'valvula';
}

/** Tipo de expansão do perfil do diagnóstico (src/core/perfis.ts) que corresponde a esta configuração. */
export function expansaoDoPerfil(e: ExpansionConfig): Expansao {
  return e.tipo === 'vet' ? 'vet' : e.tipo === 'vee' ? 'vee' : 'capilar';
}

/** Configuração padrão para um tipo de expansão de perfil (VET: orifício 02, equalização externa). */
export function expansaoPadrao(p: Expansao): ExpansionConfig {
  return p === 'vet' ? vet('02', EqualizationType.EXTERNAL) : p === 'vee' ? vee() : capilar();
}

/** Acessórios desenhados junto do dispositivo. */
export interface AcessoriosExpansao {
  readonly bulbo: boolean;
  readonly linhaEqualizadoraExterna: boolean;
  readonly rotuloOrificio: string | null;
  readonly motorPasso: boolean;
  readonly sensorS2: boolean;
}

export function acessoriosExpansao(e: ExpansionConfig): AcessoriosExpansao {
  return Object.freeze({
    bulbo: e.tipo === 'vet',
    linhaEqualizadoraExterna: e.tipo === 'vet' && e.equalizacao === EqualizationType.EXTERNAL,
    rotuloOrificio: e.tipo === 'vet' ? `Orif. ${e.orificio}` : null,
    motorPasso: e.tipo === 'vee',
    sensorS2: e.tipo === 'vee',
  });
}

export function nomeExpansaoSimulador(e: ExpansionConfig): string {
  switch (e.tipo) {
    case 'capilar': return 'Tubo capilar';
    case 'orificio_fixo': return 'Orifício fixo (pistão)';
    case 'vet': return `VET, orifício ${e.orificio}, equalização ${e.equalizacao === EqualizationType.EXTERNAL ? 'externa' : 'interna'}`;
    case 'vee': return 'Válvula eletrônica (VEE)';
  }
}
