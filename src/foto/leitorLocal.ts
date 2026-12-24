/**
 * Leitor da foto no próprio celular: acha o visor, lê os números e confere pela tabela P×T.
 * Tenta alguns recortes do visor e fica com a leitura que mais confere.
 */
import { FLUIDOS, FLUIDOS_COMUNS } from '../core/saturacao';
import type { UnidadePressao } from '../core/unidades';
import { endireitar, paraCinza, type Cinza, type Ponto } from './imagem';
import { candidatosVisor, VISOR_A, VISOR_L } from './lcd';
import { lerPrint, type LeituraPrint } from './printApp';
import { lerVisorHulter, type LeituraBruta, type Numero } from './seteSegmentos';
import { conferir, type Conferencia, type LeituraVisor, type TipoMeio } from './visor';

export interface ResultadoLocal {
  leitura: LeituraVisor;
  conferencia: Conferencia;
  /** Fluido que bate com as pressões e saturações do visor (pode diferir do escolhido no app). */
  fluido: string;
  cantos: [Ponto, Ponto, Ponto, Ponto];
  /** Visor recortado e endireitado (não existe quando é o print da tela do app). */
  visor?: Cinza;
  /** true quando a imagem é o print da tela do app do manifold (não tem cantos para ajustar). */
  print?: boolean;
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
  const fluidos = [fluidoApp, ...FLUIDOS_COMUNS.map((f) => f.id).filter((id) => id !== fluidoApp)];
  const visor = endireitar(cinza, cantos, VISOR_L, VISOR_A);
  const b = lerVisorHulter(visor);
  if (!b) return null;
  // Tenta o fluido do app primeiro; se não conferir, procura entre os comuns um que confira (com os raros
  // na busca, algum quase sempre conferiria por acaso).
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

// ---------- Print da tela do app do manifold ----------

const UNIDADES_PRINT: UnidadePressao[] = ['psig', 'bar', 'kPa', 'kgfcm2'];
const soNumeros = (id: string) => id.replace(/\D/g, '');

/** Confere o print pelas duas linhas que ele mostra: EV/CO (saturação) e SH/SC. */
export function conferirPrint(p: LeituraPrint, fluido: string, unidade: UnidadePressao): { leitura: LeituraVisor; conferencia: Conferencia } {
  const leitura: LeituraVisor = {
    fluido, unidade, pBaixa: p.pBaixa, pAlta: p.pAlta, tl: p.tl, th: p.th,
    meio: { tipo: 'ev_co', esquerda: p.ev, direita: p.co },
  };
  const c1 = conferir(leitura, fluido);
  const semShSc = p.sh === null && p.sc === null;
  const c2 = semShSc ? { conferida: true, avisos: [] } : conferir({ ...leitura, meio: { tipo: 'sh_sc', esquerda: p.sh, direita: p.sc } }, fluido);
  return { leitura, conferencia: { conferida: c1.conferida && c2.conferida, avisos: [...new Set([...c1.avisos, ...c2.avisos])] } };
}

/**
 * Escolhe o fluido e a unidade que conferem com o print. Tenta primeiro o fluido escrito na barra azul
 * (pelos algarismos, ex. "22" → R22), depois o do app, depois os outros; psi antes de bar, kPa e kgf/cm².
 */
export function avaliarPrint(p: LeituraPrint, fluidoApp: string): ResultadoLocal {
  const ids = FLUIDOS_COMUNS.map((f) => f.id);
  // Os raros só entram quando o número deles está escrito no print; os comuns vêm antes (FLUIDOS já está nessa ordem).
  const doPrint = p.numeroFluido ? FLUIDOS.map((f) => f.id).filter((id) => soNumeros(id) === p.numeroFluido) : [];
  const ordem = [...new Set([...doPrint, fluidoApp, ...ids])];
  const cantos: [Ponto, Ponto, Ponto, Ponto] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  for (const fluido of ordem) {
    for (const unidade of UNIDADES_PRINT) {
      const r = conferirPrint(p, fluido, unidade);
      if (r.conferencia.conferida) return { ...r, fluido, cantos, print: true };
    }
  }
  const comunsDoPrint = doPrint.filter((id) => ids.includes(id));
  const candidatos = comunsDoPrint.length > 0 ? comunsDoPrint : doPrint;
  const fluido = candidatos.length === 1 ? candidatos[0] : fluidoApp;
  return { ...conferirPrint(p, fluido, 'psig'), fluido, cantos, print: true };
}

/** Lê uma foto já convertida: primeiro vê se é o print do app; senão procura o visor e fica com o recorte que mais confere. */
export function lerImagem(img: { cinza: Cinza; saturacao: Uint8ClampedArray }, fluidoApp: string): ResultadoLocal | null {
  const print = lerPrint(img.cinza, img.saturacao);
  if (print) return avaliarPrint(print, fluidoApp);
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
