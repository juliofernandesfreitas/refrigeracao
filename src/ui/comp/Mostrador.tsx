import type { Estado } from '../../core/diagnostico';
import type { Faixa } from '../../core/perfis';
import { fmt } from '../campos';
import { CENTRO, caminhoArco, escalaMostrador, fracao, pontoArco } from '../mostrador';
import { TEXTO_ESTADO } from './EtiquetaEstado';

interface Props {
  rotulo: string;
  valor: number | null;
  unidade: string;
  faixa: Faixa | null;
  estado: Estado | null;
  /** 'compacto' na barra de resultado; 'grande' no resultado completo. */
  tamanho?: 'compacto' | 'grande';
  /** Texto curto sobre a faixa (ex.: "faixa 5 a 12"). */
  legenda?: string;
}

/** Mostrador de ponteiro, como um manômetro: arco com a faixa normal em verde e o ponteiro no valor medido. */
export function Mostrador({ rotulo, valor, unidade, faixa, estado, tamanho = 'compacto', legenda }: Props) {
  const escala = escalaMostrador(faixa, valor);
  const fValor = valor === null ? 0 : fracao(valor, escala);
  const ponta = pontoArco(fValor, 36);
  const faixaArco = faixa ? caminhoArco(fracao(faixa[0], escala), fracao(faixa[1], escala)) : null;
  const descricao = `${rotulo}: ${fmt(valor)} ${unidade}${estado ? `, ${TEXTO_ESTADO[estado].palavra}` : ''}${faixa ? `, faixa de ${fmt(faixa[0])} a ${fmt(faixa[1])}` : ''}`;
  return (
    <div class={`mostrador mostrador-${tamanho}`} role="group" aria-label={descricao}>
      <svg class="mostrador-arco" viewBox="10 4 100 58" aria-hidden="true">
        <path d={caminhoArco(0, 1)} class="mostrador-trilho" />
        {faixaArco && <path d={faixaArco} class="mostrador-faixa" />}
        {valor !== null && <line x1={CENTRO.x} y1={CENTRO.y} x2={ponta.x.toFixed(2)} y2={ponta.y.toFixed(2)} class="mostrador-ponteiro" />}
        <circle cx={CENTRO.x} cy={CENTRO.y} r="6" class="mostrador-eixo" />
      </svg>
      <div class="mostrador-texto">
        <span class="mostrador-rotulo">{rotulo}</span>
        <span class="mostrador-valor">{fmt(valor)}<small> {unidade}</small></span>
        {estado && <span class={`mostrador-estado estado-${estado}`}>{TEXTO_ESTADO[estado].simbolo} {TEXTO_ESTADO[estado].palavra}</span>}
        {legenda && <span class="mostrador-legenda">{legenda}</span>}
      </div>
    </div>
  );
}
