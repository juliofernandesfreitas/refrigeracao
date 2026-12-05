import { useEffect, useState } from 'preact/hooks';
import { useConfig } from './config';
import { Diagnostico } from './Diagnostico';
import { TabelaPT } from './TabelaPT';
import { PressaoEstatica } from './PressaoEstatica';
import { Faixas } from './Faixas';
import { Sistema } from './Sistema';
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
import { HistoricoVersoes } from './mais/HistoricoVersoes';
import { DadosExportacao } from './mais/DadosExportacao';
import { SobreApp } from './mais/SobreApp';
import { LinhaLiquido } from './mais/LinhaLiquido';
import { AjudaVet } from './mais/AjudaVet';
import { EscolhaBarra, itensDaBarra } from './mais/EscolhaBarra';
import { useCabecalho } from './cabecalho';
import { useSaidaSegura } from './saida';
import { ItensCabecalho } from './comp/ItensCabecalho';
import { AvisoSaida, ConfirmaSaida } from './comp/ConfirmaSaida';

/** Navegação principal: os atalhos que o usuário escolheu (Mais › Barra de atalhos) e o menu Mais, fixo no fim. */
type Aba = IdAtalho | 'mais';

/** Telas que só usam a configuração técnica no topo (fluido, sistema, unidade, altitude). */
const COM_CONTEXTO: readonly Aba[] = ['diag', 'pt', 'estatica'];
/** Telas do menu Mais que também podem virar atalho: abrem com o mesmo visual de subtela. */
const ATALHO_SUBTELA: readonly Aba[] = ['linha', 'vet', 'faixas'];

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
  const [folhaCabecalho, setFolhaCabecalho] = useState(false);
  const [cab, setCab] = useCabecalho();
  const [leituras, setLeituras] = useState<Record<string, string>>({});
  const [resultadoAberto, setResultadoAberto] = useState(false);
  const [sub, setSub] = useState<Subtela | null>(null);
  const [tema, setTema] = useTema();
  const [novidadeNova, setNovidadeNova] = useState(() => temNaoVista());
  const { arExterno } = useLocalAutomatico({
    altitude: prefs.altitudeAutomatica,
    arExterno: prefs.arExternoAutomatico,
    aoAchar: (m) => set({ altitude: String(m) }),
  });

  // Resultado e telas do menu Mais entram no histórico para o botão Voltar do celular fechar só elas.
  useEffect(() => {
    const voltar = () => { setResultadoAberto(false); setSub(null); };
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
    history.pushState({ sub: s }, '');
    setSub(s);
    if (s === 'versoes') { marcarVistas(); setNovidadeNova(false); }
    window.scrollTo(0, 0);
  };
  const fecharSub = () => {
    if ((history.state as { sub?: string } | null)?.sub) history.back();
    else setSub(null);
    window.scrollTo(0, 0);
  };
  const naSub = aba === 'mais' && sub !== null;

  // Botão Voltar do Android: fecha janelas, depois resultado e subtelas; na tela principal pede confirmação para sair.
  const saida = useSaidaSegura({
    podeVoltarNoApp: () => resultadoAberto || sub !== null,
    voltarNoApp: () => { if (resultadoAberto) fecharResultado(); else fecharSub(); },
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
        {naSub && <CabecalhoVoltar titulo={SUBTELAS[sub]} sub="Mais" rotuloVoltar="Voltar ao menu Mais" aoVoltar={fecharSub} />}
        {!noResultado && !naSub && (<>
        <div class="painel-linha">
          <h1>{titulo}</h1>
          <div class="painel-acoes">
            {aba === 'diag' && temLeitura && (
              <button type="button" class="botao-painel" onClick={() => setLeituras({})}>Limpar</button>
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
          // Cada campo abre a folha "Equipamento e local"; nada é cortado: o valor quebra linha se faltar espaço.
          <div class={`contexto-grade ${['', 'um', 'dois', 'tres', 'quatro'][camposContexto.length]}`}>
            {camposContexto.map((c) => (
              <button type="button" class="contexto-campo" onClick={() => setFolha(true)} aria-label={`${c.rotulo}: ${c.valor}. Trocar`}>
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
          resultadoAberto={resultadoAberto} abrirResultado={abrirResultado} fecharResultado={fecharResultado} />}
        {aba === 'pt' && <TabelaPT cfg={cfg} set={set} />}
        {aba === 'estatica' && <PressaoEstatica cfg={cfg} set={set} />}
        {aba === 'linha' && <LinhaLiquido cfg={cfg} leituras={leituras} />}
        {aba === 'vet' && <AjudaVet />}
        {aba === 'faixas' && <Faixas cfg={cfg} set={set} />}
        {aba === 'mais' && !naSub && (
          <Mais barra={barra} cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} tema={tema} setTema={setTema}
            cab={cab} setCab={setCab} novidadeNova={novidadeNova} abrir={abrirSub} abrirEquipamento={() => setFolha(true)} />
        )}
        {naSub && sub === 'versoes' && <HistoricoVersoes />}
        {naSub && sub === 'faixas' && <Faixas cfg={cfg} set={set} />}
        {naSub && sub === 'atualizacoes' && <CartaoAtualizacoes />}
        {naSub && sub === 'dados' && <DadosExportacao />}
        {naSub && sub === 'sobre' && <SobreApp />}
        {naSub && sub === 'linha' && <LinhaLiquido cfg={cfg} leituras={leituras} />}
        {naSub && sub === 'vet' && <AjudaVet />}
        {naSub && sub === 'barra' && <EscolhaBarra barra={barra} setBarra={setBarra} />}
      </main>

      <BarraAtalhos itens={itensDaBarra(barra, novidadeNova)} ativo={aba} estilo={barra.estilo}
        aoTocar={(id) => {
          if (resultadoAberto) fecharResultado();
          if (sub) fecharSub();
          setAba(id as Aba); window.scrollTo(0, 0);
        }} />

      <AvisoSaida visivel={saida.aviso} />
      <ConfirmaSaida aberta={saida.confirmando} aoCancelar={saida.cancelar} aoSair={saida.sair} />

      <Folha aberta={folhaCabecalho} titulo="Ajustar cabeçalho" aoFechar={() => setFolhaCabecalho(false)}>
        <ItensCabecalho cab={cab} setCab={setCab} comFixo={false} />
        <p class="nota">O título da tela sempre fica. Para trocar fluido, unidade ou altitude sem os campos, use o botão abaixo.</p>
        <button type="button" class="botao botao-pilula" onClick={() => { setFolhaCabecalho(false); setFolha(true); }}>Equipamento e local</button>
      </Folha>

      <Folha aberta={folha} titulo="Equipamento e local" aoFechar={() => setFolha(false)}>
        <Sistema cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />
      </Folha>
    </>
  );
}
