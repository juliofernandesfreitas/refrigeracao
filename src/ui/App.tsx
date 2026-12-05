import { useEffect, useState } from 'preact/hooks';
import { useConfig } from './config';
import { Diagnostico } from './Diagnostico';
import { TabelaPT } from './TabelaPT';
import { PressaoEstatica } from './PressaoEstatica';
import { Faixas } from './Faixas';
import { Sistema } from './Sistema';
import { Folha } from './comp/Folha';
import { Icone, type NomeIcone } from './comp/Icone';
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

/** Navegação principal: as ferramentas de campo e o menu Mais (tema, configurações, versões, dados). */
const ABAS: readonly { id: 'diag' | 'pt' | 'estatica' | 'mais'; nome: string; titulo: string; icone: NomeIcone }[] = [
  { id: 'diag', nome: 'Diagnóstico', titulo: 'Diagnóstico', icone: 'diagnostico' },
  { id: 'pt', nome: 'P×T', titulo: 'Tabela P×T', icone: 'tabela' },
  { id: 'estatica', nome: 'Estática', titulo: 'Pressão estática', icone: 'estatica' },
  { id: 'mais', nome: 'Mais', titulo: 'Mais', icone: 'mais' },
];

type Aba = (typeof ABAS)[number]['id'];

/** Nome curto do tipo de sistema para a barra de contexto. */
const CURTO: Record<string, string> = {
  ac_capilar: 'AC capilar', ac_vet: 'AC com VET', ac_inverter: 'Inverter / VRF',
  ref_media: 'Refrig. média', ref_baixa: 'Refrig. baixa', adega: 'Adega',
};

export function App() {
  const [cfg, set] = useConfig();
  const [prefs, setPrefs] = usePreferencias();
  const [aba, setAba] = useState<Aba>('diag');
  const [folha, setFolha] = useState(false);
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

  const atual = ABAS.find((a) => a.id === aba)!;
  // O menu Mais não usa fluido nem unidade: o topo fica só com o título.
  const comContexto = aba !== 'mais';
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const temLeitura = Object.values(leituras).some((v) => v !== '');

  return (
    <>
      <header class={`painel-topo${noResultado ? ' painel-resultado-topo' : ''}`}>
        {noResultado && (
          <CabecalhoVoltar titulo="Resultado" rotuloVoltar="Voltar às leituras" aoVoltar={fecharResultado}
            sub={`${fluido(cfg.fluido).rotulo} · ${CURTO[perfil.id] ?? perfil.nome} · ${cfg.altitude || '0'} m`} />
        )}
        {naSub && <CabecalhoVoltar titulo={SUBTELAS[sub]} sub="Mais" rotuloVoltar="Voltar ao menu Mais" aoVoltar={fecharSub} />}
        {!noResultado && !naSub && (<>
        <div class="painel-linha">
          <h1>{atual.titulo}</h1>
          <div class="painel-acoes">
            {aba === 'diag' && temLeitura && (
              <button type="button" class="botao-painel" onClick={() => setLeituras({})}>Limpar</button>
            )}
            {comContexto && <BotaoFichaFluido id={cfg.fluido} rotulo={fluido(cfg.fluido).rotulo} claro />}
          </div>
        </div>
        {comContexto && (
          // Cada campo abre a folha "Equipamento e local"; nada é cortado: o valor quebra linha se faltar espaço.
          <div class={`contexto-grade ${aba === 'diag' ? 'quatro' : 'tres'}`}>
            {[
              { rotulo: 'Fluido', valor: fluido(cfg.fluido).rotulo, forte: true },
              ...(aba === 'diag' ? [{ rotulo: 'Sistema', valor: CURTO[perfil.id] ?? perfil.nome }] : []),
              { rotulo: 'Unidade', valor: uni },
              { rotulo: 'Altitude (GPS)', valor: `${cfg.altitude || '0'} m`, gps: true },
            ].map((c) => (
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

      <main class={`tela tela-${aba}${naSub ? ` subtela subtela-${sub}` : ''}`}>
        <AvisoAtualizacao />
        {aba === 'diag' && <Diagnostico cfg={cfg} leituras={leituras} setLeituras={setLeituras} arExterno={arExterno} aoTrocarFluido={(id) => set({ fluido: id })}
          resultadoAberto={resultadoAberto} abrirResultado={abrirResultado} fecharResultado={fecharResultado} />}
        {aba === 'pt' && <TabelaPT cfg={cfg} set={set} />}
        {aba === 'estatica' && <PressaoEstatica cfg={cfg} set={set} />}
        {aba === 'mais' && !naSub && (
          <Mais cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} tema={tema} setTema={setTema}
            novidadeNova={novidadeNova} abrir={abrirSub} abrirEquipamento={() => setFolha(true)} />
        )}
        {naSub && sub === 'versoes' && <HistoricoVersoes />}
        {naSub && sub === 'faixas' && <Faixas cfg={cfg} set={set} />}
        {naSub && sub === 'atualizacoes' && <CartaoAtualizacoes />}
        {naSub && sub === 'dados' && <DadosExportacao />}
        {naSub && sub === 'sobre' && <SobreApp />}
        {naSub && sub === 'linha' && <LinhaLiquido cfg={cfg} leituras={leituras} />}
        {naSub && sub === 'vet' && <AjudaVet />}
      </main>

      <nav class="nav-inferior" aria-label="Telas">
        {ABAS.map((a) => (
          <button type="button" class={aba === a.id ? 'ativa' : ''} aria-current={aba === a.id ? 'page' : undefined}
            onClick={() => {
              if (resultadoAberto) fecharResultado();
              if (sub) fecharSub();
              setAba(a.id); window.scrollTo(0, 0);
            }}>
            <span class="nav-icone">
              <Icone nome={a.icone} />
              {a.id === 'mais' && novidadeNova && <span class="nav-ponto" aria-label="Novidade não vista" />}
            </span>
            {a.nome}
          </button>
        ))}
      </nav>

      <Folha aberta={folha} titulo="Equipamento e local" aoFechar={() => setFolha(false)}>
        <Sistema cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} arExterno={arExterno} />
      </Folha>
    </>
  );
}
