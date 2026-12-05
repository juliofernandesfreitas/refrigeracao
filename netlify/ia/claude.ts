/** Leitura do visor com o Claude (Anthropic). MODELO_IA troca o modelo (padrão claude-opus-5-5). */
import Anthropic from '@anthropic-ai/sdk';
import { ESQUEMA, INSTRUCOES, dadosDoTexto, pedidoDoTecnico, type Pedido, type Resultado } from './comum.ts';

export async function lerComClaude({ imagem, fluido, chave }: Pedido): Promise<Resultado> {
  const modelo = process.env.MODELO_IA || 'claude-opus-5-5';
  const client = new Anthropic({ apiKey: chave });
  try {
    const r = await client.beta.messages.create({
      model: modelo,
      max_tokens: 4000,
      // Rede de segurança contra recusas indevidas; o Haiku não aceita este parâmetro.
      ...(modelo.startsWith('claude-haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      system: INSTRUCOES,
      // Ler números não pede muito raciocínio: esforço baixo gasta menos.
      output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA } },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imagem } },
          { type: 'text', text: pedidoDoTecnico(fluido) },
        ],
      }],
    });
    if (r.stop_reason === 'refusal') return { erro: 'A IA não quis ler esta foto. Tente outra foto.', status: 422 };
    const bloco = r.content.find((b) => b.type === 'text');
    return dadosDoTexto(bloco && bloco.type === 'text' ? bloco.text : undefined);
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error('ler-visor claude', status, e instanceof Error ? e.message : e);
    if (status === 401) return { erro: 'A chave do Claude no site não funciona. Confira ANTHROPIC_API_KEY.', status: 502 };
    if (status === 429 || status === 529) return { erro: 'A IA está ocupada agora. Tente de novo em alguns segundos.', status: 503 };
    if (status === 400 && e instanceof Error && /credit/i.test(e.message)) return { erro: 'Acabou o crédito da conta da Anthropic.', status: 402 };
    return { erro: 'A IA não conseguiu ler agora. Tente de novo.', status: 502 };
  }
}
