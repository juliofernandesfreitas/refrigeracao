/** Partes comuns às funções do site que o app chama (CORS, porteiro e resposta JSON). */
import { CHAVE_DO_APP } from '../../src/atualizacao/chave.ts';

/** Quem pode chamar: o APK (localhost) e o próprio site, inclusive as prévias da Netlify. */
export const ORIGENS = [/^https?:\/\/localhost(:\d+)?$/, /^capacitor:\/\/localhost$/, /^https:\/\/([a-z0-9-]+--)?refrigeracao-[a-z0-9]+\.netlify\.app$/];

export function resposta(corpo: unknown, status: number, origem: string | null): Response {
  const h: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (origem) {
    h['Access-Control-Allow-Origin'] = origem;
    h['Access-Control-Allow-Headers'] = 'Content-Type, X-App';
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h.Vary = 'Origin';
  }
  return new Response(status === 204 ? null : JSON.stringify(corpo), { status, headers: h });
}

/**
 * Confere origem, método e a identificação do app. Devolve a resposta de recusa (ou do preflight),
 * ou null quando o pedido pode seguir; `origem` é a origem aceita para o CORS.
 */
export function porteiro(req: Request): { origem: string | null; recusa: Response | null } {
  const o = req.headers.get('origin');
  const origem = o && ORIGENS.some((r) => r.test(o)) ? o : null;
  if (req.method === 'OPTIONS') return { origem, recusa: resposta(null, 204, origem) };
  if (req.method !== 'POST' && req.method !== 'GET') return { origem, recusa: resposta({ erro: 'Use POST.' }, 405, origem) };
  if (o && !origem) return { origem, recusa: resposta({ erro: 'Origem não permitida.' }, 403, null) };
  if (req.headers.get('x-app') !== CHAVE_DO_APP) return { origem, recusa: resposta({ erro: 'Pedido sem identificação do app.' }, 403, origem) };
  return { origem, recusa: null };
}
