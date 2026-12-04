/**
 * Lê a foto do visor do manifold digital com o Claude e devolve os números em JSON.
 * A chave fica só aqui, na variável ANTHROPIC_API_KEY da Netlify; o app nunca a vê.
 * MODELO_IA troca o modelo (padrão claude-opus-5-5; claude-haiku-5-5 sai bem mais barato).
 */
import Anthropic from '@anthropic-ai/sdk';
import { CHAVE_DO_APP } from '../../src/atualizacao/chave.ts';

const TAMANHO_MAXIMO = 3_000_000; // ~2,2 MB de JPEG em base64

/** Quem pode chamar: o APK (localhost) e o próprio site, inclusive as prévias da Netlify. */
const ORIGENS = [/^https?:\/\/localhost(:\d+)?$/, /^capacitor:\/\/localhost$/, /^https:\/\/([a-z0-9-]+--)?refrigeracao-[a-z0-9]+\.netlify\.app$/];

const ESQUEMA = {
  type: 'object',
  properties: {
    fluido: { type: ['string', 'null'], description: 'Fluido escrito no visor, ex. "R134a", ou null' },
    unidade: { type: ['string', 'null'], enum: ['psig', 'bar', 'kPa', 'kgfcm2', null], description: 'Unidade das pressões no visor' },
    pBaixa: { type: ['number', 'null'], description: 'Pressão do lado de baixa (azul / LOW)' },
    pAlta: { type: ['number', 'null'], description: 'Pressão do lado de alta (vermelho / HIGH)' },
    tl: { type: ['number', 'null'], description: 'Temperatura da pinça do lado de baixa (TL / T1), °C' },
    th: { type: ['number', 'null'], description: 'Temperatura da pinça do lado de alta (TH / T2), °C' },
    meio: {
      type: 'object',
      properties: {
        tipo: { type: 'string', enum: ['ev_co', 'sh_sc', 'outro'] },
        esquerda: { type: ['number', 'null'] },
        direita: { type: ['number', 'null'] },
      },
      required: ['tipo', 'esquerda', 'direita'],
      additionalProperties: false,
    },
    legivel: { type: 'boolean', description: 'false se a foto não mostra um visor de manifold legível' },
  },
  required: ['fluido', 'unidade', 'pBaixa', 'pAlta', 'tl', 'th', 'meio', 'legivel'],
  additionalProperties: false,
} as const;

const INSTRUCOES = `Você lê fotos do visor (LCD) de manifolds digitais de refrigeração e devolve os números exatamente como aparecem.
Regras:
- Copie os números do visor; não calcule nem corrija nada. Use ponto decimal. Inclua o sinal de menos quando houver.
- Campo que não aparece, está apagado ou mostra traços ("----", "- - -") vale null.
- No HULTER digital: linha de cima = TL (pinça da baixa) | fluido | TH (pinça da alta); linha do meio = "Ev" e "Co" (temperaturas de saturação) ou "SH" e "SC"; linha de baixo = pressão de baixa (esquerda) | pressão de alta (direita), em psi.
- Em outros modelos, o lado de baixa costuma ser azul/LOW/esquerda e o de alta vermelho/HIGH/direita.
- meio.tipo: "ev_co" se mostra saturação de evaporação/condensação, "sh_sc" se mostra superaquecimento/sub-resfriamento, senão "outro".
- unidade: psig para psi, bar, kPa ou kgfcm2 (kgf/cm²). Se não houver indicação, null.
- Se a foto não tiver um visor legível, legivel = false e os números null.`;

function resposta(corpo: unknown, status: number, origem: string | null): Response {
  const h: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (origem) {
    h['Access-Control-Allow-Origin'] = origem;
    h['Access-Control-Allow-Headers'] = 'Content-Type, X-App';
    h['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    h.Vary = 'Origin';
  }
  return new Response(status === 204 ? null : JSON.stringify(corpo), { status, headers: h });
}

export default async (req: Request): Promise<Response> => {
  const o = req.headers.get('origin');
  const origem = o && ORIGENS.some((r) => r.test(o)) ? o : null;
  if (req.method === 'OPTIONS') return resposta(null, 204, origem);
  if (req.method !== 'POST') return resposta({ erro: 'Use POST.' }, 405, origem);
  if (o && !origem) return resposta({ erro: 'Origem não permitida.' }, 403, null);
  if (req.headers.get('x-app') !== CHAVE_DO_APP) return resposta({ erro: 'Pedido sem identificação do app.' }, 403, origem);

  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) return resposta({ erro: 'A leitura com IA ainda não foi ligada: falta colocar a chave da Anthropic no site (ANTHROPIC_API_KEY).' }, 503, origem);

  const texto = await req.text();
  if (texto.length > TAMANHO_MAXIMO) return resposta({ erro: 'Foto grande demais.' }, 413, origem);
  let imagem: string;
  let fluido = '';
  try {
    const j = JSON.parse(texto) as { imagem?: unknown; fluido?: unknown };
    if (typeof j.imagem !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(j.imagem)) throw new Error();
    imagem = j.imagem;
    if (typeof j.fluido === 'string') fluido = j.fluido.slice(0, 20);
  } catch {
    return resposta({ erro: 'Pedido inválido.' }, 400, origem);
  }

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
          { type: 'text', text: `Leia o visor deste manifold.${fluido ? ` O técnico escolheu ${fluido} no app (só como referência; copie o que o visor mostra).` : ''}` },
        ],
      }],
    });
    if (r.stop_reason === 'refusal') return resposta({ erro: 'A IA não quis ler esta foto. Tente outra foto.' }, 422, origem);
    const bloco = r.content.find((b) => b.type === 'text');
    if (!bloco || bloco.type !== 'text') return resposta({ erro: 'A IA não devolveu a leitura.' }, 502, origem);
    const dados = JSON.parse(bloco.text) as { legivel?: boolean };
    if (dados.legivel === false) return resposta({ erro: 'A IA não achou um visor legível na foto. Tire outra mais de perto, sem reflexo.' }, 422, origem);
    return resposta(dados, 200, origem);
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error('ler-visor', status, e instanceof Error ? e.message : e);
    if (status === 401) return resposta({ erro: 'A chave da Anthropic no site não funciona. Confira ANTHROPIC_API_KEY.' }, 502, origem);
    if (status === 429 || status === 529) return resposta({ erro: 'A IA está ocupada agora. Tente de novo em alguns segundos.' }, 503, origem);
    if (status === 400 && e instanceof Error && /credit/i.test(e.message)) return resposta({ erro: 'Acabou o crédito da conta da Anthropic.' }, 402, origem);
    return resposta({ erro: 'A IA não conseguiu ler agora. Tente de novo.' }, 502, origem);
  }
};
