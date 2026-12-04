/**
 * Preferências da interface (automação), guardadas à parte da configuração técnica
 * para não mexer nos dados já salvos em `refrigeracao.config.v1`.
 */
import { useEffect, useState } from 'preact/hooks';

export interface Preferencias {
  /** Busca a altitude pelo GPS sempre que o app abre. */
  altitudeAutomatica: boolean;
  /** Preenche o ar externo com a temperatura da previsão do tempo (marcada como estimada). */
  arExternoAutomatico: boolean;
  /** Fluidos usados por último, mais recente primeiro. */
  fluidosRecentes: string[];
}

const CHAVE = 'refrigeracao.preferencias.v1';

const PADRAO: Preferencias = {
  altitudeAutomatica: true,
  arExternoAutomatico: true,
  fluidosRecentes: ['R410A', 'R32', 'R22', 'R404A'],
};

function carregar(): Preferencias {
  try {
    const s = localStorage.getItem(CHAVE);
    return s ? { ...PADRAO, ...JSON.parse(s) } : PADRAO;
  } catch {
    return PADRAO;
  }
}

/** Coloca o fluido no topo da lista de recentes (máximo de 4). */
export function registrarFluido(lista: string[], id: string): string[] {
  return [id, ...lista.filter((x) => x !== id)].slice(0, 4);
}

export function usePreferencias(): [Preferencias, (m: Partial<Preferencias>) => void] {
  const [p, setP] = useState<Preferencias>(carregar);
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* sem armazenamento: segue sem salvar */ }
  }, [p]);
  return [p, (m) => setP((x) => ({ ...x, ...m }))];
}
