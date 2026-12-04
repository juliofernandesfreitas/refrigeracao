import { FLUIDOS } from '../core/saturacao';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import type { Config } from './config';
import { Selecao } from './campos';
import { Altitude } from './Altitude';

/** Fluido, unidade, tipo de manômetro e altitude: usados em todas as telas. */
export function Sistema({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
  return (
    <>
      <Selecao rotulo="Fluido" valor={cfg.fluido} onValor={(fluido) => set({ fluido })}
        opcoes={FLUIDOS.map((f) => ({ id: f.id, nome: `${f.rotulo}  ·  ${f.classe}${f.tipo === 'mistura' ? '  ·  mistura' : ''}` }))} />
      <Selecao<UnidadePressao> rotulo="Unidade do manômetro" valor={cfg.unidade} onValor={(unidade) => set({ unidade })}
        opcoes={UNIDADES.map((u) => ({ id: u.id, nome: u.rotulo }))} />
      <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />
    </>
  );
}
