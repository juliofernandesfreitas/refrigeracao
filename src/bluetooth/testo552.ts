/**
 * Protocolo Bluetooth do vacuômetro testo 552 (decifrado do log HCI do app testo Smart, 2026-12-06).
 *
 * Serviço FFF0: FFF1 recebe os comandos (Write com resposta, em pedaços de até 20 bytes, MTU 23);
 * FFF2 devolve respostas e dados (Notify).
 * Quadro: tipo (1) | seq (1) | N (u32 LE) | CRC do cabeçalho (2, LE) | payload de N bytes = dados + CRC (2, LE).
 * CRC-16/MODBUS. Textos vão como u32 LE com o comprimento + o texto.
 * Dados ao vivo: tipo 0x10, um quadro por grandeza: [nome][float32 LE][status 2 bytes]; a cada ~0,5 s.
 */
import { crc16Modbus } from './elitech';

export const SERVICO_TESTO = '0000fff0-0000-1000-8000-00805f9b34fb';
export const CARAC_COMANDOS_TESTO = '0000fff1-0000-1000-8000-00805f9b34fb';
export const CARAC_DADOS_TESTO = '0000fff2-0000-1000-8000-00805f9b34fb';

/** Endereço do testo 552 do Júlio (anuncia "T552 SN:85929666"). */
export const MAC_TESTO = '60:E8:5B:C3:B4:E6';
export const nomeDeVacuometro = (nome: string) => /^t552|testo\s*552/i.test(nome.trim());

/** Pascal por mícron de mercúrio. */
export const PA_POR_MICRON = 0.1333224;

const le16 = (v: number) => [v & 0xff, (v >> 8) & 0xff];
const le32 = (v: number) => [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff];

/** CRC-16/MODBUS (o de elitech.ts devolve o mesmo número; aqui o byte baixo vai primeiro). */
function crc(b: ArrayLike<number>): number[] {
  return le16(crc16Modbus(b instanceof Uint8Array ? b : Uint8Array.from(b), b.length));
}

/** Monta um quadro do telefone. */
export function quadroTesto(tipo: number, seq: number, dados: number[] = []): Uint8Array {
  const n = dados.length ? dados.length + 2 : 0;
  const cab = [tipo, seq & 0xff, ...le32(n)];
  return Uint8Array.from([...cab, ...crc(cab), ...(dados.length ? [...dados, ...crc(dados)] : [])]);
}

const texto = (s: string) => [...le32(s.length), ...[...s].map((c) => c.charCodeAt(0))];

/**
 * Comandos de início, na ordem que o testo Smart manda: abre, pede o estado, lê a versão,
 * liga o ao vivo e lê as unidades (os dados chegam ~0,2 s depois do 0x11).
 */
export function comandosIniciaisTesto(): Uint8Array[] {
  return [
    quadroTesto(0x56, 0, [0x02]),
    quadroTesto(0x20, 1),
    quadroTesto(0x04, 2, texto('FirmwareVersion')),
    quadroTesto(0x11, 3),
    quadroTesto(0x04, 4, texto('TemperatureUnit')),
    quadroTesto(0x04, 5, texto('TemperatureUnit')),
    quadroTesto(0x04, 6, texto('VacuumPressureUnit')),
    quadroTesto(0x04, 7, texto('TemperatureUnit')),
  ];
}

/** Comando que o app manda para encerrar. */
export const comandoFimTesto = (seq: number) => quadroTesto(0x57, seq);

/** Parte um quadro em pacotes de até 20 bytes (MTU 23). */
export function emPedacos(q: Uint8Array, max = 20): Uint8Array[] {
  const r: Uint8Array[] = [];
  for (let i = 0; i < q.length; i += max) r.push(q.slice(i, i + max));
  return r;
}

export interface QuadroTesto {
  tipo: number;
  seq: number;
  /** Dados sem o CRC final. */
  dados: Uint8Array;
}

/** Junta os pacotes das notificações em quadros com os dois CRCs conferidos. */
export class MontadorTesto {
  private buf: number[] = [];

  receber(pedaco: Uint8Array): QuadroTesto[] {
    this.buf.push(...pedaco);
    const saida: QuadroTesto[] = [];
    while (this.buf.length >= 8) {
      const b = this.buf;
      const n = (b[2] | (b[3] << 8) | (b[4] << 16) | (b[5] << 24)) >>> 0;
      const [c0, c1] = crc(b.slice(0, 6));
      if (b[6] !== c0 || b[7] !== c1 || n > 512) { this.buf.shift(); continue; }
      if (b.length < 8 + n) break;
      const q = b.splice(0, 8 + n);
      if (n === 0) { saida.push({ tipo: q[0], seq: q[1], dados: new Uint8Array(0) }); continue; }
      const dados = q.slice(8, 8 + n - 2);
      const [d0, d1] = crc(dados);
      if (q[6 + n] !== d0 || q[7 + n] !== d1) continue;
      saida.push({ tipo: q[0], seq: q[1], dados: Uint8Array.from(dados) });
    }
    return saida;
  }
}

/** Uma grandeza de um quadro ao vivo. valor = null quando o 552 marca como inválida (fora de faixa). */
export interface MedidaTesto {
  nome: string;
  valor: number | null;
}

/** Lê um quadro ao vivo (tipo 0x10): nome, float32 LE e, se vier, o status (01 00 = válido). */
export function lerMedidaTesto(q: QuadroTesto): MedidaTesto | null {
  if (q.tipo !== 0x10 || q.dados.length < 8) return null;
  const v = new DataView(q.dados.buffer, q.dados.byteOffset, q.dados.byteLength);
  const len = v.getUint32(0, true);
  if (4 + len + 4 > q.dados.length) return null;
  const nome = String.fromCharCode(...q.dados.slice(4, 4 + len));
  const valor = v.getFloat32(4 + len, true);
  const temStatus = q.dados.length >= 4 + len + 6;
  const valido = !temStatus || q.dados[4 + len + 5] === 0x00;
  return { nome, valor: valido && Number.isFinite(valor) ? valor : null };
}

/** As leituras do vacuômetro (como o testo Smart mostra). */
export interface LeituraTesto {
  /** Pressão de vácuo em mícrons; null = acima da faixa (passa de 20.000). */
  microns: number | null;
  /** Temperatura do ar, °C. */
  tAr: number | null;
  /** Temperatura de evaporação da água nessa pressão, °C. */
  tAgua: number | null;
  /** ΔT = água − ar, K (negativo: a umidade ferve). */
  deltaT: number | null;
  /** Bateria, %. */
  bateria: number | null;
}

export const LEITURA_TESTO_VAZIA: LeituraTesto = { microns: null, tAr: null, tAgua: null, deltaT: null, bateria: null };

/** Soma uma medida à leitura; devolve null se não for uma das conhecidas. */
export function somarMedida(l: LeituraTesto, m: MedidaTesto): LeituraTesto | null {
  switch (m.nome) {
    case 'VacuumPressure': return { ...l, microns: m.valor === null ? null : m.valor / PA_POR_MICRON };
    case 'AirTemperature': return { ...l, tAr: m.valor };
    case 'WaterTemperature': return { ...l, tAgua: m.valor };
    case 'DifferentialTemperature': return { ...l, deltaT: m.valor };
    case 'BatteryLevel': return { ...l, bateria: m.valor };
    default: return null;
  }
}
