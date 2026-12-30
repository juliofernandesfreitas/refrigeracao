/** Ponte com a parte nativa do Lab. Fora do APK, usa a imitação posta pelos testes (window.__labFalso) ou avisa que não há aparelho. */
import { Capacitor, registerPlugin } from '@capacitor/core';

export interface Bruto { ok: boolean; valor?: unknown; un?: string; n?: number; intervaloMs?: number | null; motivo?: string; [k: string]: unknown }
export type Info = Record<string, unknown> & { escalaLetra?: number; taxaHz?: number; navegacao?: string; telaDividida?: boolean; temaEscuro?: boolean };
export interface Arquivo { uri: string; onde: string; mime: string }
interface Aparelho { info(): Promise<Info>; barras(o: { fundoEscuro: boolean }): Promise<void>; orientar(o: { modo: 'retrato' | 'paisagem' | 'livre' }): Promise<void>; telaAcesa(o: { ligar: boolean }): Promise<void> }
interface Metricas { sondar(o: { segundos: number }): Promise<Record<string, Bruto>>; rastro(o: { segundos: number }): Promise<Bruto> }
interface Relatorio { salvar(o: { nome: string; mime: string; texto: string }): Promise<Arquivo>; foto(o: { nome: string }): Promise<Arquivo>; compartilhar(o: { uris: string[]; mime?: string }): Promise<void> }

const falso = (window as { __labFalso?: { Aparelho: Aparelho; Metricas: Metricas; Relatorio: Relatorio } }).__labFalso;
export const nativo = Capacitor.isNativePlatform();
const sem = <T extends object>() => new Proxy({} as T, { get: (_, k) => (k === 'then' ? undefined : () => Promise.reject(new Error('Só funciona no APK instalado'))) });
// O Proxy do Capacitor responde a `then`; por isso os plugins nunca são devolvidos por uma função assíncrona.
export const aparelho: Aparelho = falso?.Aparelho ?? (nativo ? registerPlugin<Aparelho>('Aparelho') : sem());
export const metricas: Metricas = falso?.Metricas ?? (nativo ? registerPlugin<Metricas>('Metricas') : sem());
export const relatorio: Relatorio = falso?.Relatorio ?? (nativo ? registerPlugin<Relatorio>('Relatorio') : sem());
export const msg = (e: unknown) => (e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));
