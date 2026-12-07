/**
 * Relatos de problema ou ideia feitos de dentro do app. Ficam numa fila no celular (funciona sem internet) e saem
 * quando o técnico manda: compartilhar o texto estruturado ou abrir um chamado já preenchido no GitHub do projeto.
 * Chave nova; nenhuma chave antiga muda de formato.
 */
import { useEffect, useState } from 'preact/hooks';
import { VERSAO_ATUAL } from './novidades';

export const CHAVE_RELATOS = 'refrigeracao.relatos.v1';
/** Repositório que recebe os relatos (chamados novos já com título e texto preenchidos). */
export const REPOSITORIO = 'juliofernandesfreitas/refrigeracao';

export type TipoRelato = 'erro' | 'ideia';
export type SituacaoRelato = 'pendente' | 'enviado';

export const TIPOS_RELATO: { id: TipoRelato; nome: string; pergunta: string; dica: string }[] = [
  { id: 'erro', nome: 'Erro', pergunta: 'O que deu errado?', dica: 'O que você fez, o que esperava e o que aconteceu' },
  { id: 'ideia', nome: 'Ideia', pergunta: 'Qual é a ideia?', dica: 'O que ajudaria no seu dia a dia de campo' },
];

/** O que o app anexa sozinho, sem o técnico precisar escrever. */
export interface ContextoRelato {
  /** Versão do histórico de versões (0.1.N). */
  versao: string;
  /** Número da montagem do APK (versionCode); "web" fora do app Android. */
  build: string;
  plataforma: string;
  dispositivo: string;
  /** Última tela visitada antes de abrir Ajustes. */
  tela: string;
  idioma: string;
  /** Tamanho da janela do app (px). */
  janela: string;
  online: boolean;
}

export interface Relato {
  id: string;
  criado: string;
  atualizado: string;
  tipo: TipoRelato;
  texto: string;
  contexto: ContextoRelato;
  /** Captura de tela opcional (imagem JPEG em texto data:), já reduzida. */
  captura: string | null;
  situacao: SituacaoRelato;
  enviadoEm: string | null;
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');

function contexto(x: unknown): ContextoRelato {
  const c = objeto(x) ? x : {};
  return {
    versao: texto(c.versao), build: texto(c.build), plataforma: texto(c.plataforma), dispositivo: texto(c.dispositivo),
    tela: texto(c.tela), idioma: texto(c.idioma), janela: texto(c.janela), online: c.online === true,
  };
}

function relato(x: unknown): Relato | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id || (x.tipo !== 'erro' && x.tipo !== 'ideia')) return null;
  const criado = texto(x.criado);
  return {
    id: x.id, criado, atualizado: texto(x.atualizado) || criado, tipo: x.tipo, texto: texto(x.texto), contexto: contexto(x.contexto),
    captura: texto(x.captura).startsWith('data:image/') ? texto(x.captura) : null,
    situacao: x.situacao === 'enviado' ? 'enviado' : 'pendente', enviadoEm: texto(x.enviadoEm) || null,
  };
}

const maisNovoPrimeiro = (a: Relato, b: Relato) => (a.criado < b.criado ? 1 : a.criado > b.criado ? -1 : 0);

/** Lê a fila guardada; ignora o que não for um relato. */
export function lerRelatos(s: string | null): Relato[] {
  let x: unknown = null;
  try { x = s ? JSON.parse(s) : null; } catch { x = null; }
  return Array.isArray(x) ? x.map(relato).filter((r): r is Relato => r !== null).sort(maisNovoPrimeiro) : [];
}

export function guardarRelato(lista: readonly Relato[], r: Relato): Relato[] {
  return [r, ...lista.filter((x) => x.id !== r.id)].sort(maisNovoPrimeiro);
}

export function apagarRelato(lista: readonly Relato[], id: string): Relato[] {
  return lista.filter((x) => x.id !== id);
}

export function marcarEnviado(lista: readonly Relato[], id: string, agora: string): Relato[] {
  return lista.map((r) => (r.id === id ? { ...r, situacao: 'enviado' as const, enviadoEm: agora, atualizado: agora } : r));
}

export const pendentes = (lista: readonly Relato[]) => lista.filter((r) => r.situacao === 'pendente');

/** Junta duas filas (cópia de dados de outro celular): no mesmo relato fica a versão mais nova. */
export function mesclarRelatos(atual: readonly Relato[], vindos: readonly Relato[]): Relato[] {
  const m = new Map(atual.map((r) => [r.id, r]));
  for (const v of vindos) {
    const a = m.get(v.id);
    if (!a || v.atualizado > a.atualizado) m.set(v.id, v);
  }
  return [...m.values()].sort(maisNovoPrimeiro);
}

/** Junta as partes da tela com " › " (ex.: Diagnóstico › Resultado), pulando as vazias. */
export function descreverTela(...partes: (string | undefined | null | false)[]): string {
  return partes.filter((p): p is string => !!p).join(' › ');
}

/** "Android 14 · Pixel 7" a partir do texto que o WebView informa; sem isso, as primeiras letras dele. */
export function dispositivoDe(userAgent: string): string {
  const m = /Android ([\d.]+); ([^)]*?)(?: Build\/[^)]*)?\)/.exec(userAgent);
  if (m) return `Android ${m[1]} · ${m[2].trim()}`;
  return userAgent.slice(0, 80) || 'desconhecido';
}

export interface EntradaContexto {
  tela: string;
  userAgent: string;
  idioma: string;
  janela: string;
  online: boolean;
  nativo: boolean;
  /** Versão e build do APK, quando o app nativo informa. */
  apk?: { versao: string; build: string } | null;
}

/** Monta o contexto técnico (puro: quem chama entrega os dados do aparelho). */
export function montarContexto(e: EntradaContexto): ContextoRelato {
  return {
    versao: e.apk?.versao || VERSAO_ATUAL, build: e.apk?.build || 'web', plataforma: e.nativo ? 'App Android' : 'Navegador',
    dispositivo: dispositivoDe(e.userAgent), tela: e.tela, idioma: e.idioma, janela: e.janela, online: e.online,
  };
}

/** Lê o contexto do aparelho agora (versão do APK pelo plugin do app, quando existe). */
export async function contextoAtual(tela: string): Promise<ContextoRelato> {
  let nativo = false;
  let apk: EntradaContexto['apk'] = null;
  try {
    const { Capacitor } = await import('@capacitor/core');
    nativo = Capacitor.isNativePlatform();
    if (nativo) {
      const { App } = await import('@capacitor/app');
      const i = await App.getInfo();
      apk = { versao: i.version, build: i.build };
    }
  } catch { /* sem plugin: usa a versão do histórico */ }
  return montarContexto({
    tela, userAgent: navigator.userAgent, idioma: navigator.language, janela: `${window.innerWidth}×${window.innerHeight}`,
    online: navigator.onLine, nativo, apk,
  });
}

const RESUMO_MAX = 70;

/** Primeira linha do texto, cortada; é o título do chamado. */
export function resumoDoRelato(r: Pick<Relato, 'texto'>): string {
  const linha = r.texto.trim().split('\n')[0].trim();
  return linha.length > RESUMO_MAX ? `${linha.slice(0, RESUMO_MAX - 1).trimEnd()}…` : linha || 'Sem descrição';
}

export const tituloDoRelato = (r: Pick<Relato, 'tipo' | 'texto'>) => `[${r.tipo === 'erro' ? 'Erro' : 'Ideia'}] ${resumoDoRelato(r)}`;

function dataLonga(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
}

/** Texto estruturado, pronto para colar num chamado ou mandar por mensagem. */
export function textoDoRelato(r: Relato): string {
  const c = r.contexto;
  return [
    `## ${r.tipo === 'erro' ? 'Erro' : 'Ideia'}`,
    '',
    r.texto.trim(),
    '',
    '---',
    '**Dados do aparelho (anexados pelo app)**',
    `- Versão do app: ${c.versao}${c.build && c.build !== 'web' ? ` (build ${c.build})` : ''}`,
    `- Plataforma: ${c.plataforma}`,
    `- Dispositivo: ${c.dispositivo}`,
    `- Tela anterior: ${c.tela || 'não informada'}`,
    `- Janela: ${c.janela} · idioma ${c.idioma || '—'} · ${c.online ? 'com internet' : 'sem internet'}`,
    `- Enviado em: ${dataLonga(r.criado)}`,
    `- Captura de tela: ${r.captura ? 'anexada' : 'sem captura'}`,
  ].join('\n');
}

const LIMITE_URL = 6000;

/** Endereço que abre um chamado novo no GitHub do projeto, com título, texto e etiqueta já preenchidos. */
export function enderecoDoChamado(r: Relato, repositorio = REPOSITORIO): string {
  let corpo = textoDoRelato(r);
  if (corpo.length > LIMITE_URL) corpo = `${corpo.slice(0, LIMITE_URL)}\n\n(texto cortado: o relato completo está no app)`;
  const q = new URLSearchParams({ title: tituloDoRelato(r), body: corpo, labels: r.tipo === 'erro' ? 'bug' : 'enhancement' });
  return `https://github.com/${repositorio}/issues/new?${q.toString()}`;
}

/** Cópia em JSON da fila inteira, para o desenvolvimento ler de uma vez (sem as capturas, que são pesadas). */
export function filaEmJson(lista: readonly Relato[]): string {
  return JSON.stringify(lista.map(({ captura, ...resto }) => ({ ...resto, comCaptura: captura !== null })), null, 2);
}

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}

/** Fila de relatos guardada no celular. */
export function useRelatos(): [Relato[], (f: (l: Relato[]) => Relato[]) => void] {
  const [l, setL] = useState<Relato[]>(() => lerRelatos(ler(CHAVE_RELATOS)));
  const [mudou, setMudou] = useState(false);
  useEffect(() => {
    if (!mudou) return;
    try { localStorage.setItem(CHAVE_RELATOS, JSON.stringify(l)); } catch { /* cheio ou sem armazenamento: vale até fechar */ }
  }, [l]);
  return [l, (f) => { setMudou(true); setL(f); }];
}
