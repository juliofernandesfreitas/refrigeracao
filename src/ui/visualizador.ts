/**
 * Ponte com o visualizador de projetos 2D e 3D (telas nativas do módulo android/visualizador).
 * Só existe no app Android; no app web e num APK antigo a ponte não aparece.
 */

export interface InfoVisualizador {
  /** false abaixo do Android 11, onde as telas do visualizador ficam desligadas. */
  disponivel: boolean;
}

interface PonteVisualizador {
  info(): Promise<InfoVisualizador>;
  abrir(): Promise<void>;
}

/** Situação mostrada na ficha Projetos. */
export type SituacaoVisualizador = 'web' | 'apk-antigo' | 'android-antigo' | 'pronto';

export function situacaoVisualizador(nativo: boolean, temPonte: boolean, info: InfoVisualizador | null): SituacaoVisualizador {
  if (!nativo) return 'web';
  if (!temPonte) return 'apk-antigo';
  if (info && !info.disponivel) return 'android-antigo';
  return 'pronto';
}

export const AVISO_SITUACAO: Record<Exclude<SituacaoVisualizador, 'pronto'>, string> = {
  web: 'O visualizador de projetos só funciona no app Android (APK).',
  'apk-antigo': 'Precisa instalar a versão nova do app (APK) para abrir projetos.',
  'android-antigo': 'O visualizador de projetos precisa do Android 11 ou mais novo.',
};

export async function ponteVisualizador(): Promise<{ nativo: boolean; ponte: PonteVisualizador | null }> {
  const { Capacitor, registerPlugin } = await import('@capacitor/core');
  const nativo = Capacitor.isNativePlatform();
  if (!nativo || !Capacitor.isPluginAvailable('Visualizador')) return { nativo, ponte: null };
  // Embrulhado: o Proxy do plugin responde a `then` e travaria o await (ver relogio/ponte.ts).
  const p = registerPlugin<PonteVisualizador>('Visualizador');
  return { nativo, ponte: { info: () => p.info(), abrir: () => p.abrir() } };
}
