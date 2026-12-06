import type { Config } from '../config';
import type { Preferencias } from '../preferencias';
import type { ArExterno } from '../automatico';
import { AutomacoesLocal, EscolhaUnidade } from '../Sistema';
import { Altitude } from '../Altitude';
import { SecaoMenu, ItemMenu, LinhaMenu } from '../comp/Menu';
import { fluido } from '../../core/saturacao';

export function Medicao({ cfg, set, prefs, setPrefs, arExterno, abrirEquipamento }: {
  cfg: Config; set: (m: Partial<Config>) => void;
  prefs: Preferencias; setPrefs: (m: Partial<Preferencias>) => void;
  arExterno: ArExterno | null; abrirEquipamento: () => void;
}) {
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  return (
    <SecaoMenu titulo="Configurações de medição" id="medicao-config">
      <ItemMenu icone="local" titulo="Equipamento padrão" sub={`${fluido(cfg.fluido).rotulo}, ${perfil.nome.toLowerCase()}`} aoTocar={abrirEquipamento} />
      <LinhaMenu titulo="Unidade do manômetro" sub="Pressões em todas as telas" empilhar>
        <EscolhaUnidade valor={cfg.unidade} aoEscolher={(unidade) => set({ unidade })} />
      </LinhaMenu>
      <div class="menu-linha menu-bloco">
        <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />
      </div>
      <div class="menu-linha menu-bloco">
        <AutomacoesLocal prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />
      </div>
    </SecaoMenu>
  );
}
