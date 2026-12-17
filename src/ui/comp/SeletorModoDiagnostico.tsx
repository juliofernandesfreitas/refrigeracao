import { MODOS_DIAGNOSTICO, type ModoDiagnostico } from '../../core/modoDiagnostico';
import { Icone, type NomeIcone } from './Icone';
import { useModoDiagnostico } from '../modoDiagnostico';

const ICONE_DO_MODO: Record<ModoDiagnostico, NomeIcone> = { instrumentacao: 'diagnostico', manual: 'ajustes', automatico: 'raio' };

/**
 * Escolha do modo do diagnóstico: Instrumentação, manual ou automático.
 * `compacto` é o atalho do campo (acima das leituras e em Aparelhos); sem ele, é a escolha completa de Configurações.
 * Trocar o modo não desconecta instrumentos nem apaga leituras: só muda quando o motor de diagnóstico roda.
 */
export function SeletorModoDiagnostico({ compacto = false }: { compacto?: boolean }) {
  const [modo, definir] = useModoDiagnostico();
  if (!compacto) {
    // Configurações: uma opção por linha, na largura toda (ícone, nome, descrição e marca de seleção).
    return (
      <div class="modo-lista" role="radiogroup" aria-label="Modo do diagnóstico">
        {MODOS_DIAGNOSTICO.map((m) => (
          <button type="button" role="radio" aria-checked={modo === m.id} key={m.id} class={`modo-opcao${modo === m.id ? ' ativo' : ''}`}
            onClick={() => definir(m.id)}>
            <span class="menu-item-icone" aria-hidden="true"><Icone nome={ICONE_DO_MODO[m.id]} /></span>
            <span class="menu-item-texto">
              <span class="menu-item-titulo">{m.nome}</span>
              <span class="menu-item-sub">{m.descricao}</span>
            </span>
            <span class="tema-marca" aria-hidden="true" />
          </button>
        ))}
      </div>
    );
  }
  return (
    <div class="modo-diag compacto" role="radiogroup" aria-label="Modo do diagnóstico">
      <span class="modo-diag-topo">Diagnóstico</span>
      <div class="modo-diag-chips">
        {MODOS_DIAGNOSTICO.map((m) => (
          <button type="button" role="radio" aria-checked={modo === m.id} key={m.id} class={`chip${modo === m.id ? ' ativo' : ''}`}
            onClick={() => definir(m.id)}>{m.curto}</button>
        ))}
      </div>
    </div>
  );
}
