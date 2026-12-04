import type { Expansao } from '../../core/perfis';
import type { Componente } from '../ciclo';
import { nomeExpansao } from '../ciclo';

interface Props {
  expansao: Expansao;
  /** Componentes suspeitos, marcados em vermelho. */
  suspeitos: Componente[];
  /** Valores medidos escritos no desenho (já formatados). */
  valores?: { evaporacao?: string; condensacao?: string; sa?: string; sr?: string };
  descricao: string;
}

/**
 * Ciclo frigorífico animado: compressor → condensador → filtro → expansão → evaporador.
 * Linhas do lado de alta em vermelho e de baixa em azul (como as mangueiras); o fluido corre pelas linhas.
 * A peça suspeita fica preenchida de vermelho, com um "!".
 */
export function CicloFrigorifico({ expansao, suspeitos, valores = {}, descricao }: Props) {
  const s = (c: Componente) => (suspeitos.includes(c) ? ' suspeito' : '');
  const marca = (c: Componente, x: number, y: number) => suspeitos.includes(c) && (
    <g class="marca-suspeito" transform={`translate(${x} ${y})`}>
      <circle r="11" class="marca-halo" />
      <circle r="9" class="marca-fundo" />
      <text y="4" class="marca-texto">!</text>
    </g>
  );
  const circuito = suspeitos.includes('circuito') ? ' suspeito' : '';
  const capilar = expansao === 'capilar';
  return (
    <svg class="ciclo" viewBox="0 0 360 270" role="img" aria-label={descricao}>
      {/* Linhas (com o fluido correndo) */}
      <g class={`ciclo-linhas${circuito}`}>
        <path class="linha alta" d="M300 122 V44 H252" />
        <path class="linha alta" d="M108 44 H60 V70" />
        <path class="linha alta" d="M60 96 V128" />
        <path class="linha baixa" d="M60 172 V218 H108" />
        <path class="linha baixa" d="M252 218 H300 V178" />
        <path class="fluxo alta" d="M300 122 V44 H252" />
        <path class="fluxo alta" d="M108 44 H60 V70" />
        <path class="fluxo alta" d="M60 96 V128" />
        <path class="fluxo baixa" d="M60 172 V218 H108" />
        <path class="fluxo baixa" d="M252 218 H300 V178" />
      </g>

      {/* Condensador */}
      <g class={`ciclo-peca${s('condensador')}`}>
        <rect x="108" y="22" width="144" height="44" rx="8" class="peca-corpo alta" />
        <path class="serpentina" d="M120 34 H240 M120 44 H240 M120 54 H240" />
        <text x="180" y="14" class="ciclo-rotulo">Condensador</text>
        {valores.condensacao && <text x="186" y="84" class="ciclo-valor inicio">{valores.condensacao}</text>}
      </g>

      {/* Filtro secador */}
      <g class={`ciclo-peca${s('filtro')}`}>
        <rect x="50" y="70" width="20" height="26" rx="6" class="peca-corpo alta" />
        <text x="78" y="88" class="ciclo-rotulo inicio">Filtro secador</text>
      </g>

      {/* Dispositivo de expansão: capilar (espiral) ou válvula (gravata) */}
      <g class={`ciclo-peca${s('expansao')}`}>
        {capilar
          ? <path class="peca-corpo capilar" d="M60 128 c14 4 14 10 0 11 c-14 1 -14 7 0 11 c14 4 14 10 0 11 c-8 1 -8 6 0 11" />
          : <>
              <path class="peca-corpo valvula" d="M46 136 L74 164 L74 136 L46 164 Z" />
              <circle cx="60" cy="150" r="3.5" class="peca-ponto" />
              {expansao === 'vet' && <path class="bulbo" d="M74 150 H92 V196" />}
            </>}
        <text x={capilar ? 82 : 100} y="154" class="ciclo-rotulo inicio">{nomeExpansao(expansao)}</text>
      </g>

      {/* Evaporador */}
      <g class={`ciclo-peca${s('evaporador')}`}>
        <rect x="108" y="196" width="144" height="44" rx="8" class="peca-corpo baixa" />
        <path class="serpentina" d="M120 208 H240 M120 218 H240 M120 228 H240" />
        <text x="180" y="260" class="ciclo-rotulo">Evaporador</text>
        {valores.evaporacao && <text x="180" y="188" class="ciclo-valor">{valores.evaporacao}</text>}
      </g>

      {/* Compressor */}
      <g class={`ciclo-peca${s('compressor')}`}>
        <circle cx="300" cy="150" r="27" class="peca-corpo compressor" />
        <path class="compressor-seta" d="M290 160 L300 140 L310 160" />
        <text x="266" y="154" class="ciclo-rotulo fim">Compressor</text>
      </g>

      {marca('condensador', 252, 22)}
      {marca('filtro', 74, 68)}
      {marca('expansao', capilar ? 76 : 80, 130)}
      {marca('evaporador', 252, 196)}
      {marca('compressor', 322, 126)}
      {marca('circuito', 180, 134)}
      {valores.sr && <text x="60" y="34" class="ciclo-valor inicio-linha">{valores.sr}</text>}
      {valores.sa && <text x="306" y="234" class="ciclo-valor inicio">{valores.sa}</text>}
    </svg>
  );
}
