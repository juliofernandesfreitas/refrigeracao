import { describe, expect, it } from 'vitest';
import type { SituacaoAlicate } from '../src/bluetooth/alicateAoVivo';
import { SEM_ESTATISTICA, lerQuadros, montarQuadro, somarEstatistica } from '../src/bluetooth/cms061';
import { alicateDoPacote, pacoteRelogio, temInstrumento } from '../src/relogio/pacote';

type Quadro = Parameters<typeof montarQuadro>[0];
const ler = (q: Quadro) => lerQuadros(montarQuadro(q))[0];
const situacao = (q: Quadro, m: Partial<SituacaoAlicate> = {}): SituacaoAlicate =>
  ({ estado: 'lendo', leitura: ler(q), quando: 1000, erro: null, reconectando: false, aparelhos: [], falta: null, ...m });
const mandar = (q: Quadro, est = SEM_ESTATISTICA, agora = 1000) => alicateDoPacote(situacao(q), est, agora);

const AAC = 3, ADC = 2, VDC = 0, VAC = 1, OHM = 4;
const A1234: Quadro = { funcao: AAC, contagem: 1234, casas: 2 };

describe('alicate no pacote do relógio', () => {
  it('corrente alternada: texto do visor, unidade, função e escala', () => {
    expect(mandar(A1234)).toEqual({ conectado: true, posicao: 'aac', funcao: 'Corrente alternada', texto: '12,34', valor: 12.34, unidade: 'A', casas: 2, escala: 20, auto: true });
  });

  it.each([
    [ADC, 'adc', 'Corrente contínua'], [VDC, 'vdc', 'Tensão contínua'], [VAC, 'vac', 'Tensão alternada'], [OHM, 'ohm', 'Resistência'],
  ])('função %i', (funcao, posicao, nome) => {
    expect(mandar({ funcao, contagem: 1234, casas: 2 })).toMatchObject({ posicao, funcao: nome });
  });

  it('com prefixo, tudo vai na unidade do visor', () => {
    const l = ler({ funcao: OHM, contagem: 4700, casas: 3, prefixo: 5 });
    expect(mandar({ funcao: OHM, contagem: 4700, casas: 3, prefixo: 5 }, somarEstatistica(SEM_ESTATISTICA, l)))
      .toMatchObject({ valor: 4.7, unidade: 'kΩ', casas: 3, escala: 20, min: 4.7, max: 4.7 });
  });

  it('sobrecarga manda OL, nunca número', () => {
    expect(mandar({ funcao: AAC, contagem: 1234, casas: 7 })).toMatchObject({ texto: 'OL', valor: null });
  });

  it('avisos do visor', () => {
    const s = situacao(A1234);
    s.leitura = { ...s.leitura!, hold: true, rel: true, bateriaFraca: true, borneErrado: true, inrush: true, max: true, min: true };
    expect(alicateDoPacote(s, SEM_ESTATISTICA, 1000)!.avisos).toEqual(['HOLD', 'MAX', 'MIN', 'REL', 'BORNE', 'BATERIA', 'INRUSH']);
  });

  it('mínimo e máximo de uma função não aparecem em outra', () => {
    const e = [900, 1500].reduce((x, contagem) => somarEstatistica(x, ler({ funcao: AAC, contagem, casas: 2 })), SEM_ESTATISTICA);
    expect(mandar(A1234, e)).toMatchObject({ min: 9, max: 15 });
    const tensao: Quadro = { funcao: VAC, contagem: 22000, casas: 2 };
    expect(mandar(tensao, somarEstatistica(e, ler(tensao)))).toMatchObject({ min: 220, max: 220 });
    // Trocou para OL: a estatística ainda é da corrente alternada.
    expect(mandar({ funcao: VAC, contagem: 0, casas: 7 }, e)).not.toHaveProperty('min');
  });

  it('osciloscópio não tem leitura', () => {
    expect(mandar({ funcao: 14, contagem: 0, casas: 0 })).toMatchObject({ conectado: true, funcao: 'Osciloscópio', texto: '—', valor: null });
  });

  it('leitura parada há mais de 1 s conta a idade ao relógio', () => {
    expect(mandar(A1234, SEM_ESTATISTICA, 1900)).not.toHaveProperty('idadeMs');
    expect(mandar(A1234, SEM_ESTATISTICA, 5000)).toMatchObject({ texto: '12,34', idadeMs: 4000 });
  });

  it('leitura com mais de 5 s manda só que está ligado; parado não manda', () => {
    expect(mandar(A1234, SEM_ESTATISTICA, 6001)).toEqual({ conectado: true });
    expect(alicateDoPacote(situacao(A1234, { estado: 'erro', reconectando: true }), SEM_ESTATISTICA, 1000)).toEqual({ conectado: true });
    expect(alicateDoPacote(situacao(A1234, { estado: 'parado' }), SEM_ESTATISTICA, 1000)).toBeUndefined();
  });

  it('sozinho já conta como instrumento ligado e vai no pacote', () => {
    const s = situacao(A1234);
    expect(temInstrumento(null, null, false, s)).toBe(true);
    expect(temInstrumento(null, null, false, situacao(A1234, { estado: 'parado' }))).toBe(false);
    const a = alicateDoPacote(s, SEM_ESTATISTICA, 1000);
    expect(pacoteRelogio(null, null, { fluido: 'R22', altitude: 0 }, 1000, false, undefined, a).alicate).toBe(a);
  });
});
