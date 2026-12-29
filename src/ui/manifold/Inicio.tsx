/** Tema Manifold › Início: a medição em andamento, as visitas de hoje, os instrumentos e as ferramentas usadas por último. */
import type { EstadoAoVivo } from '../../bluetooth/manifoldAoVivo';
import { fluido } from '../../core/saturacao';
import type { Config } from '../config';
import { horaDe, situacao, type Visita } from '../agenda';
import { useAlicate } from '../AlicateBluetooth';
import { useManifoldAoVivo } from '../ManifoldBluetooth';
import { useVacuometro } from '../VacuometroTesto';
import type { Campos, calcularResultado } from '../leituras';
import { textoConexao } from '../new/AoVivo';
import { resumoSaSr } from './Medir';
import { Grade, Linha, Lista, ParSaSr } from './pecas';
import { acharFerramenta, type Ferramenta, type FichaMedir } from './telas';

function Instrumento({ nome, estado, reconectando, aoTocar }: { nome: string; estado: EstadoAoVivo; reconectando: boolean; aoTocar: () => void }) {
  const lendo = estado === 'lendo';
  return <button type="button" class={lendo ? 'ligado' : ''} onClick={aoTocar}>{nome}<small>{lendo ? 'Lendo' : estado === 'parado' ? 'Desligado' : textoConexao(estado, reconectando)}</small></button>;
}

/** As visitas do dia e o caminho para a agenda. */
export function VisitasDeHoje({ visitas, aoAgenda }: { visitas: Visita[]; aoAgenda: () => void }) {
  return (
    <section class="mf-secao">
      <h2>Visitas de hoje</h2>
      <Lista>
        {visitas.map((x) => {
          const s = situacao(x);
          return (
            <button type="button" class="mf-linha" key={x.id} onClick={aoAgenda}>
              <span class={`mf-hora${x.hora ? '' : ' sem'}`}>{x.hora || '–'}</span>
              <span class="mf-linha-texto"><span>{x.cliente || 'Sem nome'}</span><small>{s === 'feita' ? `Feita às ${horaDe(x.saida)}` : s === 'no-local' ? `No local desde ${horaDe(x.chegada)}` : x.servico || x.endereco}</small></span>
            </button>
          );
        })}
        <Linha titulo={visitas.length === 0 ? 'Nenhuma visita hoje' : 'Abrir a agenda'} sub={visitas.length === 0 ? 'Abra a agenda para pôr os clientes do dia' : undefined} aoTocar={aoAgenda} />
      </Lista>
    </section>
  );
}

export function Inicio({ cfg, leituras, resultado, sistema, local, visitas, usadas, aoMedir, aoAgenda, aoFerramenta }: {
  cfg: Config; leituras: Campos; resultado: ReturnType<typeof calcularResultado>;
  /** Nome do tipo de sistema. */
  sistema: string;
  /** Cliente ou aparelho do atendimento que está sendo continuado. */
  local: string | null;
  visitas: Visita[]; usadas: readonly Ferramenta[];
  aoMedir: (f: FichaMedir) => void; aoAgenda: () => void; aoFerramenta: (id: Ferramenta) => void;
}) {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  const a = useAlicate();
  const aberta = Object.values(leituras).some((x) => x !== '') || local !== null;
  const r = resumoSaSr(cfg, leituras, resultado);
  const ferramentas = usadas.map(acharFerramenta).filter((f) => f !== undefined);
  return (
    <>
      <section class="mf-aberta" aria-label={aberta ? 'Medição aberta' : 'Nova medição'}>
        <h2>{aberta ? local ?? 'Medição aberta' : 'Nova medição'}</h2>
        <p>{fluido(cfg.fluido).rotulo}, {sistema.charAt(0).toLowerCase() === 'a' ? sistema : sistema.charAt(0).toLowerCase() + sistema.slice(1)}</p>
        {aberta && (
          <ParSaSr itens={[
            { lado: 'baixa', rotulo: 'SA', valor: r.sa, estado: r.baixa.delta === null ? null : r.baixa.estado },
            { lado: 'alta', rotulo: 'SR', valor: r.sr, estado: r.alta.delta === null ? null : r.alta.estado },
          ]} />
        )}
        <button type="button" class="mf-acao centro" onClick={() => aoMedir('pressoes')}>{aberta ? 'Continuar medição' : 'Começar medição'}</button>
      </section>
      <VisitasDeHoje visitas={visitas} aoAgenda={aoAgenda} />
      <section class="mf-secao">
        <h2>Instrumentos</h2>
        <div class="mf-instrumentos">
          <Instrumento nome="Manifold" estado={m.estado} reconectando={m.reconectando} aoTocar={() => aoMedir('pressoes')} />
          <Instrumento nome="Vacuômetro" estado={v.estado} reconectando={v.reconectando} aoTocar={() => aoMedir('vacuo')} />
          <Instrumento nome="Alicate" estado={a.estado} reconectando={a.reconectando} aoTocar={() => aoMedir('eletrica')} />
        </div>
      </section>
      <section class="mf-secao"><h2>Usadas por último</h2><Grade itens={ferramentas} aoAbrir={aoFerramenta} /></section>
    </>
  );
}
