import { Cartao } from '../campos';
import type { Config } from '../config';
import { comTempAmbiente } from '../config';
import { TabelaVinhos, VinhosCliente } from '../comp/VinhosCliente';

/**
 * Mais › Temperatura dos vinhos: vinhos do cliente → temperatura da adega, e a tabela de serviço por tipo
 * (ficha F-007, seção 1.1.1). O botão grava a faixa na adega do app (perfil "Adega climatizada").
 */
export function Vinhos({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
  const adega = cfg.perfis.find((p) => p.id === 'adega');
  return (
    <>
      <Cartao titulo="Vinhos do cliente">
        <VinhosCliente tipos={cfg.vinhos} aoMudarTipos={(vinhos) => set({ vinhos })} faixaAtual={adega?.tAmbiente}
          aoAplicar={adega ? (f) => set({ perfis: comTempAmbiente(cfg.perfis, 'adega', f) }) : undefined} />
        <p class="nota">O botão grava a faixa na temperatura da adega do app (tipo de sistema "Adega climatizada"), usada no diagnóstico.</p>
      </Cartao>
      <Cartao titulo="Temperatura de serviço por tipo de vinho" classe="cartao-tabela">
        <TabelaVinhos />
        <p class="nota">
          O vinho esquenta 1 a 2 °C na taça nos primeiros minutos: por isso a ideal fica no lado frio da faixa.
          Para guardar (envelhecer), qualquer vinho fica a 12 a 14 °C, com 60 a 65% de umidade.
        </p>
      </Cartao>
      <p class="nota">Fonte: temperaturas de serviço usadas por sommeliers, a conferir (ficha F-007). Guarda e umidade: base teórica do Bloco 6.</p>
    </>
  );
}
