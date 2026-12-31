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

export function AjustesManifold({ hud, cfg, set, prefs, setPrefs, equipamento, avisoAtualizacao, relatos, abrir, abrirEquipamento, abrirRelato }: {
  hud: Hud | null; cfg: Config; set: (m: Partial<Config>) => void; prefs: Preferencias; setPrefs: (m: Partial<Preferencias>) => void;
  equipamento: string; avisoAtualizacao: boolean; relatos: { fila: number; total: number };
  abrir: (t: Tela) => void; abrirEquipamento: () => void; abrirRelato: () => void;
}) {
  const [escolha, setEscolha] = useState<ItemEscolha | null>(null);
  const { automatica } = useGravacoes();
  const atualizacao = useAtualizacao();
  const [teste, setTeste] = useModoTeste();
  const [luz] = useLuz();
  const ic = (nome: NomeIcone) => (hud ? nome : undefined);
  return (
    <>
      <Grupo cor="medicao" titulo="Medição">
        <Lista>
          <Linha icone={ic('local')} titulo="Equipamento e local" sub={equipamento} aoTocar={abrirEquipamento} />
          <Linha icone={ic('medir')} titulo="Unidade de pressão" valor={UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo} aoTocar={() => setEscolha('unidade')} />
          <Linha icone={ic('montanha')} titulo="Altitude" valor={`${cfg.altitude || '0'} m`} aoTocar={() => setEscolha('altitude')} />
          <Linha icone={ic('faixas')} titulo={TITULOS_TELAS.faixas} sub="O que conta como baixo, normal e alto" aoTocar={() => abrir('faixas')} />
        </Lista>
      </Grupo>
      <Grupo cor="causa" titulo="Quando o app sugere a causa">
        <SeletorModoDiagnostico />
      </Grupo>
      <Grupo cor="aparelhos" titulo="Aparelhos">
        <Lista>
          <Linha icone={ic('instrumentos')} titulo={TITULOS_TELAS.instrumentos} sub="Conectar e desconectar manifold, vacuômetro, alicate e relógio" aoTocar={() => abrir('instrumentos')} />
          <LinhaChave icone={ic('gravar')} titulo="Gravar sozinho" sub="Começa quando o manifold ou o vacuômetro conecta" ligada={automatica} aoMudar={ligarGravacaoAutomatica} />
          <Linha icone={ic('relogio')} titulo={TITULOS_TELAS.relogio} aoTocar={() => abrir('relogio')} />
          <Linha icone={ic('transmitir')} titulo={TITULOS_TELAS.transmissao} sub="Acompanhar de outro celular, pela internet" aoTocar={() => abrir('transmissao')} />
          <Linha icone={ic('camera')} titulo={TITULOS_TELAS.foto} aoTocar={() => abrir('foto')} />
          <Linha icone={ic('bluetooth')} titulo={TITULOS_TELAS.bluetooth} sub="Para ensinar um aparelho novo ao app" aoTocar={() => abrir('bluetooth')} />
        </Lista>
      </Grupo>
      <Grupo cor="app" titulo="App">
        <Lista>
          <Linha icone={ic('paleta')} titulo={SUBTELAS.aparencia} sub="Trocar o tema, claro ou escuro" valor={LUZES.find((l) => l.id === luz)?.nome} aoTocar={() => abrir('aparencia')} />
          <Linha icone={ic('atualizar')} titulo={SUBTELAS.atualizacoes} sub={atualizacao.automatica ? 'Atualiza sozinho' : 'Só quando você mandar'} aviso={avisoAtualizacao} aoTocar={() => abrir('atualizacoes')} />
          <Linha icone={ic('dados')} titulo={SUBTELAS.dados} sub="Guardar ou passar para outro celular" aoTocar={() => abrir('dados')} />
          <Linha icone={ic('ajuda')} titulo={SUBTELAS.ajuda} aoTocar={() => abrir('ajuda')} />
          <Linha icone={ic('balao')} titulo="Relatar problema ou ideia" aoTocar={abrirRelato} />
          {relatos.total > 0 && <Linha icone={ic('enviar')} titulo={SUBTELAS.relatos} valor={relatos.fila > 0 ? `${relatos.fila} para enviar` : 'tudo enviado'} aviso={relatos.fila > 0} aoTocar={() => abrir('relatos')} />}
          <LinhaChave icone={ic('frasco')} titulo="Modo de teste" sub="Instrumentos de mentira, para treinar. Desligue para usar os de verdade" ligada={teste} aoMudar={setTeste} />
          <Linha icone={ic('info')} titulo={SUBTELAS.sobre} aoTocar={() => abrir('sobre')} />
        </Lista>
      </Grupo>
      <Folha aberta={escolha !== null} titulo={escolha ? TITULO_ESCOLHA[escolha] : ''} aoFechar={() => setEscolha(null)}>
        {escolha && <EscolhaDoCabecalho item={escolha} cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} aoFechar={() => setEscolha(null)} aoVerTudo={() => { setEscolha(null); abrirEquipamento(); }} />}
      </Folha>
    </>
  );
}
