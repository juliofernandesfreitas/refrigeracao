/** O histórico nos modos: plaquetas (Instrumentação), registro de eventos (Supervisório), linha do tempo (Atendimento) e fichas (Engenharia). Os dados vêm prontos. */
import { Icone } from '../../comp/Icone';
import type { EntradaHistorico } from '../../manifold/Historico';

export function EntradasModos({ itens }: { itens: EntradaHistorico[] }) {
  return (
    <div class="hi">
      {itens.map((i) => (
        <button type="button" key={i.id} class={i.visita ? (i.visita.normal === null ? '' : i.visita.normal ? 'ok' : 'fora') : 'grav'} onClick={i.abrir}>
          <span class="hi-dia"><b>{i.dia}</b>{i.hora}</span>
          <span class="hi-no" aria-hidden="true"><Icone nome={i.visita ? (i.visita.normal ? 'ok' : i.visita.normal === null ? 'local' : 'alerta') : 'grafico'} tamanho={20} espessura={2.4} /></span>
          <span class="hi-t"><b>{i.titulo}</b>{i.visita && <span>{i.visita.conclusao}</span>}{i.gravado && <small>{i.gravado} de gravação</small>}</span>
          {i.visita?.sa && <span class="hi-n"><span class="baixa"><small>SA</small><b>{i.visita.sa}<i>K</i></b></span><span class="alta"><small>SR</small><b>{i.visita.sr}<i>K</i></b></span></span>}
        </button>
      ))}
    </div>
  );
}
