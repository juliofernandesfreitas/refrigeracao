import { comCaminho } from './caminhos';
import { useState } from 'preact/hooks';
import { alertasDaComparacao, alertasDeTendencia, compararVisitas, LIMITES, type Alerta, type Delta, type RetratoVisita } from '../core/historico';
import { Icone } from './comp/Icone';
import { fmt } from './campos';
import { dataHora, retratoDoAtendimento, textoDoAtendimento, type Atendimento } from './atendimentos';

const curto = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

/** Quanto uma mudança pesa: destaca na tabela o que passou do limite de alerta. */
function destaque(d: Delta): 'forte' | '' {
  if (d.delta === null) return '';
  if (d.campo === 'sa' || d.campo === 'sr') return Math.abs(d.delta) >= LIMITES.kelvin ? 'forte' : '';
  if (d.campo === 'tSuccao' || d.campo === 'tLiquido') return Math.abs(d.delta) >= LIMITES.temperatura ? 'forte' : '';
  return d.percentual !== null && Math.abs(d.percentual) >= LIMITES.relativo ? 'forte' : '';
}

const seta = (v: number) => (v > 0 ? '▲' : v < 0 ? '▼' : '=');

function textoDelta(d: Delta): string {
  if (d.delta === null) return '—';
  if (d.delta === 0) return '=';
  const base = `${seta(d.delta)} ${fmt(Math.abs(d.delta))}`;
  return d.percentual !== null && d.campo !== 'sa' && d.campo !== 'sr' ? `${base} (${d.percentual > 0 ? '+' : '−'}${Math.abs(Math.round(d.percentual * 100))}%)` : base;
}

/** Duas visitas lado a lado: leitura, antes, depois e a diferença. */
export function TabelaComparativo({ antes, depois, rotuloAntes, rotuloDepois }: { antes: RetratoVisita; depois: RetratoVisita; rotuloAntes: string; rotuloDepois: string }) {
  const ds = compararVisitas(antes, depois);
  return (
    <div class="comparativo" role="table" aria-label="Comparativo entre duas visitas">
      <div class="comparativo-linha comparativo-cab" role="row">
        <span role="columnheader">Leitura</span>
        <span role="columnheader">{rotuloAntes}</span>
        <span role="columnheader">{rotuloDepois}</span>
        <span role="columnheader">Mudou</span>
      </div>
      {ds.map((d) => (
        <div class={`comparativo-linha ${destaque(d)}`} role="row">
          <span role="cell" class="comparativo-nome">{d.rotulo}<small>{d.unidade}</small></span>
          <span role="cell">{fmt(d.antes)}</span>
          <span role="cell">{fmt(d.depois)}</span>
          <span role="cell" class={`comparativo-delta ${d.delta !== null && d.delta !== 0 ? (d.delta > 0 ? 'sobe' : 'desce') : ''}`}>{textoDelta(d)}</span>
        </div>
      ))}
      <div class="comparativo-diag">
        <strong>Diagnóstico</strong>
        <span><small>{rotuloAntes}</small>{antes.normal === null ? '—' : antes.normal ? 'Dentro das faixas' : antes.falha ?? 'Fora das faixas'}</span>
        <span><small>{rotuloDepois}</small>{depois.normal === null ? '—' : depois.normal ? 'Dentro das faixas' : depois.falha ?? 'Fora das faixas'}</span>
      </div>
    </div>
  );
}

/** Lista de alertas de tendência ou de comparação. */
export function ListaAlertas({ alertas, vazio }: { alertas: Alerta[]; vazio?: string }) {
  if (alertas.length === 0) return vazio ? <p class="nota ajuda alertas-vazio"><Icone nome="ok" tamanho={16} />{vazio}</p> : null;
  return (
    <ul class="alertas">
      {alertas.map((a) => (
        <li class={`tend tend-${a.nivel}`}>
          <span class="tend-icone"><Icone nome={a.nivel === 'atencao' ? 'alerta' : 'info'} tamanho={18} /></span>
          <span class="tend-texto"><strong>{a.titulo}</strong><small>{a.texto}</small></span>
        </li>
      ))}
    </ul>
  );
}

/** Alertas de tendência do aparelho (três ou mais visitas) mais os da última comparação. */
export function alertasDoAparelho(visitas: readonly Atendimento[]): Alerta[] {
  const r = visitas.map(retratoDoAtendimento);
  const ult = r.length >= 2 ? alertasDaComparacao(r[r.length - 2], r[r.length - 1]) : [];
  const tend = alertasDeTendencia(r);
  const ids = new Set(tend.map((t) => t.id.replace('tend-', '')));
  // Se a tendência já diz o mesmo que a comparação das duas últimas, mostra só a tendência.
  return [...tend, ...ult.filter((a) => !ids.has(a.id))];
}

/**
 * No Resultado: compara as leituras de agora com a última visita já guardada daquele aparelho.
 * `anteriores` vem do mais antigo para o mais novo, sem a visita que está sendo continuada.
 */
export function CartaoComparaAtual({ anteriores, atual, nomeAparelho }: { anteriores: readonly Atendimento[]; atual: RetratoVisita; nomeAparelho: string }) {
  const ultima = anteriores[anteriores.length - 1];
  if (!ultima) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Histórico de {nomeAparelho}</h2>
        <p class="nota ajuda">Esta é a primeira visita guardada deste aparelho. Salve no histórico para comparar nas próximas.</p>
      </section>
    );
  }
  const antes = retratoDoAtendimento(ultima);
  const alertas = alertasDaComparacao(antes, atual);
  return (
    <section class="cartao">
      <h2 class="cartao-titulo">Comparado com a última visita</h2>
      <p class="nota ajuda">{nomeAparelho} · visita de {dataHora(ultima.criado)}</p>
      <ListaAlertas alertas={alertas} vazio="Sem mudança relevante desde a última visita." />
      <details class="expansivel-simples">
        <summary>Ver os números lado a lado</summary>
        <TabelaComparativo antes={antes} depois={atual} rotuloAntes={curto(ultima.criado)} rotuloDepois="Agora" />
      </details>
    </section>
  );
}

interface LinhaProps {
  a: Atendimento;
  anterior: Atendimento | undefined;
  marcada: boolean;
  aoMarcar: () => void;
  nomeSistema: (id: string) => string;
  aoContinuar: (a: Atendimento) => void;
}

function CartaoVisita({ a, anterior, marcada, aoMarcar, nomeSistema, aoContinuar }: LinhaProps) {
  const ds = anterior ? compararVisitas(retratoDoAtendimento(anterior), retratoDoAtendimento(a)) : [];
  const mudou = ds.filter((d) => (d.campo === 'sa' || d.campo === 'sr') && d.delta !== null && d.delta !== 0);
  return (
    <li class={`visita-linha${marcada ? ' marcada' : ''}`}>
      <span class="visita-ponto" aria-hidden="true" />
      <div class="visita-corpo">
        <div class="visita-topo">
          <strong>{dataHora(a.criado)}</strong>
          <label class="visita-comparar">
            <input type="checkbox" checked={marcada} onChange={aoMarcar} />
            <span>Comparar</span>
          </label>
        </div>
        {a.resumo ? (
          <span class={`atendimento-resultado ${a.resumo.normal ? 'ok' : 'falha'}`}>
            SA {fmt(a.resumo.sa)} K · SR {fmt(a.resumo.sr)} K · {a.resumo.normal ? 'dentro das faixas' : a.resumo.falha ?? 'fora das faixas'}
          </span>
        ) : (
          <span class="atendimento-sub">{a.resumoEstatica ? 'Só pressão estática' : 'Sem resultado calculado'}</span>
        )}
        {mudou.length > 0 && (
          <span class="visita-mudancas">
            {mudou.map((d) => <span class={`mudanca ${destaque(d)}`}>{d.campo === 'sa' ? 'SA' : 'SR'} {seta(d.delta!)} {fmt(Math.abs(d.delta!))} K</span>)}
            <small>desde a visita anterior</small>
          </span>
        )}
        {a.obs.trim() && <span class="atendimento-sub">{a.obs.trim()}</span>}
        <details class="expansivel-simples">
          <summary>Ver leituras</summary>
          <pre class="atendimento-texto">{textoDoAtendimento(a, nomeSistema(a.contexto.perfil)).replace(/\*/g, '')}</pre>
          <button type="button" class="botao botao-secundario largura-toda" onClick={() => aoContinuar(a)}><Icone nome="diagnostico" />Continuar este atendimento</button>
        </details>
      </div>
    </li>
  );
}

/**
 * Linha do tempo do aparelho (da visita mais nova para a mais antiga) e o comparativo lado a lado de duas visitas.
 * Sem escolha, compara as duas últimas; marcar "Comparar" em duas visitas troca o par.
 */
export function LinhaDoTempo({ visitas, nomeSistema, aoContinuar }: { visitas: readonly Atendimento[]; nomeSistema: (id: string) => string; aoContinuar: (a: Atendimento) => void }) {
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const marcar = (id: string) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id].slice(-2)));
  const validas = marcadas.filter((id) => visitas.some((v) => v.id === id));
  const par = validas.length === 2
    ? validas.map((id) => visitas.find((v) => v.id === id)!).sort((x, y) => (x.criado < y.criado ? -1 : 1))
    : visitas.length >= 2 ? visitas.slice(-2) : null;
  const escolhido = validas.length === 2;
  const [antes, depois] = par ?? [];
  return (
    <>
      {par && antes && depois && (
        <section class="cartao">
          <h2 class="cartao-titulo">Comparativo</h2>
          <p class="nota ajuda">{escolhido ? 'As duas visitas que você marcou.' : 'As duas últimas visitas. Marque "Comparar" em duas visitas da linha do tempo para trocar.'}</p>
          <TabelaComparativo antes={retratoDoAtendimento(antes)} depois={retratoDoAtendimento(depois)} rotuloAntes={curto(antes.criado)} rotuloDepois={curto(depois.criado)} />
          <ListaAlertas alertas={alertasDaComparacao(retratoDoAtendimento(antes), retratoDoAtendimento(depois))} vazio="Sem mudança relevante entre as duas visitas." />
        </section>
      )}
      <section class="cartao">
        <h2 class="cartao-titulo">Linha do tempo</h2>
        {visitas.length === 0 ? (
          <p class="nota ajuda">{comCaminho('Nenhuma visita guardada para este aparelho ainda. Faça uma leitura no Diagnóstico e toque em "Salvar no histórico".')}</p>
        ) : (
          <ol class="linha-tempo">
            {[...visitas].reverse().map((a, i, desc) => (
              <CartaoVisita a={a} anterior={desc[i + 1]} marcada={validas.includes(a.id)} aoMarcar={() => marcar(a.id)} nomeSistema={nomeSistema} aoContinuar={aoContinuar} />
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
