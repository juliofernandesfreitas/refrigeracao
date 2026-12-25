/**
 * Leituras que entram sozinhas: manifold pelo Bluetooth (pressões e pinças) e alicate (corrente).
 * Usado pelo Diagnóstico e pela tela Medir do tema Manifold.
 */
import { useEffect } from 'preact/hooks';
import { temBluetooth } from '../bluetooth/plugin';
import { correnteParaDiagnostico } from '../bluetooth/cms061';
import { useAlicate, useCorrenteNoDiagnostico } from './AlicateBluetooth';
import { camposDoManifold, useManifoldAoVivo } from './ManifoldBluetooth';
import { fmt } from './campos';
import type { Config } from './config';
import type { Campos } from './leituras';

export interface LeiturasDosAparelhos {
  /** Campos que o manifold está mandando agora (só os que ele tem); null sem manifold lendo. */
  camposBt: Campos | null;
  /** Corrente que o alicate está mandando agora; null quando não entra. */
  amperes: number | null;
}

/** `ligado` false só mostra o que chega, sem escrever nas leituras (tela pausada ou outra tela aberta). */
export function useLeiturasDosAparelhos(cfg: Config, c: Campos, setC: (f: (x: Campos) => Campos) => void, ligado = true): LeiturasDosAparelhos {
  const bt = useManifoldAoVivo();
  const comBluetooth = temBluetooth();
  // Conectado ao manifold pelo Bluetooth: as leituras entram sozinhas e se atualizam a cada segundo.
  const camposBt = comBluetooth && bt.estado === 'lendo' && bt.leitura ? camposDoManifold(bt.leitura, cfg) : null;
  useEffect(() => {
    if (ligado && camposBt && Object.entries(camposBt).some(([k, v]) => c[k] !== v)) setC((x) => ({ ...x, ...camposBt }));
  }, [bt.quando, cfg.unidade, ligado]);
  // Alicate ligado em corrente AC: a corrente entra sozinha, uma vez por segundo, enquanto a chave estiver ligada.
  const alicate = useAlicate();
  const correnteLigada = useCorrenteNoDiagnostico();
  const amperes = comBluetooth && correnteLigada && alicate.estado === 'lendo' && alicate.leitura ? correnteParaDiagnostico(alicate.leitura) : null;
  useEffect(() => {
    if (!ligado || amperes === null) return;
    const texto = fmt(amperes, 2);
    if (c.corrente !== texto) setC((x) => ({ ...x, corrente: texto }));
  }, [Math.floor((alicate.quando ?? 0) / 1000), amperes === null, ligado]);
  return { camposBt, amperes };
}
