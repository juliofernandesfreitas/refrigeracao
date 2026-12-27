import { useEffect, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { definirApkInstalado } from './apkInstalado';
import { CHAVE_DO_APP } from './chave';
import { impressaoApkInstalado, procurarApkNovo } from './instalarApk';
import { decidir, escolherMaisNova, lerInfoVersao, numeroApk, podeProcurar, type InfoVersao } from './regras';

/** Versão deste pacote (hora do commit, em segundos), gravada na montagem. */
export const VERSAO: number = __VERSAO__;

/** Site principal (produção na Netlify). A leitura da foto com IA usa este endereço. */
export const ENDERECO_ATUALIZACAO = 'https://refrigeracao-y7jo.netlify.app/';

/**
 * De onde o APK busca as versões novas (versao.json e o pacote .zip), em ordem.
 * O plano grátis da Netlify só dá ~20 publicações de produção por mês; as prévias de PR não gastam créditos.
 * Por isso cada push na main também atualiza o PR 23 (ramo claude/publicar, nunca mesclar), e a prévia dele
 * fica sempre com a versão mais nova. A produção fica como reserva. Vale a que tiver a versão mais nova.
 * O GitHub (ramo atualizacoes) é o principal: não tem limite de publicações.
 */
export const ENDERECOS_PUBLICACAO = [
  // Ramo "atualizacoes" do repositório do app (precisa estar público): o apk.yml publica lá, a cada push na main, só os arquivos prontos.
  'https://raw.githubusercontent.com/juliofernandesfreitas/refrigeracao/atualizacoes/',
  'https://deploy-preview-23--refrigeracao-y7jo.netlify.app/',
  ENDERECO_ATUALIZACAO,
];

const INTERVALO = 30 * 60 * 1000; // procura sozinho no máximo a cada 30 min (ao abrir ou voltar para o app)
const TEMPO_LIMITE = 15 * 1000;
const CHAVE = 'refrigeracao.atualizacao.v1';

export type Fase =
  | 'parado' // ainda não procurou
  | 'procurando'
  | 'atual' // já está na versão mais nova
  | 'disponivel' // achou versão nova; espera o toque em "Atualizar"
  | 'baixando'
  | 'pronta' // baixada; entra ao reabrir o app (ou no toque em "Atualizar agora")
  | 'precisa-apk' // a versão nova precisa de um APK novo
  | 'nao-verificado' // não foi possível confirmar compatibilidade nativa
  | 'sem-acesso' // sem internet ou site fora do ar / privado
  | 'erro-baixar'; // achou a versão nova, mas o download (ou a troca) falhou

export interface EstadoAtualizacao {
  fase: Fase;
  nativo: boolean;
  /** Número do APK instalado (0 no navegador ou enquanto não se sabe). */
  apk: number;
  /** Atualizar sozinho (padrão) ou só quando o usuário tocar em "Atualizar". */
  automatica: boolean;
  nova: InfoVersao | null;
  ultimaProcura: number | null;
}

function lerAutomatica(): boolean {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as { automatica?: unknown };
    return v.automatica !== false;
  } catch {
    return true;
  }
}

let estado: EstadoAtualizacao = {
  fase: 'parado', nativo: Capacitor.isNativePlatform(), apk: 0, automatica: lerAutomatica(), nova: null, ultimaProcura: null,
};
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

/** Liga ou desliga a atualização sozinha (fica gravado no aparelho). */
export function definirAutomatica(automatica: boolean) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ automatica })); } catch { /* sem armazenamento */ }
  mudar({ automatica });
}

// ---------- APK (Capacitor): baixa o pacote novo do site e troca ----------

type Atualizador = typeof import('@capgo/capacitor-updater')['CapacitorUpdater'];
let atualizador: Atualizador | null = null;
let pacotePronto: { id: string; versao: number } | null = null;
let ocupado = false;

async function buscarInfoEm(base: string): Promise<InfoVersao | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TEMPO_LIMITE);
  try {
    const r = await fetch(`${base}versao.json?t=${Date.now()}&k=${CHAVE_DO_APP}`, { cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) return null;
    const info = lerInfoVersao(await r.json());
    // O pacote é baixado do mesmo endereço que respondeu.
    return info ? { ...info, pacote: new URL(info.pacote, base).href } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** Pergunta a todos os endereços ao mesmo tempo e fica com a versão mais nova. */
async function buscarInfo(): Promise<InfoVersao | null> {
  return escolherMaisNova(await Promise.all(ENDERECOS_PUBLICACAO.map(buscarInfoEm)));
}

/** Pacote desta versão que já foi baixado antes (ex.: o app fechou antes de trocar), para não baixar de novo. */
async function jaBaixado(info: InfoVersao): Promise<string | null> {
  try {
    const { bundles } = await atualizador!.list();
    const p = bundles.find((b) => b.version === String(info.versao) && (b.status === 'success' || b.status === 'pending'));
    return p?.id ?? null;
  } catch {
    return null;
  }
}

/** Baixa o pacote da versão nova; devolve o id do pacote baixado. */
async function baixar(info: InfoVersao): Promise<string> {
  if (pacotePronto?.versao === info.versao) return pacotePronto.id;
  mudar({ fase: 'baixando', nova: info });
  let id = await jaBaixado(info);
  if (!id) {
    // O atualizador recusa baixar sem a impressão digital (SHA-256) do pacote; ela vem no versao.json.
    if (!info.checksum) throw new Error('versao.json sem checksum');
    const pacote = await atualizador!.download({
      url: `${info.pacote}?k=${CHAVE_DO_APP}`,
      version: String(info.versao),
      checksum: info.checksum,
    });
    id = pacote.id;
  }
  pacotePronto = { id, versao: info.versao };
  return id;
}

/** Procura no site. Com a atualização sozinha ligada, já baixa e deixa para entrar ao reabrir o app. */
async function procurarNoApk(baixarSozinho: boolean) {
  if (!atualizador || ocupado) return;
  if (pacotePronto) { mudar({ fase: 'pronta' }); return; }
  ocupado = true;
  mudar({ fase: 'procurando', ultimaProcura: Date.now() });
  try {
    const info = await buscarInfo();
    if (!info) { mudar({ fase: 'sem-acesso' }); return; }
    void procurarApkNovo(info.nativo);
    const { native } = await atualizador.current();
    const impressao = await impressaoApkInstalado();
    const decisao = decidir(VERSAO, info, numeroApk(native), __APK_DE_TESTE__, impressao);
    if (decisao !== 'baixar') { mudar({ fase: decisao, nova: info }); return; }
    if (!baixarSozinho) { mudar({ fase: 'disponivel', nova: info }); return; }
    try {
      const id = await baixar(info);
      await atualizador.next({ id }); // entra quando o app for para o fundo e voltar, ou ao reabrir
      mudar({ fase: 'pronta' });
    } catch {
      mudar({ fase: 'erro-baixar' });
    }
  } catch {
    mudar({ fase: 'sem-acesso' });
  } finally {
    ocupado = false;
  }
}

/** Toque em "Atualizar": baixa (se ainda não baixou) e troca já; o app recarrega. */
async function atualizarApk() {
  if (!atualizador || ocupado) return;
  if (estado.fase !== 'disponivel' && estado.fase !== 'pronta' && estado.fase !== 'erro-baixar') return;
  const info = estado.nova;
  if (!pacotePronto && !info) return;
  ocupado = true;
  try {
    const id = pacotePronto?.id ?? (await baixar(info!));
    await atualizador.set({ id });
  } catch {
    pacotePronto = null;
    mudar({ fase: 'erro-baixar' });
  } finally {
    ocupado = false;
  }
}

// ---------- Versão web (PWA): o service worker traz os arquivos novos ----------

let registroSW: ServiceWorkerRegistration | undefined;
let trocarSW: ((recarregar?: boolean) => Promise<void>) | undefined;
let swNovoEsperando = false;

async function procurarNaWeb() {
  if (swNovoEsperando) { mudar({ fase: 'disponivel' }); return; }
  mudar({ fase: 'procurando', ultimaProcura: Date.now() });
  try {
    await registroSW?.update();
    // Se houver versão nova, onNeedRefresh muda a fase para 'disponivel' (ou atualiza sozinho).
    if (estado.fase === 'procurando') mudar({ fase: navigator.onLine ? 'atual' : 'sem-acesso' });
  } catch {
    mudar({ fase: 'sem-acesso' });
  }
}

// ---------- Para as telas ----------

/** Botão "Procurar atualização": só procura e mostra se há versão nova. */
export function procurarAtualizacao(): Promise<void> {
  return estado.nativo ? procurarNoApk(false) : procurarNaWeb();
}

/** Botão "Atualizar": instala a versão nova já (o app recarrega; leituras digitadas se perdem). */
export async function atualizarAgora(): Promise<void> {
  if (estado.nativo) return atualizarApk();
  if (!trocarSW) return;
  await trocarSW(true);
  // Se a página ainda não era controlada pelo service worker (primeira visita), recarrega à mão.
  setTimeout(() => window.location.reload(), 2500);
}

function aoVoltar(procurar: () => void) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && estado.automatica && podeProcurar(Date.now(), estado.ultimaProcura, INTERVALO)) procurar();
  });
}

/** Liga a atualização. Chamado uma vez, ao abrir o app. */
export async function iniciarAtualizacao(): Promise<void> {
  if (estado.nativo) {
    try {
      const m = await import('@capgo/capacitor-updater');
      atualizador = m.CapacitorUpdater;
      // Avisa que esta versão abriu bem; se uma versão nova travar antes disso, o app volta para a anterior.
      await atualizador.notifyAppReady();
      const { native } = await atualizador.current();
      mudar({ apk: numeroApk(native) });
      definirApkInstalado(numeroApk(native));
    } catch {
      return; // APK antigo, sem o atualizador
    }
    aoVoltar(() => { void procurarNoApk(true); });
    if (estado.automatica) void procurarNoApk(true);
    return;
  }

  try {
    const { registerSW } = await import('virtual:pwa-register');
    trocarSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        swNovoEsperando = true;
        if (estado.automatica) void trocarSW?.(true);
        else mudar({ fase: 'disponivel' });
      },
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
