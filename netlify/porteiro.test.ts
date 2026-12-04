import { describe, expect, it } from 'vitest';
import { CHAVE_DO_APP } from '../src/atualizacao/chave';
import porteiro from './edge-functions/porteiro.ts';

const contexto = { next: async () => new Response('conteúdo do app', { status: 200 }) };
const pedir = (url: string, cab: Record<string, string> = {}, metodo = 'GET') =>
  porteiro(new Request(url, { method: metodo, headers: cab }), contexto);

describe('porteiro do site', () => {
  it('no navegador, sem chave, responde não encontrado', async () => {
    const r = await pedir('https://refrigeracao-y7jo.netlify.app/');
    expect(r.status).toBe(404);
    expect(await r.text()).not.toContain('conteúdo');
  });
  it('chave errada também não passa', async () => {
    expect((await pedir('https://x.netlify.app/versao.json?k=errada')).status).toBe(404);
    expect((await pedir('https://x.netlify.app/', { 'X-App': 'refrigeracao' })).status).toBe(404);
  });
  it('com a chave na URL ou no cabeçalho, deixa passar', async () => {
    expect((await pedir(`https://x.netlify.app/versao.json?t=1&k=${CHAVE_DO_APP}`)).status).toBe(200);
    expect((await pedir('https://x.netlify.app/.netlify/functions/ler-visor', { 'X-App': CHAVE_DO_APP })).status).toBe(200);
  });
  it('deixa passar a consulta prévia do navegador (CORS)', async () => {
    expect((await pedir('https://x.netlify.app/versao.json', {}, 'OPTIONS')).status).toBe(200);
  });
});
