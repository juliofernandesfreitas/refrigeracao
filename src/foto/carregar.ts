/**
 * Abre a foto escolhida, já virada certo, e prepara:
 * - pixels reduzidos para o leitor do celular (lado maior até 900 px);
 * - uma JPEG menor para mostrar na tela e mandar para a IA (lado maior até 1280 px).
 */
import type { Ponto } from './imagem';
import type { PedidoLeitor, RespostaLeitor } from './leitor.worker';
import type { ResultadoLocal } from './leitorLocal';

export const LADO_LEITOR = 900;
const LADO_IA = 1280;

export interface FotoCarregada {
  /** Tamanho dos pixels do leitor (as coordenadas dos cantos usam este tamanho). */
  largura: number;
  altura: number;
  rgba: Uint8ClampedArray;
  /** JPEG para mostrar e para a IA (data URL). */
  jpeg: string;
}

function tela(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

async function abrir(arquivo: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    // Navegadores antigos: <img> já respeita a orientação da foto.
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function carregarFoto(arquivo: Blob): Promise<FotoCarregada> {
  const img = await abrir(arquivo);
  const w0 = 'naturalWidth' in img ? img.naturalWidth : img.width;
  const h0 = 'naturalHeight' in img ? img.naturalHeight : img.height;

  const escalaIa = Math.min(1, LADO_IA / Math.max(w0, h0));
  const ia = tela(Math.round(w0 * escalaIa), Math.round(h0 * escalaIa));
  ia.getContext('2d')!.drawImage(img, 0, 0, ia.width, ia.height);
  const jpeg = ia.toDataURL('image/jpeg', 0.85);

  const escala = Math.min(1, LADO_LEITOR / Math.max(w0, h0));
  const lt = tela(Math.round(w0 * escala), Math.round(h0 * escala));
  const ctx = lt.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(ia, 0, 0, lt.width, lt.height);
  const { data } = ctx.getImageData(0, 0, lt.width, lt.height);
  if ('close' in img) img.close();
  return { largura: lt.width, altura: lt.height, rgba: data, jpeg };
}

let trabalhador: Worker | null = null;

function enviar(pedido: PedidoLeitor, transferir: Transferable[] = []): Promise<ResultadoLocal | null> {
  trabalhador ??= new Worker(new URL('./leitor.worker.ts', import.meta.url), { type: 'module' });
  const w = trabalhador;
  return new Promise((resolve, reject) => {
    w.onmessage = (e: MessageEvent<RespostaLeitor>) => (e.data.ok ? resolve(e.data.resultado) : reject(new Error(e.data.erro)));
    w.onerror = (e) => reject(new Error(e.message));
    w.postMessage(pedido, transferir);
  });
}

/** Lê a foto no próprio celular (procura o visor sozinho). */
export function lerNoCelular(foto: FotoCarregada, fluido: string): Promise<ResultadoLocal | null> {
  // Copia os pixels: a foto continua na tela para ajustar os cantos.
  const rgba = foto.rgba.slice();
  return enviar({ tipo: 'ler', largura: foto.largura, altura: foto.altura, rgba, fluido }, [rgba.buffer]);
}

/** Relê com os cantos que o técnico ajustou. */
export function relerComCantos(cantos: [Ponto, Ponto, Ponto, Ponto], fluido: string): Promise<ResultadoLocal | null> {
  return enviar({ tipo: 'cantos', cantos, fluido });
}
