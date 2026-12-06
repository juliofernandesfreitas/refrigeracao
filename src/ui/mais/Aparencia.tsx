import type { Tema } from '../tema';
import type { Cabecalho } from '../cabecalho';
import { ESTILOS_BARRA, atalho, type Barra } from '../barra';
import { SecaoMenu, ItemMenu, LinhaMenu } from '../comp/Menu';
import { EscolhaTema } from '../comp/EscolhaTema';
import { ItensCabecalho } from '../comp/ItensCabecalho';
import { Chave } from '../comp/Chave';
import { useContorno } from '../contorno';

export function Aparencia({ barra, tema, setTema, cab, setCab, abrirBarra }: {
  barra: Barra; tema: Tema; setTema: (t: Tema) => void;
  cab: Cabecalho; setCab: (m: Partial<Cabecalho>) => void; abrirBarra: () => void;
}) {
  const [contorno, setContorno] = useContorno();
  return (
    <SecaoMenu titulo="Personalização" id="aparencia-config">
      <div class="menu-bloco"><EscolhaTema valor={tema} aoEscolher={setTema} /></div>
      <LinhaMenu titulo="Contorno verde e amarelo" sub="Linha nas cores da bandeira em volta das caixas">
        <Chave ligada={contorno} rotulo="Contorno verde e amarelo" aoMudar={setContorno} />
      </LinhaMenu>
      <ItemMenu icone="barra" titulo="Barra de atalhos"
        sub={`${ESTILOS_BARRA.find((e) => e.id === barra.estilo)?.nome} · ${barra.atalhos.map((id) => atalho(id).nome).join(', ')}`}
        aoTocar={abrirBarra} />
      <LinhaMenu titulo="Cabeçalho" sub="O que aparece no topo das telas" empilhar>
        <ItensCabecalho cab={cab} setCab={setCab} />
      </LinhaMenu>
    </SecaoMenu>
  );
}
