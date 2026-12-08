/**
 * Ligação com o app do relógio pela ponte nativa "Relogio" (só no APK que tem a ponte).
 * Manda as leituras do manifold e do vacuômetro a cada segundo enquanto algum estiver ligado,
 * e um sinal de vida a cada 3 s quando não, para o relógio saber que o celular está por perto.
 */
import type { PluginListenerHandle } from '@capacitor/core';
import type { SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import { ouvirManifold } from '../ui/ManifoldBluetooth';
import { ouvirVacuometro } from '../ui/VacuometroTesto';
import { pacoteRelogio, temInstrumento } from './pacote';

export interface RelogioVisto { id: string; nome: string; proximo: boolean }

export interface EstadoRelogio {
  /** Google Play Services com a Data Layer respondeu. */
  servicos: boolean;
  relogios: RelogioVisto[];
  versaoCodigo?: number;
  versaoNome?: string;
  erro?: string;
}

export interface Andamento { etapa: 'baixando' | 'enviando' | 'enviado' | 'erro'; fracao: number; mensagem: string }

interface PonteRelogio {
  estado(): Promise<EstadoRelogio>;
  enviarLeituras(o: { json: string }): Promise<{ enviados: number }>;
  atualizar(o: { url: string }): Promise<{ relogios: number }>;
  addListener(evento: 'andamento', f: (a: Andamento) => void): Promise<PluginListenerHandle>;
}

let ponteCache: Promise<PonteRelogio | null> | null = null;

/** A ponte nativa, ou null no navegador e em APK antigo (sem a ponte). */
export function ponteRelogio(): Promise<PonteRelogio | null> {
  ponteCache ??= (async () => {
    try {
      const { Capacitor, registerPlugin } = await import('@capacitor/core');
      if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('Relogio')) return null;
      return registerPlugin<PonteRelogio>('Relogio');
    } catch {
      return null;
    }
  })();
  return ponteCache;
}

/** Quantas mensagens o último envio entregou (0 = nenhum relógio com o app por perto). */
let entregues = 0;
const ouvintesEnvio = new Set<(n: number) => void>();
export function ouvirEnvioRelogio(f: (n: number) => void): () => void {
  ouvintesEnvio.add(f);
  f(entregues);
  return () => { ouvintesEnvio.delete(f); };
}

let iniciada = false;

/** Liga o envio ao relógio (uma vez por uso do app). lerCfg dá o gás e a altitude atuais do app. */
export function iniciarPonteRelogio(lerCfg: () => { fluido: string; altitude: number }): void {
  if (iniciada) return;
  iniciada = true;
  void (async () => {
    const ponte = await ponteRelogio();
    if (!ponte) return;
    let m: SituacaoAoVivo | null = null;
    let v: SituacaoVacuometro | null = null;
    ouvirManifold((s) => { m = s; });
    ouvirVacuometro((s) => { v = s; });
    let ultimoEnvio = 0;
    let falhasSeguidas = 0;
    const passo = async () => {
      const agora = Date.now();
      const ligado = temInstrumento(m, v);
      // Ligado: 1 por segundo. Parado: sinal de vida a cada 3 s; sem relógio por perto, a cada 15 s.
      const intervalo = ligado ? 1000 : falhasSeguidas > 3 ? 15000 : 3000;
      if (agora - ultimoEnvio < intervalo - 50) return;
      ultimoEnvio = agora;
      try {
        const { enviados } = await ponte.enviarLeituras({ json: JSON.stringify(pacoteRelogio(m, v, lerCfg(), agora)) });
        falhasSeguidas = enviados > 0 ? 0 : falhasSeguidas + 1;
        if (enviados !== entregues) { entregues = enviados; ouvintesEnvio.forEach((f) => f(enviados)); }
      } catch {
        falhasSeguidas++;
      }
    };
    setInterval(() => { void passo(); }, 1000);
  })();
}
