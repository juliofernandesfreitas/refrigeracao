import { useState } from 'preact/hooks';
import { fluido } from '../../core/saturacao';
import { nomePerfil } from '../../core/perfis';
import { comCaminho } from '../caminhos';
import type { Config } from '../config';
import { Icone } from '../comp/Icone';
import { atendimentosDoEquipamento, dataHora, type Atendimento } from '../atendimentos';
import { correspondeBusca, etiquetaEquipamento, nomeEquipamento, ordenarEquipamentos, type Cadastro } from '../cadastro';
import { alertasDoAparelho } from '../Historico';

function nomeFluido(id: string) {
  try { return fluido(id).rotulo; } catch { return id || '—'; }
}

interface Props {
  cadastro: Cadastro;
  cfg: Config;
  atendimentos: Atendimento[];
  aoAbrir: (equipamentoId: string) => void;
  aoNovo: () => void;
}

/** Serviço › Equipamentos: os aparelhos atendidos, com a última visita e os alertas de cada um. */
export function Equipamentos({ cadastro, cfg, atendimentos, aoAbrir, aoNovo }: Props) {
  const [busca, setBusca] = useState('');
  const lista = ordenarEquipamentos(cadastro).filter((e) => correspondeBusca(cadastro, e, busca));
  const nomeSistema = (id: string) => { const p = cfg.perfis.find((x) => x.id === id); return p ? nomePerfil(p) : ''; };

  if (cadastro.equipamentos.length === 0) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Nenhum equipamento no histórico</h2>
        <p class="nota">Cadastre o aparelho aqui, ou no {comCaminho('fim do Resultado do Diagnóstico')} toque em <strong>{comCaminho('Salvar no histórico')}</strong> e escolha <strong>Cadastrar um aparelho novo</strong>. Ele aparece aqui, com a ficha de placa, a linha do tempo das visitas e a comparação entre elas.</p>
        <button type="button" class="botao botao-principal largura-toda" onClick={aoNovo}><Icone nome="adicionar" />Novo equipamento</button>
      </section>
    );
  }

  return (
    <>
      <button type="button" class="botao botao-principal largura-toda" onClick={aoNovo}><Icone nome="adicionar" />Novo equipamento</button>
      <label class="campo-livre equip-busca">
        <span class="campo-rotulo">Buscar</span>
        <input type="search" value={busca} placeholder="Cliente, local, marca, modelo ou série" autocomplete="off"
          onInput={(e) => setBusca((e.currentTarget as HTMLInputElement).value)} />
      </label>
      <p class="introducao">{lista.length === 1 ? '1 equipamento.' : `${lista.length} equipamentos.`}</p>
      <div class="atendimentos">
        {lista.map((e) => {
          const visitas = atendimentosDoEquipamento(atendimentos, e.id);
          const ultima = visitas[visitas.length - 1];
          const alertas = alertasDoAparelho(visitas).filter((a) => a.nivel === 'atencao').length;
          const sistema = nomeSistema(e.perfil);
          return (
            <button type="button" class="atendimento" onClick={() => aoAbrir(e.id)}>
              <span class="atendimento-topo">
                <strong>{nomeEquipamento(e)}</strong>
                <small>{visitas.length === 1 ? '1 visita' : `${visitas.length} visitas`}</small>
              </span>
              <span class="atendimento-sub">{etiquetaEquipamento(cadastro, e)}</span>
              <span class="atendimento-sub">{[nomeFluido(e.fluido), sistema, e.serie.trim()].filter(Boolean).join(' · ')}</span>
              {ultima?.resumo ? (
                <span class={`atendimento-resultado ${ultima.resumo.normal ? 'ok' : 'falha'}`}>
                  Última: {dataHora(ultima.criado)} · SA {ultima.resumo.sa === null ? '—' : ultima.resumo.sa.toFixed(1).replace('.', ',')} K · {ultima.resumo.normal ? 'dentro das faixas' : ultima.resumo.falha ?? 'fora das faixas'}
                </span>
              ) : ultima ? <span class="atendimento-sub">Última: {dataHora(ultima.criado)}</span> : <span class="atendimento-sub">Sem visitas guardadas</span>}
              {alertas > 0 && <span class="equip-alerta"><Icone nome="alerta" tamanho={14} />{alertas === 1 ? '1 alerta de tendência' : `${alertas} alertas de tendência`}</span>}
            </button>
          );
        })}
        {lista.length === 0 && <p class="nota centro">Nenhum equipamento com "{busca}".</p>}
      </div>
    </>
  );
}
