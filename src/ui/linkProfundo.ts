/**
 * Deep link "Nova visita": https://visita.app.local/nova?cliente=…&endereco=…&servico=…&dia=dd/MM/yyyy&hora=HH:mm&obs=…
 * O parser é puro (só texto → dados) e nunca lança erro. A parte nativa (intent-filter do Android) entrega a
 * URL pelo plugin App do Capacitor: `getLaunchUrl` na abertura e `appUrlOpen` com o app já aberto.
 */

export const HOST_LINK = 'visita.app.local';
export const CAMINHO_LINK = '/nova';

/** Campos já higienizados; vazio quando o parâmetro faltou ou era inválido. */
export interface DadosLinkVisita {
  cliente: string;
  endereco: string;
  servico: string;
  /** AAAA-MM-DD (formato do seletor de data), ou '' para manter o dia atual da tela. */
  dia: string;
  /** HH:MM, ou ''. */
  hora: string;
  obs: string;
}

const LIMITE_TEXTO = 500;
const LIMITE_OBS = 2000;

/** Normaliza (acentos compostos → NFC), tira caracteres de controle, junta espaços e corta. */
export function limparTexto(x: string | null | undefined, limite = LIMITE_TEXTO): string {
  if (typeof x !== 'string') return '';
  let s = x;
  try { s = s.normalize('NFC'); } catch { /* mantém o original */ }
  // Quebras de linha viram espaço; os demais controles somem.
  s = s.replace(/[\r\n\t]+/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, '');
  return s.replace(/ {2,}/g, ' ').trim().slice(0, limite).trim();
}

/** "08/12/2026" → "2026-12-08"; '' se vier vazio, fora do formato ou for um dia que não existe. */
export function diaDoLink(x: string | null | undefined): string {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(limparTexto(x));
  if (!m) return '';
  const d = Number(m[1]), mes = Number(m[2]), a = Number(m[3]);
  const t = new Date(a, mes - 1, d);
  if (a < 1900 || t.getFullYear() !== a || t.getMonth() !== mes - 1 || t.getDate() !== d) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${a}-${p(mes)}-${p(d)}`;
}

/** "14:00" (ou "9:05") → "14:00"/"09:05"; '' se vazio ou inválido. */
export function horaDoLink(x: string | null | undefined): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(limparTexto(x));
  if (!m) return '';
  const h = Number(m[1]), min = Number(m[2]);
  if (h > 23 || min > 59) return '';
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

/**
 * Extrai os dados da URL. Devolve null se não for um link de "Nova visita" (outro host, caminho ou texto inválido).
 * `URLSearchParams.get` equivale ao `Uri.getQueryParameter` do Android: decodifica %XX e "+" como espaço.
 */
export function lerLinkVisita(url: string | null | undefined): DadosLinkVisita | null {
  if (typeof url !== 'string') return null;
  try {
    const u = new URL(url.trim());
    const host = u.hostname.toLowerCase();
    if (u.protocol === 'refrigeracao:') {
      // Esquema próprio: refrigeracao://nova?cliente=…
      if (host !== 'nova') return null;
    } else {
      if (u.protocol !== 'https:' || host !== HOST_LINK) return null;
      const caminho = u.pathname.replace(/\/+$/, '');
      if (caminho !== CAMINHO_LINK && !caminho.startsWith(`${CAMINHO_LINK}/`)) return null;
    }
    const q = u.searchParams;
    return {
      cliente: limparTexto(q.get('cliente')),
      endereco: limparTexto(q.get('endereco')),
      servico: limparTexto(q.get('servico')),
      dia: diaDoLink(q.get('dia')),
      hora: horaDoLink(q.get('hora')),
      obs: limparTexto(q.get('obs'), LIMITE_OBS),
    };
  } catch {
    return null;
  }
}
