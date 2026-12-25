/**
 * Diagnóstico por sintoma: no topo do Diagnóstico o técnico toca no que o cliente relatou e vê,
 * numa folha, as causas mais comuns em ordem e o que medir primeiro. O relato fica no atendimento
 * e o Resultado marca as hipóteses que combinam com ele.
 */
import { comCaminho } from './caminhos';
import type { Perfil } from '../core/perfis';
import { SINTOMAS, causasDoSintoma, medirPrimeiro, type Sintoma } from '../core/sintomas';
import { Folha } from './comp/Folha';
import { Expansivel } from './comp/Expansivel';
import { Icone } from './comp/Icone';
import { EXTRAS, OBRIGATORIOS } from './leituras';

const ROTULOS: Record<string, string> = Object.fromEntries([
  ...OBRIGATORIOS.map((o) => [o.k, o.rotulo.replace(/ \(.*\)$/, '')]),
  ...EXTRAS.map((e) => [e.k, e.rotulo.replace(/, bulbo seco$/, '').replace(/ \(ou da câmara\)/, '')]),
]);

/** Linha do relato do cliente: uma linha compacta para escolher, ou o relato escolhido com as causas. */
export function CartaoSintoma({ atual, aoAbrirLista, aoVer, aoLimpar }: {
  atual: Sintoma | undefined;
  /** Abre a folha com os relatos para escolher. */
  aoAbrirLista: () => void;
  aoVer: () => void;
  aoLimpar: () => void;
}) {
  if (atual) {
    return (
      <section class="cartao sintoma-cartao escolhido">
        <span class="sintoma-rotulo">Relato do cliente</span>
        <div class="sintoma-linha">
          <strong class="sintoma-nome">{atual.rotulo}</strong>
          <button type="button" class="botao botao-texto" onClick={aoLimpar}>Trocar</button>
        </div>
        <button type="button" class="botao botao-secundario sintoma-ver" onClick={aoVer}>
          Causas e o que medir primeiro<Icone nome="direita" tamanho={18} />
        </button>
      </section>
    );
  }
  return (
    <button type="button" class="cartao sintoma-cartao sintoma-linha-compacta" onClick={aoAbrirLista}>
      <span class="sintoma-compacto-texto">
        <span class="sintoma-compacto-titulo">Relato do cliente <small>(opcional)</small></span>
        <span class="sintoma-compacto-sub">Toque para escolher o que o cliente contou.</span>
      </span>
      <Icone nome="direita" tamanho={18} />
    </button>
  );
}

/** Folha com os relatos mais comuns: escolher um abre as causas e o que medir primeiro. */
export function FolhaEscolhaRelato({ aberta, aoEscolher, aoFechar }: { aberta: boolean; aoEscolher: (s: Sintoma) => void; aoFechar: () => void }) {
  return (
    <Folha aberta={aberta} titulo="O que o cliente relata?" aoFechar={aoFechar}>
      <p class="nota ajuda">Toque no que o cliente contou: o app mostra as causas mais comuns, em ordem, e o que medir primeiro.</p>
      <div class="chips sintoma-chips">
        {SINTOMAS.map((s) => (
          <button type="button" class="chip" onClick={() => aoEscolher(s)}>{s.curto}</button>
        ))}
      </div>
    </Folha>
  );
}

/** Folha com as causas do relato para o tipo de sistema escolhido. */
export function FolhaSintoma({ aberta, sintoma, perfil, aoFechar }: {
  aberta: boolean;
  sintoma: Sintoma | undefined;
  perfil: Perfil;
  aoFechar: () => void;
}) {
  if (!sintoma) return null;
  const causas = causasDoSintoma(sintoma, perfil);
  const primeiro = medirPrimeiro(sintoma, perfil);
  return (
    <Folha aberta={aberta} titulo={sintoma.rotulo} aoFechar={aoFechar} rotuloFechar="Medir">
      <p class="nota">{perfil.nome}. Das causas mais comuns para as menos comuns.</p>
      {sintoma.seguranca && (
        <div class="alerta atencao" role="note"><Icone nome="alerta" /><p>{sintoma.seguranca}</p></div>
      )}
      <section class="sintoma-primeiro">
        <h3>Medir primeiro</h3>
        <ol>{primeiro.map((t) => <li>{t}</li>)}</ol>
      </section>
      <section class="sintoma-causas">
        <h3>Causas prováveis</h3>
        {causas.map((c, i) => (
          <div class="sintoma-causa">
            <span class="hipotese-posicao" aria-hidden="true">{i + 1}</span>
            <Expansivel titulo={c.nome} aberto={i === 0}>
              <p>{c.verificar}</p>
              {c.cuidado && <p class="sintoma-cuidado"><Icone nome="alerta" tamanho={16} />Parte elétrica: desligue e confirme sem tensão antes de mexer.</p>}
              {c.campos && c.campos.length > 0 && (
                <p class="sintoma-campos"><strong>Ajuda a confirmar:</strong> {c.campos.map((k) => ROTULOS[k] ?? k).join(' · ')}</p>
              )}
            </Expansivel>
          </div>
        ))}
      </section>
      <p class="nota">{comCaminho('As leituras que ajudam neste relato já sobem para o topo do Diagnóstico. No Resultado, as hipóteses que combinam com o relato ficam marcadas.')}</p>
      <button type="button" class="botao botao-principal" onClick={aoFechar}>Ir para as leituras</button>
    </Folha>
  );
}
