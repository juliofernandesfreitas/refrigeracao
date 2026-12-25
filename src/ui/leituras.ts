/** Leituras do Diagnóstico: nomes dos campos e conta do resultado a partir do que foi digitado. */
import { faixaSA, type Leituras } from '../core/diagnostico';
import { diagnosticarContestado, medirSemDiagnostico, type Contestacao } from '../core/contestacao';
import type { Perfil } from '../core/perfis';
import type { Config } from './config';
import { lerNumero } from './campos';

export type Campos = Record<string, string>;

export const OBRIGATORIOS: { k: string; rotulo: string; tipo: 'p' | 't'; ajuda: string }[] = [
  { k: 'pBaixa', rotulo: 'Pressão de baixa (sucção)', tipo: 'p', ajuda: 'Válvula de serviço da sucção' },
  { k: 'tSuccao', rotulo: 'Temperatura na sucção do compressor', tipo: 't', ajuda: 'Cerca de 15 cm antes do compressor' },
  { k: 'pAlta', rotulo: 'Pressão de alta (líquido ou descarga)', tipo: 'p', ajuda: 'Válvula de serviço do líquido ou da descarga' },
  { k: 'tLiquido', rotulo: 'Temperatura da linha de líquido', tipo: 't', ajuda: 'Saída do condensador' },
];

export const EXTRAS: { k: string; rotulo: string; unidade: string; ajuda?: string }[] = [
  { k: 'tArRetorno', rotulo: 'Ar de retorno (ou da câmara), bulbo seco', unidade: '°C' },
  { k: 'tbuRetorno', rotulo: 'Ar de retorno, bulbo úmido', unidade: '°C', ajuda: 'Para o SA alvo em capilar' },
  { k: 'tArInsuflamento', rotulo: 'Ar de insuflamento', unidade: '°C' },
  { k: 'tArCondensador', rotulo: 'Ar de entrada do condensador', unidade: '°C', ajuda: 'Medido à sombra' },
  { k: 'tSaidaEvap', rotulo: 'Saída do evaporador', unidade: '°C', ajuda: 'Junto ao bulbo da válvula' },
  { k: 'tDescarga', rotulo: 'Temperatura de descarga', unidade: '°C', ajuda: '15 cm após o compressor, sensor isolado' },
  { k: 'corrente', rotulo: 'Corrente do compressor', unidade: 'A' },
  { k: 'correnteNominal', rotulo: 'Corrente da placa (RLA)', unidade: 'A' },
  { k: 'tFiltroEntrada', rotulo: 'Entrada do filtro secador', unidade: '°C' },
  { k: 'tFiltroSaida', rotulo: 'Saída do filtro secador', unidade: '°C' },
];

/** Contexto técnico usado na conta (o mesmo da configuração ou o guardado num atendimento). */
export type Contexto = Pick<Config, 'fluido' | 'perfil' | 'compressor' | 'unidade' | 'altitude'>;

/**
 * Faz a mesma conta da tela do Diagnóstico. `auto` são valores que entram só quando o campo está vazio
 * (ex.: ar externo da previsão do tempo). Devolve null enquanto faltar uma das quatro leituras do manifold.
 * `comDiagnostico` false faz só as medições (SA, SR, faixas e alarmes) e não roda o motor de hipóteses de falha.
 */
export function calcularResultado(ctx: Contexto, perfil: Perfil, c: Campos, auto: Campos = {}, contestacao?: Contestacao | null, comDiagnostico = true) {
  const num = (k: string) => lerNumero(c[k] || auto[k] || '');
  if (!OBRIGATORIOS.every((o) => num(o.k) !== undefined)) return null;
  const l: Leituras = {
    fluido: ctx.fluido, unidade: ctx.unidade, altitude: lerNumero(ctx.altitude) ?? 0, compressor: ctx.compressor,
    pBaixa: num('pBaixa')!, pAlta: num('pAlta')!, tSuccao: num('tSuccao')!, tLiquido: num('tLiquido')!,
  };
  for (const e of EXTRAS) (l as unknown as Record<string, number | undefined>)[e.k] = num(e.k);
  return { d: comDiagnostico ? diagnosticarContestado(perfil, l, contestacao) : medirSemDiagnostico(perfil, l), l };
}

/** Os números que resumem um diagnóstico: SA (como a tela mostra), SR e a falha mais provável. */
export function resumoDoResultado(perfil: Perfil, r: NonNullable<ReturnType<typeof calcularResultado>>) {
  const fsa = faixaSA(perfil, r.d.calculos);
  return {
    sa: fsa.valor,
    rotuloSA: fsa.origem === 'SA do evaporador' ? 'SA do evaporador' : 'Superaquecimento',
    sr: r.d.calculos.sr,
    falha: r.d.normal || r.d.semDiagnostico ? null : r.d.hipoteses[0]?.falha.nome ?? null,
    normal: r.d.normal,
  };
}
