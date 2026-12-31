/**
 * Formas e rótulos da cena do simulador em Vulkan, na ordem de desenho. O Pintor só acumula; um grupo
 * reposiciona e amplia o que foi desenhado dentro dele (arranjo de paisagem, compressor em corte).
 *
 * Cada forma sabe de que peça do modelo técnico é; o movimento de peças vem em tabela (src/mecanismos).
 */
import type { Movimento } from '../../../mecanismos';
import { LARGURA, type Ponto, type Retangulo } from '../canvas/desenho';

/** 2 é a letra, criada no motor. IMAGEM: recorte do atlas da cena em cor2, tingido por cor. */
export const FORMA = Object.freeze({ CAPSULA: 0, CAIXA: 1, ARCO: 3, QUADRILATERO: 4, IMAGEM: 5 });
/**
 * Efeitos gráficos fixos no shader. FLUXO: pulsos no tempo de trânsito. HUNTING: frente de evaporação
 * oscila. GIRA: roda em torno de f. PERCURSO: vai do repouso até f na janela cor2 = (início, fim).
 * TELA: raio e borda em fração do menor lado da janela. FIXA: a forma inteira do mesmo tamanho na tela, em volta de f.
 * LONGE: some ao aproximar. FLUIDO: bolhas, gotas e traços no tempo de trânsito; p = (parcela de vapor, vapor
 * contínuo?), cor2 = gotas. GEADA: cristais na cápsula. Movimento de mecanismo não é marca: é tabela.
 *
 * Do APK 0.1.190 em diante (os anteriores ignoram a marca e desenham como antes; por isso a cor das formas novas tem
 * alfa 0). ESCOAMENTO: tubo inteiro, com o refrigerante em cada estado (escoamentoCena.ts); hachura = 1 + primeira
 * tabela dele, escalaMovimento = distância do início desde o compressor, pivo = esquadria das duas pontas, reserva =
 * distância da válvula; numa caixa, o líquido do tanque, com p[1] = altura da superfície. ALTA: lado de alta pressão.
 * CALOR: seta do calor na parede do tubo. ALVO: anel do ponto acompanhado.
 *
 * Do APK 0.1.192 em diante. LINHA_LIQUIDO: filtro secador e visor numa imagem só (linha_liquido.glsl); cor = parcela de
 * vapor antes e depois do filtro e umidade, cor2 = (dessecante saturado, obstrução, tem filtro?, tem visor?), p = (0,
 * corte?, geada, 0). VASO (do 0.1.195 em diante): numa imagem, separador ou acumulador (vasos.glsl); em outra
 * forma, o desenho simples, que some quando há as imagens. TANQUE (do 0.1.197 em diante): o mesmo
 * para o tanque de líquido vertical; marca própria porque as imagens do 0.1.195 e do 0.1.196 têm o deitado. SOLENOIDE (do
 * 0.1.198 em diante): idem, solenoide.glsl; cor2 = (diafragma aberto, bobina ligada). PRESSOSTATO (do 0.1.203 em diante): idem,
 * KP5 (cor2 = 0) ou ACB (cor2 = 1), pressostatos.glsl; a pressão e os contatos vêm do regulador da tela, não da cena. REPETE: desenho repetido de um pedaço do caminho, que não conta para o toque nem para os estados.
 */
export const MARCA = Object.freeze({
  FLUXO: 1, HUNTING: 2, GIRA: 4, PERCURSO: 256, TELA: 512, FIXA: 2048, FLUIDO: 4096, LONGE: 8192, GEADA: 16384,
  ESCOAMENTO: 32768, CALOR: 65536, ALVO: 131072, ALTA: 262144, LINHA_LIQUIDO: 524288, REPETE: 1048576,
  VALVULA: 2097152, SO_ANTIGO: 4194304, VASO: 8388608, TANQUE: 16777216, SOLENOIDE: 33554432, PRESSOSTATO: 67108864,
});
const MARCAS_COM_PONTO = MARCA.GIRA | MARCA.PERCURSO | MARCA.FIXA;
/**
 * Só aparência, sem propriedade física. PADRAO: luz de cima (caixa) e cilindro (cápsula). CHAPADO: cor lisa.
 * HACHURA*: seção cortada, com linhas na segunda cor. METAL: brilho no sentido da largura. DEGRADE: de cima (cor) para
 * baixo (cor2).
 */
export const MATERIAL = Object.freeze({
  PADRAO: 0, CHAPADO: 1, HACHURA: 2, HACHURA_INVERSA: 3, HACHURA_CRUZADA: 4, METAL: 5, DEGRADE: 6,
});
const HACHURA_PADRAO = 0.008;

export type Cor = readonly [number, number, number, number];
type Quatro = readonly [number, number, number, number];

export interface FormaCena {
  readonly tipo: number;
  /**
   * Cápsula: x0, y0, x1, y1. Caixa: centro x, y, meia largura, meia altura. Arco: centro x, y, raio, raio.
   * Quadrilátero: os dois primeiros vértices.
   */
  readonly g: Quatro;
  /** Cápsula: meia largura. Caixa: raio do canto. Arco: metade da espessura. */
  readonly raio: number;
  /** Caixa e quadrilátero: espessura da borda; 0 = preenchida. */
  readonly borda: number;
  readonly marcas: number;
  readonly cor: Cor;
  readonly cor2: Cor;
  readonly tau: readonly [number, number];
  readonly f: readonly [number, number];
  /** Caixa: ângulo do giro. Arco: início e varredura (radianos). Quadrilátero: os dois últimos vértices. */
  readonly p: Quatro;
  /** Índice (a partir de 1) do movimento na cena; 0 = parada. */
  readonly movimento: number;
  /** Amplia os deslocamentos da tabela (escala do grupo). */
  readonly escalaMovimento: number;
  /** Centro do giro que a tabela pede. */
  readonly pivo: readonly [number, number];
  readonly material: number;
  /** Passo das linhas da hachura, em unidades do mundo. */
  readonly hachura: number;
  /** Índice (a partir de 1) em partes; 0 = sem identificação. */
  readonly parte: number;
  /** Só com a marca ESCOAMENTO. */
  readonly reserva: number;
}

/** Região que identifica uma peça para a interação (ainda sem toque). */
export interface AreaCena {
  readonly parte: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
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
  /** Mesmo tamanho na tela em qualquer zoom, em volta deste ponto. Ausente = cresce com o desenho. */
  readonly ancora?: Ponto;
  /** Some ao aproximar. */
  readonly longe?: boolean;
}

/** Leva um ponto do desenho original ao lugar na cena; `escala` vale para espessuras, raios e medidas. */
export interface Grupo {
  readonly ponto: (x: number, y: number) => readonly [number, number];
  readonly escala: number;
  /** Giro que `ponto` já aplica (radianos): caixas, arcos e imagens giram também em torno de si. */
  readonly giro?: number;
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
  /** Identificadores do modelo técnico usados pela cena. */
  readonly partes: string[] = [];
  readonly areas: AreaCena[] = [];
  readonly movimentos: Movimento[] = [];
  private parteAtual = 0;

  /** `letra` amplia todos os textos (paisagem). */
  constructor(private readonly letra = 1) {}

  forma(p: Partial<FormaCena> & Pick<FormaCena, 'tipo' | 'g' | 'cor'>) {
    this.formas.push({
      raio: 0, borda: 0, marcas: 0, cor2: SEM_COR, tau: [0, 0], f: [0, 0], p: [0, 0, 0, 0],
      movimento: 0, escalaMovimento: 1, pivo: [0, 0], material: MATERIAL.PADRAO, parte: this.parteAtual, reserva: 0, ...p,
      hachura: p.hachura ?? (p.material ? HACHURA_PADRAO : 0),
    });
  }

  private indiceDaParte(id: string): number {
    const i = this.partes.indexOf(id);
    return i >= 0 ? i + 1 : this.partes.push(id);
  }

  /** O que for desenhado aqui dentro é da peça `id` do modelo técnico. */
  identificar(id: string, desenhar: () => void) {
    const antes = this.parteAtual;
    this.parteAtual = this.indiceDaParte(id);
    desenhar();
    this.parteAtual = antes;
  }

  area(id: string, r: Retangulo) {
    this.areas.push({ parte: this.indiceDaParte(id), x: r.x, y: r.y, w: r.w, h: r.h });
  }

  /** Liga uma forma à tabela do movimento; `pivo` é o centro dos giros. */
  movimento(m: Movimento, pivo: Ponto = { x: 0, y: 0 }): Pick<FormaCena, 'movimento' | 'pivo'> {
    const i = this.movimentos.indexOf(m);
    return { movimento: i >= 0 ? i + 1 : this.movimentos.push(m), pivo: [pivo.x, pivo.y] };
  }

  grupo(g: Grupo, desenhar: () => void) {
    const formas = this.formas.length, rotulos = this.rotulos.length, areas = this.areas.length;
    desenhar();
    const k = g.escala;
    for (let i = formas; i < this.formas.length; i++) {
      const s = this.formas[i];
      const doisPontos = s.tipo === FORMA.CAPSULA || s.tipo === FORMA.QUADRILATERO;
      const forma: Quatro = doisPontos
        ? [...g.ponto(s.g[0], s.g[1]), ...g.ponto(s.g[2], s.g[3])]
        : [...g.ponto(s.g[0], s.g[1]), s.g[2] * k, s.g[3] * k];
      const p: Quatro = s.tipo === FORMA.QUADRILATERO ? [...g.ponto(s.p[0], s.p[1]), ...g.ponto(s.p[2], s.p[3])]
        : g.giro && s.tipo !== FORMA.CAPSULA ? [s.p[0] + g.giro, s.p[1], s.p[2], s.p[3]] : s.p;
      const f = s.marcas & MARCAS_COM_PONTO ? g.ponto(s.f[0], s.f[1]) : s.f;
      this.formas[i] = {
        ...s, g: forma, p, f, raio: s.raio * k, borda: s.borda * k, hachura: s.marcas & MARCA.ESCOAMENTO ? s.hachura : s.hachura * k,
        reserva: s.reserva * k,
        escalaMovimento: s.escalaMovimento * k, pivo: s.movimento ? g.ponto(s.pivo[0], s.pivo[1]) : s.pivo,
      };
    }
    for (let i = areas; i < this.areas.length; i++) {
      const a = this.areas[i];
      const [x, y] = g.ponto(a.x, a.y), [x1, y1] = g.ponto(a.x + a.w, a.y + a.h);
      this.areas[i] = { parte: a.parte, x, y, w: x1 - x, h: y1 - y };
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

  /** Arco de espessura `largura`, do ângulo `inicio` por `varredura` radianos (y para baixo: sentido horário). */
  arco(c: Ponto, r: number, largura: number, inicio: number, varredura: number, cor: string, extra: Partial<FormaCena> = {}) {
    this.forma({
      tipo: FORMA.ARCO, g: [c.x, c.y, r, r], raio: largura / 2, p: [inicio, varredura, 0, 0], cor: corRgba(cor), ...extra,
    });
  }

  /** Quatro vértices em ordem; para um triângulo, repita um. */
  quadrilatero(v: readonly [Ponto, Ponto, Ponto, Ponto], cor: string, borda = 0, extra: Partial<FormaCena> = {}) {
    this.forma({
      tipo: FORMA.QUADRILATERO, g: [v[0].x, v[0].y, v[1].x, v[1].y], p: [v[2].x, v[2].y, v[3].x, v[3].y],
      borda, cor: corRgba(cor), ...extra,
    });
  }

  /** Recorte do atlas (u0, v0, u1, v1 em 0..1) esticado na caixa. */
  imagem(r: Retangulo, recorte: Quatro, extra: Partial<FormaCena> = {}) {
    this.forma({
      tipo: FORMA.IMAGEM, g: [r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2], cor: [1, 1, 1, 1], cor2: recorte, ...extra,
    });
  }

  rotulo(texto: string, pos: Ponto, alinhamento: Alinhamento, escala: number, cor: string, halo = true) {
    this.rotulos.push({
      texto, x: pos.x, y: pos.y, tamanho: 0.032 * escala * this.letra, alinhamento, cor: corRgba(cor), halo,
    });
  }
}
