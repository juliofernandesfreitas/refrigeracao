/**
 * APK novo instalado pelo próprio app (AtualizadorApkPlugin, do APK 0.1.200 em diante). A atualização das telas só
 * troca a parte web; o que é nativo (motor Vulkan e o resto do Android) só vem no APK. Nada é baixado sem o toque.
 */
import { useEffect, useState } from 'preact/hooks';
import { apkParaInstalar, apkPublicado, ENDERECO_RELEASES, textoFalhaApk, type ApkPublicado } from './regras';

interface PluginAtualizador {
  info(): Promise<{ apk: number; nativo: string }>;
  atualizar(o: { numero: number; sha256: string }): Promise<void>;
  addListener(nome: 'progresso', f: (e: { baixado: number; total: number }) => void): Promise<unknown>;
  addListener(nome: 'instalacao', f: (e: { fase: 'confirmar' | 'pronta' | 'falhou'; motivo?: string }) => void): Promise<unknown>;
}

export type FaseApk = 'nada' | 'disponivel' | 'baixando' | 'instalando' | 'falhou';
export interface EstadoApk {
  fase: FaseApk;
  novo: ApkPublicado | null;
  /** De 0 a 100, enquanto baixa. */
  porcento: number;
  erro: string;
}

let estado: EstadoApk = { fase: 'nada', novo: null, porcento: 0, erro: '' };
const ouvintes = new Set<(e: EstadoApk) => void>();
function mudar(parcial: Partial<EstadoApk>): void {
  estado = { ...estado, ...parcial };
  ouvintes.forEach((f) => f(estado));
}

export function useApkNovo(): EstadoApk {
  const [e, setE] = useState(estado);
  useEffect(() => {
    ouvintes.add(setE);
    setE(estado);
    return () => { ouvintes.delete(setE); };
  }, []);
  return e;
}

/** O Proxy do Capacitor responde a `then`: vai embrulhado num objeto para não travar o `await`. */
let ponte: Promise<{ plugin: PluginAtualizador } | null> | null = null;
function ligar(): Promise<{ plugin: PluginAtualizador } | null> {
  ponte ??= (async () => {
    const { Capacitor, registerPlugin } = await import('@capacitor/core');
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('AtualizadorApk')) return null;
    const plugin = registerPlugin<PluginAtualizador>('AtualizadorApk');
    await plugin.addListener('progresso', (e) => {
      if (estado.fase === 'baixando' && e.total > 0) mudar({ porcento: Math.min(100, Math.round((e.baixado / e.total) * 100)) });
    });
    await plugin.addListener('instalacao', (e) => {
      if (e.fase === 'falhou') mudar({ fase: 'falhou', erro: textoFalhaApk(e.motivo ?? '') });
      else mudar({ fase: 'instalando' });
    });
    return { plugin };
  })().catch(() => null);
  return ponte;
}

/** Identidade do APK físico, não do bundle web em execução. */
export async function impressaoApkInstalado(): Promise<string | null> {
  const p = await ligar();
  if (!p) return null;
  try {
    const info = await p.plugin.info();
    return info.nativo || null;
  } catch {
    return null;
  }
}

/** Procura APK novo. `nativoPublicado`: a impressão nativa do versao.json do site ('' = usa a destas telas). */
export async function procurarApkNovo(nativoPublicado = ''): Promise<void> {
  if (__APK_DE_TESTE__ || estado.fase === 'baixando' || estado.fase === 'instalando') return;
  const p = await ligar();
  if (!p) return;
  try {
    const instalado = await p.plugin.info();
    const alvo = nativoPublicado || __NATIVO__;
    // Mesma parte nativa: nem pergunta ao GitHub.
    if (!instalado.nativo || instalado.nativo === alvo) { mudar({ fase: 'nada', novo: null }); return; }
    const r = await fetch(ENDERECO_RELEASES);
    const novo = apkParaInstalar(instalado, alvo, apkPublicado(await r.json()));
    mudar({ fase: novo ? 'disponivel' : 'nada', novo, erro: '' });
  } catch {
    /* sem internet ou limite do GitHub: fica como estava e procura na próxima vez */
  }
}

/** Baixa e instala o APK novo. Com sucesso o Android fecha o app para trocar. */
export async function instalarApkNovo(): Promise<void> {
  const novo = estado.novo;
  if (!novo || estado.fase === 'baixando' || estado.fase === 'instalando') return;
  mudar({ fase: 'baixando', porcento: 0, erro: '' });
  try {
    const p = await ligar();
    if (!p) throw new Error('sem_plugin');
    await p.plugin.atualizar({ numero: novo.numero, sha256: novo.sha256 });
    // A recusa do instalador pode ter chegado antes desta resposta.
    if ((estado as EstadoApk).fase === 'baixando') mudar({ fase: 'instalando' });
  } catch (e) {
    mudar({ fase: 'falhou', erro: textoFalhaApk(e instanceof Error ? e.message : String(e)) });
  }
}
