/**
 * Leitura de quantidades (garrafas, pessoas, portas, aberturas), onde o ponto separa o milhar.
 * Grandezas físicas continuam em `lerNumero` (campos.tsx), onde ponto e vírgula são decimais.
 */
const MILHAR = /^[1-9]\d{0,2}(\.\d{3})+$/;

/** Número inteiro sem sinal: "1000", "1.000", "12.500". Qualquer outra coisa → undefined. */
export function lerInteiro(s: string): number | undefined {
  const t = s.trim();
  if (MILHAR.test(t)) return Number(t.replace(/\./g, ''));
  const m = /^(\d+)(?:[.,]0{1,2})?$/.exec(t);
  return m ? Number(m[1]) : undefined;
}

/** Contagem que pode ser uma média (aberturas por dia): o milhar é milhar, e "7,5" continua 7,5. */
export function lerContagem(s: string): number | undefined {
  const t = s.trim();
  if (MILHAR.test(t)) return lerInteiro(t);
  return /^\d+([.,]\d*)?$|^[.,]\d+$/.test(t) ? Number(t.replace(',', '.')) : undefined;
}

export const avisoDeInteiro = (s: string): string | undefined =>
  (s.trim() === '' || lerInteiro(s) !== undefined ? undefined : `“${s.trim()}” não é um número inteiro. Digite como 1000 ou 1.000.`);

/** Grandeza física escrita com cara de milhar ("1.500 W"): o valor não muda, mas a tela diz como foi lido. */
export function avisoDeMilhar(s: string, unidade: string): string | undefined {
  const t = s.trim();
  if (!MILHAR.test(t) || t.indexOf('.') !== t.lastIndexOf('.')) return undefined;
  return `Lido como ${String(Number(t)).replace('.', ',')} ${unidade}. Se é ${t} ${unidade}, digite ${t.replace('.', '')}.`;
}
