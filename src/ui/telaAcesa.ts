/**
 * Mantém a tela acesa enquanto algum instrumento estiver lendo ao vivo (ou reconectando).
 * Usa a Wake Lock do navegador (WebView do APK); ela só vale com o app na frente.
 * Para o app seguir vivo com a tela bloqueada, em outro app ou na câmera, liga também o serviço em primeiro plano
 * do APK (plugin "SegundoPlano"; APK sem ele segue como antes).
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

interface SegundoPlano {
  ligar(): Promise<void>;
  desligar(): Promise<void>;
  /** Não deixa o Android pausar a página com o app fora da tela (APK antigo recusa a chamada). */
  semPausa(o: { ligar: boolean }): Promise<void>;
}
let plugin: SegundoPlano | null | undefined;
/** Embrulhado em função: o plugin do Capacitor é um Proxy e não pode ser devolvido por uma função async. */
function segundoPlano(): SegundoPlano | null {
  if (plugin === undefined) {
    plugin = Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('SegundoPlano') ? registerPlugin<SegundoPlano>('SegundoPlano') : null;
  }
  return plugin;
}
function servico(ligar: boolean) {
  try { void segundoPlano()?.[ligar ? 'ligar' : 'desligar']().catch(() => { /* o sistema recusou: segue sem o serviço */ }); } catch { /* sem plugin */ }
}

type Trava = { release(): Promise<void>; addEventListener?(t: 'release', f: () => void): void };

const ativos = new Set<string>();
/** Quem precisa do app vivo: os da tela acesa e os testes de campo rodando. */
const vivos = new Set<string>();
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { void pedir(); if (vivos.size > 0) servico(true); } });
}

/** Liga ou desliga o pedido de tela acesa de uma fonte (ex.: 'manifold', 'vacuometro'). */
export function telaAcesa(fonte: string, ligar: boolean): void {
  if (ligar === ativos.has(fonte)) return;
  if (ligar) { ativos.add(fonte); void pedir(); } else { ativos.delete(fonte); if (ativos.size === 0) void soltar(); }
  manterVivo(fonte, ligar);
}

/** Segura o app vivo em segundo plano, sem obrigar a tela a ficar acesa. */
export function manterVivo(fonte: string, ligar: boolean): void {
  if (ligar === vivos.has(fonte)) return;
  if (ligar) { vivos.add(fonte); servico(true); } else { vivos.delete(fonte); if (vivos.size === 0) servico(false); }
}

/** Quem está mandando ou recebendo pela internet com a tela apagada: além de vivo, o app não pode ser pausado. */
const semPausa = new Set<string>();
/** O APK aceitou manter a página ativa? null = ainda não perguntou. */
let aceitou: boolean | null = null;
export const semPausaDisponivel = () => aceitou !== false;
export function naoPausar(fonte: string, ligar: boolean): void {
  manterVivo(fonte, ligar);
  if (ligar === semPausa.has(fonte)) return;
  if (ligar) semPausa.add(fonte); else semPausa.delete(fonte);
  try { void segundoPlano()?.semPausa({ ligar: semPausa.size > 0 }).then(() => { aceitou = true; }, () => { aceitou = false; /* APK antigo: segue como antes */ }); } catch { /* sem plugin */ }
}
