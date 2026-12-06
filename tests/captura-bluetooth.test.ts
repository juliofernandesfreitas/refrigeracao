import { describe, expect, it } from 'vitest';
import type { BleService, ScanResult } from '@capacitor-community/bluetooth-le';
import { Captura, bytesDoHex, hexDe, linhaDoRegistro, textoDaCaptura, uuidCurto, type Ble, type Snapshot } from '../src/bluetooth/captura';

const dv = (...b: number[]) => new DataView(new Uint8Array(b).buffer);
const SERV = '0000fff0-0000-1000-8000-00805f9b34fb';
const NOTIF = '0000fff1-0000-1000-8000-00805f9b34fb';
const ESCR = '0000fff2-0000-1000-8000-00805f9b34fb';
const NOME = '00002a00-0000-1000-8000-00805f9b34fb';

/** Manifold de mentira: anuncia, conecta, tem uma característica que notifica e uma que aceita escrita. */
function manifoldFalso() {
  let scan: ((r: ScanResult) => void) | null = null;
  let notif: ((v: DataView) => void) | null = null;
  const escritos: string[] = [];
  const servicos: BleService[] = [
    { uuid: '00001800-0000-1000-8000-00805f9b34fb', characteristics: [{ uuid: NOME, descriptors: [], properties: { read: true } as never }] },
    { uuid: SERV, characteristics: [
      { uuid: NOTIF, descriptors: [], properties: { notify: true } as never },
      { uuid: ESCR, descriptors: [], properties: { writeWithoutResponse: true } as never },
    ] },
  ];
  const ble: Ble = {
    initialize: async () => {},
    isEnabled: async () => true,
    requestEnable: async () => {},
    requestLEScan: async (_o, cb) => { scan = cb; },
    stopLEScan: async () => { scan = null; },
    connect: async () => {},
    disconnect: async () => {},
    getServices: async () => servicos,
    read: async () => dv(0x4c, 0x4d, 0x47),
    write: async () => {},
    writeWithoutResponse: async (_i, _s, _c, v) => { escritos.push(hexDe(v)); },
    startNotifications: async (_i, _s, _c, cb) => { notif = cb; },
  };
  return { ble, anunciar: (r: ScanResult) => scan?.(r), notificar: (v: DataView) => notif?.(v), escritos };
}

describe('captura Bluetooth do manifold', () => {
  it('formata bytes e UUIDs', () => {
    expect(hexDe(dv(0x0a, 0xff, 0))).toBe('0A FF 00');
    expect(hexDe(bytesDoHex('0a ff-00')!)).toBe('0A FF 00');
    expect(bytesDoHex('0x0aff')).not.toBeNull();
    expect(bytesDoHex('abc')).toBeNull();
    expect(bytesDoHex('zz')).toBeNull();
    expect(uuidCurto(NOTIF)).toBe('fff1');
    expect(uuidCurto('6e400001-b5a3-f393-e0a9-e50e24dcca9e')).toBe('6e400001-b5a3-f393-e0a9-e50e24dcca9e');
  });

  it('acha o manifold, conecta, lê, grava notificações e marcas', async () => {
    const m = manifoldFalso();
    let t = 1000;
    let ultimo: Snapshot | null = null;
    const c = new Captura(m.ble, (s) => { ultimo = s; }, () => t);
    await c.procurar();
    m.anunciar({ device: { deviceId: 'AA:BB:CC:DD:EE:FF', name: 'Fone' }, rssi: -80 });
    m.anunciar({ device: { deviceId: 'c7:ea:11:28:8d:29' }, localName: 'LMG-10W', rssi: -50, manufacturerData: { '1234': dv(1, 2) } });
    m.anunciar({ device: { deviceId: 'c7:ea:11:28:8d:29' }, localName: 'LMG-10W', rssi: -51, manufacturerData: { '1234': dv(1, 2) } });
    let s = c.snapshot();
    expect(s.aparelhos[0]).toMatchObject({ nome: 'LMG-10W', alvo: true });
    expect(s.aparelhos[1].alvo).toBe(false);
    expect(s.registros.filter((r) => r.tipo === 'anuncio')).toHaveLength(1); // anúncio igual não repete

    await c.conectar('c7:ea:11:28:8d:29');
    s = c.snapshot();
    expect(s.estado).toBe('conectado');
    expect(s.caracteristicas.map((x) => x.props.join())).toEqual(['read', 'notify', 'writeWithoutResponse']);
    expect(s.registros.find((r) => r.tipo === 'leitura')).toMatchObject({ carac: '2a00', hex: '4C 4D 47', texto: 'LMG' });

    t = 2500;
    m.notificar(dv(0x01, 0x6d, 0x01));
    m.notificar(dv(0x01, 0x6d, 0x01));
    m.notificar(dv(0x01, 0x6e, 0x01));
    c.marcar('LP 36.5 HP 198.5');
    s = c.snapshot();
    const notifs = s.registros.filter((r) => r.tipo === 'notificacao');
    expect(notifs).toHaveLength(2);
    expect(notifs[0].repeticoes).toBe(2);
    expect(s.ultimos.fff1).toBe('01 6E 01');
    expect(linhaDoRegistro(notifs[0])).toBe('+1.500s NOTIFICACAO fff1 | 01 6D 01 | .m. (×2)');
    expect(s.registros.at(-1)).toMatchObject({ tipo: 'marca', texto: 'LP 36.5 HP 198.5' });

    expect(await c.enviar(s.caracteristicas[2], '01 a0')).toBe(true);
    expect(m.escritos).toEqual(['01 A0']);
    expect(await c.enviar(s.caracteristicas[2], 'xx')).toBe(false);

    const texto = textoDaCaptura(c.snapshot(), new Date('2026-12-05T23:00:00Z'), '0.1.40');
    expect(texto).toContain('Aparelho: LMG-10W c7:ea:11:28:8d:29');
    expect(texto).toContain(`Característica ${SERV} / ${NOTIF}: notify`);
    expect(texto).toContain('MARCA LP 36.5 HP 198.5');
    expect(ultimo).not.toBeNull();

    await c.desconectar();
    expect(c.snapshot().estado).toBe('parado');
  });

  it('grava o erro quando não conecta', async () => {
    const m = manifoldFalso();
    m.ble.connect = async () => { throw new Error('timeout'); };
    const c = new Captura(m.ble, () => {});
    await c.conectar('C7:EA:11:28:8D:29');
    const s = c.snapshot();
    expect(s.estado).toBe('parado');
    expect(s.registros.at(-1)).toMatchObject({ tipo: 'erro', texto: 'Conectar: timeout' });
  });
});

describe('aparelhos Testo na captura', () => {
  it('reconhece o vacuômetro Testo pelo nome', async () => {
    const { nomeDeTesto, nomeDeManifold } = await import('../src/bluetooth/captura');
    expect(nomeDeTesto('testo 552')).toBe(true);
    expect(nomeDeTesto('T552')).toBe(true);
    expect(nomeDeTesto('Fone JBL')).toBe(false);
    expect(nomeDeManifold('testo 552')).toBe(false); // a leitura ao vivo do Elitech não confunde com o Testo
  });
});
