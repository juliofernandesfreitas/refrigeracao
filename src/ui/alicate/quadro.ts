/** O que os dois desenhos do gráfico do alicate (linha e tela 3D) recebem a cada quadro. */
import type { Amostra, EixoY } from '../../core/historicoAlicate';

export interface QuadroGrafico {
  de: number;
  ate: number;
  /** Trechos da linha, já na unidade mostrada (V, mV…). */
  trechos: Amostra[][];
  eixo: EixoY;
  /** Valor comum da janela: o que passa muito dele muda de cor. */
  ref: number;
  /** Leitura marcada com o dedo. */
  marca: Amostra | null;
}

export interface PontoTela { x: number; y: number }

/** Onde escrever os números dos eixos. */
export interface Rotulos { valores: (PontoTela & { v: number })[]; tempos: (PontoTela & { f: number })[] }

export interface Desenho {
  tamanho(largura: number, altura: number): void;
  desenhar(q: QuadroGrafico): Rotulos;
  /** Posição na tela de uma leitura do último quadro desenhado. */
  onde(p: Amostra): PontoTela;
  soltar(): void;
}
