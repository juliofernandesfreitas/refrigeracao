/**
 * Entrada de laboratorio do simulador em Vulkan (V0.2). So aparece no APK que desenha a mesma versao de cena,
 * com GPU compativel; o simulador do app continua no Canvas 2D.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AcessoriosComerciais, CircuitDiagramState } from '../../../core/simulador';
import { temaCanvasDoDocumento } from '../canvas/SimulatorColorTokens';
import { pedidoDoSimulador } from './cenaVulkan';
import { useAtualizacao } from '../../../atualizacao/atualizador';
import { BaixarApk } from '../../BaixarApk';
import { abrirSimuladorVulkan, fecharPocVulkan, situacaoSimuladorVulkan, useMotorSimulador } from './ponteVulkan';

interface Props {
  estado: CircuitDiagramState;
  acessorios: AcessoriosComerciais | null;
  titulo: string;
  aoMudar: (aberta: boolean) => void;
}

export function AbrirSimuladorVulkan({ estado, acessorios, titulo, aoMudar }: Props) {
  const motor = useMotorSimulador();
  const { apk } = useAtualizacao();
  const [falha, definirFalha] = useState('');
  const [abrindo, definirAbrindo] = useState(false);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      void fecharPocVulkan();
    };
  }, []);

  const situacao = situacaoSimuladorVulkan(motor, apk);
  if (situacao.tipo === 'nada') return null;
  if (situacao.tipo !== 'disponivel') {
    return (
      <div class="simulador-vulkan-lab">
        <h3>Simulador em Vulkan (Lab)</h3>
        {situacao.tipo === 'precisa-apk'
          ? <BaixarApk instalado={apk} preciso={situacao.preciso} />
          : <p class="ajuda">Não está disponível neste aparelho: {situacao.motivo}.</p>}
      </div>
    );
  }

  const abrir = async () => {
    definirFalha('');
    definirAbrindo(true);
    aoMudar(true);
    let r = { aberta: false, motivo: 'cena_nao_montada' };
    try {
      const pedido = pedidoDoSimulador(estado, acessorios, temaCanvasDoDocumento(), titulo);
      r = await abrirSimuladorVulkan(pedido, (motivo) => {
        if (!vivo.current) return;
        definirFalha(motivo);
        aoMudar(false);
      });
    } catch {
      // A cena nao coube no formato: fica o Canvas 2D, com o motivo na tela.
    }
    // Saiu da aba enquanto abria: o fechar do desmonte pode ter chegado antes do pedido de abrir.
    if (!vivo.current) {
      if (r.aberta) void fecharPocVulkan();
      return;
    }
    definirAbrindo(false);
    if (!r.aberta) {
      definirFalha(r.motivo);
      aoMudar(false);
    }
  };

  return (
    <div class="simulador-vulkan-lab">
      <button type="button" class="botao botao-secundario" disabled={abrindo} onClick={() => void abrir()}>Abrir simulador em Vulkan (Lab)</button>
      <p class="ajuda">Mostra esta montagem e este cenário em tela cheia, desenhados pela placa de vídeo. Os dados são os mesmos do simulador.</p>
      {falha && (
        <p class="ajuda" role="alert">O simulador em Vulkan foi encerrado ({falha}). Continue no simulador desta tela.</p>
      )}
    </div>
  );
}
