import type { ComponentChildren } from 'preact';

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

interface CampoProps {
  rotulo: string;
  unidade?: string;
  valor: string;
  onValor: (v: string) => void;
  ajuda?: string;
  negativo?: boolean;
}

/** Campo numérico grande, com botão ± (o teclado numérico do Android nem sempre tem sinal de menos). */
export function CampoNumero({ rotulo, unidade, valor, onValor, ajuda, negativo = true }: CampoProps) {
  const trocarSinal = () => onValor(valor.startsWith('-') ? valor.slice(1) : '-' + valor);
  return (
    <label class="campo">
      <span class="campo-rotulo">{rotulo}</span>
      <span class="campo-linha">
        {negativo && <button type="button" class="sinal" onClick={trocarSinal} aria-label="Trocar sinal">±</button>}
        <input type="text" inputMode="decimal" autocomplete="off" value={valor}
          onInput={(e) => onValor((e.target as HTMLInputElement).value)} />
        {unidade && <span class="campo-unidade">{unidade}</span>}
      </span>
      {ajuda && <span class="campo-ajuda">{ajuda}</span>}
    </label>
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
    <label class="campo">
      <span class="campo-rotulo">{rotulo}</span>
      <select value={valor} onChange={(e) => onValor((e.target as HTMLSelectElement).value as T)}>
        {opcoes.map((o) => <option value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  );
}

export function Cartao({ titulo, children, classe }: { titulo?: string; children: ComponentChildren; classe?: string }) {
  return (
    <section class={`cartao ${classe ?? ''}`}>
      {titulo && <h2>{titulo}</h2>}
      {children}
    </section>
  );
}
