import { useEffect, useState } from 'preact/hooks';

/**
 * Número do APK instalado (0 no navegador ou enquanto não se sabe). Fica fora do atualizador para as telas
 * que também entram no HTML offline: lá o atualizador não monta (importa `virtual:pwa-register`).
 */
let numero = 0;
const ouvintes = new Set<(n: number) => void>();

export function definirApkInstalado(n: number): void {
  numero = n;
  ouvintes.forEach((f) => f(n));
}

export const numeroDoApk = () => numero;

export function useApkInstalado(): number {
  const [n, setN] = useState(numero);
  useEffect(() => {
    ouvintes.add(setN);
    setN(numero);
    return () => { ouvintes.delete(setN); };
  }, []);
  return n;
}
