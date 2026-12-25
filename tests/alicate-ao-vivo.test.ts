import { describe, expect, it, vi } from 'vitest';
import type { Ble } from '../src/bluetooth/captura';
import { AlicateAoVivo } from '../src/bluetooth/alicateAoVivo';
import { CARAC_APARELHO_ALICATE, CARAC_DADOS_ALICATE, CARAC_TECLAS_ALICATE, enderecoBluetooth, montarQuadro } from '../src/bluetooth/cms061';
import { bleFalso } from '../src/bluetooth/falso';

/** Anúncio cru do Bluetooth: marcas (tipo 1) e nome completo (tipo 9). */
const anuncio = (nome: string) => new DataView(Uint8Array.from([2, 1, 6, nome.length + 1, 9, ...[...nome].map((c) => c.charCodeAt(0)), 0, 0]).buffer);

function alicateFalso(op: { cru?: string; modelo?: number | null; mudo?: boolean; nome?: string; apareceNaProcura?: number } = {}) {
  let notif: ((v: DataView) => void) | null = null;
  let caiu: (() => void) | null = null;
  const f = {
    conectados: [] as string[], soltos: [] as string[], teclas: [] as number[][], procuras: 0,
    memoria: null as string | null,
    cair: () => caiu!(),
    mandar: (contagem = 842) => notif!(new DataView(montarQuadro({ funcao: 3, contagem, casas: 2 }).buffer)),
    ble: null as unknown as Ble,
  };
  f.ble = {
    initialize: async () => {}, isEnabled: async () => true, requestEnable: async () => {},
    requestLEScan: async (_o, cb) => {
      f.procuras++;
      cb({ device: { deviceId: 'M1', name: 'LMG-10W' } } as never);
      if (f.procuras >= (op.apareceNaProcura ?? 1)) cb({ device: { deviceId: 'A1' }, localName: op.nome ?? 'BDM', rssi: -50, rawAdvertisement: op.cru ? anuncio(op.cru) : undefined } as never);
    },
    stopLEScan: async () => {},
    connect: async (id, aoCair) => { f.conectados.push(id); caiu = () => aoCair?.(id); },
    disconnect: async (id) => { f.soltos.push(id); },
    getServices: async () => [],
    read: async (_i, _s, c) => {
      expect(c).toBe(CARAC_APARELHO_ALICATE);
      if (op.modelo === null) throw new Error('sem leitura');
      return new DataView(Uint8Array.from([op.modelo ?? 61, 0, 1, 4, 0, 0]).buffer);
    },
    write: async (_i, _s, c, v) => { if (c === CARAC_TECLAS_ALICATE) f.teclas.push([...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)]); },
    writeWithoutResponse: async () => {},
    startNotifications: async (_i, _s, c, cb) => { if (c === CARAC_DADOS_ALICATE) { notif = cb; if (!op.mudo) f.mandar(); } },
  };
  const novo = (extra = {}) => new AlicateAoVivo(f.ble, () => {}, {
    pausa: async () => {}, memoria: { ler: () => f.memoria, gravar: (id) => { f.memoria = id; } }, ...extra,
  });
  return { f, novo };
}
const girar = async (ate: () => boolean) => { for (let i = 0; i < 60 && !ate(); i++) await new Promise((r) => setTimeout(r, 0)); };

describe('conexão ao vivo com o alicate', () => {
  it('acha pelo anúncio, confere o modelo, guarda o endereço e entrega a leitura', async () => {
    const { f, novo } = alicateFalso();
    const a = novo();
    await a.conectar();
    expect(f.conectados).toEqual(['A1']);
    expect(f.memoria).toBe('A1');
    expect(a.situacao()).toMatchObject({ estado: 'lendo', erro: null });
    expect(a.situacao().leitura?.texto).toBe('8,42');
  });
  it('na segunda vez vai direto ao endereço guardado', async () => {
    const { f, novo } = alicateFalso();
    f.memoria = 'A1';
    await novo().conectar();
    expect(f.procuras).toBe(0);
    expect(f.conectados).toEqual(['A1']);
  });
  it('outro medidor OWON que também se chama BDM é recusado e esquecido', async () => {
    const { f, novo } = alicateFalso({ modelo: 35 });
    const a = novo();
    await a.conectar();
    expect(a.situacao().estado).toBe('erro');
    expect(a.situacao().erro).toMatch(/não é o alicate CMS061/);
    expect(f.memoria ?? '').toBe('');
    expect(f.soltos).toContain('A1');
  });
  it('se o modelo não puder ser lido, segue com as leituras', async () => {
    const a = alicateFalso({ modelo: null }).novo();
    await a.conectar();
    expect(a.situacao().estado).toBe('lendo');
  });
  it('acha pelo nome que o alicate anuncia, mesmo com outro nome guardado no celular', async () => {
    const { f, novo } = alicateFalso({ nome: 'Nome antigo', cru: 'CMS061' });
    const a = novo();
    await a.conectar();
    expect(f.conectados).toEqual(['A1']);
    expect(a.situacao().estado).toBe('lendo');
  });
  it('nenhum aparelho e Localização desligada: diz o motivo e não gasta os 15 s', async () => {
    const { f, novo } = alicateFalso();
    f.ble.requestLEScan = async () => { f.procuras++; };
    f.ble.localizacaoLigada = async () => false;
    let pausas = 0;
    const a = novo({ pausa: async () => { pausas++; } });
    await a.conectar();
    expect(a.situacao()).toMatchObject({ estado: 'erro', falta: 'localizacao' });
    expect(a.situacao().erro).toMatch(/Localização/);
    expect(pausas * 250).toBeLessThanOrEqual(5000);
    f.ble.localizacaoLigada = async () => true;
    await a.conectar();
    expect(a.situacao()).toMatchObject({ estado: 'erro', falta: null });
    expect(a.situacao().erro).toMatch(/nenhum aparelho/);
  });
  it('Localização desligada, mas o alicate apareceu: conecta normalmente', async () => {
    const { f, novo } = alicateFalso();
    f.ble.localizacaoLigada = async () => false;
    const a = novo();
    await a.conectar();
    expect(a.situacao()).toMatchObject({ estado: 'lendo', falta: null });
  });
  it('permissão negada: explica qual liberar', async () => {
    const { f, novo } = alicateFalso();
    f.ble.initialize = async () => { throw new Error('Permission denied.'); };
    const a = novo();
    await a.conectar();
    expect(a.situacao()).toMatchObject({ estado: 'erro', falta: 'permissao' });
    expect(a.situacao().erro).toMatch(/Dispositivos por perto/);
  });
  it('pelo endereço, conecta direto, sem procurar, e guarda', async () => {
    const { f, novo } = alicateFalso();
    f.ble.requestLEScan = async () => { throw new Error('não era para procurar'); };
    const a = novo();
    await a.escolher(enderecoBluetooth('02 00 00 aa bb cc')!);
    expect(f.conectados).toEqual(['02:00:00:AA:BB:CC']);
    expect(a.situacao().estado).toBe('lendo');
    expect(f.memoria).toBe('02:00:00:AA:BB:CC');
  });
  it('endereço que não responde: explica e não guarda', async () => {
    const { f, novo } = alicateFalso();
    f.ble.connect = async () => { throw new Error('Connection timeout.'); };
    const a = novo();
    await a.escolher('02:00:00:AA:BB:CC');
    expect(a.situacao().estado).toBe('erro');
    expect(a.situacao().erro).toMatch(/não respondeu/);
    expect(f.memoria).toBeNull();
  });
  it('endereço digitado: aceita com ou sem dois-pontos e recusa incompleto', () => {
    expect(['020000aabbcc', '02-00-00-AA-BB-CC', ' 02:00:00:aa:bb:cc '].map(enderecoBluetooth)).toEqual(Array(3).fill('02:00:00:AA:BB:CC'));
    expect(['', '02:00:00', '02:00:00:AA:BB:CG', '02:00:00:AA:BB:CC:DD'].map(enderecoBluetooth)).toEqual([null, null, null, null]);
  });
  it('nome trocado: mostra os aparelhos por perto e conecta no escolhido', async () => {
    const { f, novo } = alicateFalso({ nome: 'Meu alicate' });
    const a = novo();
    await a.conectar();
    expect(a.situacao().estado).toBe('erro');
    expect(a.situacao().erro).toMatch(/lista/);
    expect(f.conectados).toEqual([]);
    expect(a.situacao().aparelhos.map((x) => [x.id, x.nome])).toEqual([['A1', 'Meu alicate'], ['M1', 'LMG-10W']]);
    await a.escolher('A1');
    expect(a.situacao().estado).toBe('lendo');
    expect(f.memoria).toBe('A1');
  });
  it('dá para escolher no meio da procura', async () => {
    const { f, novo } = alicateFalso({ nome: 'Meu alicate' });
    const a = novo({ pausa: () => new Promise<void>((r) => { setTimeout(r, 0); }) });
    const procura = a.conectar();
    await girar(() => a.situacao().aparelhos.length === 2);
    expect(a.situacao().estado).toBe('procurando');
    await a.escolher('A1');
    await procura;
    expect(f.conectados).toEqual(['A1']);
    expect(a.situacao().estado).toBe('lendo');
  });
  it('escolheu o aparelho errado: não guarda e a lista continua', async () => {
    const { f, novo } = alicateFalso({ nome: 'Fone', modelo: null, mudo: true });
    const a = novo();
    await a.conectar();
    await a.escolher('A1');
    expect(a.situacao().estado).toBe('erro');
    expect(f.memoria).toBeNull();
    expect(a.situacao().aparelhos.length).toBe(2);
  });
  it('com a procura recebendo anúncios, não reinicia (o Android bloqueia mais de 5 inícios em 30 s)', async () => {
    const { f, novo } = alicateFalso({ apareceNaProcura: 99 });
    let cbs: ((r: never) => void)[] = [];
    f.ble.requestLEScan = async (_o, cb) => { f.procuras++; cbs = [cb as never]; };
    await novo({ pausa: async () => { cbs.forEach((c) => c({ device: { deviceId: 'M1', name: 'LMG-10W' } } as never)); } }).conectar();
    expect(f.procuras).toBe(1);
  });
  it('refaz a procura a cada 5 s (outra procura do app pode ter parado a primeira)', async () => {
    const { f, novo } = alicateFalso({ apareceNaProcura: 3 });
    const a = novo();
    await a.conectar();
    expect(f.procuras).toBe(3);
    expect(a.situacao().estado).toBe('lendo');
  });
  it('não achou: explica o que fazer', async () => {
    const a = alicateFalso({ apareceNaProcura: 99 }).novo();
    await a.conectar();
    expect(a.situacao().erro).toMatch(/iMeter/);
    expect(a.situacao().erro).toMatch(/Tab/);
  });
  it('conectou mas não mandou leitura: avisa e solta', async () => {
    const { f, novo } = alicateFalso({ mudo: true });
    const a = novo();
    await a.conectar();
    expect(a.situacao().estado).toBe('erro');
    expect(a.situacao().erro).toMatch(/não mandou as leituras/);
    expect(f.soltos).toContain('A1');
  });
  it('tecla manda [código, 01]; desconectado ou com falha devolve false', async () => {
    const { f, novo } = alicateFalso();
    const a = novo();
    expect(await a.tecla(1)).toBe(false);
    await a.conectar();
    expect(await a.tecla(0x0d)).toBe(true);
    expect(f.teclas).toEqual([[0x0d, 1]]);
    f.ble.write = async () => { throw new Error('caiu'); };
    expect(await a.tecla(1)).toBe(false);
  });
  it('reconecta sozinho quando cai; não reconecta depois de Desconectar', async () => {
    const { f, novo } = alicateFalso();
    const a = novo();
    await a.conectar();
    f.cair();
    expect(a.situacao().reconectando).toBe(true);
    await girar(() => a.situacao().estado === 'lendo');
    expect(a.situacao()).toMatchObject({ estado: 'lendo', reconectando: false });
    await a.desconectar();
    f.cair();
    expect(a.situacao()).toMatchObject({ estado: 'parado', reconectando: false });
  });
  it('sem leitura nova por alguns segundos, derruba e reconecta', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    try {
      const { f, novo } = alicateFalso();
      const a = novo();
      await a.conectar();
      await vi.advanceTimersByTimeAsync(8100);
      expect(f.soltos).toContain('A1');
      expect(f.conectados.length).toBeGreaterThan(1);
      expect(a.situacao().estado).toBe('lendo');
    } finally { vi.useRealTimers(); }
  });
});

describe('alicate de mentira', () => {
  it('conecta, muda com as teclas e não derruba os outros instrumentos', async () => {
    vi.useFakeTimers();
    try {
      const ble = bleFalso();
      const a = new AlicateAoVivo(ble, () => {});
      void a.conectar();
      await vi.advanceTimersByTimeAsync(3000);
      expect(a.situacao().leitura).toMatchObject({ funcao: 'aac', auto: true });
      await a.tecla(1);
      await vi.advanceTimersByTimeAsync(500);
      expect(a.situacao().leitura?.funcao).toBe('adc');
      await a.tecla(3);
      await vi.advanceTimersByTimeAsync(500);
      expect(a.situacao().leitura?.hold).toBe(true);
      let outras = 0;
      await ble.startNotifications('m', '0000fff0-0000-1000-8000-00805f9b34fb', '0000fff2-0000-1000-8000-00805f9b34fb', () => { outras++; });
      await a.desconectar();
      await vi.advanceTimersByTimeAsync(1100);
      expect(outras).toBeGreaterThan(0);
    } finally { vi.useRealTimers(); }
  });
});
