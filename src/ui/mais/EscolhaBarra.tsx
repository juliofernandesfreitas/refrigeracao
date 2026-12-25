import { useState } from 'preact/hooks';
import { SecaoMenu } from '../comp/Menu';
import { BarraAtalhos, type ItemBarra } from '../comp/BarraAtalhos';
import { ABAS, ESTILOS_BARRA, type Barra } from '../barra';

/** As cinco abas da barra de baixo; o ponto vermelho (se houver) fica em Ajustes. */
export function itensDaBarra(avisoAjustes = false): ItemBarra[] {
  return ABAS.map((a) => ({ id: a.id, nome: a.nome, icone: a.icone, cor: a.cor, aviso: a.id === 'ajustes' && avisoAjustes }));
}

/** Ajustes › Estilo da barra de baixo: só o visual da animação (as cinco abas são fixas). */
export function EscolhaBarra({ barra, setBarra }: { barra: Barra; setBarra: (m: Partial<Barra>) => void }) {
  const itens = itensDaBarra();
  const [ativoAmostra, setAtivoAmostra] = useState(itens[0].id);

  return (
    <>
      <div class="barra-teste">
        <BarraAtalhos itens={itens} ativo={ativoAmostra} estilo={barra.estilo} aoTocar={setAtivoAmostra} amostra />
        <p class="nota ajuda">Toque nos ícones acima para ver a animação.</p>
      </div>

      <SecaoMenu titulo="Estilo" id="barra-estilo">
        <div class="menu-bloco"><div class="tema-lista" role="radiogroup" aria-label="Estilo da barra">
          {ESTILOS_BARRA.map((e) => (
            <button type="button" role="radio" aria-checked={barra.estilo === e.id} class={`tema-opcao${barra.estilo === e.id ? ' ativo' : ''}`}
              onClick={() => setBarra({ estilo: e.id })}>
              <span class={`barra-mini barra-mini-${e.id}`} aria-hidden="true"><span /></span>
              <span class="menu-item-texto">
                <span class="menu-item-titulo">{e.nome}</span>
                <span class="menu-item-sub">{e.descricao}</span>
              </span>
              <span class="tema-marca" aria-hidden="true" />
            </button>
          ))}
        </div></div>
      </SecaoMenu>
      <p class="nota">A barra tem cinco abas fixas: Diagnóstico, Consulta, Aparelhos, Serviço e Ajustes.</p>
    </>
  );
}
