import { useState } from 'preact/hooks';
import { GRUPO_INICIAL, alternarGrupo, type GrupoMais } from './grupos';
import type { Tema } from '../tema';
import { TEMAS } from '../tema';
import { SecaoMenu, ItemMenu, LinhaMenu } from '../comp/Menu';
import { Icone, type NomeIcone } from '../comp/Icone';
import { VERSAO_ATUAL } from '../novidades';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { NOME_IA, escolherIa, iaEmUso, useEscolhaIa, type EstadoIa } from '../../foto/ia';

/** Telas que abrem a partir do menu Mais (com botão Voltar no topo). */
export const SUBTELAS = {
  medicao: 'Medição',
  aparencia: 'Aparência',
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
  vacuometro: 'Vacuômetro ao vivo (testo 552)',
  vacuo: 'Vácuo e estanqueidade',
  bluetooth: 'Captura Bluetooth do manifold',
  simulador: 'Simulador frigorífico',
} as const;

export type Subtela = keyof typeof SUBTELAS;

interface Props {
  tema: Tema;
  novidadeNova: boolean;
  abrir: (s: Subtela) => void;
  qtdAtendimentos: number;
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

/** Cartão compacto de acesso rápido no topo do menu Mais. */
function Atalho({ icone, titulo, sub, valor, aoTocar }: { icone: NomeIcone; titulo: string; sub: string; valor?: string; aoTocar: () => void }) {
  return (
    <button type="button" class="menu-atalho" onClick={aoTocar}>
      <span class="menu-atalho-cima">
        <span class="menu-item-icone"><Icone nome={icone} /></span>
        <span class="menu-atalho-titulo">{titulo}</span>
        {valor && <span class="menu-atalho-valor">{valor}</span>}
      </span>
      <span class="menu-atalho-sub">{sub}</span>
    </button>
  );
}

/** Menu Mais: tema, configurações, histórico de versões e utilitários. */
export function Mais({ tema, novidadeNova, abrir, qtdAtendimentos, visitasHoje }: Props) {
  const atualizacao = useAtualizacao();
  const escolhaIa = useEscolhaIa();
  const [grupo, setGrupo] = useState<GrupoMais | null>(GRUPO_INICIAL);
  const grupos = {
    aberta: (id: GrupoMais) => grupo === id,
    alternar: (id: GrupoMais) => setGrupo((atual) => alternarGrupo(atual, id)),
  };
  return (
    <>
      <section class="menu-secao" aria-labelledby="mais-rapido">
        <h2 class="menu-secao-titulo" id="mais-rapido">Acesso rápido</h2>
        <div class="menu-grade">
          <Atalho icone="agenda" titulo="Agenda" sub={visitasHoje.total === 0 ? 'Visitas de hoje' : visitasHoje.faltam === 0 ? 'Tudo feito hoje' : `Faltam ${visitasHoje.faltam} de ${visitasHoje.total}`}
            valor={visitasHoje.total > 0 ? String(visitasHoje.total) : undefined} aoTocar={() => abrir('agenda')} />
          <Atalho icone="prancheta" titulo="Atendimentos" sub={qtdAtendimentos === 0 ? 'Nenhum salvo' : 'Abrir ou enviar'}
            valor={qtdAtendimentos > 0 ? String(qtdAtendimentos) : undefined} aoTocar={() => abrir('atendimentos')} />
          <Atalho icone="diagnostico" titulo="Painel ao vivo" sub="Manifold a cada segundo" aoTocar={() => abrir('painel')} />
          <Atalho icone="circuito" titulo="Simulador" sub="Laboratório frigorífico" aoTocar={() => abrir('simulador')} />
        </div>
      </section>

      <SecaoMenu titulo="Manifold" icone="bluetooth" id="mais-manifold" cor="#2F7BF6" aberta={grupos.aberta('manifold')} aoAlternar={() => grupos.alternar('manifold')}>
        <ItemMenu icone="cronometro" titulo={SUBTELAS.vacuo} sub="Nitrogênio, vácuo em mícrons e decaimento, com cronômetro" aoTocar={() => abrir('vacuo')} />
        <ItemMenu icone="bluetooth" titulo={SUBTELAS.vacuometro} sub="Mícrons, ar, evaporação da água e ΔT a cada meio segundo" aoTocar={() => abrir('vacuometro')} />
        <ItemMenu icone="bluetooth" titulo={SUBTELAS.bluetooth} sub="Gravar o que o manifold manda (Elitech LMG-10W)" aoTocar={() => abrir('bluetooth')} />
        <EscolhaIa e={escolhaIa} />
      </SecaoMenu>

      <SecaoMenu titulo="Consulta técnica" icone="prancheta" id="mais-consulta" cor="#0FA67A" aberta={grupos.aberta('consulta')} aoAlternar={() => grupos.alternar('consulta')}>
        <ItemMenu icone="subida" titulo={SUBTELAS.linha} sub="SR perdido na subida da linha de líquido" aoTocar={() => abrir('linha')} />
        <ItemMenu icone="valvula" titulo={SUBTELAS.vet} sub="Teste do bulbo, ajuste e instalação" aoTocar={() => abrir('vet')} />
        <ItemMenu icone="ajustes" titulo={SUBTELAS.faixas} sub="SA, SR, DTD e CTOA de cada sistema" aoTocar={() => abrir('faixas')} />
        <ItemMenu icone="taca" titulo={SUBTELAS.vinhos} sub="Temperatura ideal e a da adega" aoTocar={() => abrir('vinhos')} />
      </SecaoMenu>

      <SecaoMenu titulo="Configurações" icone="ajustes" id="mais-configuracoes" cor="#E8930C" aberta={grupos.aberta('configuracoes')} aoAlternar={() => grupos.alternar('configuracoes')}>
        <ItemMenu icone="ajustes" titulo={SUBTELAS.medicao} sub="Equipamento, unidade e localização" aoTocar={() => abrir('medicao')} />
        <ItemMenu icone="sol" titulo={SUBTELAS.aparencia} sub="Tema, contorno e cabeçalho" aoTocar={() => abrir('aparencia')} />
      </SecaoMenu>

      <SecaoMenu titulo="App" icone="info" id="mais-app" cor="#0EA5C6" aberta={grupos.aberta('app')} aoAlternar={() => grupos.alternar('app')}>
        <ItemMenu icone="atualizar" titulo={SUBTELAS.atualizacoes} sub={atualizacao.automatica ? 'Automáticas ativadas' : 'Só quando você mandar'} aoTocar={() => abrir('atualizacoes')} />
        <ItemMenu icone="historico" titulo={SUBTELAS.versoes} sub="O que mudou em cada versão" valor={VERSAO_ATUAL} aviso={novidadeNova} aoTocar={() => abrir('versoes')} />
        <ItemMenu icone="dados" titulo={SUBTELAS.dados} sub="Guardar ou passar ajustes e atendimentos" aoTocar={() => abrir('dados')} />
        <ItemMenu icone="info" titulo={SUBTELAS.sobre} sub="Versão, referências e avisos" aoTocar={() => abrir('sobre')} />
      </SecaoMenu>

      <p class="rodape">{TEMAS.find((t) => t.id === tema)?.nome} · {VERSAO_ATUAL} · Funciona sem internet</p>
    </>
  );
}
