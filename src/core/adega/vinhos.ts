/**
 * Temperatura de serviço por tipo de vinho e sugestão de temperatura da adega pelos vinhos do cliente.
 * Ficha F-007, seção 1.1.1 da especificação (docs/teoria/carga-termica/03-adegas-selecao-equipamentos.md).
 * Valores de referência de sommelier, a conferir pelo Júlio (F-007 P12).
 */
import type { Faixa } from '../perfis';

export type TipoVinho =
  | 'espumante_doce' | 'champanhe_brut' | 'champanhe_safrado' | 'branco_sobremesa' | 'branco_leve'
  | 'rose' | 'branco_encorpado' | 'tinto_leve' | 'tinto_medio' | 'tinto_encorpado'
  | 'jerez_fino' | 'porto_tawny' | 'porto_ruby_vintage';

export interface ServicoVinho {
  id: TipoVinho;
  nome: string;
  exemplos: string;
  /** Temperatura ideal de serviço (°C). */
  ideal: number;
  /** Faixa de serviço (°C), da mais fria à mais quente. */
  faixa: Faixa;
}

/** Do mais frio para o mais quente. */
export const SERVICO_VINHO: readonly ServicoVinho[] = [
  { id: 'espumante_doce', nome: 'Espumante doce', exemplos: 'Asti, moscatel espumante', ideal: 5, faixa: [5, 6] },
  { id: 'champanhe_brut', nome: 'Champanhe e espumante brut', exemplos: 'Champanhe, Cava, Prosecco, espumante brut', ideal: 6, faixa: [6, 8] },
  { id: 'branco_sobremesa', nome: 'Branco de sobremesa', exemplos: 'Sauternes, colheita tardia, Tokaji', ideal: 8, faixa: [7, 9] },
  { id: 'jerez_fino', nome: 'Jerez fino', exemplos: 'Fino, manzanilla', ideal: 8, faixa: [7, 9] },
  { id: 'branco_leve', nome: 'Branco leve', exemplos: 'Sauvignon Blanc, Riesling, Vinho Verde, Alvarinho', ideal: 8, faixa: [7, 10] },
  { id: 'champanhe_safrado', nome: 'Champanhe safrado', exemplos: 'Champanhe millésime, de prestígio', ideal: 8, faixa: [8, 10] },
  { id: 'rose', nome: 'Rosé', exemplos: 'Rosé de Provence, rosé nacional', ideal: 9, faixa: [8, 10] },
  { id: 'branco_encorpado', nome: 'Branco encorpado', exemplos: 'Chardonnay com madeira, Viognier', ideal: 11, faixa: [10, 12] },
  { id: 'tinto_leve', nome: 'Tinto leve', exemplos: 'Beaujolais, Gamay, Pinot Noir leve', ideal: 13, faixa: [12, 14] },
  { id: 'porto_tawny', nome: 'Porto tawny', exemplos: 'Tawny 10 e 20 anos', ideal: 13, faixa: [12, 14] },
  { id: 'tinto_medio', nome: 'Tinto médio', exemplos: 'Merlot, Pinot Noir, Chianti, Carménère', ideal: 15, faixa: [14, 16] },
  { id: 'tinto_encorpado', nome: 'Tinto encorpado', exemplos: 'Cabernet Sauvignon, Malbec, Tannat, Syrah', ideal: 17, faixa: [16, 18] },
  { id: 'porto_ruby_vintage', nome: 'Porto ruby e vintage', exemplos: 'Ruby, LBV, vintage', ideal: 17, faixa: [16, 18] },
];

/** Guarda (envelhecimento): qualquer vinho, 12 a 14 °C (ótimo 13 °C), 60 a 65% de UR. Bloco 6. */
export const GUARDA_VINHO = { faixa: [12, 14] as Faixa, ideal: 13, ur: [60, 65] as Faixa };

export function servicoVinho(id: TipoVinho): ServicoVinho {
  const v = SERVICO_VINHO.find((x) => x.id === id);
  if (!v) throw new Error(`Tipo de vinho desconhecido: ${id}`);
  return v;
}

export interface ZonaAdega {
  /** Faixa comum aos vinhos da zona (°C). */
  faixa: Faixa;
  /** Temperatura sugerida para a zona (°C), múltiplo de 0,5. */
  setpoint: number;
  tipos: TipoVinho[];
}

export interface SugestaoServico {
  /** Uma zona quando todos os vinhos cabem numa temperatura só; mais de uma quando não cabem. */
  zonas: ZonaAdega[];
  /** Na adega de uma zona só com vinhos que não cabem juntos: o mais frio manda, e os outros esquentam na taça. */
  umaZonaSo?: { setpoint: number; esquentar: { tipo: TipoVinho; faixa: Faixa }[] };
}

const meioGrau = (n: number) => Math.round(n * 2) / 2;
const limitar = (n: number, [a, b]: Faixa) => Math.min(b, Math.max(a, n));

/**
 * Junta os vinhos escolhidos em zonas de temperatura: do mais frio para o mais quente, cada vinho entra
 * na zona atual enquanto a faixa comum existir. A temperatura da zona é a média dos ideais, dentro da faixa comum.
 */
export function sugerirServico(tipos: readonly TipoVinho[]): SugestaoServico {
  const escolhidos = SERVICO_VINHO.filter((v) => tipos.includes(v.id))
    .sort((a, b) => a.faixa[0] - b.faixa[0] || a.faixa[1] - b.faixa[1]);
  const grupos: { faixa: Faixa; vinhos: ServicoVinho[] }[] = [];
  for (const v of escolhidos) {
    const g = grupos[grupos.length - 1];
    const lo = g ? Math.max(g.faixa[0], v.faixa[0]) : 0;
    const hi = g ? Math.min(g.faixa[1], v.faixa[1]) : 0;
    if (g && lo <= hi) {
      g.faixa = [lo, hi];
      g.vinhos.push(v);
    } else {
      grupos.push({ faixa: [...v.faixa] as Faixa, vinhos: [v] });
    }
  }
  const zonas = grupos.map((g) => ({
    faixa: g.faixa,
    setpoint: limitar(meioGrau(g.vinhos.reduce((s, v) => s + v.ideal, 0) / g.vinhos.length), g.faixa),
    tipos: g.vinhos.map((v) => v.id),
  }));
  if (zonas.length < 2) return { zonas };
  const fria = zonas[0];
  return {
    zonas,
    umaZonaSo: {
      setpoint: fria.setpoint,
      esquentar: zonas.slice(1).flatMap((z) => z.tipos.map((t) => ({ tipo: t, faixa: servicoVinho(t).faixa }))),
    },
  };
}

/**
 * Faixa para gravar na adega (temperatura da câmara do app): a faixa comum, ou a temperatura sugerida
 * ±0,5 °C quando a faixa comum tem menos de 1 °C.
 */
export function faixaParaAdega(z: ZonaAdega): Faixa {
  return z.faixa[1] - z.faixa[0] >= 1 ? z.faixa : [z.setpoint - 0.5, z.setpoint + 0.5];
}
