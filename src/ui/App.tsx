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
import { Novidades } from './Novidades';
import { marcarVistas, temNaoVista } from './novidades';

const ABAS: readonly { id: 'diag' | 'pt' | 'estatica' | 'novidades' | 'faixas'; nome: string; titulo: string; icone: NomeIcone }[] = [
  { id: 'diag', nome: 'Diagnóstico', titulo: 'Diagnóstico', icone: 'diagnostico' },
  { id: 'pt', nome: 'P×T', titulo: 'Tabela P×T', icone: 'tabela' },
  { id: 'estatica', nome: 'Estática', titulo: 'Pressão estática', icone: 'estatica' },
  { id: 'novidades', nome: 'Novidades', titulo: 'Novidades', icone: 'historico' },
  { id: 'faixas', nome: 'Ajustes', titulo: 'Ajustes', icone: 'ajustes' },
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
  const [novidadeNova, setNovidadeNova] = useState(() => temNaoVista());
  const { arExterno } = useLocalAutomatico({
    altitude: prefs.altitudeAutomatica,
    arExterno: prefs.arExternoAutomatico,
    aoAchar: (m) => set({ altitude: String(m) }),
  });

  // Tela de resultado: entra no histórico para o botão Voltar do celular fechar só ela.
  useEffect(() => {
    const voltar = () => setResultadoAberto(false);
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
  // Novidades e Ajustes não usam fluido nem unidade: o topo fica só com o título.
  const comContexto = aba !== 'faixas' && aba !== 'novidades';
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const temLeitura = Object.values(leituras).some((v) => v !== '');

  return (
    <>
      <header class={`painel-topo${noResultado ? ' painel-resultado-topo' : ''}`}>
        {noResultado && (
          <div class="painel-linha painel-voltar">
            <button type="button" class="botao-voltar" onClick={fecharResultado} aria-label="Voltar às leituras">
              <Icone nome="esquerda" tamanho={22} espessura={2.6} />
            </button>
            <div class="painel-titulo">
              <h1>Resultado</h1>
              <p class="painel-sub">{fluido(cfg.fluido).rotulo} · {CURTO[perfil.id] ?? perfil.nome} · {cfg.altitude || '0'} m</p>
            </div>
          </div>
        )}
        {!noResultado && (<>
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

      <main class={`tela tela-${aba}`}>
        <AvisoAtualizacao />
        {aba === 'diag' && <Diagnostico cfg={cfg} leituras={leituras} setLeituras={setLeituras} arExterno={arExterno} aoTrocarFluido={(id) => set({ fluido: id })}
          resultadoAberto={resultadoAberto} abrirResultado={abrirResultado} fecharResultado={fecharResultado} />}
        {aba === 'pt' && <TabelaPT cfg={cfg} set={set} />}
        {aba === 'estatica' && <PressaoEstatica cfg={cfg} set={set} />}
        {aba === 'novidades' && <Novidades />}
        {aba === 'faixas' && (
          <>
            <button type="button" class="linha-acao" onClick={() => setFolha(true)}>
              <span class="linha-acao-texto">
                <span class="linha-acao-titulo">Equipamento e local</span>
                <span class="linha-acao-sub">{fluido(cfg.fluido).rotulo}, {perfil.nome.toLowerCase()}, {uni}, {cfg.altitude || '0'} m</span>
              </span>
              <Icone nome="direita" />
            </button>
            <Faixas cfg={cfg} set={set} />
            <CartaoAtualizacoes />
            <p class="rodape">Funciona sem internet</p>
          </>
        )}
      </main>

      <nav class="nav-inferior" aria-label="Telas">
        {ABAS.map((a) => (
          <button type="button" class={aba === a.id ? 'ativa' : ''} aria-current={aba === a.id ? 'page' : undefined}
            onClick={() => {
              if (resultadoAberto) fecharResultado();
              if (a.id === 'novidades') { marcarVistas(); setNovidadeNova(false); }
              setAba(a.id); window.scrollTo(0, 0);
            }}>
            <span class="nav-icone">
              <Icone nome={a.icone} />
              {a.id === 'novidades' && novidadeNova && <span class="nav-ponto" aria-label="Novidade não vista" />}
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
