/** O tema Modos só é carregado quando está em uso: quem fica nos outros temas não paga por ele. Funciona sem internet (entra no cache do app). */
import { Suspense, lazy } from 'preact/compat';
import type { PropsModos } from './TelaModos';

const Tela = lazy(() => import('./TelaModos').then((m) => ({ default: m.TelaModos })));
export function TelaModosAdiada(p: PropsModos) {
  return <Suspense fallback={<div class="modos-tela" role="status" aria-label="Carregando o modo" />}><Tela {...p} /></Suspense>;
}
