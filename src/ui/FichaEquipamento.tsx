import { comCaminho } from './caminhos';
import { useState } from 'preact/hooks';
import { fluido } from '../core/saturacao';
import { nomePerfil } from '../core/perfis';
import type { Config } from './config';
import { Icone } from './comp/Icone';
import { LinhaDoTempo, ListaAlertas, alertasDoAparelho } from './Historico';
import { atendimentosDoEquipamento, dataHora, type Atendimento } from './atendimentos';
import { Expansivel } from './comp/Expansivel';
import { alternarMarcado, presetsDoEquipamento, usePresets } from './presets';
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
            <p>{comCaminho('As leituras que estão na tela do Diagnóstico ainda não foram salvas e serão trocadas por uma leitura nova.')}</p>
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
        <p class="nota ajuda">{comCaminho('Abre o Diagnóstico com o fluido e o tipo de sistema deste aparelho. O que for salvo entra no histórico dele.')}</p>
        <div class="dados-acoes">
          <button type="button" class="botao botao-secundario" onClick={() => aoEditar(e)}>Editar ficha</button>
        </div>
      </section>
      <section class="cartao">
        <h2 class="cartao-titulo">Alertas de tendência</h2>
        <ListaAlertas alertas={alertasDoAparelho(visitas)} vazio={visitas.length < 2 ? 'Com duas visitas já dá para comparar; com três, aparece a tendência.' : 'Nada fora do normal nas últimas visitas.'} />
      </section>
      <PresetsDoAparelho equipamentoId={e.id} />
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

const ORIGEM_CURTA = { informado: 'informado', calculado: 'calculado', assumido: 'assumido' } as const;

/** Presets de parâmetros salvos para o aparelho (Consulta › Controladores › Gerar), com o checklist do que foi programado. */
function PresetsDoAparelho({ equipamentoId }: { equipamentoId: string }) {
  const [presets, setPresets] = usePresets();
  const [apagar, setApagar] = useState<string | null>(null);
  const lista = presetsDoEquipamento(presets, equipamentoId);
  if (lista.length === 0) return null;
  return (
    <section class="cartao">
      <h2 class="cartao-titulo">Parâmetros do controlador</h2>
      {lista.map((p, i) => (
        <Expansivel key={p.id} aberto={i === 0} titulo={`${p.controlador} · ${p.aplicacao}`}
          resumo={`${new Date(p.criado).toLocaleDateString('pt-BR')} · ${p.marcados.length}/${p.linhas.length}`}>
          {p.texto && <p class="nota">“{p.texto}”</p>}
          <table class="tabela gp-ficha-tabela">
            <thead><tr><th>Feito</th><th>Código</th><th>Valor</th></tr></thead>
            <tbody>
              {p.linhas.map((l) => (
                <tr>
                  <td>
                    <input type="checkbox" checked={p.marcados.includes(l.codigo)} aria-label={`${l.codigo} programado`}
                      onChange={() => setPresets((ls) => ls.map((x) => (x.id === p.id ? alternarMarcado(x, l.codigo, new Date().toISOString()) : x)))} />
                  </td>
                  <td><strong>{l.codigo}</strong><br /><span class="nota">{l.nome}</span></td>
                  <td class={p.marcados.includes(l.codigo) ? 'feito' : ''}>{l.texto}<br /><span class="nota">{ORIGEM_CURTA[l.origem]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {p.avisos.length > 0 && <ul class="nota">{p.avisos.map((a) => <li>{a}</li>)}</ul>}
          <div class="atendimento-apagar">
            {apagar === p.id ? (
              <>
                <span>Apagar este preset?</span>
                <button type="button" class="botao botao-perigo" onClick={() => { setPresets((ls) => ls.filter((x) => x.id !== p.id)); setApagar(null); }}>Apagar</button>
                <button type="button" class="botao botao-secundario" onClick={() => setApagar(null)}>Não</button>
              </>
            ) : (
              <button type="button" class="botao botao-texto perigo" onClick={() => setApagar(p.id)}><Icone nome="limpar" tamanho={18} />Apagar preset</button>
            )}
          </div>
        </Expansivel>
      ))}
    </section>
  );
}
