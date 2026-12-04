import type { Estado } from '../../core/diagnostico';

export const TEXTO_ESTADO: Record<Estado, { simbolo: string; palavra: string }> = {
  baixo: { simbolo: '↓', palavra: 'Baixo' },
  normal: { simbolo: '✓', palavra: 'Normal' },
  alto: { simbolo: '↑', palavra: 'Alto' },
};

/** Estado de uma grandeza: ícone + palavra + cor (nunca só a cor). */
export function EtiquetaEstado({ estado, nome }: { estado: Estado; nome?: string }) {
  const t = TEXTO_ESTADO[estado];
  return (
    <span class={`etiqueta estado-${estado}`}>
      <span aria-hidden="true">{t.simbolo}</span> {nome ? `${nome}: ` : ''}{t.palavra.toLowerCase()}
    </span>
  );
}
