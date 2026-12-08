/**
 * Gerador Inteligente de Parâmetros (sem internet, sem IA): texto livre e/ou atalhos → pedido → regras de
 * engenharia → códigos exatos do controlador escolhido. O mesmo pedido dá sempre a mesma tabela.
 */
import type { Controlador } from '../tipos';
import { interpretarTexto, type Interpretacao } from './interpretar';
import { aplicarRegras, type ResultadoRegras } from './regras';
import { mapearParaControlador, conferirFaixas, type ResultadoMapeamento } from './mapear';
import type { Aplicacao, Aviso, Pedido, TipoDegelo } from './tipos';

export * from './tipos';
export { interpretarTexto, normalizar } from './interpretar';
export { aplicarRegras, aplicacaoPeloSetpoint, PERFIS, LIMITES } from './regras';
export { mapearParaControlador, conferirFaixas, ajustarNaFaixa, textoValor, NOMES_PAPEL, type LinhaGerada } from './mapear';

/** Seleção rápida (chips): quando escolhida, vale mais que o texto. */
export interface Atalhos {
  aplicacao?: Aplicacao;
  degelo?: TipoDegelo;
  sensores?: 1 | 2;
}

export interface Geracao extends ResultadoRegras, ResultadoMapeamento {
  interpretacao: Interpretacao;
  pedido: Pedido;
  /** Problemas de faixa encontrados na conferência final (sempre vazio; se não estiver, nada deve ser programado). */
  foraDaFaixa: string[];
}

/** Junta o que veio do texto com os atalhos marcados (os atalhos ganham). */
export function combinarPedido(texto: Pedido, atalhos: Atalhos = {}): Pedido {
  const p: Pedido = { ...texto };
  if (atalhos.aplicacao) p.aplicacao = atalhos.aplicacao;
  if (atalhos.degelo) p.degelo = atalhos.degelo;
  if (atalhos.sensores) p.sensores = atalhos.sensores;
  return p;
}

export function gerarParametros(texto: string, atalhos: Atalhos, c: Controlador): Geracao {
  const interpretacao = interpretarTexto(texto);
  const pedido = combinarPedido(interpretacao.pedido, atalhos);
  const regras = aplicarRegras(pedido);
  const mapa = mapearParaControlador(regras.receita, c, { degelo: regras.degelo, sensores: regras.sensores });
  const foraDaFaixa = conferirFaixas(mapa.linhas, c);
  const avisos: Aviso[] = [...regras.avisos, ...mapa.avisos];
  if (interpretacao.ignorados.length) {
    avisos.push({ nivel: 'atencao', texto: `Não entendi para que serve: ${interpretacao.ignorados.join(', ')}. Escreva junto do que é (ex.: "fim de degelo a 12 °C").` });
  }
  return { ...regras, ...mapa, avisos, interpretacao, pedido, foraDaFaixa };
}
