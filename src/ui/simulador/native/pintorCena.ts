/**
 * Formas e rótulos da cena do simulador em Vulkan, na ordem de desenho. O Pintor só acumula; um grupo
 * reposiciona e amplia o que foi desenhado dentro dele (arranjo de paisagem, compressor em corte).
 */
import { LARGURA, type Ponto, type Retangulo } from '../canvas/desenho';

export const FORMA = Object.freeze({ CAPSULA: 0, CAIXA: 1 });
/**
 * FLUXO: pulsos no tempo de trânsito. HUNTING: frente de evaporação oscila. GIRA: roda em torno de f.
 * PISTAO, MANIVELA, BIELA e GAS: cinemática biela-manivela, tau = (rad/s, fase em ciclos), f = (manivela, biela).
 * VALVULA: lâmina que abre em torno de f na janela cor2 = (início, fim, ângulo). PERCURSO: vai do repouso
 * até f na janela cor2 = (início, fim).
 */
export const MARCA = Object.freeze({
  FLUXO: 1, HUNTING: 2, GIRA: 4, PISTAO: 8, MANIVELA: 16, BIELA: 32, GAS: 64, VALVULA: 128, PERCURSO: 256,
});
const MARCAS_CINEMATICA = MARCA.PISTAO | MARCA.MANIVELA | MARCA.BIELA | MARCA.GAS;
const MARCAS_COM_PONTO = MARCA.GIRA | MARCA.VALVULA | MARCA.PERCURSO;

export type Cor = readonly [number, number, number, number];
type Quatro = readonly [number, number, number, number];

export interface FormaCena {
  readonly tipo: number;
  /** Cápsula: x0, y0, x1, y1. Caixa: centro x, y, meia largura, meia altura. */
  readonly g: Quatro;
  /** Cápsula: meia largura. Caixa: raio do canto. */
  readonly raio: number;
  /** Só caixa: espessura da borda; 0 = preenchida. */
  readonly borda: number;
  readonly marcas: number;
  readonly cor: Cor;
  readonly cor2: Cor;
  readonly tau: readonly [number, number];
  readonly f: readonly [number, number];
}

export type Alinhamento = 'left' | 'center' | 'right';

export interface RotuloCena {
  readonly texto: string;
  readonly x: number;
  readonly y: number;
  /** Altura do corpo da letra, em unidades do mundo. */
  readonly tamanho: number;
  readonly alinhamento: Alinhamento;
  readonly cor: Cor;
  readonly halo: boolean;
}

/** Leva um ponto do desenho original ao lugar na cena; `escala` vale para espessuras, raios e medidas. */
export interface Grupo {
  readonly ponto: (x: number, y: number) => readonly [number, number];
  readonly escala: number;
}

/** Amplia `k` vezes em torno de `de` e leva esse centro para `para`. */
export function ampliar(de: Ponto, para: Ponto, k: number): Grupo {
  return { ponto: (x, y) => [para.x + (x - de.x) * k, para.y + (y - de.y) * k], escala: k };
}

/** '#RRGGBB' ou 'rgba(r, g, b, a)' dos tokens do desenho, em 0..1. */
export function corRgba(texto: string): Cor {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(texto);
  if (hex) return [parseInt(hex[1], 16) / 255, parseInt(hex[2], 16) / 255, parseInt(hex[3], 16) / 255, 1];
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i.exec(texto);
  if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255, rgb[4] === undefined ? 1 : Number(rgb[4])];
  throw new Error(`Cor fora do formato esperado: ${texto}`);
}

const SEM_COR: Cor = [0, 0, 0, 0];

/** Acumula formas e rótulos na ordem de desenho (de trás para a frente). */
export class Pintor {
  readonly formas: FormaCena[] = [];
  readonly rotulos: RotuloCena[] = [];

  /** `letra` amplia todos os textos (paisagem). */
  constructor(private readonly letra = 1) {}

  forma(p: Partial<FormaCena> & Pick<FormaCena, 'tipo' | 'g' | 'cor'>) {
    this.formas.push({ raio: 0, borda: 0, marcas: 0, cor2: SEM_COR, tau: [0, 0], f: [0, 0], ...p });
  }

  grupo(g: Grupo, desenhar: () => void) {
    const formas = this.formas.length, rotulos = this.rotulos.length;
    desenhar();
    const k = g.escala;
    for (let i = formas; i < this.formas.length; i++) {
      const s = this.formas[i];
      const forma: Quatro = s.tipo === FORMA.CAPSULA
        ? [...g.ponto(s.g[0], s.g[1]), ...g.ponto(s.g[2], s.g[3])]
        : [...g.ponto(s.g[0], s.g[1]), s.g[2] * k, s.g[3] * k];
      const f: readonly [number, number] = s.marcas & MARCAS_CINEMATICA ? [s.f[0] * k, s.f[1] * k]
        : s.marcas & MARCAS_COM_PONTO ? g.ponto(s.f[0], s.f[1]) : s.f;
      this.formas[i] = { ...s, g: forma, f, raio: s.raio * k, borda: s.borda * k };
    }
    for (let i = rotulos; i < this.rotulos.length; i++) {
      const r = this.rotulos[i];
      const [x, y] = g.ponto(r.x, r.y);
      this.rotulos[i] = { ...r, x, y };
    }
  }

  linha(x0: number, y0: number, x1: number, y1: number, largura: number, cor: string, extra: Partial<FormaCena> = {}) {
    this.forma({ tipo: FORMA.CAPSULA, g: [x0, y0, x1, y1], raio: largura / 2, cor: corRgba(cor), ...extra });
  }

  /** Polilinha plana [x0, y0, x1, y1, ...], como as dos planos do Canvas. */
  polilinha(p: readonly number[], largura: number, cor: string) {
    for (let i = 0; i + 3 < p.length; i += 2) this.linha(p[i], p[i + 1], p[i + 2], p[i + 3], largura, cor);
  }

  caixa(r: Retangulo, cor: string, raio = 0.008, borda = 0, extra: Partial<FormaCena> = {}) {
    this.forma({
      tipo: FORMA.CAIXA, g: [r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2],
      raio: Math.min(raio, r.w / 2, r.h / 2), borda, cor: corRgba(cor), ...extra,
    });
  }

  /** Peça preenchida com contorno. */
  peca(r: Retangulo, fundo: string, borda: string, raio = 0.008) {
    this.caixa(r, fundo, raio);
    this.caixa(r, borda, raio, LARGURA.contorno);
  }

  circulo(c: Ponto, r: number, cor: string, borda = 0, extra: Partial<FormaCena> = {}) {
    this.forma({ tipo: FORMA.CAIXA, g: [c.x, c.y, r, r], raio: r, borda, cor: corRgba(cor), ...extra });
  }

  rotulo(texto: string, pos: Ponto, alinhamento: Alinhamento, escala: number, cor: string, halo = true) {
    this.rotulos.push({
      texto, x: pos.x, y: pos.y, tamanho: 0.032 * escala * this.letra, alinhamento, cor: corRgba(cor), halo,
    });
  }
}
