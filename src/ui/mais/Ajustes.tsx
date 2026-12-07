import type { Tema } from '../tema';
import { TEMAS } from '../tema';
import { SecaoMenu, ItemMenu } from '../comp/Menu';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { ESTILOS_BARRA, type EstiloBarra } from '../barra';

/** Telas que abrem a partir de Ajustes (com botão Voltar no topo). */
export const SUBTELAS = {
  aparencia: 'Aparência',
  atualizacoes: 'Atualizações e versões',
  dados: 'Dados e exportação',
  sobre: 'Sobre o app',
  barra: 'Estilo da barra de baixo',
  relatos: 'Relatos na fila',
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
  return (
    <>
      <SecaoMenu titulo="Equipamento e medição" id="ajustes-medicao">
        <ItemMenu icone="local" titulo="Equipamento e local" sub={equipamento} aoTocar={abrirEquipamento} />
        <ItemMenu icone="ajustes" titulo="Unidade do manômetro" sub="Pressões em todas as telas" valor={unidade} aoTocar={abrirEquipamento} />
      </SecaoMenu>

      <SecaoMenu titulo="Aparência" id="ajustes-aparencia">
        <ItemMenu icone="sol" titulo={SUBTELAS.aparencia} sub="Tema, cabeçalho, contorno e taxa da tela" valor={TEMAS.find((t) => t.id === tema)?.nome} aoTocar={() => abrir('aparencia')} />
        <ItemMenu icone="barra" titulo={SUBTELAS.barra} sub="Como a barra de baixo anima" valor={ESTILOS_BARRA.find((e) => e.id === estiloBarra)?.nome} aoTocar={() => abrir('barra')} />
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
        <ItemMenu icone="info" titulo={SUBTELAS.sobre} sub="Onde roda, referências e avisos" aoTocar={() => abrir('sobre')} />
      </SecaoMenu>

      <p class="rodape">{TEMAS.find((t) => t.id === tema)?.nome} · Funciona sem internet</p>
    </>
  );
}
