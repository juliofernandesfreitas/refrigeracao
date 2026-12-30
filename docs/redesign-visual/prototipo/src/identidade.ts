/** Troca de cores e de letra por cima de qualquer proposta. É a base do app com modos e do "Montar a minha". */
import type { Luz } from './base';
declare const PALETAS: Record<string, Record<Luz, Record<string, string>>>;

/** Identidade única proposta para o app com modos: petróleo, cobre e branco frio, com Archivo. */
const REFRI: Record<Luz, Record<string, string>> = {
  claro: { fundo: '#E9F0F3', sup: '#FFFFFF', sup2: '#F3F7F9', tinta: '#0B2129', suave: '#3F5963', linha: '#C2D1D7', verde: '#00665C', faixa: '#62C7B4', baixa: '#0B56C2', alta: '#BE2718', alarme: '#A13A00', acento: '#0B4A5C' },
  escuro: { fundo: '#02090C', sup: '#0B181E', sup2: '#13242B', tinta: '#E8F4F7', suave: '#A0B9C2', linha: '#223841', verde: '#58DCC6', faixa: '#1E8576', baixa: '#73B4FF', alta: '#FF806F', alarme: '#FFB44F', acento: '#7CD0E3' },
};
export const paleta = (id: string, luz: Luz) => (id === 'refri' ? REFRI : PALETAS[id])[luz];
export const LETRAS: Record<string, [string, string, number]> = {
  original: ['Original da peça', '', 100], archivo: ['Archivo', "'Archivo'", 88], saira: ['Saira', "'Saira'", 88], anek: ['Anek Latin', "'Anek Latin'", 94], encode: ['Encode Sans', "'Encode Sans'", 82], instrument: ['Instrument Sans', "'Instrument Sans'", 88], mona: ['Mona Sans', "'Mona Sans'", 86], redhat: ['Red Hat Display', "'Red Hat Display'", 100], geist: ['Geist', "'Geist'", 100],
};
/** Texto sobre um fundo: escolhe preto ou branco pelo contraste. */
const lum = (h: string) => { const x = h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h, c = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const sobre = (h: string) => (contraste(h, '#FFFFFF') >= contraste(h, '#0B1418') ? '#FFFFFF' : '#0B1418');

/** Variáveis das propostas que recebem cada cor comum. O que não está aqui é material do instrumento (latão, esmalte, cobre) e fica. */
export function regras(alvo: string, pal: string | null, letra: string, luz: Luz) {
  let css = '';
  if (pal) { const p = paleta(pal, luz), a = sobre(p.acento);
    const v: Record<string, string> = { ...p, 'acento-t': a, aviso: p.suave, 'ceu1': p.sup, 'ceu2': p.fundo, face: p.sup, grade: `color-mix(in srgb,${p.tinta} 9%,transparent)`, curva: p.tinta, eq: p.linha, tubo: p.suave, cam: p.sup2, par1: p.sup, par2: p.fundo, piso1: p.linha, rot: p.tinta, halo: p.sup, vidro1: p.sup, vidro2: p.sup2, apag: p.linha, risco: p.tinta, nuc: p.sup, alvo: p.verde, cart: p.sup, borda: p.linha, fio: 'transparent', aco1: `color-mix(in srgb,${p.acento} 62%,#04151B)`, aco2: `color-mix(in srgb,${p.acento} 40%,#04151B)`, painel: p.acento, 'painel-t': a, acao: p.acento, acao1: p.acento, acao2: p.acento, 'acao-t': a, lav: p.sup2, luzf: p.sup, cobre: p.acento, et: p.sup, c6: p.sup, c6t: p.tinta, c3: p.baixa, c3t: sobre(p.baixa), c4: p.alta, c4t: sobre(p.alta), c5: p.verde, c5t: sobre(p.verde), c1: p.acento, c1t: a, c2: p.suave, c2t: sobre(p.suave) };
    css += `${alvo} .p.p[data-luz]{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}}${alvo} .p.p{background:var(--fundo)}${alvo} .p.p .e-estr{background:linear-gradient(115deg,#0B2C37,color-mix(in srgb,${p.acento} 55%,#08222B))}${alvo} .p.p .e-parar{background:var(--acento);color:var(--acento-t)}`; }
  const l = LETRAS[letra]; if (l?.[1]) css += `${alvo} .p.p,${alvo} .p.p :is(h2,strong,b,button,svg text){font-family:${l[1]},sans-serif}${alvo} .p.p .stix{font-family:'STIX Two Text',serif}`;
  return css;
}
