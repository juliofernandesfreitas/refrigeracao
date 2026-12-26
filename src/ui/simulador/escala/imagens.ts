/** Imagens próprias da tela em escala, geradas em modelagem/ (nenhuma é de fabricante). */
import condCorpo from './imagens/condensador-corpo.webp';
import condGrade from './imagens/condensador-grade.webp';
import condHelice from './imagens/condensador-helice.webp';
import evapCorpo from './imagens/evaporador-corpo.webp';
import evapGrade from './imagens/evaporador-grade.webp';
import evapHelice from './imagens/evaporador-helice.webp';
import parado from './imagens/mtz80-parado.webp';
import fundo from './imagens/mtz80-fundo.webp';
import giro from './imagens/mtz80-giro.webp';
import barra from './imagens/mtz80-barra.webp';
import p1a from './imagens/mtz80-p1a.webp';
import p1b from './imagens/mtz80-p1b.webp';
import p2a from './imagens/mtz80-p2a.webp';
import p2b from './imagens/mtz80-p2b.webp';
import b1cabeca from './imagens/mtz80-b1cabeca.webp';
import b1haste from './imagens/mtz80-b1haste.webp';
import b2cabeca from './imagens/mtz80-b2cabeca.webp';
import b2haste from './imagens/mtz80-b2haste.webp';
import m1 from './imagens/mtz80-m1.webp';
import m2 from './imagens/mtz80-m2.webp';
import type { Imagens } from './mtz80/MecanismoMtz80';

export const IMAGENS_MTZ80: Imagens = Object.freeze({ fundo, giro, barra, p1a, p1b, p2a, p2b, b1cabeca, b1haste, b2cabeca, b2haste, m1, m2 });

const URLS = Object.freeze({ condCorpo, condGrade, condHelice, evapCorpo, evapGrade, evapHelice, parado });
export type ImagensCena = Readonly<Record<keyof typeof URLS, CanvasImageSource>>;

export async function carregarImagensCena(): Promise<ImagensCena> {
  const pares = await Promise.all(Object.entries(URLS).map(async ([k, url]) => {
    const e = new Image();
    e.src = url;
    await e.decode();
    return [k, e] as const;
  }));
  return Object.freeze(Object.fromEntries(pares)) as ImagensCena;
}
