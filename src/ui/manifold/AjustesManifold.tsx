/** Tema Manifold › Ajustes (engrenagem do Início): medição, aparelhos e app, numa lista só. */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { UNIDADES } from '../../core/unidades';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { useModoTeste } from '../../bluetooth/teste';
import type { Config } from '../config';
import type { Preferencias } from '../preferencias';
import { SUBTELAS } from '../mais/Ajustes';
import { SeletorModoDiagnostico } from '../comp/SeletorModoDiagnostico';
import { Chave } from '../comp/Chave';
import { Folha } from '../comp/Folha';
import { EscolhaDoCabecalho, TITULO_ESCOLHA, type ItemEscolha } from '../Sistema';
import { ligarGravacaoAutomatica, useGravacoes } from '../gravacoes';
import { LUZES, useLuz, type Hud } from '../tema';
import { Icone, type NomeIcone } from '../comp/Icone';
import { TITULOS_TELAS, type Tela } from './telas';
import { Linha, Lista } from './pecas';

function LinhaChave({ icone, titulo, sub, ligada, aoMudar }: { icone?: NomeIcone; titulo: string; sub: string; ligada: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div class="mf-linha fixa">
      {icone && <Icone nome={icone} tamanho={24} espessura={2} />}
      <span class="mf-linha-texto"><span>{titulo}</span><small>{sub}</small></span>
      <Chave ligada={ligada} rotulo={titulo} aoMudar={aoMudar} />
    </div>
  );
}

/** Assunto da lista. Nos temas da Central cada um tem a sua cor (central.css). */
function Grupo({ cor, titulo, children }: { cor: 'medicao' | 'causa' | 'aparelhos' | 'app'; titulo: string; children: ComponentChildren }) {
  return (
    <section class={`mf-secao aj-grupo aj-${cor}`}>
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

export interface PropsAjustes {
  cfg: Config; set: (m: Partial<Config>) => void; prefs: Preferencias; setPrefs: (m: Partial<Preferencias>) => void;
  equipamento: string; avisoAtualizacao: boolean; relatos: { fila: number; total: number };
  abrir: (t: Tela) => void; abrirEquipamento: () => void; abrirRelato: () => void;
}
export type ItemAjuste = { icone: NomeIcone; titulo: string; sub?: string } & ({ valor?: string; aviso?: boolean; aoTocar: () => void } | { ligada: boolean; aoMudar: (v: boolean) => void });
export type AssuntoAjuste = 'medicao' | 'causa' | 'aparelhos' | 'app';
export interface GrupoAjustes { cor: AssuntoAjuste; titulo: string; /** Vazio em 'causa': o assunto é o seletor de diagnóstico. */ itens: ItemAjuste[] }

/** Todos os ajustes, na ordem, com o que cada um mostra e faz. O Manifold, a Central e os modos desenham a partir daqui. */
export function useAjustes({ cfg, set, prefs, setPrefs, equipamento, avisoAtualizacao, relatos, abrir, abrirEquipamento, abrirRelato }: PropsAjustes): { grupos: GrupoAjustes[]; folha: ComponentChildren } {
  const [escolha, setEscolha] = useState<ItemEscolha | null>(null);
  const { automatica } = useGravacoes();
  const atualizacao = useAtualizacao();
  const [teste, setTeste] = useModoTeste();
  const [luz] = useLuz();
  const grupos: GrupoAjustes[] = [
    { cor: 'medicao', titulo: 'Medição', itens: [
      { icone: 'local', titulo: 'Equipamento e local', sub: equipamento, aoTocar: abrirEquipamento },
      { icone: 'medir', titulo: 'Unidade de pressão', valor: UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo, aoTocar: () => setEscolha('unidade') },
      { icone: 'montanha', titulo: 'Altitude', valor: `${cfg.altitude || '0'} m`, aoTocar: () => setEscolha('altitude') },
      { icone: 'faixas', titulo: TITULOS_TELAS.faixas, sub: 'O que conta como baixo, normal e alto', aoTocar: () => abrir('faixas') },
    ] },
    { cor: 'causa', titulo: 'Quando o app sugere a causa', itens: [] },
    { cor: 'aparelhos', titulo: 'Aparelhos', itens: [
      { icone: 'instrumentos', titulo: TITULOS_TELAS.instrumentos, sub: 'Conectar e desconectar manifold, vacuômetro, alicate e relógio', aoTocar: () => abrir('instrumentos') },
      { icone: 'gravar', titulo: 'Gravar sozinho', sub: 'Começa quando o manifold, o vacuômetro ou o alicate conecta', ligada: automatica, aoMudar: ligarGravacaoAutomatica },
      { icone: 'relogio', titulo: TITULOS_TELAS.relogio, aoTocar: () => abrir('relogio') },
      { icone: 'transmitir', titulo: TITULOS_TELAS.transmissao, sub: 'Acompanhar de outro celular, pela internet', aoTocar: () => abrir('transmissao') },
      { icone: 'camera', titulo: TITULOS_TELAS.foto, aoTocar: () => abrir('foto') },
      { icone: 'bluetooth', titulo: TITULOS_TELAS.bluetooth, sub: 'Para ensinar um aparelho novo ao app', aoTocar: () => abrir('bluetooth') },
    ] },
    { cor: 'app', titulo: 'App', itens: [
      { icone: 'paleta', titulo: SUBTELAS.aparencia, sub: 'Trocar o tema, claro ou escuro', valor: LUZES.find((l) => l.id === luz)?.nome, aoTocar: () => abrir('aparencia') },
      { icone: 'atualizar', titulo: SUBTELAS.atualizacoes, sub: atualizacao.automatica ? 'Atualiza sozinho' : 'Só quando você mandar', aviso: avisoAtualizacao, aoTocar: () => abrir('atualizacoes') },
      { icone: 'dados', titulo: SUBTELAS.dados, sub: 'Guardar ou passar para outro celular', aoTocar: () => abrir('dados') },
      { icone: 'ajuda', titulo: SUBTELAS.ajuda, aoTocar: () => abrir('ajuda') },
      { icone: 'balao', titulo: 'Relatar problema ou ideia', aoTocar: abrirRelato },
      ...(relatos.total > 0 ? [{ icone: 'enviar' as const, titulo: SUBTELAS.relatos, valor: relatos.fila > 0 ? `${relatos.fila} para enviar` : 'tudo enviado', aviso: relatos.fila > 0, aoTocar: () => abrir('relatos') }] : []),
      { icone: 'frasco', titulo: 'Modo de teste', sub: 'Instrumentos de mentira, para treinar. Desligue para usar os de verdade', ligada: teste, aoMudar: setTeste },
      { icone: 'info', titulo: SUBTELAS.sobre, aoTocar: () => abrir('sobre') },
    ] },
  ];
  const folha = (
    <Folha aberta={escolha !== null} titulo={escolha ? TITULO_ESCOLHA[escolha] : ''} aoFechar={() => setEscolha(null)}>
      {escolha && <EscolhaDoCabecalho item={escolha} cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} aoFechar={() => setEscolha(null)} aoVerTudo={() => { setEscolha(null); abrirEquipamento(); }} />}
    </Folha>
  );
  return { grupos, folha };
}

export function AjustesManifold({ hud, ...p }: PropsAjustes & { hud: Hud | null }) {
  const { grupos, folha } = useAjustes(p);
  return (
    <>
      {grupos.map((g) => (
        <Grupo key={g.cor} cor={g.cor} titulo={g.titulo}>
          {g.cor === 'causa' ? <SeletorModoDiagnostico /> : (
            <Lista>
              {g.itens.map((i) => 'aoMudar' in i
                ? <LinhaChave key={i.titulo} icone={hud ? i.icone : undefined} titulo={i.titulo} sub={i.sub ?? ''} ligada={i.ligada} aoMudar={i.aoMudar} />
                : <Linha key={i.titulo} icone={hud ? i.icone : undefined} titulo={i.titulo} sub={i.sub} valor={i.valor} aviso={i.aviso} aoTocar={i.aoTocar} />)}
            </Lista>
          )}
        </Grupo>
      ))}
      {folha}
    </>
  );
}
