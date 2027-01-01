/** Ponte com a parte nativa do Lab. Fora do APK, usa a imitação posta pelos testes (window.__labFalso) ou avisa que não há aparelho. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { LeituraBat } from './bateria';

export interface Bruto { ok: boolean; valor?: unknown; un?: string; n?: number; intervaloMs?: number | null; motivo?: string; [k: string]: unknown }
export type Info = Record<string, unknown> & { escalaLetra?: number; taxaHz?: number; navegacao?: string; telaDividida?: boolean; temaEscuro?: boolean };
export interface NaPasta { uri: string; nome: string; bytes: number; quando: number }
export interface Arquivo { uri: string; onde: string; mime: string }
interface Aparelho { info(): Promise<Info>; barras(o: { fundoEscuro: boolean }): Promise<void>; letraDaPagina(o: { porcento: number }): Promise<void>; orientar(o: { modo: 'retrato' | 'paisagem' | 'livre' }): Promise<void>; telaAcesa(o: { ligar: boolean }): Promise<void> }
interface Metricas { sondar(o: { segundos: number }): Promise<Record<string, Bruto>>; rastro(o: { segundos: number }): Promise<Bruto>; /** Leitura leve, para o teste longo. */ bateria(): Promise<LeituraBat> }
interface Relatorio { salvar(o: { nome: string; mime: string; texto: string }): Promise<Arquivo>; foto(o: { nome: string }): Promise<Arquivo>; compartilhar(o: { uris: string[]; mime?: string }): Promise<void>; /** Arquivos que o próprio Lab criou na pasta dele. */ listar(): Promise<{ arquivos: NaPasta[] }>; apagar(o: { uris: string[] }): Promise<{ apagados: string[]; falhas: { uri: string; motivo: string }[] }> }

export interface SerieBruta { id: string; un: string; conf: string; t: number[]; v: (number | null)[]; perdidas?: number; dentro?: number }
export interface Entrega { de: string; ate: string; falhas: Record<string, string>; pedidos: number; respostas: number; fontes: SerieBruta[] }
interface Ensaio {
  preparar(o: { nivel: string; segundos: number }): Promise<void>; comecar(): Promise<{ de: string }>; terminar(o: { ensaio: string; sessao: number; trecho: string }): Promise<Entrega>; cancelar(): Promise<void>;
  gesto(o: { x: number; y: number; x2?: number; y2?: number; ms?: number }): Promise<{ de: string; ate: string }>; guarda(o: { ligar: boolean }): Promise<void>; brilho(o: { valor: number }): Promise<void>;
  lerCodigo(o: { x: number; y: number; l: number; a: number; bits: number; vezes: number; pausaMs: number }): Promise<{ leituras: { pediu: string; t: string; codigo?: number; erro?: unknown }[] }>;
  gravar(o: { ensaio: string; nome: string; texto: string; somar?: boolean }): Promise<void>; ler(o: { ensaio: string; nome: string }): Promise<{ texto: string | null }>; listar(): Promise<{ ensaios: string[] }>; apagar(o: { ensaio: string }): Promise<void>;
  anexar(o: { ensaio: string; sessao: number; trecho: string; de: string; ate: string; fontes: SerieBruta[] }): Promise<void>; exportarBruto(o: { ensaio: string; nome: string }): Promise<Arquivo>;
}

const falso = (window as { __labFalso?: { Aparelho: Aparelho; Metricas: Metricas; Relatorio: Relatorio; Ensaio?: Ensaio } }).__labFalso;
export const nativo = Capacitor.isNativePlatform();
const sem = <T extends object>() => new Proxy({} as T, { get: (_, k) => (k === 'then' ? undefined : () => Promise.reject(new Error('Só funciona no APK instalado'))) });
// O Proxy do Capacitor responde a `then`; por isso os plugins nunca são devolvidos por uma função assíncrona.
export const aparelho: Aparelho = falso?.Aparelho ?? (nativo ? registerPlugin<Aparelho>('Aparelho') : sem());
export const metricas: Metricas = falso?.Metricas ?? (nativo ? registerPlugin<Metricas>('Metricas') : sem());
export const relatorio: Relatorio = falso?.Relatorio ?? (nativo ? registerPlugin<Relatorio>('Relatorio') : sem());
export const ensaio: Ensaio = falso?.Ensaio ?? (nativo ? registerPlugin<Ensaio>('Ensaio') : sem());
export const msg = (e: unknown) => (e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));
