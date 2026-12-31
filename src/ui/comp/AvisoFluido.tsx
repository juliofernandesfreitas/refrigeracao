/**
 * Avisa quando o gás do manifold e o do app não são o mesmo, e deixa resolver com um toque:
 * seguir o manifold, ficar com o fluido escolhido à mão ou abrir a lista de fluidos.
 */
import type { Config } from '../config';
import { fluido as dadosFluido } from '../../core/saturacao';
import { avisoDoFluido, idDoFluido, nomeDoGas } from '../../core/fluidoManifold';
import { Icone } from './Icone';
import { fecharAvisoFluido, useAvisoFechado } from '../avisoFluidoFechado';

/** O que as telas ao vivo precisam para trocar o fluido das contas. */
export interface AcoesFluido {
  aoMudar: (m: Partial<Config>) => void;
  /** Abre a folha "Fluido das contas" com a lista. */
  aoEscolher: () => void;
}

interface Props {
  cfg: Config;
  /** Gás que o manifold mandou (texto do aparelho). */
  gas: string | null;
  acoes: AcoesFluido;
  /** Tema Manifold: a leitura e o Diagnóstico são a mesma tela, então as contas já usam o gás do aparelho. */
  contaUnica?: boolean;
}

export function AvisoFluido({ cfg, gas, acoes, contaUnica }: Props) {
  const fechado = useAvisoFechado();
  const aviso = avisoDoFluido(gas, cfg);
  const chave = `${aviso}|${idDoFluido(gas) ?? gas}|${cfg.fluido}`;
  if (aviso === 'nada' || fechado === chave) return null;
  const id = idDoFluido(gas);
  const doApp = dadosFluido(cfg.fluido).rotulo;
  const doManifold = nomeDoGas(gas!);
  return (
    <div class="aviso-fluido" role="note">
      <Icone nome="alerta" />
      <div class="aviso-fluido-corpo">
        {aviso === 'manual-diferente' && (
          <p>Contas com <b>{doApp}</b>, escolhido à mão. O manifold está em <b>{doManifold}</b>: a saturação, o SA e o SR do visor dele não valem para este gás.</p>
        )}
        {aviso === 'app-diferente' && contaUnica && <p>As contas usam <b>{doManifold}</b>, o gás do manifold. No app estava <b>{doApp}</b>. Qual gás está no sistema?</p>}
        {aviso === 'app-diferente' && !contaUnica && <p>O manifold está em <b>{doManifold}</b> e o Diagnóstico em <b>{doApp}</b>. Qual gás está no sistema?</p>}
        {aviso === 'desconhecido' && <p>O manifold está em <b>{doManifold}</b>, que o app não tem. As contas usam <b>{doApp}</b>, o fluido do app.</p>}
        <div class="aviso-fluido-botoes">
          {id && <button type="button" class="botao botao-secundario botao-pilula" onClick={() => acoes.aoMudar({ fluido: id, fluidoManual: false })}>{doManifold} do manifold</button>}
          {aviso !== 'manual-diferente' && <button type="button" class="botao botao-secundario botao-pilula" onClick={() => acoes.aoMudar({ fluidoManual: true })}>{doApp} à mão</button>}
          <button type="button" class="botao botao-secundario botao-pilula" onClick={acoes.aoEscolher}>Outro fluido</button>
        </div>
      </div>
      <button type="button" class="aviso-fluido-fechar" aria-label="Fechar aviso" onClick={() => fecharAvisoFluido(chave)}>
        <Icone nome="fechar" tamanho={20} />
      </button>
    </div>
  );
}
