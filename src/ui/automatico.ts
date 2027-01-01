/**
 * Preenchimento automático pelo local: altitude (GPS + elevação) e ar externo (previsão do tempo).
 * Usa o serviço gratuito Open-Meteo, o mesmo da busca de altitude. Sem internet ou sem GPS,
 * nada é preenchido e o técnico digita como antes.
 */
import { useEffect, useState } from 'preact/hooks';
import { buscarElevacao } from './Altitude';

export interface ArExterno {
  /** °C, já arredondado a 1 casa. */
  valor: number;
  /** Hora local da leitura da previsão, "HH:MM". */
  hora: string;
}

/** Temperatura do ar agora no ponto (°C), pela previsão; null sem internet ou em erro. */
export async function buscarArExterno(lat: number, lon: number): Promise<number | null> {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m`);
    if (!r.ok) return null;
    const j = await r.json();
    const v = j?.current?.temperature_2m;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

export function posicao(): Promise<GeolocationPosition | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise((ok) => navigator.geolocation.getCurrentPosition(ok, () => ok(null), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10 * 60 * 1000 }));
}

/**
 * Ao abrir o app, pega a posição uma vez e, conforme as preferências,
 * atualiza a altitude e busca o ar externo.
 */
export function useLocalAutomatico(opcoes: {
  altitude: boolean;
  arExterno: boolean;
  aoAchar: (altitudeM: number) => void;
}): { arExterno: ArExterno | null } {
  const [arExterno, setArExterno] = useState<ArExterno | null>(null);
  useEffect(() => {
    if (!opcoes.altitude && !opcoes.arExterno) return;
    let vivo = true;
    (async () => {
      const pos = await posicao();
      if (!pos || !vivo) return;
      const { latitude, longitude } = pos.coords;
      if (opcoes.altitude) {
        const elev = await buscarElevacao(latitude, longitude);
        if (vivo && elev !== null) opcoes.aoAchar(Math.round(elev));
      }
      if (opcoes.arExterno) {
        const t = await buscarArExterno(latitude, longitude);
        if (vivo && t !== null) {
          const agora = new Date();
          setArExterno({ valor: Math.round(t * 10) / 10, hora: `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}` });
        }
      }
    })();
    return () => { vivo = false; };
  }, [opcoes.altitude, opcoes.arExterno]);
  return { arExterno: opcoes.arExterno ? arExterno : null };
}
