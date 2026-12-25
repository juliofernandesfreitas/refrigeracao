/**
 * Entrada de laboratorio da PoC 2D em Vulkan (V0.1 - Parte 2). So aparece no APK com GPU compativel;
 * o simulador do app continua no Canvas 2D.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { abrirPocVulkan, fecharPocVulkan, pocVulkanDisponivel, useMotorSimulador } from './ponteVulkan';

export function TestePocVulkan({ aoMudar }: { aoMudar: (aberta: boolean) => void }) {
  const motor = useMotorSimulador();
  const [falha, definirFalha] = useState('');
  const vivo = useRef(true);
  const [abrindo, definirAbrindo] = useState(false);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      void fecharPocVulkan();
    };
  }, []);

  if (!pocVulkanDisponivel(motor)) return null;

  const abrir = async () => {
    definirFalha('');
    definirAbrindo(true);
    aoMudar(true);
    const r = await abrirPocVulkan((motivo) => {
      if (!vivo.current) return;
      definirFalha(motivo);
      aoMudar(false);
    });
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
      <button type="button" class="botao botao-secundario" disabled={abrindo} onClick={() => void abrir()}>Teste PoC Vulkan (Lab)</button>
      <p class="ajuda">Desenho sintético para testar a placa de vídeo do aparelho. Não usa leituras nem muda o simulador.</p>
      {falha && (
        <p class="ajuda" role="alert">A PoC Vulkan foi encerrada ({falha}). O simulador continua no Canvas 2D.</p>
      )}
    </div>
  );
}
