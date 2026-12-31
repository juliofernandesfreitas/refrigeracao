/** Peças que o técnico liga e desliga no desenho em escala, e a escolha guardada no aparelho. */
export interface PecasOpcionais {
  readonly acumuladorSuccao: boolean;
  readonly separadorOleo: boolean;
}

export const PECAS_PADRAO: PecasOpcionais = Object.freeze({ acumuladorSuccao: true, separadorOleo: true });

const opcao = (id: string, nome: string, acumuladorSuccao: boolean, separadorOleo: boolean) =>
  Object.freeze({ id, nome, pecas: Object.freeze({ acumuladorSuccao, separadorOleo }) });

/** As opções do menu "Peças"; o `id` é também o que se grava. */
export const OPCOES_PECAS = Object.freeze([
  opcao('acumulador_e_separador', 'Acumulador e separador', true, true),
  opcao('so_acumulador', 'Só acumulador', true, false),
  opcao('so_separador', 'Só separador', false, true),
  opcao('nenhum', 'Nenhum', false, false),
]);

export function idDasPecas(p: PecasOpcionais): string {
  return OPCOES_PECAS.find((o) => o.pecas.acumuladorSuccao === p.acumuladorSuccao && o.pecas.separadorOleo === p.separadorOleo)!.id;
}

const CHAVE = 'simulador.pecasOpcionais';

export function lerPecas(): PecasOpcionais {
  try {
    const gravado = localStorage.getItem(CHAVE);
    return OPCOES_PECAS.find((o) => o.id === gravado)?.pecas ?? PECAS_PADRAO;
  } catch {
    return PECAS_PADRAO;
  }
}

export function gravarPecas(p: PecasOpcionais): void {
  try { localStorage.setItem(CHAVE, idDasPecas(p)); } catch { /* sem armazenamento: vale só até fechar */ }
}
