import { useEffect } from 'preact/hooks';
import { lerLinkVisita, type DadosLinkVisita } from './linkProfundo';

/** Última URL de abertura já entregue: recarregar a página (ex.: "Atualizar agora") não reabre o formulário. */
const CHAVE_CONSUMIDO = 'refrigeracao.linkprofundo.consumido';

function jaConsumida(url: string): boolean {
  try { return sessionStorage.getItem(CHAVE_CONSUMIDO) === url; } catch { return false; }
}
function marcarConsumida(url: string) {
  try { sessionStorage.setItem(CHAVE_CONSUMIDO, url); } catch { /* sem armazenamento: segue */ }
}

/**
 * Recebe os links "Nova visita": o da abertura do app (getLaunchUrl) e os que chegam com o app aberto (appUrlOpen,
 * disparado pelo onNewIntent da Activity singleTask). Só links válidos chamam `aoReceber`. Fora do Android, não faz nada.
 */
export function useLinkProfundo(aoReceber: (dados: DadosLinkVisita) => void) {
  useEffect(() => {
    let remover: (() => void) | undefined;
    let cancelado = false;
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const { App } = await import('@capacitor/app');
        const ouvinte = await App.addListener('appUrlOpen', ({ url }) => {
          const dados = lerLinkVisita(url);
          if (dados) aoReceber(dados);
        });
        if (cancelado) { void ouvinte.remove(); return; }
        remover = () => void ouvinte.remove();
        const lancamento = await App.getLaunchUrl();
        const url = lancamento?.url;
        if (!cancelado && url && !jaConsumida(url)) {
          marcarConsumida(url);
          const dados = lerLinkVisita(url);
          if (dados) aoReceber(dados);
        }
      } catch (erro) {
        console.warn('Link direto: plugin indisponível.', erro);
      }
    })();
    return () => { cancelado = true; remover?.(); };
  }, []);
}
