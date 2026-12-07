import { useLayoutEffect, useState } from 'preact/hooks';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { dataHora, type Atendimento } from './atendimentos';

/** Cartão no fim do Resultado e da Estática: mostra se o atendimento já foi salvo e abre a folha de salvar. */
export function CartaoSalvar({ atual, aoAbrir }: { atual: Atendimento | undefined; aoAbrir: () => void }) {
  return (
    <section class="cartao salvar-cartao">
      <h2 class="cartao-titulo">Guardar o atendimento</h2>
      <p class="nota">
        {atual
          ? `Continuando "${atual.local || 'sem local'}", salvo em ${dataHora(atual.atualizado)}. Salve de novo para guardar o que mudou.`
          : 'Guarda no celular as leituras do Diagnóstico, da Estática e do vácuo, com o resultado de agora. Depois dá para abrir, continuar ou enviar.'}
      </p>
      <button type="button" class="botao botao-principal" onClick={aoAbrir}><Icone nome="prancheta" />{atual ? 'Salvar alterações' : 'Salvar atendimento'}</button>
    </section>
  );
}

/** Faixa no topo das leituras quando um atendimento salvo está sendo continuado. */
export function AvisoContinuando({ atual, aoNovo }: { atual: Atendimento; aoNovo: () => void }) {
  return (
    <div class="continuando" role="status">
      <Icone nome="prancheta" />
      <span class="continuando-texto"><strong>{atual.local || 'Atendimento sem local'}</strong><small>Continuando, salvo em {dataHora(atual.atualizado)}</small></span>
      <button type="button" class="botao botao-texto" onClick={aoNovo}>Começar outro</button>
    </div>
  );
}

interface FolhaProps {
  aberta: boolean;
  aoFechar: () => void;
  atual: Atendimento | undefined;
  /** `novo` = salvar como outro atendimento, mesmo continuando um salvo. */
  aoSalvar: (dados: { local: string; obs: string; novo: boolean }) => void;
}

/** Folha com o local (ou cliente) e uma observação, as duas opcionais. */
export function FolhaSalvar({ aberta, aoFechar, atual, aoSalvar }: FolhaProps) {
  const [local, setLocal] = useState('');
  const [obs, setObs] = useState('');
  useLayoutEffect(() => {
    if (aberta) { setLocal(atual?.local ?? ''); setObs(atual?.obs ?? ''); }
  }, [aberta]);
  const salvar = (novo: boolean) => aoSalvar({ local: local.trim(), obs: obs.trim(), novo });
  return (
    <Folha aberta={aberta} titulo={atual ? 'Salvar alterações' : 'Salvar atendimento'} aoFechar={aoFechar} rotuloFechar="Cancelar">
      <label class="campo-livre">
        <span class="campo-rotulo">Local ou cliente</span>
        <input type="text" value={local} autocomplete="off" enterKeyHint="next" placeholder="Ex.: Padaria Central, câmara 2"
          onInput={(e) => setLocal((e.currentTarget as HTMLInputElement).value)} />
      </label>
      <label class="campo-livre">
        <span class="campo-rotulo">Observação</span>
        <textarea rows={3} value={obs} placeholder="O que foi feito, peças, o que falta"
          onInput={(e) => setObs((e.currentTarget as HTMLTextAreaElement).value)} />
      </label>
      <p class="nota ajuda">Os dois são opcionais. Fluido, tipo de sistema, altitude e todas as leituras entram sozinhos.</p>
      <div class="dados-acoes">
        <button type="button" class="botao botao-principal" onClick={() => salvar(false)}>{atual ? 'Salvar alterações' : 'Salvar'}</button>
        {atual && <button type="button" class="botao botao-secundario" onClick={() => salvar(true)}>Salvar como novo</button>}
      </div>
    </Folha>
  );
}
