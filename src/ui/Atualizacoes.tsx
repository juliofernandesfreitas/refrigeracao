import { useState } from 'preact/hooks';
import {
  atualizarAgora, definirAutomatica, procurarAtualizacao, useAtualizacao, VERSAO, type Fase,
} from '../atualizacao/atualizador';
import { apkDoDesenho, apkDosRecursos, apkQueFalta, dataDaVersao, linhaApkInstalado, linkDoApk, nomeApk } from '../atualizacao/regras';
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
  'precisa-apk': 'A nova versão precisa do APK novo. Instale o APK mais recente.',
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

/** Faixa no topo da tela quando há atualização nova. */
export function AvisoAtualizacao() {
  const a = useAtualizacao();
  const falta = apkQueFalta(a.apk, a.fase === 'precisa-apk' ? a.nova?.apkMinimo : 0);
  // O X vale para aquele APK pedido (lembrado no aparelho): só volta se o APK pedido for outro.
  const [fechadoApk, setFechadoApk] = useState(() => lerApkFechado());
  const [fechadoTela, setFechadoTela] = useState(false);
  const fechado = falta > 0 ? fechadoApk === falta : fechadoTela;
  const setFechado = (_: boolean) => {
    if (falta > 0) { guardarApkFechado(falta); setFechadoApk(falta); } else setFechadoTela(true);
  };
  const apkNovo = useApkParaBaixar(fechado ? 0 : falta);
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
  const falta = apkQueFalta(a.apk, a.fase === 'precisa-apk' ? a.nova?.apkMinimo : 0);
  const recursos = falta > 0 ? 0 : apkDosRecursos(a.apk);
  const desenho = falta > 0 ? 0 : apkDoDesenho(a.apk);
  return (
    <section class="cartao atualizacoes">
      <h2 class="cartao-titulo">Atualizações</h2>
      <p class="atualizacoes-versao">{a.nativo ? 'Telas do app: versão' : 'Versão'} {VERSAO_ATUAL}</p>
      <p class="atualizacoes-data">De {dataDaVersao(VERSAO)}{a.nativo ? ' · app Android' : ' · web'}</p>
      {/* Com o APK em dia não mostra nada do APK: dois números só confundem. */}
      {linhaApkInstalado(a.apk, falta, recursos || desenho) && <p class="atualizacoes-versao">{linhaApkInstalado(a.apk, falta, recursos || desenho)}</p>}

      <div class="linha-auto">
        <span class="linha-auto-texto">
          <span class="linha-auto-titulo">Ativar atualizações automáticas</span>
          <span class="linha-auto-sub">{a.automatica ? 'Procura e instala ao abrir o app' : 'Só quando você tocar em "Atualizar"'}</span>
        </span>
        <Chave ligada={a.automatica} rotulo="Ativar atualizações automáticas" aoMudar={definirAutomatica} />
      </div>

      <p class={`atualizacoes-estado${temNova ? ' nova' : ''}`} aria-live="polite">
        {(falta || recursos || desenho) && a.fase === 'atual' ? 'As telas estão em dia. O APK, não.' : TEXTO[a.fase]}
        {temNova && a.nova && <> Versão de {dataDaVersao(a.nova.versao)}.</>}
      </p>

      {falta > 0 && <BaixarApk instalado={a.apk} preciso={falta} />}
      {recursos > 0 && (
        <>
          <p class="nota">O app funciona com este APK. Só o simulador em Vulkan precisa do {nomeApk(recursos)} ou mais novo.</p>
          <BaixarApk instalado={a.apk} preciso={recursos} />
        </>
      )}

      {desenho > 0 && (
        <>
          <p class="nota">O app funciona com este APK, mas o simulador em Vulkan ainda mostra o desenho antigo. O novo vem no APK {nomeApk(desenho)}.</p>
          <BaixarApk instalado={a.apk} preciso={desenho} />
        </>
      )}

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
