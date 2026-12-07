import { VERSAO } from '../../atualizacao/atualizador';
import { dataDaVersao } from '../../atualizacao/regras';
import { NOVIDADES, dataDaNovidade, type Novidade } from '../novidades';

/** Cartão de uma versão: número, data, título e a lista do que mudou. */
export function CartaoVersao({ n, atual }: { n: Novidade; atual?: boolean }) {
  return (
    <li class="cartao versao">
      <div class="versao-topo">
        <span class="versao-numero">{n.versao}</span>
        {atual && <span class="novidade-selo">Esta versão</span>}
      </div>
      <p class="novidade-data">{dataDaNovidade(n.id)}</p>
      <h2 class="cartao-titulo">{n.titulo}</h2>
      <ul class="novidade-itens">
        {n.itens.map((t) => <li>{t}</li>)}
      </ul>
    </li>
  );
}

/** Histórico de versões, da mais nova para a mais antiga. */
export function HistoricoVersoes({ comResumo = true }: { comResumo?: boolean }) {
  return (
    <>
      {comResumo && (
        <p class="nota novidades-instalada">
          Você está na versão {NOVIDADES[0].versao}, atualizada em {dataDaVersao(VERSAO)}. São {NOVIDADES.length} versões desde a primeira.
        </p>
      )}
      <ol class="novidades">
        {NOVIDADES.map((n, i) => <CartaoVersao key={n.id} n={n} atual={i === 0} />)}
      </ol>
    </>
  );
}
