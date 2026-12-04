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

const ABAS: readonly { id: 'diag' | 'pt' | 'estatica' | 'faixas'; nome: string; titulo: string; icone: NomeIcone }[] = [
  { id: 'diag', nome: 'Diagnóstico', titulo: 'Diagnóstico', icone: 'diagnostico' },
  { id: 'pt', nome: 'Tabela P×T', titulo: 'Tabela P×T', icone: 'tabela' },
  { id: 'estatica', nome: 'Estática', titulo: 'Pressão estática', icone: 'estatica' },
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
  const { arExterno } = useLocalAutomatico({
    altitude: prefs.altitudeAutomatica,
    arExterno: prefs.arExternoAutomatico,
    aoAchar: (m) => set({ altitude: String(m) }),
  });

  // Com o teclado aberto, a barra de resultado e a navegação saem da frente do campo.
  useEffect(() => {
    const entra = (e: FocusEvent) => { if ((e.target as HTMLElement).matches?.('input[type="text"]')) document.body.classList.add('digitando'); };
    const sai = () => document.body.classList.remove('digitando');
    document.addEventListener('focusin', entra);
    document.addEventListener('focusout', sai);
    return () => { document.removeEventListener('focusin', entra); document.removeEventListener('focusout', sai); };
  }, []);

  const atual = ABAS.find((a) => a.id === aba)!;
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const temLeitura = Object.values(leituras).some((v) => v !== '');

  return (
    <>
      <header class="painel-topo">
        <div class="painel-linha">
          <h1>{atual.titulo}</h1>
          {aba === 'diag' && temLeitura && (
            <button type="button" class="botao-painel" onClick={() => setLeituras({})}>Limpar</button>
          )}
        </div>
        {aba !== 'faixas' && (
          <div class="contexto">
            <button type="button" class="contexto-chip forte" onClick={() => setFolha(true)} aria-label={`Fluido ${fluido(cfg.fluido).rotulo}: trocar`}>
              {fluido(cfg.fluido).rotulo}
            </button>
            {/* No Diagnóstico falta espaço a 360 px: lá a ficha fica na folha Equipamento e local. */}
            {aba !== 'diag' && <BotaoFichaFluido id={cfg.fluido} rotulo={fluido(cfg.fluido).rotulo} claro />}
            <button type="button" class="contexto-resto" onClick={() => setFolha(true)} aria-label="Trocar equipamento e local">
              {aba === 'diag' && <span class="contexto-chip">{CURTO[perfil.id] ?? perfil.nome}</span>}
              <span class="contexto-chip">{uni}</span>
              <span class="contexto-chip"><span class="icone-gps"><Icone nome="local" tamanho={14} espessura={2.4} /></span>{cfg.altitude || '0'} m</span>
              <span class="contexto-abrir"><Icone nome="abaixo" tamanho={16} espessura={2.4} /></span>
            </button>
          </div>
        )}
      </header>

      <main class={`tela tela-${aba}`}>
        <AvisoAtualizacao />
        {aba === 'diag' && <Diagnostico cfg={cfg} leituras={leituras} setLeituras={setLeituras} arExterno={arExterno} aoTrocarFluido={(id) => set({ fluido: id })} />}
        {aba === 'pt' && <TabelaPT cfg={cfg} set={set} />}
        {aba === 'estatica' && <PressaoEstatica cfg={cfg} set={set} />}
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
            onClick={() => { setAba(a.id); window.scrollTo(0, 0); }}>
            <span class="nav-icone"><Icone nome={a.icone} /></span>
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
