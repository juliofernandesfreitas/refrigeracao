/**
 * Modos de funcionamento do diagnóstico. Só decide QUANDO o motor de hipóteses de falha roda;
 * as medições, as contas (SA, SR, saturação), os alarmes operacionais e o Bluetooth são sempre os mesmos.
 *
 *   instrumentacao: o app é só instrumento de medição. O motor de diagnóstico não roda em nenhum lugar.
 *   manual:         o motor roda só quando o técnico pede (botão no Resultado).
 *   automatico:     comportamento de sempre: o motor roda a cada leitura e nas verificações de 5 minutos da gravação.
 */
export type ModoDiagnostico = 'instrumentacao' | 'manual' | 'automatico';

export interface OpcaoModoDiagnostico {
  id: ModoDiagnostico;
  nome: string;
  /** Nome para o seletor pequeno do campo. */
  curto: string;
  descricao: string;
}

export const MODOS_DIAGNOSTICO: readonly OpcaoModoDiagnostico[] = [
  { id: 'instrumentacao', nome: 'Instrumentação', curto: 'Só medir', descricao: 'Só medição: o app mostra leituras, gráficos, SA, SR e alarmes, sem sugerir falhas.' },
  { id: 'manual', nome: 'Diagnóstico manual', curto: 'Manual', descricao: 'O diagnóstico só roda quando você toca em "Diagnosticar" no Resultado.' },
  { id: 'automatico', nome: 'Diagnóstico automático', curto: 'Automático', descricao: 'O diagnóstico acompanha as leituras e as verificações de 5 minutos da gravação.' },
];

/** Igual ao comportamento antes de existir a escolha. */
export const MODO_PADRAO: ModoDiagnostico = 'automatico';

/** Lê o que está guardado; qualquer valor desconhecido volta ao padrão. */
export function lerModoDiagnostico(guardado: unknown): ModoDiagnostico {
  return MODOS_DIAGNOSTICO.some((m) => m.id === guardado) ? (guardado as ModoDiagnostico) : MODO_PADRAO;
}

/** O motor roda sozinho, a cada leitura. */
export const diagnosticoAutomatico = (m: ModoDiagnostico) => m === 'automatico';

/** O técnico pode ver diagnóstico (sozinho ou pedido). */
export const diagnosticoDisponivel = (m: ModoDiagnostico) => m !== 'instrumentacao';
