/** Desenhos do visor do alicate: símbolo da função e régua com risquinhos, como no CMS061. */
import type { FuncaoAlicate } from '../bluetooth/cms061';
import type { PosicaoFuncao } from '../bluetooth/funcoesAlicate';
import { fmt } from './campos';

/** Símbolo que o alicate mostra ao lado da unidade; nada nas funções sem símbolo. */
export function SimboloFuncao({ funcao }: { funcao: FuncaoAlicate }) {
  const traco = { fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' as const };
  switch (funcao) {
    case 'vac': case 'aac':
      return <svg class="ali-simbolo" viewBox="0 0 44 32" aria-hidden="true"><path {...traco} stroke-width={4} d="M4 19C9 8 16 8 22 16s13 8 18-3" /></svg>;
    case 'vdc': case 'adc':
      return <svg class="ali-simbolo" viewBox="0 0 44 32" aria-hidden="true"><path fill="currentColor" d="M3 10h38v4H3zM3 19h10v4H3zM17 19h10v4H17zM31 19h10v4H31z" /></svg>;
    case 'cap':
      return <svg class="ali-simbolo" viewBox="0 0 44 32" aria-hidden="true"><path {...traco} stroke-width={4} stroke-linecap="butt" d="M2 16h15M27 16h15M17 5v22M27 5v22" /></svg>;
    case 'continuidade':
      return (
        <svg class="ali-simbolo" viewBox="0 0 40 32" aria-hidden="true">
          <circle {...traco} cx="6" cy="16" r="3.5" />
          <path {...traco} d="M14 11.5q3 4.5 0 9M20 8.5q5 7.5 0 15M26 5.5q7 10.500 0 21M32 2.500q9 13.500 0 27" />
        </svg>
      );
    case 'diodo':
      return <svg class="ali-simbolo" viewBox="0 0 48 32" aria-hidden="true"><path {...traco} d="M2 16h44M33 6v20" /><path fill="currentColor" d="M15 6v20l18-10z" /></svg>;
    default: return null;
  }
}

/** Símbolo de cada função nos botões, também com desenho para ohm, frequência e NCV. */
export function SimboloPosicao({ posicao }: { posicao: PosicaoFuncao }) {
  const traco = { fill: 'none', stroke: 'currentColor', 'stroke-width': 3.4, 'stroke-linecap': 'round' as const, 'stroke-linejoin': 'round' as const };
  switch (posicao) {
    case 'mvdc': return <SimboloFuncao funcao="vdc" />;
    case 'mvac': return <SimboloFuncao funcao="vac" />;
    case 'ohm': return <svg class="ali-simbolo" viewBox="0 0 44 32" aria-hidden="true"><path {...traco} d="M9 28h8v-4.500a11.500 11.500 0 1 1 10 0V28h8" /></svg>;
    case 'hz': return <svg class="ali-simbolo" viewBox="0 0 44 32" aria-hidden="true"><path {...traco} d="M3 24h7V8h9v16h9V8h9v16h4" /></svg>;
    case 'ncv': return <svg class="ali-simbolo" viewBox="0 0 44 32" aria-hidden="true"><path fill="currentColor" d="M25 2 14 18h7l-3 12 12-17h-7z" /><path {...traco} d="M8 8q-5 8 0 16M36 8q5 8 0 16" /></svg>;
    default: return <SimboloFuncao funcao={posicao} />;
  }
}

/** Régua do visor: dez risquinhos por parte, barra até o valor e setinha. */
export function ReguaAlicate({ marcas, cheio, estourou }: { marcas: number[]; cheio: number; estourou: boolean }) {
  const partes = marcas.length - 1;
  const x = (i: number) => ((i / (partes * 10)) * 100).toFixed(2);
  const riscos = Array.from({ length: partes * 10 + 1 }, (_, i) => i);
  const linhas = (grande: boolean) => riscos.filter((i) => (i % 10 === 0) === grande).map((i) => `M${x(i)} 0V${grande ? 14 : 8}`).join('');
  return (
    <div class="ali-escala" aria-hidden="true">
      <span class="ali-seta" style={`left:${(cheio * 100).toFixed(1)}%`} />
      <div class="ali-barra"><i style={`transform:scaleX(${cheio.toFixed(3)})`} /></div>
      {estourou && <span class="ali-estouro" />}
      <svg class="ali-riscos" viewBox="0 0 100 14" preserveAspectRatio="none"><path stroke-width="1" d={linhas(false)} /><path stroke-width="2" d={linhas(true)} /></svg>
      <div class="ali-numeros">{marcas.map((m, i) => <span style={`left:${(i / partes) * 100}%`}>{fmt(m, 0)}</span>)}</div>
    </div>
  );
}
