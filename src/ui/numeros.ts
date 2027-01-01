/**
 * Leitura de quantidades (garrafas, pessoas, portas, aberturas), onde o ponto separa o milhar.
 * Grandezas físicas continuam em `lerNumero` (campos.tsx), onde ponto e vírgula são decimais.
 */
const MILHAR = /^[1-9]\d{0,2}(\.\d{3})+$/;

/** Número inteiro sem sinal: "1000", "1.000", "12.500". Qualquer outra coisa → undefined. */
export function lerInteiro(s: string): number | undefined {
  const digitos = algarismos(s.trim());
  // Acima do inteiro seguro o JavaScript troca o número digitado por um vizinho: recusa.
  return digitos !== undefined && Number.isSafeInteger(Number(digitos)) ? Number(digitos) : undefined;
}

/** Os algarismos de um texto com formato de inteiro, sem olhar o tamanho. */
function algarismos(t: string): string | undefined {
  return MILHAR.test(t) ? t.replace(/\./g, '') : /^(\d+)(?:[.,]0{1,2})?$/.exec(t)?.[1];
}

/** Contagem que pode ser uma média (aberturas por dia): o milhar é milhar, e "7,5" continua 7,5. */
export function lerContagem(s: string): number | undefined {
  const t = s.trim();
  if (MILHAR.test(t)) return lerInteiro(t);
  if (!/^\d+([.,]\d*)?$|^[.,]\d+$/.test(t)) return undefined;
  const v = Number(t.replace(',', '.'));
  return v <= Number.MAX_SAFE_INTEGER ? v : undefined;
}

/** Número bem escrito, mas maior do que o aplicativo consegue guardar sem trocar. */
export const grandeDemais = (s: string): boolean => {
  const t = s.trim(), v = Number(algarismos(t) ?? (/^\d+[.,]\d*$/.test(t) ? t.replace(',', '.') : NaN));
  return v > Number.MAX_SAFE_INTEGER;
};
/** O começo do que foi digitado: um texto enorme não pode tomar a tela. */
export const trecho = (s: string): string => (s.trim().length > 24 ? `${s.trim().slice(0, 24)}…` : s.trim());

export function avisoDeInteiro(s: string): string | undefined {
  if (s.trim() === '' || lerInteiro(s) !== undefined) return undefined;
  return grandeDemais(s) ? `“${trecho(s)}” é grande demais. Confira o número.` : `“${trecho(s)}” não é um número inteiro. Digite como 1000 ou 1.000.`;
}

/** Grandeza física escrita com cara de milhar ("1.500 W"): o valor não muda, mas a tela diz como foi lido. */
export function avisoDeMilhar(s: string, unidade: string): string | undefined {
  const t = s.trim();
  if (!MILHAR.test(t) || t.indexOf('.') !== t.lastIndexOf('.')) return undefined;
  return `Lido como ${String(Number(t)).replace('.', ',')} ${unidade}. Se é ${t} ${unidade}, digite ${t.replace('.', '')}.`;
}
