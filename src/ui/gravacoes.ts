/**
 * Liga a gravação automática aos instrumentos e guarda as gravações no celular (IndexedDB, ver gravacoesBanco.ts).
 * 'refrigeracao.gravacao.ajustes.v1' (ligada ou não) fica no localStorage e entra na cópia de dados.
 * As gravações em si são grandes (uma leitura por segundo) e não entram na cópia de dados.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Gravador, guardarGravacao, type Gravacao, type LeituraManifoldGravada, type LeituraVacuometroGravada, type SituacaoInstrumento } from '../core/gravacao';
import { INTERVALO_VERIFICACAO_S, verificarGravacao, type ContextoVerificacao, type Verificacao } from '../core/avisosGravacao';
import { leiturasDeFora } from '../bluetooth/origem';
import { ouvirManifold } from './ManifoldBluetooth';
import { ouvirVacuometro } from './VacuometroTesto';
import { ouvirSituacaoAlicate } from './AlicateBluetooth';
import { correnteParaGravacao } from '../bluetooth/cms061';
import { abrirBanco, type Banco } from './gravacoesBanco';

export const CHAVE_AJUSTES_GRAVACAO = 'refrigeracao.gravacao.ajustes.v1';

/** De quanto em quanto tempo a gravação em andamento é copiada para o banco (para não perder nada se o app fechar). */
const SALVAR_ATUAL_MS = 10_000;

export function gravacaoAutomaticaLigada(): boolean {
  try { return (JSON.parse(localStorage.getItem(CHAVE_AJUSTES_GRAVACAO) ?? '{}') as { automatica?: boolean }).automatica !== false; } catch { return true; }
}

let lista: Gravacao[] = [];
/** Carregou a lista do banco (a tela mostra "carregando" antes). */
let carregada = false;
let atual: Gravacao | null = null;
let gravador: Gravador | null = null;
let banco: Banco | null = null;
let salvouAtualEm = 0;
/** Fila: as escritas no banco saem uma depois da outra, na ordem em que foram pedidas. */
let fila: Promise<unknown> = Promise.resolve();
const noBanco = (f: (b: Banco) => Promise<unknown>) => { fila = fila.then(() => (banco ? f(banco) : undefined)).catch(() => undefined); };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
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

function salvarAtual(g: Gravacao | null, ja = false) {
  if (!g) { salvouAtualEm = 0; noBanco((b) => b.gravarAtual(null)); return; }
  const agora = Date.now();
  if (!ja && agora - salvouAtualEm < SALVAR_ATUAL_MS) return;
  salvouAtualEm = agora;
  noBanco((b) => b.gravarAtual(g));
}

/** Começa a ouvir os instrumentos (uma vez, ao abrir o app). Funciona com qualquer tela aberta. */
export function iniciarGravacaoAutomatica(ctx: () => ContextoVerificacao, bancoPronto: Promise<Banco> = abrirBanco()): void {
  contexto = ctx;
  if (gravador) return;
  gravador = new Gravador({
    deOutroCelular: leiturasDeFora,
    aoMudar: (g) => {
      const comecou = !atual && !!g;
      // Cópia rasa das séries: a tela compara pela identidade para saber se mudou.
      atual = g ? { ...g, manifold: [...g.manifold], vacuometro: [...g.vacuometro], ...(g.alicate && { alicate: [...g.alicate] }), avisos: [...g.avisos], camara: [...g.camara] } : null;
      salvarAtual(atual, comecou);
      avisar();
    },
    aoFechar: (g) => {
      lista = guardarGravacao(lista, g);
      noBanco((b) => b.gravar(g));
      avisar();
    },
  });
  ouvirManifold((s) => { if (gravacaoAutomaticaLigada()) { const c = contexto?.(); gravador!.manifold(s, c?.fluidoManual ? c.fluido : null); } });
  ouvirVacuometro((s) => {
    if (s.leitura?.bateria != null) bateriaVacuometro = s.leitura.bateria;
    if (gravacaoAutomaticaLigada()) gravador!.vacuometro(s);
  });
  ouvirSituacaoAlicate((s, _, trocando) => {
    if (!gravacaoAutomaticaLigada()) return;
    const corrente = !trocando && s.leitura ? correnteParaGravacao(s.leitura) : null;
    gravador!.alicate({ estado: s.estado, reconectando: s.reconectando, leitura: corrente === null ? null : { corrente } });
  });
  setInterval(() => { gravador!.tick(); verificarSeHora(); }, 10_000);
  // Se o app for para o fundo ou fechar, copia já o que está gravando.
  const guardarJa = () => salvarAtual(atual, true);
  window.addEventListener('pagehide', guardarJa);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarJa(); });
  // Abre o banco e traz a lista e a gravação que ficou aberta quando o app fechou.
  void bancoPronto.then(async (b) => {
    banco = b;
    try {
      const guardadas = await b.listar();
      // O que fechou enquanto o banco abria já está em `lista`.
      lista = guardadas.reduce((l, g) => (l.some((x) => x.id === g.id) ? l : [...l, g]), lista).sort((x, y) => y.inicio - x.inicio);
      for (const g of lista) if (!guardadas.some((x) => x.id === g.id)) noBanco((bb) => bb.gravar(g));
      const aberta = await b.lerAtual();
      if (aberta && !gravador!.atual()) { gravador!.retomarAberta(aberta); atual = gravador!.atual(); }
    } catch { /* sem o que estava guardado */ }
    carregada = true;
    avisar();
  }).catch(() => { carregada = true; avisar(); });
}

/** Salva agora a gravação em andamento (se o instrumento continuar ligado, começa outra na próxima leitura). */
export function salvarGravacaoAgora(): void { gravador?.fechar(); }

/** Encerra e salva; não grava mais até o instrumento ser desconectado e conectado de novo (ou Gravar de novo). */
export function encerrarGravacao(): void { gravador?.encerrar(); }

/** Volta a gravar depois de Encerrar, sem desconectar. */
export function gravarDeNovo(): void { gravador?.retomar(); }

export function ligarGravacaoAutomatica(ligada: boolean): void {
  try { localStorage.setItem(CHAVE_AJUSTES_GRAVACAO, JSON.stringify({ automatica: ligada })); } catch { /* sem espaço */ }
  // Desligar no meio: guarda o que já foi gravado.
  if (!ligada) gravador?.fechar();
  avisar();
}

export function apagarGravacao(id: string): void {
  lista = lista.filter((g) => g.id !== id);
  noBanco((b) => b.apagar(id));
  avisar();
}

export function anotarGravacao(id: string, obs: string): void {
  const g = lista.find((x) => x.id === id);
  if (!g) return;
  const nova = { ...g, obs };
  lista = guardarGravacao(lista, nova);
  noBanco((b) => b.gravar(nova));
  avisar();
}

/** Anota a temperatura de dentro da câmara (°C) na gravação em andamento. Devolve false se não está gravando. */
export function anotarTemperaturaCamara(graus: number): boolean {
  const ok = gravador?.anotarCamara(graus) ?? false;
  if (ok) salvarAtual(atual, true);
  return ok;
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

/** A gravação em andamento (se houver) e as guardadas. */
export const gravacoesAgora = (): Gravacao[] => (atual ? [atual, ...lista] : [...lista]);

export interface EstadoGravacoes { lista: Gravacao[]; atual: Gravacao | null; automatica: boolean; avisoNovo: Verificacao | null; carregada: boolean; pausado: boolean }

export function useGravacoes(): EstadoGravacoes {
  const pegar = (): EstadoGravacoes => ({ lista, atual, automatica: gravacaoAutomaticaLigada(), avisoNovo, carregada, pausado: gravador?.pausado() ?? false });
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
