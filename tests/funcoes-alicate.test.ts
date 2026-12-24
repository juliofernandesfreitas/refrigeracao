import { describe, expect, it } from 'vitest';
import { lerQuadros, montarQuadro } from '../src/bluetooth/cms061';
import { blocoDe, escalasDe, irParaEscala, irParaFuncao, naEscala, naoCabe, pedePontasFora, posicaoDe, precisaTirarPontas, proximaFuncao, TECLAS_F, teclaFDe, temAutomatico, voltarAoAutomatico, type PosicaoFuncao } from '../src/bluetooth/funcoesAlicate';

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

describe('escala direta', () => {
  type F = { funcao: number; faixas: [number, number][] };
  const V: F = { funcao: 1, faixas: [[4, 4], [3, 4], [2, 4], [1, 4]] };
  const OHM: F = { funcao: 4, faixas: [[2, 4], [4, 5], [3, 5], [2, 5], [4, 6], [3, 6], [2, 6]] };
  const CAP: F = { funcao: 5, faixas: [[3, 1], [2, 1], [1, 1], [3, 2], [2, 2], [1, 2], [0, 2], [2, 3]] };
  const HZ: F = { funcao: 6, faixas: [[2, 4], [4, 5], [3, 5], [2, 5], [4, 6], [3, 6]] };
  const TODAS = [[V, 'vac'], [OHM, 'ohm'], [CAP, 'cap'], [HZ, 'hz']] as const;
  /** `primeiroMuda`: tirar do AUTO já passa para a escala seguinte. A escala nova aparece 200 ms depois do MANUAL. */
  const montar = (f: F, i: number, op: { auto?: boolean; primeiroMuda?: boolean; surdo?: boolean } = {}) => {
    let atual = i, vista = i, auto = op.auto ?? true, toques = 0, relogio = 0, mudaEm = Infinity;
    const ler = () => {
      if (relogio >= mudaEm) vista = atual;
      const [casas, prefixo] = f.faixas[vista];
      return lerQuadros(montarQuadro({ funcao: f.funcao, contagem: 1, casas, prefixo, estado: auto ? 4 : 0 }))[0];
    };
    return {
      ler, toques: () => toques,
      esperar: async (ms: number) => { relogio += ms; },
      apertar: async () => {
        toques++;
        if (op.surdo) return true;
        if (!auto || op.primeiroMuda) { atual = (atual + 1) % f.faixas.length; mudaEm = relogio + 200; }
        auto = false;
        return true;
      },
    };
  };
  it('as escalas da lista são as que a leitura mostra', () => {
    for (const [f, p] of TODAS) {
      const lidas = f.faixas.map((_, i) => montar(f, i).ler());
      expect(escalasDe(p).map((e) => lidas.map((l) => naEscala(l, e)).indexOf(true))).toEqual(f.faixas.map((_, i) => i));
    }
    expect(escalasDe('ncv')).toEqual([]);
    expect(escalasDe(null)).toEqual([]);
  });
  it('chega em qualquer escala e termina travado nela, com o primeiro toque mudando ou não', async () => {
    for (const primeiroMuda of [false, true]) for (const [f, p] of TODAS) {
      for (let de = 0; de < f.faixas.length; de++) for (const alvo of escalasDe(p)) {
        const a = montar(f, de, { primeiroMuda });
        expect(await irParaEscala(alvo, a)).toBe('chegou');
        await a.esperar(1000);
        expect([naEscala(a.ler(), alvo), a.ler().auto]).toEqual([true, false]);
      }
    }
  });
  it('já travada: não aperta; sem resposta: para no primeiro toque', async () => {
    const [, , v200] = escalasDe('vac');
    const a = montar(V, 2, { auto: false });
    expect([await irParaEscala(v200, a), a.toques()]).toEqual(['chegou', 0]);
    const b = montar(V, 0, { surdo: true });
    expect([await irParaEscala(v200, b), b.toques()]).toEqual(['nao-mudou', 1]);
  });
  it('escala que não existe: dá uma volta e para', async () => {
    const a = montar(V, 0);
    expect(await irParaEscala({ nome: '5 V', fundo: 5 }, a)).toBe('nao-mudou');
    expect(a.toques()).toBe(6);
  });
  it('2000 µF vale também quando o visor mostra 2,000 mF', () => {
    const l = lerQuadros(montarQuadro({ funcao: 5, contagem: 1500, casas: 3, prefixo: 3 }))[0];
    expect(escalasDe('cap').filter((e) => naEscala(l, e)).map((e) => e.nome)).toEqual(['2000 µF']);
  });
  it('220 V não cabe em 200 V', () => expect(escalasDe('vac').map((e) => naoCabe(ler(V220), e))).toEqual([true, true, true, false]));
});
