/** Leitura da foto pela IA (função no site do app, que guarda a chave da Anthropic). */
import { Capacitor } from '@capacitor/core';
import { ENDERECO_ATUALIZACAO } from '../atualizacao/atualizador';
import { CHAVE_DO_APP } from '../atualizacao/chave';
import { lerResposta, type LeituraVisor } from './visor';

const CAMINHO = '.netlify/functions/ler-visor';

/** No APK o app roda em localhost, então chama o site; no navegador usa o próprio site. */
const endereco = () => (Capacitor.isNativePlatform() ? `${ENDERECO_ATUALIZACAO}${CAMINHO}` : `/${CAMINHO}`);

export class ErroIa extends Error {}

/** Manda a foto (data URL JPEG) e recebe os números do visor. */
export async function lerComIa(jpeg: string, fluidoApp: string): Promise<LeituraVisor> {
  if (!navigator.onLine) throw new ErroIa('Sem internet. A leitura com IA precisa de conexão.');
  const ctrl = new AbortController();
  const limite = setTimeout(() => ctrl.abort(), 60_000);
  let r: Response;
  try {
    r = await fetch(endereco(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP },
      body: JSON.stringify({ imagem: jpeg.replace(/^data:image\/jpeg;base64,/, ''), fluido: fluidoApp }),
      signal: ctrl.signal,
    });
  } catch {
    throw new ErroIa('Não deu para falar com o site do app. Confira a internet e tente de novo.');
  } finally {
    clearTimeout(limite);
  }
  const corpo: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const msg = corpo && typeof corpo === 'object' && 'erro' in corpo ? String((corpo as { erro: unknown }).erro) : '';
    throw new ErroIa(msg || `O site respondeu com erro ${r.status}.`);
  }
  const leitura = lerResposta(corpo);
  if (!leitura) throw new ErroIa('A IA respondeu num formato inesperado.');
  return leitura;
}
