import { CHAVE_DO_APP } from '../src/atualizacao/chave';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const criar = vi.fn();
vi.mock('@anthropic-ai/sdk', () => {
  class APIError extends Error { constructor(public status: number, msg: string) { super(msg); } }
  class Anthropic {
    static APIError = APIError;
    beta = { messages: { create: criar } };
  }
  return { default: Anthropic };
});

const { default: debater } = await import('./functions/debater.mts');

const pedido = (corpo: unknown, cab: Record<string, string> = {}, metodo = 'POST') =>
  new Request('https://deploy-preview-23--refrigeracao-y7jo.netlify.app/.netlify/functions/debater', {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP, Origin: 'https://localhost', ...cab },
    body: metodo === 'POST' ? JSON.stringify(corpo) : undefined,
  });

const CONVERSA = { contexto: 'Fluido: R-410A. SA total 24,0; SR 1,0.', mensagens: [{ papel: 'tecnico', texto: 'Não é falta de gás, pesei a carga.' }] };
const RESPOSTA = { resposta: 'Com a carga certa, SR 1 K e SA 24 K apontam para restrição.', conferencias: ['carga_balanca'], medir: 'Queda de temperatura no filtro secador' };

describe('função debater', () => {
  const buscar = vi.fn();
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'teste';
    for (const v of ['MODELO_IA', 'MODELO_OPENAI', 'MODELO_GEMINI', 'OPENAI_API_KEY', 'GEMINI_API_KEY']) delete process.env[v];
    criar.mockReset();
    buscar.mockReset();
    vi.stubGlobal('fetch', buscar);
  });
  afterEach(() => { delete process.env.ANTHROPIC_API_KEY; vi.unstubAllGlobals(); });

  it('recusa origem de outro site e pedido sem identificação', async () => {
    expect((await debater(pedido(CONVERSA, { Origin: 'https://outro.com' }))).status).toBe(403);
    expect((await debater(pedido(CONVERSA, { 'X-App': 'x' }))).status).toBe(403);
  });

  it('recusa conversa fora do formato', async () => {
    expect((await debater(pedido({ contexto: '', mensagens: CONVERSA.mensagens }))).status).toBe(400);
    expect((await debater(pedido({ ...CONVERSA, mensagens: [{ papel: 'ia', texto: 'oi' }] }))).status).toBe(400);
    expect((await debater(pedido({ ...CONVERSA, mensagens: [{ papel: 'tecnico', texto: 'a' }, { papel: 'ia', texto: 'b' }] }))).status).toBe(400);
    expect((await debater(pedido({ ...CONVERSA, mensagens: [{ papel: 'tecnico', texto: 'x'.repeat(2001) }] }))).status).toBe(400);
    expect((await debater(pedido({ ...CONVERSA, ia: 'outra' }))).status).toBe(400);
  });

  it('avisa quando falta a chave', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const r = await debater(pedido(CONVERSA));
    expect(r.status).toBe(503);
    expect((await r.json()).erro).toMatch(/ANTHROPIC_API_KEY/);
  });

  it('conversa com o Claude: contexto na primeira fala, papéis certos e resposta em JSON', async () => {
    criar.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(RESPOSTA) }] });
    const r = await debater(pedido({ ...CONVERSA, mensagens: [...CONVERSA.mensagens, { papel: 'ia', texto: 'Mediu o filtro?' }, { papel: 'tecnico', texto: 'Ainda não.' }] }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(RESPOSTA);
    const args = criar.mock.calls[0][0];
    expect(args.system).toMatch(/técnico experiente de refrigeração/);
    expect(args.output_config.format.type).toBe('json_schema');
    expect(args.messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(args.messages[0].content).toMatch(/^Contexto do app:\nFluido: R-410A/);
    expect(args.messages[0].content).toMatch(/O técnico diz:\nNão é falta de gás/);
  });

  it('conversa com o ChatGPT e o Gemini pelas APIs HTTP', async () => {
    process.env.OPENAI_API_KEY = 'o';
    process.env.GEMINI_API_KEY = 'g';
    buscar.mockResolvedValueOnce(new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(RESPOSTA) }] }] })));
    expect(await (await debater(pedido({ ...CONVERSA, ia: 'chatgpt' }))).json()).toEqual(RESPOSTA);
    const corpoOpenai = JSON.parse(buscar.mock.calls[0][1].body);
    expect(corpoOpenai.input[0].role).toBe('user');
    expect(corpoOpenai.text.format.type).toBe('json_schema');

    buscar.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...RESPOSTA, medir: null }) }] } }] })));
    expect(await (await debater(pedido({ ...CONVERSA, ia: 'gemini' }))).json()).toEqual({ ...RESPOSTA, medir: null });
    const corpoGemini = JSON.parse(buscar.mock.calls[1][1].body);
    expect(corpoGemini.contents[0].role).toBe('user');
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
  });

  it('resposta estranha da IA vira erro em português', async () => {
    criar.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'não é json' }] });
    const r = await debater(pedido(CONVERSA));
    expect(r.status).toBe(502);
    expect((await r.json()).erro).toMatch(/formato inesperado/);
  });
});
