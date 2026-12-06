/** Manifold Elitech de mentira, só para ver as telas no navegador em desenvolvimento (endereço com ?bt=falso). */
import type { Ble } from './captura';
import { crc16Modbus } from './elitech';

function leitura(pb: number, tb: number, pa: number, ta: number): DataView {
  const b = new Uint8Array(41);
  const i16 = (i: number, v: number) => { const u = Math.round(v) & 0xffff; b[i] = u >> 8; b[i + 1] = u & 0xff; };
  b.set([0xaa, 0x55, 0x00, 0x29, 0x01, 0x40, 0x00, 0x72, 0x04]);
  i16(9, pb); i16(11, tb); i16(13, pa); i16(15, ta);
  [...'R404A'].forEach((ch, i) => { b[17 + i] = ch.charCodeAt(0); });
  const crc = crc16Modbus(b, 37);
  b.set([crc >> 8, crc & 0xff, 0x0d, 0x0a], 37);
  return new DataView(b.buffer);
}

export function bleFalso(): Ble {
  let relogio: ReturnType<typeof setInterval> | null = null;
  let n = 0;
  return {
    initialize: async () => {},
    isEnabled: async () => true,
    requestEnable: async () => {},
    requestLEScan: async (_o, cb) => { setTimeout(() => cb({ device: { deviceId: 'C7:EA:11:28:8D:29', name: 'LMG-10W' }, localName: 'LMG-10W' } as never), 300); },
    stopLEScan: async () => {},
    connect: async () => {},
    disconnect: async () => { if (relogio) clearInterval(relogio); relogio = null; },
    getServices: async () => [],
    read: async () => new DataView(new ArrayBuffer(0)),
    write: async () => {},
    writeWithoutResponse: async () => {},
    startNotifications: async (_id, _s, _c, cb) => {
      relogio = setInterval(() => { n++; cb(leitura(380 + (n % 5) * 10, 105 + n, 2480 + (n % 3) * 10, 352)); }, 1000);
    },
  };
}
