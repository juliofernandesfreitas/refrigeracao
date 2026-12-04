/** Onde cada falha da matriz aparece no desenho do ciclo frigorífico (só desenho). */
import type { Expansao } from '../core/perfis';

export type Componente = 'compressor' | 'condensador' | 'filtro' | 'expansao' | 'evaporador' | 'circuito';

const MAPA: Record<string, { partes: Componente[]; onde: string }> = {
  falta: { partes: ['circuito'], onde: 'Procure o vazamento no circuito inteiro.' },
  excesso: { partes: ['condensador'], onde: 'O excesso se acumula como líquido no condensador.' },
  restricao: { partes: ['filtro'], onde: 'Confira o filtro secador e a linha de líquido.' },
  ar_evap: { partes: ['evaporador'], onde: 'Confira filtro de ar, serpentina e ventilador do evaporador.' },
  ar_cond: { partes: ['condensador'], onde: 'Confira serpentina e ventilador do condensador.' },
  gnc: { partes: ['condensador'], onde: 'Ar ou nitrogênio ficam presos no condensador.' },
  vet_fechada: { partes: ['expansao'], onde: 'Confira a válvula de expansão e o bulbo.' },
  vet_aberta: { partes: ['expansao'], onde: 'Confira a válvula de expansão e o bulbo.' },
  compressor: { partes: ['compressor'], onde: 'Confira as válvulas e a eficiência do compressor.' },
  carga_termica: { partes: ['evaporador'], onde: 'O ambiente está pedindo mais frio do que o projeto.' },
};

/** Componentes a marcar em vermelho para a falha (id da matriz de falhas). */
export function componentesDaFalha(id: string): { partes: Componente[]; onde: string } {
  return MAPA[id] ?? { partes: [], onde: '' };
}

/** Nome do dispositivo de expansão no desenho, conforme o tipo de sistema. */
export function nomeExpansao(e: Expansao): string {
  return e === 'capilar' ? 'Capilar / orifício' : e === 'vee' ? 'Válvula eletrônica' : 'Válvula de expansão';
}
