/**
 * Botija de fluido refrigerante desenhada no app: cor da norma, nome escrito no corpo e faixa vermelha
 * no ombro quando é inflamável. Só formas e degradês (sem blur), para a lista rolar a 120 Hz.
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

const CORPO = 'M10 62C10 45 28 35 60 35s50 10 50 27v52c0 11-14 18-50 18s-50-7-50-18Z';

/** Degradês e recorte usados por todas as botijas da tela: entram uma vez só, em vez de um por item. */
export function DefsBotija() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {/* Volume do cilindro: escurece só as bordas, o meio fica na cor exata para o nome se ler bem. */}
        <linearGradient id="botija-volume" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity="0.34" />
          <stop offset="0.1" stop-color="#000" stop-opacity="0.06" />
          <stop offset="0.16" stop-color="#FFF" stop-opacity="0.3" />
          <stop offset="0.26" stop-color="#FFF" stop-opacity="0" />
          <stop offset="0.8" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.42" />
        </linearGradient>
        <linearGradient id="botija-latao" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#9A7426" />
          <stop offset="0.4" stop-color="#EBCB78" />
          <stop offset="1" stop-color="#84601A" />
        </linearGradient>
        <clipPath id="botija-corpo"><path d={CORPO} /></clipPath>
      </defs>
    </svg>
  );
}

/** Precisa de um DefsBotija na mesma tela. */
export function Botija({ f }: { f: Fluido }) {
  const cor = (corDaBotija(f.id) ?? COR_UNICA).hex;
  const tinta = tintaSobre(cor);
  const { base, linha2 } = textoDaBotija(f);
  return (
    <svg class="botija" viewBox="0 0 120 138" aria-hidden="true">
      <ellipse class="ilu-sombra" cx="60" cy="131" rx="50" ry="5" />
      {/* Alça de chapa, na cor da botija, com a válvula no meio. */}
      <path d="M28 44V18q0-8 8-8h48q8 0 8 8v26" fill="none" stroke={cor} stroke-width="8" />
      <path d="M28 44V18q0-8 8-8h48q8 0 8 8v26" fill="none" stroke="#000" stroke-opacity="0.24" stroke-width="8" />
      <path class="botija-contorno" d="M24 42V18q0-12 12-12h48q12 0 12 12v24M32 40V18q0-4 4-4h48q4 0 4 4v22" />
      <rect x="54" y="24" width="12" height="14" fill="url(#botija-latao)" />
      <rect x="65" y="27" width="12" height="6" rx="1.5" fill="url(#botija-latao)" />
      <rect x="48" y="18" width="24" height="7" rx="3" fill="#2B3138" />
      <path d={CORPO} fill={cor} />
      {inflamavel(f) && (
        <g clip-path="url(#botija-corpo)">
          <path d="M0 57Q60 41 120 57" fill="none" stroke="#FFF" stroke-width="14" />
          <path d="M0 57Q60 41 120 57" fill="none" stroke={VERMELHO_INFLAMAVEL} stroke-width="10" />
        </g>
      )}
      <path class="botija-contorno" d={CORPO} style={{ fill: 'url(#botija-volume)' }} />
      <text class="botija-nome" x="60" y={linha2 ? 92 : 98} font-size={letraDaBotija(base)} fill={tinta}>{base}</text>
      {linha2 && <text class="botija-classe" x="60" y="113" fill={tinta}>{linha2}</text>}
    </svg>
  );
}
