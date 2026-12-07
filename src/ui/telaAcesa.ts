/**
 * Mantém a tela acesa enquanto algum instrumento estiver lendo ao vivo (ou reconectando).
 * Com a tela apagada o Android pode derrubar o Bluetooth. Usa a Wake Lock do navegador (WebView do APK).
 */
type Trava = { release(): Promise<void>; addEventListener?(t: 'release', f: () => void): void };

const ativos = new Set<string>();
let trava: Trava | null = null;
let pedindo = false;

async function pedir() {
  const wl = (typeof navigator !== 'undefined' ? (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<Trava> } }).wakeLock : undefined);
  if (!wl || trava || pedindo || ativos.size === 0 || document.visibilityState !== 'visible') return;
  pedindo = true;
  try {
    trava = await wl.request('screen');
    trava.addEventListener?.('release', () => { trava = null; });
    if (ativos.size === 0) await soltar();
  } catch { trava = null; /* sem suporte ou sem permissão: segue sem */ } finally { pedindo = false; }
}

async function soltar() {
  const t = trava;
  trava = null;
  if (t) { try { await t.release(); } catch { /* já solta */ } }
}

if (typeof document !== 'undefined') {
  // O sistema solta a trava quando o app vai para segundo plano: pede de novo ao voltar.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void pedir(); });
}

/** Liga ou desliga o pedido de tela acesa de uma fonte (ex.: 'manifold', 'vacuometro'). */
export function telaAcesa(fonte: string, ligar: boolean): void {
  if (ligar === ativos.has(fonte)) return;
  if (ligar) { ativos.add(fonte); void pedir(); } else { ativos.delete(fonte); if (ativos.size === 0) void soltar(); }
}
