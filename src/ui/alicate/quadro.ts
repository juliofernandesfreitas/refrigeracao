/** O que os desenhos do gráfico do alicate (linha e cenas 3D) recebem a cada quadro. */
import type { VisorDesenhado } from './pecas';
import type { Amostra, EixoY, Partida } from '../../core/historicoAlicate';

export type Modelo = 'linha' | '3d' | 'partidas' | 'alicate' | 'canais';

/** Uma das pressões do manifold, já na unidade do app. */
export interface Canal { trechos: Amostra[][]; topo: number }

export interface QuadroGrafico {
  de: number;
  ate: number;
  /** Trechos da linha, já na unidade mostrada (V, mV…). Nas Partidas, só a mais nova. */
  trechos: Amostra[][];
  eixo: EixoY;
  /** Valor comum da janela: o que passa muito dele muda de cor. */
  ref: number;
  /** Leitura marcada com o dedo. */
  marca: Amostra | null;
  /** Da mais nova para a mais antiga (só no modelo Partidas). */
  partidas: Partida[];
  alta: Canal;
  baixa: Canal;
  /** O que aparece no visor do alicate desenhado. */
  visor: VisorDesenhado;
}

export interface PontoTela { x: number; y: number }

/** Onde escrever os números dos eixos. */
export interface Rotulos { valores: (PontoTela & { v: number })[]; tempos: (PontoTela & { f: number })[]; topos?: (PontoTela & { canal: 'corrente' | 'alta' | 'baixa' })[] }

export interface Desenho {
  tamanho(largura: number, altura: number): void;
  desenhar(q: QuadroGrafico): Rotulos;
  /** Posição na tela de uma leitura do último quadro desenhado. */
  onde(p: Amostra): PontoTela;
  soltar(): void;
}
