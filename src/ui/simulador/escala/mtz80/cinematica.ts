/**
 * Movimento do compressor hermético de dois cilindros (referência MTZ80), a partir de um único ângulo.
 * Biela-manivela é cinemática; as janelas das válvulas e a cor do gás são ilustrativas (nenhuma pressão é calculada).
 * Medidas propostas em docs/simulador-vulkan/19, em milímetros.
 */
export const VOLTA = Math.PI * 2;
/** Raio da manivela, comprimento da biela, altura do pistão acima do pino e face da placa de válvulas. */
export const RAIO = 17.29, BIELA = 62, CABECA = 25, FACE = 104.79;
/** Altura do eixo de cada cilindro, a partir da base. */
export const ALTURA_CILINDRO = Object.freeze([112, 96]);
/** Cilindros a 90°, vistos na diagonal. */
export const DIAGONAL = Math.SQRT1_2;

/** Rotação da máquina a 60 Hz (folha de dados): 3500 rpm. */
export const RPM_REAL = 3500;
export const RPS_PADRAO = 1.5, RPS_MIN = 0.05, RPS_MAX = 8;
export const VELOCIDADES = Object.freeze([
  Object.freeze({ nome: 'Didático', rps: 0.25 }), Object.freeze({ nome: 'Lento', rps: 0.7 }),
  Object.freeze({ nome: 'Natural', rps: 1.5 }), Object.freeze({ nome: 'Rápido', rps: 5 }),
]);

export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const degrau = (a: number, b: number, x: number) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };

/** Distância do eixo ao pino do pistão `i` (0 ou 1) com o virabrequim no ângulo `a`. */
export function pino(i: number, a: number): number {
  const f = a - (i * Math.PI) / 2;
  return RAIO * Math.cos(f) + Math.sqrt(BIELA * BIELA - (RAIO * Math.sin(f)) ** 2);
}

/** Fração do ciclo: 0 no ponto morto superior; até 0,5 admite, depois comprime e descarrega. */
export function faseDe(i: number, a: number): number {
  const f = (a / VOLTA - i / 4) % 1;
  return f < 0 ? f + 1 : f;
}

/** Janelas ilustrativas, as mesmas de src/mecanismos/alternativo.ts. */
function janela(f: number, a: number, b: number): number {
  const j = (f - a) / (b - a);
  return j > 0 && j < 1 ? degrau(0, 0.2, j) * (1 - degrau(0.8, 1, j)) : 0;
}

export interface LeituraCilindro {
  readonly fase: number;
  /** 0 no ponto morto superior, 1 no inferior. */
  readonly descido: number;
  readonly succao: number;
  readonly descarga: number;
  readonly nome: 'Admissão' | 'Compressão' | 'Descarga';
}

export function leitura(i: number, a: number): LeituraCilindro {
  const fase = faseDe(i, a);
  return {
    fase, descido: (RAIO + BIELA - pino(i, a)) / (2 * RAIO), succao: janela(fase, 0.03, 0.5), descarga: janela(fase, 0.8, 1),
    nome: fase < 0.5 ? 'Admissão' : fase < 0.8 ? 'Compressão' : 'Descarga',
  };
}

/** Relógio do mecanismo: o ângulo é somado, então mudar a velocidade não dá salto nem recomeça nada. */
export class Relogio {
  angulo = 0.6;
  /** Voltas por segundo agora e para onde a velocidade está indo. */
  rps = RPS_PADRAO;
  alvo = RPS_PADRAO;
  /** Tempo do óleo e do gás (para quando o compressor para). */
  tempo = 0;
  /** Quanto girou no último passo (para borrar o rotor). */
  passo = 0;

  avancar(dt: number): void {
    this.rps += (this.alvo - this.rps) * (1 - Math.exp(-dt / 0.35));
    if (this.alvo === 0 && this.rps < 0.004) this.rps = 0;
    this.passo = this.rps * VOLTA * dt;
    this.angulo += this.passo;
    this.tempo += dt * (0.25 + 0.75 * limitar(this.rps / 1.5, 0, 1.6)) * this.vivo;
  }

  /** Gira à mão até `graus`, pelo caminho mais curto, com o compressor parado. */
  girarPara(graus: number): void {
    const atual = (((this.angulo * 360) / VOLTA) % 360 + 360) % 360;
    let d = graus - atual;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    this.rps = 0;
    this.alvo = 0;
    this.angulo += (d * VOLTA) / 360;
  }

  get vivo(): number { return limitar(this.rps / 0.4); }
  get graus(): number { return Math.round((((this.angulo * 360) / VOLTA) % 360 + 360) % 360) % 360; }
}
