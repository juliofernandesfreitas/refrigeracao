/**
 * Mede quantos quadros por segundo o app recebe (60, 90, 120 Hz…) e a resolução real da tela.
 * Mostrado em Mais › Sobre, para conferir no celular se a tela de 120 Hz está sendo usada.
 */
import { useEffect, useState } from 'preact/hooks';

const TAXAS_COMUNS = [24, 30, 48, 60, 72, 90, 96, 120, 144, 165];

/** Taxa em Hz a partir dos intervalos entre quadros (ms). Usa a mediana e encosta na taxa comum mais perto (±4%). */
export function taxaDosIntervalos(intervalos: readonly number[]): number | null {
  const v = intervalos.filter((d) => Number.isFinite(d) && d > 2 && d < 100).sort((a, b) => a - b);
  if (v.length < 10) return null;
  const hz = 1000 / v[v.length >> 1];
  const comum = TAXAS_COMUNS.find((t) => Math.abs(hz - t) / t <= 0.04);
  return comum ?? Math.round(hz);
}

/**
 * Resolução física em pixels, lado maior primeiro (ex.: "3120 × 1440").
 * O navegador arredonda a largura em CSS (1440 / 3,5 = 411,43 vira 411), então o produto sai 1 ou 2 px
 * abaixo; as telas têm lados múltiplos de 4, então arredonda para o múltiplo de 4 mais perto.
 */
export function resolucaoFisica(largura: number, altura: number, dpr: number): string | null {
  if (!(largura > 0 && altura > 0 && dpr > 0)) return null;
  const a = Math.round((largura * dpr) / 4) * 4, b = Math.round((altura * dpr) / 4) * 4;
  return `${Math.max(a, b)} × ${Math.min(a, b)}`;
}

/** Mede a taxa durante ~1,5 s depois de abrir (null enquanto mede ou sem requestAnimationFrame). */
export function useTaxaTela(): number | null {
  const [taxa, setTaxa] = useState<number | null>(null);
  useEffect(() => {
    if (typeof requestAnimationFrame !== 'function') return;
    const intervalos: number[] = [];
    let anterior = 0, inicio = 0, id = 0;
    const passo = (t: number) => {
      if (anterior) intervalos.push(t - anterior); else inicio = t;
      anterior = t;
      if (t - inicio < 1500) id = requestAnimationFrame(passo);
      else setTaxa(taxaDosIntervalos(intervalos));
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, []);
  return taxa;
}
