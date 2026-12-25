import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ScanResult } from '@capacitor-community/bluetooth-le';
import type { Ble } from '../src/bluetooth/captura';
import { CARAC_COMANDOS, CARAC_LEITURAS, Montador, comandosIniciais, crc16Modbus, lerLeitura, quadro } from '../src/bluetooth/elitech';
import { ManifoldAoVivo, type SituacaoAoVivo } from '../src/bluetooth/manifoldAoVivo';

const hex = (s: string) => Uint8Array.from(s.trim().split(/\s+/).map((x) => parseInt(x, 16)));
const paraHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(' ');

/** Os 4 comandos que o AI Tools 6.3.29 mandou na gravação de 2026-12-06 02:37 (Brasília). */
const GRAVADOS = [
  'ff 55 04 01 40 03 02 d3 68 0d 0a',
  'aa 55 00 11 01 40 00 00 01 00 79 00 05 66 22 0d 0a',
  'aa 55 00 17 01 40 00 00 03 00 15 00 03 6b 14 f4 ae ff 4c 9e 36 0d 0a',
  'aa 55 00 0e 01 40 00 00 07 01 d8 b9 0d 0a',
];

/** Leitura do manifold (comando 04, 41 bytes) com pressões, temperaturas e gás dados. */
function leituraDoManifold(pb: number, tb: number, pa: number, ta: number, gas = 'R404A'): Uint8Array {
  const b = new Uint8Array(41);
  const i16 = (i: number, v: number) => { const u = v & 0xffff; b[i] = u >> 8; b[i + 1] = u & 0xff; };
  b.set([0xaa, 0x55, 0x00, 0x29, 0x01, 0x40, 0x00, 0x72, 0x04]);
  i16(9, pb); i16(11, tb); i16(13, pa); i16(15, ta);
  for (let i = 0; i < gas.length; i++) b[17 + i] = gas.charCodeAt(i);
  b[26] = 3; b[35] = 1; b[36] = 9;
  const crc = crc16Modbus(b, 37);
  b.set([crc >> 8, crc & 0xff, 0x0d, 0x0a], 37);
  return b;
}

/** Data com fuso fixo (UTC−3), para não depender do fuso da máquina de teste. */
const dataBrasilia = (iso: string) => Object.assign(new Date(iso), { getTimezoneOffset: () => 180 });

describe('protocolo Elitech LMG-10W', () => {
  it('CRC-16/MODBUS bate com os quadros gravados', () => {
    for (const g of GRAVADOS) {
      const b = hex(g);
      expect(crc16Modbus(b, b.length - 4)).toBe((b[b.length - 4] << 8) | b[b.length - 3]);
    }
  });

  it('monta os 4 comandos de início iguais aos do app oficial', () => {
    const cmds = comandosIniciais(dataBrasilia('2026-12-06T05:37:50Z'));
    expect(cmds.map(paraHex)).toEqual(GRAVADOS);
  });

  it('o comando 03 leva a hora atual com CRC recalculado', () => {
    const c = comandosIniciais(dataBrasilia('2027-01-15T12:00:00Z'))[2];
    const t = Date.parse('2027-01-15T12:00:00Z') / 1000;
    expect(((c[13] << 24) | (c[14] << 16) | (c[15] << 8) | c[16]) >>> 0).toBe(t);
    expect(crc16Modbus(c, c.length - 4)).toBe((c[c.length - 4] << 8) | c[c.length - 3]);
    expect(quadro(0x07, [0x01])).toEqual(hex(GRAVADOS[3]));
  });

  it('lê pressões (psi × 10), temperaturas (°C × 10), sensor ausente e o gás', () => {
    const [q] = new Montador().receber(leituraDoManifold(1990, 257, 0, 0x7ff8));
    expect(lerLeitura(q)).toEqual({ pBaixa: 199, tBaixa: 25.7, pAlta: 0, tAlta: null, fluido: 'R404A' });
    const [neg] = new Montador().receber(leituraDoManifold(-73, -152, 2505, 381, 'R410A'));
    expect(lerLeitura(neg)).toEqual({ pBaixa: -7.3, tBaixa: -15.2, pAlta: 250.5, tAlta: 38.1, fluido: 'R410A' });
  });

  it('junta quadro cortado em pedaços, ignora lixo e quadro com CRC errado', () => {
    const m = new Montador();
    const a = leituraDoManifold(100, 200, 300, 400);
    const ruim = leituraDoManifold(1, 2, 3, 4);
    ruim[10] ^= 0xff;
    expect(m.receber(new Uint8Array([0x00, 0x13, ...a.slice(0, 15)]))).toEqual([]);
    const q = m.receber(new Uint8Array([...a.slice(15), ...ruim, ...leituraDoManifold(5, 6, 7, 8)]));
    expect(q.map((x) => lerLeitura(x)!.pBaixa)).toEqual([10, 0.5]);
  });
});

describe('conexão ao vivo', () => {
  function manifoldFalso() {
    let notif: ((v: DataView) => void) | null = null;
    let caiu: (() => void) | null = null;
    const escritos: { carac: string; hex: string }[] = [];
    const conectados: string[] = [];
    const ble: Ble = {
      initialize: async () => {},
      isEnabled: async () => true,
      requestEnable: async () => {},
      requestLEScan: async (_o, cb) => {
        cb({ device: { deviceId: '11:22:33:44:55:66', name: 'Fone' }, localName: 'Fone' } as ScanResult);
        cb({ device: { deviceId: 'C7:EA:11:28:8D:29', name: 'LMG-10W' }, localName: 'LMG-10W' } as ScanResult);
      },
      stopLEScan: async () => {},
      connect: async (_id, aoDesconectar) => { if (!conectados.includes(_id)) conectados.push(_id); caiu = () => aoDesconectar?.(_id); },
      disconnect: async () => {},
      getServices: async () => [],
      read: async () => new DataView(new ArrayBuffer(0)),
      write: async () => {},
      writeWithoutResponse: async (_id, _s, c, v) => { escritos.push({ carac: c, hex: paraHex(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) }); },
      startNotifications: async (_id, _s, c, cb) => { if (c === CARAC_LEITURAS) notif = cb; },
    };
    return {
      ble, escritos, conectados,
      mandar: (b: Uint8Array) => notif!(new DataView(b.buffer)),
      cair: () => caiu!(),
    };
  }

  it('conecta no LMG-10W, manda os comandos na fcfe e entrega as leituras', async () => {
    const f = manifoldFalso();
    const estados: SituacaoAoVivo[] = [];
    // O manifold responde logo depois do 4º comando (como o de verdade, ~20 ms depois).
    const escrever = f.ble.writeWithoutResponse;
    f.ble.writeWithoutResponse = async (...a) => { await escrever(...a); if (f.escritos.length === 4) f.mandar(leituraDoManifold(1990, 257, 0, 0x7ff8)); };
    const m = new ManifoldAoVivo(f.ble, (s) => estados.push(s), { agora: () => dataBrasilia('2026-12-06T05:37:50Z'), pausa: async () => {} });
    await m.conectar();
    expect(f.escritos.map((e) => e.carac)).toEqual(Array(4).fill(CARAC_COMANDOS));
    expect(f.escritos.map((e) => e.hex)).toEqual(GRAVADOS);
    expect(m.situacao().aparelho).toBe('LMG-10W');
    expect(m.situacao().estado).toBe('lendo');
    expect(m.situacao().leitura?.pBaixa).toBe(199);

    f.cair();
    expect(m.situacao().estado).toBe('erro');
    f.mandar(leituraDoManifold(500, 257, 0, 0x7ff8)); // depois de cair não vale mais
    expect(m.situacao().leitura?.pBaixa).toBe(199);
    expect(f.conectados).toEqual(['C7:EA:11:28:8D:29']); // direto pelo endereço, sem procurar
    expect(estados.some((s) => s.estado === 'procurando')).toBe(false);
  });

  it('se não conecta direto, procura pelo anúncio e lembra o endereço', async () => {
    const f = manifoldFalso();
    const connect = f.ble.connect;
    f.ble.connect = async (id, cb, op) => { f.conectados.push(id); if (id === 'AA:AA:AA:AA:AA:AA') throw new Error('falhou'); await connect(id, cb, op); };
    f.ble.writeWithoutResponse = async () => { f.mandar(leituraDoManifold(100, 200, 300, 400)); };
    let gravado = '';
    const m = new ManifoldAoVivo(f.ble, () => {}, { pausa: async () => {}, memoria: { ler: () => 'AA:AA:AA:AA:AA:AA', gravar: (id) => { gravado = id; } } });
    await m.conectar();
    expect(f.conectados).toEqual(['AA:AA:AA:AA:AA:AA', 'C7:EA:11:28:8D:29']);
    expect(m.situacao().estado).toBe('lendo');
    expect(gravado).toBe('C7:EA:11:28:8D:29');
  });

  it('conectou mas não vem leitura: manda os comandos de novo e depois avisa', async () => {
    const f = manifoldFalso();
    const m = new ManifoldAoVivo(f.ble, () => {}, { pausa: async () => {} });
    await m.conectar();
    expect(f.escritos).toHaveLength(8);
    expect(m.situacao().estado).toBe('erro');
    expect(m.situacao().erro).toMatch(/não mandou as leituras/);
  });

  it('avisa quando não acha o manifold', async () => {
    const f = manifoldFalso();
    f.ble.requestLEScan = async () => {};
    f.ble.connect = async () => { throw new Error('fora de alcance'); };
    const m = new ManifoldAoVivo(f.ble, () => {}, { pausa: async () => {}, tempoProcura: 1000 });
    await m.conectar();
    expect(m.situacao().estado).toBe('erro');
    expect(m.situacao().erro).toMatch(/não encontrado/);
  });

  describe('conexão que trava sem avisar', () => {
    afterEach(() => { vi.useRealTimers(); });

    it('sem leitura nova por alguns segundos derruba a conexão e reconecta sozinho', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
      const f = manifoldFalso();
      const soltos: string[] = [];
      f.ble.disconnect = async (id) => { soltos.push(id); };
      f.ble.writeWithoutResponse = async () => { f.mandar(leituraDoManifold(1990, 257, 0, 0x7ff8)); };
      const m = new ManifoldAoVivo(f.ble, () => {}, { pausa: async () => {} });
      await m.conectar();
      expect(m.situacao().estado).toBe('lendo');
      // 3 s sem leitura: ainda é normal.
      await vi.advanceTimersByTimeAsync(3000);
      expect(m.situacao().reconectando).toBe(false);
      // Passou do limite: trata como queda, solta o GATT antigo e tenta voltar.
      await vi.advanceTimersByTimeAsync(5000);
      expect(soltos).toEqual(['C7:EA:11:28:8D:29']);
      expect(m.situacao().reconectando || f.conectados.length > 0).toBe(true);
      await vi.advanceTimersByTimeAsync(100);
      expect(m.situacao().estado).toBe('lendo');
      expect(m.situacao().reconectando).toBe(false);
    });

    it('leituras chegando mantêm a conexão', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
      const f = manifoldFalso();
      f.ble.disconnect = async () => { throw new Error('não era para derrubar'); };
      f.ble.writeWithoutResponse = async () => { f.mandar(leituraDoManifold(1990, 257, 0, 0x7ff8)); };
      const m = new ManifoldAoVivo(f.ble, () => {}, { pausa: async () => {} });
      await m.conectar();
      for (let i = 0; i < 20; i++) { await vi.advanceTimersByTimeAsync(1000); f.mandar(leituraDoManifold(1990 + i, 257, 0, 0x7ff8)); }
      expect(m.situacao().estado).toBe('lendo');
      expect(m.situacao().reconectando).toBe(false);
      await m.desconectar();
    });
  });
});
