import { useEffect, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { decidir, lerInfoVersao, numeroApk, podeProcurar, type InfoVersao } from './regras';

/** Versão deste pacote (hora do commit, em segundos), gravada na montagem. */
export const VERSAO: number = __VERSAO__;

/** Site de onde o APK busca as versões novas (versao.json e o pacote .zip). */
export const ENDERECO_ATUALIZACAO = 'https://refrigeracao-y7jo.netlify.app/';

const INTERVALO = 30 * 60 * 1000; // procura no máximo a cada 30 min (ao abrir ou voltar para o app)
const TEMPO_LIMITE = 15 * 1000;

export type Fase =
  | 'parado' // ainda não procurou
  | 'procurando'
  | 'atual' // já está na versão mais nova
  | 'baixando'
  | 'pronta' // baixada; entra ao reabrir o app (ou em "Aplicar agora")
  | 'precisa-apk' // a versão nova precisa de um APK novo
  | 'sem-acesso'; // sem internet ou site fora do ar / privado

export interface EstadoAtualizacao {
  fase: Fase;
  nativo: boolean;
  nova: InfoVersao | null;
  ultimaProcura: number | null;
}

let estado: EstadoAtualizacao = { fase: 'parado', nativo: Capacitor.isNativePlatform(), nova: null, ultimaProcura: null };
const ouvintes = new Set<(e: EstadoAtualizacao) => void>();
function mudar(parcial: Partial<EstadoAtualizacao>) {
  estado = { ...estado, ...parcial };
  ouvintes.forEach((f) => f(estado));
}

/** Estado da atualização para as telas. */
export function useAtualizacao(): EstadoAtualizacao {
  const [e, setE] = useState(estado);
  useEffect(() => {
    ouvintes.add(setE);
    setE(estado);
    return () => { ouvintes.delete(setE); };
  }, []);
  return e;
}

// ---------- APK (Capacitor): baixa o pacote novo e troca sozinho ----------

type Atualizador = typeof import('@capgo/capacitor-updater')['CapacitorUpdater'];
let atualizador: Atualizador | null = null;
let pacotePronto: { id: string; versao: number } | null = null;
let procurando = false;

async function buscarInfo(): Promise<InfoVersao | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TEMPO_LIMITE);
  try {
    const r = await fetch(`${ENDERECO_ATUALIZACAO}versao.json?t=${Date.now()}`, { cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) return null;
    return lerInfoVersao(await r.json());
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function procurarNoApk() {
  if (!atualizador || procurando) return;
  if (pacotePronto) { mudar({ fase: 'pronta' }); return; }
  procurando = true;
  mudar({ fase: 'procurando', ultimaProcura: Date.now() });
  try {
    const info = await buscarInfo();
    if (!info) { mudar({ fase: 'sem-acesso' }); return; }
    const { native } = await atualizador.current();
    const decisao = decidir(VERSAO, info, numeroApk(native));
    if (decisao !== 'baixar') { mudar({ fase: decisao, nova: info }); return; }
    mudar({ fase: 'baixando', nova: info });
    const pacote = await atualizador.download({ url: new URL(info.pacote, ENDERECO_ATUALIZACAO).href, version: String(info.versao) });
    // Entra sozinha quando o app for para o fundo e voltar, ou ao reabrir.
    await atualizador.next({ id: pacote.id });
    pacotePronto = { id: pacote.id, versao: info.versao };
    mudar({ fase: 'pronta' });
  } catch {
    mudar({ fase: 'sem-acesso' });
  } finally {
    procurando = false;
  }
}

// ---------- Versão web (PWA): o service worker troca os arquivos sozinho ----------

let registroSW: ServiceWorkerRegistration | undefined;

async function procurarNaWeb() {
  mudar({ fase: 'procurando', ultimaProcura: Date.now() });
  try {
    // Se houver versão nova, o service worker instala e a página recarrega sozinha (modo autoUpdate).
    await registroSW?.update();
    mudar({ fase: navigator.onLine ? 'atual' : 'sem-acesso' });
  } catch {
    mudar({ fase: 'sem-acesso' });
  }
}

/** Procura versão nova agora (botão em Ajustes). */
export function procurarAtualizacao(): Promise<void> {
  return estado.nativo ? procurarNoApk() : procurarNaWeb();
}

/** Aplica já a versão baixada (recarrega o app; leituras em andamento se perdem). */
export async function aplicarAgora(): Promise<void> {
  if (atualizador && pacotePronto) await atualizador.set({ id: pacotePronto.id });
}

function aoVoltar(procurar: () => void) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && podeProcurar(Date.now(), estado.ultimaProcura, INTERVALO)) procurar();
  });
}

/** Liga a atualização automática. Chamado uma vez, ao abrir o app. */
export async function iniciarAtualizacao(): Promise<void> {
  if (estado.nativo) {
    try {
      const m = await import('@capgo/capacitor-updater');
      atualizador = m.CapacitorUpdater;
      // Avisa que esta versão abriu bem; se uma versão nova travar antes disso, o app volta para a anterior.
      await atualizador.notifyAppReady();
    } catch {
      return; // APK antigo, sem o atualizador
    }
    aoVoltar(() => { void procurarNoApk(); });
    void procurarNoApk();
    return;
  }

  try {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({
      immediate: true,
      onRegisteredSW(_url, registro) {
        registroSW = registro;
        aoVoltar(() => { void procurarNaWeb(); });
        mudar({ ultimaProcura: Date.now() });
      },
    });
  } catch {
    /* sem service worker: o app funciona online normalmente */
  }
}
