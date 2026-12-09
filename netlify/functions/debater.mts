/**
 * Debate de uma hipótese do Diagnóstico com a IA escolhida no app (Claude, ChatGPT ou Gemini).
 * Usa as mesmas chaves da leitura da foto (variáveis da Netlify); o app nunca as vê.
 * POST { ia, contexto, mensagens: [{ papel: 'tecnico' | 'ia', texto }] } → { resposta, conferencias, medir }.
 */
import { IAS, NOME, VARIAVEL, iasLigadas, type Ia } from '../ia/comum.ts';
import { porteiro, resposta } from '../ia/http.ts';
import { DEBATEDORES, validarPedido } from '../ia/debate.ts';

const TAMANHO_MAXIMO = 60_000;

export default async (req: Request): Promise<Response> => {
  const { origem, recusa } = porteiro(req);
  if (recusa) return recusa;
  if (req.method === 'GET') return resposta({ ias: iasLigadas() }, 200, origem);

  const texto = await req.text();
  if (texto.length > TAMANHO_MAXIMO) return resposta({ erro: 'Conversa longa demais. Comece outra.' }, 413, origem);
  let ia: Ia = 'claude';
  let pedido: ReturnType<typeof validarPedido> = null;
  try {
    const j = JSON.parse(texto) as { ia?: unknown };
    if (j.ia !== undefined) {
      if (!IAS.includes(j.ia as Ia)) throw new Error();
      ia = j.ia as Ia;
    }
    pedido = validarPedido(j);
  } catch { /* cai no pedido inválido */ }
  if (!pedido) return resposta({ erro: 'Pedido inválido.' }, 400, origem);

  const chave = process.env[VARIAVEL[ia]]?.trim();
  if (!chave) {
    return resposta({ erro: `O debate com ${NOME[ia]} ainda não foi ligado: falta a chave no site (${VARIAVEL[ia]}). Escolha outra IA em Mais > Configurações.` }, 503, origem);
  }
  const r = await DEBATEDORES[ia]({ ...pedido, chave });
  return 'dados' in r ? resposta(r.dados, 200, origem) : resposta({ erro: r.erro }, r.status, origem);
};
