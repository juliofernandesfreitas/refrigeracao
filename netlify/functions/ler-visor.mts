/**
 * Lê a foto do visor do manifold digital com a IA escolhida no app (Claude, ChatGPT ou Gemini)
 * e devolve os números em JSON. GET devolve quais IAs têm chave colocada no site.
 * As chaves ficam só aqui, em variáveis da Netlify (ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY);
 * o app nunca as vê. MODELO_IA, MODELO_OPENAI e MODELO_GEMINI trocam o modelo de cada uma.
 */
import { IAS, NOME, VARIAVEL, iasLigadas, type Ia, type Pedido, type Resultado } from '../ia/comum.ts';
import { porteiro, resposta } from '../ia/http.ts';
import { lerComClaude } from '../ia/claude.ts';
import { lerComChatgpt } from '../ia/chatgpt.ts';
import { lerComGemini } from '../ia/gemini.ts';

const TAMANHO_MAXIMO = 3_000_000; // ~2,2 MB de JPEG em base64

const LEITORES: Record<Ia, (p: Pedido) => Promise<Resultado>> = { claude: lerComClaude, chatgpt: lerComChatgpt, gemini: lerComGemini };

export default async (req: Request): Promise<Response> => {
  const { origem, recusa } = porteiro(req);
  if (recusa) return recusa;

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
