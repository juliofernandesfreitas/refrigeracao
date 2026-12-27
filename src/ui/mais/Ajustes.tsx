import type { Tema } from '../tema';
import { TEMAS } from '../tema';
import { useState } from 'preact/hooks';
import { SecaoMenu, ItemMenu, LinhaMenu } from '../comp/Menu';
import { Chave } from '../comp/Chave';
import { SeletorModoDiagnostico } from '../comp/SeletorModoDiagnostico';
import { useDicas } from '../dicas';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { useModoTeste } from '../../bluetooth/teste';
import { ESTILOS_BARRA, type EstiloBarra } from '../barra';
import { NOME_MOTOR, useDesenhoEscolhido } from '../simulador/motorGrafico';

/** Telas que abrem a partir de Ajustes (com botão Voltar no topo). */
export const SUBTELAS = {
  aparencia: 'Aparência',
  atualizacoes: 'Atualizações e versões',
  dados: 'Dados e exportação',
  sobre: 'Sobre o app',
  barra: 'Estilo da barra de baixo',
  relatos: 'Relatos na fila',
  ajuda: 'Central de ajuda',
} as const;

export type Subtela = keyof typeof SUBTELAS;

interface Props {
  tema: Tema;
  estiloBarra: EstiloBarra;
  /** Ponto vermelho: novidade não vista ou atualização esperando. */
  avisoAtualizacao: boolean;
  /** Resumo do equipamento (ex.: "R410A · AC capilar · 760 m"). */
  equipamento: string;
  unidade: string;
  abrir: (s: Subtela) => void;
  abrirEquipamento: () => void;
  /** Quantos relatos esperam para ser enviados e quantos há no total. */
  relatos: { fila: number; total: number };
  abrirRelato: () => void;
}

/** Ajustes: lista única e plana, em ordem de uso (sem grupos que abrem e fecham). */
export function Ajustes({ tema, estiloBarra, avisoAtualizacao, equipamento, unidade, abrir, abrirEquipamento, relatos, abrirRelato }: Props) {
  const atualizacao = useAtualizacao();
  const dicas = useDicas();
  const [modoTeste, definirModoTeste] = useModoTeste();
  const [desenho, definirDesenho] = useDesenhoEscolhido();
  const [reexibidas, setReexibidas] = useState(false);
  return (
    <>
      <SecaoMenu titulo="Equipamento e medição" id="ajustes-medicao">
        <ItemMenu icone="local" titulo="Equipamento e local" sub={equipamento} aoTocar={abrirEquipamento} />
        <ItemMenu icone="ajustes" titulo="Unidade do manômetro" sub="Pressões em todas as telas" valor={unidade} aoTocar={abrirEquipamento} />
      </SecaoMenu>

      <SecaoMenu titulo="Diagnóstico" id="ajustes-diagnostico">
        <SeletorModoDiagnostico />
        <p class="modo-lista-nota">Medição, leituras, gráficos, SA, SR e alarmes funcionam nos três modos.</p>
      </SecaoMenu>

      <SecaoMenu titulo="Simulador" id="ajustes-simulador">
        <LinhaMenu icone="ajustes" titulo="Desenho do simulador" sub="Na página do Simulador e na tela cheia. O Vulkan só funciona no aplicativo do Android" empilhar>
          <div class="simulador-motor" role="group" aria-label="Desenho do simulador">
            {(['canvas', 'vulkan'] as const).map((m) => (
              <button type="button" key={m} aria-pressed={desenho === m} onClick={() => definirDesenho(m)}>{NOME_MOTOR[m]}</button>
            ))}
          </div>
        </LinhaMenu>
      </SecaoMenu>

      <SecaoMenu titulo="Aparência" id="ajustes-aparencia">
        <ItemMenu icone="sol" titulo={SUBTELAS.aparencia} sub="Tema, cabeçalho, contorno e taxa da tela" valor={TEMAS.find((t) => t.id === tema)?.nome} aoTocar={() => abrir('aparencia')} />
        <ItemMenu icone="barra" titulo={SUBTELAS.barra} sub="Como a barra de baixo anima" valor={ESTILOS_BARRA.find((e) => e.id === estiloBarra)?.nome} aoTocar={() => abrir('barra')} />
      </SecaoMenu>

      <SecaoMenu titulo="Ajuda e dicas" id="ajustes-dicas">
        <ItemMenu icone="ajuda" titulo={SUBTELAS.ajuda} sub="Tire dúvidas e veja as dicas de cada tela" aoTocar={() => abrir('ajuda')} />
        <LinhaMenu icone="ajuda" titulo="Mostrar dicas automaticamente" sub="Um aviso curto na primeira visita a cada tela. O ? no topo abre a dica quando quiser">
          <Chave ligada={dicas.dicasAtivas} rotulo="Mostrar dicas automaticamente" aoMudar={dicas.definirAtivas} />
        </LinhaMenu>
        <LinhaMenu titulo="Reexibir todas as dicas" sub="Volta a mostrar as dicas que você já dispensou" empilhar>
          <button type="button" class="botao botao-secundario" onClick={() => { dicas.reexibirTodas(); setReexibidas(true); }}>Reexibir todas as dicas</button>
          {reexibidas && <p class="nota" role="status">✓ Pronto: as dicas voltarão a aparecer em cada tela.</p>}
        </LinhaMenu>
      </SecaoMenu>

      <SecaoMenu titulo="App" id="ajustes-app">
        <ItemMenu icone="atualizar" titulo={SUBTELAS.atualizacoes}
          sub={atualizacao.automatica ? 'Automáticas ativadas · o que mudou em cada versão' : 'Só quando você mandar · o que mudou em cada versão'}
          aviso={avisoAtualizacao} aoTocar={() => abrir('atualizacoes')} />
        <ItemMenu icone="dados" titulo={SUBTELAS.dados} sub="Guardar ou passar ajustes e atendimentos" aoTocar={() => abrir('dados')} />
        <ItemMenu icone="alerta" titulo="Relatar problema ou ideia" sub="Erro ou sugestão, com versão e tela já anexadas" aoTocar={abrirRelato} />
        {relatos.total > 0 && (
          <ItemMenu icone="enviar" titulo={SUBTELAS.relatos} sub="Mandar, copiar ou apagar o que você relatou"
            valor={relatos.fila > 0 ? `${relatos.fila} para enviar` : 'tudo enviado'} aviso={relatos.fila > 0} aoTocar={() => abrir('relatos')} />
        )}
        <LinhaMenu icone="ajustes" titulo="Modo de teste dos instrumentos" sub="Manifold, vacuômetro e alicate de mentira mandam leituras que mudam sozinhas. Desligue para usar os aparelhos de verdade">
          <Chave ligada={modoTeste} rotulo="Modo de teste dos instrumentos" aoMudar={definirModoTeste} />
        </LinhaMenu>
        <ItemMenu icone="info" titulo={SUBTELAS.sobre} sub="Onde roda, referências e avisos" aoTocar={() => abrir('sobre')} />
      </SecaoMenu>

      <p class="rodape">{TEMAS.find((t) => t.id === tema)?.nome} · Funciona sem internet</p>
    </>
  );
}
