/** Capacidade que o app não consegue calcular (fora da tabela de uma correlação) vira um pedido de consulta, nunca um número vazio. */
export const capacidadeOuConsultar = (kW: number, formatar: (kW: number) => string, semValor = 'consultar o fabricante'): string => (Number.isFinite(kW) && kW > 0 ? formatar(kW) : semValor);
