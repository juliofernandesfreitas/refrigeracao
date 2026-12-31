/**
 * Transmissão das leituras pela internet: escuta os três instrumentos já conectados (sem abrir outro Bluetooth)
 * e manda a última leitura enquanto o técnico quiser.
 */
import { useEffect, useState } from 'preact/hooks';
import { SEM_ESTATISTICA } from '../bluetooth/cms061';
import type { EscolhaFluido } from '../core/fluidoManifold';
import { temInstrumento } from '../relogio/pacote';
import { ouvirSituacaoAlicate } from '../ui/AlicateBluetooth';
import { ouvirManifold, situacaoManifold } from '../ui/ManifoldBluetooth';
import { manterVivo } from '../ui/telaAcesa';
import { ouvirVacuometro } from '../ui/VacuometroTesto';
import { pacoteTransmissao, type Instrumentos } from './pacote';
import { Transmissao, type EstadoTransmissao } from './sessao';

const CHAVE = 'refrigeracao.transmissao.v1';
const instrumentos: Instrumentos = { manifold: null, vacuometro: null, alicate: null, estatistica: SEM_ESTATISTICA };
let lerCfg: () => EscolhaFluido & { altitude: number } = () => ({ fluido: 'R410A', altitude: 0 });
const ouvintes = new Set<(s: EstadoTransmissao) => void>();
let relogio: ReturnType<typeof setInterval> | null = null;

const transmissao = new Transmissao({
  servidor: async () => (await import('./firebase')).abrirServidor(),
  pacote: () => ({
    json: JSON.stringify(pacoteTransmissao(instrumentos, lerCfg(), Date.now())),
    ligado: temInstrumento(instrumentos.manifold, instrumentos.vacuometro, false, instrumentos.alicate),
  }),
  memoria: {
    ler: () => { try { return localStorage.getItem(CHAVE); } catch { return null; } },
    gravar: (s) => { try { if (s === null) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, s); } catch { /* sem espaço */ } },
  },
  aoMudar: (s) => {
    const noAr = s.fase === 'ativa' || s.fase === 'encerrando';
    manterVivo('transmissao', noAr);
    if (noAr && !relogio) relogio = setInterval(() => transmissao.passo(), 1000);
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
  ouvirManifold((s) => { instrumentos.manifold = s; transmissao.passo(); });
  ouvirVacuometro((s) => { instrumentos.vacuometro = s; transmissao.passo(); });
  // Passando por outras funções, as leituras do alicate não valem (mesma regra do relógio).
  ouvirSituacaoAlicate((s, e, trocando) => { instrumentos.alicate = trocando ? { ...s, leitura: null } : s; instrumentos.estatistica = e; transmissao.passo(); });
  void transmissao.retomar();
}

export const iniciarTransmissao = (horas: number) => transmissao.iniciar(horas);
export const encerrarTransmissao = () => transmissao.encerrar();

export function useTransmissao(): EstadoTransmissao {
  const [s, setS] = useState(() => transmissao.estado());
  useEffect(() => { ouvintes.add(setS); setS(transmissao.estado()); return () => { ouvintes.delete(setS); }; }, []);
  return s;
}
