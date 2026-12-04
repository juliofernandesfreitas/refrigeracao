import { VERSAO } from '../atualizacao/atualizador';
import { dataDaVersao } from '../atualizacao/regras';
import { NOVIDADES, dataDaNovidade } from './novidades';

/** Aba Novidades: histórico de versões, da mais nova para a mais antiga. */
export function Novidades() {
  return (
    <>
      <p class="nota novidades-instalada">Você está com a versão de {dataDaVersao(VERSAO)}.</p>
      <ol class="novidades">
        {NOVIDADES.map((n, i) => (
          <li class="cartao novidade" key={n.id}>
            <p class="novidade-data">
              {dataDaNovidade(n.id)}
              {i === 0 && <span class="novidade-selo">Mais nova</span>}
            </p>
            <h2 class="cartao-titulo">{n.titulo}</h2>
            <ul class="novidade-itens">
              {n.itens.map((t) => <li>{t}</li>)}
            </ul>
          </li>
        ))}
      </ol>
    </>
  );
}
