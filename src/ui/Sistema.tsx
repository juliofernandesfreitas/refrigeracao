import { fluido as dadosFluido } from '../core/saturacao';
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
import { ModoFluido } from './FluidoManifold';
import { situacaoManifold } from './ManifoldBluetooth';
import { temBluetooth } from '../bluetooth/plugin';
import { idDoFluido } from '../core/fluidoManifold';
import { TrocaFluido } from './comp/BuscaFluido';
import { Expansivel } from './comp/Expansivel';
import { VinhosCliente } from './comp/VinhosCliente';
import { comTempAmbiente } from './config';

interface Props {
  cfg: Config;
  set: (m: Partial<Config>) => void;
  prefs: Preferencias;
  setPrefs: (m: Partial<Preferencias>) => void;
  arExterno: ArExterno | null;
}

/** Fluido, unidade, tipo de sistema, compressor, altitude e automações: usados em todas as telas. */
export function Sistema({ cfg, set, prefs, setPrefs, arExterno }: Props) {
  return (
    <>
      <AutomacoesLocal prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />

      <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />

      <fieldset class="bloco">
        <legend class="legenda-com-info">Fluido <BotaoFichaFluido id={cfg.fluido} rotulo={dadosFluido(cfg.fluido).rotulo} /></legend>
        <EscolhaFluido cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} />
        {temBluetooth() && (
          <>
            <p class="nota modo-fluido-titulo">Com o manifold conectado, usar nas contas:</p>
            <ModoFluido cfg={cfg} set={set} />
          </>
        )}
      </fieldset>

      <fieldset class="bloco">
        <legend>Tipo de sistema</legend>
        <EscolhaSistema cfg={cfg} set={set} />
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

/** Fluido atual com a botija; tocar abre a biblioteca, com os usados por último na frente. */
export function EscolhaFluido({ cfg, set, prefs, setPrefs, aoEscolher }: Pick<Props, 'cfg' | 'set' | 'prefs' | 'setPrefs'> & { aoEscolher?: () => void }) {
  const escolher = (id: string) => {
    // Com o manifold ligado em outro gás, escolher aqui é escolher à mão: a próxima leitura não pode desfazer.
    const bt = situacaoManifold();
    const gas = bt.leitura && (bt.estado === 'lendo' || bt.reconectando) ? bt.leitura.fluido : null;
    set({ fluido: id, ...(gas && idDoFluido(gas) !== id ? { fluidoManual: true } : {}) });
    setPrefs({ fluidosRecentes: registrarFluido(prefs.fluidosRecentes, id) });
    aoEscolher?.();
  };
  const recentes = prefs.fluidosRecentes.includes(cfg.fluido) ? prefs.fluidosRecentes : [cfg.fluido, ...prefs.fluidosRecentes].slice(0, 4);
  return <TrocaFluido valor={cfg.fluido} aoEscolher={escolher} recentes={recentes} />;
}

/** Tipo de sistema (perfil), com a faixa de temperatura do ambiente quando o perfil tem. */
export function EscolhaSistema({ cfg, set }: Pick<Props, 'cfg' | 'set'>) {
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  return (
    <>
      <div class="lista-radio">
        {cfg.perfis.map((p) => (
          <label class={`radio ${p.id === perfil.id ? 'ativo' : ''}`}>
            <input type="radio" name="perfil" value={p.id} checked={p.id === perfil.id} onChange={() => set({ perfil: p.id })} />
            <span>{nomePerfil(p)}</span>
          </label>
        ))}
      </div>
      <TempAmbiente perfil={perfil} aoMudar={(tAmbiente) => set({ perfis: comTempAmbiente(cfg.perfis, perfil.id, tAmbiente) })} />
      {perfil.id === 'adega' && (
        <Expansivel titulo="Temperatura pelos vinhos do cliente" resumo={cfg.vinhos.length ? `${cfg.vinhos.length} escolhido${cfg.vinhos.length > 1 ? 's' : ''}` : undefined}>
          <VinhosCliente tipos={cfg.vinhos} aoMudarTipos={(vinhos) => set({ vinhos })} faixaAtual={perfil.tAmbiente}
            aoAplicar={(f) => set({ perfis: comTempAmbiente(cfg.perfis, 'adega', f) })} />
        </Expansivel>
      )}
      <p class="nota">Carga: {perfil.carga}.{perfil.observacao ? ` ${perfil.observacao}` : ''}</p>
    </>
  );
}

export type ItemEscolha = 'fluido' | 'sistema' | 'unidade' | 'altitude';

export const TITULO_ESCOLHA: Record<ItemEscolha, string> = {
  fluido: 'Fluido refrigerante', sistema: 'Tipo de sistema', unidade: 'Unidade do manômetro', altitude: 'Altitude do local',
};

/**
 * Só a escolha de um item do cabeçalho (o que foi tocado), para trocar sem abrir tudo.
 * Fluido e unidade fecham a folha ao tocar; sistema e altitude ficam abertos (há faixa e GPS para ajustar).
 */
export function EscolhaDoCabecalho({ item, cfg, set, prefs, setPrefs, aoFechar, aoVerTudo }: Pick<Props, 'cfg' | 'set' | 'prefs' | 'setPrefs'> & {
  item: ItemEscolha; aoFechar: () => void; aoVerTudo: () => void;
}) {
  return (
    <div class="escolha-cabecalho">
      {item === 'fluido' && <EscolhaFluido cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} aoEscolher={aoFechar} />}
      {item === 'sistema' && <EscolhaSistema cfg={cfg} set={set} />}
      {item === 'unidade' && <EscolhaUnidade valor={cfg.unidade} aoEscolher={(unidade) => { set({ unidade }); aoFechar(); }} />}
      {item === 'altitude' && (
        <>
          <LinhaAltitudeGps prefs={prefs} setPrefs={setPrefs} />
          <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />
        </>
      )}
      <button type="button" class="escolha-ver-tudo" onClick={aoVerTudo}>
        Equipamento e local completo<Icone nome="direita" tamanho={18} />
      </button>
    </div>
  );
}

function LinhaAltitudeGps({ prefs, setPrefs }: Pick<Props, 'prefs' | 'setPrefs'>) {
  return (
    <div class="linha-auto">
      <span class="linha-auto-icone icone-baixa"><Icone nome="local" /></span>
      <span class="linha-auto-texto">
        <span class="linha-auto-titulo">Altitude pelo GPS</span>
        <span class="linha-auto-sub">Atualiza sozinha quando o app abre</span>
      </span>
      <Chave ligada={prefs.altitudeAutomatica} rotulo="Altitude pelo GPS" aoMudar={(v) => setPrefs({ altitudeAutomatica: v })} />
    </div>
  );
}

/** Chaves das automações do local: altitude pelo GPS e ar externo pela previsão. */
export function AutomacoesLocal({ prefs, setPrefs, arExterno }: Pick<Props, 'prefs' | 'setPrefs' | 'arExterno'>) {
  return (
    <div class="grupo-auto">
      <LinhaAltitudeGps prefs={prefs} setPrefs={setPrefs} />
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
