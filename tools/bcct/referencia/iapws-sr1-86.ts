/**
 * BCCT · etapa K · implementação de referência das equações de saturação da água da IAPWS SR1-86(1992).
 *
 * Fonte: IAPWS-SR1-86-1992 (bcct/fontes/), eqs. (1) a (9) e constantes da p. 3, conferidas na imagem do PDF.
 * Uso: só no build e nos testes, como executor dos casos CV-0001 a CV-0004. Não é código do app, não entra
 * no bundle e não muda nenhum cálculo do aplicativo (regra de ouro). A derivada dp/dT é a derivada analítica
 * da eq. (1), escrita aqui; a fonte não a imprime (SAUL-WAGNER-1987 a dá como eq. 2.4, não conferida termo a termo).
 *
 * Unidades SI em toda a interface: T em K, p em Pa, ρ em kg/m³, h e α em J/kg, s e φ em J/(kg·K).
 *
 * Complementação da K+ (KP-01): o marcador BCCT fica no bloco de comentário das funções executadas pelos casos CV
 * (pressaoSaturacao e saturacao), e não no arquivo inteiro.
 */
import { ErroDeDominio, ErroDeEntrada } from './erros';

export const TC = 647.096; // K
export const PC = 22.064e6; // Pa
export const RHOC = 322; // kg/m³
export const ALFA0 = 1000; // J/kg
export const FI0 = ALFA0 / TC; // J/(kg·K)
/** Limite inferior do domínio: temperatura do ponto triplo (eq. 10, p. 6). */
export const T_MIN = 273.16;

const A = [-7.85951783, 1.84408259, -11.7866497, 22.6807411, -15.9618719, 1.80122502];
const EA = [1, 1.5, 3, 3.5, 4, 7.5];
const B = [1.99274064, 1.09965342, -0.510839303, -1.75493479, -45.5170352, -6.7469445e5];
const EB = [1 / 3, 2 / 3, 5 / 3, 16 / 3, 43 / 3, 110 / 3];
const C = [-2.0315024, -2.6830294, -5.38626492, -17.2991605, -44.7586581, -63.9201063];
const EC = [2 / 6, 4 / 6, 8 / 6, 18 / 6, 37 / 6, 71 / 6];
const D1 = -5.65134998e-8;
const D2 = 2690.66631;
const D3 = 127.287297;
const D4 = -135.003439;
const D5 = 0.981825814;
const D_ALFA = -1135.905627715;
const D_FI = 2319.5246;

/** Recusa temperatura fora de 273,16 K ≤ T ≤ 647,096 K (eq. 10) ou não finita. */
export function conferirDominio(T: number): void {
  if (!Number.isFinite(T)) throw new ErroDeEntrada(`temperatura não finita: ${T}`);
  if (T < T_MIN || T > TC) throw new ErroDeDominio(`T = ${T} K fora do domínio da IAPWS SR1-86 (273,16 K a 647,096 K)`);
}

const tau = (T: number) => 1 - T / TC;

/** Colchete da eq. (1) e a sua derivada em τ. */
function f(t: number): { f: number; df: number } {
  let s = 0;
  let d = 0;
  for (let i = 0; i < 6; i++) {
    s += A[i] * t ** EA[i];
    // derivada de t^e; em t = 0 só o termo de expoente 1 contribui (os outros expoentes são > 1)
    d += A[i] * (EA[i] === 1 ? 1 : EA[i] * t ** (EA[i] - 1));
  }
  return { f: s, df: d };
}

// BCCT: PRP-0001
/** Pressão de saturação, eq. (1). */
export function pressaoSaturacao(T: number): number {
  conferirDominio(T);
  return PC * Math.exp((TC / T) * f(tau(T)).f);
}

/** dp/dT na saturação: derivada analítica da eq. (1). dp/dT = −(p/T)·[ln(p/pc) + f′(τ)]. */
export function derivadaPressaoSaturacao(T: number): number {
  conferirDominio(T);
  const t = tau(T);
  const { f: ff, df } = f(t);
  const lnp = (TC / T) * ff;
  const p = PC * Math.exp(lnp);
  return -(p / T) * (lnp + df);
}

/** Massa específica do líquido saturado, eq. (2). */
export function densidadeLiquido(T: number): number {
  conferirDominio(T);
  const t = tau(T);
  let s = 1;
  for (let i = 0; i < 6; i++) s += B[i] * t ** EB[i];
  return RHOC * s;
}

/** Massa específica do vapor saturado, eq. (3). */
export function densidadeVapor(T: number): number {
  conferirDominio(T);
  const t = tau(T);
  let s = 0;
  for (let i = 0; i < 6; i++) s += C[i] * t ** EC[i];
  return RHOC * Math.exp(s);
}

/** Função auxiliar α, eq. (4). */
export function alfa(T: number): number {
  conferirDominio(T);
  const th = T / TC;
  return ALFA0 * (D_ALFA + D1 * th ** -19 + D2 * th + D3 * th ** 4.5 + D4 * th ** 5 + D5 * th ** 54.5);
}

/** Função auxiliar φ, eq. (5). */
export function fi(T: number): number {
  conferirDominio(T);
  const th = T / TC;
  return FI0 * (D_FI + (19 / 20) * D1 * th ** -20 + D2 * Math.log(th) + (9 / 7) * D3 * th ** 3.5 + (5 / 4) * D4 * th ** 4 + (109 / 107) * D5 * th ** 53.5);
}

export interface Saturacao {
  p: number;
  dpdT: number;
  rho_l: number;
  rho_v: number;
  alfa: number;
  h_l: number;
  h_v: number;
  fi: number;
  s_l: number;
  s_v: number;
}

// BCCT: PRP-0001
/** Todas as propriedades da Tabela 1 numa temperatura: eqs. (1) a (9). */
export function saturacao(T: number): Saturacao {
  const p = pressaoSaturacao(T);
  const dpdT = derivadaPressaoSaturacao(T);
  const rho_l = densidadeLiquido(T);
  const rho_v = densidadeVapor(T);
  const a = alfa(T);
  const phi = fi(T);
  return {
    p,
    dpdT,
    rho_l,
    rho_v,
    alfa: a,
    h_l: a + (T / rho_l) * dpdT, // eq. (6)
    h_v: a + (T / rho_v) * dpdT, // eq. (7)
    fi: phi,
    s_l: phi + (1 / rho_l) * dpdT, // eq. (8)
    s_v: phi + (1 / rho_v) * dpdT, // eq. (9)
  };
}
