import { useState } from 'preact/hooks';
import { SecaoMenu } from '../comp/Menu';
import { Expansivel } from '../comp/Expansivel';
import { Icone } from '../comp/Icone';
import { ABAS_DICAS, dicasDaTela } from '../dicas';
import { comCaminho, noManifold } from '../caminhos';
import { DICAS_POR_ABA_MANIFOLD } from '../manifold/telas';
import { ABAS_GUIA, ABAS_GUIA_MANIFOLD, buscarDicas, buscarDuvidas, buscarGuia } from '../faq';

/**
 * Ajustes › Central de ajuda: busca, dúvidas frequentes (perguntas que abrem a resposta) e todas as dicas por aba.
 * Tudo vem do próprio app, então funciona sem internet.
 */
export function CentralAjuda() {
  const [busca, setBusca] = useState('');
  const manifold = noManifold();
  const buscando = busca.trim() !== '';
  const duvidas = buscarDuvidas(busca, manifold);
  const passos = buscarGuia(busca, manifold);
  const achadas = new Set(buscarDicas(busca).map((d) => d.id));

  return (
    <>
      <div class="busca-fluido">
        <label class="busca-fluido-campo">
          <span class="selecao-rotulo">Qual é a sua dúvida?</span>
          <span class="busca-fluido-caixa">
            <Icone nome="lupa" />
            <input type="search" value={busca} placeholder="Ex.: foto, salvar, fluido" autocomplete="off" autocorrect="off" spellcheck={false}
              enterKeyHint="search" onInput={(e) => setBusca((e.target as HTMLInputElement).value)} />
            {buscando && (
              <button type="button" class="busca-fluido-limpar" aria-label="Limpar busca" onClick={() => setBusca('')}>
                <Icone nome="fechar" tamanho={18} />
              </button>
            )}
          </span>
        </label>
      </div>

      {passos.length > 0 && (
        <SecaoMenu titulo="Guia do app: um atendimento" id="ajuda-guia">
          <ol class="passos passos-numerados guia-passos">
            {passos.map((p) => (
              <li key={p.titulo}>
                <strong>{p.titulo}</strong>
                <span class="nota guia-onde">{p.onde}</span>
                {p.texto}
              </li>
            ))}
          </ol>
          {!buscando && (
            <ul class="novidade-itens guia-abas">
              {(manifold ? ABAS_GUIA_MANIFOLD : ABAS_GUIA).map((a) => <li key={a.nome}><strong>{a.nome}:</strong> {a.texto}</li>)}
            </ul>
          )}
        </SecaoMenu>
      )}

      {duvidas.length > 0 && (
        <SecaoMenu titulo="Dúvidas frequentes" id="ajuda-duvidas">
          {duvidas.map((d) => (
            <Expansivel key={d.id} titulo={d.pergunta} aberto={buscando && duvidas.length <= 3}>
              <p class="nota">{d.resposta}</p>
            </Expansivel>
          ))}
        </SecaoMenu>
      )}

      {(manifold ? DICAS_POR_ABA_MANIFOLD : ABAS_DICAS).map((aba) => {
        const linhas = aba.telas.flatMap((t) => dicasDaTela(t.tela).filter((d) => achadas.has(d.id)).map((d) => ({ t, d })));
        if (linhas.length === 0) return null;
        return (
          <SecaoMenu key={aba.id} titulo={`Dicas · ${aba.nome}`} id={`ajuda-${aba.id}`}>
            {linhas.map(({ t, d }) => (
              <div class="menu-linha" key={d.id}>
                <div class="menu-linha-topo">
                  <span class="menu-item-icone"><Icone nome={d.icone} /></span>
                  <span class="menu-item-texto">
                    <span class="menu-item-titulo">{t.nome}: {d.titulo}</span>
                    <span class="menu-item-sub">{comCaminho(d.texto)}</span>
                  </span>
                </div>
              </div>
            ))}
          </SecaoMenu>
        );
      })}

      {duvidas.length === 0 && achadas.size === 0 && passos.length === 0 && (
        <p class="nota" role="status">Nada encontrado para "{busca.trim()}". Tente outra palavra ou use Relatar problema ou ideia em Ajustes.</p>
      )}
    </>
  );
}
