import type { Tema } from '../tema';
import type { Cabecalho } from '../cabecalho';
import { SecaoMenu, LinhaMenu } from '../comp/Menu';
import { EscolhaTema } from '../comp/EscolhaTema';
import { ItensCabecalho } from '../comp/ItensCabecalho';
import { useContorno, ESTILOS_CONTORNO } from '../contorno';
import { TAXAS_ESCOLHA, resumoTaxa, useTaxaEscolhida } from '../taxaTela';

/** Tema e cabeçalho (os mais usados) primeiro; contorno e taxa da tela, que se ajustam uma vez, no fim. */
export function Aparencia({ tema, setTema, cab, setCab }: {
  tema: Tema; setTema: (t: Tema) => void;
  cab: Cabecalho; setCab: (m: Partial<Cabecalho>) => void;
}) {
  const [contorno, setContorno] = useContorno();
  const taxa = useTaxaEscolhida();
  return (
    <SecaoMenu titulo="Personalização" id="aparencia-config">
      <div class="menu-bloco"><EscolhaTema valor={tema} aoEscolher={setTema} /></div>
      <LinhaMenu titulo="Cabeçalho" sub="O que aparece no contexto do topo e se ele fica fixo" empilhar>
        <ItensCabecalho cab={cab} setCab={setCab} />
      </LinhaMenu>
      <LinhaMenu titulo="Contorno" sub="Linha em volta das caixas: cores da bandeira ou laranja papaya" empilhar>
        <div class="chips" role="group" aria-label="Contorno">
          {ESTILOS_CONTORNO.map((e) => (
            <button type="button" key={e.id} class={`chip ${contorno === e.id ? 'ativo' : ''}`} aria-pressed={contorno === e.id}
              onClick={() => setContorno(e.id)}>{e.nome}</button>
          ))}
        </div>
      </LinhaMenu>
      <LinhaMenu titulo="Taxa da tela" sub={resumoTaxa(taxa.escolhida, taxa.info, taxa.nativo)} empilhar>
        <div class="chips" role="group" aria-label="Taxa da tela">
          {TAXAS_ESCOLHA.map((t) => (
            <button type="button" key={t} class={`chip ${taxa.escolhida === t ? 'ativo' : ''}`} aria-pressed={taxa.escolhida === t}
              onClick={() => taxa.escolher(t)}>{t} Hz</button>
          ))}
        </div>
      </LinhaMenu>
    </SecaoMenu>
  );
}
