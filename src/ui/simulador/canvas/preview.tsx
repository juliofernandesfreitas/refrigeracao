/**
 * Página de prévias do desenho do simulador (equivalente aos @Preview), só para desenvolvimento:
 * npm run dev → /src/ui/simulador/canvas/preview.html. Não entra no build do app.
 * ?parado=1 desenha quadros parados (para capturas de tela).
 * ?so=compressores mostra só a galeria das 21 combinações de compressor.
 */
import { render } from 'preact';
import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import {
  CONSTRUCOES_COMPRESSOR, EQUIPMENT_PRESETS, NOME_CONSTRUCAO, NOME_PRINCIPIO, PRINCIPIOS_COMPRESSOR, compressor,
  estadoDoCenario, type ConstrucaoCompressor, type DiagnosticScenarioId, type PrincipioCompressor,
} from '../../../core/simulador';
import {
  PREVIEWS_REFRIGERATION_CANVAS, PreviewRefrigerationCanvas, RefrigerationCanvasPreviews, previewDe, type PreviewCanvas,
} from './RefrigerationCanvas';
import type { TemaCanvas } from './SimulatorColorTokens';

const params = new URLSearchParams(location.search);
const animar = params.get('parado') !== '1';
const so = params.get('so');

/** Galeria extra: os outros cenários e dispositivos de expansão. */
const EXTRAS = [
  previewDe('escuro', 'CONDENSADOR_SUJO', 'tunel_congelamento', 'Escuro · Condensador sujo (túnel de congelamento)'),
  previewDe('clean', 'RETORNO_DE_LIQUIDO', 'tunel_congelamento', 'Clean · Retorno de líquido (túnel de congelamento)'),
  previewDe('escuro', 'ORIFICIO_RESTRITO', 'split_inverter', 'Escuro · Orifício restrito (split inverter, VEE)'),
  previewDe('clean', 'EFEITO_HUNTING', 'transporte_industrial', 'Clean · Hunting (transporte, VET 03 externa)'),
  previewDe('escuro', 'FALTA_DE_GAS', 'geladeira_domestica', 'Escuro · Falta de gás (geladeira, capilar)'),
  previewDe('clean', 'NORMAL', 'chiller_grande_porte', 'Clean · Normal (chiller, VEE)'),
];

/** Um compressor qualquer no circuito da câmara fria (para a galeria 7 × 3). */
function previewDoCompressor(tema: TemaCanvas, principio: PrincipioCompressor, construcao: ConstrucaoCompressor,
  cenario: DiagnosticScenarioId = 'NORMAL'): PreviewCanvas {
  const p = EQUIPMENT_PRESETS.camara_fria_resfriados;
  return Object.freeze({
    id: `${tema}-${principio}-${construcao}-${cenario}`,
    titulo: `${NOME_PRINCIPIO[principio]} · ${NOME_CONSTRUCAO[construcao]}`,
    tema,
    estado: estadoDoCenario(cenario, { fluido: p.fluidoId, expansao: p.expansao, compressor: compressor(principio, construcao) }),
    acessorios: p.acessorios,
  });
}

const COMPRESSORES = PRINCIPIOS_COMPRESSOR.flatMap((pr, i) =>
  CONSTRUCOES_COMPRESSOR.map((c, j) => previewDoCompressor((i + j) % 2 === 0 ? 'escuro' : 'clean', pr, c)));

const ZOOM = [
  { preview: previewDoCompressor('escuro', 'alternativo', 'semi_hermetico', 'RETORNO_DE_LIQUIDO'), id: 'compressor' },
  { preview: previewDoCompressor('clean', 'parafuso', 'aberto', 'CONDENSADOR_SUJO'), id: 'compressor' },
  { preview: previewDoCompressor('escuro', 'scroll', 'hermetico'), id: 'compressor' },
];

render(
  <>
    {so !== 'compressores' && <>
      <h2>Prévias pedidas (Escuro e Clean × Normal, Falta de gás, Filtro obstruído)</h2>
      <RefrigerationCanvasPreviews previews={PREVIEWS_REFRIGERATION_CANVAS} animar={animar} />
      <h2>Outros cenários e expansões</h2>
      <RefrigerationCanvasPreviews previews={EXTRAS} animar={animar} />
      <h2>Zoom com moldura de foco</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
        {ZOOM.map((z) => <PreviewRefrigerationCanvas key={z.preview.id} preview={z.preview} animar={animar} foco={{ tipo: 'peca', id: z.id }} />)}
      </div>
    </>}
    <h2>Compressores: 7 princípios × 3 construções</h2>
    <RefrigerationCanvasPreviews previews={COMPRESSORES} animar={animar} />
  </>,
  document.getElementById('app')!,
);
