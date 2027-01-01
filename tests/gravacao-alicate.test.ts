import { describe, expect, it } from 'vitest';
import {
  CARENCIA_MS, Gravador, colunasDatalog, datalogDaGravacao, instrumentosDa, lerGravacao, tabelaDaGravacao, textoDaGravacao,
  type Gravacao, type SituacaoInstrumento,
} from '../src/core/gravacao';
import { correnteParaGravacao, type LeituraAlicate } from '../src/bluetooth/cms061';

const lendo = (corrente: number | null): SituacaoInstrumento<{ corrente: number | null }> =>
  ({ estado: 'lendo', reconectando: false, leitura: corrente === null ? null : { corrente } });
const parado = { estado: 'parado' as const, reconectando: false, leitura: null };

function montar() {
  let agora = 1_000_000;
  const salvas: Gravacao[] = [];
  const g = new Gravador({ agora: () => agora, novoId: () => 'g1', aoFechar: (x) => salvas.push(x) });
  const por = (s: number, corrente: number | null) => { for (let i = 0; i < s; i++) { g.alicate(lendo(corrente)); agora += 1000; } };
  return { g, salvas, por, passar: (ms: number) => { agora += ms; } };
}

describe('gravação do alicate', () => {
  it('não começa com a garra vazia e começa com corrente', () => {
    const t = montar();
    t.por(30, 0);
    expect(t.g.atual()).toBeNull();
    t.por(15, 5.4);
    t.por(5, 0);
    const g = t.g.atual()!;
    expect(g.alicate).toHaveLength(20);
    expect(g.alicate![0]).toEqual([0, 5.4]);
    expect(g.alicate!.at(-1)).toEqual([19, 0]);
    expect(instrumentosDa(g)).toEqual(['alicate']);
  });

  it('leitura que não vale (outra função, Segurar) não anota e não encerra', () => {
    const t = montar();
    t.por(15, 5.4);
    t.por(10, null);
    t.passar(CARENCIA_MS); t.g.tick();
    expect(t.g.atual()!.alicate).toHaveLength(15);
    t.g.alicate(parado);
    expect(t.salvas).toHaveLength(1);
    expect(t.g.atual()).toBeNull();
  });

  it('guarda e lê de volta; gravação antiga continua sem o campo', () => {
    const t = montar();
    t.por(15, 5.4);
    const g = t.g.atual()!;
    expect(lerGravacao(JSON.parse(JSON.stringify(g)))!.alicate).toEqual(g.alicate);
    expect(lerGravacao({ id: 'v', inicio: 1, manifold: [], vacuometro: [] })!.alicate).toBeUndefined();
  });

  it('aparece no datalog, na planilha e no texto', () => {
    const t = montar();
    t.por(15, 5.4);
    const g = t.g.atual()!;
    expect(datalogDaGravacao(g)[0].corrente).toBe(5.4);
    expect(colunasDatalog('psig', g).map((c) => c.titulo)).toEqual(['Corrente (A)']);
    expect(tabelaDaGravacao(g, 'psig').split('\n')[1].endsWith(';5,40')).toBe(true);
    expect(textoDaGravacao(g, 'psig')).toContain('Corrente: 5,40 a 5,40 A');
  });
});

describe('corrente que entra na gravação', () => {
  const l = (extra: Partial<LeituraAlicate>): LeituraAlicate => ({
    funcao: 'aac', nome: 'Corrente AC', unidade: 'A', fator: 1, casas: 2, texto: '5,40', valor: 5.4, sub: null,
    hold: false, rel: false, auto: true, bateriaFraca: false, min: false, max: false, borneErrado: false, inrush: false, osciloscopio: false, ...extra,
  });
  it('vale corrente AC e DC; o resto não', () => {
    expect(correnteParaGravacao(l({}))).toBe(5.4);
    expect(correnteParaGravacao(l({ funcao: 'adc', valor: -0.3 }))).toBe(-0.3);
    expect(correnteParaGravacao(l({ valor: 0 }))).toBe(0);
    for (const x of [{ funcao: 'vac' as const }, { hold: true }, { rel: true }, { min: true }, { max: true }, { inrush: true }, { valor: null }])
      expect(correnteParaGravacao(l(x))).toBeNull();
  });
});
