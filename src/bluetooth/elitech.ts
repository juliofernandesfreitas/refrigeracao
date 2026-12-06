/**
 * Protocolo Bluetooth do manifold Elitech LMG-10W (decifrado de uma gravação do app oficial "AI Tools").
 *
 * - O manifold só começa a mandar leituras depois de 4 comandos escritos na característica fcfe,
 *   com as notificações da fcfd já ligadas. Depois disso manda uma leitura (comando 04) por segundo, sozinho.
 * - Quadro: AA 55 | comprimento total (2 bytes, big-endian) | 01 40 | origem (00 00 celular, 00 72 manifold)
 *   | comando | dados | CRC-16/MODBUS (big-endian, do byte 0 até antes do CRC) | 0D 0A.
 * - Sem senha e sem criptografia. Só o comando 03 muda: leva a hora atual e o fuso.
 */

export const SERVICO = '0000fcfd-0000-1000-8000-00805f9b34fb';
/** Notificações com as leituras. */
export const CARAC_LEITURAS = '0000fcfd-0000-1000-8000-00805f9b34fb';
/** Onde o celular escreve os comandos. */
export const CARAC_COMANDOS = '0000fcfe-0000-1000-8000-00805f9b34fb';

/** Valor que o manifold manda quando não há sensor (pinça desligada). */
const SEM_SENSOR = 0x7ff8;

export function crc16Modbus(b: Uint8Array, fim = b.length): number {
  let c = 0xffff;
  for (let i = 0; i < fim; i++) {
    c ^= b[i];
    for (let j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1;
  }
  return c;
}

/** Monta um quadro AA 55 do celular para o manifold. */
export function quadro(cmd: number, dados: number[]): Uint8Array {
  const total = 9 + dados.length + 4;
  const b = new Uint8Array(total);
  b.set([0xaa, 0x55, total >> 8, total & 0xff, 0x01, 0x40, 0x00, 0x00, cmd, ...dados]);
  const crc = crc16Modbus(b, total - 4);
  b.set([crc >> 8, crc & 0xff, 0x0d, 0x0a], total - 4);
  return b;
}

/** Quadro curto FF 55 que o app oficial manda primeiro. */
function quadroCurto(dados: number[]): Uint8Array {
  const b = new Uint8Array(3 + dados.length + 4);
  b.set([0xff, 0x55, dados.length, ...dados]);
  const crc = crc16Modbus(b, b.length - 4);
  b.set([crc >> 8, crc & 0xff, 0x0d, 0x0a], b.length - 4);
  return b;
}

/** Os 4 comandos de início, na ordem. `agora` vira a hora do comando 03 (o manifold acerta o relógio). */
export function comandosIniciais(agora: Date): Uint8Array[] {
  const t = Math.floor(agora.getTime() / 1000) >>> 0;
  // getTimezoneOffset dá +180 para UTC−3; o manifold espera −180 (minutos a somar ao UTC).
  const fuso = (-agora.getTimezoneOffset()) & 0xffff;
  return [
    quadroCurto([0x01, 0x40, 0x03, 0x02]),
    quadro(0x01, [0x00, 0x79, 0x00, 0x05]),
    quadro(0x03, [0x00, 0x15, 0x00, 0x03, t >>> 24, (t >>> 16) & 0xff, (t >>> 8) & 0xff, t & 0xff, fuso >> 8, fuso & 0xff]),
    quadro(0x07, [0x01]),
  ];
}

export interface Quadro {
  cmd: number;
  /** Bytes do quadro inteiro (para ler pelos índices do protocolo). */
  bytes: Uint8Array;
}

/**
 * Junta os pedaços das notificações e separa os quadros completos e com CRC certo.
 * Normalmente cada notificação já é um quadro inteiro, mas o Bluetooth pode cortar.
 */
export class Montador {
  private buf = new Uint8Array(0);

  receber(pedaco: Uint8Array): Quadro[] {
    const b = new Uint8Array(this.buf.length + pedaco.length);
    b.set(this.buf);
    b.set(pedaco, this.buf.length);
    const saida: Quadro[] = [];
    let i = 0;
    while (i + 4 <= b.length) {
      if (b[i] !== 0xaa || b[i + 1] !== 0x55) { i++; continue; }
      const total = (b[i + 2] << 8) | b[i + 3];
      if (total < 13 || total > 512) { i++; continue; }
      if (i + total > b.length) break; // falta chegar o resto
      const q = b.slice(i, i + total);
      const crc = (q[total - 4] << 8) | q[total - 3];
      if (crc === crc16Modbus(q, total - 4) && q[total - 2] === 0x0d && q[total - 1] === 0x0a) {
        saida.push({ cmd: q[8], bytes: q });
        i += total;
      } else {
        i++;
      }
    }
    this.buf = b.slice(i);
    if (this.buf.length > 1024) this.buf = new Uint8Array(0);
    return saida;
  }
}

/** Leitura ao vivo do manifold. Pressões em psig; temperaturas em °C; null = sem sensor. */
export interface LeituraElitech {
  pBaixa: number | null;
  pAlta: number | null;
  tBaixa: number | null;
  tAlta: number | null;
  /** Gás escolhido no próprio manifold ("R404A"), se veio. */
  fluido: string | null;
}

const i16 = (b: Uint8Array, i: number) => {
  const v = (b[i] << 8) | b[i + 1];
  return v >= 0x8000 ? v - 0x10000 : v;
};
const valor = (b: Uint8Array, i: number): number | null => {
  const bruto = (b[i] << 8) | b[i + 1];
  return bruto >= SEM_SENSOR && bruto <= 0x7fff ? null : i16(b, i) / 10;
};

/** Lê o quadro de leitura (comando 04, 41 bytes). */
export function lerLeitura(q: Quadro): LeituraElitech | null {
  const b = q.bytes;
  if (q.cmd !== 0x04 || b.length < 27) return null;
  let fluido = '';
  for (let i = 17; i < 26; i++) {
    if (b[i] === 0) break;
    if (b[i] < 32 || b[i] > 126) { fluido = ''; break; }
    fluido += String.fromCharCode(b[i]);
  }
  return {
    pBaixa: valor(b, 9),
    tBaixa: valor(b, 11),
    pAlta: valor(b, 13),
    tAlta: valor(b, 15),
    fluido: fluido.trim() || null,
  };
}
