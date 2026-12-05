/**
 * Leitura do visor com o Gemini (API do Google AI Studio, generateContent).
 * MODELO_GEMINI troca o modelo (padrão gemini-3.8-flash, estável e barato).
 */
import { ESQUEMA, INSTRUCOES, dadosDoTexto, erroHttp, pedidoDoTecnico, type Pedido, type Resultado } from './comum.ts';

interface Resposta {
  promptFeedback?: { blockReason?: string };
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
}

/** O Gemini aceita null no tipo, mas não dentro de enum: tira o null das listas de opções. */
function semNullNoEnum(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(semNullNoEnum);
  if (typeof x !== 'object' || x === null) return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'enum' && Array.isArray(v) ? v.filter((o) => o !== null) : semNullNoEnum(v)]));
}

export const ESQUEMA_GEMINI = semNullNoEnum(ESQUEMA);

export async function lerComGemini({ imagem, fluido, chave }: Pedido): Promise<Resultado> {
  const modelo = process.env.MODELO_GEMINI || 'gemini-3.8-flash';
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCOES }] },
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: imagem } },
            { text: pedidoDoTecnico(fluido) },
          ],
        }],
        generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: ESQUEMA_GEMINI } } },
      }),
    });
  } catch (e) {
    console.error('ler-visor gemini rede', e instanceof Error ? e.message : e);
    return { erro: 'Não deu para falar com o Gemini agora. Tente de novo.', status: 502 };
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '');
    console.error('ler-visor gemini', r.status, corpo.slice(0, 500));
    // O Gemini devolve 400 com API_KEY_INVALID quando a chave está errada.
    if (r.status === 400 && /API_KEY_INVALID|API key not valid/i.test(corpo)) return erroHttp('gemini', 401, corpo);
    return erroHttp('gemini', r.status, corpo);
  }
  const j = (await r.json().catch(() => null)) as Resposta | null;
  const c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') {
    return { erro: 'A IA não quis ler esta foto. Tente outra foto.', status: 422 };
  }
  const texto = (c?.content?.parts ?? []).filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('');
  return dadosDoTexto(texto || undefined);
}
