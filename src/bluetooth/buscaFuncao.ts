/**
 * Busca do comando que troca a função do CMS061 (como F1 a F4): manda códigos de tecla um a um e vigia a leitura.
 * Para no primeiro que muda alguma coisa ou se a conexão cair, para não seguir mexendo sem o técnico ver.
 */
import type { LeituraAlicate } from './cms061';

/** Já testados no aparelho, nenhum troca a função: 01 a 14 em hexadecimal. A busca começa no 15. */
export const FAIXAS_DA_BUSCA: readonly (readonly [number, number])[] = [[0x15, 0x3f], [0x40, 0x7f], [0x80, 0xbf], [0xc0, 0xff]];
/** O alicate leva até uns 500 ms para mandar a leitura já trocada. */
export const ESPERA_DA_BUSCA_MS = 800;

export const hexa = (c: number) => c.toString(16).toUpperCase().padStart(2, '0');

/** Função e marcas do visor; o número fica fora, porque muda o tempo todo. */
export function resumoDaLeitura(l: LeituraAlicate | null): string {
  if (!l) return 'sem leitura';
  const marcas = [l.auto && 'AUTO', l.hold && 'HOLD', l.rel && 'REL', l.min && 'MIN', l.max && 'MAX', l.inrush && 'INRUSH'].filter(Boolean);
  return [l.nome, ...marcas].join(' ');
}

export type FimDaBusca =
  | { fim: 'nada' }
  | { fim: 'parou' | 'caiu'; codigo: number }
  | { fim: 'mudou'; codigo: number; antes: string; depois: string };

export interface OpcoesDaBusca {
  de: number;
  ate: number;
  enviar: (codigo: number) => Promise<boolean>;
  /** Leitura de agora; null se a conexão caiu. */
  ler: () => LeituraAlicate | null;
  esperar: (ms: number) => Promise<void>;
  aoTestar?: (codigo: number) => void;
  parar?: () => boolean;
}

export async function buscarFuncao(o: OpcoesDaBusca): Promise<FimDaBusca> {
  for (let codigo = o.de; codigo <= o.ate; codigo++) {
    if (o.parar?.()) return { fim: 'parou', codigo };
    const leitura = o.ler();
    if (!leitura) return { fim: 'caiu', codigo };
    const antes = resumoDaLeitura(leitura);
    o.aoTestar?.(codigo);
    if (!(await o.enviar(codigo))) return { fim: 'caiu', codigo };
    await o.esperar(ESPERA_DA_BUSCA_MS);
    const nova = o.ler();
    if (!nova) return { fim: 'caiu', codigo };
    const depois = resumoDaLeitura(nova);
    if (depois !== antes) return { fim: 'mudou', codigo, antes, depois };
  }
  return { fim: 'nada' };
}
