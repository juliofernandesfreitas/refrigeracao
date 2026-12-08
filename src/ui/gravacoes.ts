/**
 * Liga a gravação automática aos instrumentos e guarda as gravações no celular.
 * Chaves novas: 'refrigeracao.gravacoes.v1' (lista), 'refrigeracao.gravacao.atual.v1' (a que está gravando,
 * para não perder nada se o app fechar) e 'refrigeracao.gravacao.ajustes.v1' (ligada ou não). Entram na cópia de dados.
 */
import { useEffect, useState } from 'preact/hooks';
import { Gravador, guardarGravacao, lerGravacao, lerListaGravacoes, type Gravacao } from '../core/gravacao';
import { INTERVALO_VERIFICACAO_S, verificarGravacao, type ContextoVerificacao, type Verificacao } from '../core/avisosGravacao';
import { ouvirManifold } from './ManifoldBluetooth';
import { ouvirVacuometro } from './VacuometroTesto';

export const CHAVE_GRAVACOES = 'refrigeracao.gravacoes.v1';
export const CHAVE_GRAVACAO_ATUAL = 'refrigeracao.gravacao.atual.v1';
export const CHAVE_AJUSTES_GRAVACAO = 'refrigeracao.gravacao.ajustes.v1';

/** De quanto em quanto tempo a gravação em andamento é copiada para o armazenamento. */
const SALVAR_ATUAL_MS = 15_000;

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}
function gravar(chave: string, valor: string): boolean {
  try { localStorage.setItem(chave, valor); return true; } catch { return false; }
}
function tirar(chave: string) {
  try { localStorage.removeItem(chave); } catch { /* sem armazenamento */ }
}

export function gravacaoAutomaticaLigada(): boolean {
  try { return (JSON.parse(ler(CHAVE_AJUSTES_GRAVACAO) ?? '{}') as { automatica?: boolean }).automatica !== false; } catch { return true; }
}

let lista: Gravacao[] = lerListaGravacoes(ler(CHAVE_GRAVACOES));
let atual: Gravacao | null = null;
let gravador: Gravador | null = null;
let salvouAtualEm = 0;
const ouvintes = new Set<() => void>();
/** Última bateria do vacuômetro (%), para o aviso de bateria fraca. */
let bateriaVacuometro: number | null = null;
/** Verificação de 5 minutos que acabou de sair e ainda não foi fechada na tela. */
let avisoNovo: Verificacao | null = null;
let contexto: (() => ContextoVerificacao) | null = null;

/** A cada 5 minutos de gravação, olha os últimos 5 minutos e aponta os possíveis problemas. */
function verificarSeHora(agora = Date.now()) {
  const g = gravador?.atual();
  if (!g || !contexto) return;
  const decorrido = (agora - g.inicio) / 1000;
  const ultima = g.avisos.at(-1)?.t ?? 0;
  if (decorrido - ultima < INTERVALO_VERIFICACAO_S) return;
  let v: Verificacao;
  try { v = verificarGravacao(g, decorrido, contexto(), bateriaVacuometro); } catch { v = { t: Math.round(decorrido), itens: [] }; }
  gravador!.anotarVerificacao(v);
  if (v.itens.length > 0) { avisoNovo = v; avisar(); }
}
const avisar = () => ouvintes.forEach((f) => f());

function salvarLista(nova: Gravacao[]) {
  lista = nova;
  // Se o armazenamento encher, as gravações mais antigas saem até caber.
  let l = nova;
  while (!gravar(CHAVE_GRAVACOES, JSON.stringify(l)) && l.length > 1) l = l.slice(0, -1);
  lista = l;
  avisar();
}

function salvarAtual(g: Gravacao | null, ja = false) {
  if (!g) { tirar(CHAVE_GRAVACAO_ATUAL); salvouAtualEm = 0; return; }
  const agora = Date.now();
  if (!ja && agora - salvouAtualEm < SALVAR_ATUAL_MS) return;
  salvouAtualEm = agora;
  gravar(CHAVE_GRAVACAO_ATUAL, JSON.stringify(g));
}

/** Começa a ouvir os instrumentos (uma vez, ao abrir o app). Funciona com qualquer tela aberta. */
export function iniciarGravacaoAutomatica(ctx: () => ContextoVerificacao): void {
  contexto = ctx;
  if (gravador) return;
  let aberta: Gravacao | null = null;
  try { aberta = lerGravacao(JSON.parse(ler(CHAVE_GRAVACAO_ATUAL) ?? 'null')); } catch { aberta = null; }
  gravador = new Gravador({
    aoMudar: (g) => {
      const comecou = !atual && !!g;
      atual = g ? { ...g, manifold: [...g.manifold], vacuometro: [...g.vacuometro] } : null;
      salvarAtual(atual, comecou);
      avisar();
    },
    aoFechar: (g) => salvarLista(guardarGravacao(lista, g)),
  }, aberta);
  atual = gravador.atual();
  ouvirManifold((s) => { if (gravacaoAutomaticaLigada()) gravador!.manifold(s); });
  ouvirVacuometro((s) => {
    if (s.leitura?.bateria != null) bateriaVacuometro = s.leitura.bateria;
    if (gravacaoAutomaticaLigada()) gravador!.vacuometro(s);
  });
  setInterval(() => { gravador!.tick(); verificarSeHora(); }, 10_000);
  // Se o app for para o fundo ou fechar, copia já o que está gravando.
  const guardarJa = () => salvarAtual(atual, true);
  window.addEventListener('pagehide', guardarJa);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarJa(); });
}

/** Salva agora a gravação em andamento (se o instrumento continuar ligado, começa outra na próxima leitura). */
export function salvarGravacaoAgora(): void { gravador?.fechar(); }

/** Encerra e salva; não grava mais até o instrumento ser desconectado e conectado de novo (ou Gravar de novo). */
export function encerrarGravacao(): void { gravador?.encerrar(); }

/** Volta a gravar depois de Encerrar, sem desconectar. */
export function gravarDeNovo(): void { gravador?.retomar(); }

export function ligarGravacaoAutomatica(ligada: boolean): void {
  gravar(CHAVE_AJUSTES_GRAVACAO, JSON.stringify({ automatica: ligada }));
  // Desligar no meio: guarda o que já foi gravado.
  if (!ligada) gravador?.fechar();
  avisar();
}

export function apagarGravacao(id: string): void { salvarLista(lista.filter((g) => g.id !== id)); }

export function anotarGravacao(id: string, obs: string): void {
  const g = lista.find((x) => x.id === id);
  if (g) salvarLista(guardarGravacao(lista, { ...g, obs }, Infinity));
}

/** Fecha o aviso que apareceu na tela (ele continua guardado na gravação). */
export function dispensarAviso(): void { avisoNovo = null; avisar(); }

/** Para testar a tela: roda a verificação agora, sem esperar os 5 minutos. */
export function verificarAgora(): void {
  const g = gravador?.atual();
  if (!g || !contexto) return;
  const decorrido = (Date.now() - g.inicio) / 1000;
  const v = verificarGravacao(g, decorrido, contexto(), bateriaVacuometro);
  gravador!.anotarVerificacao(v);
  avisoNovo = v;
  avisar();
}

export interface EstadoGravacoes { lista: Gravacao[]; atual: Gravacao | null; automatica: boolean; avisoNovo: Verificacao | null; pausado: boolean }

export function useGravacoes(): EstadoGravacoes {
  const pegar = (): EstadoGravacoes => ({ lista, atual, automatica: gravacaoAutomaticaLigada(), avisoNovo, pausado: gravador?.pausado() ?? false });
  const [e, setE] = useState(pegar);
  useEffect(() => {
    const f = () => setE(pegar());
    ouvintes.add(f);
    f();
    return () => { ouvintes.delete(f); };
  }, []);
  return e;
}

/** Só a gravação em andamento (para a barra dos instrumentos). */
export function useGravacaoAtual(): Gravacao | null {
  return useGravacoes().atual;
}
