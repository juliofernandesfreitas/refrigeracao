/** Fichas no topo de uma aba (ex.: Leituras | Estática): todas visíveis, uma ativa. */
export interface Ficha<T extends string> {
  id: T;
  nome: string;
  /** Número pequeno ao lado do nome (ex.: visitas de hoje). */
  contagem?: number;
}

export function SubAbas<T extends string>({ fichas, ativa, aoEscolher, colunas, rotulo }: {
  fichas: readonly Ficha<T>[];
  ativa: T;
  aoEscolher: (id: T) => void;
  /** Quantas fichas por linha (padrão: todas numa linha). */
  colunas?: number;
  rotulo: string;
}) {
  return (
    <div class="sub-abas" role="tablist" aria-label={rotulo} style={`--colunas:${colunas ?? fichas.length}`}>
      {fichas.map((f, i) => (
        <button type="button" role="tab" aria-selected={ativa === f.id} class={`sub-aba${ativa === f.id ? ' ativa' : ''}${i === fichas.length - 1 && fichas.length % (colunas ?? fichas.length) === 1 ? ' larga' : ''}`}
          onClick={() => aoEscolher(f.id)}>
          {f.nome}{f.contagem !== undefined && f.contagem > 0 && <span class="sub-aba-conta">{f.contagem}</span>}
        </button>
      ))}
    </div>
  );
}
