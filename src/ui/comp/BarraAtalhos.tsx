import { Icone, type NomeIcone } from './Icone';
import type { EstiloBarra } from '../barra';

export interface ItemBarra {
  id: string;
  nome: string;
  icone: NomeIcone;
  /** Cor própria do atalho (usada no estilo Flutuante). */
  cor?: string;
  /** Ponto vermelho de "novo" no ícone. */
  aviso?: boolean;
}

interface Props {
  itens: readonly ItemBarra[];
  ativo: string;
  estilo: EstiloBarra;
  aoTocar: (id: string) => void;
  /** Amostra parada dentro da tela (Ajustes › Estilo da barra de baixo), em vez de presa no rodapé. */
  amostra?: boolean;
}

/**
 * Barra de baixo com o indicador animado do estilo escolhido.
 * O indicador é uma peça só que desliza até o atalho ativo (posição em --i, de --n lugares);
 * o desenho de cada estilo fica no CSS (estilo/barra.css).
 */
export function BarraAtalhos({ itens, ativo, estilo, aoTocar, amostra }: Props) {
  const i = Math.max(0, itens.findIndex((x) => x.id === ativo));
  const atual = itens[i];
  return (
    <nav class={`barra barra-${estilo}${itens.length >= 5 ? ' barra-cheia' : ''}${amostra ? ' barra-amostra' : ' nav-inferior'}`}
      aria-label={amostra ? 'Amostra da barra' : 'Telas'} style={`--n:${itens.length};--i:${i}`}>
      {(estilo === 'lampada' || estilo === 'bolha') && (
        <span class="barra-indicador" aria-hidden="true">
          {/* A chave reinicia a animação de "pular" a cada troca de atalho. */}
          <span class="barra-luz" key={ativo}>
            {estilo === 'bolha' && atual && <span class="barra-bolha-icone"><Icone nome={atual.icone} tamanho={22} /></span>}
          </span>
        </span>
      )}
      {itens.map((a) => (
        <button type="button" class={ativo === a.id ? 'ativa' : ''} aria-current={ativo === a.id ? 'page' : undefined}
          style={a.cor ? `--cor-item:${a.cor}` : undefined} onClick={() => aoTocar(a.id)}>
          <span class="nav-icone" key={ativo === a.id ? `${a.id}-on` : a.id}>
            <Icone nome={a.icone} />
            {a.aviso && <span class="nav-ponto" aria-label="Novidade não vista" />}
          </span>
          <span class="nav-nome">{a.nome}</span>
        </button>
      ))}
    </nav>
  );
}
