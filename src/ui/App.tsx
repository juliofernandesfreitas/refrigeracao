import { useEffect, useRef, useState } from 'preact/hooks';
import { useConfig } from './config';
import { Diagnostico } from './Diagnostico';
import { TabelaPT } from './TabelaPT';
import { PressaoEstatica } from './PressaoEstatica';
import { Faixas } from './Faixas';
import { EscolhaDoCabecalho, Sistema, TITULO_ESCOLHA, type ItemEscolha } from './Sistema';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { BarraAtalhos } from './comp/BarraAtalhos';
import { atalho, useBarra, type IdAtalho } from './barra';
import { fluido } from '../core/saturacao';
import { UNIDADES } from '../core/unidades';
import { usePreferencias } from './preferencias';
import { useLocalAutomatico } from './automatico';
import { AvisoAtualizacao, CartaoAtualizacoes } from './Atualizacoes';
import { BotaoFichaFluido } from './FichaFluido';
import { marcarVistas, temNaoVista } from './novidades';
import { useTema } from './tema';
import { CabecalhoVoltar } from './comp/CabecalhoVoltar';
import { Mais, SUBTELAS, type Subtela } from './mais/Mais';
import { Medicao } from './mais/Medicao';
import { Aparencia } from './mais/Aparencia';
import { HistoricoVersoes } from './mais/HistoricoVersoes';
import { DadosExportacao } from './mais/DadosExportacao';
import { SobreApp } from './mais/SobreApp';
import { LinhaLiquido } from './mais/LinhaLiquido';
import { AjudaVet } from './mais/AjudaVet';
import { Vinhos } from './mais/Vinhos';
import { EscolhaBarra, itensDaBarra } from './mais/EscolhaBarra';
import { CapturaBluetooth } from './mais/CapturaBluetooth';
import { PainelManifold } from './PainelManifold';
import { VacuometroTesto, ouvirVacuometro } from './VacuometroTesto';
import { BarraInstrumentos } from './BarraInstrumentos';
import { VacuoEstanqueidade } from './VacuoEstanqueidade';
import { ouvirManifold } from './ManifoldBluetooth';
import { SERVICO_VAZIO, ligarManifold, ligarVacuometro, mudarServico, servicoAtual, servicoVazio, useServicoVacuo } from './vacuo';
import { SimuladorExploradorAdiado } from './simulador/adiado';
import { useCabecalho } from './cabecalho';
import { useSaidaSegura } from './saida';
import { limparEstadoPreso, voltouDeAtendimentos } from './historico';
import { ItensCabecalho } from './comp/ItensCabecalho';
import { AvisoSaida, ConfirmaSaida } from './comp/ConfirmaSaida';
import {
  ANDAMENTO_VAZIO, ESTATICA_VAZIA, andamentoVazio, apagar, guardar, novoId, useAndamento, useListaAtendimentos, type Atendimento,
} from './atendimentos';
import { calcularResultado, resumoDoResultado, type Campos } from './leituras';
import { AvisoContinuando, CartaoSalvar, FolhaSalvar } from './SalvarAtendimento';
import { Atendimentos } from './mais/Atendimentos';
import { Agenda } from './mais/Agenda';
import { diaDe, situacao, useAgenda, visitasDoDia } from './agenda';
import { testePressaoEstatica } from '../core/diagnostico';
import { fmt, lerNumero } from './campos';

/** Navegação principal: os atalhos que o usuário escolheu (Mais › Barra de atalhos) e o menu Mais, fixo no fim. */
type Aba = IdAtalho | 'mais';

/** Telas que só usam a configuração técnica no topo (fluido, sistema, unidade, altitude). */
const COM_CONTEXTO: readonly Aba[] = ['diag', 'pt', 'estatica'];
/** Telas do menu Mais que também podem virar atalho: abrem com o mesmo visual de subtela. */
const ATALHO_SUBTELA: readonly Aba[] = ['linha', 'vet', 'faixas', 'agenda', 'vacuo'];

/** Nome curto do tipo de sistema para a barra de contexto. */
const CURTO: Record<string, string> = {
  ac_capilar: 'AC capilar', ac_vet: 'AC com VET', ac_inverter: 'Inverter / VRF',
  ref_media: 'Refrig. média', ref_baixa: 'Refrig. baixa', adega: 'Adega',
  camara_resfriados: 'Câmara resfriados', camara_congelados: 'Câmara congelados',
};

export function App() {
  const [cfg, set] = useConfig();
  const [prefs, setPrefs] = usePreferencias();
  const [barra, setBarra] = useBarra();
  const [aba, setAba] = useState<Aba>(() => barra.atalhos[0]);
  const [folha, setFolha] = useState(false);
  /** Item do cabeçalho tocado: abre só a escolha dele. */
  const [itemCab, setItemCab] = useState<ItemEscolha | null>(null);
  const [folhaCabecalho, setFolhaCabecalho] = useState(false);
  const [cab, setCab] = useCabecalho();
  // Leituras do Diagnóstico e da Estática: ficam guardadas no celular mesmo se o app fechar.
  const [andamento, setAndamento] = useAndamento();
  // Vácuo e estanqueidade do atendimento em andamento; as leituras do testo 552 entram mesmo com a tela fechada.
  const servicoVacuo = useServicoVacuo();
  useEffect(() => ligarVacuometro(ouvirVacuometro), []);
  useEffect(() => ligarManifold(ouvirManifold), []);
  const [atendimentos, setAtendimentos] = useListaAtendimentos();
  const [agenda, setAgenda] = useAgenda();
  const hoje = visitasDoDia(agenda, diaDe(new Date()));
  const [folhaSalvar, setFolhaSalvar] = useState(false);
  const leituras = andamento.leituras;
  const setLeituras = (f: (x: Campos) => Campos) => setAndamento((a) => ({ ...a, leituras: f(a.leituras) }));
  const atual = atendimentos.find((a) => a.id === andamento.atendimentoId);
  const [resultadoAberto, setResultadoAberto] = useState(false);
  const [sub, setSub] = useState<Subtela | null>(null);
  // Atendimentos salvos: o 1º Voltar leva ao menu Mais; o 2º, estando nele, leva ao Diagnóstico.
  const subAtual = useRef<Subtela | null>(null);
  subAtual.current = sub;
  const veioDeAtendimentos = useRef(false);
  const [tema, setTema] = useTema();
  const [novidadeNova, setNovidadeNova] = useState(() => temNaoVista());
  const { arExterno } = useLocalAutomatico({
    altitude: prefs.altitudeAutomatica,
    arExterno: prefs.arExternoAutomatico,
    aoAchar: (m) => set({ altitude: String(m) }),
  });

  // Resultado e telas do menu Mais entram no histórico para o botão Voltar do celular fechar só elas.
  useEffect(() => {
    // Recarregar (ex.: "Atualizar agora") mantém o estado da entrada do histórico, mas o app nasce no menu Mais:
    // sem limpar, o Voltar de qualquer subtela cai de novo em Atualizações e a saída fica presa.
    limparEstadoPreso(history);
    // Aparência › Barra de atalhos empilha uma subtela sobre outra: Voltar devolve à de baixo.
    const voltar = () => {
      const novo = (history.state as { sub?: Subtela } | null)?.sub ?? null;
      veioDeAtendimentos.current = voltouDeAtendimentos(subAtual.current, novo);
      setResultadoAberto(false);
      setSub(novo);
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
  const noResultado = aba === 'diag' && resultadoAberto;

  const abrirSub = (s: Subtela) => {
    veioDeAtendimentos.current = false;
    const nivel = ((history.state as { nivel?: number } | null)?.nivel ?? 0) + 1;
    history.pushState({ sub: s, nivel }, '');
    setSub(s);
    if (s === 'versoes') { marcarVistas(); setNovidadeNova(false); }
    window.scrollTo(0, 0);
  };
  const fecharSub = () => {
    if ((history.state as { sub?: string } | null)?.sub) history.back();
    else setSub(null);
    window.scrollTo(0, 0);
  };
  /** Sai de todas as subtelas empilhadas de uma vez (ao trocar de aba). */
  const sairDasSubs = () => {
    const nivel = (history.state as { nivel?: number } | null)?.nivel ?? 0;
    if (nivel > 0) history.go(-nivel);
    setSub(null);
  };
  const naSub = aba === 'mais' && sub !== null;
  /** Abre uma tela do Mais a partir de outra aba (ex.: o vacuômetro a partir do atalho Vácuo). */
  const abrirNoMais = (s: Subtela) => { setAba('mais'); abrirSub(s); };
  /** Vácuo e estanqueidade: na própria aba, se estiver na barra; senão dentro do Mais. */
  const abrirVacuo = () => { if (barra.atalhos.includes('vacuo')) { setAba('vacuo'); window.scrollTo(0, 0); } else abrirNoMais('vacuo'); };

  // Botão Voltar do Android: fecha janelas, depois resultado e subtelas; na tela principal pede confirmação para sair.
  const saida = useSaidaSegura({
    podeVoltarNoApp: () => resultadoAberto || sub !== null || (aba === 'mais' && veioDeAtendimentos.current),
    voltarNoApp: () => {
      if (resultadoAberto) fecharResultado();
      else if (sub !== null) fecharSub();
      else { veioDeAtendimentos.current = false; setAba('diag'); window.scrollTo(0, 0); } // 2º Voltar a partir de Atendimentos
    },
  });

  // Com o teclado aberto, a barra de resultado e a navegação saem da frente do campo.
  useEffect(() => {
    const entra = (e: FocusEvent) => {
      const campo = e.target as HTMLElement;
      if (!campo.matches?.('input[type="text"]')) return;
      document.body.classList.add('digitando');
      // O topo encolhe e o teclado sobe: depois que a tela se ajusta, traz o campo para o meio da área visível.
      for (const atraso of [120, 400]) setTimeout(() => { if (document.activeElement === campo) campo.scrollIntoView({ block: 'center', behavior: 'auto' }); }, atraso);
    };
    const sai = () => document.body.classList.remove('digitando');
    document.addEventListener('focusin', entra);
    document.addEventListener('focusout', sai);
    return () => { document.removeEventListener('focusin', entra); document.removeEventListener('focusout', sai); };
  }, []);

  // O estilo vai para o <html>: a bolha precisa de uma barra mais alta e o conteúdo sobe junto.
  useEffect(() => { document.documentElement.dataset.barra = barra.estilo; }, [barra.estilo]);

  const titulo = aba === 'mais' ? 'Mais' : atalho(aba).titulo;
  // Mais e as consultas não usam o contexto do topo: o topo fica só com o título.
  const comContexto = COM_CONTEXTO.includes(aba);
  const abaSubtela = ATALHO_SUBTELA.includes(aba);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const temLeitura = Object.values(leituras).some((v) => v !== '');
  const temEstatica = !!(andamento.estatica.pressao || andamento.estatica.temperatura);

  /** Guarda o que está na tela como atendimento (novo, ou por cima do que está sendo continuado). */
  const salvarAtendimento = ({ local, obs, novo }: { local: string; obs: string; novo: boolean }) => {
    const agora = new Date().toISOString();
    // O ar externo da previsão do tempo entra no resultado; fica guardado como leitura para a conta bater ao reabrir.
    const auto: Campos = arExterno && !leituras.tArCondensador ? { tArCondensador: fmt(arExterno.valor) } : {};
    const r = calcularResultado(cfg, perfil, leituras, auto);
    const pe = lerNumero(andamento.estatica.pressao), te = lerNumero(andamento.estatica.temperatura);
    const base = novo ? undefined : atual;
    const a: Atendimento = {
      id: base?.id ?? novoId(),
      criado: base?.criado ?? agora,
      atualizado: agora,
      local, obs,
      contexto: { fluido: cfg.fluido, perfil: cfg.perfil, compressor: cfg.compressor, unidade: cfg.unidade, altitude: cfg.altitude },
      leituras: r ? { ...leituras, ...auto } : { ...leituras },
      estatica: andamento.estatica,
      resumo: r ? resumoDoResultado(perfil, r) : null,
      resumoEstatica: pe !== undefined && te !== undefined
        ? testePressaoEstatica(cfg.fluido, pe, cfg.unidade, lerNumero(cfg.altitude) ?? 0, te) : null,
      ...(andamento.sintoma ? { sintoma: andamento.sintoma } : {}),
      ...(servicoVazio(servicoAtual()) ? {} : { vacuo: servicoAtual() }),
    };
    setAtendimentos((l) => guardar(l, a));
    setAndamento((x) => ({ ...x, leituras: a.leituras, atendimentoId: a.id }));
    setFolhaSalvar(false);
  };

  /** Abre um atendimento salvo para continuar: leituras de volta e o mesmo equipamento. */
  const continuarAtendimento = (a: Atendimento) => {
    setAndamento(() => ({ leituras: a.leituras, estatica: a.estatica, atendimentoId: a.id, ...(a.sintoma ? { sintoma: a.sintoma } : {}) }));
    mudarServico(() => a.vacuo ?? SERVICO_VAZIO);
    const m: Partial<typeof cfg> = { fluido: a.contexto.fluido, unidade: a.contexto.unidade, altitude: a.contexto.altitude };
    if (cfg.perfis.some((p) => p.id === a.contexto.perfil)) m.perfil = a.contexto.perfil;
    if (a.contexto.compressor) m.compressor = a.contexto.compressor;
    set(m);
    fecharSub();
    setAba('diag');
  };
  const telaOcupada = (id: string) => (!andamentoVazio(andamento) || !servicoVazio(servicoVacuo)) && andamento.atendimentoId !== id;
  const aviso = atual ? <AvisoContinuando atual={atual} aoNovo={() => { setAndamento(() => ANDAMENTO_VAZIO); mudarServico(() => SERVICO_VAZIO); }} /> : null;
  const cartaoSalvar = <CartaoSalvar atual={atual} aoAbrir={() => setFolhaSalvar(true)} />;
  // Indicadores escolhidos em "Ajustar cabeçalho"; o Sistema só existe no Diagnóstico.
  const camposContexto = [
    { id: 'fluido', rotulo: 'Fluido', valor: fluido(cfg.fluido).rotulo, forte: true },
    { id: 'sistema', rotulo: 'Sistema', valor: CURTO[perfil.id] ?? perfil.nome },
    { id: 'unidade', rotulo: 'Unidade', valor: uni },
    { id: 'altitude', rotulo: 'Altitude (GPS)', valor: `${cfg.altitude || '0'} m`, gps: true },
  ].filter((c) => cab.itens.includes(c.id as typeof cab.itens[number]) && (c.id !== 'sistema' || aba === 'diag'));

  return (
    <>
      <header class={`painel-topo${noResultado ? ' painel-resultado-topo' : ''}${comContexto && !cab.fixo ? ' rolavel' : ''}`}>
        {noResultado && (
          <CabecalhoVoltar titulo="Resultado" rotuloVoltar="Voltar às leituras" aoVoltar={fecharResultado}
            sub={`${fluido(cfg.fluido).rotulo} · ${CURTO[perfil.id] ?? perfil.nome} · ${cfg.altitude || '0'} m`} />
        )}
        {naSub && (() => {
          // Subtela aberta por cima de outra (Aparência › Barra de atalhos): Voltar leva à de baixo.
          const nivel = (history.state as { nivel?: number } | null)?.nivel ?? 1;
          const deAparencia = sub === 'barra' && nivel > 1;
          return <CabecalhoVoltar titulo={SUBTELAS[sub]} sub={deAparencia ? 'Mais › Aparência' : 'Mais'}
            rotuloVoltar={deAparencia ? 'Voltar a Aparência' : 'Voltar ao menu Mais'} aoVoltar={fecharSub} />;
        })()}
        {!noResultado && !naSub && (<>
        <div class="painel-linha">
          <h1>{titulo}</h1>
          <div class="painel-acoes">
            {aba === 'diag' && (temLeitura || atual || andamento.sintoma) && (
              <button type="button" class="botao-painel" onClick={() => setAndamento((a) => {
                const { sintoma: _, ...resto } = a;
                return { ...resto, leituras: {}, atendimentoId: temEstatica ? a.atendimentoId : null };
              })}>Limpar</button>
            )}
            {aba === 'estatica' && temEstatica && (
              <button type="button" class="botao-painel" onClick={() => setAndamento((a) => ({ ...a, estatica: ESTATICA_VAZIA }))}>Limpar</button>
            )}
            {comContexto && (
              <button type="button" class="botao-info claro" aria-label="Ajustar o que o cabeçalho mostra" onClick={() => setFolhaCabecalho(true)}>
                <Icone nome="ajustes" tamanho={18} espessura={2.4} />
              </button>
            )}
            {comContexto && (
              <button type="button" class="botao-info claro" aria-pressed={cab.fixo} onClick={() => setCab({ fixo: !cab.fixo })}
                aria-label={cab.fixo ? 'Cabeçalho fixo: tocar para deixar rolar com a tela' : 'Cabeçalho rolável: tocar para fixar no topo'}>
                <Icone nome={cab.fixo ? 'alfinete' : 'alfineteLivre'} tamanho={18} espessura={2.4} />
              </button>
            )}
            {comContexto && <BotaoFichaFluido id={cfg.fluido} rotulo={fluido(cfg.fluido).rotulo} claro />}
          </div>
        </div>
        {comContexto && camposContexto.length > 0 && (
          // Cada campo abre só a escolha dele (o fluido já com a busca); nada é cortado: o valor quebra linha se faltar espaço.
          <div class={`contexto-grade ${['', 'um', 'dois', 'tres', 'quatro'][camposContexto.length]}`}>
            {camposContexto.map((c) => (
              <button type="button" class="contexto-campo" onClick={() => setItemCab(c.id as ItemEscolha)} aria-label={`${c.rotulo}: ${c.valor}. Trocar`}>
                <span class="contexto-rotulo">{c.rotulo}</span>
                <span class={`contexto-valor${'forte' in c ? ' forte' : ''}`}>
                  {'gps' in c && <span class="icone-gps"><Icone nome="local" tamanho={15} espessura={2.4} /></span>}
                  {c.valor}
                </span>
              </button>
            ))}
          </div>
        )}
        </>)}
      </header>

      <main class={`tela tela-${aba}${naSub ? ` subtela subtela-${sub}` : abaSubtela ? ` subtela subtela-${aba}` : ''}`}>
        <AvisoAtualizacao />
        {aba === 'diag' && <Diagnostico cfg={cfg} leituras={leituras} setLeituras={setLeituras} arExterno={arExterno} aoTrocarFluido={(id) => set({ fluido: id })}
          resultadoAberto={resultadoAberto} abrirResultado={abrirResultado} fecharResultado={fecharResultado} topo={aviso} fimResultado={cartaoSalvar} abrirVacuo={abrirVacuo}
          sintoma={andamento.sintoma} setSintoma={(id) => setAndamento((a) => {
            const { sintoma: _, ...resto } = a;
            return id ? { ...resto, sintoma: id } : resto;
          })} />}
        {aba === 'pt' && <TabelaPT cfg={cfg} set={set} />}
        {aba === 'estatica' && <PressaoEstatica cfg={cfg} valor={andamento.estatica} onValor={(estatica) => setAndamento((a) => ({ ...a, estatica }))}
          topo={aviso} fim={cartaoSalvar} />}
        {aba === 'linha' && <LinhaLiquido cfg={cfg} leituras={leituras} />}
        {aba === 'vet' && <AjudaVet />}
        {aba === 'faixas' && <Faixas cfg={cfg} set={set} />}
        {aba === 'agenda' && <Agenda agenda={agenda} setAgenda={setAgenda} />}
        {aba === 'vacuo' && <VacuoEstanqueidade cfg={cfg} topo={aviso} fim={cartaoSalvar} />}
        {aba === 'mais' && !naSub && (
          <Mais tema={tema} novidadeNova={novidadeNova} abrir={abrirSub}
            qtdAtendimentos={atendimentos.length}
            visitasHoje={{ total: hoje.length, faltam: hoje.filter((v) => situacao(v) !== 'feita').length }} />
        )}
        {naSub && sub === 'medicao' && <Medicao cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} abrirEquipamento={() => setFolha(true)} />}
        {naSub && sub === 'aparencia' && <Aparencia barra={barra} tema={tema} setTema={setTema} cab={cab} setCab={setCab} abrirBarra={() => abrirSub('barra')} />}
        {naSub && sub === 'versoes' && <HistoricoVersoes />}
        {naSub && sub === 'faixas' && <Faixas cfg={cfg} set={set} />}
        {naSub && sub === 'atualizacoes' && <CartaoAtualizacoes />}
        {naSub && sub === 'dados' && <DadosExportacao />}
        {naSub && sub === 'sobre' && <SobreApp />}
        {naSub && sub === 'linha' && <LinhaLiquido cfg={cfg} leituras={leituras} />}
        {naSub && sub === 'vet' && <AjudaVet />}
        {naSub && sub === 'vinhos' && <Vinhos cfg={cfg} set={set} />}
        {naSub && sub === 'barra' && <EscolhaBarra barra={barra} setBarra={setBarra} />}
        {naSub && (sub === 'painel' || sub === 'vacuometro') && <BarraInstrumentos />}
        {naSub && sub === 'painel' && <PainelManifold cfg={cfg} comConectar />}
        {naSub && sub === 'vacuometro' && <VacuometroTesto />}
        {naSub && sub === 'vacuo' && <VacuoEstanqueidade cfg={cfg} topo={aviso} fim={cartaoSalvar} />}
        {naSub && sub === 'bluetooth' && <CapturaBluetooth />}
        {naSub && sub === 'simulador' && <SimuladorExploradorAdiado cfg={cfg} leituras={leituras} />}
        {naSub && sub === 'agenda' && <Agenda agenda={agenda} setAgenda={setAgenda} />}
        {naSub && sub === 'atendimentos' && (
          <Atendimentos lista={atendimentos} cfg={cfg} telaOcupada={telaOcupada} aoContinuar={continuarAtendimento}
            aoApagar={(id) => {
              setAtendimentos((l) => apagar(l, id));
              if (andamento.atendimentoId === id) setAndamento((a) => ({ ...a, atendimentoId: null }));
            }} />
        )}
      </main>

      <BarraAtalhos itens={itensDaBarra(barra, novidadeNova)} ativo={aba} estilo={barra.estilo}
        aoTocar={(id) => {
          veioDeAtendimentos.current = false;
          if (resultadoAberto) fecharResultado();
          if (sub) sairDasSubs();
          setAba(id as Aba); window.scrollTo(0, 0);
        }} />

      <AvisoSaida visivel={saida.aviso} />
      <ConfirmaSaida aberta={saida.confirmando} aoCancelar={saida.cancelar} aoSair={saida.sair} />

      <Folha aberta={folhaCabecalho} titulo="Ajustar cabeçalho" aoFechar={() => setFolhaCabecalho(false)}>
        <ItensCabecalho cab={cab} setCab={setCab} comFixo={false} />
        <p class="nota">O título da tela sempre fica. Para trocar fluido, unidade ou altitude sem os campos, use o botão abaixo.</p>
        <button type="button" class="botao botao-pilula" onClick={() => { setFolhaCabecalho(false); setFolha(true); }}>Equipamento e local</button>
      </Folha>

      <FolhaSalvar aberta={folhaSalvar} aoFechar={() => setFolhaSalvar(false)} atual={atual} aoSalvar={salvarAtendimento} />

      <Folha aberta={itemCab !== null} titulo={itemCab ? TITULO_ESCOLHA[itemCab] : ''} aoFechar={() => setItemCab(null)}>
        {itemCab && <EscolhaDoCabecalho item={itemCab} cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs}
          aoFechar={() => setItemCab(null)} aoVerTudo={() => { setItemCab(null); setFolha(true); }} />}
      </Folha>

      <Folha aberta={folha} titulo="Equipamento e local" aoFechar={() => setFolha(false)}>
        <Sistema cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />
      </Folha>
    </>
  );
}
