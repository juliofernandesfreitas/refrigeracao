import { useEffect, useRef } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { useCamada } from './camadas';

/** Aviso discreto "Pressione voltar novamente para sair", acima da barra de baixo. */
export function AvisoSaida({ visivel }: { visivel: boolean }) {
  if (!visivel) return null;
  return <div class="aviso-saida" role="status">Pressione voltar novamente para sair</div>;
}

/** Janela de confirmação de saída: Cancelar ou Sair. O botão Voltar do celular também cancela. */
export function ConfirmaSaida({ aberta, aoCancelar, aoSair }: { aberta: boolean; aoCancelar: () => void; aoSair: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useCamada(aberta, aoCancelar);
  useEffect(() => { if (aberta) ref.current?.focus(); }, [aberta]);
  if (!aberta) return null;
  return createPortal(
    <div class="dialogo-fundo" onClick={(e) => { if (e.target === e.currentTarget) aoCancelar(); }}>
      <div class="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="dialogo-sair" tabIndex={-1} ref={ref}>
        <h2 id="dialogo-sair">Sair do aplicativo?</h2>
        <div class="dialogo-botoes">
          <button type="button" class="botao botao-pilula" onClick={aoCancelar}>Cancelar</button>
          <button type="button" class="botao botao-principal botao-pilula" onClick={aoSair}>Sair</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
