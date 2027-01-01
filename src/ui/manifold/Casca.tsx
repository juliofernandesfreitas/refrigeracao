/**
 * Tema Manifold: o app em quatro abas (Início, Medir, Ferramentas, Serviços), com os Ajustes na engrenagem.
 * O App.tsx continua dono dos dados e do histórico do botão Voltar; aqui fica só o que se vê.
 */
import { dicasDaTela } from '../dicas';
import { cls } from '../comp/familia';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { comMedicaoAtual, diagnosticarContestado, type Contestacao } from '../../core/contestacao';
import type { Leituras } from '../../core/diagnostico';
import { fmtRelogio } from '../../core/gravacao';
import { nomePerfil } from '../../core/perfis';
import { fluido as dadosFluido } from '../../core/saturacao';
import { falhasDoSintoma, sintoma as acharSintoma } from '../../core/sintomas';
import { psiPara } from '../../bluetooth/painel';
import { AlicateBluetooth } from '../AlicateBluetooth';
import type { Visita } from '../agenda';
import type { Andamento, Atendimento } from '../atendimentos';
import { AvisoAtualizacao } from '../Atualizacoes';
import type { ArExterno } from '../automatico';
import type { Cadastro } from '../cadastro';
import { fmt } from '../campos';
import { CargaTermica } from '../CargaTermica';
import { Adega3D, CamaraFria } from '../CamaraFria';
import { ComoMedirFolha } from '../ComoMedirFolha';
import { Compressores } from '../Compressores';
import type { Config } from '../config';
import { Controladores } from '../Controladores';
import { Equalizar } from '../Equalizar';
import { Faixas } from '../Faixas';
import { BarraColeta, GravandoAgora } from '../Gravacoes';
import { gravarDeNovo, useGravacoes } from '../gravacoes';
import { LeiturasExtras } from '../LeiturasExtras';
import { useLeiturasDosAparelhos, type LeiturasDosAparelhos } from '../leiturasDosAparelhos';
import { EXTRAS, calcularResultado, type Campos } from '../leituras';
import { useManifoldAoVivo } from '../ManifoldBluetooth';
import { useModoDiagnostico } from '../modoDiagnostico';
import type { Preferencias } from '../preferencias';
import { PressaoEstatica } from '../PressaoEstatica';
import { Projetos } from '../Projetos';
import { RelogioTela } from '../RelogioTela';
import { FaixaTransmissao, TransmissaoTela } from '../Transmissao';
import { SimuladorExploradorAdiado } from '../simulador/adiado';
import { FolhaSintoma } from '../Sintomas';
import { TabelaPT } from '../TabelaPT';
import { fmtMicrons, useVacuometro } from '../VacuometroTesto';
import type { AcoesFluido } from '../comp/AvisoFluido';
import { BotaoAjudaDica, DicaContextual } from '../comp/DicaContextual';
import { Icone } from '../comp/Icone';
import { AjudaVet } from '../mais/AjudaVet';
import { CapturaBluetooth } from '../mais/CapturaBluetooth';
import { FotoIa } from '../mais/FotoIa';
import { LinhaLiquido } from '../mais/LinhaLiquido';
import { Vinhos } from '../mais/Vinhos';
import { CASAS_MOSTRADOR, Dispositivos, GraficoNew, fmtN, useConectarAoAbrir } from '../new/AoVivo';
import { useCongelado, usePausa } from '../new/base';
import { AjustesManifold } from './AjustesManifold';
import { ladosDaMedicao } from './contas';
import { Ferramentas, TelaFluido } from './Ferramentas';
import { HistoricoManifold } from './Historico';
import { Inicio } from './Inicio';
import { MedirPressoes } from './Medir';
import { Fichas } from './pecas';
import { ResultadoManifold } from './Resultado';
import {
  ABAS_MANIFOLD, FICHAS_MEDIR, FICHAS_SERVICOS, acharFerramenta, dicaDoLugar, ehSubtela, ehDeAjustes, tituloDaAba, tituloDaTela, useUsadas, type Ferramenta, type Lugar, type Tela,
} from './telas';
import { MedirVacuo } from './Vacuo';
import type { Hud } from '../tema';
import { PainelHud } from '../hud/Painel';
import { SituacaoTopo } from '../hud/pecas';
import { AjustesDosModos, ConclusaoDosModos, EntradasDosModos, FerramentasDosModos, MedirDosModos, MolduraAdiada, TelaModosAdiada, VacuoDosModos } from '../modos/adiada';
import type { AcoesModos } from '../modos/funcoes';
import { etiquetaEquipamento, nomeEquipamento } from '../cadastro';
import { alternarPausa } from '../new/base';

/** Leva as leituras dos aparelhos para a medição só enquanto uma tela de medição está aberta. */
function ComAparelhos({ cfg, leituras, setLeituras, ligado, children }: {
  cfg: Config; leituras: Campos; setLeituras: (f: (x: Campos) => Campos) => void; ligado: boolean; children: (l: LeiturasDosAparelhos) => ComponentChildren;
}) {
  return <>{children(useLeiturasDosAparelhos(cfg, leituras, setLeituras, ligado))}</>;
}

/** Fluido e tipo de sistema numa linha; tocar abre "Equipamento e local". */
function Placa({ rotulo, sistema, aoTocar }: { rotulo: string; sistema: string; aoTocar: () => void }) {
  return <button type="button" class={cls('mf-placa')} onClick={aoTocar} aria-label={`${rotulo}, ${sistema}. Trocar equipamento e local`}><b>{rotulo}</b><span>{sistema}</span><Icone nome="direita" tamanho={20} /></button>;
}

/** Faixa única em cima das abas: as pressões de agora (fora de Medir), o tempo de gravação e Encerrar. */
function Faixa({ cfg, comPressoes, segundos, avisos, abrir, encerrar }: { cfg: Config; comPressoes: boolean; segundos: number; avisos: number; abrir: () => void; encerrar: () => void }) {
  const pausada = usePausa() !== null;
  const m = useCongelado(useManifoldAoVivo(), pausada);
  const v = useCongelado(useVacuometro(), pausada);
  const l = m.estado === 'lendo' ? m.leitura : null;
  const casas = CASAS_MOSTRADOR[cfg.unidade];
  const p = (x: number | null) => fmtN(x === null ? null : psiPara(x, cfg.unidade), casas);
  const vacuo = v.estado === 'lendo' && v.leitura ? (v.leitura.microns === null ? '> 20.000' : fmtMicrons(v.leitura.microns)) : null;
  return (
    <div class={cls('mf-faixa-viva')} role="region" aria-label="Gravação">
      <button type="button" class={cls('mf-faixa-texto')} onClick={abrir} aria-label={`Gravando há ${fmtRelogio(segundos)}${avisos > 0 ? `, ${avisos === 1 ? '1 aviso' : `${avisos} avisos`}` : ''}. Ver a gravação`}>
        {comPressoes && l && <><b class="baixa">{p(l.pBaixa)}</b><b class="alta">{p(l.pAlta)}</b></>}
        {comPressoes && !l && vacuo && <b>{vacuo}<i> mícrons</i></b>}
        <span class={cls('mf-gravando')}><i aria-hidden="true" />{!(comPressoes && (l || vacuo)) && 'Gravando '}{fmtRelogio(segundos)}</span>
        {avisos > 0 && <span class={cls('mf-aviso')}><Icone nome="alerta" tamanho={18} />{avisos}</span>}
      </button>
      <button type="button" class={cls('mf-encerrar')} onClick={encerrar}>Encerrar</button>
    </div>
  );
}

function FaixaParada() {
  const { atual, pausado } = useGravacoes();
  if (atual || !pausado) return null;
  return <div class={cls('mf-faixa-viva')} role="status"><span class={cls('mf-faixa-texto')}>Gravação salva</span><button type="button" class={cls('mf-encerrar')} onClick={gravarDeNovo}>Gravar de novo</button></div>;
}

export interface PropsCasca {
  /** Visual da Central do PC: qual tela inicial; null no tema Manifold. */
  hud: Hud | null;
  /** Tema Modos: a tela inicial é o modo escolhido, em tela cheia. */
  modos: boolean;
  /** Abre a ficha de um aparelho cadastrado. */
  abrirEquip: (id: string) => void;
  /** Configuração guardada e a das contas (com o gás do manifold, quando ele manda). */
  cfg: Config; cfgConta: Config; set: (m: Partial<Config>) => void;
  prefs: Preferencias; setPrefs: (m: Partial<Preferencias>) => void;
  lugar: Lugar; mudarLugar: (m: Partial<Lugar>) => void;
  /** Tela aberta por cima da aba, com o que ela já abre escolhido. */
  tela: Tela | null; arg?: string;
  abrir: (t: Tela, arg?: string) => void; voltar: () => void;
  andamento: Andamento; setAndamento: (f: (a: Andamento) => Andamento) => void;
  setLeituras: (f: (x: Campos) => Campos) => void;
  atual: Atendimento | undefined;
  localAtual: string | null;
  arExterno: ArExterno | null;
  pedido: Leituras | null; setPedido: (l: Leituras | null) => void;
  setSintoma: (id: string | undefined) => void; setContestacao: (c: Contestacao) => void;
  fluido: AcoesFluido;
  cadastro: Cadastro; atendimentos: Atendimento[]; visitas: Visita[];
  telaOcupada: (id: string) => boolean; aoContinuar: (a: Atendimento) => void; aoApagar: (id: string) => void;
  /** Aviso de atendimento ou aparelho em andamento, comparação e cartão de salvar (os mesmos dos outros temas). */
  aviso: ComponentChildren; comparacao: ComponentChildren; cartaoSalvar: ComponentChildren;
  aoSalvar: () => void; salvarNaColeta?: () => void; salvarVisita: () => void; aoRelatorio: (id: string) => void;
  limpar?: () => void; limparEstatica?: () => void;
  equipamento: string; avisoAtualizacao: boolean; relatos: { fila: number; total: number };
  abrirEquipamento: () => void; abrirRelato: () => void;
  /** Telas que o App já monta para todos os temas. */
  subtela: ComponentChildren; agenda: ComponentChildren; equipamentos: ComponentChildren; ficha: ComponentChildren; subtituloFicha?: string;
}

export function Casca(p: PropsCasca) {
  const { hud, modos, cfg, cfgConta, lugar, tela, arg, andamento, arExterno, abrir } = p;
  /** Os temas da Central e o Modos têm Ajustes na barra de baixo, e a primeira aba com nome próprio. */
  const cinco = hud !== null || modos;
  const noModo = modos && tela === null && lugar.aba === 'inicio';
  const leituras = andamento.leituras;
  const perfil = cfg.perfis.find((x) => x.id === cfg.perfil) ?? cfg.perfis[0];
  const [modo] = useModoDiagnostico();
  const pausa = usePausa();
  const [usadas, usou] = useUsadas();
  const [busca, setBusca] = useState('');
  const [explicar, setExplicar] = useState<string | null>(null);
  const [causas, setCausas] = useState(false);
  const [ajuda, setAjuda] = useState(false);
  useConectarAoAbrir();

  const auto: Campos = arExterno ? { tArCondensador: fmt(arExterno.valor) } : {};
  const resultado = useMemo(() => calcularResultado(cfgConta, perfil, leituras, auto, andamento.contestacao, modo === 'automatico'),
    [cfgConta, perfil, leituras, auto.tArCondensador, andamento.contestacao, modo]);
  const diagPedido = useMemo(() => (modo === 'manual' && p.pedido ? diagnosticarContestado(perfil, p.pedido, andamento.contestacao) : null),
    [modo, p.pedido, andamento.contestacao, perfil]);
  const relato = modo === 'instrumentacao' ? undefined : acharSintoma(andamento.sintoma);
  const extras = EXTRAS.filter((e) => (leituras[e.k] ?? '') !== '').length;

  // Sem as quatro leituras não há resultado: a tela fecha sozinha.
  const semResultado = tela === 'resultado' && !resultado;
  useEffect(() => { if (semResultado) p.voltar(); }, [semResultado]);

  // A ajuda do "?" fecha ao trocar de tela.
  const chave = `${lugar.aba}|${lugar.medir}|${lugar.servicos}|${tela}`;
  useEffect(() => setAjuda(false), [chave]);
  const dica = dicaDoLugar(lugar, tela);

  const abrirFerramenta = (id: Ferramenta, a?: string) => { usou(id); abrir(id, a); };
  const ferramenta = acharFerramenta(tela);
  const medindo = tela === null ? lugar.aba === 'inicio' || (lugar.aba === 'medir' && lugar.medir === 'pressoes') : tela === 'resultado' || tela === 'leituras';
  const placa = (c: Config) => <Placa rotulo={dadosFluido(c.fluido).rotulo} sistema={nomePerfil(perfil)} aoTocar={p.abrirEquipamento} />;

  const conteudo = (() => {
    if (tela === null) {
      switch (lugar.aba) {
        case 'inicio':
          if (hud) return <PainelHud variante={hud} cfg={cfgConta} perfil={perfil} leituras={leituras} resultado={resultado} diag={modo === 'automatico' ? resultado?.d ?? null : diagPedido}
            local={p.localAtual} visitas={p.visitas} pausado={pausa !== null}
            aoMedir={(medir) => p.mudarLugar({ aba: 'medir', medir })} aoAgenda={() => p.mudarLugar({ aba: 'servicos', servicos: 'agenda' })}
            aoResultado={() => abrir('resultado')} aoGrafico={() => abrir('grafico')} aoFerramenta={(id) => abrirFerramenta(id)} />;
          return <Inicio cfg={cfgConta} leituras={leituras} resultado={resultado} sistema={nomePerfil(perfil)} local={p.localAtual} visitas={p.visitas} usadas={usadas}
            aoMedir={(medir) => p.mudarLugar({ aba: 'medir', medir })} aoAgenda={() => p.mudarLugar({ aba: 'servicos', servicos: 'agenda' })} aoFerramenta={(id) => abrirFerramenta(id)} />;
        case 'ferramentas': if (modos) return <FerramentasDosModos aoAbrir={abrirFerramenta} texto={busca} setTexto={setBusca} />;
          return <Ferramentas aoAbrir={abrirFerramenta} texto={busca} setTexto={setBusca} />;
        case 'servicos': return (
          <>
            <Fichas rotulo="Serviços" fichas={FICHAS_SERVICOS} ativa={lugar.servicos} aoEscolher={(servicos) => p.mudarLugar({ servicos })} />
            {lugar.servicos === 'agenda' && p.agenda}
            {lugar.servicos === 'historico' && <HistoricoManifold atendimentos={p.atendimentos} cfg={cfg} telaOcupada={p.telaOcupada} aoContinuar={p.aoContinuar} aoApagar={p.aoApagar} aoRelatorio={p.aoRelatorio} salvarVisita={p.salvarVisita} verGravacaoAtual={() => abrir('gravacao')} Entradas={modos ? EntradasDosModos : undefined} />}
            {lugar.servicos === 'equipamentos' && p.equipamentos}
          </>
        );
        case 'medir': return null; // desenhado abaixo, com as leituras dos aparelhos
      }
    }
    if (ehSubtela(tela)) return p.subtela;
    switch (tela) {
      case 'ajustes': {
        const doApp = { cfg, set: p.set, prefs: p.prefs, setPrefs: p.setPrefs, equipamento: p.equipamento, avisoAtualizacao: p.avisoAtualizacao, relatos: p.relatos, abrir, abrirEquipamento: p.abrirEquipamento, abrirRelato: p.abrirRelato };
        return modos ? <AjustesDosModos {...doApp} /> : <AjustesManifold hud={hud} {...doApp} />;
      }
      case 'instrumentos': return <><Dispositivos /><p class="nota">Toque num instrumento para conectar ou desconectar. A gravação começa sozinha na primeira leitura.</p></>;
      case 'faixas': return <Faixas cfg={cfg} set={p.set} />;
      case 'relogio': return <RelogioTela />;
      case 'transmissao': return <TransmissaoTela />;
      case 'foto': return <FotoIa />;
      case 'bluetooth': return <CapturaBluetooth />;
      case 'grafico': return <GraficoNew cfg={cfg} aoSalvar={p.aoSalvar} />;
      case 'gravacao': return <GravandoAgora unidade={cfg.unidade} ondeFica="em Serviços › Histórico" encerrarFica="Encerrar, na faixa em cima das abas" />;
      case 'equipamento': return p.ficha;
      case 'pt': return <TabelaPT cfg={cfg} set={p.set} />;
      case 'fluido': return <TelaFluido key={arg} inicial={arg ?? cfg.fluido} recentes={p.prefs.fluidosRecentes} />;
      case 'linha': return <LinhaLiquido cfg={cfg} leituras={leituras} />;
      case 'estatica': return <PressaoEstatica cfg={cfg} valor={andamento.estatica} onValor={(estatica) => p.setAndamento((a) => ({ ...a, estatica }))} topo={p.aviso} fim={p.cartaoSalvar} />;
      case 'equalizar': return <Equalizar cfg={cfg} perfil={perfil} leituras={leituras} setLeituras={p.setLeituras} />;
      case 'vet': return <AjudaVet />;
      case 'compressores': return <Compressores key={arg} inicial={arg} />;
      case 'controladores': return <Controladores key={arg} cadastro={p.cadastro} inicial={arg} />;
      case 'simulador': return <SimuladorExploradorAdiado cfg={cfg} leituras={leituras} fluido={p.fluido} />;
      case 'carga': return <CargaTermica cfg={cfg} />;
      case 'camara': return <CamaraFria />;
      case 'adega3d': return <Adega3D />;
      case 'vinhos': return <Vinhos cfg={cfg} set={p.set} />;
      case 'projetos': return <Projetos />;
      default: return null;
    }
  })();

  const aparelhosDoModo = useMemo(() => (modos ? p.cadastro.equipamentos.slice(0, 12).map((e) => ({ id: e.id, nome: nomeEquipamento(e), sub: etiquetaEquipamento(p.cadastro, e) })) : []), [modos, p.cadastro]);
  /** O que um modo pode pedir ao app. Nada aqui é novo: são as telas, o fluido, a pausa e o salvar de sempre. */
  const acoesModos: AcoesModos = {
    abrir: (t, a) => (acharFerramenta(t) ? abrirFerramenta(t as Ferramenta, a) : abrir(t, a)),
    lugar: p.mudarLugar, equipamento: p.abrirEquipamento, fluido: p.fluido.aoEscolher, salvar: p.aoSalvar, relatar: p.abrirRelato, ficha: p.abrirEquip, pausar: alternarPausa,
    resultado: () => (resultado ? abrir('resultado') : p.mudarLugar({ aba: 'medir', medir: 'pressoes' })),
  };

  const propsDoModo = {
    cfg: cfgConta, perfil, leituras, auto, camposBt: null, resultado, diag: modo === 'automatico' ? resultado?.d ?? null : diagPedido,
    local: p.localAtual || p.equipamento.split(' · ')[1], equipamentos: aparelhosDoModo, acoes: acoesModos, avisoAtualizacao: p.avisoAtualizacao,
  };

  const telaDeMedicao = ({ camposBt, amperes }: LeiturasDosAparelhos): ComponentChildren => {
    if (noModo) {
      return <TelaModosAdiada {...propsDoModo} camposBt={camposBt} />;
    }
    if (tela === null && lugar.aba === 'medir') {
      if (modos) return <MedirDosModos cfg={cfgConta} cfgGuardado={cfg} leituras={leituras} setLeituras={p.setLeituras} camposBt={camposBt} pausa={pausa} resultado={resultado} diagPedido={diagPedido} fluido={p.fluido} topo={p.aviso} sintoma={andamento.sintoma} setSintoma={p.setSintoma} extras={extras} abrirResultado={() => abrir('resultado')} abrirLeituras={() => abrir('leituras')} abrirGrafico={() => abrir('grafico')} aoSalvar={p.aoSalvar} hud={null} />;
      return (
        <MedirPressoes hud={hud} cfg={cfgConta} cfgGuardado={cfg} leituras={leituras} setLeituras={p.setLeituras} camposBt={camposBt} pausa={pausa} resultado={resultado} diagPedido={diagPedido}
          fluido={p.fluido} topo={p.aviso} sintoma={andamento.sintoma} setSintoma={p.setSintoma} extras={extras}
          abrirResultado={() => abrir('resultado')} abrirLeituras={() => abrir('leituras')} abrirGrafico={() => abrir('grafico')} aoSalvar={p.aoSalvar} />
      );
    }
    if (tela === 'leituras') {
      return <LeiturasExtras perfil={perfil} leituras={leituras} setLeituras={p.setLeituras} auto={auto} arExterno={arExterno} amperes={amperes} relato={relato} aoExplicar={setExplicar} />;
    }
    if (tela === 'resultado' && resultado) {
      const mostrado = diagPedido && p.pedido ? { d: comMedicaoAtual(diagPedido, resultado.d), l: p.pedido } : resultado;
      return (
        <ResultadoManifold {...mostrado} cfg={cfgConta} lados={ladosDaMedicao(cfgConta, perfil, leituras, { ...resultado, d: mostrado.d })}
          arEstimado={!leituras.tArCondensador && arExterno ? arExterno : null}
          relato={relato ? { rotulo: relato.curto, falhas: falhasDoSintoma(relato, perfil), aoVer: () => setCausas(true) } : undefined}
          contestacao={andamento.contestacao} aoContestar={p.setContestacao}
          motor={modo === 'automatico' || diagPedido ? 'completo' : modo === 'instrumentacao' ? 'desligado' : 'pedir'}
          aoDiagnosticar={modo === 'manual' ? () => p.setPedido(resultado.l) : undefined}
          desatualizado={modo === 'manual' && !!p.pedido && JSON.stringify(p.pedido) !== JSON.stringify(resultado.l)}
          comparacao={p.comparacao} salvo={!!p.atual} aoSalvar={p.aoSalvar} abrirLeituras={() => abrir('leituras')} Topo={modos ? ConclusaoDosModos : undefined} />
      );
    }
    return conteudo;
  };

  const noAltoDaAba = tela === null;
  const titulo = tela ? tituloDaTela(tela) : cinco && lugar.aba === 'inicio' ? 'Painel' : tituloDaAba(lugar.aba, new Date());
  const emAjustes = ehDeAjustes(tela);
  // O topo mostra o fluido das contas: com o manifold ligado, é o dele (como a linha do fluido no tema Manifold).
  const contexto = p.equipamento.replace(dadosFluido(cfg.fluido).rotulo, dadosFluido(cfgConta.fluido).rotulo)
    .split(' · ').map((x, i) => (i === 1 ? x.toUpperCase() : x)).join(' · ');
  const folhasDaMedicao = (
    <>
      <ComoMedirFolha leitura={explicar} rotulo={EXTRAS.find((e) => e.k === explicar)?.rotulo ?? ''} aoFechar={() => setExplicar(null)} />
      {relato && <FolhaSintoma aberta={causas} sintoma={relato} perfil={perfil} aoFechar={() => setCausas(false)} />}
    </>
  );
  // O modo ocupa a tela inteira e tem a própria barra; as leituras entram do mesmo jeito que nas outras telas de medição.
  if (noModo) {
    return (
      <>
        <main class="tela modos-main"><ComAparelhos cfg={cfg} leituras={leituras} setLeituras={p.setLeituras} ligado={pausa === null}>{telaDeMedicao}</ComAparelhos></main>
        {folhasDaMedicao}
      </>
    );
  }
  const principal = (
    <main class={cls(`tela mf-tela mf-tela-${tela ?? lugar.aba}${ehSubtela(tela) || tela === 'faixas' ? ` subtela subtela-${tela}` : ''}`)}>
      <AvisoAtualizacao />
      {ajuda && <DicaContextual tela={dica} reaberta aoFecharReaberta={() => setAjuda(false)} />}
      {!cinco && noAltoDaAba && lugar.aba === 'medir' && placa(cfgConta)}
      {!modos && ferramenta?.comSistema && placa(cfg)}
      {noAltoDaAba && lugar.aba === 'medir' && <Fichas rotulo="Medir" fichas={FICHAS_MEDIR} ativa={lugar.medir} aoEscolher={(medir) => p.mudarLugar({ medir })} />}
      {noAltoDaAba && lugar.aba === 'medir' && lugar.medir === 'vacuo' ? (modos ? <VacuoDosModos /> : <MedirVacuo />)
        : noAltoDaAba && lugar.aba === 'medir' && lugar.medir === 'eletrica' ? <AlicateBluetooth unidade={cfg.unidade} />
          : medindo ? <ComAparelhos cfg={cfg} leituras={leituras} setLeituras={p.setLeituras} ligado={pausa === null}>{telaDeMedicao}</ComAparelhos>
            : conteudo}
    </main>
  );
  const faixas = (
    <>
      <FaixaTransmissao aoAbrir={() => { if (tela !== 'transmissao') abrir('transmissao'); }} />
      <BarraColeta ondeFica="Serviços › Histórico" aoVerAtual={() => abrir('gravacao')} aoSalvarDiagnostico={p.salvarNaColeta} aoSalvarVisita={p.salvarVisita}
        aoVerGravacoes={() => p.mudarLugar({ aba: 'servicos', servicos: 'historico' })}
        faixa={(f) => <Faixa {...f} cfg={cfg} comPressoes={!(noAltoDaAba && lugar.aba === 'medir')} />} />
      <FaixaParada />
    </>
  );
  if (modos) {
    const deMedir = noAltoDaAba && lugar.aba === 'medir', comContexto = deMedir ? cfgConta : ferramenta?.comSistema ? cfg : null;
    return (
      <>
        <MolduraAdiada {...propsDoModo} tela={tela} lugar={lugar} titulo={titulo} subtitulo={tela === 'equipamento' ? p.subtituloFicha : undefined}
          contexto={comContexto ? { fluido: dadosFluido(comContexto.fluido).rotulo, sistema: nomePerfil(perfil) } : undefined}
          voltar={noAltoDaAba ? () => p.mudarLugar({ aba: 'inicio' }) : p.voltar}
          limpar={deMedir && lugar.medir === 'pressoes' ? p.limpar ?? undefined : tela === 'estatica' ? p.limparEstatica ?? undefined : undefined}
          ajuda={dica && dicasDaTela(dica).length > 0 ? { aberta: ajuda, alternar: () => setAjuda(!ajuda) } : undefined}>
          {principal}
          <div class="cm-faixas">{faixas}</div>
        </MolduraAdiada>
        {folhasDaMedicao}
      </>
    );
  }
  return (
    <>
      <header class={cls(`painel-topo mf-topo${noAltoDaAba ? '' : ' com-voltar'}`)}>
        <div class={cls('mf-topo-linha')}>
          {!noAltoDaAba && <button type="button" class={cls('mf-icone voltar')} onClick={p.voltar} aria-label="Voltar"><Icone nome="esquerda" tamanho={26} espessura={2.4} /></button>}
          {hud && noAltoDaAba && <span class="hud-logo" aria-hidden="true"><Icone nome="medir" tamanho={24} espessura={2} /></span>}
          <div class={cls('mf-topo-titulo')}><h1>{titulo}</h1>
            {hud && noAltoDaAba && <button type="button" class="hud-contexto" onClick={p.abrirEquipamento} aria-label={`${contexto}. Trocar equipamento e local`}>{contexto}</button>}{tela === 'equipamento' && p.subtituloFicha && <p>{p.subtituloFicha}</p>}</div>
          {tela === null && lugar.aba === 'medir' && lugar.medir === 'pressoes' && p.limpar && <button type="button" class={cls('mf-limpar')} onClick={p.limpar}>Limpar</button>}
          {tela === 'estatica' && p.limparEstatica && <button type="button" class={cls('mf-limpar')} onClick={p.limparEstatica}>Limpar</button>}
          {hud && noAltoDaAba && lugar.aba !== 'servicos' && <SituacaoTopo aoTocar={() => abrir('instrumentos')} />}
          <BotaoAjudaDica tela={dica} aberta={ajuda} aoAlternar={() => setAjuda(!ajuda)} />
          {!cinco && noAltoDaAba && lugar.aba === 'inicio' && (
            <button type="button" class={cls('mf-icone')} onClick={() => abrir('ajustes')} aria-label={p.avisoAtualizacao ? 'Ajustes, há novidade' : 'Ajustes'}><Icone nome="engrenagem" tamanho={26} />{p.avisoAtualizacao && <span class={cls('mf-ponto')} />}</button>
          )}
        </div>
      </header>
      {principal}
      <div class={cls('mf-pe')}>
        {faixas}
        <nav class={cls('mf-nav')} aria-label="Abas">
          {ABAS_MANIFOLD.map((a) => (
            <button type="button" key={a.id} class={`aba-${a.id}`} aria-current={lugar.aba === a.id && !(cinco && emAjustes) ? 'page' : undefined} onClick={() => p.mudarLugar({ aba: a.id })}>
              <Icone nome={a.icone} tamanho={24} espessura={2} /><span>{a.id !== 'inicio' || !cinco ? a.nome : 'Painel'}</span>
            </button>
          ))}
          {cinco && (
            <button type="button" class="aba-ajustes" aria-current={emAjustes ? 'page' : undefined} aria-label={p.avisoAtualizacao ? 'Ajustes, há novidade' : 'Ajustes'}
              onClick={() => { if (tela === 'ajustes') window.scrollTo(0, 0); else if (emAjustes) p.voltar(); else abrir('ajustes'); }}>
              <Icone nome="engrenagem" tamanho={24} espessura={2} /><span>Ajustes</span>{p.avisoAtualizacao && <i class={cls('mf-ponto')} />}
            </button>
          )}
        </nav>
      </div>
      {folhasDaMedicao}
    </>
  );
}

