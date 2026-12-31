import type { ComponentChildren, JSX } from 'preact';

/** Converte texto digitado (aceita vírgula) em número. */
export function lerNumero(s: string): number | undefined {
  const t = s.trim().replace(',', '.');
  if (t === '' || t === '-' || t === '.') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

export function fmt(v: number | null | undefined, casas = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return v.toFixed(casas).replace('.', ',');
}

/** Tecla Enter (ou "Próximo" do teclado) leva ao próximo campo de leitura; no último, fecha o teclado. */
export function irParaProximo(e: JSX.TargetedKeyboardEvent<HTMLInputElement>) {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const todos = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-sequencia]'));
  const i = todos.indexOf(e.currentTarget);
  const prox = todos[i + 1];
  if (prox) prox.focus();
  else e.currentTarget.blur();
}

interface CampoProps {
  rotulo: string;
  unidade?: string;
  valor: string;
  onValor: (v: string) => void;
  ajuda?: string;
  negativo?: boolean;
  /** Valor sugerido automaticamente (ex.: previsão do tempo), mostrado quando o campo está vazio. */
  sugestao?: { valor: string; origem: string };
  /** 'bloco' = rótulo acima e valor grande; 'linha' = rótulo à esquerda, campo à direita. */
  formato?: 'bloco' | 'linha';
  /** Participa da sequência de "Próximo" do teclado. */
  sequencia?: boolean;
  /** Mostra o botão "?" ao lado do nome, que explica como tirar a leitura. */
  aoExplicar?: () => void;
  /** Linha discreta sob o input (ex.: temperatura de saturação). String vazia reserva o espaço; undefined não mostra nada. */
  rodape?: string;
}

/** Campo numérico grande, com tecla ± (o teclado numérico do Android nem sempre tem sinal de menos). */
export function CampoNumero({ rotulo, unidade, valor, onValor, ajuda, negativo = true, sugestao, formato = 'bloco', sequencia = true, aoExplicar, rodape }: CampoProps) {
  const trocarSinal = () => {
    const base = valor === '' && sugestao ? sugestao.valor : valor;
    onValor(base.startsWith('-') ? base.slice(1) : '-' + base);
  };
  const usandoSugestao = valor === '' && sugestao !== undefined;
  return (
    <label class={`campo campo-${formato}${usandoSugestao ? ' campo-sugerido' : ''}${aoExplicar ? ' campo-com-explicar' : ''}`}>
      <span class="campo-texto">
        <span class="campo-rotulo">
          <span class="campo-rotulo-nome">
            {aoExplicar ? (
              // A última palavra vai grudada no "?", para a bolinha não descer sozinha para outra linha.
              <>
                {rotulo.slice(0, rotulo.lastIndexOf(' ') + 1)}
                <span class="campo-rotulo-fim">
                  {rotulo.slice(rotulo.lastIndexOf(' ') + 1)}
                  <button type="button" class="campo-explicar" onClick={(e) => { e.preventDefault(); aoExplicar(); }}
                    aria-label={`Como tirar a leitura: ${rotulo}`}>?</button>
                </span>
              </>
            ) : rotulo}
          </span>
          {unidade && formato === 'bloco' && <span class="campo-unidade-rotulo">{unidade}</span>}
        </span>
        {usandoSugestao && (
          <span class="campo-origem"><Raio />{sugestao.origem}</span>
        )}
        {ajuda && !usandoSugestao && <span class="campo-ajuda">{ajuda}</span>}
      </span>
      <span class="campo-caixa">
        {negativo && <button type="button" class="campo-sinal" onClick={trocarSinal} aria-label={`Trocar sinal de ${rotulo}`}>±</button>}
        <input type="text" inputMode="decimal" autocomplete="off" enterKeyHint="next" value={valor}
          placeholder={usandoSugestao ? sugestao.valor : ''}
          data-sequencia={sequencia ? '' : undefined}
          onKeyDown={sequencia ? irParaProximo : undefined}
          onInput={(e) => onValor((e.target as HTMLInputElement).value)} />
        {unidade && formato === 'linha' && <span class="campo-unidade">{unidade}</span>}
      </span>
      {rodape !== undefined && <span class="campo-sat" aria-live="polite">{rodape}</span>}
    </label>
  );
}

function Raio() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
    </svg>
  );
}

interface SelecaoProps<T extends string> {
  rotulo: string;
  valor: T;
  opcoes: { id: T; nome: string }[];
  onValor: (v: T) => void;
}

export function Selecao<T extends string>({ rotulo, valor, opcoes, onValor }: SelecaoProps<T>) {
  return (
    <label class="selecao">
      <span class="selecao-rotulo">{rotulo}</span>
      <select value={valor} onChange={(e) => onValor((e.target as HTMLSelectElement).value as T)}>
        {opcoes.map((o) => <option value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  );
}

export function Cartao({ titulo, children, classe, id }: { titulo?: ComponentChildren; children: ComponentChildren; classe?: string; id?: string }) {
  return (
    <section class={`cartao ${classe ?? ''}`} id={id}>
      {titulo && <h2 class="cartao-titulo">{titulo}</h2>}
      {children}
    </section>
  );
}
