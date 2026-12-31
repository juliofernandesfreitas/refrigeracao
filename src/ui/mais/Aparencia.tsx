import { LUZES, usaCasca, useLuz, type Tema } from '../tema';
import type { Cabecalho } from '../cabecalho';
import { SecaoMenu, LinhaMenu } from '../comp/Menu';
import { EscolhaTema } from '../comp/EscolhaTema';
import { ItensCabecalho } from '../comp/ItensCabecalho';
import { useContorno, ESTILOS_CONTORNO } from '../contorno';
import { IDENTIDADES, MOVIMENTOS, useEscolhas } from '../modos/escolhas';
import { TAXAS_ESCOLHA, resumoTaxa, useTaxaEscolhida } from '../taxaTela';

/** Tema e cabeçalho (os mais usados) primeiro; contorno e taxa da tela, que se ajustam uma vez, no fim. */
export function Aparencia({ tema, setTema, cab, setCab }: {
  tema: Tema; setTema: (t: Tema) => void;
  cab: Cabecalho; setCab: (m: Partial<Cabecalho>) => void;
}) {
  const [contorno, setContorno] = useContorno();
  const taxa = useTaxaEscolhida();
  const [luz, setLuz] = useLuz();
  // O Manifold e os da Central têm claro e escuro no mesmo tema; o cabeçalho e o contorno são dos outros.
  const manifold = usaCasca(tema);
  const [modos, escolher] = useEscolhas();
  return (
    <SecaoMenu titulo="Personalização" id="aparencia-config">
      <div class="menu-bloco"><EscolhaTema valor={tema} aoEscolher={setTema} /></div>
      {tema === 'modos' && (
        <LinhaMenu titulo="Identidade dos modos" sub="Unificada: mesma letra e mesmas cores de medida, com uma cor viva por modo. De cada modo: cores e letra próprias" empilhar>
          <div class="chips" role="group" aria-label="Identidade dos modos">
            {IDENTIDADES.map((i) => (
              <button type="button" key={i.id} class={`chip ${modos.identidade === i.id ? 'ativo' : ''}`} aria-pressed={modos.identidade === i.id} onClick={() => escolher({ identidade: i.id })}>{i.nome}</button>
            ))}
          </div>
        </LinhaMenu>
      )}
      {tema === 'modos' && (
        <LinhaMenu titulo="Animação das ilustrações" sub="Econômica: ventiladores e bolhas descansam 6 s depois do último toque. A leitura não para" empilhar>
          <div class="chips" role="group" aria-label="Animação das ilustrações">
            {MOVIMENTOS.map((i) => (
              <button type="button" key={i.id} class={`chip ${modos.movimento === i.id ? 'ativo' : ''}`} aria-pressed={modos.movimento === i.id} onClick={() => escolher({ movimento: i.id })}>{i.nome}</button>
            ))}
          </div>
        </LinhaMenu>
      )}
      {manifold && (
        <LinhaMenu titulo="Claro ou escuro" sub="No automático, segue o celular" empilhar>
          <div class="chips" role="group" aria-label="Claro ou escuro">
            {LUZES.map((l) => (
              <button type="button" key={l.id} class={`chip ${luz === l.id ? 'ativo' : ''}`} aria-pressed={luz === l.id} onClick={() => setLuz(l.id)}>{l.nome}</button>
            ))}
          </div>
        </LinhaMenu>
      )}
      {!manifold && <LinhaMenu titulo="Cabeçalho" sub="O que aparece no contexto do topo e se ele fica fixo" empilhar>
        <ItensCabecalho cab={cab} setCab={setCab} />
      </LinhaMenu>}
      {!manifold && <LinhaMenu titulo="Contorno" sub="Linha em volta das caixas: cores da bandeira ou laranja papaya" empilhar>
        <div class="chips" role="group" aria-label="Contorno">
          {ESTILOS_CONTORNO.map((e) => (
            <button type="button" key={e.id} class={`chip ${contorno === e.id ? 'ativo' : ''}`} aria-pressed={contorno === e.id}
              onClick={() => setContorno(e.id)}>{e.nome}</button>
          ))}
        </div>
      </LinhaMenu>}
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
