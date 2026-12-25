/** Tema Manifold › Ajustes (engrenagem do Início): medição, aparelhos e app, numa lista só. */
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
import { LUZES, useLuz } from '../tema';
import { TITULOS_TELAS, type Tela } from './telas';
import { Linha, Lista } from './pecas';

function LinhaChave({ titulo, sub, ligada, aoMudar }: { titulo: string; sub: string; ligada: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div class="mf-linha fixa">
      <span class="mf-linha-texto"><span>{titulo}</span><small>{sub}</small></span>
      <Chave ligada={ligada} rotulo={titulo} aoMudar={aoMudar} />
    </div>
  );
}

export function AjustesManifold({ cfg, set, prefs, setPrefs, equipamento, avisoAtualizacao, relatos, abrir, abrirEquipamento, abrirRelato }: {
  cfg: Config; set: (m: Partial<Config>) => void; prefs: Preferencias; setPrefs: (m: Partial<Preferencias>) => void;
  equipamento: string; avisoAtualizacao: boolean; relatos: { fila: number; total: number };
  abrir: (t: Tela) => void; abrirEquipamento: () => void; abrirRelato: () => void;
}) {
  const [escolha, setEscolha] = useState<ItemEscolha | null>(null);
  const { automatica } = useGravacoes();
  const atualizacao = useAtualizacao();
  const [teste, setTeste] = useModoTeste();
  const [luz] = useLuz();
  return (
    <>
      <section class="mf-secao">
        <h2>Medição</h2>
        <Lista>
          <Linha titulo="Equipamento e local" sub={equipamento} aoTocar={abrirEquipamento} />
          <Linha titulo="Unidade de pressão" valor={UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo} aoTocar={() => setEscolha('unidade')} />
          <Linha titulo="Altitude" valor={`${cfg.altitude || '0'} m`} aoTocar={() => setEscolha('altitude')} />
          <Linha titulo={TITULOS_TELAS.faixas} sub="O que conta como baixo, normal e alto" aoTocar={() => abrir('faixas')} />
        </Lista>
      </section>
      <section class="mf-secao">
        <h2>Quando o app sugere a causa</h2>
        <SeletorModoDiagnostico />
      </section>
      <section class="mf-secao">
        <h2>Aparelhos</h2>
        <Lista>
          <Linha titulo={TITULOS_TELAS.instrumentos} sub="Conectar e desconectar manifold, vacuômetro, alicate e relógio" aoTocar={() => abrir('instrumentos')} />
          <LinhaChave titulo="Gravar sozinho" sub="Começa quando o manifold ou o vacuômetro conecta" ligada={automatica} aoMudar={ligarGravacaoAutomatica} />
          <Linha titulo={TITULOS_TELAS.relogio} aoTocar={() => abrir('relogio')} />
          <Linha titulo={TITULOS_TELAS.foto} aoTocar={() => abrir('foto')} />
          <Linha titulo={TITULOS_TELAS.bluetooth} sub="Para ensinar um aparelho novo ao app" aoTocar={() => abrir('bluetooth')} />
        </Lista>
      </section>
      <section class="mf-secao">
        <h2>App</h2>
        <Lista>
          <Linha titulo={SUBTELAS.aparencia} sub="Trocar o tema, claro ou escuro" valor={LUZES.find((l) => l.id === luz)?.nome} aoTocar={() => abrir('aparencia')} />
          <Linha titulo={SUBTELAS.atualizacoes} sub={atualizacao.automatica ? 'Atualiza sozinho' : 'Só quando você mandar'} aviso={avisoAtualizacao} aoTocar={() => abrir('atualizacoes')} />
          <Linha titulo={SUBTELAS.dados} sub="Guardar ou passar para outro celular" aoTocar={() => abrir('dados')} />
          <Linha titulo={SUBTELAS.ajuda} aoTocar={() => abrir('ajuda')} />
          <Linha titulo="Relatar problema ou ideia" aoTocar={abrirRelato} />
          {relatos.total > 0 && <Linha titulo={SUBTELAS.relatos} valor={relatos.fila > 0 ? `${relatos.fila} para enviar` : 'tudo enviado'} aviso={relatos.fila > 0} aoTocar={() => abrir('relatos')} />}
          <LinhaChave titulo="Modo de teste" sub="Instrumentos de mentira, para treinar. Desligue para usar os de verdade" ligada={teste} aoMudar={setTeste} />
          <Linha titulo={SUBTELAS.sobre} aoTocar={() => abrir('sobre')} />
        </Lista>
      </section>
      <Folha aberta={escolha !== null} titulo={escolha ? TITULO_ESCOLHA[escolha] : ''} aoFechar={() => setEscolha(null)}>
        {escolha && <EscolhaDoCabecalho item={escolha} cfg={cfg} set={set} prefs={prefs} setPrefs={setPrefs} aoFechar={() => setEscolha(null)} aoVerTudo={() => { setEscolha(null); abrirEquipamento(); }} />}
      </Folha>
    </>
  );
}
