/** Liga o que se toca no Canvas aos identificadores do modelo técnico (ADR-019). */
import type { IdAlvo } from './RefrigerationCanvas';

export interface ElementoDoModelo {
  readonly tipo: 'peca' | 'linha' | 'medicao';
  readonly id: string;
}

const peca = (id: string): ElementoDoModelo => Object.freeze({ tipo: 'peca', id });
const linha = (id: string): ElementoDoModelo => Object.freeze({ tipo: 'linha', id });
const medicao = (id: string): ElementoDoModelo => Object.freeze({ tipo: 'medicao', id: `medicao.${id}` });

/** Record completo de propósito: um alvo novo no Canvas sem identificador não passa no tsc. */
const ELEMENTOS: Readonly<Record<IdAlvo, ElementoDoModelo>> = Object.freeze({
  compressor: peca('compressor'), condensador: peca('condensador'), evaporador: peca('evaporador'),
  tanque_liquido: peca('tanque_liquido'), filtro_secador: peca('filtro_secador'), visor_liquido: peca('visor_liquido'),
  solenoide: peca('solenoide'), expansao: peca('expansao'),
  bulbo: peca('expansao.bulbo'), sensor_s2: peca('expansao.sensor_s2'),
  acumulador: peca('acumulador_succao'), separador_oleo: peca('separador_oleo'),
  pressostato_alta: peca('pressostato_alta'), pressostato_baixa: peca('pressostato_baixa'),
  linha_descarga: linha('linha_descarga'), linha_liquido: linha('linha_liquido'), linha_succao: linha('linha_succao'),
  sonda_SC: medicao('sc'), sonda_SH: medicao('sh'), sonda_DT: medicao('dt_filtro'),
  sonda_PA: medicao('pressao_alta'), sonda_PB: medicao('pressao_baixa'),
});

export const elementoDoAlvo = (id: IdAlvo): ElementoDoModelo => ELEMENTOS[id];

const ALVOS: ReadonlyMap<string, IdAlvo> = new Map(
  (Object.keys(ELEMENTOS) as IdAlvo[]).map((alvo) => [ELEMENTOS[alvo].id, alvo]));

/** O caminho de volta (identificador do modelo → alvo do Canvas); null se não se toca. */
export const alvoDoElemento = (id: string): IdAlvo | null => ALVOS.get(id) ?? null;
