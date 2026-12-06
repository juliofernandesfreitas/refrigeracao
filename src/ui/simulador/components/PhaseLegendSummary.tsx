/**
 * Sumário visual dos estados físicos do fluido: só os que aparecem no cenário, com a mesma cor do
 * desenho. Tocar num item destaca o trecho no circuito e aproxima sobre ele; tocar de novo desfaz.
 */
import {
  ESTADOS_FISICOS, SUMARIO_ESTADOS_FISICOS, circuitPathSampler,
  type CircuitDiagramState, type CircuitPathSampler, type EstadoFisicoId,
} from '../../../core/simulador';
import {
  codigoFase, corDoEstadoFisico, mascaraDoEstadoFisico, paletaFluido, tokensDoTema, type TemaCanvas,
} from '../canvas/SimulatorColorTokens';

/** Estados físicos que aparecem no circuito deste cenário, na ordem do ciclo. Função pura. */
export function estadosFisicosPresentes(estado: CircuitDiagramState, sampler: CircuitPathSampler = circuitPathSampler,
  n = 720): readonly EstadoFisicoId[] {
  let mascara = 0;
  for (let i = 0; i < n; i++) {
    const a = sampler.amostrar((i + 0.5) / n, estado.cenario, 0);
    if (a.segmento === 'compressor') continue;
    mascara |= 1 << codigoFase(a.estado.fase);
  }
  return Object.freeze(ESTADOS_FISICOS.filter((id) => (mascara & mascaraDoEstadoFisico(id)) !== 0));
}

/** Estados que só aparecem com falha (destacados no sumário). */
export const ESTADOS_DE_FALHA: readonly EstadoFisicoId[] = Object.freeze(['flash_gas', 'liquido_na_succao']);

interface Props {
  estado: CircuitDiagramState;
  tema: TemaCanvas;
  selecionado: EstadoFisicoId | null;
  aoEscolher: (id: EstadoFisicoId) => void;
  cliente?: boolean;
}

export function PhaseLegendSummary({ estado, tema, selecionado, aoEscolher, cliente = false }: Props) {
  const presentes = estadosFisicosPresentes(estado);
  const paleta = paletaFluido(tokensDoTema(tema));
  const item = selecionado ? SUMARIO_ESTADOS_FISICOS[selecionado] : null;
  return (
    <section class="sumario-fases" aria-label="Estados do fluido no circuito">
      <h3 class="sumario-titulo">{cliente ? 'O que o gás está fazendo' : 'Estados do fluido'}</h3>
      <ul class="sumario-lista">
        {presentes.map((id) => {
          const s = SUMARIO_ESTADOS_FISICOS[id], ativo = selecionado === id;
          return (
            <li key={id}>
              <button type="button" class={`sumario-item${ativo ? ' ativo' : ''}${ESTADOS_DE_FALHA.includes(id) ? ' falha' : ''}`}
                aria-pressed={ativo} onClick={() => aoEscolher(id)}>
                <span class="sumario-cor" style={{ background: corDoEstadoFisico(id, paleta) }} aria-hidden="true" />
                <span class="sumario-nome">{s.nome}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {item && (
        <div class="sumario-detalhe" role="status">
          <p class="sumario-onde">{item.onde}</p>
          <p>{cliente ? item.cliente : item.tecnico}</p>
        </div>
      )}
    </section>
  );
}
