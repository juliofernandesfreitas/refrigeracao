/** Manifold Elitech e vacuômetro testo 552 de mentira, para ver as telas sem o aparelho (Ajustes › Modo de teste ou ?bt=falso no desenvolvimento). */
import type { Ble } from './captura';
import { crc16Modbus } from './elitech';
import { SERVICO_TESTO, emPedacos, quadroTesto } from './testo552';

/** Quadro ao vivo do testo 552: nome + float32 LE + status válido. */
function medidaTesto(nome: string, valor: number): Uint8Array[] {
  const d = new Uint8Array(4 + nome.length + 6);
  const v = new DataView(d.buffer);
  v.setUint32(0, nome.length, true);
  [...nome].forEach((c, i) => { d[4 + i] = c.charCodeAt(0); });
  v.setFloat32(4 + nome.length, valor, true);
  d[8 + nome.length] = 1;
  return emPedacos(quadroTesto(0x10, 0x80, [...d]));
}

/** Vácuo de mentira: desce de ~5.000 para ~300 mícrons. */
function cicloTesto(n: number): Uint8Array[] {
  const microns = 300 + 4700 * Math.exp(-n / 40);
  const pa = microns * 0.1333224;
  const tAgua = 10 * Math.log10(pa / 611.657) * 3.1; // aproximação só para a tela
  return [
    ...medidaTesto('AirTemperature', 30.2),
    ...medidaTesto('VacuumPressure', pa),
    ...medidaTesto('WaterTemperature', tAgua),
    ...medidaTesto('DifferentialTemperature', tAgua - 30.2),
  ];
}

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
  let relogioTesto: ReturnType<typeof setInterval> | null = null;
  let n = 0;
  return {
    initialize: async () => {},
    isEnabled: async () => true,
    requestEnable: async () => {},
    requestLEScan: async (_o, cb) => { setTimeout(() => cb({ device: { deviceId: 'C7:EA:11:28:8D:29', name: 'LMG-10W' }, localName: 'LMG-10W' } as never), 300); },
    stopLEScan: async () => {},
    connect: async () => {},
    disconnect: async () => {
      if (relogio) clearInterval(relogio);
      if (relogioTesto) clearInterval(relogioTesto);
      relogio = null; relogioTesto = null;
    },
    getServices: async () => [],
    read: async () => new DataView(new ArrayBuffer(0)),
    write: async () => {},
    writeWithoutResponse: async () => {},
    startNotifications: async (_id, servico, _c, cb) => {
      if (servico === SERVICO_TESTO) {
        let k = 0;
        if (relogioTesto) clearInterval(relogioTesto);
        relogioTesto = setInterval(() => { k++; for (const p of cicloTesto(k)) cb(new DataView(p.buffer)); }, 500);
        return;
      }
      if (relogio) clearInterval(relogio);
      relogio = setInterval(() => { n++; cb(leitura(380 + (n % 5) * 10, 105 + n, 2480 + (n % 3) * 10, 352)); }, 1000);
    },
  };
}
