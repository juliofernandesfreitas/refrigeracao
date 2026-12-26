/** A tela cheia fica sempre deitada: com o celular em pé (ou o giro travado), o conteúdo é girado 90°. */
import { useEffect, useState } from 'preact/hooks';

export interface TelaDeitada {
  /** Medidas já deitadas, em px de CSS. */
  readonly w: number;
  readonly h: number;
  readonly girada: boolean;
  readonly janelaW: number;
}

export function medirTelaDeitada(janelaW: number, janelaH: number): TelaDeitada {
  const girada = janelaH > janelaW;
  return { w: girada ? janelaH : janelaW, h: girada ? janelaW : janelaH, girada, janelaW };
}

export function useTelaDeitada(): TelaDeitada {
  const [t, definir] = useState(() => medirTelaDeitada(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const medir = () => definir(medirTelaDeitada(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', medir);
    medir();
    return () => window.removeEventListener('resize', medir);
  }, []);
  return t;
}

/** Pede a tela inteira ao sistema. Muitos aparelhos recusam dentro do app: a tela cheia funciona do mesmo jeito. */
export async function pedirTelaInteira(el: HTMLElement): Promise<() => void> {
  try {
    if (!el.requestFullscreen) return () => undefined;
    await el.requestFullscreen({ navigationUI: 'hide' });
    return () => { if (document.fullscreenElement === el) void document.exitFullscreen().catch(() => undefined); };
  } catch {
    return () => undefined;
  }
}
