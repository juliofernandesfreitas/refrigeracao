/**
 * Tamanho da letra dos modos. O Android aumenta sozinho a letra de toda a página (o "Tamanho da fonte" do celular);
 * os modos têm desenho próprio para 100, 115 e 130%, então descontam esse aumento e aplicam o deles.
 */
import { useEffect, useState } from 'preact/hooks';

/** Faixa de desenho para uma escala. Arredonda para cima, para a letra nunca sair menor que a pedida até 130%. */
export const faixaLetra = (z: number): 100 | 115 | 130 => (z <= 1.04 ? 100 : z <= 1.17 ? 115 : 130);
export const escalaValida = (z: number) => (Number.isFinite(z) && z >= 0.5 && z <= 3 ? z : 1);

/** Quanto o Android está ampliando: um texto na página contra o mesmo texto medido fora dela. */
export function escalaDaLetra(): number {
  try {
    const t = 'MMMMMMMMMM', s = document.createElement('span'), c = document.createElement('canvas').getContext('2d');
    if (!c) return 1;
    s.textContent = t; s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:400 100px monospace;letter-spacing:0;padding:0;border:0';
    document.body.append(s); c.font = '400 100px monospace';
    const z = s.getBoundingClientRect().width / c.measureText(t).width; s.remove();
    return escalaValida(Math.round(z * 100) / 100);
  } catch { return 1; }
}
export function useEscalaDaLetra(): number {
  const [z, setZ] = useState(escalaDaLetra);
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible') setZ(escalaDaLetra()); };
    document.addEventListener('visibilitychange', f); addEventListener('resize', f);
    return () => { document.removeEventListener('visibilitychange', f); removeEventListener('resize', f); };
  }, []);
  return z;
}
