/**
 * Movimento ilustrativo (ventiladores, bolhas) com descanso. Contínuo: anda sempre que há leitura, como no estudo das doze versões.
 * Econômico: anda na taxa cheia da tela depois de um toque ou de uma mudança de situação, desacelera e para de desenhar.
 * Leitura, ponteiro, transição e gesto nunca passam por aqui: esses são sempre desenhados na hora.
 */
import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';

export type Movimento = 'continuo' | 'economico';
export const Mov = createContext<Movimento>('continuo');
export const DESCANSO_MS = 6000;
/** Tempo para desacelerar até parar, ou voltar à velocidade cheia. */
export const RAMPA_MS = 900;

/** Diz se a ilustração deve estar em movimento. `chave` é a situação mostrada: quando muda, a ilustração volta a andar. */
export function useDesperto(chave: string, pode: boolean): boolean {
  const eco = useContext(Mov) === 'economico', [ac, setAc] = useState(true);
  useEffect(() => {
    if (!eco || !pode) { setAc(true); return; }
    let t = 0; const acorda = () => { setAc(true); clearTimeout(t); t = window.setTimeout(() => setAc(false), DESCANSO_MS); }; acorda();
    const o = { capture: true, passive: true } as const; addEventListener('pointerdown', acorda, o); addEventListener('pointerup', acorda, o); addEventListener('pointercancel', acorda, o);
    return () => { clearTimeout(t); removeEventListener('pointerdown', acorda, o); removeEventListener('pointerup', acorda, o); removeEventListener('pointercancel', acorda, o); };
  }, [eco, pode, chave]);
  return !eco || ac;
}
