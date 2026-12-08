/**
 * Mede quantos quadros por segundo o app recebe (60, 90, 120 Hz…) e a resolução real da tela.
 * Mostrado em Ajustes › Sobre, para conferir no celular se a tela de 120 Hz está sendo usada.
 */
import { useEffect, useState } from 'preact/hooks';

const TAXAS_COMUNS = [24, 30, 48, 60, 72, 90, 96, 120, 144, 165];

/** Taxa em Hz a partir dos intervalos entre quadros (ms). Usa a mediana e encosta na taxa comum mais perto (±4%). */
export function taxaDosIntervalos(intervalos: readonly number[]): number | null {
  const v = intervalos.filter((d) => Number.isFinite(d) && d > 2 && d < 100).sort((a, b) => a - b);
  if (v.length < 10) return null;
  const hz = 1000 / v[v.length >> 1];
  const comum = TAXAS_COMUNS.find((t) => Math.abs(hz - t) / t <= 0.04);
  return comum ?? Math.round(hz);
}

/**
 * Resolução física em pixels, lado maior primeiro (ex.: "3120 × 1440").
 * O navegador arredonda a largura em CSS (1440 / 3,5 = 411,43 vira 411), então o produto sai 1 ou 2 px
 * abaixo; as telas têm lados múltiplos de 4, então arredonda para o múltiplo de 4 mais perto.
 */
export function resolucaoFisica(largura: number, altura: number, dpr: number): string | null {
  if (!(largura > 0 && altura > 0 && dpr > 0)) return null;
  const a = Math.round((largura * dpr) / 4) * 4, b = Math.round((altura * dpr) / 4) * 4;
  return `${Math.max(a, b)} × ${Math.min(a, b)}`;
}

/** Mede a taxa durante ~1,5 s depois de abrir (null enquanto mede ou sem requestAnimationFrame). */
export function useTaxaTela(): number | null {
  const [taxa, setTaxa] = useState<number | null>(null);
  useEffect(() => {
    if (typeof requestAnimationFrame !== 'function') return;
    const intervalos: number[] = [];
    let anterior = 0, inicio = 0, id = 0;
    const passo = (t: number) => {
      if (anterior) intervalos.push(t - anterior); else inicio = t;
      anterior = t;
      if (t - inicio < 1500) id = requestAnimationFrame(passo);
      else setTaxa(taxaDosIntervalos(intervalos));
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, []);
  return taxa;
}

// ── Escolha da taxa da tela (Ajustes › Aparência): vale para o app todo ──

export const TAXAS_ESCOLHA = [60, 90, 120] as const;
export type TaxaEscolhida = (typeof TAXAS_ESCOLHA)[number];
const CHAVE = 'refrigeracao.taxa-tela.v1';

/** 120 por padrão; só muda se a pessoa escolheu 60 ou 90. */
export function lerTaxaEscolhida(guardado: string | null): TaxaEscolhida {
  const n = Number(guardado);
  return (TAXAS_ESCOLHA as readonly number[]).includes(n) ? (n as TaxaEscolhida) : 120;
}

export interface InfoTaxa {
  /** Taxa escolhida. */
  alvo: number;
  /** Taxa que o Android ficou usando (a disponível mais perto da escolhida). */
  aplicada: number;
  /** Taxas que a tela tem na resolução atual. */
  disponiveis: number[];
}

interface PonteTaxaTela {
  info(): Promise<InfoTaxa>;
  definir(o: { hz: number }): Promise<InfoTaxa>;
}

/** Ponte com o Android; null no app web ou num APK antigo (sem a ponte). */
async function ponte(): Promise<PonteTaxaTela | null> {
  const { Capacitor, registerPlugin } = await import('@capacitor/core');
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('TaxaTela')) return null;
  // Embrulhado: o Proxy do plugin responde a `then` e travaria o await (ver relogio/ponte.ts).
  const p = registerPlugin<PonteTaxaTela>('TaxaTela');
  return { info: () => p.info(), definir: (o) => p.definir(o) };
}

/** Frase curta sobre o que ficou valendo. */
export function resumoTaxa(escolhida: number, info: InfoTaxa | null, nativo: boolean): string {
  if (!nativo) return 'A taxa da tela só pode ser escolhida no app Android (APK).';
  if (!info) return 'Precisa instalar a versão nova do app (APK) para esta escolha valer.';
  const aplicada = Math.round(info.aplicada);
  if (aplicada > 0 && Math.abs(aplicada - escolhida) > 1) {
    const tem = info.disponiveis.length ? ` (a tela tem ${info.disponiveis.join(', ')} Hz)` : '';
    return `Este celular não tem ${escolhida} Hz nesta resolução: ficou em ${aplicada} Hz${tem}.`;
  }
  return `Usando ${escolhida} Hz em todo o app.`;
}

export interface EstadoTaxa {
  escolhida: TaxaEscolhida;
  info: InfoTaxa | null;
  nativo: boolean;
  escolher: (t: TaxaEscolhida) => void;
}

/** Guarda a escolha e avisa o Android (que também guarda, para valer desde a abertura do app). */
export function useTaxaEscolhida(): EstadoTaxa {
  const [escolhida, setEscolhida] = useState<TaxaEscolhida>(() => {
    try { return lerTaxaEscolhida(localStorage.getItem(CHAVE)); } catch { return 120; }
  });
  const [info, setInfo] = useState<InfoTaxa | null>(null);
  const [nativo, setNativo] = useState(false);
  useEffect(() => {
    let vivo = true;
    import('@capacitor/core').then(({ Capacitor }) => { if (vivo) setNativo(Capacitor.isNativePlatform()); });
    ponte().then((p) => p?.definir({ hz: escolhida })).then((r) => { if (vivo) setInfo(r ?? null); }).catch(() => { if (vivo) setInfo(null); });
    try { localStorage.setItem(CHAVE, String(escolhida)); } catch { /* sem armazenamento */ }
    return () => { vivo = false; };
  }, [escolhida]);
  return { escolhida, info, nativo, escolher: setEscolhida };
}
