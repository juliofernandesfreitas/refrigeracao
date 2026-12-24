import { describe, expect, it } from 'vitest';
import { lerQuadros } from '../src/bluetooth/cms061';
import { blocoDe, irParaFuncao, pedePontasFora, posicaoDe, precisaTirarPontas, proximaFuncao, TECLAS_F, teclaFDe, temAutomatico, voltarAoAutomatico, type PosicaoFuncao } from '../src/bluetooth/funcoesAlicate';

const ler = (hex: string) => lerQuadros(Uint8Array.from(hex.split(' ').map((x) => parseInt(x, 16))))[0];
/** Quadros mandados pelo CMS061 de verdade em cada função. */
const REAIS: Record<Exclude<PosicaoFuncao, 'adc' | 'aac'>, string> = {
  vdc: '24 00 F0 00 00 00 A1 01 F0 00 00 00 04 00 00', vac: '64 00 F0 00 00 00 A1 01 F0 00 00 00 04 00 00',
  mvdc: '1B 00 F0 00 00 00 99 01 F0 00 00 00 04 00 00', mvac: '5A 00 F0 00 00 00 99 01 F0 00 00 00 00 00 00',
  ohm: '22 01 F0 00 E4 13 A1 01 F0 00 00 00 04 00 00', continuidade: 'E1 02 F0 D0 07 10 A1 01 F0 00 00 00 00 00 00',
  diodo: 'A4 02 F0 30 75 10 A1 01 F0 00 00 00 00 00 00', cap: '4B 01 F0 00 00 00 89 01 F0 00 00 00 04 00 00',
  hz: 'A3 11 F0 00 00 00 E1 11 F0 00 00 00 04 00 00', ncv: '61 03 F0 00 00 00 E1 01 F0 00 00 00 04 00 00',
};
type Real = keyof typeof REAIS;
/** 220,00 V AC. */
const V220 = '62 00 F0 F0 55 00 A1 01 F0 00 00 00 04 00 00';

function alicate(inicio: Real, op: { surdo?: boolean; caiNo?: number; falha?: boolean } = {}) {
  let p: Real = inicio, toques = 0, atraso = 0, proxima: Real = inicio;
  return {
    toques: () => toques,
    ler: () => (op.caiNo && toques >= op.caiNo ? null : ler(REAIS[p])),
    apertar: async () => { if (op.falha) return false; toques++; if (!op.surdo) { proxima = proximaFuncao(p) as Real; atraso = 5; } return true; },
    esperar: async () => { if (atraso > 0 && --atraso === 0) p = proxima; },
  };
}

describe('troca de função dentro do bloco', () => {
  it('reconhece a posição pelos quadros do aparelho, com mV separado de V', () => {
    for (const [p, hex] of Object.entries(REAIS)) expect(posicaoDe(ler(hex))).toBe(p);
  });
  it('segue a ordem do aparelho e dá a volta', () => {
    expect(['ohm', 'continuidade', 'diodo'].map((p) => proximaFuncao(p as PosicaoFuncao))).toEqual(['continuidade', 'diodo', 'ohm']);
    expect(proximaFuncao('mvac')).toBe('vdc');
    expect(blocoDe('hz')).toEqual(['cap', 'hz', 'ncv']);
  });
  it('indica a tecla F de cada bloco', () => {
    expect((['aac', 'mvdc', 'diodo', 'hz'] as const).map(teclaFDe)).toEqual(['F1', 'F2', 'F3', 'F4']);
    expect(TECLAS_F.flatMap((t) => t.funcoes)).toHaveLength(12);
    expect(TECLAS_F.flatMap((t) => t.funcoes).filter((f) => !pedePontasFora(f))).toEqual(['adc', 'aac', 'vdc', 'vac']);
  });
  it('aperta só as vezes necessárias, esperando a leitura mudar', async () => {
    const a = alicate('ohm');
    expect(await irParaFuncao('diodo', a)).toBe('chegou');
    expect(a.toques()).toBe(2);
    const b = alicate('ncv');
    expect(await irParaFuncao('ncv', b)).toBe('chegou');
    expect(b.toques()).toBe(0);
  });
  it('para no primeiro toque sem resposta, sem insistir', async () => {
    const a = alicate('ohm', { surdo: true });
    expect(await irParaFuncao('diodo', a)).toBe('nao-mudou');
    expect(a.toques()).toBe(1);
    expect(await irParaFuncao('diodo', alicate('ohm', { falha: true }))).toBe('nao-recebeu');
    expect(await irParaFuncao('diodo', alicate('ohm', { caiNo: 1 }))).toBe('caiu');
  });
  it('não aperta nada para função de outro bloco', async () => {
    const a = alicate('ohm');
    expect(await irParaFuncao('vac', a)).toBe('nao-mudou');
    expect(a.toques()).toBe(0);
  });
  it('volta para AUTO dando a volta no bloco e termina na mesma função', async () => {
    const semAuto = (h: string) => `${h.slice(0, 36)}00${h.slice(38)}`;
    const montar = (inicio: Real, volta = true) => {
      let p = inicio, manual = true, toques = 0;
      return {
        toques: () => toques, onde: () => p,
        ler: () => ler(manual ? semAuto(REAIS[p]) : REAIS[p]),
        apertar: async () => { toques++; p = proximaFuncao(p) as Real; if (volta) manual = false; return true; },
        esperar: async () => {},
      };
    };
    expect(ler(semAuto(REAIS.ohm)).auto).toBe(false);
    for (const [f, n] of [['ohm', 3], ['vdc', 4], ['hz', 3]] as const) {
      const a = montar(f);
      expect(await voltarAoAutomatico(a)).toBe('chegou');
      expect([a.toques(), a.onde()]).toEqual([n, f]);
    }
    expect(await voltarAoAutomatico(montar('ohm', false))).toBe('manual');
    const parado = alicate('ohm');
    expect(await voltarAoAutomatico(parado)).toBe('chegou'); // já está em AUTO
    expect(parado.toques()).toBe(0);
    expect((['mvac', 'continuidade', 'diodo', 'ncv', 'ohm'] as const).map((f) => temAutomatico(ler(REAIS[f])))).toEqual([false, false, false, false, true]);
  });
  it('AUTO com tensão nas pontas: não aperta nenhuma vez, nem saindo de V DC', async () => {
    for (const g of ['62 00', '22 00']) {
      let toques = 0;
      const l = ler(V220.replace('62 00', g).replace('04 00 00', '00 00 00'));
      expect(l.auto).toBe(false);
      expect(await voltarAoAutomatico({ ler: () => l, apertar: async () => { toques++; return true; }, esperar: async () => {} })).toBe('pontas');
      expect(toques).toBe(0);
    }
  });
  it('com tensão nas pontas não passa pelos mV', async () => {
    const l = ler(V220);
    expect(l.valor).toBeCloseTo(220);
    expect(precisaTirarPontas(l, 'vdc')).toBe(true);
    expect(precisaTirarPontas(ler(REAIS.vac), 'vdc')).toBe(false);
    let toques = 0;
    expect(await irParaFuncao('mvdc', { ler: () => l, apertar: async () => { toques++; return true; }, esperar: async () => {} })).toBe('pontas');
    expect(toques).toBe(0);
    expect(precisaTirarPontas(ler(V220.replace('62 00', '22 00')), 'vac')).toBe(false);
  });
  it('ao chegar em V, espera a leitura firmar antes de decidir passar pelos mV', async () => {
    // Rede de 220 V nas pontas: V DC lê zero e V AC só mostra a tensão um tempo depois de entrar.
    const montar = (inicio: 'vdc' | 'vac') => {
      let p: Real = inicio, relogio = 0, entrou = 0, toques = 0;
      return {
        onde: () => p, toques: () => toques,
        ler: () => ler(p === 'vac' && relogio - entrou >= 1000 ? V220 : REAIS[p]),
        apertar: async () => { toques++; p = proximaFuncao(p) as Real; entrou = relogio; return true; },
        esperar: async (ms: number) => { relogio += ms; },
      };
    };
    const a = montar('vdc');
    expect(await irParaFuncao('mvdc', a)).toBe('pontas');
    expect([a.onde(), a.toques()]).toEqual(['vac', 1]);
    const b = montar('vac'); // acabou de entrar pela tecla F2
    expect(await irParaFuncao('mvdc', b, true)).toBe('pontas');
    expect(b.toques()).toBe(0);
  });
});
