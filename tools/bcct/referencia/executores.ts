/**
 * BCCT · etapa K · registro explícito dos executores dos casos CV (BCCT-12 §5.3, item 3).
 *
 * Complementação da K+ (KP-01 e KP-02). Cada executor é só dado:
 *
 *   - funcao: a própria função de implementação, chamada diretamente pelo compilador. Não há embrulho com código livre:
 *     a evidência registra a função que rodou, e o compilador descobre pelo motor JavaScript o arquivo em que ela foi
 *     definida (tools/bcct/procedencia.ts). O módulo declarado em `modulo` precisa ser esse arquivo; se não for, é erro
 *     e não há evidência;
 *   - argumentos: a ordem dos argumentos posicionais, pelo nome das entradas; `{ inverso: nome }` passa 1/valor (volume
 *     específico a partir da massa específica). Toda entrada declarada é usada;
 *   - entradas e saidas: portas com a grandeza (GRZ) e a unidade SI em que a função trabalha. `grandeza: null` quer dizer
 *     que o registro ainda não tem a grandeza: a porta não dá identidade semântica (não entra em escopo nem em domínio) e
 *     só aceita valores escritos exatamente na unidade da porta;
 *   - a função devolve um número (uma saída só) ou um objeto com cada saída.
 *
 * O compilador só chama funções daqui: nada de expressão textual avaliada, nada de import dinâmico de caminho vindo de
 * arquivo YAML.
 */
import { entalpiaDeVaporizacao, inclinacaoClausiusClapeyron, pressaoIntegrada } from './clapeyron';
import { pressaoSaturacao, saturacao } from './iapws-sr1-86';

export interface Porta {
  /** GRZ da grandeza; null enquanto o registro não tiver a grandeza (sem identidade semântica). */
  grandeza: string | null;
  /** Unidade SI em que a função recebe ou devolve o valor. */
  unidade: string;
}
/** Argumento posicional: nome de uma entrada, ou o inverso dela. */
export type Argumento = string | { readonly inverso: string };

export interface Executor {
  /** Caminho do módulo que define `funcao`, relativo à raiz do repositório; conferido contra a procedência real. */
  modulo: string;
  /** A função de implementação, chamada diretamente com os argumentos posicionais. */
  funcao: (...args: number[]) => unknown;
  descricao: string;
  entradas: Readonly<Record<string, Porta>>;
  argumentos: readonly Argumento[];
  saidas: Readonly<Record<string, Porta>>;
}

const T: Porta = { grandeza: 'GRZ-0002', unidade: 'K' };
const P: Porta = { grandeza: 'GRZ-0001', unidade: 'Pa' };
const RHO: Porta = { grandeza: 'GRZ-0005', unidade: 'kg/m3' };
const H: Porta = { grandeza: 'GRZ-0010', unidade: 'J/kg' };
const R_ESP: Porta = { grandeza: 'GRZ-0012', unidade: 'J/(kg*K)' };
// Sem GRZ no registro (pendência, BCCT-14 §5): inclinação da curva de saturação, funções auxiliares α e φ do SR1-86 e
// entropia específica. Têm a dimensão de outras grandezas registradas (φ e s, a de GRZ-0012), mas não são elas.
const DPDT: Porta = { grandeza: null, unidade: 'Pa/K' };
const ALFA: Porta = { grandeza: null, unidade: 'J/kg' };
const FI: Porta = { grandeza: null, unidade: 'J/(kg*K)' };
const ENTROPIA: Porta = { grandeza: null, unidade: 'J/(kg*K)' };

export const EXECUTORES: Readonly<Record<string, Executor>> = {
  'clapeyron/entalpia-de-vaporizacao': {
    modulo: 'tools/bcct/referencia/clapeyron.ts',
    funcao: entalpiaDeVaporizacao,
    descricao: 'EQ-0001, forma geral resolvida para h_lv; volumes a partir das massas específicas',
    entradas: { T, dpdT: DPDT, rho_l: RHO, rho_v: RHO },
    argumentos: ['T', 'dpdT', { inverso: 'rho_v' }, { inverso: 'rho_l' }],
    saidas: { h_lv: H },
  },
  'clausius-clapeyron/inclinacao': {
    modulo: 'tools/bcct/referencia/clapeyron.ts',
    funcao: inclinacaoClausiusClapeyron,
    descricao: 'EQ-0001, forma diferencial de Clausius-Clapeyron',
    entradas: { T, p: P, h_lv: H, R_esp: R_ESP },
    argumentos: ['T', 'p', 'h_lv', 'R_esp'],
    saidas: { dpdT: DPDT },
  },
  'clausius-clapeyron/integrada': {
    modulo: 'tools/bcct/referencia/clapeyron.ts',
    funcao: pressaoIntegrada,
    descricao: 'MOD-0001, forma integrada com h_lv constante',
    entradas: { p1: P, T1: T, T2: T, h_lv: H, R_esp: R_ESP },
    argumentos: ['p1', 'T1', 'T2', 'h_lv', 'R_esp'],
    saidas: { p2: P },
  },
  'iapws-sr1-86/saturacao': {
    modulo: 'tools/bcct/referencia/iapws-sr1-86.ts',
    funcao: saturacao,
    descricao: 'PRP-0001, todas as propriedades da Tabela 1',
    entradas: { T },
    argumentos: ['T'],
    saidas: { p: P, dpdT: DPDT, rho_l: RHO, rho_v: RHO, alfa: ALFA, h_l: H, h_v: H, fi: FI, s_l: ENTROPIA, s_v: ENTROPIA },
  },
  'iapws-sr1-86/pressao': {
    modulo: 'tools/bcct/referencia/iapws-sr1-86.ts',
    funcao: pressaoSaturacao,
    descricao: 'PRP-0001, pressão de saturação, eq. (1)',
    entradas: { T },
    argumentos: ['T'],
    saidas: { p: P },
  },
};
