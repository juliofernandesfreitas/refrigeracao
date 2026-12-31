/** Peças de tela e gravação usadas por todas as páginas do Lab. */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { ETIQ, type Etiqueta } from './metricas';
import { msg, relatorio, type Arquivo } from './ponte';
import type { Relatorio } from './relatorio';

/* ---------- Guardado no próprio Lab ---------- */
export const le = <T,>(k: string, v: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return v; } };
export const grava = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vale até fechar */ } };
export const K = { notas: 'lab.notas.v1', arquivos: 'lab.arquivos.v1', painel: 'lab.painel.v1' };

/* ---------- Relatórios ---------- */
export const carimbo = () => new Date().toLocaleString('sv').replace(/[: ]/g, '-');
export async function salvar(tipo: string, r: Relatorio, texto: string): Promise<Arquivo[]> {
  const b = `lab-${tipo}-${carimbo()}`;
  const a = [await relatorio.salvar({ nome: `${b}.json`, mime: 'application/json', texto: JSON.stringify(r, null, 1) }), await relatorio.salvar({ nome: `${b}.txt`, mime: 'text/plain', texto })];
  grava(K.arquivos, [{ tipo, quando: r.quando, arquivos: a }, ...le<Guardado[]>(K.arquivos, [])].slice(0, 20));
  return a;
}
export interface Guardado { tipo: string; quando: string; arquivos: Arquivo[] }

/** Salva em Downloads e, se pedido, abre o envio do Android. Todo erro aparece na tela. */
export function Exportar({ tipo, faz }: { tipo: string; faz: () => [Relatorio, string] }) {
  const [s, setS] = useState(''), [ocupado, setO] = useState(false);
  const vai = async (enviar: boolean) => {
    setO(true); setS('');
    try { const [r, t] = faz(), a = await salvar(tipo, r, t); setS(`Salvo em ${a[0].onde}`); if (enviar) await relatorio.compartilhar({ uris: a.map((x) => x.uri) }); } catch (e) { setS(msg(e)); }
    setO(false);
  };
  const copia = async () => { const [, t] = faz(); try { await navigator.clipboard.writeText(t); setS('Resumo copiado'); } catch { setS('O Android não deixou copiar. Use Salvar.'); } };
  return <div class="lab-exp"><button class="lab-forte" disabled={ocupado} onClick={() => vai(true)}>Salvar e enviar</button><button disabled={ocupado} onClick={() => vai(false)}>Só salvar</button><button onClick={copia}>Copiar resumo</button>{s && <p role="status">{s}</p>}</div>;
}

/* ---------- Peças ---------- */
export const Pagina = ({ titulo, voltar, children }: { titulo: string; voltar?: () => void; children: ComponentChildren }) => (
  <main class="lab-pg"><header>{voltar && <button class="lab-volta" onClick={voltar} aria-label="Voltar"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg></button>}<h1>{titulo}</h1></header>{children}</main>
);
export const Escolha = <T extends string | number>({ nome, ops, v, muda: m }: { nome: string; ops: [T, string][]; v: T; muda: (v: T) => void }) => <div class="lab-esc" role="group" aria-label={nome}><span>{nome}</span><div>{ops.map(([k, n]) => <button aria-pressed={k === v} onClick={() => m(k)}>{n}</button>)}</div></div>;
export const Selo = ({ e }: { e: Etiqueta }) => <span class={`lab-selo e-${e}`}>{ETIQ[e][0]}</span>;

