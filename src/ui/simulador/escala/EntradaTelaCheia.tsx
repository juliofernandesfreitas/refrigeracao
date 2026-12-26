/** Entrada da tela cheia na página do simulador: escolhe o motor gráfico e abre. */
import { useState } from 'preact/hooks';
import type { DiagnosticScenarioId } from '../../../core/simulador';
import { BaixarApk } from '../../BaixarApk';
import type { AcaoSimulador, EstadoSimulador } from '../SimulatorViewModel';
import type { AberturaVulkan } from '../native/useAberturaVulkan';
import type { EscolhaCompressor } from './telaEscala';
import { EscolhaMotor, SimuladorTelaCheia, motivoSemVulkan, type MotorTela } from './SimuladorTelaCheia';

const CHAVE = 'simulador.motorTelaCheia';

function lerMotor(): MotorTela {
  try { return localStorage.getItem(CHAVE) === 'vulkan' ? 'vulkan' : 'canvas'; } catch { return 'canvas'; }
}

interface Props {
  vm: EstadoSimulador;
  despachar: (a: AcaoSimulador) => void;
  cenarios: readonly { readonly id: DiagnosticScenarioId; readonly nome: string }[];
  vulkan: AberturaVulkan;
  /** Compressor desenhado na tela em escala: a mesma escolha nos dois motores. */
  compressor: EscolhaCompressor;
  aoEscolherCompressor: (c: EscolhaCompressor) => void;
  aberta: boolean;
  aoMudar: (aberta: boolean) => void;
}

export function EntradaTelaCheia({ vm, despachar, cenarios, vulkan, compressor, aoEscolherCompressor, aberta, aoMudar }: Props) {
  const [motor, definirMotor] = useState<MotorTela>(lerMotor);
  const motivo = motor === 'vulkan' ? motivoSemVulkan(vulkan) : null;
  const escolher = (m: MotorTela) => {
    definirMotor(m);
    try { localStorage.setItem(CHAVE, m); } catch { /* sem armazenamento: vale só até fechar */ }
  };
  return (
    <div class="simulador-tela-cheia">
      <EscolhaMotor valor={motor} aoEscolher={escolher} classe="simulador-motor" />
      <button type="button" class="botao botao-principal" disabled={vulkan.abrindo || motivo !== null}
        onClick={() => { if (motor === 'vulkan') void vulkan.abrir(); else aoMudar(true); }}>Abrir em tela cheia</button>
      {motivo && vulkan.situacao.tipo !== 'precisa-apk' && <p class="ajuda" role="status">{motivo}</p>}
      {motor === 'vulkan' && vulkan.situacao.tipo === 'precisa-apk' && <BaixarApk instalado={vulkan.apk} preciso={vulkan.situacao.preciso} />}
      {vulkan.falha && !aberta && <p class="ajuda" role="alert">O simulador em Vulkan foi encerrado ({vulkan.falha}). Escolha Canvas 2D para continuar.</p>}
      {aberta && <SimuladorTelaCheia vm={vm} despachar={despachar} cenarios={cenarios} vulkan={vulkan}
        compressor={compressor} aoEscolherCompressor={aoEscolherCompressor} aoFechar={() => aoMudar(false)} />}
    </div>
  );
}
