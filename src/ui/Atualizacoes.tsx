import { useState } from 'preact/hooks';
import {
  atualizarAgora, definirAutomatica, procurarAtualizacao, useAtualizacao, VERSAO, type Fase,
} from '../atualizacao/atualizador';
import { instalarApkNovo, useApkNovo } from '../atualizacao/instalarApk';
import { APK_COM_ATUALIZADOR, apkDoAtualizador, apkDosRecursos, apkQueFalta, dataDaVersao, linhaApkInstalado, linkDoApk, nomeApk } from '../atualizacao/regras';
import { BaixarApk, useApkParaBaixar } from './BaixarApk';
import { Chave } from './comp/Chave';
import { Icone } from './comp/Icone';
import { VERSAO_ATUAL } from './novidades';

const TEXTO: Record<Fase, string> = {
  parado: 'Toque em "Procurar atualização" para ver se há versão nova.',
  procurando: 'Procurando atualização…',
  atual: 'Você está na versão mais nova.',
  disponivel: 'Nova atualização disponível.',
  baixando: 'Baixando a atualização…',
  pronta: 'Atualização baixada. Entra sozinha quando você sair e voltar ao app, ou toque em "Atualizar agora".',
  'precisa-apk': 'A nova versão precisa do APK novo. Aguarde a publicação do APK ou use o botão de instalação quando disponível.',
  'nao-verificado': 'Não foi possível confirmar a compatibilidade do APK com a atualização. Nenhuma atualização das telas foi aplicada.',
  'sem-acesso': 'Não deu para procurar agora (sem internet ou site fora do ar).',
  'erro-baixar': 'Achou a versão nova, mas não deu para baixar. Toque em "Procurar atualização" para tentar de novo.',
};

const CHAVE_APK_FECHADO = 'refrigeracao.avisoApkFechado.v1';
function lerApkFechado(): number {
  try { return Number(localStorage.getItem(CHAVE_APK_FECHADO)) || 0; } catch { return 0; }
}
function guardarApkFechado(n: number): void {
  try { localStorage.setItem(CHAVE_APK_FECHADO, String(n)); } catch { /* sem armazenamento: vale só nesta tela */ }
}

/** O APK novo, com o botão que baixa e instala. `curto`: a faixa do topo; senão, o cartão de Ajustes. */
function ApkNovo({ curto = false }: { curto?: boolean }) {
  const { fase, novo, porcento, erro } = useApkNovo();
  if (!novo) return null;
  const nome = nomeApk(novo.numero);
  const ocupado = fase === 'baixando' || fase === 'instalando';
  const texto = fase === 'baixando' ? `Baixando o ${nome}: ${porcento}%`
    : fase === 'instalando' ? 'Instalando. O app fecha sozinho; depois é só abrir de novo.'
      : fase === 'falhou' ? erro
        : `Versão ${nome} pronta para instalar.`;
  const botao = (
    <button type="button" class={`botao ${curto ? 'botao-pilula ' : ''}botao-principal`} disabled={ocupado} onClick={() => void instalarApkNovo()}>
      {fase === 'falhou' ? 'Tentar de novo' : ocupado ? 'Aguarde…' : 'Instalar'}
    </button>
  );
  if (curto) return <><p aria-live="polite">{texto}</p>{botao}</>;
  return (
    <div class="baixar-apk">
      <p aria-live="polite"><strong>{texto}</strong></p>
      <p class="nota">Tem novidade que não vem com as telas, como o motor do simulador. Na primeira vez, o Android pede para liberar o app. Seus dados continuam.</p>
      {botao}
      {fase === 'falhou' && <a class="botao" href={linkDoApk(novo.numero)} target="_blank" rel="noopener">Baixar pelo navegador</a>}
    </div>
  );
}

/** Faixa no topo da tela quando há atualização nova. */
export function AvisoAtualizacao() {
  const a = useAtualizacao();
  const falta = apkQueFalta(a.apk, a.fase === 'precisa-apk' ? Math.max(a.nova?.apkMinimo ?? 0, APK_COM_ATUALIZADOR) : 0);
  // O X vale para aquele APK pedido (lembrado no aparelho): só volta se o APK pedido for outro.
  const [fechadoApk, setFechadoApk] = useState(() => lerApkFechado());
  const [fechadoTela, setFechadoTela] = useState(false);
  const fechado = falta > 0 ? fechadoApk === falta : fechadoTela;
  const setFechado = (_: boolean) => {
    if (falta > 0) { guardarApkFechado(falta); setFechadoApk(falta); } else setFechadoTela(true);
  };
  const apkNovo = useApkParaBaixar(fechado ? 0 : falta);
  // O APK novo vem antes das telas: ele já traz as telas junto.
  const instalar = useApkNovo();
  if (instalar.novo && fechadoApk !== instalar.novo.numero) {
    const n = instalar.novo.numero;
    return (
      <div class="aviso-atualizacao" role="status">
        <Icone nome={instalar.fase === 'falhou' ? 'alerta' : 'ok'} />
        <ApkNovo curto />
        <button type="button" class="aviso-fechar" aria-label="Fechar aviso" onClick={() => { guardarApkFechado(n); setFechadoApk(n); }}>×</button>
      </div>
    );
  }
  if (fechado) return null;
  if (falta > 0 && a.fase !== 'disponivel' && a.fase !== 'pronta') {
    return (
      <div class="aviso-atualizacao" role="status">
        <Icone nome="alerta" />
        <p>O APK deste celular é antigo ({nomeApk(a.apk)}). Falta instalar o {nomeApk(apkNovo)}.</p>
        <a class="botao botao-pilula botao-principal" href={linkDoApk(apkNovo)} target="_blank" rel="noopener">Baixar</a>
        <button type="button" class="aviso-fechar" aria-label="Fechar aviso" onClick={() => setFechado(true)}>×</button>
      </div>
    );
  }
  if (a.fase !== 'disponivel' && a.fase !== 'pronta' && a.fase !== 'precisa-apk') return null;
  const temBotao = a.fase !== 'precisa-apk';
  return (
    <div class="aviso-atualizacao" role="status">
      <Icone nome={temBotao ? 'ok' : 'alerta'} />
      <p>{temBotao ? 'Nova atualização disponível.' : 'Há um APK novo para instalar.'}</p>
      {temBotao && <button type="button" class="botao botao-pilula botao-principal" onClick={() => void atualizarAgora()}>Atualizar</button>}
      <button type="button" class="aviso-fechar" aria-label="Fechar aviso" onClick={() => setFechado(true)}>×</button>
    </div>
  );
}

/** Cartão em Ajustes: atualizações automáticas (chave), procurar atualização e atualizar. */
export function CartaoAtualizacoes() {
  const a = useAtualizacao();
  const ocupado = a.fase === 'procurando' || a.fase === 'baixando';
  const temNova = a.fase === 'disponivel' || a.fase === 'pronta' || (a.fase === 'baixando' && !a.automatica);
  const falta = apkQueFalta(a.apk, a.fase === 'precisa-apk' ? Math.max(a.nova?.apkMinimo ?? 0, APK_COM_ATUALIZADOR) : 0);
  const recursos = falta > 0 ? 0 : apkDosRecursos(a.apk);
  const manual = falta > 0 ? 0 : apkDoAtualizador(a.apk);
  const instalar = useApkNovo();
  return (
    <section class="cartao atualizacoes">
      <h2 class="cartao-titulo">Atualizações</h2>
      <p class="atualizacoes-versao">{a.nativo ? 'Telas do app: versão' : 'Versão'} {VERSAO_ATUAL}</p>
      <p class="atualizacoes-data">De {dataDaVersao(VERSAO)}{a.nativo ? ' · app Android' : ' · web'}</p>
      {/* Com o APK em dia não mostra nada do APK: dois números só confundem. */}
      {linhaApkInstalado(a.apk, falta, recursos || manual) && <p class="atualizacoes-versao">{linhaApkInstalado(a.apk, falta, recursos || manual)}</p>}

      <div class="linha-auto">
        <span class="linha-auto-texto">
          <span class="linha-auto-titulo">Ativar atualizações automáticas</span>
          <span class="linha-auto-sub">{a.automatica ? 'Procura e instala ao abrir o app' : 'Só quando você tocar em "Atualizar"'}</span>
        </span>
        <Chave ligada={a.automatica} rotulo="Ativar atualizações automáticas" aoMudar={definirAutomatica} />
      </div>

      <p class={`atualizacoes-estado${temNova ? ' nova' : ''}`} aria-live="polite">
        {(falta || recursos || manual) && a.fase === 'atual' ? 'As telas estão em dia. O APK, não.' : TEXTO[a.fase]}
        {temNova && a.nova && <> Versão de {dataDaVersao(a.nova.versao)}.</>}
      </p>

      {falta > 0 && <BaixarApk instalado={a.apk} preciso={falta} />}
      {recursos > 0 && (
        <>
          <p class="nota">O app funciona com este APK. Só o simulador em Vulkan precisa do {nomeApk(recursos)} ou mais novo.</p>
          <BaixarApk instalado={a.apk} preciso={recursos} />
        </>
      )}

      {manual > 0 && (
        <>
          <p class="nota">Instale o {nomeApk(APK_COM_ATUALIZADOR)} ou mais novo à mão mais esta vez. Depois dele, o próprio app baixa e instala.</p>
          <BaixarApk instalado={a.apk} preciso={manual} />
        </>
      )}

      <ApkNovo />

      <div class="atualizacoes-acoes">
        {temNova
          ? <button type="button" class="botao botao-principal" disabled={ocupado} onClick={() => void atualizarAgora()}>
              {a.fase === 'baixando' ? 'Baixando…' : a.fase === 'pronta' ? 'Atualizar agora' : 'Atualizar'}
            </button>
          : <button type="button" class="botao botao-principal" disabled={ocupado} onClick={() => void procurarAtualizacao()}>
              {a.fase === 'procurando' ? 'Procurando…' : 'Procurar atualização'}
            </button>}
      </div>
      {temNova && <p class="nota">Ao atualizar, o app recarrega e as leituras digitadas se perdem.</p>}
    </section>
  );
}
