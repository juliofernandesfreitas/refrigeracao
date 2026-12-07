/**
 * O simulador (desenho, compressores e textos) só é carregado quando aparece: no Resultado do Diagnóstico
 * ou na ficha Simulador da aba Consulta. O resto do app abre tão rápido quanto antes; offline continua funcionando
 * porque o pedaço separado também entra no cache do app.
 */
import { Suspense, lazy } from 'preact/compat';
import type { ComponentProps } from 'preact';

const Diagnostico = lazy(() => import('./SimulatorScreen').then((m) => ({ default: m.SimuladorDiagnostico })));
const Explorador = lazy(() => import('./SimulatorScreen').then((m) => ({ default: m.SimuladorExplorador })));

function Carregando() {
  return <div class="simulador-carregando" role="status" aria-label="Carregando o simulador" />;
}

export function SimuladorDiagnosticoAdiado(p: ComponentProps<typeof Diagnostico>) {
  return <Suspense fallback={<Carregando />}><Diagnostico {...p} /></Suspense>;
}

export function SimuladorExploradorAdiado(p: ComponentProps<typeof Explorador>) {
  return <Suspense fallback={<Carregando />}><Explorador {...p} /></Suspense>;
}
