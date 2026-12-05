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

const { default: lerVisor } = await import('./functions/ler-visor.mts');

const pedido = (corpo: unknown, cab: Record<string, string> = {}, metodo = 'POST') =>
  new Request('https://refrigeracao-y7jo.netlify.app/.netlify/functions/ler-visor', {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP, Origin: 'https://localhost', ...cab },
    body: metodo === 'POST' ? JSON.stringify(corpo) : undefined,
  });

const LEITURA = { fluido: 'R134a', unidade: 'psig', pBaixa: 22.5, pAlta: 1.5, tl: 7.2, th: null, meio: { tipo: 'ev_co', esquerda: -3.7, direita: -24.1 }, legivel: true };

describe('função ler-visor', () => {
  const buscar = vi.fn();
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'teste';
    for (const v of ['MODELO_IA', 'MODELO_OPENAI', 'MODELO_GEMINI', 'OPENAI_API_KEY', 'GEMINI_API_KEY']) delete process.env[v];
    criar.mockReset();
    buscar.mockReset();
    vi.stubGlobal('fetch', buscar);
  });
  afterEach(() => { delete process.env.ANTHROPIC_API_KEY; vi.unstubAllGlobals(); });

  it('responde ao preflight do APK com CORS', async () => {
    const r = await lerVisor(pedido(null, {}, 'OPTIONS'));
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-origin')).toBe('https://localhost');
  });

  it('recusa origem de outro site e pedido sem identificação', async () => {
    expect((await lerVisor(pedido({ imagem: 'abc' }, { Origin: 'https://outro.com' }))).status).toBe(403);
    expect((await lerVisor(pedido({ imagem: 'abc' }, { 'X-App': 'x' }))).status).toBe(403);
  });

  it('avisa quando falta a chave', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const r = await lerVisor(pedido({ imagem: 'abc' }));
    expect(r.status).toBe(503);
    expect((await r.json()).erro).toMatch(/ANTHROPIC_API_KEY/);
  });

  it('recusa imagem que não é base64', async () => {
    expect((await lerVisor(pedido({ imagem: 'não é base64!' }))).status).toBe(400);
  });

  it('devolve a leitura do modelo e usa fallback no Opus', async () => {
    criar.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(LEITURA) }] });
    const r = await lerVisor(pedido({ imagem: 'QUJD', fluido: 'R410A' }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(LEITURA);
    const args = criar.mock.calls[0][0];
    expect(args.model).toBe('claude-opus-5-5');
    expect(args.fallbacks).toBe('default');
    expect(args.betas).toEqual(['server-side-fallback-2026-07-01']);
    expect(args.messages[0].content[0].source.data).toBe('QUJD');
  });

  it('no Haiku não manda fallback', async () => {
    process.env.MODELO_IA = 'claude-haiku-5-5';
    criar.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(LEITURA) }] });
    await lerVisor(pedido({ imagem: 'QUJD' }));
    expect(criar.mock.calls[0][0].fallbacks).toBeUndefined();
    expect(criar.mock.calls[0][0].model).toBe('claude-haiku-5-5');
  });

  it('trata recusa e visor ilegível', async () => {
    criar.mockResolvedValueOnce({ stop_reason: 'refusal', content: [] });
    expect((await lerVisor(pedido({ imagem: 'QUJD' }))).status).toBe(422);
    criar.mockResolvedValueOnce({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ ...LEITURA, legivel: false }) }] });
    expect((await lerVisor(pedido({ imagem: 'QUJD' }))).status).toBe(422);
  });

  it('GET diz quais IAs têm chave no site', async () => {
    process.env.GEMINI_API_KEY = 'g';
    process.env.OPENAI_API_KEY = '  ';
    const r = await lerVisor(pedido(null, {}, 'GET'));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ias: ['claude', 'gemini'] });
    expect((await lerVisor(pedido(null, { 'X-App': 'x' }, 'GET'))).status).toBe(403);
  });

  it('recusa IA desconhecida e avisa quando a escolhida não tem chave', async () => {
    expect((await lerVisor(pedido({ imagem: 'QUJD', ia: 'outra' }))).status).toBe(400);
    const r = await lerVisor(pedido({ imagem: 'QUJD', ia: 'gemini' }));
    expect(r.status).toBe(503);
    expect((await r.json()).erro).toMatch(/GEMINI_API_KEY/);
  });

  it('sem escolha (APK antigo) segue no Claude', async () => {
    criar.mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(LEITURA) }] });
    expect((await lerVisor(pedido({ imagem: 'QUJD' }))).status).toBe(200);
    expect(buscar).not.toHaveBeenCalled();
  });

  it('lê com o ChatGPT pela Responses API', async () => {
    process.env.OPENAI_API_KEY = 'sk-teste';
    buscar.mockResolvedValue(new Response(JSON.stringify({
      status: 'completed',
      output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text: JSON.stringify(LEITURA) }] }],
    })));
    const r = await lerVisor(pedido({ imagem: 'QUJD', fluido: 'R410A', ia: 'chatgpt' }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(LEITURA);
    const [url, init] = buscar.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(init.headers.Authorization).toBe('Bearer sk-teste');
    const corpo = JSON.parse(init.body);
    expect(corpo.model).toBe('gpt-6.2-sol');
    expect(corpo.input[0].content[0].image_url).toBe('data:image/jpeg;base64,QUJD');
    expect(corpo.text.format).toMatchObject({ type: 'json_schema', strict: true });
    expect(criar).not.toHaveBeenCalled();
  });

  it('ChatGPT: recusa, chave errada e crédito acabado', async () => {
    process.env.OPENAI_API_KEY = 'sk-teste';
    buscar.mockResolvedValueOnce(new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'não' }] }] })));
    expect((await lerVisor(pedido({ imagem: 'QUJD', ia: 'chatgpt' }))).status).toBe(422);
    buscar.mockResolvedValueOnce(new Response('{"error":{}}', { status: 401 }));
    const r = await lerVisor(pedido({ imagem: 'QUJD', ia: 'chatgpt' }));
    expect((await r.json()).erro).toMatch(/OPENAI_API_KEY/);
    buscar.mockResolvedValueOnce(new Response('{"error":{"code":"insufficient_quota"}}', { status: 429 }));
    expect((await lerVisor(pedido({ imagem: 'QUJD', ia: 'chatgpt' }))).status).toBe(402);
  });

  it('lê com o Gemini, sem null dentro de enum', async () => {
    process.env.GEMINI_API_KEY = 'g-teste';
    process.env.MODELO_GEMINI = 'gemini-3.6-flash';
    buscar.mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'pensando', thought: true }, { text: JSON.stringify(LEITURA) }] } }],
    })));
    const r = await lerVisor(pedido({ imagem: 'QUJD', ia: 'gemini' }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(LEITURA);
    const [url, init] = buscar.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent');
    expect(init.headers['x-goog-api-key']).toBe('g-teste');
    const corpo = JSON.parse(init.body);
    expect(corpo.contents[0].parts[0].inlineData).toEqual({ mimeType: 'image/jpeg', data: 'QUJD' });
    const esquema = corpo.generationConfig.responseFormat.text.schema;
    expect(esquema.properties.unidade.enum).toEqual(['psig', 'bar', 'kPa', 'kgfcm2']);
    expect(esquema.properties.unidade.type).toEqual(['string', 'null']);
  });

  it('Gemini: chave inválida e visor ilegível', async () => {
    process.env.GEMINI_API_KEY = 'g-teste';
    buscar.mockResolvedValueOnce(new Response('{"error":{"status":"INVALID_ARGUMENT","details":[{"reason":"API_KEY_INVALID"}]}}', { status: 400 }));
    const r = await lerVisor(pedido({ imagem: 'QUJD', ia: 'gemini' }));
    expect((await r.json()).erro).toMatch(/GEMINI_API_KEY/);
    buscar.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...LEITURA, legivel: false }) }] } }] })));
    expect((await lerVisor(pedido({ imagem: 'QUJD', ia: 'gemini' }))).status).toBe(422);
  });
});
