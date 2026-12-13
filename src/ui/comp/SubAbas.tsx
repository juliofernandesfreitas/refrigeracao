import { useEffect, useRef } from 'preact/hooks';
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
  /** Quantas fichas por linha, no máximo (padrão: todas numa linha); com fonte grande descem para a linha de baixo. */
  colunas?: number;
  rotulo: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Quando as fichas rolam de lado (tema New), a ativa fica sempre à vista.
  useEffect(() => {
    const caixa = ref.current;
    const el = caixa?.querySelector<HTMLElement>('.sub-aba.ativa');
    if (!caixa || !el || caixa.scrollWidth <= caixa.clientWidth + 1) return;
    const esq = el.getBoundingClientRect().left - caixa.getBoundingClientRect().left + caixa.scrollLeft;
    if (esq < caixa.scrollLeft || esq + el.offsetWidth > caixa.scrollLeft + caixa.clientWidth) {
      caixa.scrollLeft = Math.max(0, esq - (caixa.clientWidth - el.offsetWidth) / 2);
    }
  }, [ativa]);
  return (
    <div ref={ref} class="sub-abas" role="tablist" aria-label={rotulo} style={`--colunas:${colunas ?? fichas.length}`}>
      {fichas.map((f, i) => (
        <button type="button" role="tab" aria-selected={ativa === f.id} class={`sub-aba${ativa === f.id ? ' ativa' : ''}${i === fichas.length - 1 && fichas.length % (colunas ?? fichas.length) === 1 ? ' larga' : ''}`}
          data-nome={f.nome} onClick={() => aoEscolher(f.id)}>
          <span class="sub-aba-texto">{f.nome}{f.contagem !== undefined && f.contagem > 0 && <span class="sub-aba-conta">{f.contagem}</span>}</span>
        </button>
      ))}
    </div>
  );
}
