/**
 * Transmissão das leituras pela internet: escuta os três instrumentos já conectados (sem abrir outro Bluetooth)
 * e manda a última leitura enquanto o técnico quiser.
 */
import { useEffect, useState } from 'preact/hooks';
import { SEM_ESTATISTICA } from '../bluetooth/cms061';
import { cuidarDaOrigem, definirLeiturasDeFora } from '../bluetooth/origem';
import type { EscolhaFluido } from '../core/fluidoManifold';
import { temInstrumento } from '../relogio/pacote';
import { alicateDeFora, desconectarAlicate, ouvirSituacaoAlicate, situacaoAlicate } from '../ui/AlicateBluetooth';
import { salvarGravacaoAgora } from '../ui/gravacoes';
import { desconectarManifold, manifoldDeFora, ouvirManifold, situacaoManifold } from '../ui/ManifoldBluetooth';
import { naoPausar, semPausaDisponivel } from '../ui/telaAcesa';
import { numeroDoApk } from '../atualizacao/apkInstalado';
import { desconectarVacuometro, ouvirVacuometro, situacaoVacuometro, vacuometroDeFora } from '../ui/VacuometroTesto';
import { Acompanhante, type EstadoAcompanhar, type Recebida, type Recebidas } from './acompanhar';
import { Diario, type Linha } from './registro';
import { pacoteTransmissao, type Instrumentos } from './pacote';
import { Transmissao, type EstadoTransmissao } from './sessao';

const CHAVE = 'refrigeracao.transmissao.v1';
const instrumentos: Instrumentos = { manifold: null, vacuometro: null, alicate: null, estatistica: SEM_ESTATISTICA };
let lerCfg: () => EscolhaFluido & { altitude: number } = () => ({ fluido: 'R410A', altitude: 0 });
const ouvintes = new Set<(s: EstadoTransmissao) => void>();
let relogio: ReturnType<typeof setInterval> | null = null;

const CHAVE_DIARIO = 'refrigeracao.transmissao.diario.v1';
const diario = new Diario(
  (() => { try { const l: unknown = JSON.parse(localStorage.getItem(CHAVE_DIARIO) ?? '[]'); return Array.isArray(l) ? (l as Linha[]) : []; } catch { return []; } })(),
  (l) => { try { localStorage.setItem(CHAVE_DIARIO, JSON.stringify(l)); } catch { /* sem espaço: fica na memória */ } },
);
export const linhasDoDiario = () => diario.ver();
let faseAnterior: EstadoTransmissao['fase'] = 'parada';
const usoLigado = () => temInstrumento(instrumentos.manifold, instrumentos.vacuometro, false, instrumentos.alicate);
/** Uma volta da transmissão: anota no diário o que parou e manda, se for hora. */
function volta(nova: boolean) { diario.olhar({ nova, ligado: usoLigado() }); transmissao.passo(nova); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (faseAnterior === 'ativa') diario.anotar(document.visibilityState === 'hidden' ? 'Tela bloqueada ou outro app na frente' : 'App ativo para o Android'); });

const transmissao = new Transmissao({
  servidor: async () => (await import('./firebase')).abrirServidor(),
  pacote: () => ({
    json: JSON.stringify(pacoteTransmissao(instrumentos, lerCfg(), Date.now())),
    ligado: usoLigado(),
  }),
  memoria: {
    ler: () => { try { return localStorage.getItem(CHAVE); } catch { return null; } },
    gravar: (s) => { try { if (s === null) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, s); } catch { /* sem espaço */ } },
  },
  aoConfirmar: () => diario.confirmou(),
  aoReligar: (motivo) => diario.anotar(motivo === 'muda' ? 'Conexão sem resposta: religando' : 'Sem conexão: religando'),
  aoMudar: (s) => {
    if (s.fase === 'ativa' && faseAnterior !== 'ativa') { diario.anotar(`Transmissão no ar (APK ${numeroDoApk() || 'desconhecido'})`); diario.comecou(); setTimeout(() => { if (!semPausaDisponivel()) diario.anotar('Este APK é antigo: o Android pode pausar o app com a tela bloqueada. Instale o APK novo.'); }, 3000); }
    if (s.fase !== 'ativa' && faseAnterior === 'ativa') { diario.parou(); diario.anotar(s.erro ?? 'Encerrada'); }
    faseAnterior = s.fase;
    const noAr = s.fase === 'ativa' || s.fase === 'encerrando';
    naoPausar('transmissao', noAr);
    if (noAr && !relogio) relogio = setInterval(() => volta(false), 1000);
    if (!noAr && relogio) { clearInterval(relogio); relogio = null; }
    ouvintes.forEach((f) => f(s));
  },
});

let iniciada = false;
/** Uma vez por uso do app. Só carrega o Firebase se havia transmissão aberta. */
export function prepararTransmissao(cfg: typeof lerCfg): void {
  if (iniciada) return;
  iniciada = true;
  lerCfg = cfg;
  instrumentos.manifold = situacaoManifold();
  ouvirManifold((s) => { instrumentos.manifold = s; volta(true); });
  ouvirVacuometro((s) => { instrumentos.vacuometro = s; volta(true); });
  // Passando por outras funções, as leituras do alicate não valem (mesma regra do relógio).
  ouvirSituacaoAlicate((s, e, trocando) => { instrumentos.alicate = trocando ? { ...s, leitura: null } : s; instrumentos.estatistica = e; volta(true); });
  void transmissao.retomar();
  cuidarDaOrigem({ perguntar: () => new Promise((ok) => { responder?.(false); responder = ok; avisarPergunta(); }), parar: () => acompanhante.parar({ aviso: 'Você parou de acompanhar.' }) });
  // O app se atualizou ou recarregou no meio: volta a acompanhar. Fechado de vez, não volta.
  const codigo = sessao.ler();
  if (codigo && transmissao.estado().fase === 'parada') void acompanhar(codigo);
}

export const iniciarTransmissao = (horas: number) => (acompanhante.estado().fase === 'parada' ? transmissao.iniciar(horas) : Promise.resolve());
export const encerrarTransmissao = () => transmissao.encerrar();

export function useTransmissao(): EstadoTransmissao {
  const [s, setS] = useState(() => transmissao.estado());
  useEffect(() => { ouvintes.add(setS); setS(transmissao.estado()); return () => { ouvintes.delete(setS); }; }, []);
  return s;
}

/* ---------- Acompanhar outro celular ---------- */
const CHAVE_ACOMPANHAR = 'refrigeracao.acompanhar.v1';
const sessao = {
  ler: () => { try { return sessionStorage.getItem(CHAVE_ACOMPANHAR); } catch { return null; } },
  gravar: (c: string | null) => { try { if (c) sessionStorage.setItem(CHAVE_ACOMPANHAR, c); else sessionStorage.removeItem(CHAVE_ACOMPANHAR); } catch { /* só não volta sozinho */ } },
};
const APARELHO = 'Outro celular';
const PARADO = { estado: 'parado' as const, leitura: null, quando: null, erro: null, reconectando: false };
const SEM = { estado: 'erro' as const, leitura: null, quando: null, erro: 'Sem leitura do outro celular. Esperando voltar…', reconectando: true };
const base = <L>(r: Recebida<L>) => (r.estado === 'lendo' ? { estado: 'lendo' as const, leitura: r.leitura, quando: r.quando, erro: null, reconectando: false } : r.estado === 'sem' ? SEM : PARADO);

const ouvintesAcompanhar = new Set<(s: EstadoAcompanhar) => void>();
const ouvintesAltitude = new Set<(a: number | null) => void>();
let altitude: number | null = null;
let entregues: Recebidas | null = null;
let relogioAcompanhar: ReturnType<typeof setInterval> | null = null;

/** As telas só são avisadas quando algo muda: medição repetida não pode parecer nova (gravação, gráfico, mínimo e máximo). */
function mudou<L>(antes: Recebida<L> | undefined, agora: Recebida<L>): boolean {
  if (!antes || antes.estado !== agora.estado) return true;
  return antes.estado === 'lendo' && agora.estado === 'lendo' && antes.leitura !== agora.leitura;
}

function entregar(r: Recebidas | null) {
  if (r && !entregues) { salvarGravacaoAgora(); definirLeiturasDeFora(true); }
  const antes = entregues;
  entregues = r;
  if (!r) {
    if (!antes) return;
    // Primeiro desliga nas telas (a gravação fecha como "de outro celular"), depois volta para os instrumentos daqui.
    manifoldDeFora({ ...PARADO, aparelho: null });
    vacuometroDeFora({ ...PARADO, quandoVacuo: null, aparelho: null });
    alicateDeFora({ ...PARADO, aparelhos: [], falta: null });
    definirLeiturasDeFora(false);
    manifoldDeFora(null);
    vacuometroDeFora(null);
    alicateDeFora(null);
  } else {
    if (mudou(antes?.manifold, r.manifold)) manifoldDeFora({ ...base(r.manifold), aparelho: APARELHO });
    if (mudou(antes?.vacuometro, r.vacuometro)) { const b = base(r.vacuometro); vacuometroDeFora({ ...b, quandoVacuo: b.quando, aparelho: APARELHO }); }
    if (mudou(antes?.alicate, r.alicate)) alicateDeFora({ ...base(r.alicate), aparelhos: [], falta: null });
  }
  const nova = r?.altitude ?? null;
  if (nova !== altitude) { altitude = nova; ouvintesAltitude.forEach((f) => f(altitude)); }
}

const acompanhante = new Acompanhante({
  leitor: async () => (await import('./firebase')).abrirLeitor(),
  entregar,
  aoMudar: (s) => {
    const noAr = s.fase !== 'parada';
    naoPausar('acompanhar', s.fase === 'ativa');
    if (noAr && !relogioAcompanhar) relogioAcompanhar = setInterval(() => acompanhante.passo(), 1000);
    if (!noAr) { sessao.gravar(null); if (relogioAcompanhar) { clearInterval(relogioAcompanhar); relogioAcompanhar = null; } }
    ouvintesAcompanhar.forEach((f) => f(s));
  },
});

/** Há instrumento deste celular ligado ou conectando? */
export const instrumentosLigados = () => !entregues && [situacaoManifold(), situacaoVacuometro(), situacaoAlicate()].some((s) => s.reconectando || (s.estado !== 'parado' && s.estado !== 'erro'));

/** Desliga os instrumentos daqui e passa a mostrar as leituras do outro celular em todas as telas. */
export async function acompanhar(codigo: string): Promise<void> {
  if (transmissao.estado().fase !== 'parada' || acompanhante.estado().fase !== 'parada') return;
  await Promise.all([desconectarManifold(), desconectarVacuometro(), desconectarAlicate()]);
  const abrindo = acompanhante.iniciar(codigo);
  sessao.gravar(codigo);
  await abrindo;
}
export const pararDeAcompanhar = () => acompanhante.parar({ aviso: 'Você parou de acompanhar.' });

export function useAcompanhar(): EstadoAcompanhar {
  const [s, setS] = useState(() => acompanhante.estado());
  useEffect(() => { ouvintesAcompanhar.add(setS); setS(acompanhante.estado()); return () => { ouvintesAcompanhar.delete(setS); }; }, []);
  return s;
}

/** Altitude do local da medição: as contas de saturação são de lá, e não de onde está este celular. null = vale a do app. */
export function useAltitudeDeFora(): number | null {
  const [a, setA] = useState(altitude);
  useEffect(() => { ouvintesAltitude.add(setA); setA(altitude); return () => { ouvintesAltitude.delete(setA); }; }, []);
  return a;
}

/** Pergunta aberta quando alguém pede um instrumento deste celular enquanto acompanha outro. */
let responder: ((sim: boolean) => void) | null = null;
const ouvintesPergunta = new Set<() => void>();
const avisarPergunta = () => ouvintesPergunta.forEach((f) => f());
export function usePerguntaDaOrigem(): { aberta: boolean; responder: (sim: boolean) => void } {
  const [aberta, setAberta] = useState(responder !== null);
  useEffect(() => { const f = () => setAberta(responder !== null); ouvintesPergunta.add(f); f(); return () => { ouvintesPergunta.delete(f); }; }, []);
  return { aberta, responder: (sim) => { const r = responder; responder = null; if (sim) pararDeAcompanhar(); r?.(sim); avisarPergunta(); } };
}
