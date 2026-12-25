import { describe, expect, it } from 'vitest';
import type { Ble } from '../src/bluetooth/captura';
import { AlicateAoVivo } from '../src/bluetooth/alicateAoVivo';
import { CARAC_DADOS_ALICATE, SERVICO_ALICATE, montarQuadro } from '../src/bluetooth/cms061';
import { MAXIMO_DE_LINHAS, RegistroAlicate, canalCurto, textoDoRegistro, type DadoBruto } from '../src/bluetooth/registroAlicate';

const quadro = (funcao: number, contagem = 0): DadoBruto => ({ de: 'alicate', canal: 'fff4', bytes: montarQuadro({ funcao, contagem, casas: 2 }) });

describe('registro do Bluetooth do alicate', () => {
  it('anota a troca de função e ignora o número variando', () => {
    const r = new RegistroAlicate(() => 0);
    expect([quadro(3, 1), quadro(3, 2), quadro(1, 2), quadro(1, 3)].map((d) => r.anotar(d))).toEqual([true, false, true, false]);
    expect(r.linhas().map((l) => l.texto)).toEqual(['Corrente AC AUTO', 'Tensão AC AUTO']);
    expect(r.linhas()[1].hex.split(' ')).toHaveLength(15);
  });
  it('sinal fora do formato das leituras sempre aparece', () => {
    const r = new RegistroAlicate(() => 0);
    r.anotar({ de: 'alicate', canal: 'fff4', bytes: Uint8Array.from([5, 1]) });
    r.anotar({ de: 'alicate', canal: 'fff6', bytes: Uint8Array.from([0xab]) });
    expect(r.linhas()).toMatchObject([{ texto: 'Sinal diferente', hex: '05 01' }, { canal: 'fff6', hex: 'AB' }]);
  });
  it('guarda só as últimas linhas e monta o texto', () => {
    const r = new RegistroAlicate(() => 0);
    for (let i = 0; i < MAXIMO_DE_LINHAS + 5; i++) r.anotar({ de: 'app', canal: 'fff3', bytes: Uint8Array.from([1, 1]) });
    expect(r.linhas()).toHaveLength(MAXIMO_DE_LINHAS);
    const t = textoDoRegistro(r.linhas(), ['fff0: fff4 (avisa)']);
    expect(t).toMatch(/Canais fff0: fff4 \(avisa\)/);
    expect(t).toMatch(/app fff3 \| O app mandou \| 01 01/);
  });
  it('escuta também outro canal que avisa, sem ler nem escrever nele, e para quando pedem', async () => {
    const outro = '0000fff6-0000-1000-8000-00805f9b34fb';
    const assinados = new Map<string, (v: DataView) => void>();
    const escritos: string[] = [], lidos: string[] = [];
    const p = (x: object) => ({ properties: x, descriptors: [] });
    const ble = {
      initialize: async () => {}, isEnabled: async () => true, stopLEScan: async () => {}, connect: async () => {}, disconnect: async () => {},
      read: async (_i: string, _s: string, c: string) => { lidos.push(canalCurto(c)); return new DataView(Uint8Array.from([61]).buffer); },
      write: async (_i: string, _s: string, c: string) => { escritos.push(canalCurto(c)); },
      getServices: async () => [{ uuid: SERVICO_ALICATE, characteristics: [{ uuid: CARAC_DADOS_ALICATE, ...p({ notify: true }) }, { uuid: outro, ...p({ notify: true, read: true }) }] }],
      startNotifications: async (_i: string, _s: string, c: string, cb: (v: DataView) => void) => {
        expect(assinados.has(c)).toBe(false);
        assinados.set(c, cb);
        if (c === CARAC_DADOS_ALICATE) cb(new DataView(quadro(3).bytes.buffer as ArrayBuffer));
      },
    } as unknown as Ble;
    const a = new AlicateAoVivo(ble, () => {}, { pausa: async () => {}, memoria: { ler: () => 'A1', gravar: () => {} } });
    await a.conectar();
    const vistos: DadoBruto[] = [];
    expect(await a.ouvir((d) => vistos.push(d))).toEqual(['fff0: fff4 (avisa); fff6 (lê, avisa)']);
    await a.ouvir((d) => vistos.push(d));
    assinados.get(outro)!(new DataView(Uint8Array.from([7]).buffer));
    await a.tecla(1);
    expect(vistos.map((d) => `${d.de} ${d.canal}`)).toEqual(['alicate fff6', 'app fff3']);
    expect(escritos).toEqual(['fff3']);
    expect(lidos).toEqual(['fff2']);
    a.pararDeOuvir();
    assinados.get(outro)!(new DataView(Uint8Array.from([8]).buffer));
    expect(vistos).toHaveLength(2);
    await a.desconectar();
  });
});
