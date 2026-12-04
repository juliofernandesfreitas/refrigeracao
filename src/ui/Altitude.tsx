import { useState } from 'preact/hooks';
import { CampoNumero } from './campos';

const CIDADES = [
  { nome: 'Nível do mar', alt: 0 },
  { nome: 'São Paulo', alt: 760 },
  { nome: 'Belo Horizonte', alt: 850 },
  { nome: 'Curitiba', alt: 935 },
  { nome: 'Brasília', alt: 1172 },
];

export function Altitude({ valor, onValor }: { valor: string; onValor: (v: string) => void }) {
  const [msg, setMsg] = useState('');
  const gps = () => {
    if (!('geolocation' in navigator)) { setMsg('Este celular não liberou o GPS para o app.'); return; }
    setMsg('Buscando posição…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (pos.coords.altitude === null) {
          setMsg('O GPS deu a posição, mas não a altitude. Escolha a cidade ou digite.');
        } else {
          onValor(String(Math.round(pos.coords.altitude)));
          setMsg(`Altitude do GPS: ${Math.round(pos.coords.altitude)} m (precisão de ±${Math.round(pos.coords.altitudeAccuracy ?? 0)} m).`);
        }
      },
      () => setMsg('Não deu para usar o GPS. Escolha a cidade ou digite.'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  return (
    <div class="altitude">
      <CampoNumero rotulo="Altitude do local" unidade="m" valor={valor} onValor={onValor} negativo={false} />
      <div class="chips">
        <button type="button" class="chip" onClick={gps}>Usar GPS</button>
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
