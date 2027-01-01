/** Foto + instruções → texto JSON no esquema pedido, na IA escolhida. Serve para leituras novas; a do visor segue no próprio arquivo. */
import Anthropic from '@anthropic-ai/sdk';
import { erroHttp, type Ia } from './comum.ts';

export interface PedidoEstruturado { chave: string; instrucoes: string; pedido: string; nome: string; esquema: object; imagem: string }
export type TextoOuErro = { texto: string } | { erro: string; status: number };

const OCUPADA = { erro: 'A IA está ocupada agora. Tente de novo em alguns segundos.', status: 503 };
const RECUSOU = { erro: 'A IA não quis ler esta foto. Tente outra foto.', status: 422 };
const VAZIA = { erro: 'A IA não devolveu a leitura.', status: 502 };

/** O Gemini não aceita null dentro de enum. */
function semNullNoEnum(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(semNullNoEnum);
  if (typeof x !== 'object' || x === null) return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'enum' && Array.isArray(v) ? v.filter((o) => o !== null) : semNullNoEnum(v)]));
}

async function claude(p: PedidoEstruturado): Promise<TextoOuErro> {
  const modelo = process.env.MODELO_IA || 'claude-opus-5-5';
  try {
    const r = await new Anthropic({ apiKey: p.chave }).beta.messages.create({
      model: modelo,
      max_tokens: 4000,
      ...(modelo.startsWith('claude-haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      system: p.instrucoes,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: p.esquema as Record<string, unknown> } },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: p.imagem } }, { type: 'text', text: p.pedido }] }],
    });
    if (r.stop_reason === 'refusal') return RECUSOU;
    const b = r.content.find((x) => x.type === 'text');
    return b && b.type === 'text' && b.text ? { texto: b.text } : VAZIA;
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error(p.nome, 'claude', status, e instanceof Error ? e.message : e);
    if (status === 401) return { erro: 'A chave do Claude no site não funciona. Confira ANTHROPIC_API_KEY.', status: 502 };
    if (status === 429 || status === 529) return OCUPADA;
    if (status === 400 && e instanceof Error && /credit/i.test(e.message)) return { erro: 'Acabou o crédito da conta da Anthropic.', status: 402 };
    return { erro: 'A IA não conseguiu ler agora. Tente de novo.', status: 502 };
  }
}

/** POST em JSON com os erros já em português; devolve o corpo ou o erro. */
async function postar(ia: Ia, nome: string, url: string, cabecalhos: Record<string, string>, corpo: unknown): Promise<{ j: unknown } | { erro: string; status: number }> {
  let r: Response;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...cabecalhos }, body: JSON.stringify(corpo) });
  } catch (e) {
    console.error(nome, ia, 'rede', e instanceof Error ? e.message : e);
    return { erro: 'Não deu para falar com a IA agora. Tente de novo.', status: 502 };
  }
  if (r.ok) return { j: await r.json().catch(() => null) };
  const t = await r.text().catch(() => '');
  console.error(nome, ia, r.status, t.slice(0, 500));
  return erroHttp(ia, r.status === 400 && /API_KEY_INVALID|API key not valid/i.test(t) ? 401 : r.status, t);
}

async function chatgpt(p: PedidoEstruturado): Promise<TextoOuErro> {
  const r = await postar('chatgpt', p.nome, 'https://api.openai.com/v1/responses', { Authorization: `Bearer ${p.chave}` }, {
    model: process.env.MODELO_OPENAI || 'gpt-6.2-sol',
    instructions: p.instrucoes,
    input: [{ role: 'user', content: [{ type: 'input_image', image_url: `data:image/jpeg;base64,${p.imagem}`, detail: 'high' }, { type: 'input_text', text: p.pedido }] }],
    text: { format: { type: 'json_schema', name: p.nome, schema: p.esquema, strict: true } },
    store: false,
  });
  if ('erro' in r) return r;
  const partes = ((r.j as { output?: { type?: string; content?: { type?: string; text?: string }[] }[] } | null)?.output ?? []).filter((o) => o.type === 'message').flatMap((o) => o.content ?? []);
  if (partes.some((x) => x.type === 'refusal')) return RECUSOU;
  const texto = partes.find((x) => x.type === 'output_text')?.text;
  return texto ? { texto } : VAZIA;
}

async function gemini(p: PedidoEstruturado): Promise<TextoOuErro> {
  const modelo = process.env.MODELO_GEMINI || 'gemini-3.8-flash';
  const r = await postar('gemini', p.nome, `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, { 'x-goog-api-key': p.chave }, {
    systemInstruction: { parts: [{ text: p.instrucoes }] },
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: p.imagem } }, { text: p.pedido }] }],
    generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: semNullNoEnum(p.esquema) } } },
  });
  if ('erro' in r) return r;
  const j = r.j as { promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] } | null;
  const c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') return RECUSOU;
  const texto = (c?.content?.parts ?? []).filter((x) => !x.thought && typeof x.text === 'string').map((x) => x.text).join('');
  return texto ? { texto } : VAZIA;
}

export const PERGUNTAR: Record<Ia, (p: PedidoEstruturado) => Promise<TextoOuErro>> = { claude, chatgpt, gemini };
