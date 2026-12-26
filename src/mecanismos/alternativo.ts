/**
 * Mecanismo do compressor alternativo: biela-manivela (cinemático) e, sobre o mesmo giro, o gás e as
 * válvulas (ilustrativos, em janelas fixas; a pressão no cilindro não é calculada aqui).
 */
import { ILUSTRATIVO, type Fidelidade } from '../modelo-tecnico';
import { amostrar, type Movimento } from './contrato';

export interface MedidasAlternativo {
  /** Raio da manivela, em unidades do desenho. */
  readonly manivela: number;
  /** Comprimento da biela, nas mesmas unidades. */
  readonly biela: number;
}

export interface MecanismoAlternativo {
  readonly pistao: Movimento;
  readonly manivela: Movimento;
  readonly biela: Movimento;
  readonly gas: Movimento;
  readonly valvulaSuccao: Movimento;
  readonly valvulaDescarga: Movimento;
}

const BIELA_MANIVELA: Fidelidade = Object.freeze({
  nivel: 'cinematico', fonte: null, validacao: null,
  hipoteses: Object.freeze([
    'Biela-manivela de pino central, sem folgas nem deformação',
    'Raio da manivela e comprimento da biela são medidas do desenho, não de fabricante',
  ]),
});

const degrau = (de: number, ate: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - de) / (ate - de)));
  return u * u * (3 - 2 * u);
};

/** Fase 0 = ponto morto superior; 0 a 0,5 admite, 0,5 a 1 comprime e descarrega. */
export function mecanismoAlternativo({ manivela: r, biela: l }: MedidasAlternativo): MecanismoAlternativo {
  const curso = (fase: number) => r * (1 - Math.cos(2 * Math.PI * fase));
  const pistao = (fase: number) => curso(fase) + l - Math.sqrt(Math.max(l * l - (r * Math.sin(2 * Math.PI * fase)) ** 2, 0));
  const lamina = (peca: string, inicio: number, fim: number, angulo: number) => amostrar(peca, ILUSTRATIVO, (fase) => {
    const janela = (fase - inicio) / (fim - inicio);
    const aberta = janela > 0 && janela < 1 ? degrau(0, 0.2, janela) * (1 - degrau(0.8, 1, janela)) : 0;
    return { angulo: angulo * aberta };
  });
  return Object.freeze({
    pistao: amostrar('compressor.pistao', BIELA_MANIVELA, (f) => ({ ty: pistao(f) })),
    manivela: amostrar('compressor.virabrequim', BIELA_MANIVELA, (f) => ({ ty: curso(f) })),
    biela: amostrar('compressor.biela', BIELA_MANIVELA, (f) => ({ ty: curso(f), ey: pistao(f) - curso(f) })),
    // O gás é a caixa acima do pistão: o fundo acompanha a cabeça dele e a cor vai à da descarga.
    gas: amostrar('compressor.cilindro', ILUSTRATIVO, (f) => ({
      ty: pistao(f) / 2, ey: pistao(f) / 2,
      mistura: f < 0.5 ? 1 - degrau(0, 0.12, f) : degrau(0.55, 0.95, f),
    })),
    valvulaSuccao: lamina('compressor.valvula_succao', 0.03, 0.5, 0.55),
    valvulaDescarga: lamina('compressor.valvula_descarga', 0.8, 1, -0.6),
  });
}
