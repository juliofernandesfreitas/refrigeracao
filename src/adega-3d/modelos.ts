/** Os dez modelos de adega do simulador 3D: nome, medidas de partida, limites e o que é vidro em cada um. Aprovados pelo Júlio em 2027-01-01. */
import type { IdSuperficie, SuperficieForm } from '../ui/cargaAdega';

export interface Medidas { c: number; l: number; a: number }
export type IdModelo = 'classica' | 'moderna' | 'divisoria' | 'escada' | 'embutida' | 'porao' | 'industrial' | 'canto' | 'despensa' | 'gourmet';
export interface ModeloAdega3D {
  nome: string; texto: string;
  /** Medidas internas de partida (m). */
  med: Medidas; limites: Record<keyof Medidas, [number, number]>;
  /** Parede a mais à direita, da casa, até a parede de fora (m). Só desenho. */
  extra: number;
  /** Altura média para o volume (m), quando o teto não é reto. */
  alturaMedia?: (m: Medidas) => number;
  /** O que muda em cada superfície em relação ao padrão do app (painel de PUR de 75 mm). */
  superficies: (m: Medidas) => Partial<Record<IdSuperficie, Partial<SuperficieForm>>>;
}
/** Número no formato dos campos do app. */
const t = (v: number) => String(Math.round(v * 1000) / 1000).replace('.', ',');
const ALV = { construcao: 'alvenaria' } as const, VIDRO = { vidroTodo: true } as const;
const todas = (s: Partial<SuperficieForm>) => ({ frente: s, fundo: s, esquerda: s, direita: s });
const QUARTO: ModeloAdega3D['limites'] = { c: [1.6, 6], l: [1.2, 4], a: [2.1, 3.2] };

/** Altura do vão embaixo da escada: 0,30 m na ponta baixa até a altura cheia na outra. */
export const PONTA_ESCADA = 0.3;
/** Abóbada do porão: onde o arco começa (m do chão). */
export const inicioArco = (m: Medidas) => Math.min(1.2, Math.max(0.7, m.a - m.c / 2));
const metadeElipse = (rx: number, ry: number) => (Math.PI / 2) * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))); // Ramanujan

export const MODELOS_3D: Record<IdModelo, ModeloAdega3D> = {
  classica: { nome: 'Clássica', texto: 'Tijolo à vista, nichos de madeira e porta em arco.', med: { c: 3.4, l: 2.2, a: 2.5 }, limites: QUARTO, extra: 0,
    superficies: () => ({ ...todas(ALV), frente: { ...ALV, vidroM2: '0,8' } }) },
  moderna: { nome: 'Moderna de vidro', texto: 'Frente toda de vidro, garrafas com o rótulo à mostra e LED.', med: { c: 3.4, l: 2.2, a: 2.5 }, limites: QUARTO, extra: 0,
    superficies: () => ({ frente: VIDRO }) },
  divisoria: { nome: 'Divisória de salas', texto: 'Vidro dos dois lados, entre a sala de estar e a de jantar.', med: { c: 3.4, l: 0.7, a: 2.2 }, limites: { c: [1.6, 6], l: [0.6, 1.5], a: [2, 3] }, extra: 0,
    superficies: () => ({ frente: VIDRO, fundo: VIDRO, esquerda: VIDRO }) },
  escada: { nome: 'Embaixo da escada', texto: 'Aproveita o vão da escada, com o vidro acompanhando os degraus.', med: { c: 3.6, l: 1.1, a: 2.5 }, limites: { c: [2.2, 5], l: [0.8, 1.6], a: [2.2, 3.2] }, extra: 0,
    alturaMedia: (m) => (m.a + PONTA_ESCADA) / 2,
    superficies: (m) => { const v = t((m.c * (m.a + PONTA_ESCADA)) / 2); return { frente: { area: v, vidroTodo: true }, fundo: { area: v }, esquerda: { area: t(PONTA_ESCADA * m.l) }, direita: { area: t(m.a * m.l) }, teto: { area: t(Math.hypot(m.c, m.a - PONTA_ESCADA) * m.l) } }; } },
  embutida: { nome: 'Embutida na parede', texto: 'Um vão raso na parede da sala, com portas de vidro. A evaporadora fica atrás da grade.', med: { c: 3, l: 0.55, a: 2.5 }, limites: { c: [1.4, 5], l: [0.5, 1], a: [2.2, 3] }, extra: 0.5,
    superficies: (m) => ({ frente: { vidroM2: t(m.c * (m.a - 0.37)) } }) },
  porao: { nome: 'Porão da casa', texto: 'Pedra, teto em abóbada, barris e grade de ferro com vidro atrás.', med: { c: 3.4, l: 2.2, a: 2.65 }, limites: { c: [2.4, 5], l: [1.6, 6], a: [2.3, 3.2] }, extra: 0.06,
    alturaMedia: (m) => { const y = inicioArco(m); return y + (Math.PI / 4) * (m.a - y); },
    superficies: (m) => { const y = inicioArco(m), v = t(m.c * (y + (Math.PI / 4) * (m.a - y))), s = { ...ALV, area: t(y * m.l) };
      return { frente: { ...ALV, area: v, vidroM2: '1,7' }, fundo: { ...ALV, area: v }, esquerda: s, direita: s, teto: { ...ALV, area: t(metadeElipse(m.c / 2, m.a - y) * m.l) }, piso: { lado: 'solo' } }; } },
  industrial: { nome: 'Industrial, para loft', texto: 'Concreto, grade de aço, luz pendente e porta de correr.', med: { c: 3.4, l: 2.2, a: 2.5 }, limites: QUARTO, extra: 0,
    superficies: () => ({ ...todas(ALV), frente: { ...ALV, vidroM2: '1,9' } }) },
  canto: { nome: 'Canto da sala', texto: 'Vidro em L num canto da sala, ao lado do sofá.', med: { c: 2, l: 1.35, a: 2.4 }, limites: { c: [1.4, 4], l: [1, 3], a: [2.1, 3] }, extra: 1.4,
    superficies: () => ({ frente: VIDRO, direita: VIDRO }) },
  despensa: { nome: 'Despensa da cozinha', texto: 'Quartinho que virou adega, com portas de correr. A evaporadora fica atrás da grade.', med: { c: 1.7, l: 1, a: 2.5 }, limites: { c: [1.4, 3], l: [0.9, 2.5], a: [2.3, 3] }, extra: 1,
    superficies: (m) => ({ frente: { vidroM2: t((m.c - 0.1) * 2) } }) },
  gourmet: { nome: 'Espaço gourmet', texto: 'Painel ripado, mesa alta e bancos para receber.', med: { c: 3.4, l: 2.2, a: 2.5 }, limites: QUARTO, extra: 0,
    superficies: () => ({ frente: { vidroM2: '1,8' } }) },
};
export const LISTA_MODELOS = Object.keys(MODELOS_3D) as IdModelo[];
