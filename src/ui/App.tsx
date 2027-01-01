import { useEffect, useRef, useState } from 'preact/hooks';
import { useConfig } from './config';
import { Diagnostico } from './Diagnostico';
import { TabelaPT } from './TabelaPT';
import { PressaoEstatica } from './PressaoEstatica';
import { Faixas } from './Faixas';
import { Sistema } from './Sistema';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { BarraAtalhos } from './comp/BarraAtalhos';
import { aba as infoAba, useBarra, type IdAba } from './barra';
import { fluido } from '../core/saturacao';
import { UNIDADES } from '../core/unidades';
import { usePreferencias } from './preferencias';
import { useLocalAutomatico } from './automatico';
import { BotaoAjudaDica, DicaContextual } from './comp/DicaContextual';
import { telaDaDica, type TelaDica } from './dicas';
import { AvisoAtualizacao, CartaoAtualizacoes } from './Atualizacoes';
import { useAtualizacao } from '../atualizacao/atualizador';
import { BotaoFichaFluido } from './FichaFluido';
import { marcarVistas, temNaoVista } from './novidades';
import { hudDoTema, usaCasca, useNew, useTema, type Tema } from './tema';
import { CabecalhoVoltar } from './comp/CabecalhoVoltar';
import { Ajustes, SUBTELAS } from './mais/Ajustes';
import { CentralAjuda } from './mais/CentralAjuda';
import { FotoIa } from './mais/FotoIa';
import { SubAbas } from './comp/SubAbas';
import { FichasAparelhosNew } from './new/FichasAparelhos';
import { MaisNew } from './new/Trabalho';
import {
  CONSULTA_COM_CONTEXTO, FICHAS_APARELHOS, FICHAS_APARELHOS_NEW, FICHAS_CONSULTA, FICHAS_DIAG, FICHAS_SERVICO, linhaDeContexto,
  type FichaAparelhos, type FichaConsulta, type FichaDiag, type FichaServico,
} from './fichas';
import { Aparencia } from './mais/Aparencia';
import { HistoricoVersoes } from './mais/HistoricoVersoes';
import { DadosExportacao } from './mais/DadosExportacao';
import { SobreApp } from './mais/SobreApp';
import { LinhaLiquido } from './mais/LinhaLiquido';
import { Equalizar } from './Equalizar';
import { Controladores } from './Controladores';
import { AjudaVet } from './mais/AjudaVet';
import { Vinhos } from './mais/Vinhos';
import { CargaTermica } from './CargaTermica';
import { Adega3D, CamaraFria } from './CamaraFria';
import { Projetos } from './Projetos';
import { Compressores } from './Compressores';
import { EscolhaBarra, itensDaBarra } from './mais/EscolhaBarra';
import { CapturaBluetooth } from './mais/CapturaBluetooth';
import { RelogioTela } from './RelogioTela';
import { FaixaTransmissao, PerguntaDaOrigem, TransmissaoTela } from './Transmissao';
import { iniciarPonteRelogio } from '../relogio/ponte';
import { prepararTransmissao, useAltitudeDeFora } from '../transmissao';
import { PainelManifold } from './PainelManifold';
import { VacuometroTesto } from './VacuometroTesto';
import { AlertaAoVivo, BarraColeta, Gravacoes } from './Gravacoes';
import { gravacoesAgora, iniciarGravacaoAutomatica } from './gravacoes';
import { FolhaRelatorio } from './relatorio/FolhaRelatorio';
import { VisitaPorGps } from './VisitaPorGps';
import { gravacoesAoSalvar } from '../core/relatorio/vinculo';
import { temperaturasPendentes, usarTemperaturas } from './temperaturas';
import { AlicateBluetooth } from './AlicateBluetooth';
import { BarraInstrumentos, LuzesTopo } from './BarraInstrumentos';
import { SimuladorExploradorAdiado } from './simulador/adiado';
import { useCabecalho } from './cabecalho';
import { useSaidaSegura } from './saida';
import { limparEstadoPreso } from './historico';
import { AvisoSaida, ConfirmaSaida } from './comp/ConfirmaSaida';
import {
  ANDAMENTO_VAZIO, ESTATICA_VAZIA, andamentoVazio, apagar, atendimentosDoEquipamento, guardar, novoId, retratoDaVisita, useAndamento,
  useListaAtendimentos, type Atendimento,
} from './atendimentos';
import { calcularResultado, resumoDoResultado, type Campos } from './leituras';
import { contestacaoVazia, type Contestacao } from '../core/contestacao';
import type { Leituras } from '../core/diagnostico';
import { modoDiagnostico, useModoDiagnostico } from './modoDiagnostico';
import { SeletorModoDiagnostico } from './comp/SeletorModoDiagnostico';
import { AvisoAparelho, AvisoContinuando, CartaoSalvar, FolhaSalvar, type DadosSalvar } from './SalvarAtendimento';
import { Equipamentos } from './mais/Equipamentos';
import { FichaEquipamento } from './FichaEquipamento';
import { FolhaEquipamento } from './FormEquipamento';
import { CartaoComparaAtual } from './Historico';
import {
  acharEquipamento, adicionarEquipamento, etiquetaEquipamento, gravarEquipamento, nomeEquipamento, removerEquipamento, useCadastro,
  type Equipamento, type NovoEquipamento,
} from './cadastro';
import { Atendimentos, nomeDoSistema } from './mais/Atendimentos';
import { Agenda } from './mais/Agenda';
import { FolhaRelato, Relatos } from './mais/Relatar';
import { descreverTela, pendentes, useRelatos } from './relatos';
import { diaDe, situacao, useAgenda, visitasDoDia } from './agenda';
import type { DadosLinkVisita } from './linkProfundo';
import { useLinkProfundo } from './linkProfundoOuvinte';
import { testePressaoEstatica } from '../core/diagnostico';
import { fmt, lerNumero } from './campos';
import { Marca, StatusRede } from './new/base';
import { AoVivoNew, GraficoNew, VacuoNew } from './new/AoVivo';
import { FolhaFluido } from './FluidoManifold';
import type { AcoesFluido } from './comp/AvisoFluido';
import { fluidoDaConta } from '../core/fluidoManifold';
import { Casca } from './manifold/Casca';
import { useGasDoManifold } from './manifold/gas';
import { LUGAR_INICIAL, ehDeAjustes, ehSubtela, tituloDaAba, tituloDaTela, type Lugar, type Tela } from './manifold/telas';
import { camposDoManifold, situacaoManifold } from './ManifoldBluetooth';

/** Navegação principal: cinco abas fixas na barra de baixo; cada uma tem suas fichas no topo (src/ui/fichas.ts). */
type Aba = IdAba;

/** Nome curto do tipo de sistema para a barra de contexto. */
const CURTO: Record<string, string> = {
  ac_capilar: 'AC capilar', ac_vet: 'AC com VET', ac_inverter: 'Inverter / VRF',
  ref_media: 'Refrig. média', ref_baixa: 'Refrig. baixa', adega: 'Adega',
  camara_resfriados: 'Câmara resfriados', camara_congelados: 'Câmara congelados',
};

/** Títulos do topo no tema New (como no desenho: Régua P×T, Pressão estática, Mais). */
function tituloNew(aba: Aba, fichaDiag: FichaDiag, fichaConsulta: FichaConsulta, padrao: string): string {
  if (aba === 'diag' && fichaDiag === 'estatica') return 'Pressão estática';
  if (aba === 'consulta' && fichaConsulta === 'pt') return 'Régua P×T';
  if (aba === 'ajustes') return 'Mais';
  return padrao;
}

export function App() {
  const [cfgGuardada, set] = useConfig();
  // Acompanhando outro celular, a altitude das contas é a do local da medição.
  const altitudeDeFora = useAltitudeDeFora();
  const cfg = altitudeDeFora === null ? cfgGuardada : { ...cfgGuardada, altitude: String(altitudeDeFora) };
  const [prefs, setPrefs] = usePreferencias();
  const [barra, setBarra] = useBarra();
  const [aba, setAba] = useState<Aba>('diag');
  const [fichaDiag, setFichaDiag] = useState<FichaDiag>('leituras');
  const [fichaConsulta, setFichaConsulta] = useState<FichaConsulta>('pt');
  const [fichaAparelhos, setFichaAparelhos] = useState<FichaAparelhos>('vivo');
  const [fichaServico, setFichaServico] = useState<FichaServico>('agenda');
  const atualizacao = useAtualizacao();
  const [folha, setFolha] = useState(false);
  /** Folha "Fluido das contas" (do manifold ou escolhido à mão), aberta pelo painel ao vivo. */
  const [folhaFluido, setFolhaFluido] = useState(false);
  const acoesFluido: AcoesFluido = { aoMudar: set, aoEscolher: () => setFolhaFluido(true) };
  const [cab, setCab] = useCabecalho();
  // Leituras do Diagnóstico e da Estática: ficam guardadas no celular mesmo se o app fechar.
  const [andamento, setAndamento] = useAndamento();
  // Os avisos de 5 em 5 minutos da gravação respeitam o que o técnico contestou no Diagnóstico.
  const contestacaoAtual = useRef(andamento.contestacao);
  contestacaoAtual.current = andamento.contestacao;
  // Modo do diagnóstico: instrumentação, manual ou automático. No manual, `pedidoDiag` guarda as leituras do momento em que o técnico pediu.
  const [modoDiag] = useModoDiagnostico();
  const [pedidoDiag, setPedidoDiag] = useState<Leituras | null>(null);
  /** O motor de hipóteses entra na conta (ao salvar e ao comparar visitas) só no automático, ou no manual depois do pedido. */
  const comDiagnostico = modoDiag === 'automatico' || (modoDiag === 'manual' && pedidoDiag !== null);
  const [atendimentos, setAtendimentos] = useListaAtendimentos();
  const [cadastro, setCadastro] = useCadastro();
  const [equipAberto, setEquipAberto] = useState<string | null>(null);
  /** Formulário de aparelho aberto: 'novo' ou o id do aparelho em edição. */
  const [formEquip, setFormEquip] = useState<string | null>(null);
  const [relatos, setRelatos] = useRelatos();
  const [folhaRelato, setFolhaRelato] = useState(false);
  const [agenda, setAgenda] = useAgenda();
  /** Link "Nova visita" esperando para abrir o formulário; a Agenda consome e zera (uma vez só). */
  const [linkVisita, setLinkVisita] = useState<DadosLinkVisita | null>(null);
  const hoje = visitasDoDia(agenda, diaDe(new Date()));
  const [folhaSalvar, setFolhaSalvar] = useState(false);
  const leituras = andamento.leituras;
  const setLeituras = (f: (x: Campos) => Campos) => setAndamento((a) => ({ ...a, leituras: f(a.leituras) }));
  const atual = atendimentos.find((a) => a.id === andamento.atendimentoId);
  const [resultadoAberto, setResultadoAberto] = useState(false);
  /** Visita com a folha do relatório em PDF aberta. */
  const [relatorioId, setRelatorioId] = useState<string | null>(null);
  /** Tela aberta por cima da aba. Nos temas de cinco abas, só as de Ajustes; no Manifold, todas (resultado, ferramentas, fichas…). */
  const [sub, setSub] = useState<Tela | null>(null);
  /** O que a tela já abre escolhido (ex.: o fluido achado na busca). */
  const [arg, setArg] = useState<string | undefined>();
  const [tema, setTema] = useTema();
  // Tema Manifold: outra organização do app, em quatro abas (src/ui/manifold). Os dados e o botão Voltar são os mesmos.
  const manif = usaCasca(tema);
  const [lugar, setLugar] = useState<Lugar>(LUGAR_INICIAL);
  /** Rolagem de cada tela empilhada, para o Voltar devolver o técnico ao mesmo ponto (Manifold). */
  const alturas = useRef<number[]>([]);
  const manifRef = useRef(manif);
  manifRef.current = manif;
  // No Manifold, medir e ver o resultado é uma tela só: as contas seguem o gás do manifold ligado, a não ser com fluido escolhido à mão.
  const gas = useGasDoManifold(manif);
  const ultimoGas = useRef<string | null>(null);
  const cfgConta = gas ? { ...cfg, fluido: fluidoDaConta(gas, cfg) } : cfg;
  // Desligou o manifold: as leituras dele continuam na tela, então o app fica com o gás em que elas foram feitas.
  useEffect(() => {
    if (gas) { ultimoGas.current = gas; return; }
    const antes = ultimoGas.current;
    ultimoGas.current = null;
    if (antes && manif) set({ fluido: fluidoDaConta(antes, cfg) });
  }, [gas]);
  // Tema New: outra estrutura em algumas telas (manômetros em arco, gráfico, régua) e a barra flutuante.
  const novo = useNew();
  // O Gráfico só existe no New: ao voltar para outro tema, a ficha volta para Ao vivo.
  const fichaAparelhosVista: FichaAparelhos = !novo && fichaAparelhos === 'grafico' ? 'vivo' : fichaAparelhos;
  const [novidadeNova, setNovidadeNova] = useState(() => temNaoVista());
  const { arExterno } = useLocalAutomatico({
    altitude: prefs.altitudeAutomatica,
    arExterno: prefs.arExternoAutomatico,
    aoAchar: (m) => set({ altitude: String(m) }),
  });

  // Grava sozinho as leituras do manifold e do vacuômetro enquanto estiverem conectados (de qualquer tela).
  // A cada 5 minutos de gravação, aponta os possíveis problemas com o gás, o tipo de sistema e a altitude do app.
  useEffect(() => {
    iniciarGravacaoAutomatica(() => {
      const c = cfgRelogio.current;
      return {
        fluido: c.fluido, fluidoManual: c.fluidoManual, perfil: c.perfis.find((p) => p.id === c.perfil) ?? c.perfis[0], compressor: c.compressor, altitude: lerNumero(c.altitude) ?? 0,
        contestacao: contestacaoAtual.current,
        // Lido na hora da verificação: trocar o modo vale já na próxima, sem reiniciar a gravação.
        diagnostico: modoDiagnostico() === 'automatico',
      };
    });
  }, []);

  // Leituras ao vivo para o app do relógio (Galaxy Watch), quando o APK tem a ponte.
  const cfgRelogio = useRef(cfg);
  cfgRelogio.current = cfg;
  useEffect(() => {
    const lerCfg = () => ({ fluido: cfgRelogio.current.fluido, fluidoManual: cfgRelogio.current.fluidoManual, altitude: lerNumero(cfgRelogio.current.altitude) ?? 0 });
    iniciarPonteRelogio(lerCfg);
    prepararTransmissao(lerCfg);
  }, []);

  // Resultado e telas de Ajustes entram no histórico para o botão Voltar do celular fechar só elas.
  useEffect(() => {
    // Recarregar (ex.: "Atualizar agora") mantém o estado da entrada do histórico, mas o app nasce na tela principal:
    // sem limpar, o Voltar de qualquer subtela cai de novo em Atualizações e a saída fica presa.
    limparEstadoPreso(history);
    const voltar = () => {
      const estado = history.state as { sub?: Tela; arg?: string; equip?: string; nivel?: number } | null;
      setResultadoAberto(false);
      setSub(estado?.sub ?? null);
      setArg(estado?.arg);
      setEquipAberto(estado?.equip ?? null);
      if (manifRef.current) { const y = alturas.current[estado?.nivel ?? 0] ?? 0; requestAnimationFrame(() => window.scrollTo(0, y)); }
    };
    window.addEventListener('popstate', voltar);
    return () => window.removeEventListener('popstate', voltar);
  }, []);
  const abrirResultado = () => {
    history.pushState({ resultado: true }, '');
    setResultadoAberto(true);
    window.scrollTo(0, 0);
  };
  const fecharResultado = () => {
    if ((history.state as { resultado?: boolean } | null)?.resultado) history.back();
    else setResultadoAberto(false);
    window.scrollTo(0, 0);
  };
  const noResultado = aba === 'diag' && fichaDiag === 'leituras' && resultadoAberto;

  const abrirSub = (s: Tela, a?: string) => {
    const nivel = ((history.state as { nivel?: number } | null)?.nivel ?? 0) + 1;
    alturas.current[nivel - 1] = window.scrollY;
    history.pushState({ sub: s, nivel, ...(a ? { arg: a } : {}) }, '');
    setSub(s);
    setArg(a);
    if (s === 'atualizacoes') { marcarVistas(); setNovidadeNova(false); }
    window.scrollTo(0, 0);
  };
  const fecharSub = () => {
    if ((history.state as { sub?: string } | null)?.sub) history.back();
    else setSub(null);
    if (!manif) window.scrollTo(0, 0);
  };
  /** Sai de todas as subtelas empilhadas de uma vez (ao trocar de aba). */
  const sairDasSubs = () => {
    const nivel = (history.state as { nivel?: number } | null)?.nivel ?? 0;
    alturas.current = [];
    if (nivel > 0) history.go(-nivel);
    setSub(null);
  };
  const naSub = aba === 'ajustes' && ehSubtela(sub);
  /** Tema Manifold: vai para uma aba (ou ficha) fechando o que estiver aberto por cima. */
  const mudarLugar = (m: Partial<Lugar>) => {
    if (sub) { sairDasSubs(); setEquipAberto(null); }
    setLugar((l) => ({ ...l, ...m }));
    window.scrollTo(0, 0);
  };
  /** Vai para Diagnóstico › Leituras, ou Medir › Pressões no Manifold. */
  const irParaLeituras = () => {
    if (manif) mudarLugar({ aba: 'medir', medir: 'pressoes' });
    else if (equipAberto) fecharEquip();
    setAba('diag');
    setFichaDiag('leituras');
  };
  /** Troca o tema sem sair de Aparência: cada organização continua de Ajustes. */
  const mudarTema = (t: Tema) => {
    if (usaCasca(t) && !manif) setLugar(LUGAR_INICIAL);
    if (!usaCasca(t) && manif) setAba('ajustes');
    setTema(t);
  };

  /** Abre a ficha de um aparelho (entra no histórico para o Voltar do celular fechar só ela). */
  const abrirEquip = (id: string) => {
    if (manif) {
      const nivel = ((history.state as { nivel?: number } | null)?.nivel ?? 0) + 1;
      alturas.current[nivel - 1] = window.scrollY;
      history.pushState({ sub: 'equipamento', equip: id, nivel }, '');
      setSub('equipamento');
    } else history.pushState({ equip: id }, '');
    setEquipAberto(id);
    window.scrollTo(0, 0);
  };
  const fecharEquip = () => {
    if ((history.state as { equip?: string } | null)?.equip) history.back();
    else setEquipAberto(null);
    window.scrollTo(0, 0);
  };
  const equipAtual = acharEquipamento(cadastro, equipAberto);
  // Link externo "Nova visita": fecha o que estiver aberto e vai para Serviço › Agenda, com o formulário já preenchido.
  const abrirLinkVisita = (dados: DadosLinkVisita) => {
    if (resultadoAberto) fecharResultado();
    if (sub) sairDasSubs();
    if (equipAberto && !manif) fecharEquip();
    setLugar((l) => ({ ...l, aba: 'servicos', servicos: 'agenda' }));
    setFolha(false); setFolhaFluido(false); setFolhaSalvar(false); setFolhaRelato(false); setFormEquip(null);
    setAba('servico'); setFichaServico('agenda');
    setLinkVisita({ ...dados });
    window.scrollTo(0, 0);
  };
  const abrirLinkRef = useRef(abrirLinkVisita);
  abrirLinkRef.current = abrirLinkVisita;
  useLinkProfundo((d) => abrirLinkRef.current(d));
  const naFicha = !manif && aba === 'servico' && fichaServico === 'equipamentos' && equipAtual !== undefined;
  // Dicas de uso: a tela atual e se o técnico reabriu a orientação pelo `?` (volta ao normal ao trocar de tela).
  const telaDica = telaDaDica({ aba, ficha: aba === 'diag' ? fichaDiag : aba === 'consulta' ? fichaConsulta : aba === 'aparelhos' ? fichaAparelhosVista : fichaServico, resultado: noResultado, equipamento: naFicha });
  const [dicaReaberta, setDicaReaberta] = useState<TelaDica | null>(null);
  const reaberta = telaDica !== null && dicaReaberta === telaDica;
  const botaoAjuda = <BotaoAjudaDica tela={telaDica} aberta={reaberta} aoAlternar={() => setDicaReaberta(reaberta ? null : telaDica)} />;

  // Tema Modos: o modo é a casa. De Medir, Ferramentas ou Serviços, o Voltar leva a ele antes de pensar em sair.
  const voltaAoModo = tema === 'modos' && lugar.aba !== 'inicio';
  // Botão Voltar do Android: fecha janelas, depois resultado e subtelas; na tela principal pede confirmação para sair.
  const saida = useSaidaSegura({
    podeVoltarNoApp: () => resultadoAberto || sub !== null || naFicha || voltaAoModo,
    voltarNoApp: () => {
      if (resultadoAberto) fecharResultado();
      else if (naFicha) fecharEquip();
      else if (sub === null && voltaAoModo) mudarLugar({ aba: 'inicio' });
      else fecharSub();
    },
  });

  // Com o teclado aberto, a barra de resultado e a navegação saem da frente do campo.
  useEffect(() => {
    let volta: ReturnType<typeof setTimeout> | undefined;
    const entra = (e: FocusEvent) => {
      const campo = e.target as HTMLElement;
      if (!campo.matches?.('input[type="text"]')) return;
      clearTimeout(volta);
      document.body.classList.add('digitando');
      // O topo encolhe e o teclado sobe: depois que a tela se ajusta, traz o campo para o meio da área visível.
      for (const atraso of [120, 400]) setTimeout(() => { if (document.activeElement === campo) campo.scrollIntoView({ block: 'center', behavior: 'auto' }); }, atraso);
    };
    // Espera o toque acabar: se o topo crescesse na hora, o botão sairia de baixo do dedo e o toque se perderia.
    const sai = () => { clearTimeout(volta); volta = setTimeout(() => document.body.classList.remove('digitando'), 200); };
    document.addEventListener('focusin', entra);
    document.addEventListener('focusout', sai);
    return () => { clearTimeout(volta); document.removeEventListener('focusin', entra); document.removeEventListener('focusout', sai); };
  }, []);

  // O estilo vai para o <html>: a bolha precisa de uma barra mais alta e o conteúdo sobe junto.
  useEffect(() => { document.documentElement.dataset.barra = barra.estilo; }, [barra.estilo]);

  const titulo = novo ? tituloNew(aba, fichaDiag, fichaConsulta, infoAba(aba).titulo) : infoAba(aba).titulo;
  // Onde o técnico estava antes de abrir Ajustes: segue o relato como "tela anterior".
  const telaAtual = manif ? descreverTela(lugar.aba === 'inicio' ? 'Início' : tituloDaAba(lugar.aba, new Date()), sub ? tituloDaTela(sub) : undefined) : descreverTela(
    titulo,
    aba === 'diag' ? (fichaDiag === 'estatica' ? 'Estática' : resultadoAberto ? 'Resultado' : 'Leituras')
      : aba === 'consulta' ? FICHAS_CONSULTA.find((f) => f.id === fichaConsulta)?.nome
      : aba === 'aparelhos' ? FICHAS_APARELHOS_NEW.find((f) => f.id === fichaAparelhosVista)?.nome
      : aba === 'servico' ? FICHAS_SERVICO.find((f) => f.id === fichaServico)?.nome
      : ehSubtela(sub) ? SUBTELAS[sub] : undefined,
    naFicha && 'Ficha do equipamento',
  );
  const telaAntesDeAjustes = useRef(telaAtual);
  if (manif ? !ehDeAjustes(sub) : aba !== 'ajustes') telaAntesDeAjustes.current = telaAtual;
  // Diagnóstico e as consultas que usam fluido, unidade e altitude mostram o contexto em uma linha no topo.
  const comContexto = aba === 'diag' || (aba === 'consulta' && CONSULTA_COM_CONTEXTO.includes(fichaConsulta));
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const temLeitura = Object.values(leituras).some((v) => v !== '');
  const temEstatica = !!(andamento.estatica.pressao || andamento.estatica.temperatura);
  // O pedido do modo manual vale para as leituras daquele serviço: sai quando o modo muda ou as leituras são limpas.
  useEffect(() => { if (modoDiag !== 'manual' || !temLeitura) setPedidoDiag(null); }, [modoDiag, temLeitura]);

  /** Guarda o que está na tela como atendimento (novo, ou por cima do que está sendo continuado). */
  const salvarAtendimento = ({ local: localDigitado, obs, servicos, pecas, recomendacoes, novo, equipamentoId, novoEquipamento }: DadosSalvar) => {
    const agora = new Date().toISOString();
    // Aparelho escolhido (ou cadastrado agora): o atendimento entra no histórico dele e leva o nome dele como local.
    let cad = cadastro;
    let eqId = equipamentoId ?? undefined;
    if (novoEquipamento) {
      const r = adicionarEquipamento(cadastro, novoEquipamento, novoId(), agora, novoId());
      cad = r.cadastro;
      eqId = r.equipamento.id;
      setCadastro(() => r.cadastro);
    }
    const eq = acharEquipamento(cad, eqId);
    const local = eq ? etiquetaEquipamento(cad, eq) : localDigitado;
    // O ar externo da previsão do tempo entra no resultado; fica guardado como leitura para a conta bater ao reabrir.
    const auto: Campos = arExterno && !leituras.tArCondensador ? { tArCondensador: fmt(arExterno.valor) } : {};
    const r = calcularResultado(cfgConta, perfil, leituras, auto, andamento.contestacao, comDiagnostico);
    const pe = lerNumero(andamento.estatica.pressao), te = lerNumero(andamento.estatica.temperatura);
    const base = novo ? undefined : atual;
    const gravacoes = gravacoesAoSalvar(base, atendimentos, gravacoesAgora(), Date.parse(agora));
    const temperaturas = [...(base?.temperaturas ?? []), ...temperaturasPendentes()];
    usarTemperaturas();
    const a: Atendimento = {
      id: base?.id ?? novoId(),
      criado: base?.criado ?? agora,
      atualizado: agora,
      local, obs,
      ...(servicos ? { servicos } : {}), ...(pecas ? { pecas } : {}), ...(recomendacoes ? { recomendacoes } : {}),
      ...(gravacoes.length > 0 ? { gravacoes } : {}),
      ...(temperaturas.length > 0 ? { temperaturas } : {}),
      ...(base?.relatorio ? { relatorio: base.relatorio } : {}),
      ...(base?.clienteId ? { clienteId: base.clienteId } : {}),
      contexto: { fluido: cfgConta.fluido, perfil: cfg.perfil, compressor: cfg.compressor, unidade: cfg.unidade, altitude: cfg.altitude },
      leituras: r ? { ...leituras, ...auto } : { ...leituras },
      estatica: andamento.estatica,
      resumo: r ? resumoDoResultado(perfil, r) : null,
      resumoEstatica: pe !== undefined && te !== undefined
        ? testePressaoEstatica(cfg.fluido, pe, cfg.unidade, lerNumero(cfg.altitude) ?? 0, te) : null,
      ...(andamento.sintoma ? { sintoma: andamento.sintoma } : {}),
      ...(eq ? { equipamentoId: eq.id } : {}),
      ...(andamento.contestacao ? { contestacao: andamento.contestacao } : {}),
    };
    setAtendimentos((l) => guardar(l, a));
    setAndamento((x) => {
      const { equipamentoId: _, ...resto } = x;
      return { ...resto, leituras: a.leituras, atendimentoId: a.id, ...(eq ? { equipamentoId: eq.id } : {}) };
    });
    setFolhaSalvar(false);
  };

  /** Tema New › Salvar no painel ao vivo: a leitura do manifold vai para o Diagnóstico e abre "Salvar atendimento". */
  const salvarDoManifold = () => {
    const bt = situacaoManifold();
    const l = bt.estado === 'lendo' ? bt.leitura : null;
    if (l) {
      setLeituras((x) => ({ ...x, ...camposDoManifold(l, cfg) }));
      // O atendimento guarda o mesmo fluido das contas que o painel está mostrando.
      set({ fluido: fluidoDaConta(l.fluido, cfg) });
    }
    setFolhaSalvar(true);
  };

  /** Abre um atendimento salvo para continuar: leituras de volta e o mesmo equipamento. */
  const continuarAtendimento = (a: Atendimento) => {
    setPedidoDiag(null);
    setAndamento(() => ({
      leituras: a.leituras, estatica: a.estatica, atendimentoId: a.id,
      ...(a.sintoma ? { sintoma: a.sintoma } : {}), ...(a.equipamentoId ? { equipamentoId: a.equipamentoId } : {}),
      ...(a.contestacao ? { contestacao: a.contestacao } : {}),
    }));
    const m: Partial<typeof cfg> = { fluido: a.contexto.fluido, unidade: a.contexto.unidade, altitude: a.contexto.altitude };
    if (cfg.perfis.some((p) => p.id === a.contexto.perfil)) m.perfil = a.contexto.perfil;
    if (a.contexto.compressor) m.compressor = a.contexto.compressor;
    set(m);
    irParaLeituras();
  };
  /** Cadastra ou atualiza um aparelho pelo formulário completo. */
  const gravarAparelho = (d: NovoEquipamento, idExistente: string | null) => {
    const r = gravarEquipamento(cadastro, d, idExistente, novoId(), new Date().toISOString(), novoId());
    setCadastro(() => r.cadastro);
    setFormEquip(null);
    if (!idExistente) { setAba('servico'); setFichaServico('equipamentos'); setLugar((l) => ({ ...l, aba: 'servicos', servicos: 'equipamentos' })); abrirEquip(r.equipamento.id); }
  };
  /** Abre o Diagnóstico para uma leitura nova daquele aparelho, já com o fluido e o tipo de sistema dele. */
  const novaLeituraDoAparelho = (e: Equipamento) => {
    setPedidoDiag(null);
    setAndamento(() => ({ ...ANDAMENTO_VAZIO, equipamentoId: e.id }));
    const m: Partial<typeof cfg> = {};
    if (e.fluido) m.fluido = e.fluido;
    if (cfg.perfis.some((p) => p.id === e.perfil)) m.perfil = e.perfil;
    set(m);
    irParaLeituras();
    window.scrollTo(0, 0);
  };
  const apagarAparelho = (e: Equipamento) => {
    setCadastro((c) => removerEquipamento(c, e.id));
    setAtendimentos((l) => l.map((a) => { if (a.equipamentoId !== e.id) return a; const { equipamentoId: _, ...resto } = a; return resto; }));
    if (andamento.equipamentoId === e.id) setAndamento((a) => { const { equipamentoId: _, ...resto } = a; return resto; });
    fecharEquip();
  };
  const telaOcupada = (id: string) => !andamentoVazio(andamento) && andamento.atendimentoId !== id;
  // Aparelho do histórico em que se está trabalhando (vem de uma ficha de equipamento ou de um atendimento salvo).
  const eqAndamento = acharEquipamento(cadastro, andamento.equipamentoId);
  const aviso = (atual || eqAndamento) ? (
    <>
      {atual && <AvisoContinuando atual={atual} aoNovo={() => setAndamento((a) => ({ ...ANDAMENTO_VAZIO, ...(a.equipamentoId ? { equipamentoId: a.equipamentoId } : {}) }))} />}
      {eqAndamento && <AvisoAparelho cadastro={cadastro} equipamento={eqAndamento}
        aoTirar={() => setAndamento((a) => { const { equipamentoId: _, ...resto } = a; return resto; })} />}
    </>
  ) : null;
  // No Resultado: as leituras de agora contra a última visita guardada do mesmo aparelho.
  const comparaAtual = (() => {
    if (!eqAndamento) return null;
    const auto: Campos = arExterno && !leituras.tArCondensador ? { tArCondensador: fmt(arExterno.valor) } : {};
    const r = calcularResultado(cfgConta, perfil, leituras, auto, andamento.contestacao, comDiagnostico);
    const anteriores = atendimentosDoEquipamento(atendimentos, eqAndamento.id).filter((v) => v.id !== andamento.atendimentoId);
    const retrato = retratoDaVisita(new Date().toISOString(), cfgConta, { ...leituras, ...auto }, r ? resumoDoResultado(perfil, r) : null);
    return <CartaoComparaAtual anteriores={anteriores} atual={retrato} nomeAparelho={nomeEquipamento(eqAndamento)} />;
  })();
  const cartaoSalvar = (
    <>
      {comparaAtual}
      <CartaoSalvar atual={atual} aoAbrir={() => setFolhaSalvar(true)} />
    </>
  );
  // Contexto em uma linha, só com os indicadores ligados em Ajustes › Aparência; tocar abre "Equipamento e local".
  const contexto = linhaDeContexto(cab.itens, {
    fluido: fluido(cfg.fluido).rotulo, sistema: CURTO[perfil.id] ?? perfil.nome, unidade: uni, altitude: `${cfg.altitude || '0'} m`,
  }, aba === 'diag');
  const resumoEquipamento = `${fluido(cfg.fluido).rotulo} · ${CURTO[perfil.id] ?? perfil.nome} · ${cfg.altitude || '0'} m`;
  // Ponto vermelho em Ajustes: novidade que ainda não foi vista ou atualização esperando.
  const avisoAtualizacao = novidadeNova || ['disponivel', 'pronta', 'precisa-apk'].includes(atualizacao.fase);

  const setSintoma = (id: string | undefined) => setAndamento((a) => {
    const { sintoma: _, ...resto } = a;
    return id ? { ...resto, sintoma: id } : resto;
  });
  const setContestacao = (c: Contestacao) => setAndamento((a) => {
    const { contestacao: _, ...resto } = a;
    return contestacaoVazia(c) ? resto : { ...resto, contestacao: c };
  });
  const limparLeituras = () => setAndamento((a) => {
    const { sintoma: _, contestacao: __, ...resto } = a;
    return { ...resto, leituras: {}, atendimentoId: temEstatica ? a.atendimentoId : null };
  });
  const limparEstatica = () => setAndamento((a) => ({ ...a, estatica: ESTATICA_VAZIA }));
  const apagarAtendimento = (id: string) => {
    setAtendimentos((l) => apagar(l, id));
    if (andamento.atendimentoId === id) setAndamento((a) => ({ ...a, atendimentoId: null }));
  };

  // Telas e folhas que valem para as duas organizações do app (cinco abas e Manifold).
  const telaAgenda = <Agenda agenda={agenda} setAgenda={setAgenda} link={linkVisita} aoConsumirLink={() => setLinkVisita(null)} />;
  const telaEquipamentos = <Equipamentos cadastro={cadastro} cfg={cfg} atendimentos={atendimentos} aoAbrir={abrirEquip} aoNovo={() => setFormEquip('novo')} />;
  const telaFicha = equipAtual && (
    <FichaEquipamento equipamento={equipAtual} cadastro={cadastro} cfg={cfg} atendimentos={atendimentos} aoContinuar={continuarAtendimento}
      telaOcupada={!andamentoVazio(andamento) && andamento.atendimentoId === null} aoNovaLeitura={novaLeituraDoAparelho}
      aoEditar={(e) => setFormEquip(e.id)} aoApagar={apagarAparelho} />
  );
  const subtela = (
    <>
      {sub === 'aparencia' && <Aparencia tema={tema} setTema={mudarTema} cab={cab} setCab={setCab} />}
      {sub === 'atualizacoes' && (
        <>
          <CartaoAtualizacoes />
          <section class="menu-secao" aria-labelledby="versoes-titulo">
            <h2 class="menu-secao-titulo" id="versoes-titulo">O que mudou em cada versão</h2>
            <HistoricoVersoes comResumo={false} />
          </section>
        </>
      )}
      {sub === 'dados' && <DadosExportacao />}
      {sub === 'sobre' && <SobreApp />}
      {sub === 'relatos' && <Relatos lista={relatos} setLista={setRelatos} />}
      {sub === 'ajuda' && <CentralAjuda />}
      {sub === 'barra' && <EscolhaBarra barra={barra} setBarra={setBarra} />}
    </>
  );
  const folhas = (
    <>
      <AvisoSaida visivel={saida.aviso} />
      <PerguntaDaOrigem />
      <ConfirmaSaida aberta={saida.confirmando} aoCancelar={saida.cancelar} aoSair={saida.sair} />

      <FolhaSalvar aberta={folhaSalvar} aoFechar={() => setFolhaSalvar(false)} atual={atual} aoSalvar={salvarAtendimento}
        cadastro={cadastro} equipamentoId={andamento.equipamentoId} padrao={{ fluido: cfg.fluido, perfil: cfg.perfil, resumo: resumoEquipamento }}
        gravacoes={folhaSalvar ? gravacoesAoSalvar(atual, atendimentos, gravacoesAgora(), Date.now()).length : 0} />

      <VisitaPorGps atendimentos={atendimentos} cadastro={cadastro}
        contexto={{ fluido: cfg.fluido, perfil: cfg.perfil, compressor: cfg.compressor, unidade: cfg.unidade, altitude: cfg.altitude }}
        aoLigar={(lista, cad, visita) => {
          setAtendimentos(() => lista);
          setCadastro(() => cad);
          // Sem nada digitado na tela, o próximo "Salvar" completa esta visita.
          setAndamento((x) => (Object.values(x.leituras).some(Boolean) || x.estatica.pressao || x.estatica.temperatura
            ? x : { leituras: {}, estatica: x.estatica, atendimentoId: visita.id, ...(visita.equipamentoId ? { equipamentoId: visita.equipamentoId } : {}) }));
        }} />

      <FolhaRelatorio atendimento={atendimentos.find((a) => a.id === relatorioId)} atendimentos={atendimentos} cadastro={cadastro} nomeSistema={nomeDoSistema(cfg)}
        aoGuardar={(a) => setAtendimentos((l) => guardar(l, a))} aoFechar={() => setRelatorioId(null)} />

      <FolhaRelato aberta={folhaRelato} aoFechar={() => setFolhaRelato(false)} tela={telaAntesDeAjustes.current} setRelatos={setRelatos} />

      <FolhaEquipamento aberta={formEquip !== null} aoFechar={() => setFormEquip(null)} cfg={cfg} cadastro={cadastro}
        equipamento={formEquip && formEquip !== 'novo' ? acharEquipamento(cadastro, formEquip) : undefined} aoSalvar={gravarAparelho} />

      <FolhaFluido aberta={folhaFluido} aoFechar={() => setFolhaFluido(false)} cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} />

      <Folha aberta={folha} titulo="Equipamento e local" aoFechar={() => setFolha(false)}>
        <Sistema cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />
      </Folha>
    </>
  );
  const salvarNaColeta = temLeitura || temEstatica ? () => setFolhaSalvar(true) : undefined;
  /** Sem leitura digitada, a visita é salva só com o que os instrumentos gravaram. */
  const salvarVisita = () => setFolhaSalvar(true);

  if (manif) {
    return (
      <>
        <Casca hud={hudDoTema(tema)} modos={tema === 'modos'} abrirEquip={abrirEquip} cfg={cfg} cfgConta={cfgConta} set={set} prefs={prefs} setPrefs={setPrefs} lugar={lugar} mudarLugar={mudarLugar}
          tela={sub} arg={arg} abrir={abrirSub} voltar={fecharSub} andamento={andamento} setAndamento={setAndamento} setLeituras={setLeituras}
          atual={atual} localAtual={atual?.local || (eqAndamento ? etiquetaEquipamento(cadastro, eqAndamento) : null)} arExterno={arExterno}
          pedido={pedidoDiag} setPedido={setPedidoDiag} setSintoma={setSintoma} setContestacao={setContestacao} fluido={acoesFluido}
          cadastro={cadastro} atendimentos={atendimentos} visitas={hoje} telaOcupada={telaOcupada} aoContinuar={continuarAtendimento} aoApagar={apagarAtendimento}
          aviso={aviso} comparacao={comparaAtual} cartaoSalvar={cartaoSalvar} aoSalvar={() => setFolhaSalvar(true)} salvarNaColeta={salvarNaColeta} salvarVisita={salvarVisita} aoRelatorio={setRelatorioId}
          limpar={temLeitura || atual || andamento.sintoma ? limparLeituras : undefined} limparEstatica={temEstatica ? limparEstatica : undefined}
          equipamento={resumoEquipamento} avisoAtualizacao={avisoAtualizacao} relatos={{ fila: pendentes(relatos).length, total: relatos.length }}
          abrirEquipamento={() => setFolha(true)} abrirRelato={() => setFolhaRelato(true)}
          subtela={subtela} agenda={telaAgenda} equipamentos={telaEquipamentos} ficha={telaFicha} subtituloFicha={equipAtual && etiquetaEquipamento(cadastro, equipAtual)} />
        <AlertaAoVivo />
        {folhas}
      </>
    );
  }

  return (
    <>
      <header class={`painel-topo${noResultado ? ' painel-resultado-topo' : ''}${comContexto && !cab.fixo ? ' rolavel' : ''}`}>
        {noResultado && (
          <CabecalhoVoltar titulo="Resultado" rotuloVoltar="Voltar às leituras" aoVoltar={fecharResultado} acoes={botaoAjuda}
            sub={`${fluido(cfg.fluido).rotulo} · ${CURTO[perfil.id] ?? perfil.nome} · ${cfg.altitude || '0'} m`} />
        )}
        {naSub && (
          <CabecalhoVoltar titulo={SUBTELAS[sub]} sub="Ajustes" rotuloVoltar="Voltar a Ajustes" aoVoltar={fecharSub} />
        )}
        {naFicha && equipAtual && (
          <CabecalhoVoltar titulo="Ficha do equipamento" sub={etiquetaEquipamento(cadastro, equipAtual)} rotuloVoltar="Voltar aos equipamentos" aoVoltar={fecharEquip} acoes={botaoAjuda} />
        )}
        {!noResultado && !naSub && !naFicha && (<>
        <div class="painel-linha">
          {novo ? <div class="nw-marca-linha"><Marca /><h1>{titulo}</h1></div> : <h1>{titulo}</h1>}
          <div class="painel-acoes">
            {novo && <StatusRede />}
            {aba === 'diag' && fichaDiag === 'leituras' && (temLeitura || atual || andamento.sintoma) && (
              <button type="button" class="botao-painel" onClick={limparLeituras}>Limpar</button>
            )}
            {aba === 'diag' && fichaDiag === 'estatica' && temEstatica && (
              <button type="button" class="botao-painel" onClick={limparEstatica}>Limpar</button>
            )}
            {aba === 'aparelhos' && <LuzesTopo />}
            {botaoAjuda}
            {comContexto && <BotaoFichaFluido id={cfg.fluido} rotulo={fluido(cfg.fluido).rotulo} claro />}
          </div>
        </div>
        {comContexto && contexto !== '' && (
          // Uma linha só; tocar abre "Equipamento e local" (fluido, sistema, unidade e altitude).
          <button type="button" class="contexto-linha" onClick={() => setFolha(true)} aria-label={`${contexto}. Trocar equipamento e local`}>
            <span class="icone-gps"><Icone nome="local" tamanho={15} espessura={2.4} /></span>
            <span class="contexto-linha-texto">{contexto}</span>
            <Icone nome="abaixo" tamanho={16} espessura={2.4} />
          </button>
        )}
        {aba === 'diag' && <SubAbas rotulo="Diagnóstico" fichas={FICHAS_DIAG} ativa={fichaDiag} aoEscolher={setFichaDiag} />}
        {aba === 'consulta' && <SubAbas rotulo="Consulta" fichas={FICHAS_CONSULTA} ativa={fichaConsulta} aoEscolher={setFichaConsulta} colunas={3} />}
        {aba === 'aparelhos' && (novo
          ? <FichasAparelhosNew ativa={fichaAparelhosVista} aoEscolher={setFichaAparelhos} />
          : <SubAbas rotulo="Aparelhos" fichas={FICHAS_APARELHOS} ativa={fichaAparelhosVista} aoEscolher={setFichaAparelhos} colunas={3} />)}
        {aba === 'servico' && (
          <SubAbas rotulo="Serviço" ativa={fichaServico} aoEscolher={setFichaServico}
            fichas={FICHAS_SERVICO.map((f) => ({ ...f, contagem: f.id === 'agenda' ? hoje.length : f.id === 'atendimentos' ? atendimentos.length : cadastro.equipamentos.length }))} />
        )}
        </>)}
        <FaixaTransmissao aoAbrir={() => {
          if (resultadoAberto) fecharResultado();
          if (sub) sairDasSubs();
          if (equipAberto) fecharEquip();
          setAba('aparelhos'); setFichaAparelhos('transmissao'); window.scrollTo(0, 0);
        }} />
      </header>

      <main class={`tela tela-${aba === 'diag' && fichaDiag === 'estatica' ? 'estatica' : aba}${naSub ? ` subtela subtela-${sub}` : aba === 'consulta' && fichaConsulta === 'faixas' ? ' subtela subtela-faixas' : ''}`}>
        <AvisoAtualizacao />
        <DicaContextual tela={telaDica} reaberta={reaberta} aoFecharReaberta={() => setDicaReaberta(null)} />
        {aba === 'diag' && fichaDiag === 'leituras' && <Diagnostico cfg={cfg} leituras={leituras} setLeituras={setLeituras} arExterno={arExterno} fluido={acoesFluido}
          resultadoAberto={resultadoAberto} abrirResultado={abrirResultado} fecharResultado={fecharResultado} topo={aviso} fimResultado={cartaoSalvar}
          sintoma={andamento.sintoma} setSintoma={setSintoma} contestacao={andamento.contestacao} setContestacao={setContestacao}
          pedido={pedidoDiag} setPedido={setPedidoDiag} />}
        {aba === 'diag' && fichaDiag === 'estatica' && <PressaoEstatica cfg={cfg} novo={novo} valor={andamento.estatica} onValor={(estatica) => setAndamento((a) => ({ ...a, estatica }))}
          topo={aviso} fim={cartaoSalvar} />}

        {aba === 'diag' && fichaDiag === 'equalizar' && <Equalizar cfg={cfg} perfil={perfil} leituras={leituras} setLeituras={setLeituras} />}

        {aba === 'consulta' && fichaConsulta === 'pt' && <TabelaPT cfg={cfg} set={set} novo={novo} />}
        {aba === 'consulta' && fichaConsulta === 'linha' && <LinhaLiquido cfg={cfg} leituras={leituras} />}
        {aba === 'consulta' && fichaConsulta === 'vet' && <AjudaVet />}
        {aba === 'consulta' && fichaConsulta === 'faixas' && <Faixas cfg={cfg} set={set} />}
        {aba === 'consulta' && fichaConsulta === 'vinhos' && <Vinhos cfg={cfg} set={set} />}
        {aba === 'consulta' && fichaConsulta === 'compressores' && <Compressores />}
        {aba === 'consulta' && fichaConsulta === 'simulador' && <SimuladorExploradorAdiado cfg={cfg} leituras={leituras} fluido={acoesFluido} />}
        {aba === 'consulta' && fichaConsulta === 'controladores' && <Controladores cadastro={cadastro} />}
        {aba === 'consulta' && fichaConsulta === 'carga' && <CargaTermica cfg={cfg} />}
        {aba === 'consulta' && fichaConsulta === 'camara' && <CamaraFria />}
        {aba === 'consulta' && fichaConsulta === 'adega3d' && <Adega3D />}
        {aba === 'consulta' && fichaConsulta === 'projetos' && <Projetos />}

        {aba === 'aparelhos' && (fichaAparelhosVista === 'vivo' || fichaAparelhosVista === 'grafico' || fichaAparelhosVista === 'vacuometro') && <SeletorModoDiagnostico compacto />}
        {aba === 'aparelhos' && !novo && (fichaAparelhosVista === 'vivo' || fichaAparelhosVista === 'vacuometro') && <BarraInstrumentos />}
        {aba === 'aparelhos' && !novo && fichaAparelhosVista === 'vivo' && <PainelManifold cfg={cfg} comConectar fluido={acoesFluido} />}
        {aba === 'aparelhos' && !novo && fichaAparelhosVista === 'vacuometro' && <VacuometroTesto />}
        {aba === 'aparelhos' && novo && fichaAparelhosVista === 'vivo' && (
          <AoVivoNew cfg={cfg} fluido={acoesFluido} aoGrafico={() => { setFichaAparelhos('grafico'); window.scrollTo(0, 0); }} aoSalvar={salvarDoManifold} />
        )}
        {aba === 'aparelhos' && novo && fichaAparelhosVista === 'grafico' && <GraficoNew cfg={cfg} aoSalvar={salvarDoManifold} />}
        {aba === 'aparelhos' && novo && fichaAparelhosVista === 'vacuometro' && <VacuoNew />}
        {aba === 'aparelhos' && fichaAparelhosVista === 'alicate' && <>{!novo && <BarraInstrumentos aoAbrir={false} />}<AlicateBluetooth unidade={cfg.unidade} /></>}
        {aba === 'aparelhos' && fichaAparelhosVista === 'gravacoes' && <Gravacoes unidade={cfg.unidade} aoSalvarVisita={salvarVisita} />}
        {aba === 'aparelhos' && fichaAparelhosVista === 'relogio' && <RelogioTela />}
        {aba === 'aparelhos' && fichaAparelhosVista === 'transmissao' && <TransmissaoTela />}
        {aba === 'aparelhos' && fichaAparelhosVista === 'foto' && <FotoIa />}
        {aba === 'aparelhos' && fichaAparelhosVista === 'bluetooth' && <CapturaBluetooth />}

        {aba === 'servico' && fichaServico === 'agenda' && telaAgenda}
        {aba === 'servico' && fichaServico === 'atendimentos' && (
          <Atendimentos lista={atendimentos} cfg={cfg} telaOcupada={telaOcupada} aoContinuar={continuarAtendimento} aoApagar={apagarAtendimento} aoRelatorio={setRelatorioId} />
        )}

        {aba === 'servico' && fichaServico === 'equipamentos' && !naFicha && telaEquipamentos}
        {naFicha && telaFicha}

        {aba === 'ajustes' && !naSub && (() => {
          const ajustes = (
            <Ajustes tema={tema} estiloBarra={barra.estilo} avisoAtualizacao={avisoAtualizacao} equipamento={resumoEquipamento} unidade={uni}
              abrir={abrirSub} abrirEquipamento={() => setFolha(true)}
              relatos={{ fila: pendentes(relatos).length, total: relatos.length }} abrirRelato={() => setFolhaRelato(true)} />
          );
          return novo
            ? <MaisNew cfg={cfg} equipamento={resumoEquipamento} abrirEquipamento={() => setFolha(true)} preferencias={ajustes} irPara={(f) => { setAba('aparelhos'); setFichaAparelhos(f); window.scrollTo(0, 0); }} />
            : ajustes;
        })()}
        {naSub && subtela}
      </main>

      <BarraAtalhos itens={novo ? itensDaBarra(avisoAtualizacao).map((i) => (i.id === 'ajustes' ? { ...i, nome: 'Mais' } : i)) : itensDaBarra(avisoAtualizacao)}
        ativo={aba} estilo={barra.estilo}
        aoTocar={(id) => {
          if (resultadoAberto) fecharResultado();
          if (sub) sairDasSubs();
          if (equipAberto) fecharEquip();
          setAba(id as Aba); window.scrollTo(0, 0);
        }} />

      <AlertaAoVivo />
      <BarraColeta
        aoVerGravacoes={() => {
          if (resultadoAberto) fecharResultado();
          if (sub) sairDasSubs();
          if (equipAberto) fecharEquip();
          setAba('aparelhos'); setFichaAparelhos('gravacoes'); window.scrollTo(0, 0);
        }}
        aoSalvarDiagnostico={salvarNaColeta} aoSalvarVisita={salvarVisita} />
      {folhas}
    </>
  );
}
