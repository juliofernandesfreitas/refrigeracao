import { describe, expect, it, vi } from 'vitest';
import {
  MontadorTesto, PA_POR_MICRON, comandoFimTesto, comandosIniciaisTesto, emPedacos, lerMedidaTesto,
  LEITURA_TESTO_VAZIA, somarMedida, nomeDeVacuometro, type LeituraTesto,
} from '../src/bluetooth/testo552';

const hex = (s: string) => Uint8Array.from(s.trim().split(/\s+/).map((x) => parseInt(x, 16)));
const paraHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(' ');

// Escritas do testo Smart gravadas no log HCI (18:38, 1ª conexão).
const GRAVADOS = [
  '56 00 03 00 00 00 0c 69 02 3e 81',
  '20 01 00 00 00 00 3a bb',
  '04 02 15 00 00 00 7c 53 0f 00 00 00 46 69 72 6d 77 61 72 65 56 65 72 73 69 6f 6e 30 4f',
  '11 03 00 00 00 00 47 5a',
  '04 04 15 00 00 00 f4 53 0f 00 00 00 54 65 6d 70 65 72 61 74 75 72 65 55 6e 69 74 42 eb',
  '04 05 15 00 00 00 c9 93 0f 00 00 00 54 65 6d 70 65 72 61 74 75 72 65 55 6e 69 74 42 eb',
  '04 06 18 00 00 00 8f 3f 12 00 00 00 56 61 63 75 75 6d 50 72 65 73 73 75 72 65 55 6e 69 74 22 00',
  '04 07 15 00 00 00 b0 53 0f 00 00 00 54 65 6d 70 65 72 61 74 75 72 65 55 6e 69 74 42 eb',
];

// Um ciclo ao vivo das 18:45:04 (tela: ar 30,2 · 1.110 micron · ΔT −46,8 · evap. −16,5), como chegou pacote a pacote.
const CICLO_1845 = [
  '10 80 1a 00 00 00 04 4d 0e 00 00 00 41 69 72 54 65 6d 70 65',
  '72 61 74 75 72 65 39 d8 f1 41 01 00 f5 09',
  '10 80 1a 00 00 00 04 4d 0e 00 00 00 56 61 63 75 75 6d 50 72',
  '65 73 73 75 72 65 e3 fc 13 43 01 00 4a c7',
  '10 80 1c 00 00 00 04 c5 10 00 00 00 57 61 74 65 72 54 65 6d',
  '70 65 72 61 74 75 72 65 a1 5a 84 c1 01 00 aa 08',
  '10 80 23 00 00 00 08 d1 17 00 00 00 44 69 66 66 65 72 65 6e',
  '74 69 61 6c 54 65 6d 70 65 72 61 74 75 72 65 6d 19 3b c2 01',
  '00 f6 d4',
  '10 80 16 00 00 00 07 1d 0c 00 00 00 42 61 74 74 65 72 79 4c',
  '65 76 65 6c 00 00 c8 42 e4 40',
];

function ler(pacotes: string[]): LeituraTesto {
  const m = new MontadorTesto();
  let l = LEITURA_TESTO_VAZIA;
  for (const p of pacotes) for (const q of m.receber(hex(p))) {
    const md = lerMedidaTesto(q);
    if (md) l = somarMedida(l, md) ?? l;
  }
  return l;
}

describe('testo 552', () => {
  it('gera os comandos de início idênticos aos do testo Smart', () => {
    expect(comandosIniciaisTesto().map(paraHex)).toEqual(GRAVADOS.map((s) => s.trim()));
    expect(paraHex(comandoFimTesto(8))).toBe('57 08 00 00 00 00 ec 3d');
  });

  it('parte em pacotes de 20 bytes como o app', () => {
    const p = emPedacos(hex(GRAVADOS[6]));
    expect(p.map((x) => x.length)).toEqual([20, 12]);
  });

  it('lê o ciclo das 18:45 igual à tela', () => {
    const l = ler(CICLO_1845);
    expect(l.microns!).toBeCloseTo(1110, 0);
    expect(l.tAr!).toBeCloseTo(30.2, 1);
    expect(l.tAgua!).toBeCloseTo(-16.5, 1);
    expect(l.deltaT!).toBeCloseTo(-46.8, 1);
    expect(l.bateria).toBe(100);
  });

  it('10.000 mícrons das 18:46 e fora de faixa vira vazio', () => {
    // 28 a7 a6 44 = 1333,224 Pa
    const b = new Uint8Array([0x28, 0xa7, 0xa6, 0x44]);
    expect(new DataView(b.buffer).getFloat32(0, true) / PA_POR_MICRON).toBeCloseTo(10000, 0);
    const l = ler([
      '10 80 1a 00 00 00 04 4d 0e 00 00 00 56 61 63 75 75 6d 50 72',
      '65 73 73 75 72 65 00 00 80 3f 01 01 21 dc',
    ]);
    expect(l.microns).toBeNull();
  });

  it('respostas e CRC ruim', () => {
    const m = new MontadorTesto();
    const r = m.receber(hex('07 06 0c 00 00 00 8a fc 06 00 00 00 4d 69 63 72 6f 6e d1 8f'));
    expect(r).toHaveLength(1);
    expect(String.fromCharCode(...r[0].dados.slice(4))).toBe('Micron');
    // CRC dos dados errado: descarta.
    expect(new MontadorTesto().receber(hex('07 06 0c 00 00 00 8a fc 06 00 00 00 4d 69 63 72 6f 6e d1 8e'))).toHaveLength(0);
    // Lixo antes do quadro: acha o começo.
    expect(new MontadorTesto().receber(hex('ff 00 07 00 00 00 00 00 01 ac'))).toHaveLength(1);
  });

  it('reconhece o nome do anúncio', () => {
    expect(nomeDeVacuometro('T552 SN:85929666')).toBe(true);
    expect(nomeDeVacuometro('LMG-10W')).toBe(false);
  });
});

import type { Ble } from '../src/bluetooth/captura';
import { VacuometroAoVivo, type SituacaoVacuometro } from '../src/bluetooth/vacuometroAoVivo';
import { CARAC_DADOS_TESTO, MontadorTesto as Mt, quadroTesto } from '../src/bluetooth/testo552';

describe('conexão ao vivo com o testo 552', () => {
  function testoFalso(responder = true) {
    let notif: ((v: DataView) => void) | null = null;
    let caiu: (() => void) | null = null;
    const pacotes: string[] = [];
    const conectados: string[] = [];
    const m = new Mt();
    const ble: Ble = {
      initialize: async () => {},
      isEnabled: async () => true,
      requestEnable: async () => {},
      requestLEScan: async () => {},
      stopLEScan: async () => {},
      connect: async (id, aoDesconectar) => { conectados.push(id); caiu = () => aoDesconectar?.(id); },
      disconnect: async () => {},
      getServices: async () => [],
      read: async () => new DataView(new ArrayBuffer(0)),
      write: async (_id, _s, _c, v) => {
        const p = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
        pacotes.push(paraHex(p));
        if (!responder) return;
        for (const q of m.receber(p)) {
          notif!(new DataView(quadroTesto(0x07, q.seq).buffer));
          if (q.tipo === 0x11) for (const c of CICLO_1845) notif!(new DataView(hex(c).buffer));
        }
      },
      writeWithoutResponse: async () => {},
      startNotifications: async (_id, _s, c, cb) => { if (c === CARAC_DADOS_TESTO) notif = cb; },
    };
    return { ble, pacotes, conectados, cair: () => caiu!(), mandar: (l: string[]) => l.forEach((c) => notif!(new DataView(hex(c).buffer))) };
  }

  it('manda os comandos em pedaços de 20 bytes e entrega a leitura', async () => {
    const f = testoFalso();
    const estados: SituacaoVacuometro[] = [];
    const v = new VacuometroAoVivo(f.ble, (s) => estados.push(s), { pausa: async () => {} });
    await v.conectar();
    expect(f.conectados).toEqual(['60:E8:5B:C3:B4:E6']);
    expect(f.pacotes.slice(0, 5)).toEqual([
      '56 00 03 00 00 00 0c 69 02 3e 81',
      '20 01 00 00 00 00 3a bb',
      '04 02 15 00 00 00 7c 53 0f 00 00 00 46 69 72 6d 77 61 72 65',
      '56 65 72 73 69 6f 6e 30 4f',
      '11 03 00 00 00 00 47 5a',
    ]);
    const s = v.situacao();
    expect(s.estado).toBe('lendo');
    expect(s.leitura!.microns!).toBeCloseTo(1110, 0);
    expect(s.leitura!.deltaT!).toBeCloseTo(-46.8, 1);
  });

  it('temperatura nova não faz a pressão velha parecer nova', async () => {
    const f = testoFalso();
    const hora = vi.spyOn(Date, 'now').mockReturnValue(1000);
    const v = new VacuometroAoVivo(f.ble, () => {}, { pausa: async () => {} });
    await v.conectar();
    hora.mockReturnValue(3000);
    f.mandar(CICLO_1845.slice(4, 9)); // só água e ΔT
    expect(v.situacao()).toMatchObject({ quando: 3000, quandoVacuo: 1000 });
    f.mandar(CICLO_1845);
    expect(v.situacao().quandoVacuo).toBe(3000);
    hora.mockRestore();
  });

  it('sem dados, tenta de novo e avisa', async () => {
    const f = testoFalso(false);
    const v = new VacuometroAoVivo(f.ble, () => {}, { pausa: async () => {} });
    await v.conectar();
    expect(v.situacao().estado).toBe('erro');
    expect(v.situacao().erro).toMatch(/testo Smart/);
  });

  it('reconecta sozinho quando cai depois de ter funcionado', async () => {
    const f = testoFalso();
    const v = new VacuometroAoVivo(f.ble, () => {}, { pausa: async () => {} });
    await v.conectar();
    expect(v.situacao().estado).toBe('lendo');
    f.cair();
    expect(v.situacao().reconectando).toBe(true);
    for (let i = 0; i < 20 && v.situacao().estado !== 'lendo'; i++) await new Promise((r) => setTimeout(r, 0));
    expect(v.situacao().estado).toBe('lendo');
    expect(v.situacao().reconectando).toBe(false);
    expect(f.conectados).toHaveLength(2);
  });

  it('não reconecta depois de Desconectar', async () => {
    const f = testoFalso();
    const v = new VacuometroAoVivo(f.ble, () => {}, { pausa: async () => {} });
    await v.conectar();
    await v.desconectar();
    f.cair();
    expect(v.situacao().estado).toBe('parado');
    expect(v.situacao().reconectando).toBe(false);
  });

  it('desiste depois do tempo e avisa', async () => {
    const f = testoFalso();
    const v = new VacuometroAoVivo(f.ble, () => {}, { pausa: async () => {}, tempoReconectar: 9000 });
    await v.conectar();
    f.ble.connect = async () => { throw new Error('fora de alcance'); };
    f.ble.requestLEScan = async () => {};
    f.cair();
    for (let i = 0; i < 50 && v.situacao().reconectando; i++) await new Promise((r) => setTimeout(r, 0));
    expect(v.situacao().reconectando).toBe(false);
    expect(v.situacao().erro).toMatch(/não voltou depois de várias tentativas/);
  });

  it('sem leitura nova por alguns segundos derruba a conexão e reconecta sozinho', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    try {
      const f = testoFalso();
      const soltos: string[] = [];
      f.ble.disconnect = async (id) => { soltos.push(id); };
      const v = new VacuometroAoVivo(f.ble, () => {}, { pausa: async () => {} });
      await v.conectar();
      expect(v.situacao().estado).toBe('lendo');
      await vi.advanceTimersByTimeAsync(8000);
      expect(soltos).toEqual(['60:E8:5B:C3:B4:E6']);
      await vi.advanceTimersByTimeAsync(100);
      expect(v.situacao().estado).toBe('lendo');
      expect(v.situacao().reconectando).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});
