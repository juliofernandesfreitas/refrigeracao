import { useAtualizacao, VERSAO } from '../../atualizacao/atualizador';
import { dataDaVersao } from '../../atualizacao/regras';
import { VERSAO_ATUAL } from '../novidades';
import { resolucaoFisica, useTaxaTela } from '../taxaTela';

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div class="sobre-dado">
      <dt>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

/** Informações do app: versão, onde roda e de onde vêm os números. */
export function SobreApp() {
  const a = useAtualizacao();
  const taxa = useTaxaTela();
  const resolucao = resolucaoFisica(screen.width, screen.height, window.devicePixelRatio || 1);
  return (
    <>
      <section class="cartao sobre">
        <h2 class="sobre-nome">Refrigeração</h2>
        <p class="nota">Diagnóstico de refrigeração e ar-condicionado para uso em campo.</p>
        <dl class="sobre-dados">
          <Dado rotulo="Versão" valor={VERSAO_ATUAL} />
          <Dado rotulo="Atualizada em" valor={dataDaVersao(VERSAO)} />
          <Dado rotulo="Rodando como" valor={a.nativo ? 'App Android (APK)' : 'App web'} />
          <Dado rotulo="Sem internet" valor="Funciona" />
          {resolucao && <Dado rotulo="Tela" valor={resolucao} />}
          <Dado rotulo="Fluidez medida" valor={taxa === null ? 'medindo…' : `${taxa} quadros/s`} />
        </dl>
      </section>
      <section class="cartao">
        <h2 class="cartao-titulo">De onde vêm os números</h2>
        <ul class="novidade-itens">
          <li>Tabelas pressão × temperatura calculadas com o CoolProp, com ponto de orvalho e de bolha para gases com glide.</li>
          <li>Pressão corrigida pela altitude do local, também para manifold digital.</li>
          <li>Faixas de SA, SR e demais valores editáveis em Mais › Faixas de referência.</li>
        </ul>
        <p class="nota sobre-aviso">O resultado é apoio ao diagnóstico. Confira sempre com o manual do fabricante do equipamento.</p>
      </section>
    </>
  );
}
