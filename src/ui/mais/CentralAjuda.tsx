import { SecaoMenu } from '../comp/Menu';
import { Icone } from '../comp/Icone';
import { ABAS_DICAS, dicasDaTela } from '../dicas';

/** Ajustes › Central de ajuda: todas as dicas do app, agrupadas por aba e tela, para ler quando quiser. */
export function CentralAjuda() {
  return (
    <>
      <p class="nota">Estas são as mesmas dicas que aparecem na primeira visita a cada tela. Em qualquer tela, o botão ? no topo mostra as dicas dela.</p>
      {ABAS_DICAS.map((aba) => (
        <SecaoMenu key={aba.id} titulo={aba.nome} id={`ajuda-${aba.id}`}>
          {aba.telas.flatMap((t) => dicasDaTela(t.tela).map((d) => (
            <div class="menu-linha" key={d.id}>
              <div class="menu-linha-topo">
                <span class="menu-item-icone"><Icone nome={d.icone} /></span>
                <span class="menu-item-texto">
                  <span class="menu-item-titulo">{t.nome}: {d.titulo}</span>
                  <span class="menu-item-sub ajuda-texto">{d.texto}</span>
                </span>
              </div>
            </div>
          )))}
        </SecaoMenu>
      ))}
    </>
  );
}
