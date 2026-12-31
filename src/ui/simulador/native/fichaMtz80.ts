/**
 * Textos da vista em camadas do compressor de referência (2B.4-B, docs/simulador-vulkan/24).
 *
 * A fonte é `modelagem/pecas.json` e `modelagem/parametros.json`, os mesmos arquivos do modelo geométrico.
 * Nada aqui é da BCCT nem passa por ela: são dados de um modelo de compressor, cada um com a sua origem.
 */
import pecas from '../../../../modelagem/pecas.json';
import parametros from '../../../../modelagem/parametros.json';
import type { CartaoVulkan, SecaoCartaoVulkan } from './ponteVulkan';

export type Origem = 'F' | 'M' | 'C' | 'I' | 'E' | 'P';

/** Por extenso e com cor própria; o nome vai junto, a cor não é o único sinal. */
export const ORIGENS: Readonly<Record<Origem, { readonly label: string; readonly color: string }>> = {
  F: { label: 'Publicado pelo fabricante', color: '#4ADE80' },
  M: { label: 'Medido no arquivo 3D', color: '#38BDF8' },
  C: { label: 'Calculado', color: '#A78BFA' },
  I: { label: 'Inferido de ilustração', color: '#FACC15' },
  E: { label: 'Estimado', color: '#FB923C' },
  P: { label: 'Proposto para o desenho', color: '#F472B6' },
};

interface Parametro {
  valor: number | number[];
  origem: string;
  rotulo: string;
  unidade: string;
  fonte: string;
  depende?: string[];
  hipotese?: string;
}

interface Peca {
  chave: string;
  nome: string;
  principio: string;
  afirmacoes: { origem: string; texto: string; fonte: string; depende?: string[] }[];
  parametros: string[];
}

const PARAMETROS = parametros as Record<string, Parametro>;
const PECAS = new Map((pecas as Peca[]).map((p) => [p.chave, p]));
const origem = (letra: string) => ORIGENS[letra as Origem];

const RODAPE = 'Referência técnica: Danfoss Maneurop MTZ80-9VI. Sem vínculo nem aprovação do fabricante. '
  + 'Desenho próprio e ilustrativo; nada aqui é medição deste equipamento.';

/** Parâmetros propostos e estimados de que um cálculo depende, direta ou indiretamente. */
function bases(chaves: readonly string[], achados: Record<'P' | 'E', Set<string>>, hipoteses: Set<string>) {
  for (const chave of chaves) {
    const p = PARAMETROS[chave];
    if (p.origem === 'P' || p.origem === 'E') achados[p.origem].add(p.rotulo);
    if (p.hipotese) hipoteses.add(p.hipotese);
    bases(p.depende ?? [], achados, hipoteses);
  }
}

function notaDoCalculo(chaves: readonly string[]): string {
  const achados = { P: new Set<string>(), E: new Set<string>() };
  const hipoteses = new Set<string>();
  bases(chaves, achados, hipoteses);
  const frases = [
    ...(achados.P.size ? [`Depende de valor proposto: ${[...achados.P].join(', ')}.`] : []),
    ...(achados.E.size ? [`Depende de valor estimado: ${[...achados.E].join(', ')}.`] : []),
    ...hipoteses,
  ];
  return frases.length ? frases.join(' ') : 'Depende só de valores publicados ou medidos.';
}

const numero = (v: number | number[]): string =>
  Array.isArray(v) ? v.map(numero).join(' / ') : String(v).replace('.', ',');

export function cartaoDoModelo(chave: string, cliente: boolean): CartaoVulkan | null {
  const peca = PECAS.get(chave);
  if (!peca) return null;
  const principio: SecaoCartaoVulkan = { label: 'Como funciona (princípio geral)', text: peca.principio };
  const afirmacoes = peca.afirmacoes.map((a): SecaoCartaoVulkan => ({
    label: '',
    text: a.texto,
    origin: origem(a.origem),
    source: a.fonte,
    ...(a.origem === 'C' ? { note: notaDoCalculo(a.depende ?? []) } : {}),
  }));
  const detalhes = peca.parametros.map((nome): SecaoCartaoVulkan => {
    const p = PARAMETROS[nome];
    return {
      label: p.rotulo,
      text: `${numero(p.valor)} ${p.unidade}`,
      origin: origem(p.origem),
      source: p.fonte,
      ...(p.origem === 'C' ? { note: notaDoCalculo([nome]) } : {}),
    };
  });
  return Object.freeze({
    part: chave,
    title: peca.nome,
    subtitle: 'Compressor de referência MTZ80-9VI',
    alert: '',
    critical: false,
    sections: Object.freeze(cliente ? [principio] : [principio, ...afirmacoes]),
    ...(cliente || !detalhes.length ? {} : { details: Object.freeze(detalhes) }),
    footer: RODAPE,
    canInspect: false,
  });
}
