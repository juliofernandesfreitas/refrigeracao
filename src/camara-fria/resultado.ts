/** Capacidades dos trocadores como aparecem na tela da câmara. Fora da tabela de altitude o número não existe. */
export function textosDeCapacidade(r: { evaporadora: number | null; rejeicao: number | null }) {
  const kw = (w: number) => (w / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const kcal = (w: number) => (Math.round((w * 3.6) / 4.1868 / 10) * 10).toLocaleString('pt-BR');
  const consultar = 'consultar o fabricante';
  return {
    evaporadora: r.evaporadora === null ? consultar : `A partir de ${kw(r.evaporadora)} kW · ${kcal(r.evaporadora)} kcal/h`,
    rejeicao: r.rejeicao === null ? consultar : `${kw(r.rejeicao)} kW`,
  };
}
