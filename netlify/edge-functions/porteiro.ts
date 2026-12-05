/**
 * Porteiro do site: só deixa passar quem traz a chave do app (?k=... ou cabeçalho X-App).
 * O site pode ficar "público" na Netlify, mas no navegador não aparece nada.
 */
import { CHAVE_DO_APP } from '../../src/atualizacao/chave.ts';

export default async (req: Request, context: { next: () => Promise<Response> }): Promise<Response> => {
  // O navegador pergunta antes (CORS) sem mandar a chave; a resposta real só vem com ela.
  if (req.method === 'OPTIONS') return context.next();
  const url = new URL(req.url);
  const chave = url.searchParams.get('k') ?? req.headers.get('x-app');
  if (chave === CHAVE_DO_APP) return context.next();
  return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
};

export const config = { path: '/*' };
