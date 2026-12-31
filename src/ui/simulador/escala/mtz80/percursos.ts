/**
 * Caminhos do gás dentro do compressor hermético, em milímetros no plano do desenho [x, altura].
 * Os tubos vêm da geometria própria (modelagem/compressor); os caminhos na carcaça são ilustrativos.
 */
import { degrau } from './cinematica';
import tubos from './tubos.json';

export interface Percurso {
  readonly pontos: readonly (readonly number[])[];
  /** Comprimento acumulado até cada ponto. */
  readonly acumulado: readonly number[];
  readonly total: number;
}

export function percurso(pontos: readonly (readonly number[])[]): Percurso {
  const acumulado = [0];
  for (let i = 1; i < pontos.length; i++) {
    acumulado.push(acumulado[i - 1] + Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]));
  }
  return { pontos, acumulado, total: acumulado[acumulado.length - 1] };
}

/** Curva suave (Catmull-Rom) pelos pontos dados. */
function suave(p: readonly (readonly number[])[]): Percurso {
  const q = [p[0], ...p, p[p.length - 1]], o: number[][] = [];
  for (let i = 1; i < q.length - 2; i++) {
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      o.push([0, 1].map((j) => 0.5 * (2 * q[i][j] + (q[i + 1][j] - q[i - 1][j]) * t
        + (2 * q[i - 1][j] - 5 * q[i][j] + 4 * q[i + 1][j] - q[i + 2][j]) * t * t
        + (3 * q[i][j] - q[i - 1][j] - 3 * q[i + 1][j] + q[i + 2][j]) * t ** 3)));
    }
  }
  o.push([...p[p.length - 1]]);
  return percurso(o);
}

export interface PontoPercurso { x: number; y: number; dx: number; dy: number }

/** Ponto e direção a `s` mm do começo; escreve em `r` para não alocar a cada quadro. */
export function pontoEm(c: Percurso, s: number, r: PontoPercurso): PontoPercurso {
  const l = c.acumulado;
  let a = 0, b = l.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= s) a = m; else b = m; }
  const u = Math.min(1, Math.max(0, (s - l[a]) / Math.max(1e-6, l[b] - l[a]))), p = c.pontos[a], q = c.pontos[b];
  const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1;
  r.x = p[0] + dx * u; r.y = p[1] + dy * u; r.dx = dx / n; r.dy = dy / n;
  return r;
}

export const TUBO = Object.freeze({
  cilindro1: percurso(tubos.cilindro1), cilindro2: percurso(tubos.cilindro2), desce: percurso(tubos.desce), sai: percurso(tubos.sai),
});

/** Da conexão de sucção até cada cilindro: parte vai direto, parte passa por cima do motor e o resfria. */
export const SUCCAO_DIRETA = suave([[-186, 265], [-160, 265], [-136, 264], [-120, 250], [-113, 220], [-112, 180], [-110, 160], [-100, 150], [-86, 147], [-79, 141]]);
export const SUCCAO_MOTOR = suave([[-186, 265], [-160, 265], [-134, 268], [-116, 290], [-100, 322], [-62, 346], [-15, 350], [30, 346],
  [68, 334], [97, 306], [103, 260], [103, 200], [103, 165], [96, 140], [86, 131], [79, 125]]);
/** De cada cilindro até o silencioso de descarga. */
export const DESCARGA_1 = suave([[-84, 118], [-88, 136], [-84, 150], [-74, 160], [-74, 200], [-74, 246], [-68, 262], [-74, 282], [-74, 299]]);
export const DESCARGA_2 = suave([[84, 102], [92, 120], [90, 142], [76, 158], [74, 190], [78, 230], [72, 270], [74, 299]]);

/** Meia largura por onde o gás se espalha a `s` mm do começo. */
export const largura = Object.freeze({
  direta: (s: number) => (s < 45 ? 8 : 4 + 6 * degrau(45, 80, s) * (1 - degrau(120, 170, s))),
  motor: (s: number) => (s < 45 ? 8 : s < 330 ? 9 + 6 * degrau(60, 160, s) * (1 - degrau(260, 330, s)) : 3.2),
  descarga1: (s: number) => (s < 60 ? 3 : 5),
  descarga2: (s: number) => (s < 60 ? 3 : 7),
  tubo: () => 1.9,
  saida: (s: number) => (s > TUBO.sai.total - 14 ? 6 : 1.9),
});
