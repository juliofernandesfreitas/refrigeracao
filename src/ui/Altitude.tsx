import { useState } from 'preact/hooks';
import { CampoNumero } from './campos';
import { Icone } from './comp/Icone';

const CIDADES = [
  { nome: 'Nível do mar', alt: 0 },
  { nome: 'São Paulo', alt: 760 },
  { nome: 'Belo Horizonte', alt: 850 },
  { nome: 'Curitiba', alt: 935 },
  { nome: 'Brasília', alt: 1172 },
];

/** Elevação do terreno (m) pelo serviço gratuito Open-Meteo; null sem internet ou em erro. */
export async function buscarElevacao(lat: number, lon: number): Promise<number | null> {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`);
    if (!r.ok) return null;
    const j = await r.json();
    const v = j?.elevation?.[0];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

export function Altitude({ valor, onValor }: { valor: string; onValor: (v: string) => void }) {
  const [msg, setMsg] = useState('');
  const gps = () => {
    if (!('geolocation' in navigator)) { setMsg('Este navegador não oferece GPS para o app.'); return; }
    setMsg('Buscando posição…');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, altitude, altitudeAccuracy } = pos.coords;
        // Muitos Android não dão a altitude pelo navegador: busca a elevação do ponto quando há internet.
        const elevacao = await buscarElevacao(latitude, longitude);
        if (elevacao !== null) {
          onValor(String(Math.round(elevacao)));
          setMsg(`Altitude do local: ${Math.round(elevacao)} m (pela posição do GPS).`);
        } else if (altitude !== null) {
          onValor(String(Math.round(altitude)));
          setMsg(`Altitude do GPS: ${Math.round(altitude)} m (precisão de ±${Math.round(altitudeAccuracy ?? 0)} m).`);
        } else {
          setMsg('O GPS deu a posição, mas sem internet não deu para achar a altitude. Escolha a cidade ou digite.');
        }
      },
      (erro) => setMsg(erro.code === erro.PERMISSION_DENIED
        ? 'O GPS foi bloqueado. Libere a localização para este app nas configurações do navegador, ou escolha a cidade.'
        : 'Não deu para usar o GPS agora. Escolha a cidade ou digite a altitude.'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  return (
    <div class="altitude">
      <CampoNumero rotulo="Altitude do local" unidade="m" valor={valor} onValor={onValor} negativo={false} sequencia={false} formato="linha" />
      <div class="chips">
        <button type="button" class="chip chip-gps" onClick={gps}><Icone nome="local" tamanho={16} />Usar GPS</button>
        {CIDADES.map((c) => (
          <button type="button" class={`chip ${valor === String(c.alt) ? 'ativo' : ''}`} onClick={() => { onValor(String(c.alt)); setMsg(''); }}>
            {c.nome}
          </button>
        ))}
      </div>
      {msg && <p class="nota">{msg}</p>}
    </div>
  );
}
