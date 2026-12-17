import { MODOS_DIAGNOSTICO } from '../../core/modoDiagnostico';
import { useModoDiagnostico } from '../modoDiagnostico';

/**
 * Escolha do modo do diagnóstico: Instrumentação, manual ou automático.
 * `compacto` é o atalho do campo (acima das leituras e em Aparelhos); sem ele, é a escolha completa de Configurações.
 * Trocar o modo não desconecta instrumentos nem apaga leituras: só muda quando o motor de diagnóstico roda.
 */
export function SeletorModoDiagnostico({ compacto = false }: { compacto?: boolean }) {
  const [modo, definir] = useModoDiagnostico();
  const atual = MODOS_DIAGNOSTICO.find((m) => m.id === modo)!;
  return (
    <div class={`modo-diag${compacto ? ' compacto' : ''}`} role="radiogroup" aria-label="Modo do diagnóstico">
      {compacto && <span class="modo-diag-topo">Diagnóstico</span>}
      <div class="modo-diag-chips">
        {MODOS_DIAGNOSTICO.map((m) => (
          <button type="button" role="radio" aria-checked={modo === m.id} key={m.id} class={`chip${modo === m.id ? ' ativo' : ''}`}
            onClick={() => definir(m.id)}>{compacto ? m.curto : m.nome}</button>
        ))}
      </div>
      {!compacto && <p class="modo-diag-nota" role="status">{atual.descricao}</p>}
    </div>
  );
}
