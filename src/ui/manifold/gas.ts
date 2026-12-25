/** Gás que o manifold ligado está mandando. Só avisa quando ele muda, não a cada leitura. */
import { useEffect, useState } from 'preact/hooks';
import { ouvirManifold, situacaoManifold } from '../ManifoldBluetooth';

function gasAgora(): string | null {
  const s = situacaoManifold();
  return s.leitura && (s.estado === 'lendo' || s.reconectando) ? s.leitura.fluido : null;
}

export function useGasDoManifold(ligado: boolean): string | null {
  const [gas, setGas] = useState<string | null>(null);
  useEffect(() => {
    if (!ligado) { setGas(null); return undefined; }
    const ver = () => setGas(gasAgora());
    ver();
    return ouvirManifold(ver);
  }, [ligado]);
  return gas;
}
