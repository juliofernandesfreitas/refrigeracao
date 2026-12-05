import { FLUIDOS, fluido as dadosFluido } from '../core/saturacao';
import { Chave } from './comp/Chave';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import { COMPRESSORES, nomePerfil, type TipoCompressor } from '../core/perfis';
import type { Config } from './config';
import { Selecao } from './campos';
import { Altitude } from './Altitude';
import { Icone } from './comp/Icone';
import { registrarFluido, type Preferencias } from './preferencias';
import type { ArExterno } from './automatico';
import { fmt } from './campos';
import { BotaoFichaFluido } from './FichaFluido';
import { TempAmbiente } from './comp/TempAmbiente';

interface Props {
  cfg: Config;
  set: (m: Partial<Config>) => void;
  prefs: Preferencias;
  setPrefs: (m: Partial<Preferencias>) => void;
  arExterno: ArExterno | null;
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
      <AutomacoesLocal prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />

      <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />

      <fieldset class="bloco">
        <legend class="legenda-com-info">Fluido <BotaoFichaFluido id={cfg.fluido} rotulo={dadosFluido(cfg.fluido).rotulo} /></legend>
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
              <span>{nomePerfil(p)}</span>
            </label>
          ))}
        </div>
        <TempAmbiente perfil={perfil} aoMudar={(tAmbiente) => set({ perfis: cfg.perfis.map((p) => (p.id === perfil.id ? { ...p, tAmbiente } : p)) })} />
        <p class="nota">Carga: {perfil.carga}.{perfil.observacao ? ` ${perfil.observacao}` : ''}</p>
      </fieldset>

      <fieldset class="bloco">
        <legend>Unidade do manômetro</legend>
        <EscolhaUnidade valor={cfg.unidade} aoEscolher={(unidade) => set({ unidade })} />
      </fieldset>

      <Selecao<TipoCompressor> rotulo="Compressor" valor={cfg.compressor} onValor={(compressor) => set({ compressor })}
        opcoes={COMPRESSORES.map((x) => ({ id: x.id, nome: x.nome }))} />
    </>
  );
}

/** Chaves das automações do local: altitude pelo GPS e ar externo pela previsão. */
export function AutomacoesLocal({ prefs, setPrefs, arExterno }: Pick<Props, 'prefs' | 'setPrefs' | 'arExterno'>) {
  return (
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
  );
}

/** Chips da unidade do manômetro (psig, bar, kPa…). */
export function EscolhaUnidade({ valor, aoEscolher }: { valor: UnidadePressao; aoEscolher: (u: UnidadePressao) => void }) {
  return (
    <div class="chips">
      {UNIDADES.map((u) => (
        <button type="button" class={`chip ${valor === u.id ? 'ativo' : ''}`} aria-pressed={valor === u.id} onClick={() => aoEscolher(u.id as UnidadePressao)}>{u.rotulo}</button>
      ))}
    </div>
  );
}
