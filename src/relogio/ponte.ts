/**
 * Ligação com o app do relógio pela ponte nativa "Relogio" (só no APK que tem a ponte).
 * Manda as leituras do manifold, do vacuômetro e do alicate a cada segundo enquanto algum estiver ligado,
 * e um sinal de vida a cada 3 s quando não, para o relógio saber que o celular está por perto.
 */
import type { PluginListenerHandle } from '@capacitor/core';
import type { SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import type { SituacaoAlicate } from '../bluetooth/alicateAoVivo';
import { SEM_ESTATISTICA, type Estatistica } from '../bluetooth/cms061';
import { ouvirSituacaoAlicate } from '../ui/AlicateBluetooth';
import { ouvirManifold } from '../ui/ManifoldBluetooth';
import { manterVivo } from '../ui/telaAcesa';
import { ouvirVacuometro } from '../ui/VacuometroTesto';
import type { EscolhaFluido } from '../core/fluidoManifold';
import { alicateDoPacote, pacoteRelogio, temInstrumento } from './pacote';
import { VigiaInstrumento, anotarQuedas, lerQuedasDoRelogio, type Queda } from './quedas';
import { ControleTestes, type EstadoTestesPacote } from './testes';

export interface RelogioVisto { id: string; nome: string; proximo: boolean }

export interface EstadoRelogio {
  /** Google Play Services com a Data Layer respondeu. */
  servicos: boolean;
  relogios: RelogioVisto[];
  /** Relógios ligados ao celular, com ou sem o app (versões antigas do APK não mandam). */
  ligados?: RelogioVisto[];
  versaoCodigo?: number;
  versaoNome?: string;
  /** Caminho pela internet por servidor nosso, para o relógio longe do celular (APKs antigos não têm). */
  proprio?: { par: boolean; emUso: boolean; erro?: string };
  erro?: string;
}

export interface Andamento { etapa: 'baixando' | 'enviando' | 'conectando' | 'instalando' | 'enviado' | 'erro'; fracao: number; mensagem: string }

interface PonteRelogio {
  estado(): Promise<EstadoRelogio>;
  /** ligado: há instrumento ou teste rodando (só então o celular abre conexão com o servidor). perto: quantos receberam pelo Bluetooth (APKs antigos não mandam). */
  enviarLeituras(o: { json: string; ligado: boolean }): Promise<{ enviados: number; perto?: number }>;
  atualizar(o: { url: string }): Promise<{ relogios: number }>;
  /** Depuração sem fio: pareia com o código de "Parear novo dispositivo" do relógio. */
  parear(o: { host: string; porta: number; codigo: string }): Promise<void>;
  /** Depuração sem fio: instala ou atualiza o app no relógio sem tocar nele. host/porta só se não achar sozinho. */
  instalarPorWifi(o: { url: string; host?: string; porta?: number }): Promise<void>;
  desconectarWifi(): Promise<void>;
  /** Só existe no APK que sabe receber os comandos do relógio; no antigo, a chamada é recusada. */
  recebeComandos(): Promise<void>;
  addListener(evento: 'andamento', f: (a: Andamento) => void): Promise<PluginListenerHandle>;
  /** Comando do relógio para os testes de campo (APKs antigos não mandam). */
  addListener(evento: 'comando', f: (c: { json: string }) => void): Promise<PluginListenerHandle>;
  /** Quedas de sinal que o relógio anotou. */
  addListener(evento: 'quedas', f: (c: { json: string }) => void): Promise<PluginListenerHandle>;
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
        recebeComandos: () => p.recebeComandos(),
        addListener: (evento: never, f: never) => p.addListener(evento, f),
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

const CHAVE_TESTES = 'refrigeracao.testes.v1';
const lerGuardado = () => { try { return localStorage.getItem(CHAVE_TESTES); } catch { return null; } };

let iniciada = false;

let lerTestes: (() => EstadoTestesPacote) | null = null;
/** Estado dos testes comandados pelo relógio, ou null onde não há a ponte com ele. */
export const testesDoRelogio = (): EstadoTestesPacote | null => lerTestes?.() ?? null;

/** Por quanto tempo o pacote confirma ao relógio as quedas recebidas (ele repete a cada 10 s o que faltar). */
const CONFIRMAR_MS = 30_000;

/** Chegou só pela internet (relógio longe do Bluetooth, com 4G ou Wi-Fi)? APK antigo sem "perto": Bluetooth. */
export const pelaInternet = (enviados: number, perto: number | undefined) => enviados > 0 && perto === 0;

/**
 * De quanto em quanto tempo mandar. Ligado: 1 por segundo pelo Bluetooth; pela internet a cada 2 s
 * (cada envio passa pelo Google e gasta dados móveis do relógio). Parado: sinal de vida a cada 3 s
 * (6 s pela internet); sem relógio nenhum, a cada 15 s.
 */
export function intervaloEnvio(ligado: boolean, internet: boolean, falhasSeguidas: number): number {
  if (falhasSeguidas > 3) return ligado ? 2000 : 15000;
  if (ligado) return internet ? 2000 : 1000;
  return internet ? 6000 : 3000;
}

/** Liga o envio ao relógio (uma vez por uso do app). lerCfg dá o gás e a altitude atuais do app. */
export function iniciarPonteRelogio(lerCfg: () => EscolhaFluido & { altitude: number }): void {
  if (iniciada) return;
  iniciada = true;
  void (async () => {
    const ponte = await ponteRelogio();
    if (!ponte) return;
    let m: SituacaoAoVivo | null = null;
    let v: SituacaoVacuometro | null = null;
    let a: SituacaoAlicate | null = null;
    let estatistica: Estatistica = SEM_ESTATISTICA;
    const testes = new ControleTestes((json) => localStorage.setItem(CHAVE_TESTES, json), lerGuardado());
    // APK antigo não ouve o relógio: sem o campo `testes`, o relógio pede para atualizar o app do celular.
    let comandos = false;
    ponte.recebeComandos().then(() => { comandos = true; lerTestes = () => testes.estado(Date.now()); }, () => undefined);
    const vigias = { manifold: new VigiaInstrumento('manifold'), vacuometro: new VigiaInstrumento('vacuometro'), alicate: new VigiaInstrumento('alicate') };
    let confirmar: { ids: string[]; ate: number } = { ids: [], ate: 0 };
    let ultimoEnvio = 0;
    let falhasSeguidas = 0;
    let internet = false;
    /** Envio em andamento (desde quando, ms): só um por vez, senão os atrasados chegam em fila e parecem ao vivo. */
    let enviandoDesde = 0;
    /** Chegou comando no meio de um envio: responde assim que ele terminar. */
    let responder = false;
    const passo = async () => {
      const agora = Date.now();
      testes.tique(agora);
      // Teste rodando segura o app vivo mesmo com o instrumento fora: senão o Android congela e o fim não sai.
      manterVivo('testes', testes.algumRodando());
      if (enviandoDesde && agora - enviandoDesde < 10_000) return;
      const ligado = temInstrumento(m, v, testes.algumRodando(), a);
      const intervalo = intervaloEnvio(ligado, internet, falhasSeguidas);
      if (agora - ultimoEnvio < intervalo - 50) return;
      ultimoEnvio = agora;
      enviandoDesde = agora;
      try {
        const pacote = pacoteRelogio(m, v, lerCfg(), agora, internet, comandos ? testes.estado(agora) : undefined, a ? alicateDoPacote(a, estatistica, agora) : undefined);
        if (agora < confirmar.ate) pacote.quedasRecebidas = confirmar.ids;
        const { enviados, perto } = await ponte.enviarLeituras({ json: JSON.stringify(pacote), ligado });
        falhasSeguidas = enviados > 0 ? 0 : falhasSeguidas + 1;
        internet = pelaInternet(enviados, perto);
        if (enviados !== entregues) { entregues = enviados; ouvintesEnvio.forEach((f) => f(enviados)); }
      } catch {
        falhasSeguidas++;
      } finally {
        enviandoDesde = 0;
        if (responder) { responder = false; ultimoEnvio = 0; void passo(); }
      }
    };
    // Cada leitura nova dispara o envio (o evento do Bluetooth não é adiado com a tela apagada, o temporizador do
    // WebView é); o temporizador de 1 s fica só para o sinal de vida quando nenhum instrumento está ligado.
    const anotar = (q: Queda | null) => { if (q) anotarQuedas([q]); };
    ouvirManifold((s) => { m = s; anotar(vigias.manifold.olhar(s)); testes.manifold(s, lerCfg()); void passo(); });
    ouvirVacuometro((s) => { v = s; anotar(vigias.vacuometro.olhar(s)); testes.vacuometro(s); void passo(); });
    // O alicate lê umas 5 vezes por segundo; o passo segura o envio em 1 por segundo, sempre com a última leitura.
    ouvirSituacaoAlicate((s, e, trocando) => { a = trocando ? { ...s, leitura: null } : s; estatistica = e; anotar(vigias.alicate.olhar(s)); void passo(); });
    // A resposta sai na hora: o relógio só mostra o teste andando depois dela.
    void ponte.addListener('comando', ({ json }) => { testes.receber(json, Date.now()); ultimoEnvio = 0; responder = enviandoDesde !== 0; void passo(); }).catch(() => undefined);
    void ponte.addListener('quedas', ({ json }) => {
      const q = lerQuedasDoRelogio(json);
      if (!q.length) return;
      anotarQuedas(q);
      confirmar = { ids: q.map((x) => x.id), ate: Date.now() + CONFIRMAR_MS };
    }).catch(() => undefined);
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
