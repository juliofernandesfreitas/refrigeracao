/** Chave liga/desliga (switch) com área de toque de 48 px. */
export function Chave({ ligada, rotulo, aoMudar }: { ligada: boolean; rotulo: string; aoMudar: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} aria-label={rotulo} class="chave" onClick={() => aoMudar(!ligada)}>
      <span class="chave-bola" />
    </button>
  );
}
