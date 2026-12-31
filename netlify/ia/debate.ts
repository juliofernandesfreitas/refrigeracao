/**
 * Debate de uma hipótese do Diagnóstico com a IA escolhida (Claude, ChatGPT ou Gemini).
 * O app manda o contexto (leituras, contas, hipóteses, o que o técnico conferiu) e a conversa;
 * a IA devolve a resposta, as conferências do app que o técnico já confirmou com o que disse e a próxima medição.
 */
import Anthropic from '@anthropic-ai/sdk';
import { erroHttp, type Ia } from './comum.ts';

export interface Mensagem { papel: 'tecnico' | 'ia'; texto: string }

export interface PedidoDebate {
  contexto: string;
  mensagens: Mensagem[];
  chave: string;
}

export interface Resposta { resposta: string; conferencias: string[]; medir: string | null }

export type ResultadoDebate = { dados: Resposta } | { erro: string; status: number };

export const LIMITES = { contexto: 12_000, mensagem: 2_000, mensagens: 20 } as const;

export const INSTRUCOES_DEBATE = `Você é um técnico experiente de refrigeração e climatização conversando com outro técnico, no Brasil, sobre o diagnóstico que um app de campo fez.
O app comparou as leituras com as faixas do tipo de sistema e com uma matriz de falhas, e sugeriu hipóteses. O técnico está contestando uma delas. Sua função é debater com honestidade técnica, como um colega.

Regras:
- Português do Brasil, linguagem de campo, curto: no máximo 120 palavras. Sem títulos nem tabelas; lista curta só se ajudar.
- Use os números do contexto. Não invente leituras. Se faltar um dado para decidir, diga qual medir, onde e com o quê.
- Se o argumento do técnico for bom, concorde e diga o que muda. Se um número contradiz o que ele disse, diga qual número e por quê, sem rodeio.
- Considere também causas fora da matriz: elétrica, controle, sensor, instalação, uso.
- O índice das hipóteses é heurístico e não calibrado (de −1 a +1): só ordena a lista. Não o trate nem o apresente como probabilidade, porcentagem, chance, taxa de acerto ou nível de confiança.
- As faixas do contexto são a referência do técnico (ele pode tê-las ajustado). Não cite norma que você não tem certeza.
- Segurança: nunca sugira soltar fluido na atmosfera, burlar pressostato ou proteção, aquecer cilindro com chama, nem mexer energizado sem cuidado. Avise risco de golpe de líquido ou compressor quente quando aparecer.
- Campo "conferencias": ids da lista "Conferências do app" que o técnico JÁ afirmou ter verificado na conversa (não o que você acha provável). Lista vazia se nenhuma.
- Campo "medir": a próxima medição ou teste mais útil para decidir, numa frase curta, ou null.`;

export const ESQUEMA_DEBATE = {
  type: 'object',
  properties: {
    resposta: { type: 'string', description: 'Resposta ao técnico, até 120 palavras' },
    conferencias: { type: 'array', items: { type: 'string' }, description: 'Ids das conferências do app que o técnico já afirmou' },
    medir: { type: ['string', 'null'], description: 'Próxima medição ou teste mais útil, ou null' },
  },
  required: ['resposta', 'conferencias', 'medir'],
  additionalProperties: false,
} as const;

/** Confere o pedido do app: contexto e conversa dentro dos limites, começando e terminando no técnico. */
export function validarPedido(j: unknown): { contexto: string; mensagens: Mensagem[] } | null {
  if (typeof j !== 'object' || j === null) return null;
  const o = j as { contexto?: unknown; mensagens?: unknown };
  if (typeof o.contexto !== 'string' || !o.contexto.trim() || o.contexto.length > LIMITES.contexto) return null;
  if (!Array.isArray(o.mensagens) || o.mensagens.length === 0 || o.mensagens.length > LIMITES.mensagens) return null;
  const mensagens: Mensagem[] = [];
  for (const [i, m] of o.mensagens.entries()) {
    if (typeof m !== 'object' || m === null) return null;
    const { papel, texto } = m as { papel?: unknown; texto?: unknown };
    const esperado = i % 2 === 0 ? 'tecnico' : 'ia';
    if (papel !== esperado || typeof texto !== 'string' || !texto.trim() || texto.length > LIMITES.mensagem) return null;
    mensagens.push({ papel: esperado, texto });
  }
  if (mensagens[mensagens.length - 1].papel !== 'tecnico') return null;
  return { contexto: o.contexto, mensagens };
}

/** A primeira fala do técnico leva o contexto do app junto. */
export function falas(contexto: string, mensagens: Mensagem[]): { papel: 'tecnico' | 'ia'; texto: string }[] {
  return mensagens.map((m, i) => (i === 0 ? { papel: m.papel, texto: `Contexto do app:\n${contexto}\n\nO técnico diz:\n${m.texto}` } : m));
}

/** Interpreta o JSON devolvido pela IA. */
export function respostaDoTexto(texto: string | undefined): ResultadoDebate {
  if (!texto) return { erro: 'A IA não respondeu.', status: 502 };
  try {
    const j = JSON.parse(texto) as Partial<Resposta>;
    if (typeof j.resposta !== 'string' || !j.resposta.trim()) throw new Error();
    return {
      dados: {
        resposta: j.resposta.trim(),
        conferencias: Array.isArray(j.conferencias) ? j.conferencias.filter((x): x is string => typeof x === 'string').slice(0, 10) : [],
        medir: typeof j.medir === 'string' && j.medir.trim() ? j.medir.trim() : null,
      },
    };
  } catch {
    return { erro: 'A IA respondeu num formato inesperado. Tente de novo.', status: 502 };
  }
}

// ---------- Cada IA ----------

async function comClaude({ contexto, mensagens, chave }: PedidoDebate): Promise<ResultadoDebate> {
  const modelo = process.env.MODELO_IA || 'claude-opus-5-5';
  const client = new Anthropic({ apiKey: chave });
  try {
    const r = await client.beta.messages.create({
      model: modelo,
      max_tokens: 3000,
      ...(modelo.startsWith('claude-haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      system: INSTRUCOES_DEBATE,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: ESQUEMA_DEBATE } },
      messages: falas(contexto, mensagens).map((m) => ({ role: m.papel === 'tecnico' ? 'user' as const : 'assistant' as const, content: m.texto })),
    });
    if (r.stop_reason === 'refusal') return { erro: 'A IA não quis responder a isso. Reformule.', status: 422 };
    const bloco = r.content.find((b) => b.type === 'text');
    return respostaDoTexto(bloco && bloco.type === 'text' ? bloco.text : undefined);
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error('debater claude', status, e instanceof Error ? e.message : e);
    if (status === 401) return { erro: 'A chave do Claude no site não funciona. Confira ANTHROPIC_API_KEY.', status: 502 };
    if (status === 429 || status === 529) return { erro: 'A IA está ocupada agora. Tente de novo em alguns segundos.', status: 503 };
    if (status === 400 && e instanceof Error && /credit/i.test(e.message)) return { erro: 'Acabou o crédito da conta da Anthropic.', status: 402 };
    return { erro: 'A IA não conseguiu responder agora. Tente de novo.', status: 502 };
  }
}

interface RespostaOpenai { output?: { type?: string; content?: { type?: string; text?: string }[] }[] }

async function comChatgpt({ contexto, mensagens, chave }: PedidoDebate): Promise<ResultadoDebate> {
  const modelo = process.env.MODELO_OPENAI || 'gpt-6.2-sol';
  let r: Response;
  try {
    r = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chave}` },
      body: JSON.stringify({
        model: modelo,
        instructions: INSTRUCOES_DEBATE,
        input: falas(contexto, mensagens).map((m) => (m.papel === 'tecnico'
          ? { role: 'user', content: [{ type: 'input_text', text: m.texto }] }
          : { role: 'assistant', content: [{ type: 'output_text', text: m.texto }] })),
        text: { format: { type: 'json_schema', name: 'debate', schema: ESQUEMA_DEBATE, strict: true } },
        store: false,
      }),
    });
  } catch (e) {
    console.error('debater chatgpt rede', e instanceof Error ? e.message : e);
    return { erro: 'Não deu para falar com o ChatGPT agora. Tente de novo.', status: 502 };
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '');
    console.error('debater chatgpt', r.status, corpo.slice(0, 500));
    return erroHttp('chatgpt', r.status, corpo);
  }
  const j = (await r.json().catch(() => null)) as RespostaOpenai | null;
  const partes = (j?.output ?? []).filter((o) => o.type === 'message').flatMap((o) => o.content ?? []);
  if (partes.some((p) => p.type === 'refusal')) return { erro: 'A IA não quis responder a isso. Reformule.', status: 422 };
  return respostaDoTexto(partes.find((p) => p.type === 'output_text')?.text);
}

interface RespostaGemini {
  promptFeedback?: { blockReason?: string };
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
}

async function comGemini({ contexto, mensagens, chave }: PedidoDebate): Promise<ResultadoDebate> {
  const modelo = process.env.MODELO_GEMINI || 'gemini-3.8-flash';
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCOES_DEBATE }] },
        contents: falas(contexto, mensagens).map((m) => ({ role: m.papel === 'tecnico' ? 'user' : 'model', parts: [{ text: m.texto }] })),
        generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: ESQUEMA_DEBATE } } },
      }),
    });
  } catch (e) {
    console.error('debater gemini rede', e instanceof Error ? e.message : e);
    return { erro: 'Não deu para falar com o Gemini agora. Tente de novo.', status: 502 };
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '');
    console.error('debater gemini', r.status, corpo.slice(0, 500));
    if (r.status === 400 && /API_KEY_INVALID|API key not valid/i.test(corpo)) return erroHttp('gemini', 401, corpo);
    return erroHttp('gemini', r.status, corpo);
  }
  const j = (await r.json().catch(() => null)) as RespostaGemini | null;
  const c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') {
    return { erro: 'A IA não quis responder a isso. Reformule.', status: 422 };
  }
  const texto = (c?.content?.parts ?? []).filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('');
  return respostaDoTexto(texto || undefined);
}

export const DEBATEDORES: Record<Ia, (p: PedidoDebate) => Promise<ResultadoDebate>> = { claude: comClaude, chatgpt: comChatgpt, gemini: comGemini };
