/**
 * Leitura da foto pela IA (função no site do app, que guarda as chaves de Claude, ChatGPT e Gemini).
 * A escolha da IA fica em Mais > Configurações; o app só oferece as que têm chave colocada no site.
 */
import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'preact/hooks';
import { ENDERECO_ATUALIZACAO } from '../atualizacao/atualizador';
import { CHAVE_DO_APP } from '../atualizacao/chave';
import { lerResposta, type LeituraVisor } from './visor';

const CAMINHO = '.netlify/functions/ler-visor';

/** No APK o app roda em localhost, então chama o site; no navegador usa o próprio site. */
const endereco = () => (Capacitor.isNativePlatform() ? `${ENDERECO_ATUALIZACAO}${CAMINHO}` : `/${CAMINHO}`);

export const IAS = ['claude', 'chatgpt', 'gemini'] as const;
export type Ia = (typeof IAS)[number];
export const NOME_IA: Record<Ia, string> = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini' };

export class ErroIa extends Error {}

// ---------- Escolha da IA (guardada no aparelho) ----------

const CHAVE = 'refrigeracao.ia.v1';

export interface EstadoIa {
  /** IA que o técnico escolheu. */
  escolhida: Ia;
  /** IAs com chave no site, da última consulta; null se nunca deu para consultar. */
  ligadas: Ia[] | null;
  /** Consultando o site agora. */
  consultando: boolean;
  /** A última consulta falhou (sem internet ou site fora). */
  falhou: boolean;
}

const ehIa = (x: unknown): x is Ia => IAS.includes(x as Ia);

/** Lê o que ficou guardado, ignorando valores estranhos. */
export function lerGuardado(texto: string | null): Pick<EstadoIa, 'escolhida' | 'ligadas'> {
  try {
    const j = JSON.parse(texto ?? '') as { escolhida?: unknown; ligadas?: unknown };
    return {
      escolhida: ehIa(j.escolhida) ? j.escolhida : 'claude',
      ligadas: Array.isArray(j.ligadas) ? IAS.filter((i) => (j.ligadas as unknown[]).includes(i)) : null,
    };
  } catch {
    return { escolhida: 'claude', ligadas: null };
  }
}

/** IA que vai ler a foto: a escolhida, se tiver chave; senão a primeira ligada; sem lista, a escolhida. */
export function iaEmUso(e: Pick<EstadoIa, 'escolhida' | 'ligadas'>): Ia | null {
  if (!e.ligadas) return e.escolhida;
  if (e.ligadas.includes(e.escolhida)) return e.escolhida;
  return e.ligadas[0] ?? null;
}

let estado: EstadoIa = (() => {
  let s: string | null = null;
  try { s = localStorage.getItem(CHAVE); } catch { /* sem armazenamento */ }
  return { ...lerGuardado(s), consultando: false, falhou: false };
})();
const ouvintes = new Set<(e: EstadoIa) => void>();

function mudar(parcial: Partial<EstadoIa>) {
  estado = { ...estado, ...parcial };
  try { localStorage.setItem(CHAVE, JSON.stringify({ escolhida: estado.escolhida, ligadas: estado.ligadas })); } catch { /* sem armazenamento */ }
  ouvintes.forEach((f) => f(estado));
}

export function escolherIa(ia: Ia) {
  mudar({ escolhida: ia });
}

let consulta: Promise<void> | null = null;

/** Pergunta ao site quais IAs têm chave. Sem internet, fica com a última lista guardada. */
export function consultarIas(): Promise<void> {
  if (consulta) return consulta;
  if (!navigator.onLine) { mudar({ falhou: true }); return Promise.resolve(); }
  mudar({ consultando: true });
  const ctrl = new AbortController();
  const limite = setTimeout(() => ctrl.abort(), 15_000);
  consulta = fetch(endereco(), { headers: { 'X-App': CHAVE_DO_APP }, signal: ctrl.signal })
    .then(async (r) => {
      const j = (await r.json().catch(() => null)) as { ias?: unknown } | null;
      if (!r.ok || !j || !Array.isArray(j.ias)) throw new Error();
      mudar({ ligadas: IAS.filter((i) => (j.ias as unknown[]).includes(i)), falhou: false });
    })
    .catch(() => mudar({ falhou: true }))
    .finally(() => {
      clearTimeout(limite);
      consulta = null;
      mudar({ consultando: false });
    });
  return consulta;
}

/** Estado da escolha para as telas; consulta o site quando a tela abre. */
export function useEscolhaIa(consultar = true): EstadoIa {
  const [e, setE] = useState(estado);
  useEffect(() => {
    ouvintes.add(setE);
    setE(estado);
    if (consultar) void consultarIas();
    return () => { ouvintes.delete(setE); };
  }, []);
  return e;
}

// ---------- Leitura ----------

/** Manda a foto (data URL JPEG) para a IA escolhida e recebe os números do visor. */
export async function lerComIa(jpeg: string, fluidoApp: string, ia: Ia): Promise<LeituraVisor> {
  if (!navigator.onLine) throw new ErroIa('Sem internet. A leitura com IA precisa de conexão.');
  const ctrl = new AbortController();
  const limite = setTimeout(() => ctrl.abort(), 60_000);
  let r: Response;
  try {
    r = await fetch(endereco(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP },
      body: JSON.stringify({ imagem: jpeg.replace(/^data:image\/jpeg;base64,/, ''), fluido: fluidoApp, ia }),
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

// ---------- Debate de uma hipótese do Diagnóstico ----------

/**
 * Onde fica a função do debate. A produção da Netlify está parada sem créditos (só tem a leitura da foto),
 * então no APK vai primeiro à prévia fixa do PR 23, que publica a main sem gastar créditos, e depois à produção.
 */
const PREVIA_FIXA = 'https://deploy-preview-23--refrigeracao-y7jo.netlify.app/';
const CAMINHO_DEBATE = '.netlify/functions/debater';
const CAMINHO_ADEGA = '.netlify/functions/ler-adega';
const enderecos = (caminho: string) => (Capacitor.isNativePlatform()
  ? [`${PREVIA_FIXA}${caminho}`, `${ENDERECO_ATUALIZACAO}${caminho}`]
  : [`/${caminho}`]);

export interface RespostaDebate { resposta: string; conferencias: string[]; medir: string | null }

/** Manda o contexto e a conversa (começando e terminando no técnico) e recebe a resposta da IA. */
export async function debaterComIa(ia: Ia, contexto: string, mensagens: { papel: 'tecnico' | 'ia'; texto: string }[]): Promise<RespostaDebate> {
  if (!navigator.onLine) throw new ErroIa('Sem internet. O debate com IA precisa de conexão; as conferências do Contestar funcionam sem ela.');
  let ultimoErro = 'Não deu para falar com o site do app. Confira a internet e tente de novo.';
  for (const url of enderecos(CAMINHO_DEBATE)) {
    const ctrl = new AbortController();
    const limite = setTimeout(() => ctrl.abort(), 90_000);
    let r: Response;
    try {
      r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP },
        body: JSON.stringify({ ia, contexto, mensagens }),
        signal: ctrl.signal,
      });
    } catch {
      continue;
    } finally {
      clearTimeout(limite);
    }
    // Endereço sem a função (produção antiga): tenta o próximo.
    if (r.status === 404) { ultimoErro = 'O debate ainda não chegou ao site do app. Tente mais tarde.'; continue; }
    const corpo: unknown = await r.json().catch(() => null);
    if (!r.ok) {
      const msg = corpo && typeof corpo === 'object' && 'erro' in corpo ? String((corpo as { erro: unknown }).erro) : '';
      throw new ErroIa(msg || `O site respondeu com erro ${r.status}.`);
    }
    const j = corpo as Partial<RespostaDebate> | null;
    if (!j || typeof j.resposta !== 'string') throw new ErroIa('A IA respondeu num formato inesperado.');
    return {
      resposta: j.resposta,
      conferencias: Array.isArray(j.conferencias) ? j.conferencias.filter((x): x is string => typeof x === 'string') : [],
      medir: typeof j.medir === 'string' ? j.medir : null,
    };
  }
  throw new ErroIa(ultimoErro);
}

// ---------- Foto da placa ou do ambiente da adega ----------

export interface FotoAdega {
  tipo: 'placa' | 'ambiente';
  fabricante: string | null; modelo: string | null; fluido: string | null; corrente_A: number | null;
  parede: 'vidro' | 'alvenaria' | 'painel' | null;
  porta: 'vidro' | 'opaca' | null;
  observacao: string | null;
}

/** Confere a resposta da IA; null se não serve. */
export function lerFotoAdega(x: unknown): FotoAdega | null {
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Record<string, unknown>;
  if (o.tipo !== 'placa' && o.tipo !== 'ambiente') return null;
  const t = (k: string) => (typeof o[k] === 'string' && o[k].trim() ? o[k].trim().slice(0, 120) : null);
  return {
    tipo: o.tipo, fabricante: t('fabricante'), modelo: t('modelo'), fluido: t('fluido'), observacao: t('observacao'),
    corrente_A: typeof o.corrente_A === 'number' && o.corrente_A > 0 ? o.corrente_A : null,
    parede: o.parede === 'vidro' || o.parede === 'alvenaria' || o.parede === 'painel' ? o.parede : null,
    porta: o.porta === 'vidro' || o.porta === 'opaca' ? o.porta : null,
  };
}

export async function lerAdegaComIa(jpeg: string, ia: Ia): Promise<FotoAdega> {
  if (!navigator.onLine) throw new ErroIa('Sem internet. A foto precisa de conexão; o resto da tela funciona sem ela.');
  let ultimoErro = 'Não deu para falar com o site do app. Confira a internet e tente de novo.';
  for (const url of enderecos(CAMINHO_ADEGA)) {
    const ctrl = new AbortController();
    const limite = setTimeout(() => ctrl.abort(), 60_000);
    let r: Response;
    try {
      r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App': CHAVE_DO_APP },
        body: JSON.stringify({ ia, imagem: jpeg.replace(/^data:image\/jpeg;base64,/, '') }), signal: ctrl.signal });
    } catch { continue; } finally { clearTimeout(limite); }
    if (r.status === 404) { ultimoErro = 'A leitura da foto da adega ainda não chegou ao site do app. Tente mais tarde.'; continue; }
    const corpo: unknown = await r.json().catch(() => null);
    if (!r.ok) throw new ErroIa(corpo && typeof corpo === 'object' && 'erro' in corpo ? String(corpo.erro) : `O site respondeu com erro ${r.status}.`);
    const lida = lerFotoAdega(corpo);
    if (!lida) throw new ErroIa('A IA respondeu num formato inesperado.');
    return lida;
  }
  throw new ErroIa(ultimoErro);
}
