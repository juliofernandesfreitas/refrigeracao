import { useState } from 'preact/hooks';
import { aplicarAgora, procurarAtualizacao, useAtualizacao, VERSAO, type Fase } from '../atualizacao/atualizador';
import { dataDaVersao } from '../atualizacao/regras';
import { Icone } from './comp/Icone';

const TEXTO: Record<Fase, string> = {
  parado: 'Procura sozinho ao abrir o app.',
  procurando: 'Procurando versão nova…',
  atual: 'Você está na versão mais nova.',
  baixando: 'Baixando a versão nova…',
  pronta: 'Versão nova baixada. Ela entra sozinha quando você sair e voltar ao app.',
  'precisa-apk': 'Há uma versão nova que precisa do APK novo. Instale o APK mais recente.',
  'sem-acesso': 'Não deu para procurar agora (sem internet ou site fora do ar). Tenta de novo sozinho mais tarde.',
};

/** Faixa discreta no topo da tela quando há versão nova pronta. */
export function AvisoAtualizacao() {
  const a = useAtualizacao();
  const [fechado, setFechado] = useState(false);
  if (fechado || (a.fase !== 'pronta' && a.fase !== 'precisa-apk')) return null;
  return (
    <div class="aviso-atualizacao" role="status">
      <Icone nome={a.fase === 'pronta' ? 'ok' : 'alerta'} />
      <p>{a.fase === 'pronta' ? 'Versão nova pronta. Entra ao reabrir o app.' : 'Há um APK novo para instalar.'}</p>
      {a.fase === 'pronta' && <button type="button" class="botao botao-pilula botao-principal" onClick={() => void aplicarAgora()}>Aplicar agora</button>}
      <button type="button" class="aviso-fechar" aria-label="Fechar aviso" onClick={() => setFechado(true)}>×</button>
    </div>
  );
}

/** Cartão em Ajustes: versão em uso, situação e botão para procurar já. */
export function CartaoAtualizacoes() {
  const a = useAtualizacao();
  const ocupado = a.fase === 'procurando' || a.fase === 'baixando';
  return (
    <section class="cartao atualizacoes">
      <h2 class="cartao-titulo">Atualizações</h2>
      <p class="atualizacoes-versao">Versão de {dataDaVersao(VERSAO)}{a.nativo ? ' (app Android)' : ' (web)'}</p>
      <p class="atualizacoes-estado" aria-live="polite">{TEXTO[a.fase]}</p>
      {a.nova && a.fase !== 'atual' && <p class="nota">Versão publicada: {dataDaVersao(a.nova.versao)}</p>}
      <div class="atualizacoes-acoes">
        {a.fase === 'pronta'
          ? <button type="button" class="botao botao-principal" onClick={() => void aplicarAgora()}>Aplicar agora</button>
          : <button type="button" class="botao botao-principal" disabled={ocupado} onClick={() => void procurarAtualizacao()}>
              {ocupado ? 'Procurando…' : 'Procurar agora'}
            </button>}
      </div>
      {a.nativo && <p class="nota">Ao aplicar agora, o app recarrega e as leituras digitadas se perdem.</p>}
    </section>
  );
}
