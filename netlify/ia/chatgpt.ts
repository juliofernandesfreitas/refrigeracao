/**
 * Leitura do visor com o ChatGPT (API da OpenAI, Responses API).
 * MODELO_OPENAI troca o modelo (padrão gpt-6.2-sol, o de uso diário; gpt-6.2-astra é o mais forte e mais caro).
 */
import { ESQUEMA, INSTRUCOES, dadosDoTexto, erroHttp, pedidoDoTecnico, type Pedido, type Resultado } from './comum.ts';

const ENDERECO = 'https://api.openai.com/v1/responses';

interface Resposta {
  status?: string;
  output?: { type?: string; content?: { type?: string; text?: string; refusal?: string }[] }[];
}

export async function lerComChatgpt({ imagem, fluido, chave }: Pedido): Promise<Resultado> {
  const modelo = process.env.MODELO_OPENAI || 'gpt-6.2-sol';
  let r: Response;
  try {
    r = await fetch(ENDERECO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chave}` },
      body: JSON.stringify({
        model: modelo,
        instructions: INSTRUCOES,
        input: [{
          role: 'user',
          content: [
            // Visor de LCD: detalhe alto para não confundir dígitos.
            { type: 'input_image', image_url: `data:image/jpeg;base64,${imagem}`, detail: 'high' },
            { type: 'input_text', text: pedidoDoTecnico(fluido) },
          ],
        }],
        text: { format: { type: 'json_schema', name: 'leitura_visor', schema: ESQUEMA, strict: true } },
        store: false,
      }),
    });
  } catch (e) {
    console.error('ler-visor chatgpt rede', e instanceof Error ? e.message : e);
    return { erro: 'Não deu para falar com o ChatGPT agora. Tente de novo.', status: 502 };
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '');
    console.error('ler-visor chatgpt', r.status, corpo.slice(0, 500));
    return erroHttp('chatgpt', r.status, corpo);
  }
  const j = (await r.json().catch(() => null)) as Resposta | null;
  const partes = (j?.output ?? []).filter((o) => o.type === 'message').flatMap((o) => o.content ?? []);
  if (partes.some((p) => p.type === 'refusal')) return { erro: 'A IA não quis ler esta foto. Tente outra foto.', status: 422 };
  return dadosDoTexto(partes.find((p) => p.type === 'output_text')?.text);
}
