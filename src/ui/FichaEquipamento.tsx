import { fluido } from '../core/saturacao';
import { nomePerfil } from '../core/perfis';
import type { Config } from './config';
import { LinhaDoTempo, ListaAlertas, alertasDoAparelho } from './Historico';
import { atendimentosDoEquipamento, type Atendimento } from './atendimentos';
import { acharCliente, etiquetaEquipamento, nomeEquipamento, type Cadastro, type Equipamento } from './cadastro';

function nomeFluido(id: string) {
  try { return fluido(id).rotulo; } catch { return id || '—'; }
}

interface Props {
  equipamento: Equipamento;
  cadastro: Cadastro;
  cfg: Config;
  atendimentos: Atendimento[];
  aoContinuar: (a: Atendimento) => void;
}

/** Ficha do aparelho: dados, alertas de tendência, linha do tempo das visitas e o comparativo entre duas. */
export function FichaEquipamento({ equipamento: e, cadastro, cfg, atendimentos, aoContinuar }: Props) {
  const visitas = atendimentosDoEquipamento(atendimentos, e.id);
  const nomeSistema = (id: string) => { const p = cfg.perfis.find((x) => x.id === id); return p ? nomePerfil(p) : id; };
  const cliente = acharCliente(cadastro, e.clienteId);
  return (
    <>
      <section class="cartao equip-cabecalho">
        <h2 class="cartao-titulo">{nomeEquipamento(e)}</h2>
        <p class="nota">{etiquetaEquipamento(cadastro, e)}</p>
        <dl class="sobre-dados">
          {cliente && <div class="sobre-dado"><dt>Cliente</dt><dd>{cliente.nome}</dd></div>}
          {e.local && <div class="sobre-dado"><dt>Local</dt><dd>{e.local}</dd></div>}
          <div class="sobre-dado"><dt>Fluido</dt><dd>{nomeFluido(e.fluido)}</dd></div>
          <div class="sobre-dado"><dt>Tipo de sistema</dt><dd>{nomeSistema(e.perfil) || '—'}</dd></div>
          {e.serie && <div class="sobre-dado"><dt>Série / tag</dt><dd>{e.serie}</dd></div>}
        </dl>
      </section>
      <section class="cartao">
        <h2 class="cartao-titulo">Alertas de tendência</h2>
        <ListaAlertas alertas={alertasDoAparelho(visitas)} vazio={visitas.length < 2 ? 'Com duas visitas já dá para comparar; com três, aparece a tendência.' : 'Nada fora do normal nas últimas visitas.'} />
      </section>
      <LinhaDoTempo visitas={visitas} nomeSistema={nomeSistema} aoContinuar={aoContinuar} />
    </>
  );
}
