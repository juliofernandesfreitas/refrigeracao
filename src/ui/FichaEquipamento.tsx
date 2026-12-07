import { useState } from 'preact/hooks';
import { fluido } from '../core/saturacao';
import { nomePerfil } from '../core/perfis';
import type { Config } from './config';
import { Icone } from './comp/Icone';
import { LinhaDoTempo, ListaAlertas, alertasDoAparelho } from './Historico';
import { atendimentosDoEquipamento, dataHora, type Atendimento } from './atendimentos';
import { acharCliente, etiquetaEquipamento, nomeEquipamento, textoCapacidade, textoCarga, type Cadastro, type Equipamento } from './cadastro';

function nomeFluido(id: string) {
  try { return fluido(id).rotulo; } catch { return id || '—'; }
}

interface Props {
  equipamento: Equipamento;
  cadastro: Cadastro;
  cfg: Config;
  atendimentos: Atendimento[];
  /** Há leituras ainda não salvas na tela do Diagnóstico (a nova leitura as trocaria). */
  telaOcupada: boolean;
  aoContinuar: (a: Atendimento) => void;
  aoNovaLeitura: (e: Equipamento) => void;
  aoEditar: (e: Equipamento) => void;
  aoApagar: (e: Equipamento) => void;
}

function Dado({ nome, valor }: { nome: string; valor: string }) {
  if (!valor) return null;
  return <div class="sobre-dado"><dt>{nome}</dt><dd>{valor}</dd></div>;
}

/** Ficha do aparelho: dados de placa, nova leitura já com o fluido dele, alertas, linha do tempo e comparativo. */
export function FichaEquipamento({ equipamento: e, cadastro, cfg, atendimentos, telaOcupada, aoContinuar, aoNovaLeitura, aoEditar, aoApagar }: Props) {
  const [confirmarTroca, setConfirmarTroca] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const visitas = atendimentosDoEquipamento(atendimentos, e.id);
  const ultima = visitas[visitas.length - 1];
  const nomeSistema = (id: string) => { const p = cfg.perfis.find((x) => x.id === id); return p ? nomePerfil(p) : id; };
  const cliente = acharCliente(cadastro, e.clienteId);
  return (
    <>
      <section class="cartao equip-cabecalho">
        <h2 class="cartao-titulo">{nomeEquipamento(e)}</h2>
        <p class="nota">{etiquetaEquipamento(cadastro, e)}</p>
        <dl class="sobre-dados">
          <Dado nome="Fluido" valor={nomeFluido(e.fluido)} />
          <Dado nome="Carga nominal" valor={textoCarga(e.cargaG)} />
          <Dado nome="Tensão" valor={e.tensao} />
          <Dado nome="Capacidade" valor={textoCapacidade(e.capacidade, e.capacidadeUnidade)} />
          <Dado nome="Tipo de sistema" valor={nomeSistema(e.perfil)} />
          <Dado nome="Série / tag" valor={e.serie} />
          <Dado nome="Cliente" valor={cliente?.nome ?? ''} />
          <Dado nome="Telefone" valor={cliente?.telefone ?? ''} />
          <Dado nome="Endereço" valor={cliente?.endereco ?? ''} />
          <Dado nome="Última visita" valor={ultima ? dataHora(ultima.criado) : ''} />
        </dl>
        {e.obs && <p class="equip-obs"><strong>Observações técnicas</strong>{e.obs}</p>}
        {confirmarTroca ? (
          <div class="dados-confirmar">
            <p>As leituras que estão na tela do Diagnóstico ainda não foram salvas e serão trocadas por uma leitura nova.</p>
            <div class="dados-acoes">
              <button type="button" class="botao botao-principal" onClick={() => aoNovaLeitura(e)}>Trocar e começar</button>
              <button type="button" class="botao botao-secundario" onClick={() => setConfirmarTroca(false)}>Cancelar</button>
            </div>
          </div>
        ) : (
          <button type="button" class="botao botao-principal largura-toda equip-nova" onClick={() => (telaOcupada ? setConfirmarTroca(true) : aoNovaLeitura(e))}>
            <Icone nome="diagnostico" />Nova leitura · {nomeFluido(e.fluido)}
          </button>
        )}
        <p class="nota ajuda">Abre o Diagnóstico com o fluido e o tipo de sistema deste aparelho. O que for salvo entra no histórico dele.</p>
        <div class="dados-acoes">
          <button type="button" class="botao botao-secundario" onClick={() => aoEditar(e)}>Editar ficha</button>
        </div>
      </section>
      <section class="cartao">
        <h2 class="cartao-titulo">Alertas de tendência</h2>
        <ListaAlertas alertas={alertasDoAparelho(visitas)} vazio={visitas.length < 2 ? 'Com duas visitas já dá para comparar; com três, aparece a tendência.' : 'Nada fora do normal nas últimas visitas.'} />
      </section>
      <LinhaDoTempo visitas={visitas} nomeSistema={nomeSistema} aoContinuar={aoContinuar} />
      <div class="atendimento-apagar">
        {confirmarApagar ? (
          <>
            <span>Apagar este equipamento? As {visitas.length} visitas continuam em Atendimentos, sem aparelho.</span>
            <button type="button" class="botao botao-perigo" onClick={() => aoApagar(e)}>Apagar</button>
            <button type="button" class="botao botao-secundario" onClick={() => setConfirmarApagar(false)}>Não</button>
          </>
        ) : (
          <button type="button" class="botao botao-texto perigo" onClick={() => setConfirmarApagar(true)}><Icone nome="limpar" tamanho={18} />Apagar equipamento</button>
        )}
      </div>
    </>
  );
}
