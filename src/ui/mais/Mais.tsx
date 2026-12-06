import type { Config } from '../config';
import type { Preferencias } from '../preferencias';
import type { ArExterno } from '../automatico';
import type { Tema } from '../tema';
import { TEMAS } from '../tema';
import { AutomacoesLocal, EscolhaUnidade } from '../Sistema';
import { Altitude } from '../Altitude';
import { SecaoMenu, ItemMenu, LinhaMenu } from '../comp/Menu';
import { EscolhaTema } from '../comp/EscolhaTema';
import { Chave } from '../comp/Chave';
import { useContorno } from '../contorno';
import { fluido } from '../../core/saturacao';
import { VERSAO_ATUAL } from '../novidades';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { ESTILOS_BARRA, atalho, type Barra } from '../barra';
import { ItensCabecalho } from '../comp/ItensCabecalho';
import type { Cabecalho } from '../cabecalho';
import { NOME_IA, escolherIa, iaEmUso, useEscolhaIa, type EstadoIa } from '../../foto/ia';

/** Telas que abrem a partir do menu Mais (com botão Voltar no topo). */
export const SUBTELAS = {
  atendimentos: 'Atendimentos salvos',
  agenda: 'Agenda do dia',
  versoes: 'Histórico de versões',
  faixas: 'Faixas de referência',
  atualizacoes: 'Atualizações',
  dados: 'Dados e exportação',
  sobre: 'Sobre o app',
  linha: 'SR na entrada da válvula',
  vet: 'Válvula de expansão (VET)',
  vinhos: 'Temperatura dos vinhos',
  barra: 'Barra de atalhos',
  painel: 'Painel ao vivo do manifold',
  bluetooth: 'Captura Bluetooth do manifold',
  simulador: 'Simulador frigorífico',
} as const;

export type Subtela = keyof typeof SUBTELAS;

interface Props {
  barra: Barra;
  cfg: Config;
  set: (m: Partial<Config>) => void;
  prefs: Preferencias;
  setPrefs: (m: Partial<Preferencias>) => void;
  arExterno: ArExterno | null;
  tema: Tema;
  setTema: (t: Tema) => void;
  cab: Cabecalho;
  setCab: (m: Partial<Cabecalho>) => void;
  novidadeNova: boolean;
  abrir: (s: Subtela) => void;
  abrirEquipamento: () => void;
  qtdAtendimentos: number;
  /** Visitas de hoje: quantas faltam e quantas são. */
  visitasHoje: { faltam: number; total: number };
}

/** Escolha da IA que lê a foto do manifold: só aparecem as que têm chave no site. */
function EscolhaIa({ e }: { e: EstadoIa }) {
  const emUso = iaEmUso(e);
  const sub = e.ligadas === null
    ? (e.consultando ? 'Procurando as IAs ligadas no site…' : 'Sem internet: não deu para ver as IAs ligadas')
    : e.ligadas.length === 0
      ? 'Nenhuma IA ligada no site ainda'
      : e.ligadas.length === 1
        ? `Só o ${NOME_IA[e.ligadas[0]]} está ligado no site`
        : 'Toque para escolher qual usar';
  return (
    <LinhaMenu titulo="IA que lê a foto do manifold" sub={sub} empilhar={!!e.ligadas?.length}>
      {e.ligadas && e.ligadas.length > 0 && (
        <div class="chips">
          {e.ligadas.map((ia) => (
            <button type="button" class={`chip ${emUso === ia ? 'ativo' : ''}`} aria-pressed={emUso === ia} onClick={() => escolherIa(ia)}>{NOME_IA[ia]}</button>
          ))}
        </div>
      )}
    </LinhaMenu>
  );
}

/** Menu Mais: tema, configurações, histórico de versões e utilitários. */
export function Mais({ barra, cfg, set, prefs, setPrefs, arExterno, tema, setTema, cab, setCab, novidadeNova, abrir, abrirEquipamento, qtdAtendimentos, visitasHoje }: Props) {
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const atualizacao = useAtualizacao();
  const escolhaIa = useEscolhaIa();
  const [contorno, setContorno] = useContorno();
  return (
    <>
      <SecaoMenu titulo="Atendimentos" id="mais-atendimentos">
        <ItemMenu icone="agenda" titulo={SUBTELAS.agenda}
          sub={visitasHoje.total === 0 ? 'Visitas, rota no Maps ou Waze e tempo de cada serviço'
            : visitasHoje.faltam === 0 ? 'Todas as visitas de hoje feitas' : `Faltam ${visitasHoje.faltam} de ${visitasHoje.total} visitas hoje`}
          valor={visitasHoje.total > 0 ? String(visitasHoje.total) : undefined} aoTocar={() => abrir('agenda')} />
        <ItemMenu icone="prancheta" titulo={SUBTELAS.atendimentos}
          sub={qtdAtendimentos === 0 ? 'Nenhum ainda: salve no fim do Resultado' : 'Abrir, continuar ou enviar'}
          valor={qtdAtendimentos > 0 ? String(qtdAtendimentos) : undefined} aoTocar={() => abrir('atendimentos')} />
      </SecaoMenu>

      <SecaoMenu titulo="Tema" id="mais-tema">
        <EscolhaTema valor={tema} aoEscolher={setTema} />
        <LinhaMenu titulo="Contorno verde e amarelo" sub="Linha nas cores da bandeira em volta das caixas">
          <Chave ligada={contorno} rotulo="Contorno verde e amarelo" aoMudar={setContorno} />
        </LinhaMenu>
      </SecaoMenu>

      <SecaoMenu titulo="Barra de atalhos" id="mais-barra">
        <ItemMenu icone="barra" titulo={SUBTELAS.barra}
          sub={`${ESTILOS_BARRA.find((e) => e.id === barra.estilo)?.nome} · ${barra.atalhos.map((id) => atalho(id).nome).join(', ')}`}
          aoTocar={() => abrir('barra')} />
      </SecaoMenu>

      <SecaoMenu titulo="Cabeçalho" id="mais-cabecalho">
        <div class="menu-linha menu-bloco">
          <ItensCabecalho cab={cab} setCab={setCab} />
        </div>
      </SecaoMenu>

      <SecaoMenu titulo="Configurações" id="mais-config">
        <LinhaMenu titulo="Unidade do manômetro" sub="Pressões em todas as telas" empilhar>
          <EscolhaUnidade valor={cfg.unidade} aoEscolher={(unidade) => set({ unidade })} />
        </LinhaMenu>
        <div class="menu-linha menu-bloco">
          <Altitude valor={cfg.altitude} onValor={(altitude) => set({ altitude })} />
        </div>
        <EscolhaIa e={escolhaIa} />
        <div class="menu-linha menu-bloco">
          <AutomacoesLocal prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />
        </div>
        <ItemMenu icone="local" titulo="Equipamento padrão" sub={`${fluido(cfg.fluido).rotulo}, ${perfil.nome.toLowerCase()}`} aoTocar={abrirEquipamento} />
        <ItemMenu icone="ajustes" titulo={SUBTELAS.faixas} sub="SA, SR, DTD e CTOA de cada sistema" aoTocar={() => abrir('faixas')} />
        <ItemMenu icone="atualizar" titulo={SUBTELAS.atualizacoes} sub={atualizacao.automatica ? 'Automáticas ativadas' : 'Só quando você mandar'} aoTocar={() => abrir('atualizacoes')} />
      </SecaoMenu>

      <SecaoMenu titulo="Manifold" id="mais-manifold">
        <ItemMenu icone="diagnostico" titulo={SUBTELAS.painel} sub="Pressões com mínimo e máximo, saturação, pinças, SA e SR a cada segundo" aoTocar={() => abrir('painel')} />
        <ItemMenu icone="bluetooth" titulo={SUBTELAS.bluetooth} sub="Gravar o que o manifold manda pelo Bluetooth (Elitech LMG-10W)" aoTocar={() => abrir('bluetooth')} />
      </SecaoMenu>

      <SecaoMenu titulo="Simulador" id="mais-simulador">
        <ItemMenu icone="circuito" titulo={SUBTELAS.simulador} sub="Laboratório: equipamentos, compressores em corte, expansão e falhas" aoTocar={() => abrir('simulador')} />
      </SecaoMenu>

      <SecaoMenu titulo="Consulta" id="mais-consulta">
        <ItemMenu icone="subida" titulo={SUBTELAS.linha} sub="SR perdido na subida da linha de líquido" aoTocar={() => abrir('linha')} />
        <ItemMenu icone="valvula" titulo={SUBTELAS.vet} sub="Teste do bulbo, ajuste e instalação" aoTocar={() => abrir('vet')} />
        <ItemMenu icone="taca" titulo={SUBTELAS.vinhos} sub="Champanhe, brancos, tintos: temperatura ideal e a da adega" aoTocar={() => abrir('vinhos')} />
      </SecaoMenu>

      <SecaoMenu titulo="App" id="mais-app">
        <ItemMenu icone="historico" titulo={SUBTELAS.versoes} sub="O que mudou em cada versão" valor={VERSAO_ATUAL} aviso={novidadeNova} aoTocar={() => abrir('versoes')} />
        <ItemMenu icone="dados" titulo={SUBTELAS.dados} sub="Guardar ou passar ajustes e atendimentos" aoTocar={() => abrir('dados')} />
        <ItemMenu icone="info" titulo={SUBTELAS.sobre} sub="Versão, referências e avisos" aoTocar={() => abrir('sobre')} />
      </SecaoMenu>

      <p class="rodape">{TEMAS.find((t) => t.id === tema)?.nome} · {VERSAO_ATUAL} · Funciona sem internet</p>
    </>
  );
}
