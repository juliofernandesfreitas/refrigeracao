/** Manifold Elitech, vacuômetro testo 552 e alicate CMS061 de mentira, para ver as telas sem o aparelho (Ajustes › Modo de teste ou ?bt=falso no desenvolvimento). */
import type { Ble } from './captura';
import { CARAC_APARELHO_ALICATE, CARAC_DADOS_ALICATE, CARAC_TECLAS_ALICATE, MODELO_CMS061, SERVICO_ALICATE, montarQuadro } from './cms061';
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

/** No desenvolvimento, ?bt=falso&medir=vac, vdc, ohm, cap, diodo ou cont troca a corrente por outra função; hz começa em Frequência; teclas troca de função sozinho, como F1 a F4. */
const medir = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('medir') : null;

/** Funções do alicate de mentira, por bloco, na ordem da tecla Função (Select) do CMS061. */
const BLOCOS_FALSOS = [['vdc', 'vac', 'mvdc', 'mvac'], ['ohm', 'cont', 'diodo'], ['cap', 'hz', 'ncv']];

/** Escalas do alicate de mentira que a tecla Faixa percorre: casas e prefixo. */
const FAIXAS_FALSAS: Record<string, readonly (readonly [number, number])[]> = {
  vdc: [[4, 4], [3, 4], [2, 4], [1, 4]], vac: [[4, 4], [3, 4], [2, 4], [1, 4]],
  ohm: [[2, 4], [4, 5], [3, 5], [2, 5], [4, 6], [3, 6], [2, 6]],
  cap: [[3, 1], [2, 1], [1, 1], [3, 2], [2, 2], [1, 2], [0, 2], [2, 3]],
  hz: [[2, 4], [4, 5], [3, 5], [2, 5], [4, 6], [3, 6]],
};
/** Em cada função: código no quadro, escala em que o automático está, valor e maior contagem do visor. */
const FALSAS: Record<string, readonly [number, number, number, number]> = {
  vdc: [0, 1, 24.08, 19999], vac: [1, 2, 220.6, 19999], ohm: [4, 0, 47.2, 19999], cap: [5, 5, 35.1e-6, 1999], hz: [6, 0, 60, 19999],
};

/** Alicate de mentira: corrente de compressor que oscila; as teclas mudam a leitura como no aparelho. */
function alicateDeMentira() {
  const base = { dc: false, casas: 2, manual: false, hold: false, rel: false, hz: 0, max: false, inrush: false, faixa: -1 };
  let e = { ...base, hz: medir === 'hz' ? 1 : 0 };
  let modo = medir;
  let parada = 0;
  // No desenvolvimento, teclaF(1 a 4) no console aperta a tecla do alicate de mentira.
  if (import.meta.env.DEV) (globalThis as { teclaF?: (n: number) => void }).teclaF = (n) => {
    const bloco = n > 1 ? BLOCOS_FALSOS[n - 2] : null;
    modo = bloco ? bloco[(bloco.indexOf(modo ?? '') + 1) % bloco.length] : null;
    e = { ...base, hz: modo === 'hz' ? 1 : 0 };
  };
  return {
    tecla(codigo: number) {
      if (codigo === 1 && e.hold) return; // em Segurar, não troca de função
      const bloco = BLOCOS_FALSOS.find((b) => b.includes(modo ?? ''));
      if (codigo === 1 && bloco) { modo = bloco[(bloco.indexOf(modo!) + 1) % bloco.length]; e = { ...base, hz: modo === 'hz' ? 1 : 0 }; }
      else if (codigo === 1) e = { ...base, dc: !e.dc };
      else if (codigo === 2) {
        const n = FAIXAS_FALSAS[modo ?? '']?.length;
        e = { ...e, manual: true, casas: (e.casas + 2) % 3, faixa: n ? ((e.faixa < 0 ? FALSAS[modo!][1] : e.faixa) + 1) % n : -1 };
      }
      else if (codigo === 3) e = { ...e, hold: !e.hold };
      else if (codigo === 4) e = { ...e, rel: !e.rel };
      else if (codigo === 5) e = { ...e, hz: e.hz && 3 - e.hz };
      else if (codigo === 6) e = { ...e, max: !e.max };
      else if (codigo === 0x0d) e = { ...e, inrush: !e.inrush };
    },
    quadro(k: number): Uint8Array {
      // O compressor liga e desliga: 50 s ligado (com o pico da partida) e 16 s parado.
      const s = (k % 330) / 5;
      const amperes = s >= 50 ? 0 : 8.4 + 12.8 * Math.exp(-s * 1.3) + 0.35 * Math.sin(k / 9) + 0.06 * Math.sin(k * 2.3);
      if (!e.hold) parada = amperes;
      const a = (e.dc ? 0.43 : e.hold ? parada : amperes) * (e.inrush ? 5.2 : 1) - (e.rel ? 8 : 0);
      const estado = (e.hold ? 1 : 0) | (e.rel ? 2 : 0) | (e.manual ? 0 : 4) | (e.max ? 32 : 0) | (e.inrush ? 1 << 17 : 0);
      const volta = medir === 'teclas' ? Math.floor(k / 12) % 4 : 0;
      if (volta) return montarQuadro({ funcao: [3, 1, 4, 5][volta], contagem: 100 + (k % 5), casas: 2, estado });
      if (modo === 'ncv') return montarQuadro({ funcao: 13, contagem: 0, casas: 0, estado });
      if (modo === 'mvdc' || modo === 'mvac') return montarQuadro({ funcao: modo === 'mvac' ? 1 : 0, contagem: 12 + (k % 3), casas: 2, prefixo: 3, estado: modo === 'mvac' ? estado & ~4 : estado });
      if (e.faixa >= 0 && e.hz !== 2 && FAIXAS_FALSAS[modo ?? '']) {
        const [funcao, , valor, maior] = FALSAS[modo!];
        const [casas, prefixo] = FAIXAS_FALSAS[modo!][e.faixa];
        const contagem = Math.round((valor / 10 ** ((prefixo - 4) * 3)) * 10 ** casas);
        return montarQuadro({ funcao, contagem: contagem > maior ? 0x100000 | 20000 : contagem, casas, prefixo, estado });
      }
      if (modo === 'ohm' || modo === 'cap' || modo === 'diodo' || modo === 'cont' || modo === 'ol') {
        if (modo === 'ol') return montarQuadro({ funcao: 4, contagem: 0, casas: 7, estado });
        const [funcao, contagem, casas] = { ohm: [4, 4720, 2], cap: [5, 351, 1], diodo: [10, 5530, 4], cont: [11, 38, 2] }[modo] as [number, number, number];
        return montarQuadro({ funcao, contagem: contagem + Math.round(contagem * 0.01 * Math.sin(k / 8)), casas, prefixo: modo === 'cap' ? 2 : 4, estado });
      }
      if (modo === 'vac' || modo === 'vdc') {
        // 220 V que afunda na partida do compressor; ou os 24 V da placa.
        const v = modo === 'vac' ? 220.6 - amperes * 1.4 + 0.5 * Math.sin(k / 11) : 24.08 - amperes * 0.05 + 0.03 * Math.sin(k / 7);
        return montarQuadro({ funcao: modo === 'vac' ? 1 : 0, contagem: Math.round(v * (modo === 'vac' ? 100 : 1000)), casas: modo === 'vac' ? 2 : 3, estado });
      }
      if (e.hz === 1) return montarQuadro({ funcao: 6, contagem: 5999 + (k % 3), casas: 2, estado, sub: { funcao: 7, contagem: 500, casas: 1 } });
      if (e.hz === 2) return montarQuadro({ funcao: 7, contagem: 500, casas: 1, estado, sub: { funcao: 6, contagem: 5999, casas: 2 } });
      const casas = e.inrush && e.casas === 2 ? 1 : e.casas;
      const f = e.dc ? 2 : 3;
      return montarQuadro({ funcao: f, contagem: Math.round(Math.abs(a) * 10 ** casas), casas, negativo: a < 0, estado,
        sub: e.max ? { funcao: f, contagem: 875, casas: 2 } : undefined });
    },
  };
}

export function bleFalso(): Ble {
  const alicate = alicateDeMentira();
  /** Relógio de cada aparelho: desligar um não para os outros. */
  const relogios = new Map<string, ReturnType<typeof setInterval>>();
  const parar = (id: string) => { clearInterval(relogios.get(id)); relogios.delete(id); };
  const ligar = (id: string, ms: number, f: () => void) => { parar(id); relogios.set(id, setInterval(f, ms)); };
  let n = 0;
  return {
    initialize: async () => {},
    isEnabled: async () => true,
    requestEnable: async () => {},
    requestLEScan: async (_o, cb) => {
      setTimeout(() => cb({ device: { deviceId: 'C7:EA:11:28:8D:29', name: 'LMG-10W' }, localName: 'LMG-10W' } as never), 300);
      setTimeout(() => cb({ device: { deviceId: 'A1:1C:A7:E0:00:61', name: 'BDM' }, localName: 'BDM' } as never), 400);
    },
    stopLEScan: async () => {},
    connect: async () => {},
    disconnect: async (id) => { parar(id); },
    getServices: async () => [{ uuid: SERVICO_ALICATE, characteristics: [[CARAC_TECLAS_ALICATE, { write: true }], [CARAC_DADOS_ALICATE, { notify: true }]].map(([uuid, properties]) => ({ uuid, properties, descriptors: [] })) }] as never,
    read: async (_id, _s, c) => new DataView((c === CARAC_APARELHO_ALICATE ? Uint8Array.from([MODELO_CMS061, 0, 1, 4, 0, 0]) : new Uint8Array(0)).buffer),
    write: async (_id, _s, c, v) => { if (c === CARAC_TECLAS_ALICATE) alicate.tecla(v.getUint8(0)); },
    writeWithoutResponse: async () => {},
    startNotifications: async (id, servico, c, cb) => {
      if (c === CARAC_DADOS_ALICATE) {
        let k = 0;
        ligar(id, 200, () => { k++; cb(new DataView(alicate.quadro(k).buffer)); });
        return;
      }
      if (servico === SERVICO_TESTO) {
        let k = 0;
        ligar(id, 500, () => { k++; for (const p of cicloTesto(k)) cb(new DataView(p.buffer)); });
        return;
      }
      ligar(id, 1000, () => { n++; cb(leitura(380 + (n % 5) * 10, 105 + n, 2480 + (n % 3) * 10, 352)); });
    },
  };
}
