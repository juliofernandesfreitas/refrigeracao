/**
 * Fluido das contas ao vivo: seguir o gás do manifold ou escolher à mão (para gás que o aparelho não tem na lista).
 */
import type { Config } from './config';
import { fluido as dadosFluido } from '../core/saturacao';
import { idDoFluido, nomeDoGas } from '../core/fluidoManifold';
import { registrarFluido, type Preferencias } from './preferencias';
import { useManifoldAoVivo } from './ManifoldBluetooth';
import { reabrirAvisoFluido } from './avisoFluidoFechado';
import { BuscaFluido } from './comp/BuscaFluido';
import { Folha } from './comp/Folha';

/** As duas opções: do manifold ou à mão. */
export function ModoFluido({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
  const bt = useManifoldAoVivo();
  const gas = bt.leitura && (bt.estado === 'lendo' || bt.reconectando) ? bt.leitura.fluido : null;
  const id = idDoFluido(gas);
  return (
    <div class="lista-radio" role="radiogroup" aria-label="Fluido das contas com o manifold conectado">
      <label class={`radio ${cfg.fluidoManual ? '' : 'ativo'}`}>
        <input type="radio" name="modo-fluido" checked={!cfg.fluidoManual} onChange={() => set({ fluidoManual: false, ...(id ? { fluido: id } : {}) })} />
        <span class="modo-fluido-texto">Do manifold
          <small>{gas ? `Agora ele está em ${nomeDoGas(gas)}` : 'O gás que estiver escolhido no aparelho'}</small></span>
      </label>
      <label class={`radio ${cfg.fluidoManual ? 'ativo' : ''}`}>
        <input type="radio" name="modo-fluido" checked={cfg.fluidoManual} onChange={() => set({ fluidoManual: true })} />
        <span class="modo-fluido-texto">Escolhido à mão: {dadosFluido(cfg.fluido).rotulo}
          <small>Vale até você mudar, mesmo desconectando o manifold</small></span>
      </label>
    </div>
  );
}

interface PropsFolha {
  aberta: boolean;
  aoFechar: () => void;
  cfg: Config;
  set: (m: Partial<Config>) => void;
  prefs: Preferencias;
  setPrefs: (m: Partial<Preferencias>) => void;
}

/** Abre pelo fluido do painel ao vivo: escolher na lista já passa para "à mão". */
export function FolhaFluido({ aberta, aoFechar, cfg, set, prefs, setPrefs }: PropsFolha) {
  return (
    <Folha aberta={aberta} titulo="Fluido das contas" aoFechar={aoFechar}>
      <ModoFluido cfg={cfg} set={set} />
      <p class="nota">Do manifold o app usa só as pressões e as pinças. A saturação, o SA e o SR são calculados aqui com o fluido escolhido.</p>
      <h3 class="cartao-titulo">Escolher à mão</h3>
      <BuscaFluido valor={cfg.fluido} recentes={prefs.fluidosRecentes} aoEscolher={(id) => {
        reabrirAvisoFluido();
        set({ fluido: id, fluidoManual: true });
        setPrefs({ fluidosRecentes: registrarFluido(prefs.fluidosRecentes, id) });
        aoFechar();
      }} />
    </Folha>
  );
}
