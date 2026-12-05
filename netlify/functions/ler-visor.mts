/**
 * Lê a foto do visor do manifold digital com a IA escolhida no app (Claude, ChatGPT ou Gemini)
 * e devolve os números em JSON. GET devolve quais IAs têm chave colocada no site.
 * As chaves ficam só aqui, em variáveis da Netlify (ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY);
 * o app nunca as vê. MODELO_IA, MODELO_OPENAI e MODELO_GEMINI trocam o modelo de cada uma.
 */
import { CHAVE_DO_APP } from '../../src/atualizacao/chave.ts';
import { IAS, NOME, VARIAVEL, iasLigadas, type Ia, type Pedido, type Resultado } from '../ia/comum.ts';
import { lerComClaude } from '../ia/claude.ts';
import { lerComChatgpt } from '../ia/chatgpt.ts';
import { lerComGemini } from '../ia/gemini.ts';

const TAMANHO_MAXIMO = 3_000_000; // ~2,2 MB de JPEG em base64

/** Quem pode chamar: o APK (localhost) e o próprio site, inclusive as prévias da Netlify. */
const ORIGENS = [/^https?:\/\/localhost(:\d+)?$/, /^capacitor:\/\/localhost$/, /^https:\/\/([a-z0-9-]+--)?refrigeracao-[a-z0-9]+\.netlify\.app$/];

const LEITORES: Record<Ia, (p: Pedido) => Promise<Resultado>> = { claude: lerComClaude, chatgpt: lerComChatgpt, gemini: lerComGemini };

function resposta(corpo: unknown, status: number, origem: string | null): Response {
  const h: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (origem) {
    h['Access-Control-Allow-Origin'] = origem;
    h['Access-Control-Allow-Headers'] = 'Content-Type, X-App';
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h.Vary = 'Origin';
  }
  return new Response(status === 204 ? null : JSON.stringify(corpo), { status, headers: h });
}

export default async (req: Request): Promise<Response> => {
  const o = req.headers.get('origin');
  const origem = o && ORIGENS.some((r) => r.test(o)) ? o : null;
  if (req.method === 'OPTIONS') return resposta(null, 204, origem);
  if (req.method !== 'POST' && req.method !== 'GET') return resposta({ erro: 'Use POST.' }, 405, origem);
  if (o && !origem) return resposta({ erro: 'Origem não permitida.' }, 403, null);
  if (req.headers.get('x-app') !== CHAVE_DO_APP) return resposta({ erro: 'Pedido sem identificação do app.' }, 403, origem);

  if (req.method === 'GET') return resposta({ ias: iasLigadas() }, 200, origem);

  const texto = await req.text();
  if (texto.length > TAMANHO_MAXIMO) return resposta({ erro: 'Foto grande demais.' }, 413, origem);
  let imagem: string;
  let fluido = '';
  let ia: Ia = 'claude'; // APKs antigos não mandam a escolha: seguem no Claude.
  try {
    const j = JSON.parse(texto) as { imagem?: unknown; fluido?: unknown; ia?: unknown };
    if (typeof j.imagem !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(j.imagem)) throw new Error();
    imagem = j.imagem;
    if (typeof j.fluido === 'string') fluido = j.fluido.slice(0, 20);
    if (j.ia !== undefined) {
      if (!IAS.includes(j.ia as Ia)) throw new Error();
      ia = j.ia as Ia;
    }
  } catch {
    return resposta({ erro: 'Pedido inválido.' }, 400, origem);
  }

  const chave = process.env[VARIAVEL[ia]]?.trim();
  if (!chave) {
    return resposta({ erro: `A leitura com ${NOME[ia]} ainda não foi ligada: falta colocar a chave no site (${VARIAVEL[ia]}). Escolha outra IA em Mais > Configurações.` }, 503, origem);
  }

  const r = await LEITORES[ia]({ imagem, fluido, chave });
  return 'dados' in r ? resposta(r.dados, 200, origem) : resposta({ erro: r.erro }, r.status, origem);
};
