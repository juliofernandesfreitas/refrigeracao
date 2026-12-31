/** Entrada da tela cheia na página do simulador: abre com o desenho escolhido em Ajustes. */
import type { DiagnosticScenarioId } from '../../../core/simulador';
import { BaixarApk } from '../../BaixarApk';
import type { AcaoSimulador, EscolhaTelaCheia, EstadoSimulador } from '../SimulatorViewModel';
import type { AberturaVulkan } from '../native/useAberturaVulkan';
import type { EscolhaCompressor } from './telaEscala';
import { DiagnosticoAbertura } from './DiagnosticoAbertura';
import { SimuladorTelaCheia, motivoSemVulkan } from './SimuladorTelaCheia';
import { NOME_MOTOR, useDesenhoEscolhido } from '../motorGrafico';

const NOME_ESCOLHA: Readonly<Record<EscolhaTelaCheia, string>> = Object.freeze({ escala: 'Câmara fria em escala', minha: 'Minha montagem' });

interface Props {
  /** Montagem que a tela cheia desenha (pode ser a câmara fria no lugar da do laboratório). */
  vm: EstadoSimulador;
  /** A montagem do laboratório não tem medidas: a pessoa escolhe o que abrir. */
  semMedidas: boolean;
  escolha: EscolhaTelaCheia;
  aoEscolher: (e: EscolhaTelaCheia) => void;
  despachar: (a: AcaoSimulador) => void;
  cenarios: readonly { readonly id: DiagnosticScenarioId; readonly nome: string }[];
  vulkan: AberturaVulkan;
  /** Compressor desenhado na tela em escala: a mesma escolha nos dois motores. */
  compressor: EscolhaCompressor;
  aoEscolherCompressor: (c: EscolhaCompressor) => void;
  aberta: boolean;
  aoMudar: (aberta: boolean) => void;
}

export function EntradaTelaCheia({ vm, semMedidas, escolha, aoEscolher, despachar, cenarios, vulkan, compressor, aoEscolherCompressor, aberta, aoMudar }: Props) {
  const [motor] = useDesenhoEscolhido();
  const motivo = motor === 'vulkan' ? motivoSemVulkan(vulkan) : null;
  return (
    <div class="simulador-tela-cheia">
      {semMedidas && (
        <>
          <div class="simulador-motor simulador-o-que-abrir" role="group" aria-label="O que abrir em tela cheia">
            {(['escala', 'minha'] as const).map((e) => (
              <button type="button" key={e} aria-pressed={escolha === e} onClick={() => aoEscolher(e)}>{NOME_ESCOLHA[e]}</button>
            ))}
          </div>
          <p class="ajuda">{escolha === 'escala'
            ? 'A montagem escolhida acima ainda não tem medidas para o desenho em escala. A tela cheia abre a câmara fria de resfriados; sua montagem não muda.'
            : 'Abre a sua montagem no desenho simples, sem escala.'}</p>
        </>
      )}
      <button type="button" class="botao botao-principal" disabled={vulkan.abrindo || motivo !== null}
        onClick={() => { if (motor === 'vulkan') void vulkan.abrir(); else aoMudar(true); }}>Abrir em tela cheia</button>
      <p class="ajuda">Desenho em {NOME_MOTOR[motor]}. Para trocar: Ajustes (aba Mais) › Desenho do simulador.</p>
      {motivo && vulkan.situacao.tipo !== 'precisa-apk' && <p class="ajuda" role="status">{motivo}</p>}
      {motor === 'vulkan' && vulkan.situacao.tipo === 'precisa-apk' && <BaixarApk instalado={vulkan.apk} preciso={vulkan.situacao.preciso} />}
      {vulkan.falha && !aberta && <p class="ajuda" role="alert">O simulador em Vulkan foi encerrado ({vulkan.falha}). Em Ajustes dá para voltar ao Canvas 2D.</p>}
      {motor === 'vulkan' && !aberta && <DiagnosticoAbertura falha={vulkan.falha} abrindo={vulkan.abrindo || vulkan.aberta} />}
      {aberta && <SimuladorTelaCheia vm={vm} despachar={despachar} cenarios={cenarios} vulkan={vulkan}
        compressor={compressor} aoEscolherCompressor={aoEscolherCompressor} aoFechar={() => aoMudar(false)} />}
    </div>
  );
}
