/**
 * O aplicativo oficial dentro do Lab: a mesma montagem do APK, com as telas e os estilos reais, numa moldura própria.
 * Usa os instrumentos de teste do próprio app. Sem Bluetooth, sem internet e sem acesso ao Refrigeração instalado no celular:
 * o Lab é outro aplicativo, com outra pasta de dados, e não pede essas permissões.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useEstado } from '../../prototipo/src/base';
import type { Identidade } from '../../prototipo/src/quatro';
import { aparelho } from './ponte';

/** Os 11 temas de sempre. `luz`: obedece à escolha de claro ou escuro do Lab; os outros têm aparência fixa. */
export const TEMAS = [
  ['auto', 'Automático', false], ['claro', 'Claro', false], ['escuro', 'Escuro AMOLED', false], ['clean', 'Clean', false], ['clean-escuro', 'Clean escuro', false], ['futuro', 'Futuro Neon', false],
  ['new', 'New', false], ['manifold', 'Manifold', true], ['hud-ciclo', 'Circuito', true], ['hud-arco', 'Telemetria', true], ['hud-painel', 'Cabine', true],
] as const;
export const MODOS_REAIS = [['a1', 'inst', 'Instrumentação, analógico'], ['a2', 'inst', 'Instrumentação, digital'], ['c2', 'sup', 'Supervisório, avançado'], ['c1', 'sup', 'Supervisório, clássico'], ['d', 'aten', 'Atendimento'], ['e', 'eng', 'Engenharia'], ['i2', 'foco', 'Foco, grande'], ['i1', 'foco', 'Foco, mínimo'], ['h', 'sup', 'Supervisório, 3D']] as const;
export interface Alvo { tema: string; modo?: string; versao?: string; identidade?: Identidade }

const P = 'refrigeracao.', CHAVES = ['tema.v1', 'manifold-luz.v1', 'hud-luz.v1', 'modos.v1', 'modoTesteInstrumentos', 'manifold.v1', 'config.v1', 'andamento.v1'].map((k) => P + k);
/** O que a pessoa deixou no uso livre: volta ao lugar quando a tela preparada é fechada. */
let guardado: Record<string, string | null> | null = null, volta = 0;
const poe = (k: string, v: unknown) => localStorage.setItem(P + k, typeof v === 'string' ? v : JSON.stringify(v));
/** Mesmas condições para todos: câmara de resfriados, R-404A e as quatro temperaturas que o manifold de teste não manda. */
export function preparaOficial(a: Alvo, luz: 'claro' | 'escuro') {
  clearTimeout(volta); guardado ??= Object.fromEntries(CHAVES.map((k) => [k, localStorage.getItem(k)]));
  poe('tema.v1', a.tema); poe('manifold-luz.v1', luz); poe('hud-luz.v1', luz); instrumentos();
  poe('modos.v1', a.modo ? { modo: a.modo, versao: { [a.modo]: a.versao }, identidade: a.identidade ?? 'uni', movimento: 'economico' } : {});
  poe('config.v1', { fluido: 'R404A', perfil: 'camara_resfriados', compressor: 'hermetico_refrig' });
  poe('andamento.v1', { leituras: { tSaidaEvap: '3', tDescarga: '92', tArRetorno: '4', tArCondensador: '28' }, estatica: { pressao: '', temperatura: '' }, atendimentoId: null });
}
function devolve() { const g = guardado; if (!g) return; guardado = null; for (const [k, v] of Object.entries(g)) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
/** Manifold de teste ligado e já escolhido: conecta sozinho ao abrir. */
export function instrumentos() { poe('modoTesteInstrumentos', '1'); poe('manifold.v1', 'C7:EA:11:28:8D:29'); }

/** A gravação em andamento continuaria de uma tela para a outra e daria mais trabalho às últimas. As já encerradas não são tocadas. */
async function semGravacaoAberta(): Promise<void> {
  const nome = 'refrigeracao-gravacoes'; if (!(await indexedDB.databases()).some((d) => d.name === nome)) return;
  await new Promise<void>((ok) => { const q = indexedDB.open(nome); q.onerror = q.onblocked = () => ok(); q.onsuccess = () => { const b = q.result, l = 'atual'; if (!b.objectStoreNames.contains(l)) { b.close(); ok(); return; } const t = b.transaction(l, 'readwrite'); t.objectStore(l).clear(); t.oncomplete = t.onerror = () => { b.close(); ok(); }; }; });
}

type JanelaDoApp = Window & typeof globalThis & { __voltar?: () => void };
export const moldura = (palco: Element | null | undefined) => palco?.querySelector<HTMLIFrameElement>('iframe.of-app') ?? null;
export const janelaDoApp = (palco: Element | null | undefined) => (moldura(palco)?.contentWindow ?? null) as JanelaDoApp | null;
/** Onde procurar os elementos de uma cena: a própria página, ou o documento do aplicativo e a tela isolada dos modos. */
export function raizes(palco: Element): (Element | Document | ShadowRoot)[] {
  const d = janelaDoApp(palco)?.document; if (!d) return [palco];
  // No tema Modos, a tela inicial e as duas pontas da moldura das outras telas são isoladas.
  return [...[...d.querySelectorAll('.modos-tela,.moldura')].map((e) => e.shadowRoot).filter((s) => s !== null), d];
}
export const acha = (palco: Element, sel: string): HTMLElement | null => { for (const r of raizes(palco)) { const l = [...r.querySelectorAll<HTMLElement>(sel)], e = l.find((x) => x.getClientRects().length) ?? l[0]; if (e) return e; } return null; };
/** Quanto a moldura está deslocada dentro da página: os toques são dados em coordenadas do Lab. */
export const desvio = (palco: Element, e: Element) => { const m = moldura(palco); if (!m || e.ownerDocument === document) return { x: 0, y: 0 }; const r = m.getBoundingClientRect(); return { x: r.left, y: r.top }; };

/** Funções que a conferência abre nos modos: uma de cada tipo de tela. */
export const FUNCOES = ['Leituras digitadas', 'Resultado do diagnóstico', 'Vacuômetro', 'Alicate amperímetro', 'Gráfico', 'Instrumentos', 'Mais leituras', 'Equalizar', 'Pressão e temperatura', 'Ficha do fluido', 'Compressores', 'Controladores', 'Carga térmica', 'Agenda', 'Atendimentos', 'Equipamentos', 'Salvar atendimento', 'Aparência', 'Dados e exportação', 'Todos os ajustes'];
/** Abre uma função pela busca do próprio modo, de qualquer tela. Devolve falso quando não a encontra. */
export async function abrirFuncao(palco: Element, nome: string, pausa: (ms: number) => Promise<void>): Promise<boolean> {
  const todos = (sel: string) => raizes(palco).flatMap((r) => [...r.querySelectorAll<HTMLElement>(sel)]), busca = () => acha(palco, '.a-bt') ?? acha(palco, '.d-centro1') ?? acha(palco, '.e-busca') ?? todos('.nv2 button,.c-rail button').find((x) => /Funções/.test(x.textContent ?? '')) ?? todos('.i-pe button,.i2-pe button,.h-pe button,.h-pn button').find((x) => /funções/i.test((x.textContent ?? '') + (x.getAttribute('aria-label') ?? ''))) ?? null;
  for (let k = 0; k < 5 && !busca(); k++) { acha(palco, '.cb-volta')?.click(); await pausa(260); }
  busca()?.click();
  for (let k = 0; k < 30; k++) { await pausa(50); const x = todos('.fo-item').find((e) => e.textContent === nome); if (x) { x.click(); await pausa(480); return true; } }
  return false;
}
/** Sobra do tema antigo dentro de um modo: tem de ser sempre nenhuma. */
export const sobraDoAntigo = (palco: Element): string | null => { const d = janelaDoApp(palco)?.document; if (!d) return null; if (d.documentElement.dataset.visual !== 'modos') return `tema ${d.documentElement.dataset.visual}`; const e = d.querySelector('[class^="mf-"],[class*=" mf-"]'); return e ? `peça ${e.getAttribute('class')}` : null; };

/** O app guarda as leituras do manifold assim que elas chegam: é o sinal de que está ao vivo, em qualquer tema. */
export function aoVivo(palco: Element | null): boolean {
  const d = janelaDoApp(palco)?.document; if (!d?.querySelector('.nav-inferior,.mf-nav,.modos-tela')) return false;
  if (d.querySelector('.modos-tela') && !d.querySelector('.modos-tela')?.shadowRoot?.querySelector('.p')) return false;
  try { return !!(JSON.parse(localStorage.getItem(`${P}andamento.v1`) ?? '{}') as { leituras?: { pBaixa?: string } }).leituras?.pBaixa; } catch { return false; }
}

/**
 * Voltar do Android dentro do aplicativo: fecha o que estiver aberto, como no celular. Devolve falso quando o app já avisou
 * "Pressione voltar novamente para sair": aí é o Lab que sai da tela, sem a pergunta de encerramento.
 */
export function voltarNoApp(palco: Element | null | undefined): boolean { const w = janelaDoApp(palco); if (!w?.__voltar || w.document.querySelector('.aviso-saida')) return false; w.__voltar(); return true; }
(window as { __labAppSair?: () => void }).__labAppSair = () => dispatchEvent(new Event('lab:appsaiu'));

/** `alvo` vazio é o uso livre: abre como a pessoa deixou. A letra vai pelo aumento do WebView, igual ao aplicativo instalado. */
export function Oficial({ alvo }: { alvo?: Alvo }) {
  const e = useEstado(), chave = alvo ? `${JSON.stringify(alvo)}${e.luz}` : 'livre', feito = useRef(''), [limpa, setLimpa] = useState('');
  if (feito.current !== chave) { feito.current = chave; if (alvo) preparaOficial(alvo, e.luz); else instrumentos(); }
  useEffect(() => { let vale = true; (alvo ? semGravacaoAberta().catch(() => {}) : Promise.resolve()).then(() => { if (vale) setLimpa(chave); }); return () => { vale = false; }; }, [chave]);
  useEffect(() => { aparelho.letraDaPagina({ porcento: Math.round(e.zoom * 100) }).catch(() => {}); return () => { aparelho.letraDaPagina({ porcento: 100 }).catch(() => {}); }; }, [e.zoom]);
  // Espera a moldura sair: o app grava o que está na tela até o último instante.
  useEffect(() => () => { volta = window.setTimeout(devolve, 60); }, []);
  const f = useRef<HTMLIFrameElement>(null), cor = () => { const d = f.current?.contentDocument; if (d?.body && f.current?.parentElement) f.current.parentElement.style.background = getComputedStyle(d.body).backgroundColor; };
  return <div class="of">{limpa === chave && <iframe key={chave} ref={f} class="of-app" src="app/index.html" title="Aplicativo Refrigeração, com instrumentos de teste" onLoad={() => { cor(); setTimeout(cor, 800); }} />}</div>;
}
