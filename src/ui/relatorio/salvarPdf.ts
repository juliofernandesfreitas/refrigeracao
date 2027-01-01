/** No APK o relatório vai para Documentos/Relatórios; no navegador, segue o compartilhar ou baixar de sempre. */
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { entregarArquivo } from '../../core/diagramas/exportar';

const PASTA = 'Relatórios';

function base64(blob: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] ?? '');
    r.onerror = () => erro(r.error);
    r.readAsDataURL(blob);
  });
}

/** Devolve a mensagem para a tela ('' se o usuário cancelou). */
export async function salvarPdf(blob: Blob, nome: string, titulo: string): Promise<string> {
  if (!Capacitor.isNativePlatform()) return entregarArquivo(blob, nome, titulo);
  // APK antigo que recebeu a tela nova pela atualização: ainda não sabe gravar arquivo.
  if (!Capacitor.isPluginAvailable('Filesystem')) return 'Para salvar o PDF, instale o APK mais novo.';
  try {
    // Só o Android 10 ou anterior pergunta; nos novos já vem liberado.
    await Filesystem.requestPermissions();
    await Filesystem.writeFile({ path: `${PASTA}/${nome}`, data: await base64(blob), directory: Directory.Documents, recursive: true });
    return `Salvo em Documentos › ${PASTA} › ${nome}`;
  } catch {
    return 'Não deu para salvar em Documentos. Confira o espaço e a permissão de armazenamento do app.';
  }
}
