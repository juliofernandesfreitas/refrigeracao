/** Números dos prints da tela do app do manifold enviados pelo Júlio (lidos à mão; todos em R22, psi). */
export interface LeituraManual { pBaixa: number; pAlta: number; ev: number; co: number; tl: number; th: number; sh: number; sc: number }

export const LEITURAS_PRINTS: Record<string, LeituraManual> = {
  'print-01.jpg': { pBaixa: 36.5, pAlta: 198.5, ev: -10.2, co: 38.3, tl: 8.8, th: 36.8, sh: 19.0, sc: 1.5 },
  'print-02.jpg': { pBaixa: 34.5, pAlta: 169.5, ev: -11.3, co: 32.5, tl: 6.5, th: 30.8, sh: 17.8, sc: 1.7 },
  'print-03.jpg': { pBaixa: 32.5, pAlta: 168.0, ev: -12.4, co: 32.1, tl: 8.1, th: 30.0, sh: 20.5, sc: 2.1 },
  'print-04.jpg': { pBaixa: 50.5, pAlta: 157.5, ev: -3.1, co: 29.9, tl: 4.2, th: 29.1, sh: 7.3, sc: 0.8 },
  'print-05.jpg': { pBaixa: 28.5, pAlta: 168.5, ev: -14.9, co: 32.2, tl: 2.7, th: 30.7, sh: 17.6, sc: 1.5 },
  'print-06.jpg': { pBaixa: 30.0, pAlta: 175.5, ev: -13.9, co: 33.7, tl: 4.4, th: 32.2, sh: 18.3, sc: 1.5 },
  'print-07.jpg': { pBaixa: 30.5, pAlta: 181.0, ev: -13.6, co: 34.8, tl: 5.0, th: 33.2, sh: 18.6, sc: 1.6 },
  'print-08.jpg': { pBaixa: 32.5, pAlta: 188.5, ev: -12.4, co: 36.3, tl: 6.6, th: 35.4, sh: 19.0, sc: 0.9 },
  'print-09.jpg': { pBaixa: 34.0, pAlta: 193.0, ev: -11.6, co: 37.2, tl: 7.4, th: 36.3, sh: 19.0, sc: 0.9 },
};
