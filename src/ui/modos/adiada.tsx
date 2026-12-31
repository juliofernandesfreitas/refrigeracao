/** O tema Modos só é carregado quando está em uso: quem fica nos outros temas não paga por ele. Funciona sem internet (entra no cache do app). */
import { Suspense, lazy } from 'preact/compat';
import type { PropsModos, PropsMoldura } from './TelaModos';

const Tela = lazy(() => import('./TelaModos').then((m) => ({ default: m.TelaModos })));
const Moldura = lazy(() => import('./TelaModos').then((m) => ({ default: m.MolduraModos })));
export function MolduraAdiada(p: PropsMoldura) {
  return <Suspense fallback={<div class="modos-tela" role="status" aria-label="Carregando" />}><Moldura {...p} /></Suspense>;
}
export function TelaModosAdiada(p: PropsModos) {
  return <Suspense fallback={<div class="modos-tela" role="status" aria-label="Carregando o modo" />}><Tela {...p} /></Suspense>;
}
/** As telas redesenhadas vêm com a moldura: quando ela está no ar, já chegaram. */
export const AjustesDosModos = lazy(() => import('./TelaModos').then((m) => ({ default: m.AjustesModos })));
export const FerramentasDosModos = lazy(() => import('./TelaModos').then((m) => ({ default: m.FerramentasModos })));
export const MedirDosModos = lazy(() => import('./TelaModos').then((m) => ({ default: m.MedirModos })));
export const ConclusaoDosModos = lazy(() => import('./TelaModos').then((m) => ({ default: m.ConclusaoModos })));
export const VacuoDosModos = lazy(() => import('./TelaModos').then((m) => ({ default: m.VacuoModos })));
export const EntradasDosModos = lazy(() => import('./TelaModos').then((m) => ({ default: m.EntradasModos })));
