import { FLUIDOS, fluido as dadosFluido } from '../core/saturacao';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import { COMPRESSORES, type TipoCompressor } from '../core/perfis';
import type { Config } from './config';
import { Selecao } from './campos';
import { Altitude } from './Altitude';
import { Icone } from './comp/Icone';
import { registrarFluido, type Preferencias } from './preferencias';
import type { ArExterno } from './automatico';
import { fmt } from './campos';

interface Props {
  cfg: Config;
  set: (m: Partial<Config>) => void;
  prefs: Preferencias;
  setPrefs: (m: Partial<Preferencias>) => void;
  arExterno: ArExterno | null;
}

function Chave({ ligada, rotulo, aoMudar }: { ligada: boolean; rotulo: string; aoMudar: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} aria-label={rotulo} class="chave" onClick={() => aoMudar(!ligada)}>
      <span class="chave-bola" />
    </button>
  );
}

/** Fluido, unidade, tipo de sistema, compressor, altitude e automações: usados em todas as telas. */
export function Sistema({ cfg, set, prefs, setPrefs, arExterno }: Props) {
  const escolherFluido = (id: string) => {
    set({ fluido: id });
    setPrefs({ fluidosRecentes: registrarFluido(prefs.fluidosRecentes, id) });
  };
  const recentes = prefs.fluidosRecentes.includes(cfg.fluido) ? prefs.fluidosRecentes : [cfg.fluido, ...prefs.fluidosRecentes].slice(0, 4);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  return (
    <>
      <div class="grupo-auto">
        <div class="linha-auto">
          <span class="linha-auto-icone icone-baixa"><Icone nome="local" /></span>
          <span class="linha-auto-texto">
            <span class="linha-auto-titulo">Altitude pelo GPS</span>
            <span class="linha-auto-sub">Atualiza sozinha quando o app abre</span>
          </span>
          <Chave ligada={prefs.altitudeAutomatica} rotulo="Altitude pelo GPS" aoMudar={(v) => setPrefs({ altitudeAutomatica: v })} />
        </div>
        <div class="linha-auto">
          <span class="linha-auto-icone icone-atencao"><Icone nome="sol" /></span>
          <span class="linha-auto-texto">
            <span class="linha-auto-titulo">Ar externo pela previsão{arExterno ? `: ${fmt(arExterno.valor)} °C` : ''}</span>
            <span class="linha-auto-sub">Estimado; meça à sombra para precisão</span>
          </span>
          <Chave ligada={prefs.arExternoAutomatico} rotulo="Ar externo pela previsão do tempo" aoMudar={(v) => setPrefs({ arExternoAutomatico: v })} />
        </div>
      </div>

      <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />

      <fieldset class="bloco">
        <legend>Fluido</legend>
        <div class="chips">
          {recentes.map((id) => (
            <button type="button" class={`chip ${cfg.fluido === id ? 'ativo' : ''}`} aria-pressed={cfg.fluido === id} onClick={() => escolherFluido(id)}>
              {dadosFluido(id).rotulo}
            </button>
          ))}
        </div>
        <Selecao rotulo="Todos os fluidos" valor={cfg.fluido} onValor={escolherFluido}
          opcoes={FLUIDOS.map((f) => ({ id: f.id, nome: `${f.rotulo} (${f.classe}${f.tipo === 'mistura' ? ', mistura' : ''})` }))} />
      </fieldset>

      <fieldset class="bloco">
        <legend>Tipo de sistema</legend>
        <div class="lista-radio">
          {cfg.perfis.map((p) => (
            <label class={`radio ${p.id === perfil.id ? 'ativo' : ''}`}>
              <input type="radio" name="perfil" value={p.id} checked={p.id === perfil.id} onChange={() => set({ perfil: p.id })} />
              <span>{p.nome}</span>
            </label>
          ))}
        </div>
        <p class="nota">Carga: {perfil.carga}.{perfil.observacao ? ` ${perfil.observacao}` : ''}</p>
      </fieldset>

      <fieldset class="bloco">
        <legend>Unidade do manômetro</legend>
        <div class="chips">
          {UNIDADES.map((u) => (
            <button type="button" class={`chip ${cfg.unidade === u.id ? 'ativo' : ''}`} aria-pressed={cfg.unidade === u.id} onClick={() => set({ unidade: u.id as UnidadePressao })}>{u.rotulo}</button>
          ))}
        </div>
      </fieldset>

      <Selecao<TipoCompressor> rotulo="Compressor" valor={cfg.compressor} onValor={(compressor) => set({ compressor })}
        opcoes={COMPRESSORES.map((x) => ({ id: x.id, nome: x.nome }))} />
    </>
  );
}
