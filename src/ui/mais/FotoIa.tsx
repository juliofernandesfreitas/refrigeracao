import { comCaminho } from '../caminhos';
import { LinhaMenu, SecaoMenu } from '../comp/Menu';
import { NOME_IA, escolherIa, iaEmUso, useEscolhaIa, type EstadoIa } from '../../foto/ia';

/** Escolha da IA que lê a foto do manifold: só aparecem as que têm chave no site. */
function LinhaEscolhaIa({ e }: { e: EstadoIa }) {
  const emUso = iaEmUso(e);
  const sub = e.ligadas === null
    ? (e.consultando ? 'Procurando as IAs ligadas no site…' : 'Sem internet: não deu para ver as IAs ligadas')
    : e.ligadas.length === 0
      ? 'Nenhuma IA ligada no site ainda'
      : e.ligadas.length === 1
        ? `Só o ${NOME_IA[e.ligadas[0]]} está ligado no site`
        : 'Toque para escolher qual usar';
  return (
    <LinhaMenu titulo="IA que lê a foto do manifold" sub={sub} empilhar={!!e.ligadas?.length}>
      {e.ligadas && e.ligadas.length > 0 && (
        <div class="chips">
          {e.ligadas.map((ia) => (
            <button type="button" class={`chip ${emUso === ia ? 'ativo' : ''}`} aria-pressed={emUso === ia} onClick={() => escolherIa(ia)}>{NOME_IA[ia]}</button>
          ))}
        </div>
      )}
    </LinhaMenu>
  );
}

/** Aparelhos › Foto (IA): qual IA lê o visor do manifold na foto. */
export function FotoIa() {
  const e = useEscolhaIa();
  return (
    <SecaoMenu titulo="Foto (IA)" id="aparelhos-foto">
      <LinhaEscolhaIa e={e} />
      <p class="nota ajuda">{comCaminho('A foto do visor é tirada no Diagnóstico, em "Ler do manifold digital".')}</p>
    </SecaoMenu>
  );
}
