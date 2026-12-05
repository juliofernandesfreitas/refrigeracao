import { useState } from 'preact/hooks';
import { SecaoMenu } from '../comp/Menu';
import { Icone } from '../comp/Icone';
import { BarraAtalhos, type ItemBarra } from '../comp/BarraAtalhos';
import { ATALHOS, COR_MAIS, ESTILOS_BARRA, MAX_ATALHOS, alternarAtalho, atalho, moverAtalho, type Barra } from '../barra';

/** Itens da barra na ordem escolhida, com o "Mais" fixo no fim. */
export function itensDaBarra(barra: Barra, avisoMais = false): ItemBarra[] {
  return [
    ...barra.atalhos.map((id) => { const a = atalho(id); return { id: a.id, nome: a.nome, icone: a.icone, cor: a.cor }; }),
    { id: 'mais', nome: 'Mais', icone: 'mais', cor: COR_MAIS, aviso: avisoMais },
  ];
}

/** Mais › Barra de atalhos: estilo da animação e quais telas ficam na barra de baixo. */
export function EscolhaBarra({ barra, setBarra }: { barra: Barra; setBarra: (m: Partial<Barra>) => void }) {
  const itens = itensDaBarra(barra);
  const [ativoAmostra, setAtivoAmostra] = useState(itens[0].id);
  const ativo = itens.some((x) => x.id === ativoAmostra) ? ativoAmostra : itens[0].id;
  const fora = ATALHOS.filter((a) => !barra.atalhos.includes(a.id));
  const cheia = barra.atalhos.length >= MAX_ATALHOS;

  return (
    <>
      <div class="barra-teste">
        <BarraAtalhos itens={itens} ativo={ativo} estilo={barra.estilo} aoTocar={setAtivoAmostra} amostra />
        <p class="nota ajuda">Toque nos ícones acima para ver a animação.</p>
      </div>

      <SecaoMenu titulo="Estilo" id="barra-estilo">
        <div class="tema-lista" role="radiogroup" aria-label="Estilo da barra">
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
        </div>
      </SecaoMenu>

      <SecaoMenu titulo={`Na barra (${barra.atalhos.length} de ${MAX_ATALHOS})`} id="barra-na">
        {barra.atalhos.map((id, i) => {
          const a = atalho(id);
          return (
            <div class="atalho-linha">
              <span class="menu-item-icone"><Icone nome={a.icone} /></span>
              <span class="menu-item-texto">
                <span class="menu-item-titulo">{a.nome}</span>
                <span class="menu-item-sub">{a.descricao}</span>
              </span>
              <span class="atalho-botoes">
                <button type="button" class="atalho-botao" disabled={i === 0} aria-label={`Passar ${a.nome} para a esquerda`}
                  onClick={() => setBarra({ atalhos: moverAtalho(barra.atalhos, id, -1) })}><Icone nome="esquerda" tamanho={18} /></button>
                <button type="button" class="atalho-botao" disabled={i === barra.atalhos.length - 1} aria-label={`Passar ${a.nome} para a direita`}
                  onClick={() => setBarra({ atalhos: moverAtalho(barra.atalhos, id, 1) })}><Icone nome="direita" tamanho={18} /></button>
                <button type="button" class="atalho-botao tirar" disabled={barra.atalhos.length === 1} aria-label={`Tirar ${a.nome} da barra`}
                  onClick={() => setBarra({ atalhos: alternarAtalho(barra.atalhos, id) })}><Icone nome="fechar" tamanho={18} /></button>
              </span>
            </div>
          );
        })}
        <div class="atalho-linha fixo">
          <span class="menu-item-icone"><Icone nome="mais" /></span>
          <span class="menu-item-texto">
            <span class="menu-item-titulo">Mais</span>
            <span class="menu-item-sub">Fica sempre no fim da barra</span>
          </span>
        </div>
      </SecaoMenu>

      {fora.length > 0 && (
        <SecaoMenu titulo="Pode pôr na barra" id="barra-fora">
          {fora.map((a) => (
            <button type="button" class="atalho-linha atalho-por" disabled={cheia} onClick={() => setBarra({ atalhos: alternarAtalho(barra.atalhos, a.id) })}>
              <span class="menu-item-icone"><Icone nome={a.icone} /></span>
              <span class="menu-item-texto">
                <span class="menu-item-titulo">{a.nome}</span>
                <span class="menu-item-sub">{a.descricao}</span>
              </span>
              <span class="atalho-botao por" aria-hidden="true"><Icone nome="adicionar" tamanho={18} /></span>
            </button>
          ))}
        </SecaoMenu>
      )}
      {cheia && fora.length > 0 && <p class="nota">A barra está cheia ({MAX_ATALHOS} atalhos e o Mais). Tire um para pôr outro.</p>}
    </>
  );
}
