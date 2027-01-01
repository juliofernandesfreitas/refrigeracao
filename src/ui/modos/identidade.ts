/**
 * As duas identidades do tema Modos. Unificada: mesma letra, mesmos neutros e as mesmas cores de medida, com uma cor viva por modo.
 * De cada modo: cada módulo fica com as cores e a letra dele (as dos próprios estilos), e aqui só entram as cores das telas comuns.
 */
import type { IdModo } from './escolhas';

export type Luz = 'claro' | 'escuro';
/** Base comum do app com modos: neutros frios, baixa azul, alta vermelha, dentro verde e fora da faixa sempre igual. */
const BASE: Record<Luz, Record<string, string>> = {
  claro: { fundo: '#EAF1F6', sup: '#FFFFFF', sup2: '#F3F8FB', tinta: '#0A1B2A', suave: '#3E5466', linha: '#BFD0DC', verde: '#00705A', faixa: '#2CC79B', baixa: '#0A5CE0', alta: '#CF2118', alarme: '#A3123F' },
  escuro: { fundo: '#03080E', sup: '#0C1722', sup2: '#142331', tinta: '#EAF4FB', suave: '#A3B8C7', linha: '#243746', verde: '#35E0B8', faixa: '#12936F', baixa: '#5CB0FF', alta: '#FF6F5E', alarme: '#FFB93B' },
};
/** Cor viva de cada modo sobre a base comum. */
const viva = (claro: string, escuro: string) => ({ claro: { ...BASE.claro, acento: claro }, escuro: { ...BASE.escuro, acento: escuro } });
export const VIVA: Record<IdModo, Record<Luz, Record<string, string>>> = {
  inst: viva('#00805A', '#2EE6A0'), sup: viva('#007A9C', '#32D3FF'), aten: viva('#B8420C', '#FF9A5C'), eng: viva('#5B2FE0', '#A995FF'),
  foco: viva('#C0106A', '#FF86BC'),
};
/** Texto sobre um fundo: escolhe preto ou branco pelo contraste. */
const lum = (h: string) => { const x = h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h, c = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const sobre = (h: string) => (contraste(h, '#FFFFFF') >= contraste(h, '#0B1418') ? '#FFFFFF' : '#0B1418');

/** Variáveis dos módulos que recebem cada cor comum. O que não está aqui é material do instrumento (latão, esmalte, cobre) e fica. */
export function regrasDaIdentidade(modo: IdModo, luz: Luz): string {
  const p = VIVA[modo][luz], a = sobre(p.acento), alvo = '.qt-uni';
  const v: Record<string, string> = { ...p, 'acento-t': a, aviso: p.suave, 'ceu1': p.sup, 'ceu2': p.fundo, face: p.sup, grade: `color-mix(in srgb,${p.tinta} 9%,transparent)`, curva: p.tinta, eq: p.linha, tubo: p.suave, cam: p.sup2, par1: p.sup, par2: p.fundo, piso1: p.linha, rot: p.tinta, halo: p.sup, vidro1: p.sup, vidro2: p.sup2, apag: p.linha, risco: p.tinta, nuc: p.sup, alvo: p.verde, cart: p.sup, borda: p.linha, fio: 'transparent', aco1: `color-mix(in srgb,${p.acento} 62%,#04151B)`, aco2: `color-mix(in srgb,${p.acento} 40%,#04151B)`, painel: p.acento, 'painel-t': a, acao: p.acento, acao1: p.acento, acao2: p.acento, 'acao-t': a, lav: p.sup2, luzf: p.sup, cobre: p.acento, et: p.sup, c6: p.sup, c6t: p.tinta, c3: p.baixa, c3t: sobre(p.baixa), c4: p.alta, c4t: sobre(p.alta), c5: p.verde, c5t: sobre(p.verde), c1: p.acento, c1t: a, c2: p.suave, c2t: sobre(p.suave) };
  return `${alvo} .p.p[data-luz]{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}}${alvo} .p.p{background:var(--fundo)}${alvo} .p.p .e-estr{background:linear-gradient(115deg,#0B2C37,color-mix(in srgb,${p.acento} 55%,#08222B))}${alvo} .p.p .e-parar{background:var(--acento);color:var(--acento-t)}`
    + `${alvo} .p.p,${alvo} .p.p :is(h2,strong,b,button,svg text){font-family:'Archivo',sans-serif}`;
}
