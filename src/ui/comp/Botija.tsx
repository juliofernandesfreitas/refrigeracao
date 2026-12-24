/**
 * Botija de fluido refrigerante desenhada no app, no formato da descartável de 13,6 kg (30 lb, DOT-39):
 * 241 mm de diâmetro por 417 mm de altura, duas alças abertas para fora, válvula com borboleta no meio,
 * solda na cintura e fundo arredondado com três apoios. Cor da norma, nome escrito no corpo e faixa
 * vermelha no ombro quando é inflamável. Só formas e degradês (sem blur), para a lista rolar a 120 Hz.
 */
import { COR_UNICA, VERMELHO_INFLAMAVEL, corDaBotija, inflamavel, tintaSobre } from '../../core/botijas';
import type { Fluido } from '../../core/saturacao';

/** Separa o número do nome por extenso: "R-290 (propano)" → "R-290" e "propano"; "R-1234ze(E)" fica inteiro. */
export function partesDoRotulo(rotulo: string): { numero: string; nome: string | null } {
  const m = rotulo.match(/^(\S+) \((.+)\)$/);
  return m ? { numero: m[1], nome: m[2] } : { numero: rotulo, nome: null };
}

/** O que vai escrito no corpo: o número grande e, embaixo, o isômero ou a composição e a classe de segurança. */
export function textoDaBotija(f: Pick<Fluido, 'rotulo' | 'classe'>): { base: string; linha2: string } {
  const { numero, nome } = partesDoRotulo(f.rotulo);
  // O isômero desce para a segunda linha para o número ficar grande: "R-1234ze" / "(E) A2L".
  const [, base, isomero] = numero.match(/^([^(]+)(\(.+\))?$/)!;
  // Composição ("50/50") também identifica o fluido; nome por extenso fica só no texto do cartão.
  const extra = isomero ?? (nome && /\d/.test(nome) ? nome : '');
  return { base, linha2: `${extra} ${f.classe.startsWith('sem') ? '' : f.classe}`.trim() };
}

/** Tamanho da letra para o nome caber no corpo (84 unidades de largura útil), do R-22 ao R-1234ze. */
export function letraDaBotija(texto: string): number {
  return Math.min(28, Math.floor(84 / (texto.length * 0.6)));
}

const CORPO = 'M60 38C79 38 94 42 102 51c4 5 6 11 6 19v67c0 14-8 21-20 25-9 4-19 6-28 6s-19-2-28-6c-12-4-20-11-20-25V70c0-8 2-14 6-19C26 42 41 38 60 38Z';
const ALCA = 'M31 51c6-4 9-9 9-16 0-9-3-16-9-22-4-3-2-9 3-9 10 2 18 11 20 23 1 8 0 12 2 16-5 5-16 9-25 8Z';
/** Dobra de reforço no meio da alça. */
const VINCO = 'M36 8c7 4 11 12 11 22 0 8-2 13-6 17';
/** Três ressaltos baixos estampados no fundo. */
const APOIOS = 'M33 156l17 9q-2 8-7 8-5 0-7-5ZM87 156l-17 9q2 8 7 8 5 0 7-5ZM48 164h24q-3 11-8 11h-8q-5 0-8-11Z';

/** Degradês e recorte usados por todas as botijas da tela: entram uma vez só, em vez de um por item. */
export function DefsBotija() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {/* Volume do cilindro: escurece só as bordas, o meio fica na cor exata para o nome se ler bem. */}
        <linearGradient id="botija-volume" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity="0.3" />
          <stop offset="0.07" stop-color="#000" stop-opacity="0.08" />
          <stop offset="0.13" stop-color="#FFF" stop-opacity="0.38" />
          <stop offset="0.22" stop-color="#FFF" stop-opacity="0" />
          <stop offset="0.8" stop-color="#000" stop-opacity="0" />
          <stop offset="0.93" stop-color="#000" stop-opacity="0.24" />
          <stop offset="1" stop-color="#000" stop-opacity="0.4" />
        </linearGradient>
        {/* Luz de cima no ombro e sombra no fundo arredondado. */}
        <linearGradient id="botija-altura" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFF" stop-opacity="0.38" />
          <stop offset="0.2" stop-color="#FFF" stop-opacity="0" />
          <stop offset="0.76" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.42" />
        </linearGradient>
        <linearGradient id="botija-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#6E6A62" />
          <stop offset="0.4" stop-color="#E4DFD3" />
          <stop offset="1" stop-color="#5C5850" />
        </linearGradient>
        <linearGradient id="botija-alca" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity="0.3" />
          <stop offset="0.55" stop-color="#FFF" stop-opacity="0.3" />
          <stop offset="1" stop-color="#000" stop-opacity="0.22" />
        </linearGradient>
        <clipPath id="botija-corpo"><path d={CORPO} /></clipPath>
      </defs>
    </svg>
  );
}

function Alca({ cor, espelho }: { cor: string; espelho?: boolean }) {
  return (
    <g transform={espelho ? 'matrix(-1 0 0 1 120 0)' : undefined}>
      <path d={ALCA} fill={cor} />
      <path class="botija-contorno" d={ALCA} style={{ fill: 'url(#botija-alca)' }} />
      <path d={VINCO} fill="none" stroke="#000" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round" />
    </g>
  );
}

/** Precisa de um DefsBotija na mesma tela. */
export function Botija({ f }: { f: Fluido }) {
  const cor = (corDaBotija(f.id) ?? COR_UNICA).hex;
  const tinta = tintaSobre(cor);
  const { base, linha2 } = textoDaBotija(f);
  return (
    <svg class="botija" viewBox="7 2 106 176" aria-hidden="true">
      <ellipse class="ilu-sombra" cx="60" cy="172" rx="42" ry="4.5" />
      {/* Os três apoios estampados no fundo. */}
      <path d={APOIOS} fill={cor} />
      <path d={APOIOS} fill="#000" fill-opacity="0.42" />
      {/* Válvula: corpo com a saída de lado e a borboleta em cima. */}
      <path d="M55.5 40V21q0-2 2-2h5q2 0 2 2v19Z" fill="url(#botija-metal)" />
      <circle cx="60" cy="29" r="3" fill="#3A3732" /><circle cx="60" cy="29" r="1.5" fill="#8B867B" />
      <rect x="58.5" y="13" width="3" height="7" fill="url(#botija-metal)" />
      <path d="M50 8.500q0-1.5 1.5-1.500h17q1.5 0 1.5 1.500v3q0 1.5-1.5 1.500H64l-1 2.500h-6L56 13h-4.500q-1.5 0-1.5-1.500Z" fill="#1F8F7E" />
      <path d="M50 8.500q0-1.5 1.5-1.500h17q1.5 0 1.5 1.500V9H50Z" fill="#FFF" fill-opacity="0.35" />
      <path d={CORPO} fill={cor} />
      {inflamavel(f) && (
        <g clip-path="url(#botija-corpo)">
          <path d="M6 66Q60 51 114 66" fill="none" stroke="#FFF" stroke-width="13" />
          <path d="M6 66Q60 51 114 66" fill="none" stroke={VERMELHO_INFLAMAVEL} stroke-width="10" />
        </g>
      )}
      <path d={CORPO} fill="url(#botija-altura)" />
      <path class="botija-contorno" d={CORPO} style={{ fill: 'url(#botija-volume)' }} />
      {/* Solda da cintura, que junta as duas metades. */}
      <path d="M12 106q48 5 96 0" fill="none" stroke="#000" stroke-opacity="0.32" stroke-width="1.3" />
      <path d="M12 107.500q48 5 96 0" fill="none" stroke="#FFF" stroke-opacity="0.45" stroke-width="1.3" />
      <Alca cor={cor} /><Alca cor={cor} espelho />
      <text class="botija-nome" x="60" y="98" font-size={letraDaBotija(base)} fill={tinta}>{base}</text>
      {linha2 && <text class="botija-classe" x="60" y="128" fill={tinta}>{linha2}</text>}
    </svg>
  );
}
