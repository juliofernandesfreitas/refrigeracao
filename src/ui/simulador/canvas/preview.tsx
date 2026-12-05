/**
 * Página de prévias do desenho do simulador (equivalente aos @Preview), só para desenvolvimento:
 * npm run dev → /src/ui/simulador/canvas/preview.html. Não entra no build do app.
 * ?parado=1 desenha quadros parados (para capturas de tela).
 */
import { render } from 'preact';
import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import { PREVIEWS_REFRIGERATION_CANVAS, RefrigerationCanvasPreviews, previewDe } from './RefrigerationCanvas';

const animar = new URLSearchParams(location.search).get('parado') !== '1';

/** Galeria extra: os outros cenários e dispositivos de expansão. */
const EXTRAS = [
  previewDe('escuro', 'CONDENSADOR_SUJO', 'tunel_congelamento', 'Escuro · Condensador sujo (túnel de congelamento)'),
  previewDe('clean', 'RETORNO_DE_LIQUIDO', 'tunel_congelamento', 'Clean · Retorno de líquido (túnel de congelamento)'),
  previewDe('escuro', 'ORIFICIO_RESTRITO', 'split_inverter', 'Escuro · Orifício restrito (split inverter, VEE)'),
  previewDe('clean', 'EFEITO_HUNTING', 'transporte_industrial', 'Clean · Hunting (transporte, VET 03 externa)'),
  previewDe('escuro', 'FALTA_DE_GAS', 'geladeira_domestica', 'Escuro · Falta de gás (geladeira, capilar)'),
  previewDe('clean', 'NORMAL', 'chiller_grande_porte', 'Clean · Normal (chiller, VEE)'),
];

render(
  <>
    <h2>Prévias pedidas (Escuro e Clean × Normal, Falta de gás, Filtro obstruído)</h2>
    <RefrigerationCanvasPreviews previews={PREVIEWS_REFRIGERATION_CANVAS} animar={animar} />
    <h2>Outros cenários e expansões</h2>
    <RefrigerationCanvasPreviews previews={EXTRAS} animar={animar} />
  </>,
  document.getElementById('app')!,
);
