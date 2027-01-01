import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DO_APP } from '../src/atualizacao/chave';

const criar = vi.fn();
vi.mock('@anthropic-ai/sdk', () => {
  class APIError extends Error { constructor(public status: number, msg: string) { super(msg); } }
  class Anthropic { static APIError = APIError; beta = { messages: { create: criar } }; }
  return { default: Anthropic };
});
const { default: lerAdega } = await import('./functions/ler-adega.mts');
const pedido = (corpo: unknown) => new Request('https://x.netlify.app/.netlify/functions/ler-adega', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP, Origin: 'https://localhost' }, body: JSON.stringify(corpo) });
const PLACA = { tipo: 'placa', fabricante: 'Embraco', modelo: 'NE6210Z', fluido: 'R-134a', corrente_A: 3.5, parede: null, porta: null, observacao: null };

describe('função ler-adega', () => {
  const buscar = vi.fn();
  beforeEach(() => { process.env.ANTHROPIC_API_KEY = 'a'; process.env.OPENAI_API_KEY = 'b'; process.env.GEMINI_API_KEY = 'c'; criar.mockReset(); buscar.mockReset(); vi.stubGlobal('fetch', buscar); });
  afterEach(() => { for (const v of ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY']) delete process.env[v]; vi.unstubAllGlobals(); });

  it('recusa pedido fora do formato e avisa quando falta a chave', async () => {
    expect((await lerAdega(pedido({ ia: 'claude' }))).status).toBe(400);
    expect((await lerAdega(pedido({ ia: 'outra', imagem: 'AAAA' }))).status).toBe(400);
    delete process.env.ANTHROPIC_API_KEY;
    expect((await lerAdega(pedido({ ia: 'claude', imagem: 'AAAA' }))).status).toBe(503);
  });
  it('lê a placa nas três IAs', async () => {
    const t = JSON.stringify(PLACA);
    criar.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });
    expect(await (await lerAdega(pedido({ ia: 'claude', imagem: 'AAAA' }))).json()).toEqual(PLACA);
    buscar.mockResolvedValueOnce(new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: t }] }] })));
    expect(await (await lerAdega(pedido({ ia: 'chatgpt', imagem: 'AAAA' }))).json()).toEqual(PLACA);
    buscar.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] })));
    expect(await (await lerAdega(pedido({ ia: 'gemini', imagem: 'AAAA' }))).json()).toEqual(PLACA);
  });
  it('foto de outra coisa e resposta quebrada viram erro claro', async () => {
    criar.mockResolvedValueOnce({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ ...PLACA, tipo: 'outro' }) }] });
    expect((await lerAdega(pedido({ ia: 'claude', imagem: 'AAAA' }))).status).toBe(422);
    criar.mockResolvedValueOnce({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{' }] });
    expect((await lerAdega(pedido({ ia: 'claude', imagem: 'AAAA' }))).status).toBe(502);
  });
});
