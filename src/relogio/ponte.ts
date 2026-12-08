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
  /** Relógios ligados ao celular, com ou sem o app (versões antigas do APK não mandam). */
  ligados?: RelogioVisto[];
  versaoCodigo?: number;
  versaoNome?: string;
  erro?: string;
}

export interface Andamento { etapa: 'baixando' | 'enviando' | 'conectando' | 'instalando' | 'enviado' | 'erro'; fracao: number; mensagem: string }

interface PonteRelogio {
  estado(): Promise<EstadoRelogio>;
  enviarLeituras(o: { json: string }): Promise<{ enviados: number }>;
  atualizar(o: { url: string }): Promise<{ relogios: number }>;
  /** Depuração sem fio: pareia com o código de "Parear novo dispositivo" do relógio. */
  parear(o: { host: string; porta: number; codigo: string }): Promise<void>;
  /** Depuração sem fio: instala ou atualiza o app no relógio sem tocar nele. host/porta só se não achar sozinho. */
  instalarPorWifi(o: { url: string; host?: string; porta?: number }): Promise<void>;
  desconectarWifi(): Promise<void>;
  addListener(evento: 'andamento', f: (a: Andamento) => void): Promise<PluginListenerHandle>;
}

let ponteCache: Promise<PonteRelogio | null> | null = null;

/** A ponte nativa, ou null no navegador e em APK antigo (sem a ponte). */
export function ponteRelogio(): Promise<PonteRelogio | null> {
  ponteCache ??= (async () => {
    try {
      const { Capacitor, registerPlugin } = await import('@capacitor/core');
      if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('Relogio')) return null;
      // O plugin do Capacitor é um Proxy que responde a QUALQUER nome, até `then`: devolvido direto de uma
      // função async, o JavaScript acha que é uma promessa e espera para sempre. Por isso vai embrulhado.
      const p = registerPlugin<PonteRelogio>('Relogio');
      const ponte: PonteRelogio = {
        estado: () => p.estado(),
        enviarLeituras: (o) => p.enviarLeituras(o),
        atualizar: (o) => p.atualizar(o),
        parear: (o) => p.parear(o),
        instalarPorWifi: (o) => p.instalarPorWifi(o),
        desconectarWifi: () => p.desconectarWifi(),
        addListener: (evento, f) => p.addListener(evento, f),
      };
      return ponte;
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

/** Lê "192.168.0.10:37123" (com ou sem espaços). */
export function lerEndereco(texto: string): { host: string; porta: number } | null {
  // Teclado em português costuma pôr vírgula no lugar do ponto, e nem todo teclado tem ":":
  // aceita "192,168,0,15:37123" e "192.168.0.15 37123".
  const t = texto.replace(/,/g, '.').replace(/[\u00a0;]/g, ' ');
  const m = /^\s*(\d{1,3}(?:\.\d{1,3}){3}|\[[0-9a-f:]+\])\s*(?::|\s)\s*(\d{2,5})\s*$/i.exec(t);
  if (!m) return null;
  const porta = Number(m[2]);
  if (porta < 1 || porta > 65535) return null;
  if (!m[1].startsWith('[') && m[1].split('.').some((n) => Number(n) > 255)) return null;
  return { host: m[1].replace(/^\[|\]$/g, ''), porta };
}

/** Código de pareamento do relógio: 6 dígitos. */
export const codigoValido = (c: string) => /^\d{6}$/.test(c.trim());
