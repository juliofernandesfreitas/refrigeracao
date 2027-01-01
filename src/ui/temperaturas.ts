/**
 * Temperatura interna anotada à mão sem nenhuma gravação em andamento. Fica guardada até a próxima visita salva,
 * que leva as anotações das últimas 12 horas.
 */
const CHAVE = 'refrigeracao.temperaturas.v1';
const VALIDADE_MS = 12 * 60 * 60 * 1000;

/** [hora (ms), °C] */
export type Temperatura = [number, number];

function ler(): Temperatura[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(x) ? x.filter((p): p is Temperatura => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') : [];
  } catch { return []; }
}

export const temperaturasPendentes = (agora = Date.now()): Temperatura[] => ler().filter((p) => agora - p[0] <= VALIDADE_MS);

export function anotarTemperatura(graus: number, agora = Date.now()): void {
  try { localStorage.setItem(CHAVE, JSON.stringify([...temperaturasPendentes(agora), [agora, Math.round(graus * 10) / 10]])); } catch { /* sem espaço */ }
}

export function usarTemperaturas(): void {
  try { localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ }
}
