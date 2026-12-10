/**
 * BCCT · etapa K · registro explícito dos executores dos casos CV (BCCT-12 §5.3, item 3).
 *
 * Cada executor declara o módulo que implementa a conta (para a checagem de independência do oráculo), as
 * unidades SI das entradas e das saídas (para a conversão e a checagem de grandeza) e uma função que recebe
 * números em SI e devolve números em SI. O compilador só chama funções daqui: nada de expressão textual
 * avaliada, nada de import dinâmico de caminho vindo de arquivo YAML.
 */
import { entalpiaDeVaporizacao, inclinacaoClausiusClapeyron, pressaoIntegrada } from './clapeyron';
import { pressaoSaturacao, saturacao } from './iapws-sr1-86';

export interface Executor {
  /** Caminho do módulo que implementa, relativo à raiz do repositório. */
  modulo: string;
  descricao: string;
  entradas: Readonly<Record<string, string>>;
  saidas: Readonly<Record<string, string>>;
  executar(e: Readonly<Record<string, number>>): Record<string, number>;
}

export const EXECUTORES: Readonly<Record<string, Executor>> = {
  'clapeyron/entalpia-de-vaporizacao': {
    modulo: 'tools/bcct/referencia/clapeyron.ts',
    descricao: 'EQ-0001, forma geral resolvida para h_lv; volumes a partir das massas específicas',
    entradas: { T: 'K', dpdT: 'Pa/K', rho_l: 'kg/m3', rho_v: 'kg/m3' },
    saidas: { h_lv: 'J/kg' },
    executar: (e) => ({ h_lv: entalpiaDeVaporizacao(e.T, e.dpdT, 1 / e.rho_v, 1 / e.rho_l) }),
  },
  'clausius-clapeyron/inclinacao': {
    modulo: 'tools/bcct/referencia/clapeyron.ts',
    descricao: 'EQ-0001, forma diferencial de Clausius-Clapeyron',
    entradas: { T: 'K', p: 'Pa', h_lv: 'J/kg', R_esp: 'J/(kg*K)' },
    saidas: { dpdT: 'Pa/K' },
    executar: (e) => ({ dpdT: inclinacaoClausiusClapeyron(e.T, e.p, e.h_lv, e.R_esp) }),
  },
  'clausius-clapeyron/integrada': {
    modulo: 'tools/bcct/referencia/clapeyron.ts',
    descricao: 'MOD-0001, forma integrada com h_lv constante',
    entradas: { p1: 'Pa', T1: 'K', T2: 'K', h_lv: 'J/kg', R_esp: 'J/(kg*K)' },
    saidas: { p2: 'Pa' },
    executar: (e) => ({ p2: pressaoIntegrada(e.p1, e.T1, e.T2, e.h_lv, e.R_esp) }),
  },
  'iapws-sr1-86/saturacao': {
    modulo: 'tools/bcct/referencia/iapws-sr1-86.ts',
    descricao: 'PRP-0001, todas as propriedades da Tabela 1',
    entradas: { T: 'K' },
    saidas: { p: 'Pa', dpdT: 'Pa/K', rho_l: 'kg/m3', rho_v: 'kg/m3', alfa: 'J/kg', h_l: 'J/kg', h_v: 'J/kg', fi: 'J/(kg*K)', s_l: 'J/(kg*K)', s_v: 'J/(kg*K)' },
    executar: (e) => ({ ...saturacao(e.T) }),
  },
  'iapws-sr1-86/pressao': {
    modulo: 'tools/bcct/referencia/iapws-sr1-86.ts',
    descricao: 'PRP-0001, pressão de saturação, eq. (1)',
    entradas: { T: 'K' },
    saidas: { p: 'Pa' },
    executar: (e) => ({ p: pressaoSaturacao(e.T) }),
  },
};
