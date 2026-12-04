/**
 * Leitor da foto no próprio celular: acha o visor, lê os números e confere pela tabela P×T.
 * Tenta alguns recortes do visor e fica com a leitura que mais confere.
 */
import { FLUIDOS } from '../core/saturacao';
import { endireitar, paraCinza, type Cinza, type Ponto } from './imagem';
import { candidatosVisor, VISOR_A, VISOR_L } from './lcd';
import { lerVisorHulter, type LeituraBruta, type Numero } from './seteSegmentos';
import { conferir, type Conferencia, type LeituraVisor, type TipoMeio } from './visor';

export interface ResultadoLocal {
  leitura: LeituraVisor;
  conferencia: Conferencia;
  /** Fluido que bate com as pressões e saturações do visor (pode diferir do escolhido no app). */
  fluido: string;
  cantos: [Ponto, Ponto, Ponto, Ponto];
  visor: Cinza;
}

const valor = (n: Numero) => n.valor;

function montar(b: LeituraBruta, tipo: TipoMeio, fluido: string): LeituraVisor {
  return {
    fluido, unidade: 'psig',
    pBaixa: valor(b.baixa), pAlta: valor(b.alta), tl: valor(b.tl), th: valor(b.th),
    meio: { tipo, esquerda: valor(b.meioEsq), direita: valor(b.meioDir) },
  };
}

/** Quantos campos saíram legíveis (número ou "----"). */
function legiveis(b: LeituraBruta): number {
  return [b.baixa, b.alta, b.tl, b.th, b.meioEsq, b.meioDir].filter((n) => n.valor !== null || n.tracos).length;
}

interface Avaliacao extends ResultadoLocal { pontos: number }

/** Lê o visor recortado por estes cantos e escolhe o fluido e o tipo de linha do meio que conferem. */
function avaliar(cinza: Cinza, cantos: [Ponto, Ponto, Ponto, Ponto], fluidoApp: string, nota: number): Avaliacao | null {
  const fluidos = [fluidoApp, ...FLUIDOS.map((f) => f.id).filter((id) => id !== fluidoApp)];
  const visor = endireitar(cinza, cantos, VISOR_L, VISOR_A);
  const b = lerVisorHulter(visor);
  if (!b) return null;
  // Tenta o fluido do app primeiro; se não conferir, procura um fluido que confira.
  let escolhido: { leitura: LeituraVisor; conferencia: Conferencia; fluido: string } | null = null;
  for (const fluido of fluidos) {
    for (const tipo of ['ev_co', 'sh_sc'] as TipoMeio[]) {
      const leitura = montar(b, tipo, fluido);
      const conferencia = conferir(leitura, fluido);
      if (conferencia.conferida) { escolhido = { leitura, conferencia, fluido }; break; }
    }
    if (escolhido) break;
  }
  if (!escolhido) {
    const leitura = montar(b, 'outro', fluidoApp);
    escolhido = { leitura, conferencia: conferir(leitura, fluidoApp), fluido: fluidoApp };
  }
  const pontos = legiveis(b) + (escolhido.conferencia.conferida ? 10 : 0) + (escolhido.fluido === fluidoApp ? 1 : 0) + nota;
  return { ...escolhido, cantos, visor, pontos };
}

const semPontos = ({ pontos: _p, ...resto }: Avaliacao): ResultadoLocal => resto;

/** Imagem já convertida, para reler com cantos ajustados à mão sem converter de novo. */
export function prepararImagem(largura: number, altura: number, rgba: Uint8ClampedArray | Uint8Array) {
  return paraCinza(largura, altura, rgba);
}

/** Lê uma foto já convertida: procura o visor sozinho e fica com o recorte que mais confere. */
export function lerImagem(img: { cinza: Cinza; saturacao: Uint8ClampedArray }, fluidoApp: string): ResultadoLocal | null {
  let melhor: Avaliacao | null = null;
  for (const c of candidatosVisor(img.cinza, img.saturacao, 6)) {
    const a = avaliar(img.cinza, c.cantos, fluidoApp, c.nota);
    if (a && (!melhor || a.pontos > melhor.pontos)) melhor = a;
  }
  return melhor && semPontos(melhor);
}

/** Lê o visor nos cantos marcados pelo técnico. */
export function lerComCantos(cinza: Cinza, cantos: [Ponto, Ponto, Ponto, Ponto], fluidoApp: string): ResultadoLocal | null {
  const a = avaliar(cinza, cantos, fluidoApp, 0);
  return a && semPontos(a);
}

/** Lê uma foto (pixels RGBA já reduzidos para ~900 px no lado maior). */
export function lerFotoLocal(largura: number, altura: number, rgba: Uint8ClampedArray | Uint8Array, fluidoApp: string): ResultadoLocal | null {
  return lerImagem(prepararImagem(largura, altura, rgba), fluidoApp);
}
