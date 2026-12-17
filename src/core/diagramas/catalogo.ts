/**
 * Circuitos e componentes dos diagramas elétricos: arquivos em assets/diagramas, empacotados no app (sem internet).
 * Para incluir um controlador, basta um arquivo em circuitos/ com o id da ficha.
 */
import type { CircuitoControlador, ComponenteCatalogo } from './tipos';

export const COMPONENTES: Readonly<Record<string, ComponenteCatalogo>> =
  (import.meta.glob('../../../assets/diagramas/componentes.json', { eager: true, import: 'default' }) as Record<string, Record<string, ComponenteCatalogo>>)[
    '../../../assets/diagramas/componentes.json'
  ];

const arquivos = import.meta.glob('../../../assets/diagramas/circuitos/*.json', { eager: true, import: 'default' }) as Record<string, CircuitoControlador>;
export const CIRCUITOS: readonly CircuitoControlador[] = Object.values(arquivos);

export function acharCircuito(controladorId: string | null | undefined, lista: readonly CircuitoControlador[] = CIRCUITOS): CircuitoControlador | undefined {
  return controladorId ? lista.find((c) => c.controlador === controladorId) : undefined;
}
