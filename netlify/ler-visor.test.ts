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
  beforeEach(() => { process.env.ANTHROPIC_API_KEY = 'teste'; delete process.env.MODELO_IA; criar.mockReset(); });
  afterEach(() => { delete process.env.ANTHROPIC_API_KEY; });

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
});
